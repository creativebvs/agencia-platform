export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { google } from "googleapis";
import { prisma } from "@/db/prisma";
import { requireRole } from "@/lib/auth-server";
import { getGoogleOAuthClient, getRequestOrigin } from "@/lib/google-drive";

export async function GET(request: Request) {
  const origin = getRequestOrigin(request);

  try {
    await requireRole(["admin"]);

    const { searchParams } = new URL(request.url);
    const oauthError = searchParams.get("error");
    const code = searchParams.get("code");

    if (oauthError || !code) {
      return NextResponse.redirect(
        new URL("/clients?drive=error", origin)
      );
    }

    const oauth2Client = getGoogleOAuthClient(origin);
    const { tokens } = await oauth2Client.getToken(code);

    const existing = await prisma.googleIntegration.findUnique({
      where: { id: "default" },
    });

    const refreshToken = tokens.refresh_token || existing?.refreshToken || "";

    if (!refreshToken) {
      console.error(
        "Google OAuth callback não retornou refresh_token e não há token salvo."
      );
      return NextResponse.redirect(
        new URL("/clients?drive=error", origin)
      );
    }

    oauth2Client.setCredentials({
      access_token: tokens.access_token ?? undefined,
      refresh_token: refreshToken,
      expiry_date: tokens.expiry_date ?? undefined,
    });

    const drive = google.drive({ version: "v3", auth: oauth2Client });
    const about = await drive.about.get({
      fields: "user(emailAddress)",
    });

    const email = about.data.user?.emailAddress || null;
    const expiresAt = tokens.expiry_date ? new Date(tokens.expiry_date) : null;

    await prisma.googleIntegration.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        email,
        accessToken: tokens.access_token || null,
        refreshToken,
        expiresAt,
      },
      update: {
        email,
        accessToken: tokens.access_token || null,
        refreshToken,
        expiresAt,
      },
    });

    return NextResponse.redirect(
      new URL("/clients?drive=connected", origin)
    );
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { message: "Não autenticado." },
        { status: 401 }
      );
    }

    if (error instanceof Error && error.message === "FORBIDDEN") {
      return NextResponse.json(
        { message: "Sem permissão." },
        { status: 403 }
      );
    }

    console.error("Erro no callback do Google Drive:", error);

    return NextResponse.redirect(
      new URL("/clients?drive=error", origin)
    );
  }
}
