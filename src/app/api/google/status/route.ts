export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { prisma } from "@/db/prisma";
import { requireRole } from "@/lib/auth-server";

export async function GET() {
  try {
    await requireRole(["admin"]);

    const integration = await prisma.googleIntegration.findUnique({
      where: { id: "default" },
      select: {
        email: true,
        refreshToken: true,
      },
    });

    return NextResponse.json(
      {
        connected: Boolean(integration?.refreshToken),
        email: integration?.email || null,
      },
      { status: 200 }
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

    console.error("Erro ao consultar status do Google Drive:", error);

    return NextResponse.json(
      { message: "Erro ao consultar status do Google Drive." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  try {
    await requireRole(["admin"]);

    await prisma.googleIntegration.deleteMany({
      where: { id: "default" },
    });

    return NextResponse.json(
      { ok: true, connected: false, email: null },
      { status: 200 }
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

    console.error("Erro ao desconectar Google Drive:", error);

    return NextResponse.json(
      { message: "Erro ao desconectar Google Drive." },
      { status: 500 }
    );
  }
}
