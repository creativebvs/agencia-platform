"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  Check,
  ExternalLink,
  FileText,
  HardDrive,
  MessageSquare,
  Paperclip,
  Pencil,
  Plus,
  Send,
  Tag,
  Trash2,
  Upload,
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
  driveFolderId?: string | null;
};

type ContentFile = {
  id: string;
  name: string;
  url: string;
  driveFileId?: string | null;
  driveFileUrl?: string | null;
  createdAt?: string;
};

type ContentItem = {
  id: string;
  title: string;
  type: string;
  caption?: string | null;
  description?: string | null;
  status: string;
  approvalNote?: string | null;
  scheduledDate?: string | null;
  client: Client;
  files: ContentFile[];
};

type ContentForm = {
  title: string;
  type: string;
  caption: string;
  description: string;
  status: string;
  scheduledDate: string;
  clientId: string;
};

const initialForm: ContentForm = {
  title: "",
  type: "post",
  caption: "",
  description: "",
  status: "draft",
  scheduledDate: "",
  clientId: "",
};

const selectClassName =
  "h-10 w-full rounded-lg border border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] outline-none transition-colors focus:border-[#f2b705] focus:ring-2 focus:ring-[#f2b705]/25 disabled:cursor-not-allowed disabled:opacity-50";

const textareaClassName =
  "min-h-[92px] w-full resize-y rounded-lg border border-[#1a363b] bg-[#071416] px-3 py-2.5 text-sm text-[#f8fafc] placeholder:text-[#94a8ac]/70 outline-none transition-colors focus:border-[#f2b705] focus:ring-2 focus:ring-[#f2b705]/25";

const inputClassName =
  "h-10 border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] placeholder:text-[#94a8ac]/70 focus-visible:border-[#f2b705] focus-visible:ring-[#f2b705]/25";

export default function ContentsPage() {
  const { user, loading: userLoading } = useCurrentUser({
    redirectToLogin: true,
  });

  const [contents, setContents] = useState<ContentItem[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState<ContentForm>(initialForm);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingForm, setEditingForm] = useState<ContentForm>(initialForm);
  const [savingEditId, setSavingEditId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [sendingApprovalId, setSendingApprovalId] = useState<string | null>(
    null
  );
  const [uploadingForContentId, setUploadingForContentId] = useState<
    string | null
  >(null);
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const [sendingDriveId, setSendingDriveId] = useState<string | null>(null);

  async function loadData() {
    try {
      setLoading(true);

      const contentsRes = await fetch("/api/contents", {
        credentials: "include",
        cache: "no-store",
      });

      const contentsData = await contentsRes.json();

      if (!contentsRes.ok) {
        throw new Error(contentsData?.message || "Erro ao carregar conteúdos.");
      }

      const clientsRes = await fetch("/api/clients", {
        credentials: "include",
        cache: "no-store",
      });

      const clientsData = await clientsRes.json();

      if (!clientsRes.ok) {
        throw new Error(clientsData?.message || "Erro ao carregar clientes.");
      }

      setContents(Array.isArray(contentsData) ? contentsData : []);
      setClients(Array.isArray(clientsData) ? clientsData : []);
    } catch (error) {
      console.error("Erro ao carregar conteúdos:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Erro ao carregar dados da página."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!userLoading && user) {
      loadData();
    }
  }, [userLoading, user]);

  const visibleContents = useMemo(() => {
    if (!user) return [];

    if (user.role === "client" && user.client?.id) {
      return contents.filter(
        (content) => content.client?.id === user.client?.id
      );
    }

    return contents;
  }, [contents, user]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim() || !form.type || !form.clientId) {
      alert("Preencha título, tipo e cliente.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch("/api/contents", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao criar conteúdo.");
      }

      setForm(initialForm);
      await loadData();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao criar conteúdo.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEdit(content: ContentItem) {
    setEditingId(content.id);
    setEditingForm({
      title: content.title || "",
      type: content.type || "post",
      caption: content.caption || "",
      description: content.description || "",
      status: content.status || "draft",
      scheduledDate: content.scheduledDate
        ? formatDateForInput(content.scheduledDate)
        : "",
      clientId: content.client?.id || "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingForm(initialForm);
  }

  async function handleSaveEdit(contentId: string) {
    if (!editingForm.title.trim() || !editingForm.type || !editingForm.clientId) {
      alert("Preencha título, tipo e cliente.");
      return;
    }

    try {
      setSavingEditId(contentId);

      const response = await fetch(`/api/contents/${contentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(editingForm),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao editar conteúdo.");
      }

      cancelEdit();
      await loadData();
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error ? error.message : "Erro ao editar conteúdo."
      );
    } finally {
      setSavingEditId(null);
    }
  }

  async function handleDelete(contentId: string) {
    const confirmed = window.confirm(
      "Tem certeza que deseja excluir este conteúdo?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(contentId);

      const response = await fetch(`/api/contents/${contentId}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao excluir conteúdo.");
      }

      if (editingId === contentId) {
        cancelEdit();
      }

      await loadData();
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error ? error.message : "Erro ao excluir conteúdo."
      );
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSendToApproval(contentId: string) {
    try {
      setSendingApprovalId(contentId);

      const response = await fetch(`/api/contents/${contentId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          status: "waiting_client",
          approvalNote: "",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao enviar para aprovação.");
      }

      await loadData();
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error
          ? error.message
          : "Erro ao enviar para aprovação."
      );
    } finally {
      setSendingApprovalId(null);
    }
  }

  async function handleUploadFile(contentId: string, file: File | null) {
    if (!file) {
      alert("Selecione um arquivo.");
      return;
    }

    try {
      setUploadingForContentId(contentId);

      const formData = new FormData();
      formData.append("file", file);
      formData.append("contentId", contentId);

      const response = await fetch("/api/files", {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao anexar arquivo.");
      }

      await loadData();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao anexar arquivo.");
    } finally {
      setUploadingForContentId(null);
    }
  }

  async function handleSendToDrive(contentId: string) {
    try {
      setSendingDriveId(contentId);

      const response = await fetch(`/api/contents/${contentId}/drive`, {
        method: "POST",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data?.message || "Erro ao enviar arquivos para o Google Drive."
        );
      }

      alert(data?.message || "Envio para o Google Drive concluído.");
      await loadData();
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error
          ? error.message
          : "Erro ao enviar arquivos para o Google Drive."
      );
    } finally {
      setSendingDriveId(null);
    }
  }

  async function handleDeleteFile(fileId: string) {
    const confirmed = window.confirm(
      "Tem certeza que deseja excluir este arquivo?"
    );

    if (!confirmed) return;

    try {
      setDeletingFileId(fileId);

      const response = await fetch(`/api/content-files/${fileId}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao excluir arquivo.");
      }

      await loadData();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao excluir arquivo.");
    } finally {
      setDeletingFileId(null);
    }
  }

  if (userLoading || !user) {
    return null;
  }

  return (
    <AppShell
      title="Conteúdos"
      subtitle="Cadastro, gestão e anexos dos conteúdos da agência."
    >
      <div className="flex flex-col gap-6">
        {user.role !== "client" && (
          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardHeader className="border-b border-[#1a363b] pb-4">
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                <Plus className="size-4 text-[#f2b705]" />
                <span>Novo conteúdo</span>
              </CardTitle>
              <CardDescription className="text-xs text-[#94a8ac]">
                Cadastre um novo post, vídeo, story ou campanha para um cliente.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
              <form
                onSubmit={handleCreate}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5"
              >
                <div className="flex flex-col gap-1.5 lg:col-span-2">
                  <Label htmlFor="create-title" className="text-xs text-[#94a8ac]">
                    Título
                  </Label>
                  <Input
                    id="create-title"
                    type="text"
                    placeholder="Título do conteúdo"
                    value={form.title}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        title: event.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="create-type" className="text-xs text-[#94a8ac]">
                    Tipo
                  </Label>
                  <select
                    id="create-type"
                    value={form.type}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        type: event.target.value,
                      }))
                    }
                    className={selectClassName}
                  >
                    <option value="post">Post</option>
                    <option value="reel">Reel</option>
                    <option value="story">Story</option>
                    <option value="campanha">Campanha</option>
                    <option value="video">Vídeo</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="create-status" className="text-xs text-[#94a8ac]">
                    Status
                  </Label>
                  <select
                    id="create-status"
                    value={form.status}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        status: event.target.value,
                      }))
                    }
                    className={selectClassName}
                  >
                    <option value="draft">Rascunho</option>
                    <option value="in_review">Em revisão</option>
                    <option value="waiting_client">Aguardando cliente</option>
                    <option value="approved">Aprovado</option>
                    <option value="published">Publicado</option>
                    <option value="changes_requested">
                      Ajustes solicitados
                    </option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="create-client" className="text-xs text-[#94a8ac]">
                    Cliente
                  </Label>
                  <select
                    id="create-client"
                    value={form.clientId}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        clientId: event.target.value,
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

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="create-date" className="text-xs text-[#94a8ac]">
                    Data agendada
                  </Label>
                  <Input
                    id="create-date"
                    type="date"
                    value={form.scheduledDate}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        scheduledDate: event.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
                  <Label
                    htmlFor="create-caption"
                    className="text-xs text-[#94a8ac]"
                  >
                    Legenda
                  </Label>
                  <Input
                    id="create-caption"
                    type="text"
                    placeholder="Legenda do post"
                    value={form.caption}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        caption: event.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-5">
                  <Label
                    htmlFor="create-description"
                    className="text-xs text-[#94a8ac]"
                  >
                    Descrição / observações
                  </Label>
                  <textarea
                    id="create-description"
                    placeholder="Descrição / observações"
                    value={form.description}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        description: event.target.value,
                      }))
                    }
                    className={textareaClassName}
                  />
                </div>

                <div className="flex justify-end sm:col-span-2 lg:col-span-5">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-10 bg-[#f2b705] px-5 text-sm font-bold text-[#071416] hover:bg-[#eab308]"
                  >
                    <Plus className="size-4" />
                    <span>{submitting ? "Salvando..." : "Criar conteúdo"}</span>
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
                  <FileText className="size-4 text-[#f2b705]" />
                  <span>Lista de conteúdos</span>
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                  Gerencie aprovações, anexos e sincronização com o Google Drive.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="border-[#1a363b] bg-[#0b1a1d] text-[#f2b705]"
              >
                {visibleContents.length} conteúdo(s)
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {loading ? (
              <p className="m-0 py-4 text-sm text-[#94a8ac]">
                Carregando conteúdos...
              </p>
            ) : visibleContents.length === 0 ? (
              <p className="m-0 py-4 text-sm text-[#94a8ac]">
                Nenhum conteúdo cadastrado ainda.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {visibleContents.map((content) => {
                  const isEditing = editingId === content.id;
                  const isSaving = savingEditId === content.id;
                  const isDeleting = deletingId === content.id;
                  const isSending = sendingApprovalId === content.id;
                  const isUploading = uploadingForContentId === content.id;
                  const isSendingDrive = sendingDriveId === content.id;
                  const hasPendingDriveFiles = content.files.some(
                    (file) => !file.driveFileId
                  );
                  const canSendToDrive =
                    Boolean(content.client?.driveFolderId) &&
                    content.files.length > 0 &&
                    (content.status === "approved" || hasPendingDriveFiles);

                  return (
                    <Card
                      key={content.id}
                      className="border border-[#1a363b] bg-[#0b1a1d] py-4 ring-0"
                    >
                      <CardContent className="flex flex-col gap-4">
                        {isEditing ? (
                          <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
                              <div className="flex flex-col gap-1.5 lg:col-span-2">
                                <Label className="text-xs text-[#94a8ac]">
                                  Título
                                </Label>
                                <Input
                                  type="text"
                                  placeholder="Título"
                                  value={editingForm.title}
                                  onChange={(event) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      title: event.target.value,
                                    }))
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Tipo
                                </Label>
                                <select
                                  value={editingForm.type}
                                  onChange={(event) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      type: event.target.value,
                                    }))
                                  }
                                  className={selectClassName}
                                >
                                  <option value="post">Post</option>
                                  <option value="reel">Reel</option>
                                  <option value="story">Story</option>
                                  <option value="campanha">Campanha</option>
                                  <option value="video">Vídeo</option>
                                </select>
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Status
                                </Label>
                                <select
                                  value={editingForm.status}
                                  onChange={(event) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      status: event.target.value,
                                    }))
                                  }
                                  className={selectClassName}
                                >
                                  <option value="draft">Rascunho</option>
                                  <option value="in_review">Em revisão</option>
                                  <option value="waiting_client">
                                    Aguardando cliente
                                  </option>
                                  <option value="approved">Aprovado</option>
                                  <option value="published">Publicado</option>
                                  <option value="changes_requested">
                                    Ajustes solicitados
                                  </option>
                                </select>
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Cliente
                                </Label>
                                <select
                                  value={editingForm.clientId}
                                  onChange={(event) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      clientId: event.target.value,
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

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Data agendada
                                </Label>
                                <Input
                                  type="date"
                                  value={editingForm.scheduledDate}
                                  onChange={(event) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      scheduledDate: event.target.value,
                                    }))
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
                                <Label className="text-xs text-[#94a8ac]">
                                  Legenda
                                </Label>
                                <Input
                                  type="text"
                                  placeholder="Legenda"
                                  value={editingForm.caption}
                                  onChange={(event) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      caption: event.target.value,
                                    }))
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Descrição
                                </Label>
                                <textarea
                                  placeholder="Descrição"
                                  value={editingForm.description}
                                  onChange={(event) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      description: event.target.value,
                                    }))
                                  }
                                  className={textareaClassName}
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2.5">
                              <Button
                                type="button"
                                onClick={() => handleSaveEdit(content.id)}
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
                                  {content.title}
                                </h3>
                                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#94a8ac]">
                                  <span className="inline-flex items-center gap-1.5">
                                    <Building2 className="size-3.5 text-[#f2b705]" />
                                    <span>
                                      {content.client?.name || "Sem cliente"}
                                    </span>
                                  </span>
                                  <span className="inline-flex items-center gap-1.5 capitalize">
                                    <Tag className="size-3.5 text-[#94a8ac]" />
                                    <span>{content.type}</span>
                                  </span>
                                  <span className="inline-flex items-center gap-1.5">
                                    <Calendar className="size-3.5 text-[#94a8ac]" />
                                    <span>
                                      {formatDate(content.scheduledDate)}
                                    </span>
                                  </span>
                                </div>
                              </div>

                              <StatusBadge status={content.status} />
                            </div>

                            <div className="grid gap-2 text-sm">
                              <div className="text-[#94a8ac]">
                                <span className="font-semibold text-[#f8fafc]">
                                  Legenda:{" "}
                                </span>
                                {content.caption?.trim() || "Sem legenda"}
                              </div>

                              <div className="leading-relaxed whitespace-pre-wrap text-[#f8fafc]/90">
                                {content.description?.trim() || "Sem descrição"}
                              </div>
                            </div>

                            {content.approvalNote?.trim() ? (
                              <div className="rounded-lg border border-[#f2b705]/30 bg-[#f2b705]/10 p-3.5 text-sm text-[#f8fafc]">
                                <div className="mb-1 flex items-center gap-1.5 text-xs font-bold tracking-wide text-[#f2b705] uppercase">
                                  <MessageSquare className="size-3.5" />
                                  <span>Comentário de aprovação</span>
                                </div>
                                <div className="whitespace-pre-wrap">
                                  {content.approvalNote}
                                </div>
                              </div>
                            ) : null}

                            <div className="border-t border-[#1a363b] pt-4">
                              <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wide text-[#94a8ac] uppercase">
                                <Paperclip className="size-3.5 text-[#f2b705]" />
                                <span>
                                  Arquivos anexados ({content.files.length})
                                </span>
                              </div>

                              {content.files.length === 0 ? (
                                <p className="m-0 text-xs text-[#94a8ac]">
                                  Nenhum arquivo anexado.
                                </p>
                              ) : (
                                <div className="flex flex-col gap-2">
                                  {content.files.map((file) => (
                                    <div
                                      key={file.id}
                                      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#1a363b] bg-[#071416] px-3 py-2.5"
                                    >
                                      <a
                                        href={`/api/files/${file.id}/view`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex min-w-0 items-center gap-2 text-sm font-medium break-all text-[#f8fafc] underline-offset-4 hover:text-[#f2b705] hover:underline"
                                      >
                                        <ExternalLink className="size-3.5 shrink-0 text-[#94a8ac]" />
                                        <span>{file.name}</span>
                                      </a>

                                      <div className="flex flex-wrap items-center gap-2">
                                        {file.driveFileUrl && (
                                          <a
                                            href={file.driveFileUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex h-7 items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2.5 text-xs font-semibold text-emerald-300 no-underline transition-colors hover:bg-emerald-500/25"
                                          >
                                            <HardDrive className="size-3.5" />
                                            <span>Ver no Drive</span>
                                          </a>
                                        )}

                                        {user.role !== "client" && (
                                          <Button
                                            type="button"
                                            variant="destructive"
                                            size="sm"
                                            onClick={() =>
                                              handleDeleteFile(file.id)
                                            }
                                            disabled={deletingFileId === file.id}
                                            className="h-7 border border-red-500/30 bg-red-500/15 px-2.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                                          >
                                            <Trash2 className="size-3.5" />
                                            <span>
                                              {deletingFileId === file.id
                                                ? "..."
                                                : "Excluir"}
                                            </span>
                                          </Button>
                                        )}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}

                              {user.role !== "client" && (
                                <div className="mt-3">
                                  <Label
                                    htmlFor={`upload-${content.id}`}
                                    className="mb-1.5 text-xs text-[#94a8ac]"
                                  >
                                    <Upload className="size-3.5 text-[#f2b705]" />
                                    <span>Anexar novo arquivo</span>
                                  </Label>
                                  <Input
                                    id={`upload-${content.id}`}
                                    type="file"
                                    onChange={(event) =>
                                      handleUploadFile(
                                        content.id,
                                        event.target.files?.[0] || null
                                      )
                                    }
                                    className="h-10 cursor-pointer border-[#1a363b] bg-[#071416] text-xs text-[#94a8ac] file:mr-3 file:rounded-md file:bg-[#122a2e] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#f8fafc]"
                                  />

                                  {isUploading && (
                                    <div className="mt-2 text-xs text-[#f2b705]">
                                      Enviando arquivo...
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>

                            {user.role !== "client" && (
                              <div className="flex flex-wrap items-center gap-2.5 border-t border-[#1a363b] pt-4">
                                <Button
                                  type="button"
                                  onClick={() => startEdit(content)}
                                  className="h-9 bg-[#f2b705] px-3.5 text-xs font-bold text-[#071416] hover:bg-[#eab308]"
                                >
                                  <Pencil className="size-3.5" />
                                  <span>Editar</span>
                                </Button>

                                {content.status !== "waiting_client" && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                      handleSendToApproval(content.id)
                                    }
                                    disabled={isSending}
                                    className="h-9 border-[#1a363b] bg-[#0d2023] px-3.5 text-xs font-semibold text-[#f8fafc] hover:bg-[#143035]"
                                  >
                                    <Send className="size-3.5 text-[#f2b705]" />
                                    <span>
                                      {isSending
                                        ? "Enviando..."
                                        : "Enviar para aprovação"}
                                    </span>
                                  </Button>
                                )}

                                {canSendToDrive && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() =>
                                      handleSendToDrive(content.id)
                                    }
                                    disabled={isSendingDrive}
                                    className="h-9 border-emerald-500/35 bg-emerald-500/15 px-3.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 hover:text-emerald-200"
                                  >
                                    <HardDrive className="size-3.5" />
                                    <span>
                                      {isSendingDrive
                                        ? "Enviando ao Drive..."
                                        : "Enviar para o Drive"}
                                    </span>
                                  </Button>
                                )}

                                <Button
                                  type="button"
                                  variant="destructive"
                                  onClick={() => handleDelete(content.id)}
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

function StatusBadge({ status }: { status: string }) {
  const configMap: Record<string, { label: string; className: string }> = {
    draft: {
      label: "Rascunho",
      className: "border-[#1a363b] bg-[#122a2e] text-[#94a8ac]",
    },
    in_review: {
      label: "Em revisão",
      className: "border-sky-500/30 bg-sky-500/15 text-sky-300",
    },
    waiting_client: {
      label: "Aguardando cliente",
      className: "border-[#f2b705]/40 bg-[#f2b705]/15 text-[#f2b705]",
    },
    approved: {
      label: "Aprovado",
      className: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
    },
    published: {
      label: "Publicado",
      className: "border-cyan-500/30 bg-cyan-500/15 text-cyan-300",
    },
    changes_requested: {
      label: "Ajustes solicitados",
      className: "border-red-500/35 bg-red-500/15 text-red-300",
    },
  };

  const config = configMap[status] || {
    label: status,
    className: "border-[#1a363b] bg-[#122a2e] text-[#f8fafc]",
  };

  return (
    <Badge
      variant="outline"
      className={cn(
        "h-6 shrink-0 px-2.5 text-xs font-semibold",
        config.className
      )}
    >
      {config.label}
    </Badge>
  );
}

function formatDate(date?: string | null) {
  if (!date) return "Sem data";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Sem data";
  }

  return parsed.toLocaleDateString("pt-BR");
}

function formatDateForInput(date: string) {
  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const day = String(parsed.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}
