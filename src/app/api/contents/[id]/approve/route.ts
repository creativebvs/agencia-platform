export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import type { ContentStatus } from "@prisma/client";
import { prisma } from "@/db/prisma";
import { requireUser } from "@/lib/auth-server";
import { uploadContentFilesToDrive } from "@/lib/google-drive";

type Context = {
  params: Promise<{
    id: string;
  }>;
};

const ALLOWED_APPROVAL_STATUSES: ContentStatus[] = [
  "approved",
  "changes_requested",
];

function normalizeApprovalStatus(body: Record<string, unknown>): ContentStatus | null {
  const rawStatus =
    typeof body.status === "string" && body.status.trim()
      ? body.status.trim()
      : body.action === "approve"
        ? "approved"
        : body.action === "reject"
          ? "changes_requested"
          : "";

  if (ALLOWED_APPROVAL_STATUSES.includes(rawStatus as ContentStatus)) {
    return rawStatus as ContentStatus;
  }

  return null;
}

export async function POST(request: Request, context: Context) {
  try {
    const user = await requireUser();

    if (user.role !== "client") {
      return NextResponse.json(
        { message: "Apenas clientes podem aprovar." },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    const content = await prisma.content.findUnique({
      where: { id },
    });

    if (!content) {
      return NextResponse.json(
        { message: "Conteúdo não encontrado." },
        { status: 404 }
      );
    }

    if (!user.clientId || content.clientId !== user.clientId) {
      return NextResponse.json(
        { message: "Sem permissão para este conteúdo." },
        { status: 403 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;
    const normalizedStatus = normalizeApprovalStatus(body);

    if (!normalizedStatus) {
      return NextResponse.json(
        { message: "Status inválido." },
        { status: 400 }
      );
    }

    const rawNote = body.approvalNote ?? body.feedback;
    const note = typeof rawNote === "string" ? rawNote.trim() : "";

    let updated = await prisma.content.update({
      where: { id },
      data: {
        status: normalizedStatus,
        approvalNote: note || null,
        feedback: note || null,
      },
      include: {
        client: true,
        files: true,
      },
    });

    if (normalizedStatus === "approved") {
      try {
        const driveResult = await uploadContentFilesToDrive(id);
        if (driveResult.uploaded > 0) {
          const refreshed = await prisma.content.findUnique({
            where: { id },
            include: {
              client: true,
              files: true,
            },
          });
          if (refreshed) {
            updated = refreshed;
          }
        }
      } catch (driveError) {
        console.error(
          "Erro ao enviar arquivos aprovados para o Google Drive:",
          driveError
        );
      }
    }

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { message: "Não autenticado." },
        { status: 401 }
      );
    }

    console.error("Erro ao aprovar conteúdo:", error);

    return NextResponse.json(
      { message: "Erro ao aprovar conteúdo." },
      { status: 500 }
    );
  }
}
