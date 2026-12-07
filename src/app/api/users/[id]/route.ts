export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import type { Role } from "@prisma/client";
import { prisma } from "@/db/prisma";
import { requireRole } from "@/lib/auth-server";
import { hashPassword } from "@/lib/password";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

const ALLOWED_ROLES: Role[] = ["admin", "creative", "client"];

function isValidRole(value: string): value is Role {
  return ALLOWED_ROLES.includes(value as Role);
}

export async function PATCH(req: NextRequest, { params }: RouteContext) {
  try {
    await requireRole(["admin"]);

    const { id } = await params;

    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      return NextResponse.json(
        { message: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    const body = await req.json();

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const role = typeof body.role === "string" ? body.role.trim() : "";
    const clientId =
      typeof body.clientId === "string" ? body.clientId.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!name || !email || !role) {
      return NextResponse.json(
        { message: "Nome, email e perfil são obrigatórios." },
        { status: 400 }
      );
    }

    if (!isValidRole(role)) {
      return NextResponse.json(
        { message: "Perfil inválido." },
        { status: 400 }
      );
    }

    if (role === "client" && !clientId) {
      return NextResponse.json(
        { message: "Selecione um cliente para o usuário client." },
        { status: 400 }
      );
    }

    if (role === "client") {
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

    const conflictingUser = await prisma.user.findFirst({
      where: {
        email,
        NOT: {
          id,
        },
      },
    });

    if (conflictingUser) {
      return NextResponse.json(
        { message: "Já existe outro usuário com esse email." },
        { status: 409 }
      );
    }

    const updateData: {
      name: string;
      email: string;
      role: Role;
      clientId: string | null;
      password?: string;
    } = {
      name,
      email,
      role,
      clientId: role === "client" ? clientId : null,
    };

    if (password.trim().length > 0) {
      updateData.password = await hashPassword(password);
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data: updateData,
      include: {
        client: true,
      },
    });

    return NextResponse.json(
      {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        client: updatedUser.client,
        createdAt: updatedUser.createdAt,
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

    console.error("Erro ao atualizar usuário:", error);

    return NextResponse.json(
      { message: "Erro ao atualizar usuário." },
      { status: 500 }
    );
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  try {
    const currentUser = await requireRole(["admin"]);

    const { id } = await params;

    const existingUser = await prisma.user.findUnique({
      where: { id },
    });

    if (!existingUser) {
      return NextResponse.json(
        { message: "Usuário não encontrado." },
        { status: 404 }
      );
    }

    if (currentUser.id === id) {
      return NextResponse.json(
        { message: "Você não pode excluir a própria conta." },
        { status: 400 }
      );
    }

    await prisma.user.delete({
      where: { id },
    });

    return NextResponse.json({ ok: true }, { status: 200 });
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

    console.error("Erro ao excluir usuário:", error);

    return NextResponse.json(
      { message: "Erro ao excluir usuário." },
      { status: 500 }
    );
  }
}
