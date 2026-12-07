export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth-server";
import {
  getGoogleOAuthClient,
  getRequestOrigin,
  GOOGLE_DRIVE_SCOPE,
} from "@/lib/google-drive";

export async function GET(request: Request) {
  try {
    await requireRole(["admin"]);

    const origin = getRequestOrigin(request);
    const oauth2Client = getGoogleOAuthClient(origin);

    const consentUrl = oauth2Client.generateAuthUrl({
      access_type: "offline",
      prompt: "consent",
      scope: [GOOGLE_DRIVE_SCOPE],
    });

    return NextResponse.redirect(consentUrl);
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

    console.error("Erro ao iniciar conexão com o Google Drive:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? error.message
            : "Erro ao iniciar conexão com o Google Drive.",
      },
      { status: 500 }
    );
  }
}
