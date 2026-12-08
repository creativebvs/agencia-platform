"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  Paperclip,
  X,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
  driveFileUrl?: string | null;
  createdAt?: string;
};

type ContentItem = {
  id: string;
  title: string;
  type: string;
  status: string;
  scheduledDate?: string | null;
  caption?: string | null;
  description?: string | null;
  feedback?: string | null;
  approvalNote?: string | null;
  files?: ContentFile[];
  client: Client;
};

type DayCell = {
  date: Date;
  isCurrentMonth: boolean;
};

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

export default function CalendarPage() {
  const { user, loading: userLoading } = useCurrentUser({
    redirectToLogin: true,
  });

  const [contents, setContents] = useState<ContentItem[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedItem, setSelectedItem] = useState<ContentItem | null>(null);

  async function loadData(isClient: boolean) {
    try {
      const contentsRes = await fetch("/api/contents", { cache: "no-store" });
      const contentsData = await contentsRes.json();
      setContents(Array.isArray(contentsData) ? contentsData : []);

      if (!isClient) {
        const clientsRes = await fetch("/api/clients", { cache: "no-store" });
        const clientsData = await clientsRes.json();
        setClients(Array.isArray(clientsData) ? clientsData : []);
      } else {
        setClients([]);
      }
    } catch (error) {
      console.error("Erro ao carregar calendário:", error);
      alert("Erro ao carregar calendário.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!userLoading && user) {
      loadData(user.role === "client");
    }
  }, [userLoading, user]);

  useEffect(() => {
    if (!selectedItem) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSelectedItem(null);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedItem]);

  const visibleContents = useMemo(() => {
    if (!user) return [];

    if (user.role === "client") {
      const targetClientId = user.client?.id || user.clientId;
      if (!targetClientId) return [];
      return contents.filter((item) => item.client?.id === targetClientId);
    }

    return contents;
  }, [contents, user]);

  const filteredContents = useMemo(() => {
    return visibleContents.filter((item) => {
      if (!item.scheduledDate) return false;
      if (
        user?.role !== "client" &&
        selectedClientId &&
        item.client?.id !== selectedClientId
      ) {
        return false;
      }
      return true;
    });
  }, [visibleContents, selectedClientId, user]);

  const monthLabel = useMemo(() => {
    return currentMonth.toLocaleDateString("pt-BR", {
      month: "long",
      year: "numeric",
    });
  }, [currentMonth]);

  const days = useMemo(() => {
    return buildMonthGrid(currentMonth);
  }, [currentMonth]);

  function goToPreviousMonth() {
    setCurrentMonth((current) => {
      return new Date(current.getFullYear(), current.getMonth() - 1, 1);
    });
  }

  function goToNextMonth() {
    setCurrentMonth((current) => {
      return new Date(current.getFullYear(), current.getMonth() + 1, 1);
    });
  }

  if (userLoading || !user) {
    return null;
  }

  const reviewNote =
    selectedItem?.approvalNote?.trim() || selectedItem?.feedback?.trim() || "";

  return (
    <AppShell
      title="Calendário"
      subtitle="Calendário editorial dos conteúdos agendados."
    >
      <div className="flex flex-col gap-5">
        <Card className="border border-[#1a363b] bg-[#0d2023] py-3.5 ring-0">
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={goToPreviousMonth}
                aria-label="Mês anterior"
                className="border-[#1a363b] bg-[#0b1a1d] text-[#f8fafc] hover:bg-[#143035] hover:text-[#f2b705]"
              >
                <ChevronLeft className="size-4" />
              </Button>

              <div className="flex min-w-[200px] items-center justify-center gap-2 text-lg font-bold tracking-tight text-[#f8fafc]">
                <CalendarIcon className="size-4 text-[#f2b705]" />
                <span>{capitalize(monthLabel)}</span>
              </div>

              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={goToNextMonth}
                aria-label="Próximo mês"
                className="border-[#1a363b] bg-[#0b1a1d] text-[#f8fafc] hover:bg-[#143035] hover:text-[#f2b705]"
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>

            {user.role !== "client" && (
              <select
                value={selectedClientId}
                onChange={(e) => setSelectedClientId(e.target.value)}
                aria-label="Filtrar por cliente"
                className="h-10 min-w-[220px] rounded-lg border border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] outline-none transition-colors focus:border-[#f2b705] focus:ring-2 focus:ring-[#f2b705]/25"
              >
                <option value="">Todos os clientes</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
            )}
          </CardContent>
        </Card>

        {loading ? (
          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardContent className="py-6 text-sm text-[#94a8ac]">
              Carregando calendário...
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="overflow-x-auto pb-1">
              <div className="min-w-[820px]">
                <div className="mb-2.5 grid grid-cols-7 gap-2.5">
                  {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(
                    (day) => (
                      <div
                        key={day}
                        className="rounded-lg border border-[#1a363b] bg-[#0b1a1d] px-3 py-2 text-center text-xs font-bold tracking-wider text-[#94a8ac] uppercase"
                      >
                        {day}
                      </div>
                    )
                  )}
                </div>

                <div className="grid grid-cols-7 gap-2.5">
                  {days.map((day) => {
                    const items = getContentsForDay(filteredContents, day.date);
                    const isToday = isSameDate(day.date, new Date());

                    return (
                      <div
                        key={day.date.toISOString()}
                        className={cn(
                          "flex min-h-[156px] flex-col rounded-xl border bg-[#0d2023] p-2.5 transition-opacity",
                          isToday
                            ? "border-[#f2b705] bg-[#10262a]"
                            : "border-[#1a363b]",
                          day.isCurrentMonth ? "opacity-100" : "opacity-40"
                        )}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span
                            className={cn(
                              "inline-flex h-6 min-w-6 items-center justify-center rounded-md px-1.5 text-xs font-bold",
                              isToday
                                ? "bg-[#f2b705] text-[#071416]"
                                : "text-[#f8fafc]"
                            )}
                          >
                            {day.date.getDate()}
                          </span>
                          {items.length > 0 && (
                            <span className="text-[10px] font-semibold text-[#94a8ac]">
                              {items.length}
                            </span>
                          )}
                        </div>

                        <div className="flex flex-col gap-1.5">
                          {items.length === 0 ? (
                            <span className="text-xs text-[#94a8ac]/40">—</span>
                          ) : (
                            items.map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setSelectedItem(item)}
                                style={{
                                  borderLeftColor: getStatusColor(item.status),
                                }}
                                className="w-full cursor-pointer rounded-lg border border-l-4 border-[#1a363b] bg-[#0b1a1d] p-2 text-left text-[#f8fafc] transition-colors hover:border-[#2a545c] hover:bg-[#132b30]"
                              >
                                <div className="line-clamp-2 text-xs leading-snug font-bold text-[#f8fafc]">
                                  {item.title}
                                </div>
                                <div className="mt-1 truncate text-[11px] text-[#94a8ac]">
                                  {item.client?.name} • {item.type}
                                </div>
                                <div className="mt-0.5 text-[10px] font-medium text-[#94a8ac]">
                                  {getStatusLabel(item.status)}
                                </div>
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            <Card className="border border-[#1a363b] bg-[#0d2023] py-4 ring-0">
              <CardContent className="flex flex-col gap-3">
                <div className="text-xs font-bold tracking-wider text-[#94a8ac] uppercase">
                  Legenda de status
                </div>

                <div className="flex flex-wrap gap-3">
                  <Legend color="#94a8ac" label="Rascunho" />
                  <Legend color="#38bdf8" label="Em revisão" />
                  <Legend color="#f2b705" label="Aguardando cliente" />
                  <Legend color="#22c55e" label="Aprovado" />
                  <Legend color="#06b6d4" label="Publicado" />
                  <Legend color="#ef4444" label="Ajustes solicitados" />
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      {selectedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => setSelectedItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes de ${selectedItem.title}`}
        >
          <Card
            className="max-h-[90vh] w-full max-w-[760px] overflow-y-auto border border-[#1a363b] bg-[#0d2023] py-5 ring-0"
            onClick={(e) => e.stopPropagation()}
          >
            <CardContent className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-3 border-b border-[#1a363b] pb-4">
                <div className="min-w-0">
                  <h3 className="m-0 mb-2 text-xl font-bold tracking-tight text-[#f8fafc]">
                    {selectedItem.title}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#94a8ac]">
                    {selectedItem.client?.name && (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#f8fafc]">
                        <Building2 className="size-3.5 text-[#f2b705]" />
                        <span>{selectedItem.client.name}</span>
                      </span>
                    )}
                    <Badge
                      variant="secondary"
                      className="h-5 bg-[#122a2e] px-2 text-xs text-[#f8fafc] capitalize"
                    >
                      {selectedItem.type}
                    </Badge>
                    <span className="inline-flex items-center gap-1">
                      <CalendarIcon className="size-3.5" />
                      <span>
                        Agendado:{" "}
                        {formatScheduledDate(selectedItem.scheduledDate)}
                      </span>
                    </span>
                    <StatusBadge status={selectedItem.status} />
                  </div>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Fechar detalhes"
                  className="shrink-0 border-[#1a363b] bg-[#0b1a1d] text-[#f8fafc] hover:bg-[#143035]"
                >
                  <X className="size-4" />
                </Button>
              </div>

              <div className="flex flex-col gap-4">
                {selectedItem.caption && (
                  <div className="flex flex-col gap-1.5">
                    <div className="text-xs font-bold tracking-wider text-[#94a8ac] uppercase">
                      Legenda
                    </div>
                    <div className="rounded-lg border border-[#1a363b] bg-[#0b1a1d] p-3 text-sm leading-relaxed whitespace-pre-wrap text-[#f8fafc]">
                      {selectedItem.caption}
                    </div>
                  </div>
                )}

                {selectedItem.description && (
                  <div className="flex flex-col gap-1.5">
                    <div className="text-xs font-bold tracking-wider text-[#94a8ac] uppercase">
                      Descrição
                    </div>
                    <div className="rounded-lg border border-[#1a363b] bg-[#0b1a1d] p-3 text-sm leading-relaxed whitespace-pre-wrap text-[#f8fafc]">
                      {selectedItem.description}
                    </div>
                  </div>
                )}

                {reviewNote && (
                  <div className="flex flex-col gap-1.5">
                    <div className="text-xs font-bold tracking-wider text-[#f2b705] uppercase">
                      Observação de aprovação / ajuste
                    </div>
                    <div className="rounded-lg border border-[#f2b705]/30 bg-[#f2b705]/10 p-3 text-sm leading-relaxed whitespace-pre-wrap text-[#f8fafc]">
                      {reviewNote}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-[#94a8ac] uppercase">
                    <Paperclip className="size-3.5 text-[#f2b705]" />
                    <span>Arquivos anexados</span>
                  </div>

                  {!selectedItem.files || selectedItem.files.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-[#1a363b] bg-[#0b1a1d] p-3.5 text-xs text-[#94a8ac]">
                      Nenhum arquivo anexado.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {selectedItem.files.map((file) => {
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
                                <div className="flex flex-wrap items-center gap-2">
                                  {file.driveFileUrl && (
                                    <a
                                      href={file.driveFileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex h-7 items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2.5 text-xs font-semibold text-emerald-300 no-underline hover:bg-emerald-500/25"
                                    >
                                      <HardDrive className="size-3.5" />
                                      <span>Ver no Drive</span>
                                    </a>
                                  )}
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
                                <div className="flex flex-wrap items-center gap-2">
                                  {file.driveFileUrl && (
                                    <a
                                      href={file.driveFileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex h-7 items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2.5 text-xs font-semibold text-emerald-300 no-underline hover:bg-emerald-500/25"
                                    >
                                      <HardDrive className="size-3.5" />
                                      <span>Ver no Drive</span>
                                    </a>
                                  )}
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
                            <div className="flex flex-wrap items-center gap-2">
                              {file.driveFileUrl && (
                                <a
                                  href={file.driveFileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 no-underline hover:bg-emerald-500/25"
                                >
                                  <HardDrive className="size-3.5" />
                                  <span>Ver no Drive</span>
                                </a>
                              )}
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
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#1a363b] pt-4">
                {(selectedItem.status === "approved" ||
                  selectedItem.status === "published") &&
                  selectedItem.client?.driveFolderId && (
                    <a
                      href={`https://drive.google.com/drive/folders/${selectedItem.client.driveFolderId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3.5 text-xs font-bold text-emerald-300 no-underline transition-colors hover:bg-emerald-500/25"
                    >
                      <FolderOpen className="size-3.5" />
                      <span>Abrir pasta no Google Drive</span>
                    </a>
                  )}

                {user.role !== "client" && (
                  <Link
                    href="/contents"
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#f2b705] px-4 text-xs font-bold text-[#071416] no-underline transition-colors hover:bg-[#eab308]"
                  >
                    <span>Abrir em Conteúdos</span>
                  </Link>
                )}

                {user.role === "client" &&
                  selectedItem.status === "waiting_client" && (
                    <Link
                      href="/client/approvals"
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#f2b705] px-4 text-xs font-bold text-[#071416] no-underline transition-colors hover:bg-[#eab308]"
                    >
                      <span>Ir para Aprovação</span>
                    </Link>
                  )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setSelectedItem(null)}
                  className="h-9 border-[#1a363b] bg-[#0b1a1d] px-4 text-xs font-semibold text-[#f8fafc] hover:bg-[#143035]"
                >
                  Fechar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </AppShell>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <Badge
      variant="outline"
      className="h-6 border-[#1a363b] bg-[#0b1a1d] px-2.5 text-xs font-medium text-[#f8fafc]"
    >
      <span
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span>{label}</span>
    </Badge>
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
        "h-5 shrink-0 px-2 text-xs font-semibold",
        config.className
      )}
    >
      {config.label}
    </Badge>
  );
}

function buildMonthGrid(baseDate: Date): DayCell[] {
  const year = baseDate.getFullYear();
  const month = baseDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const startDayOfWeek = firstDayOfMonth.getDay();

  const gridStart = new Date(year, month, 1 - startDayOfWeek);

  const result: DayCell[] = [];

  for (let i = 0; i < 42; i += 1) {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + i);

    result.push({
      date,
      isCurrentMonth: date.getMonth() === month,
    });
  }

  return result;
}

function getContentsForDay(contents: ContentItem[], targetDate: Date) {
  return contents.filter((item) => {
    if (!item.scheduledDate) return false;

    const date = new Date(item.scheduledDate);

    if (Number.isNaN(date.getTime())) return false;

    return (
      date.getDate() === targetDate.getDate() &&
      date.getMonth() === targetDate.getMonth() &&
      date.getFullYear() === targetDate.getFullYear()
    );
  });
}

function isSameDate(a: Date, b: Date) {
  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  );
}

function getStatusLabel(status: string) {
  if (status === "draft") return "Rascunho";
  if (status === "in_review") return "Em revisão";
  if (status === "approved") return "Aprovado";
  if (status === "published") return "Publicado";
  if (status === "waiting_client") return "Aguardando cliente";
  if (status === "changes_requested") return "Ajustes solicitados";
  return status;
}

function getStatusColor(status: string) {
  if (status === "draft") return "#94a8ac";
  if (status === "in_review") return "#38bdf8";
  if (status === "approved") return "#22c55e";
  if (status === "published") return "#06b6d4";
  if (status === "waiting_client") return "#f2b705";
  if (status === "changes_requested") return "#ef4444";
  return "#94a8ac";
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
