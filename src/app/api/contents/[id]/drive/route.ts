export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth-server";
import { uploadContentFilesToDrive } from "@/lib/google-drive";

type Context = {
  params: Promise<{
    id: string;
  }>;
};

export async function POST(_request: Request, { params }: Context) {
  try {
    await requireRole(["admin", "creative"]);

    const { id } = await params;

    const result = await uploadContentFilesToDrive(id);

    if (result.skipped) {
      return NextResponse.json(
        {
          ...result,
          message:
            result.reason ||
            "Não foi possível enviar arquivos para o Google Drive.",
        },
        { status: 400 }
      );
    }

    const message =
      result.uploaded > 0
        ? `${result.uploaded} arquivo(s) enviado(s) para o Google Drive.`
        : result.errors.length > 0
          ? `Nenhum arquivo enviado. Ocorreram ${result.errors.length} erro(s).`
          : result.total === 0
            ? "Este conteúdo não possui arquivos anexados."
            : "Todos os arquivos já foram enviados para o Google Drive.";

    return NextResponse.json(
      {
        ...result,
        message,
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

    console.error("Erro ao enviar arquivos para o Google Drive:", error);

    return NextResponse.json(
      {
        message:
          error instanceof Error
            ? `Erro ao enviar arquivos para o Google Drive: ${error.message}`
            : "Erro ao enviar arquivos para o Google Drive.",
      },
      { status: 500 }
    );
  }
}
