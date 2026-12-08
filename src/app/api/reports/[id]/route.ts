export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { prisma } from "@/db/prisma";
import { requireUser } from "@/lib/auth-server";

type Context = {
  params: Promise<{
    id: string;
  }>;
};

function toInt(value: unknown, fallback: number): number {
  if (value === undefined) return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Math.trunc(parsed) : 0;
}

// ======================
// GET
// ======================
export async function GET(_request: Request, context: Context) {
  try {
    const user = await requireUser();
    const { id } = await context.params;

    const report = await prisma.report.findUnique({
      where: { id },
      include: {
        client: true,
      },
    });

    if (!report) {
      return NextResponse.json(
        { message: "Relatório não encontrado." },
        { status: 404 }
      );
    }

    if (user.role === "client") {
      if (!user.clientId || report.clientId !== user.clientId) {
        return NextResponse.json(
          { message: "Sem permissão para este relatório." },
          { status: 403 }
        );
      }
    }

    return NextResponse.json(report, { status: 200 });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { message: "Não autenticado." },
        { status: 401 }
      );
    }

    console.error("Erro ao buscar relatório:", error);

    return NextResponse.json(
      { message: "Erro ao buscar relatório." },
      { status: 500 }
    );
  }
}

// ======================
// PUT
// ======================
export async function PUT(request: Request, context: Context) {
  try {
    const user = await requireUser();

    if (user.role === "client") {
      return NextResponse.json(
        { message: "Sem permissão para editar relatórios." },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    const existing = await prisma.report.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { message: "Relatório não encontrado." },
        { status: 404 }
      );
    }

    const body = (await request.json()) as Record<string, unknown>;

    const title =
      body.title === undefined
        ? existing.title
        : typeof body.title === "string"
          ? body.title.trim()
          : "";

    const periodLabel =
      body.periodLabel === undefined
        ? existing.periodLabel
        : typeof body.periodLabel === "string"
          ? body.periodLabel.trim()
          : "";

    const clientId =
      body.clientId === undefined
        ? existing.clientId
        : typeof body.clientId === "string"
          ? body.clientId.trim()
          : "";

    const notes =
      body.notes === undefined
        ? existing.notes
        : typeof body.notes === "string"
          ? body.notes.trim() || null
          : null;

    if (!title || !periodLabel) {
      return NextResponse.json(
        { message: "Título e período são obrigatórios." },
        { status: 400 }
      );
    }

    if (!clientId) {
      return NextResponse.json(
        { message: "Cliente é obrigatório." },
        { status: 400 }
      );
    }

    if (clientId !== existing.clientId) {
      const client = await prisma.client.findUnique({
        where: { id: clientId },
      });

      if (!client) {
        return NextResponse.json(
          { message: "Cliente não encontrado." },
          { status: 404 }
        );
      }
    }

    const impressions = toInt(body.impressions, existing.impressions);
    const reach = toInt(body.reach, existing.reach);
    const engagement = toInt(body.engagement, existing.engagement);
    const clicks = toInt(body.clicks, existing.clicks);
    const followersGained = toInt(
      body.followersGained,
      existing.followersGained
    );

    const updated = await prisma.report.update({
      where: { id },
      data: {
        title,
        periodLabel,
        clientId,
        impressions,
        reach,
        engagement,
        clicks,
        followersGained,
        notes,
      },
      include: {
        client: true,
      },
    });

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { message: "Não autenticado." },
        { status: 401 }
      );
    }

    console.error("Erro ao atualizar relatório:", error);

    return NextResponse.json(
      { message: "Erro ao atualizar relatório." },
      { status: 500 }
    );
  }
}

// ======================
// DELETE
// ======================
export async function DELETE(_request: Request, context: Context) {
  try {
    const user = await requireUser();

    if (user.role === "client") {
      return NextResponse.json(
        { message: "Sem permissão para excluir relatórios." },
        { status: 403 }
      );
    }

    const { id } = await context.params;

    const existing = await prisma.report.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { message: "Relatório não encontrado." },
        { status: 404 }
      );
    }

    await prisma.report.delete({
      where: { id },
    });

    return NextResponse.json(
      { message: "Relatório excluído." },
      { status: 200 }
    );
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json(
        { message: "Não autenticado." },
        { status: 401 }
      );
    }

    console.error("Erro ao excluir relatório:", error);

    return NextResponse.json(
      { message: "Erro ao excluir relatório." },
      { status: 500 }
    );
  }
}
