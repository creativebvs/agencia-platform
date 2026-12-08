"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Calendar,
  Check,
  KeyRound,
  Mail,
  Pencil,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Role = "admin" | "creative" | "client";

type Client = {
  id: string;
  name: string;
};

type UserItem = {
  id: string;
  name: string;
  email: string;
  role: Role;
  client?: Client | null;
  createdAt: string;
};

type FeedbackState = {
  type: "success" | "error";
  message: string;
} | null;

const inputClassName =
  "h-10 border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] placeholder:text-[#94a8ac]/70 focus-visible:border-[#f2b705] focus-visible:ring-[#f2b705]/25";

const selectClassName =
  "h-10 w-full rounded-lg border border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] outline-none transition-colors focus:border-[#f2b705] focus:ring-2 focus:ring-[#f2b705]/25";

export default function UsersPage() {
  const { user, loading: userLoading } = useCurrentUser({
    redirectToLogin: true,
  });

  const [users, setUsers] = useState<UserItem[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "creative" as Role,
    clientId: "",
  });

  const [editingUser, setEditingUser] = useState<UserItem | null>(null);
  const [editError, setEditError] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    name: "",
    email: "",
    role: "creative" as Role,
    clientId: "",
    password: "",
  });

  async function loadData() {
    try {
      const [usersRes, clientsRes] = await Promise.all([
        fetch("/api/users", { cache: "no-store" }),
        fetch("/api/clients", { cache: "no-store" }),
      ]);

      const [usersData, clientsData] = await Promise.all([
        usersRes.json(),
        clientsRes.json(),
      ]);

      setUsers(Array.isArray(usersData) ? usersData : []);
      setClients(Array.isArray(clientsData) ? clientsData : []);
    } catch (error) {
      console.error("Erro ao carregar usuários:", error);
      setFeedback({
        type: "error",
        message: "Erro ao carregar usuários.",
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!userLoading && user?.role === "admin") {
      loadData();
    }
  }, [userLoading, user]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);

    if (!form.name.trim() || !form.email.trim() || !form.password.trim()) {
      setFeedback({
        type: "error",
        message: "Preencha nome, email e senha.",
      });
      return;
    }

    if (form.role === "client" && !form.clientId) {
      setFeedback({
        type: "error",
        message: "Selecione um cliente para o usuário client.",
      });
      return;
    }

    try {
      setCreating(true);

      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao criar usuário.");
      }

      setForm({
        name: "",
        email: "",
        password: "",
        role: "creative",
        clientId: "",
      });

      await loadData();
      setFeedback({
        type: "success",
        message: "Usuário criado com sucesso.",
      });
    } catch (error) {
      console.error(error);
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Erro ao criar usuário.",
      });
    } finally {
      setCreating(false);
    }
  }

  function openEditModal(item: UserItem) {
    setEditError(null);
    setEditingUser(item);
    setEditForm({
      name: item.name,
      email: item.email,
      role: item.role,
      clientId: item.role === "client" ? item.client?.id || "" : "",
      password: "",
    });
  }

  function closeEditModal() {
    if (savingEdit) return;
    setEditingUser(null);
    setEditError(null);
  }

  async function handleSaveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingUser) return;

    setEditError(null);
    setFeedback(null);

    if (!editForm.name.trim() || !editForm.email.trim()) {
      setEditError("Preencha nome e email.");
      return;
    }

    if (editForm.role === "client" && !editForm.clientId) {
      setEditError("Selecione um cliente para o usuário client.");
      return;
    }

    try {
      setSavingEdit(true);

      const payload: {
        name: string;
        email: string;
        role: Role;
        clientId: string;
        password?: string;
      } = {
        name: editForm.name,
        email: editForm.email,
        role: editForm.role,
        clientId: editForm.role === "client" ? editForm.clientId : "",
      };

      if (editForm.password.trim()) {
        payload.password = editForm.password;
      }

      const response = await fetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao atualizar usuário.");
      }

      setEditingUser(null);
      await loadData();
      setFeedback({
        type: "success",
        message: "Usuário atualizado com sucesso.",
      });
    } catch (error) {
      console.error(error);
      const message =
        error instanceof Error ? error.message : "Erro ao atualizar usuário.";
      setEditError(message);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDelete(item: UserItem) {
    if (user && item.id === user.id) return;

    const confirmed = window.confirm(
      `Tem certeza que deseja excluir o usuário "${item.name}" (${item.email})? Esta ação não pode ser desfeita.`
    );

    if (!confirmed) return;

    setFeedback(null);

    try {
      setDeletingId(item.id);

      const response = await fetch(`/api/users/${item.id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao excluir usuário.");
      }

      if (editingUser?.id === item.id) {
        setEditingUser(null);
      }

      await loadData();
      setFeedback({
        type: "success",
        message: "Usuário excluído com sucesso.",
      });
    } catch (error) {
      console.error(error);
      setFeedback({
        type: "error",
        message:
          error instanceof Error ? error.message : "Erro ao excluir usuário.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  if (userLoading || !user) {
    return null;
  }

  if (user.role !== "admin") {
    return (
      <AppShell
        title="Usuários"
        subtitle="Gerenciamento interno de usuários."
      >
        <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
          <CardContent className="py-6 text-sm text-[#94a8ac]">
            Você não tem permissão para acessar esta área.
          </CardContent>
        </Card>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Usuários"
      subtitle="Cadastro e visualização de usuários da plataforma."
    >
      <div className="flex flex-col gap-6">
        {feedback && (
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
              feedback.type === "success"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                : "border-red-500/40 bg-red-500/15 text-red-200"
            )}
          >
            <span>{feedback.message}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setFeedback(null)}
              aria-label="Fechar aviso"
              className="text-current hover:bg-white/10"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        )}

        <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
          <CardHeader className="border-b border-[#1a363b] pb-4">
            <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
              <UserPlus className="size-4 text-[#f2b705]" />
              <span>Novo usuário</span>
            </CardTitle>
            <CardDescription className="text-xs text-[#94a8ac]">
              Adicione membros da equipe (Admin / Creative) ou contas de acesso
              para clientes.
            </CardDescription>
          </CardHeader>

          <CardContent className="pt-4">
            <form
              onSubmit={handleCreate}
              className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="user-name" className="text-xs text-[#94a8ac]">
                  Nome
                </Label>
                <Input
                  id="user-name"
                  type="text"
                  placeholder="Nome"
                  value={form.name}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      name: e.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="user-email" className="text-xs text-[#94a8ac]">
                  E-mail
                </Label>
                <Input
                  id="user-email"
                  type="email"
                  placeholder="Email"
                  value={form.email}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      email: e.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="user-password"
                  className="text-xs text-[#94a8ac]"
                >
                  Senha
                </Label>
                <Input
                  id="user-password"
                  type="password"
                  placeholder="Senha"
                  value={form.password}
                  onChange={(e) =>
                    setForm((current) => ({
                      ...current,
                      password: e.target.value,
                    }))
                  }
                  className={inputClassName}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <Label htmlFor="user-role" className="text-xs text-[#94a8ac]">
                  Perfil
                </Label>
                <select
                  id="user-role"
                  value={form.role}
                  onChange={(e) => {
                    const nextRole = e.target.value as Role;
                    setForm((current) => ({
                      ...current,
                      role: nextRole,
                      clientId: nextRole === "client" ? current.clientId : "",
                    }));
                  }}
                  className={selectClassName}
                >
                  <option value="admin">Admin</option>
                  <option value="creative">Creative</option>
                  <option value="client">Client</option>
                </select>
              </div>

              {form.role === "client" && (
                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label
                    htmlFor="user-client"
                    className="text-xs text-[#94a8ac]"
                  >
                    Cliente vinculado
                  </Label>
                  <select
                    id="user-client"
                    value={form.clientId}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        clientId: e.target.value,
                      }))
                    }
                    className={selectClassName}
                  >
                    <option value="">Selecione o cliente</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex justify-end sm:col-span-2 lg:col-span-4">
                <Button
                  type="submit"
                  disabled={creating}
                  className="h-10 bg-[#f2b705] px-5 text-sm font-bold text-[#071416] hover:bg-[#eab308]"
                >
                  <UserPlus className="size-4" />
                  <span>{creating ? "Criando..." : "Criar usuário"}</span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
          <CardHeader className="border-b border-[#1a363b] pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                  <Users className="size-4 text-[#f2b705]" />
                  <span>Lista de usuários</span>
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                  Gerencie perfis, vínculos com clientes e credenciais de
                  acesso.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="border-[#1a363b] bg-[#0b1a1d] text-[#f2b705]"
              >
                {users.length} usuário(s)
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {loading ? (
              <p className="m-0 py-4 text-sm text-[#94a8ac]">
                Carregando usuários...
              </p>
            ) : users.length === 0 ? (
              <p className="m-0 py-4 text-sm text-[#94a8ac]">
                Nenhum usuário cadastrado.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {users.map((item) => {
                  const isSelf = item.id === user.id;
                  const isDeleting = deletingId === item.id;

                  return (
                    <Card
                      key={item.id}
                      className="border border-[#1a363b] bg-[#0b1a1d] py-4 ring-0"
                    >
                      <CardContent className="flex flex-col gap-3">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-base font-bold text-[#f8fafc]">
                                {item.name}
                              </span>
                              {isSelf && (
                                <Badge
                                  variant="secondary"
                                  className="h-5 bg-[#143035] px-2 text-[11px] font-semibold text-[#f2b705]"
                                >
                                  Você
                                </Badge>
                              )}
                            </div>
                            <div className="mt-1 flex items-center gap-1.5 text-xs text-[#94a8ac]">
                              <Mail className="size-3.5 shrink-0" />
                              <span className="truncate">{item.email}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <RoleBadge role={item.role} />

                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => openEditModal(item)}
                              disabled={isDeleting}
                              className="h-8 border-[#1a363b] bg-[#0d2023] px-3 text-xs font-semibold text-[#f8fafc] hover:bg-[#143035]"
                            >
                              <Pencil className="size-3.5 text-[#f2b705]" />
                              <span>Editar</span>
                            </Button>

                            <Button
                              type="button"
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDelete(item)}
                              disabled={isSelf || isDeleting}
                              title={
                                isSelf
                                  ? "Você não pode excluir a própria conta"
                                  : "Excluir usuário"
                              }
                              className="h-8 border border-red-500/30 bg-red-500/15 px-3 text-xs font-semibold text-red-300 hover:bg-red-500/25 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <Trash2 className="size-3.5" />
                              <span>
                                {isDeleting ? "Excluindo..." : "Excluir"}
                              </span>
                            </Button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#1a363b] pt-2.5 text-xs text-[#94a8ac]">
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 className="size-3.5 text-[#f2b705]" />
                            <span>
                              Cliente:{" "}
                              <span className="text-[#f8fafc]">
                                {item.client?.name || "Não vinculado"}
                              </span>
                            </span>
                          </span>

                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="size-3.5" />
                            <span>
                              Criado em:{" "}
                              <span className="text-[#f8fafc]">
                                {new Date(item.createdAt).toLocaleDateString(
                                  "pt-BR"
                                )}
                              </span>
                            </span>
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {editingUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={closeEditModal}
          role="dialog"
          aria-modal="true"
          aria-label="Editar usuário"
        >
          <Card
            className="w-full max-w-[520px] border border-[#1a363b] bg-[#0d2023] py-5 ring-0"
            onClick={(e) => e.stopPropagation()}
          >
            <CardHeader className="border-b border-[#1a363b] pb-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-lg font-bold text-[#f8fafc]">
                    Editar usuário
                  </CardTitle>
                  <CardDescription className="mt-1 text-xs text-[#94a8ac]">
                    {editingUser.email}
                  </CardDescription>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={closeEditModal}
                  disabled={savingEdit}
                  aria-label="Fechar modal"
                  className="border-[#1a363b] bg-[#0b1a1d] text-[#f8fafc] hover:bg-[#143035]"
                >
                  <X className="size-4" />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="pt-4">
              {editError && (
                <div className="mb-4 rounded-lg border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-sm text-red-200">
                  {editError}
                </div>
              )}

              <form onSubmit={handleSaveEdit} className="flex flex-col gap-4">
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-name" className="text-xs text-[#94a8ac]">
                    Nome
                  </Label>
                  <Input
                    id="edit-name"
                    type="text"
                    placeholder="Nome"
                    value={editForm.name}
                    onChange={(e) =>
                      setEditForm((current) => ({
                        ...current,
                        name: e.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="edit-email"
                    className="text-xs text-[#94a8ac]"
                  >
                    E-mail
                  </Label>
                  <Input
                    id="edit-email"
                    type="email"
                    placeholder="E-mail"
                    value={editForm.email}
                    onChange={(e) =>
                      setEditForm((current) => ({
                        ...current,
                        email: e.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="edit-role" className="text-xs text-[#94a8ac]">
                    Perfil
                  </Label>
                  <select
                    id="edit-role"
                    value={editForm.role}
                    onChange={(e) => {
                      const nextRole = e.target.value as Role;
                      setEditForm((current) => ({
                        ...current,
                        role: nextRole,
                        clientId: nextRole === "client" ? current.clientId : "",
                      }));
                    }}
                    className={selectClassName}
                  >
                    <option value="admin">Admin</option>
                    <option value="creative">Creative</option>
                    <option value="client">Client</option>
                  </select>
                </div>

                {editForm.role === "client" && (
                  <div className="flex flex-col gap-1.5">
                    <Label
                      htmlFor="edit-client"
                      className="text-xs text-[#94a8ac]"
                    >
                      Cliente vinculado
                    </Label>
                    <select
                      id="edit-client"
                      value={editForm.clientId}
                      onChange={(e) =>
                        setEditForm((current) => ({
                          ...current,
                          clientId: e.target.value,
                        }))
                      }
                      className={selectClassName}
                    >
                      <option value="">Selecione o cliente</option>
                      {clients.map((client) => (
                        <option key={client.id} value={client.id}>
                          {client.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="edit-password"
                    className="text-xs text-[#94a8ac]"
                  >
                    <KeyRound className="size-3.5 text-[#f2b705]" />
                    <span>
                      Nova senha (opcional — deixe em branco para manter a
                      atual)
                    </span>
                  </Label>
                  <Input
                    id="edit-password"
                    type="password"
                    placeholder="Deixe em branco para manter a senha atual"
                    value={editForm.password}
                    onChange={(e) =>
                      setEditForm((current) => ({
                        ...current,
                        password: e.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="mt-2 flex flex-wrap justify-end gap-2.5 border-t border-[#1a363b] pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeEditModal}
                    disabled={savingEdit}
                    className="h-9 border-[#1a363b] bg-[#0b1a1d] px-4 text-sm text-[#f8fafc] hover:bg-[#143035]"
                  >
                    Cancelar
                  </Button>

                  <Button
                    type="submit"
                    disabled={savingEdit}
                    className="h-9 bg-[#f2b705] px-4 text-sm font-bold text-[#071416] hover:bg-[#eab308]"
                  >
                    <Check className="size-4" />
                    <span>
                      {savingEdit ? "Salvando..." : "Salvar alterações"}
                    </span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}

function RoleBadge({ role }: { role: Role }) {
  if (role === "admin") {
    return (
      <Badge
        variant="outline"
        className="h-6 border-[#f2b705]/40 bg-[#f2b705]/15 px-2.5 text-xs font-semibold text-[#f2b705]"
      >
        <Shield className="size-3" />
        <span>admin</span>
      </Badge>
    );
  }

  if (role === "creative") {
    return (
      <Badge
        variant="outline"
        className="h-6 border-sky-500/35 bg-sky-500/15 px-2.5 text-xs font-semibold text-sky-300"
      >
        <span>creative</span>
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="h-6 border-emerald-500/35 bg-emerald-500/15 px-2.5 text-xs font-semibold text-emerald-300"
    >
      <span>client</span>
    </Badge>
  );
}
