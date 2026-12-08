"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  History,
  MessageSquare,
  Paperclip,
  RotateCcw,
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
import { cn } from "@/lib/utils";

type ContentFile = {
  id: string;
  name: string;
  url: string;
  createdAt?: string;
};

type Content = {
  id: string;
  title: string;
  type: string;
  status: string;
  caption?: string | null;
  description?: string | null;
  scheduledDate?: string | null;
  approvalNote?: string | null;
  feedback?: string | null;
  files?: ContentFile[];
};

type BannerState = {
  type: "success" | "error";
  message: string;
} | null;

const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".gif"];
const VIDEO_EXTENSIONS = [".mp4", ".mov", ".webm"];

function isImageFile(fileName: string) {
  const lower = fileName.toLowerCase();
  return IMAGE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function isVideoFile(fileName: string) {
  const lower = fileName.toLowerCase();
  return VIDEO_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function formatScheduledDate(scheduledDate?: string | null) {
  if (!scheduledDate) return "Sem data";
  const date = new Date(scheduledDate);
  if (Number.isNaN(date.getTime())) return "Sem data";
  return date.toLocaleDateString("pt-BR");
}

export default function ClientApprovalsPage() {
  const { user, loading: userLoading } = useCurrentUser({
    redirectToLogin: true,
  });

  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ [key: string]: string }>({});
  const [selectedContentId, setSelectedContentId] = useState<string | null>(
    null
  );
  const [modalError, setModalError] = useState<string | null>(null);
  const [banner, setBanner] = useState<BannerState>(null);

  async function loadData() {
    try {
      const res = await fetch("/api/contents", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      setContents(Array.isArray(data) ? data : []);
    } catch {
      setBanner({
        type: "error",
        message: "Erro ao carregar conteúdos.",
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleAction(id: string, action: "approve" | "reject") {
    setModalError(null);
    setBanner(null);

    try {
      const currentFeedback = feedback[id] || "";

      if (action === "reject" && !currentFeedback.trim()) {
        setModalError("Digite o motivo do ajuste antes de enviar.");
        return;
      }

      setProcessingId(id);

      const res = await fetch(`/api/contents/${id}/approve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          action,
          feedback: currentFeedback,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || "Erro ao atualizar conteúdo.");
      }

      setFeedback((prev) => ({ ...prev, [id]: "" }));
      setSelectedContentId(null);
      setModalError(null);

      await loadData();

      setBanner({
        type: "success",
        message:
          action === "approve"
            ? "Conteúdo aprovado com sucesso."
            : "Solicitação de ajuste enviada com sucesso.",
      });
    } catch (error) {
      setModalError(
        error instanceof Error ? error.message : "Erro ao atualizar conteúdo."
      );
    } finally {
      setProcessingId(null);
    }
  }

  useEffect(() => {
    if (!userLoading && user) {
      loadData();
    }
  }, [userLoading, user]);

  useEffect(() => {
    if (!selectedContentId) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !processingId) {
        setSelectedContentId(null);
        setModalError(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedContentId, processingId]);

  const pending = useMemo(
    () => contents.filter((c) => c.status === "waiting_client"),
    [contents]
  );

  const recentHistory = useMemo(
    () =>
      contents.filter(
        (c) =>
          c.status === "approved" ||
          c.status === "changes_requested" ||
          c.status === "published"
      ),
    [contents]
  );

  const selectedContent = useMemo(
    () => contents.find((c) => c.id === selectedContentId) || null,
    [contents, selectedContentId]
  );

  function openContentModal(id: string) {
    setModalError(null);
    setSelectedContentId(id);
  }

  function closeContentModal() {
    if (processingId) return;
    setSelectedContentId(null);
    setModalError(null);
  }

  if (userLoading || !user) return null;

  return (
    <AppShell
      title="Aprovações"
      subtitle="Aprove ou solicite ajustes nos seus conteúdos"
    >
      <div className="flex flex-col gap-6">
        {banner && (
          <div
            className={cn(
              "flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
              banner.type === "success"
                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
                : "border-red-500/40 bg-red-500/15 text-red-200"
            )}
          >
            <span>{banner.message}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              onClick={() => setBanner(null)}
              aria-label="Fechar aviso"
              className="text-current hover:bg-white/10"
            >
              <X className="size-3.5" />
            </Button>
          </div>
        )}

        {loading ? (
          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardContent className="py-6 text-sm text-[#94a8ac]">
              Carregando...
            </CardContent>
          </Card>
        ) : (
          <>
            <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
              <CardHeader className="border-b border-[#1a363b] pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                      <Clock className="size-4 text-[#f2b705]" />
                      <span>Aguardando aprovação</span>
                    </CardTitle>
                    <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                      Clique em um conteúdo para visualizar os arquivos e enviar
                      sua resposta.
                    </CardDescription>
                  </div>
                  <Badge className="bg-[#f2b705] font-bold text-[#071416]">
                    {pending.length}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="pt-4">
                {pending.length === 0 ? (
                  <div className="flex items-center gap-2.5 rounded-xl border border-[#1a363b] bg-[#0b1a1d] p-4 text-sm text-[#94a8ac]">
                    <CheckCircle2 className="size-4 text-emerald-400" />
                    <span>
                      Tudo aprovado por aqui. Nenhum conteúdo pendente.
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    {pending.map((item) => {
                      const fileCount = item.files?.length || 0;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openContentModal(item.id)}
                          className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1a363b] bg-[#0b1a1d] px-4 py-3.5 text-left text-[#f8fafc] transition-colors hover:border-[#f2b705]/50 hover:bg-[#11272b]"
                        >
                          <div className="flex min-w-0 flex-col gap-1.5">
                            <div className="text-base font-bold text-[#f8fafc]">
                              {item.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#94a8ac]">
                              <Badge
                                variant="secondary"
                                className="h-5 bg-[#122a2e] px-2 text-xs text-[#f8fafc] capitalize"
                              >
                                {item.type}
                              </Badge>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="size-3.5" />
                                <span>
                                  Agendado:{" "}
                                  {formatScheduledDate(item.scheduledDate)}
                                </span>
                              </span>
                              {fileCount > 0 && (
                                <Badge
                                  variant="outline"
                                  className="h-5 border-[#f2b705]/35 bg-[#f2b705]/10 px-2 text-xs font-semibold text-[#f2b705]"
                                >
                                  <Paperclip className="size-3" />
                                  <span>{fileCount} arquivo(s)</span>
                                </Badge>
                              )}
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1.5 text-xs font-bold whitespace-nowrap text-[#f2b705]">
                            <span>Ver detalhes</span>
                            <ArrowRight className="size-3.5" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {recentHistory.length > 0 && (
              <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
                <CardHeader className="border-b border-[#1a363b] pb-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                        <History className="size-4 text-[#94a8ac]" />
                        <span>Histórico recente</span>
                      </CardTitle>
                      <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                        Conteúdos já aprovados, publicados ou com ajuste
                        solicitado.
                      </CardDescription>
                    </div>
                    <Badge
                      variant="outline"
                      className="border-[#1a363b] bg-[#0b1a1d] text-[#94a8ac]"
                    >
                      {recentHistory.length}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="pt-4">
                  <div className="flex flex-col gap-2.5">
                    {recentHistory.map((item) => {
                      const fileCount = item.files?.length || 0;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => openContentModal(item.id)}
                          className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-4 rounded-xl border border-[#1a363b] bg-[#0b1a1d]/80 px-4 py-3.5 text-left text-[#f8fafc] transition-colors hover:border-[#2a545c] hover:bg-[#11272b]"
                        >
                          <div className="flex min-w-0 flex-col gap-1.5">
                            <div className="text-sm font-bold text-[#f8fafc]">
                              {item.title}
                            </div>
                            <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#94a8ac]">
                              <Badge
                                variant="secondary"
                                className="h-5 bg-[#122a2e] px-2 text-xs text-[#f8fafc] capitalize"
                              >
                                {item.type}
                              </Badge>
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="size-3.5" />
                                <span>
                                  Agendado:{" "}
                                  {formatScheduledDate(item.scheduledDate)}
                                </span>
                              </span>
                              {fileCount > 0 && (
                                <Badge
                                  variant="outline"
                                  className="h-5 border-[#1a363b] bg-[#0d2023] px-2 text-xs text-[#94a8ac]"
                                >
                                  <Paperclip className="size-3" />
                                  <span>{fileCount} arquivo(s)</span>
                                </Badge>
                              )}
                            </div>
                          </div>

                          <StatusBadge status={item.status} />
                        </button>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      {selectedContent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={closeContentModal}
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes de ${selectedContent.title}`}
        >
          <Card
            className="max-h-[90vh] w-full max-w-[760px] overflow-y-auto border border-[#1a363b] bg-[#0d2023] py-5 ring-0"
            onClick={(e) => e.stopPropagation()}
          >
            <CardContent className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-3 border-b border-[#1a363b] pb-4">
                <div className="min-w-0">
                  <h3 className="m-0 mb-2 text-xl font-bold tracking-tight text-[#f8fafc]">
                    {selectedContent.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#94a8ac]">
                    <Badge
                      variant="secondary"
                      className="h-5 bg-[#122a2e] px-2 text-xs text-[#f8fafc] capitalize"
                    >
                      {selectedContent.type}
                    </Badge>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="size-3.5" />
                      <span>
                        Agendado:{" "}
                        {formatScheduledDate(selectedContent.scheduledDate)}
                      </span>
                    </span>
                    <StatusBadge status={selectedContent.status} />
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={closeContentModal}
                  disabled={processingId === selectedContent.id}
                  aria-label="Fechar detalhes"
                  className="shrink-0 border-[#1a363b] bg-[#0b1a1d] text-[#f8fafc] hover:bg-[#143035]"
                >
                  <X className="size-4" />
                </Button>
              </div>

              <div className="flex flex-col gap-4">
                {selectedContent.caption && (
                  <div className="flex flex-col gap-1.5">
                    <div className="text-xs font-bold tracking-wider text-[#94a8ac] uppercase">
                      Legenda
                    </div>
                    <div className="rounded-lg border border-[#1a363b] bg-[#0b1a1d] p-3 text-sm leading-relaxed whitespace-pre-wrap text-[#f8fafc]">
                      {selectedContent.caption}
                    </div>
                  </div>
                )}

                {selectedContent.description && (
                  <div className="flex flex-col gap-1.5">
                    <div className="text-xs font-bold tracking-wider text-[#94a8ac] uppercase">
                      Descrição
                    </div>
                    <div className="rounded-lg border border-[#1a363b] bg-[#0b1a1d] p-3 text-sm leading-relaxed whitespace-pre-wrap text-[#f8fafc]">
                      {selectedContent.description}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#94a8ac] uppercase">
                    <Paperclip className="size-3.5 text-[#f2b705]" />
                    <span>Arquivos anexados</span>
                  </div>

                  {!selectedContent.files ||
                  selectedContent.files.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#1a363b] bg-[#0b1a1d] p-4 text-xs text-[#94a8ac]">
                      Nenhum arquivo anexado neste conteúdo.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {selectedContent.files.map((file) => {
                        const viewUrl = `/api/files/${file.id}/view`;

                        if (isImageFile(file.name)) {
                          return (
                            <div
                              key={file.id}
                              className="overflow-hidden rounded-xl border border-[#1a363b] bg-[#0b1a1d]"
                            >
                              <a
                                href={viewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block bg-[#071416] text-center"
                                title={`Abrir ${file.name} em nova aba`}
                              >
                                <img
                                  src={viewUrl}
                                  alt={file.name}
                                  className="mx-auto block max-h-[420px] max-w-full object-contain"
                                />
                              </a>
                              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1a363b] px-3.5 py-2.5">
                                <span className="text-xs break-all text-[#f8fafc]">
                                  {file.name}
                                </span>
                                <a
                                  href={viewUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[#f2b705] underline-offset-4 hover:underline"
                                >
                                  <span>Abrir em nova aba</span>
                                  <ExternalLink className="size-3" />
                                </a>
                              </div>
                            </div>
                          );
                        }

                        if (isVideoFile(file.name)) {
                          return (
                            <div
                              key={file.id}
                              className="overflow-hidden rounded-xl border border-[#1a363b] bg-[#0b1a1d]"
                            >
                              <video
                                controls
                                src={viewUrl}
                                className="block max-h-[420px] w-full bg-black"
                              />
                              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#1a363b] px-3.5 py-2.5">
                                <span className="text-xs break-all text-[#f8fafc]">
                                  {file.name}
                                </span>
                                <a
                                  href={viewUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-medium text-[#f2b705] underline-offset-4 hover:underline"
                                >
                                  <span>Abrir em nova aba</span>
                                  <ExternalLink className="size-3" />
                                </a>
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={file.id}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1a363b] bg-[#0b1a1d] px-3.5 py-3"
                          >
                            <span className="inline-flex items-center gap-2 text-xs break-all text-[#f8fafc]">
                              <FileText className="size-4 shrink-0 text-[#f2b705]" />
                              <span>{file.name}</span>
                            </span>
                            <a
                              href={viewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1a363b] bg-[#0d2023] px-3 text-xs font-semibold text-[#f8fafc] no-underline hover:bg-[#143035]"
                            >
                              <span>Abrir em nova aba</span>
                              <ExternalLink className="size-3" />
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {selectedContent.status === "waiting_client" ? (
                  <div className="flex flex-col gap-3 border-t border-[#1a363b] pt-4">
                    {modalError && (
                      <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-sm text-red-200">
                        {modalError}
                      </div>
                    )}

                    <label className="flex flex-col gap-2 text-xs font-semibold text-[#94a8ac]">
                      <span className="inline-flex items-center gap-1.5">
                        <MessageSquare className="size-3.5 text-[#f2b705]" />
                        <span>Observação / Feedback</span>
                      </span>
                      <textarea
                        placeholder="Escreva um comentário ou descreva o ajuste desejado..."
                        value={feedback[selectedContent.id] || ""}
                        onChange={(e) =>
                          setFeedback((prev) => ({
                            ...prev,
                            [selectedContent.id]: e.target.value,
                          }))
                        }
                        className="min-h-[90px] w-full resize-y rounded-lg border border-[#1a363b] bg-[#071416] px-3 py-2.5 text-sm font-normal text-[#f8fafc] placeholder:text-[#94a8ac]/70 outline-none transition-colors focus:border-[#f2b705] focus:ring-2 focus:ring-[#f2b705]/25"
                      />
                    </label>

                    <div className="flex flex-wrap justify-end gap-2.5">
                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() =>
                          handleAction(selectedContent.id, "reject")
                        }
                        disabled={processingId === selectedContent.id}
                        className="h-10 border border-red-500/35 bg-red-500/15 px-4 text-sm font-bold text-red-200 hover:bg-red-500/25"
                      >
                        <RotateCcw className="size-4" />
                        <span>
                          {processingId === selectedContent.id
                            ? "Enviando..."
                            : "Pedir ajuste"}
                        </span>
                      </Button>

                      <Button
                        type="button"
                        onClick={() =>
                          handleAction(selectedContent.id, "approve")
                        }
                        disabled={processingId === selectedContent.id}
                        className="h-10 bg-[#f2b705] px-5 text-sm font-bold text-[#071416] hover:bg-[#eab308]"
                      >
                        <CheckCircle2 className="size-4" />
                        <span>
                          {processingId === selectedContent.id
                            ? "Enviando..."
                            : "Aprovar"}
                        </span>
                      </Button>
                    </div>
                  </div>
                ) : (
                  (selectedContent.feedback ||
                    selectedContent.approvalNote) && (
                    <div className="flex flex-col gap-1.5 border-t border-[#1a363b] pt-4">
                      <div className="text-xs font-bold tracking-wider text-[#f2b705] uppercase">
                        Registro da revisão
                      </div>
                      <div className="rounded-lg border border-[#f2b705]/30 bg-[#f2b705]/10 p-3 text-sm leading-relaxed whitespace-pre-wrap text-[#f8fafc]">
                        {selectedContent.feedback ||
                          selectedContent.approvalNote}
                      </div>
                    </div>
                  )
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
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
      label: "Aguardando aprovação",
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
