import { Readable } from "node:stream";
import type { ReadableStream as NodeWebReadableStream } from "node:stream/web";
import { google } from "googleapis";
import { get } from "@vercel/blob";
import { prisma } from "@/db/prisma";

export const GOOGLE_DRIVE_SCOPE = "https://www.googleapis.com/auth/drive";

export function getRequestOrigin(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto");

  if (forwardedHost) {
    const proto = forwardedProto || "https";
    return `${proto}://${forwardedHost}`;
  }

  return new URL(request.url).origin;
}

export function getGoogleOAuthClient(origin?: string) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error(
      "GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET não estão configurados."
    );
  }

  const redirectUri = origin
    ? `${origin.replace(/\/$/, "")}/api/google/callback`
    : undefined;

  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function extractDriveFolderId(value?: string | null): string | null {
  if (!value || typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  // Matches https://drive.google.com/drive/folders/<ID> and /drive/u/0/folders/<ID>
  const folderMatch = trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/);
  if (folderMatch?.[1]) {
    return folderMatch[1];
  }

  // Matches ?id=<ID> URLs (e.g. https://drive.google.com/open?id=<ID>)
  try {
    const parsedUrl = new URL(trimmed);
    const idParam = parsedUrl.searchParams.get("id");
    if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam.trim())) {
      return idParam.trim();
    }
  } catch {
    // Value is not a full URL; treat as raw folder ID
  }

  const cleaned = trimmed.split(/[?#]/)[0].replace(/\/+$/, "");
  return cleaned || null;
}

export type DriveUploadResult = {
  uploaded: number;
  alreadyUploaded: number;
  total: number;
  skipped: boolean;
  reason?: string;
  errors: Array<{ fileId: string; fileName: string; message: string }>;
};

export async function uploadContentFilesToDrive(
  contentId: string
): Promise<DriveUploadResult> {
  const [content, integration] = await Promise.all([
    prisma.content.findUnique({
      where: { id: contentId },
      include: {
        client: true,
        files: true,
      },
    }),
    prisma.googleIntegration.findUnique({
      where: { id: "default" },
    }),
  ]);

  if (!content) {
    return {
      uploaded: 0,
      alreadyUploaded: 0,
      total: 0,
      skipped: true,
      reason: "Conteúdo não encontrado.",
      errors: [],
    };
  }

  if (!integration || !integration.refreshToken) {
    return {
      uploaded: 0,
      alreadyUploaded: 0,
      total: content.files.length,
      skipped: true,
      reason: "Google Drive não está conectado.",
      errors: [],
    };
  }

  const folderId = extractDriveFolderId(content.client?.driveFolderId);

  if (!folderId) {
    return {
      uploaded: 0,
      alreadyUploaded: 0,
      total: content.files.length,
      skipped: true,
      reason: "Cliente não possui pasta do Google Drive configurada.",
      errors: [],
    };
  }

  const pendingFiles = content.files.filter((file) => !file.driveFileId);
  const alreadyUploaded = content.files.length - pendingFiles.length;

  if (pendingFiles.length === 0) {
    return {
      uploaded: 0,
      alreadyUploaded,
      total: content.files.length,
      skipped: false,
      errors: [],
    };
  }

  const oauth2Client = getGoogleOAuthClient();
  oauth2Client.setCredentials({
    access_token: integration.accessToken ?? undefined,
    refresh_token: integration.refreshToken,
    expiry_date: integration.expiresAt
      ? integration.expiresAt.getTime()
      : undefined,
  });

  oauth2Client.on("tokens", (tokens) => {
    if (!tokens.access_token && !tokens.expiry_date) return;

    prisma.googleIntegration
      .update({
        where: { id: "default" },
        data: {
          accessToken: tokens.access_token ?? integration.accessToken,
          expiresAt: tokens.expiry_date
            ? new Date(tokens.expiry_date)
            : integration.expiresAt,
        },
      })
      .catch((err) => {
        console.error("Erro ao atualizar token do Google Drive:", err);
      });
  });

  const drive = google.drive({ version: "v3", auth: oauth2Client });

  let uploaded = 0;
  const errors: Array<{ fileId: string; fileName: string; message: string }> =
    [];

  for (const file of pendingFiles) {
    try {
      const blobResult = await get(file.url, {
        access: "private",
      });

      if (!blobResult || !blobResult.stream) {
        errors.push({
          fileId: file.id,
          fileName: file.name,
          message: "Arquivo não encontrado no Vercel Blob.",
        });
        continue;
      }

      const nodeStream = Readable.fromWeb(
        blobResult.stream as unknown as NodeWebReadableStream
      );

      const created = await drive.files.create({
        requestBody: {
          name: file.name,
          parents: [folderId],
        },
        media: {
          mimeType: blobResult.blob.contentType || "application/octet-stream",
          body: nodeStream,
        },
        fields: "id, webViewLink",
        supportsAllDrives: true,
      });

      const driveFileId = created.data.id || null;
      const driveFileUrl =
        created.data.webViewLink ||
        (driveFileId
          ? `https://drive.google.com/file/d/${driveFileId}/view`
          : null);

      if (!driveFileId) {
        errors.push({
          fileId: file.id,
          fileName: file.name,
          message: "Google Drive não retornou o ID do arquivo criado.",
        });
        continue;
      }

      await prisma.file.update({
        where: { id: file.id },
        data: {
          driveFileId,
          driveFileUrl,
        },
      });

      uploaded += 1;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Erro desconhecido no upload.";
      console.error(
        `Erro ao enviar arquivo ${file.id} (${file.name}) para o Google Drive:`,
        error
      );
      errors.push({
        fileId: file.id,
        fileName: file.name,
        message,
      });
    }
  }

  return {
    uploaded,
    alreadyUploaded,
    total: content.files.length,
    skipped: false,
    errors,
  };
}
