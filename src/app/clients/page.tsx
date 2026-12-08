"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AtSign,
  Building2,
  Check,
  ExternalLink,
  FolderOpen,
  HardDrive,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Trash2,
  Unlink,
  User,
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

type Client = {
  id: string;
  name: string;
  officialContact?: string | null;
  phone?: string | null;
  instagram?: string | null;
  address?: string | null;
  notes?: string | null;
  driveFolderId?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

type ClientForm = {
  name: string;
  officialContact: string;
  phone: string;
  instagram: string;
  address: string;
  notes: string;
  driveFolderId: string;
};

const initialForm: ClientForm = {
  name: "",
  officialContact: "",
  phone: "",
  instagram: "",
  address: "",
  notes: "",
  driveFolderId: "",
};

type GoogleDriveStatus = {
  connected: boolean;
  email: string | null;
};

const inputClassName =
  "h-10 border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] placeholder:text-[#94a8ac]/70 focus-visible:border-[#f2b705] focus-visible:ring-[#f2b705]/25";

const textareaClassName =
  "min-h-[90px] w-full resize-y rounded-lg border border-[#1a363b] bg-[#071416] px-3 py-2.5 text-sm text-[#f8fafc] placeholder:text-[#94a8ac]/70 outline-none transition-colors focus:border-[#f2b705] focus:ring-2 focus:ring-[#f2b705]/25";

export default function ClientsPage() {
  const { user, loading: userLoading } = useCurrentUser({
    redirectToLogin: true,
  });

  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState<ClientForm>(initialForm);
  const [loading, setLoading] = useState(true);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingForm, setEditingForm] = useState<ClientForm>(initialForm);

  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const [driveStatus, setDriveStatus] = useState<GoogleDriveStatus>({
    connected: false,
    email: null,
  });
  const [driveLoading, setDriveLoading] = useState(false);
  const [disconnectingDrive, setDisconnectingDrive] = useState(false);
  const [driveNotice, setDriveNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  async function loadDriveStatus() {
    try {
      setDriveLoading(true);
      const res = await fetch("/api/google/status", {
        credentials: "include",
        cache: "no-store",
      });

      if (!res.ok) return;

      const data = await res.json();
      setDriveStatus({
        connected: Boolean(data?.connected),
        email: typeof data?.email === "string" ? data.email : null,
      });
    } catch (error) {
      console.error("Erro ao consultar status do Google Drive:", error);
    } finally {
      setDriveLoading(false);
    }
  }

  async function handleDisconnectDrive() {
    const confirmed = window.confirm(
      "Deseja desconectar a conta do Google Drive da plataforma?"
    );

    if (!confirmed) return;

    try {
      setDisconnectingDrive(true);
      const res = await fetch("/api/google/status", {
        method: "DELETE",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.message || "Erro ao desconectar Google Drive.");
      }

      setDriveStatus({ connected: false, email: null });
      setDriveNotice({
        type: "success",
        message: "Google Drive desconectado com sucesso.",
      });
    } catch (error) {
      console.error(error);
      setDriveNotice({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Erro ao desconectar Google Drive.",
      });
    } finally {
      setDisconnectingDrive(false);
    }
  }

  async function loadClients() {
    try {
      setLoading(true);

      const res = await fetch("/api/clients", {
        credentials: "include",
        cache: "no-store",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.message || "Erro ao carregar clientes.");
      }

      setClients(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Erro ao carregar clientes:", error);
      alert(
        error instanceof Error ? error.message : "Erro ao carregar clientes."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!userLoading && user) {
      loadClients();
      if (user.role === "admin") {
        loadDriveStatus();
      }
    }
  }, [userLoading, user]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const driveParam = params.get("drive");

    if (driveParam === "connected") {
      setDriveNotice({
        type: "success",
        message: "Google Drive conectado com sucesso.",
      });
      params.delete("drive");
      const nextUrl = params.toString()
        ? `${window.location.pathname}?${params.toString()}`
        : window.location.pathname;
      window.history.replaceState({}, "", nextUrl);
    } else if (driveParam === "error") {
      setDriveNotice({
        type: "error",
        message: "Não foi possível conectar o Google Drive. Tente novamente.",
      });
      params.delete("drive");
      const nextUrl = params.toString()
        ? `${window.location.pathname}?${params.toString()}`
        : window.location.pathname;
      window.history.replaceState({}, "", nextUrl);
    }
  }, []);

  const visibleClients = useMemo(() => {
    if (!user) return [];

    if (user.role === "client" && user.client?.id) {
      return clients.filter((client) => client.id === user.client?.id);
    }

    return clients;
  }, [clients, user]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.name.trim()) {
      alert("Digite o nome do cliente.");
      return;
    }

    try {
      setCreating(true);

      const response = await fetch("/api/clients", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao criar cliente.");
      }

      setForm(initialForm);
      await loadClients();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao criar cliente.");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(client: Client) {
    setEditingId(client.id);
    setEditingForm({
      name: client.name || "",
      officialContact: client.officialContact || "",
      phone: client.phone || "",
      instagram: client.instagram || "",
      address: client.address || "",
      notes: client.notes || "",
      driveFolderId: client.driveFolderId || "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingForm(initialForm);
  }

  async function handleSave(clientId: string) {
    if (!editingForm.name.trim()) {
      alert("Digite o nome do cliente.");
      return;
    }

    try {
      setSavingId(clientId);

      const response = await fetch(`/api/clients/${clientId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(editingForm),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao editar cliente.");
      }

      cancelEdit();
      await loadClients();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao editar cliente.");
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(clientId: string) {
    const confirmed = window.confirm(
      "Tem certeza que deseja excluir este cliente? Conteúdos, tarefas e relatórios relacionados podem ser afetados."
    );

    if (!confirmed) return;

    try {
      setDeletingId(clientId);

      const response = await fetch(`/api/clients/${clientId}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao excluir cliente.");
      }

      if (editingId === clientId) {
        cancelEdit();
      }

      await loadClients();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao excluir cliente.");
    } finally {
      setDeletingId(null);
    }
  }

  function updateForm(field: keyof ClientForm, value: string) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  function updateEditingForm(field: keyof ClientForm, value: string) {
    setEditingForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  if (userLoading || !user) {
    return null;
  }

  return (
    <AppShell
      title="Clientes"
      subtitle="Cadastro, dados de contato e informações comerciais dos clientes."
    >
      <div className="flex flex-col gap-6">
        {user.role === "admin" && (
          <Card className="border border-[#1a363b] bg-[#0d2023] py-4 ring-0">
            <CardContent className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#1a363b] bg-[#0b1a1d]">
                  <HardDrive className="size-5 text-[#f2b705]" />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#f8fafc]">
                      Google Drive
                    </span>
                    {!driveLoading && (
                      <Badge
                        variant="outline"
                        className={cn(
                          "h-5 px-2 text-[11px] font-semibold",
                          driveStatus.connected
                            ? "border-emerald-500/35 bg-emerald-500/15 text-emerald-300"
                            : "border-[#1a363b] bg-[#0b1a1d] text-[#94a8ac]"
                        )}
                      >
                        {driveStatus.connected ? "Conectado" : "Desconectado"}
                      </Badge>
                    )}
                  </div>

                  <div className="text-xs text-[#94a8ac]">
                    {driveLoading ? (
                      "Verificando conexão..."
                    ) : driveStatus.connected ? (
                      <span className="text-emerald-300">
                        Conectado:{" "}
                        {driveStatus.email || "Conta Google vinculada"}
                      </span>
                    ) : (
                      "Conecte uma conta Google para enviar arquivos aprovados automaticamente para a pasta de cada cliente."
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {driveStatus.connected ? (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleDisconnectDrive}
                    disabled={disconnectingDrive}
                    className="h-9 border border-red-500/30 bg-red-500/15 px-3.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                  >
                    <Unlink className="size-3.5" />
                    <span>
                      {disconnectingDrive ? "Desconectando..." : "Desconectar"}
                    </span>
                  </Button>
                ) : (
                  <a
                    href="/api/google/connect"
                    className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#f2b705] px-4 text-xs font-bold text-[#071416] no-underline transition-colors hover:bg-[#eab308]"
                  >
                    <HardDrive className="size-3.5" />
                    <span>Conectar Google Drive</span>
                  </a>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {driveNotice && (
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
              driveNotice.type === "success"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                : "border-red-500/40 bg-red-500/15 text-red-200"
            )}
          >
            <span>{driveNotice.message}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setDriveNotice(null)}
              aria-label="Fechar aviso"
              className="text-current hover:bg-white/10"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        )}

        {user.role === "admin" && (
          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardHeader className="border-b border-[#1a363b] pb-4">
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                <Plus className="size-4 text-[#f2b705]" />
                <span>Novo cliente</span>
              </CardTitle>
              <CardDescription className="text-xs text-[#94a8ac]">
                Cadastre os dados comerciais e a pasta do Google Drive do
                cliente.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
              <form
                onSubmit={handleCreate}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="client-name" className="text-xs text-[#94a8ac]">
                    Nome do cliente
                  </Label>
                  <Input
                    id="client-name"
                    placeholder="Nome do cliente"
                    value={form.name}
                    onChange={(event) => updateForm("name", event.target.value)}
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="client-contact"
                    className="text-xs text-[#94a8ac]"
                  >
                    Contato oficial
                  </Label>
                  <Input
                    id="client-contact"
                    placeholder="Contato oficial"
                    value={form.officialContact}
                    onChange={(event) =>
                      updateForm("officialContact", event.target.value)
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="client-phone"
                    className="text-xs text-[#94a8ac]"
                  >
                    WhatsApp / telefone
                  </Label>
                  <Input
                    id="client-phone"
                    placeholder="WhatsApp / telefone"
                    value={form.phone}
                    onChange={(event) => updateForm("phone", event.target.value)}
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="client-instagram"
                    className="text-xs text-[#94a8ac]"
                  >
                    Instagram
                  </Label>
                  <Input
                    id="client-instagram"
                    placeholder="@ do Instagram"
                    value={form.instagram}
                    onChange={(event) =>
                      updateForm("instagram", event.target.value)
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label
                    htmlFor="client-address"
                    className="text-xs text-[#94a8ac]"
                  >
                    Endereço
                  </Label>
                  <Input
                    id="client-address"
                    placeholder="Endereço"
                    value={form.address}
                    onChange={(event) =>
                      updateForm("address", event.target.value)
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <Label
                    htmlFor="client-drive"
                    className="text-xs text-[#94a8ac]"
                  >
                    Pasta do Google Drive (Link ou ID)
                  </Label>
                  <Input
                    id="client-drive"
                    placeholder="Pasta do Google Drive (Link ou ID)"
                    value={form.driveFolderId}
                    onChange={(event) =>
                      updateForm("driveFolderId", event.target.value)
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
                  <Label
                    htmlFor="client-notes"
                    className="text-xs text-[#94a8ac]"
                  >
                    Observações
                  </Label>
                  <textarea
                    id="client-notes"
                    placeholder="Observações sobre o cliente"
                    value={form.notes}
                    onChange={(event) => updateForm("notes", event.target.value)}
                    className={textareaClassName}
                  />
                </div>

                <div className="flex justify-end sm:col-span-2 lg:col-span-4">
                  <Button
                    type="submit"
                    disabled={creating}
                    className="h-10 bg-[#f2b705] px-5 text-sm font-bold text-[#071416] hover:bg-[#eab308]"
                  >
                    <Plus className="size-4" />
                    <span>{creating ? "Criando..." : "Criar cliente"}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
          <CardHeader className="border-b border-[#1a363b] pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                  <Building2 className="size-4 text-[#f2b705]" />
                  <span>Lista de clientes</span>
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                  Dados cadastrados e pasta do Google Drive vinculada por
                  cliente.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="border-[#1a363b] bg-[#0b1a1d] text-[#f2b705]"
              >
                {visibleClients.length} cliente(s)
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {loading ? (
              <p className="m-0 py-4 text-sm text-[#94a8ac]">
                Carregando clientes...
              </p>
            ) : visibleClients.length === 0 ? (
              <p className="m-0 py-4 text-sm text-[#94a8ac]">
                Nenhum cliente encontrado.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {visibleClients.map((client) => {
                  const isEditing = editingId === client.id;
                  const isSaving = savingId === client.id;
                  const isDeleting = deletingId === client.id;

                  return (
                    <Card
                      key={client.id}
                      className="border border-[#1a363b] bg-[#0b1a1d] py-4 ring-0"
                    >
                      <CardContent className="flex flex-col gap-4">
                        {isEditing ? (
                          <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Nome do cliente
                                </Label>
                                <Input
                                  placeholder="Nome do cliente"
                                  value={editingForm.name}
                                  onChange={(event) =>
                                    updateEditingForm(
                                      "name",
                                      event.target.value
                                    )
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Contato oficial
                                </Label>
                                <Input
                                  placeholder="Contato oficial"
                                  value={editingForm.officialContact}
                                  onChange={(event) =>
                                    updateEditingForm(
                                      "officialContact",
                                      event.target.value
                                    )
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  WhatsApp / telefone
                                </Label>
                                <Input
                                  placeholder="WhatsApp / telefone"
                                  value={editingForm.phone}
                                  onChange={(event) =>
                                    updateEditingForm(
                                      "phone",
                                      event.target.value
                                    )
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Instagram
                                </Label>
                                <Input
                                  placeholder="@ do Instagram"
                                  value={editingForm.instagram}
                                  onChange={(event) =>
                                    updateEditingForm(
                                      "instagram",
                                      event.target.value
                                    )
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5 sm:col-span-2">
                                <Label className="text-xs text-[#94a8ac]">
                                  Endereço
                                </Label>
                                <Input
                                  placeholder="Endereço"
                                  value={editingForm.address}
                                  onChange={(event) =>
                                    updateEditingForm(
                                      "address",
                                      event.target.value
                                    )
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5 sm:col-span-2">
                                <Label className="text-xs text-[#94a8ac]">
                                  Pasta do Google Drive (Link ou ID)
                                </Label>
                                <Input
                                  placeholder="Pasta do Google Drive (Link ou ID)"
                                  value={editingForm.driveFolderId}
                                  onChange={(event) =>
                                    updateEditingForm(
                                      "driveFolderId",
                                      event.target.value
                                    )
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
                                <Label className="text-xs text-[#94a8ac]">
                                  Observações
                                </Label>
                                <textarea
                                  placeholder="Observações"
                                  value={editingForm.notes}
                                  onChange={(event) =>
                                    updateEditingForm(
                                      "notes",
                                      event.target.value
                                    )
                                  }
                                  className={textareaClassName}
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2.5">
                              <Button
                                type="button"
                                onClick={() => handleSave(client.id)}
                                disabled={isSaving}
                                className="h-9 bg-[#f2b705] px-4 text-sm font-bold text-[#071416] hover:bg-[#eab308]"
                              >
                                <Check className="size-4" />
                                <span>{isSaving ? "Salvando..." : "Salvar"}</span>
                              </Button>

                              <Button
                                type="button"
                                variant="outline"
                                onClick={cancelEdit}
                                disabled={isSaving}
                                className="h-9 border-[#1a363b] bg-[#0d2023] px-4 text-sm text-[#f8fafc] hover:bg-[#143035]"
                              >
                                <X className="size-4" />
                                <span>Cancelar</span>
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div className="min-w-0">
                                <h3 className="m-0 text-lg font-bold text-[#f8fafc]">
                                  {client.name}
                                </h3>
                              </div>

                              {client.driveFolderId?.trim() ? (
                                <a
                                  href={`https://drive.google.com/drive/folders/${client.driveFolderId}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-7 items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 no-underline transition-colors hover:bg-emerald-500/25"
                                >
                                  <FolderOpen className="size-3.5" />
                                  <span>Pasta Drive</span>
                                  <ExternalLink className="size-3" />
                                </a>
                              ) : (
                                <Badge
                                  variant="outline"
                                  className="h-6 border-[#1a363b] bg-[#0d2023] text-xs text-[#94a8ac]"
                                >
                                  Sem pasta Drive
                                </Badge>
                              )}
                            </div>

                            <div className="grid grid-cols-1 gap-2 text-xs text-[#94a8ac] sm:grid-cols-2">
                              <div className="flex items-center gap-2">
                                <User className="size-3.5 shrink-0 text-[#f2b705]" />
                                <span>
                                  Contato:{" "}
                                  <span className="text-[#f8fafc]">
                                    {client.officialContact?.trim() ||
                                      "Não informado"}
                                  </span>
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <Phone className="size-3.5 shrink-0 text-[#94a8ac]" />
                                <span>
                                  WhatsApp/telefone:{" "}
                                  <span className="text-[#f8fafc]">
                                    {client.phone?.trim() || "Não informado"}
                                  </span>
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <AtSign className="size-3.5 shrink-0 text-[#94a8ac]" />
                                <span>
                                  Instagram:{" "}
                                  <span className="text-[#f8fafc]">
                                    {client.instagram?.trim() || "Não informado"}
                                  </span>
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <MapPin className="size-3.5 shrink-0 text-[#94a8ac]" />
                                <span>
                                  Endereço:{" "}
                                  <span className="text-[#f8fafc]">
                                    {client.address?.trim() || "Não informado"}
                                  </span>
                                </span>
                              </div>

                              <div className="flex items-center gap-2 sm:col-span-2">
                                <HardDrive className="size-3.5 shrink-0 text-[#94a8ac]" />
                                <span className="min-w-0 break-all">
                                  Pasta Google Drive:{" "}
                                  {client.driveFolderId?.trim() ? (
                                    <a
                                      href={`https://drive.google.com/drive/folders/${client.driveFolderId}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[#f2b705] underline-offset-4 hover:underline"
                                    >
                                      {client.driveFolderId}
                                    </a>
                                  ) : (
                                    <span className="text-[#94a8ac]">
                                      Não configurada
                                    </span>
                                  )}
                                </span>
                              </div>
                            </div>

                            <div className="rounded-lg border border-[#1a363b] bg-[#071416] p-3 text-sm leading-relaxed text-[#f8fafc]/90">
                              {client.notes?.trim()
                                ? client.notes
                                : "Nenhuma observação cadastrada."}
                            </div>

                            {user.role === "admin" && (
                              <div className="flex flex-wrap gap-2.5 border-t border-[#1a363b] pt-3">
                                <Button
                                  type="button"
                                  onClick={() => startEdit(client)}
                                  className="h-9 bg-[#f2b705] px-3.5 text-xs font-bold text-[#071416] hover:bg-[#eab308]"
                                >
                                  <Pencil className="size-3.5" />
                                  <span>Editar</span>
                                </Button>

                                <Button
                                  type="button"
                                  variant="destructive"
                                  onClick={() => handleDelete(client.id)}
                                  disabled={isDeleting}
                                  className="h-9 border border-red-500/30 bg-red-500/15 px-3.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                                >
                                  <Trash2 className="size-3.5" />
                                  <span>
                                    {isDeleting ? "Excluindo..." : "Excluir"}
                                  </span>
                                </Button>
                              </div>
                            )}
                          </>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
