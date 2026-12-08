"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Calendar,
  ExternalLink,
  FileText,
  FolderOpen,
  HardDrive,
  Image as ImageIcon,
  Trash2,
  Upload,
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

type Client = {
  id: string;
  name: string;
};

type Content = {
  id: string;
  title: string;
  client?: Client | null;
};

type FileItem = {
  id: string;
  name: string;
  url: string;
  driveFileId?: string | null;
  driveFileUrl?: string | null;
  createdAt?: string;
  content?: Content | null;
};

export default function FilesPage() {
  const { user, loading: userLoading } = useCurrentUser({
    redirectToLogin: true,
  });

  const [files, setFiles] = useState<FileItem[]>([]);
  const [contents, setContents] = useState<Content[]>([]);
  const [contentId, setContentId] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load() {
    try {
      setLoading(true);

      const [filesResponse, contentsResponse] = await Promise.all([
        fetch("/api/files", {
          credentials: "include",
          cache: "no-store",
        }),
        fetch("/api/contents", {
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      const [filesData, contentsData] = await Promise.all([
        filesResponse.json(),
        contentsResponse.json(),
      ]);

      if (!filesResponse.ok) {
        throw new Error(filesData?.message || "Erro ao carregar arquivos.");
      }

      if (!contentsResponse.ok) {
        throw new Error(
          contentsData?.message || "Erro ao carregar conteúdos."
        );
      }

      setFiles(Array.isArray(filesData) ? filesData : []);
      setContents(Array.isArray(contentsData) ? contentsData : []);
    } catch (error) {
      console.error("Erro ao carregar arquivos:", error);
      alert(
        error instanceof Error
          ? error.message
          : "Erro ao carregar arquivos."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!userLoading && user) {
      load();
    }
  }, [userLoading, user]);

  const visibleFiles = useMemo(() => {
    if (!user) return [];

    if (user.role === "client" && user.client?.id) {
      return files.filter(
        (item) => item.content?.client?.id === user.client?.id
      );
    }

    return files;
  }, [files, user]);

  async function upload(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!file || !contentId) {
      alert("Selecione um conteúdo e um arquivo.");
      return;
    }

    try {
      setUploading(true);

      const form = new FormData();
      form.append("file", file);
      form.append("contentId", contentId);

      const response = await fetch("/api/files", {
        method: "POST",
        credentials: "include",
        body: form,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao enviar arquivo.");
      }

      setFile(null);
      setContentId("");

      const input = document.getElementById("file-input") as HTMLInputElement;
      if (input) input.value = "";

      await load();
    } catch (error) {
      console.error("Erro ao enviar arquivo:", error);
      alert(error instanceof Error ? error.message : "Erro ao enviar arquivo.");
    } finally {
      setUploading(false);
    }
  }

  async function deleteFile(fileId: string) {
    const confirmed = window.confirm(
      "Tem certeza que deseja excluir este arquivo?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(fileId);

      const response = await fetch(`/api/content-files/${fileId}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao excluir arquivo.");
      }

      await load();
    } catch (error) {
      console.error("Erro ao excluir arquivo:", error);
      alert(error instanceof Error ? error.message : "Erro ao excluir arquivo.");
    } finally {
      setDeletingId(null);
    }
  }

  if (userLoading || !user) {
    return null;
  }

  return (
    <AppShell title="Arquivos" subtitle="Central de arquivos por conteúdo.">
      <div className="flex flex-col gap-6">
        {user.role !== "client" && (
          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardHeader className="border-b border-[#1a363b] pb-4">
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                <Upload className="size-4 text-[#f2b705]" />
                <span>Enviar arquivo</span>
              </CardTitle>
              <CardDescription className="text-xs text-[#94a8ac]">
                Anexe imagens, vídeos ou documentos a um conteúdo cadastrado.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
              <form
                onSubmit={upload}
                className="grid grid-cols-1 gap-4 md:grid-cols-12"
              >
                <div className="flex flex-col gap-1.5 md:col-span-5">
                  <Label
                    htmlFor="file-content"
                    className="text-xs text-[#94a8ac]"
                  >
                    Conteúdo
                  </Label>
                  <select
                    id="file-content"
                    value={contentId}
                    onChange={(event) => setContentId(event.target.value)}
                    className="h-10 w-full rounded-lg border border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] outline-none transition-colors focus:border-[#f2b705] focus:ring-2 focus:ring-[#f2b705]/25"
                  >
                    <option value="">Selecione o conteúdo</option>
                    {contents.map((content) => (
                      <option key={content.id} value={content.id}>
                        {content.title}
                        {content.client?.name
                          ? ` • ${content.client.name}`
                          : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 md:col-span-5">
                  <Label
                    htmlFor="file-input"
                    className="text-xs text-[#94a8ac]"
                  >
                    Arquivo
                  </Label>
                  <Input
                    id="file-input"
                    type="file"
                    onChange={(event) =>
                      setFile(event.target.files?.[0] || null)
                    }
                    className="h-10 cursor-pointer border-[#1a363b] bg-[#071416] text-xs text-[#94a8ac] file:mr-3 file:rounded-md file:bg-[#122a2e] file:px-2.5 file:py-1 file:text-xs file:font-semibold file:text-[#f8fafc]"
                  />
                </div>

                <div className="flex items-end md:col-span-2">
                  <Button
                    type="submit"
                    disabled={uploading}
                    className="h-10 w-full bg-[#f2b705] text-sm font-bold text-[#071416] hover:bg-[#eab308]"
                  >
                    <Upload className="size-4" />
                    <span>{uploading ? "Enviando..." : "Enviar"}</span>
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
                  <FolderOpen className="size-4 text-[#f2b705]" />
                  <span>Biblioteca de arquivos</span>
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                  Arquivos anexados aos conteúdos e links sincronizados no
                  Google Drive.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="border-[#1a363b] bg-[#0b1a1d] text-[#f2b705]"
              >
                {visibleFiles.length} arquivo(s)
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {loading ? (
              <p className="m-0 py-4 text-sm text-[#94a8ac]">
                Carregando arquivos...
              </p>
            ) : visibleFiles.length === 0 ? (
              <p className="m-0 py-4 text-sm text-[#94a8ac]">
                Nenhum arquivo encontrado.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visibleFiles.map((item) => {
                  const viewUrl = `/api/files/${item.id}/view`;
                  const isImage = isImageFile(item.name);

                  return (
                    <Card
                      key={item.id}
                      className="flex flex-col justify-between border border-[#1a363b] bg-[#0b1a1d] py-0 ring-0"
                    >
                      <div className="flex flex-col">
                        {isImage ? (
                          <a
                            href={viewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block overflow-hidden border-b border-[#1a363b] bg-[#071416]"
                          >
                            <img
                              src={viewUrl}
                              alt={item.name}
                              className="h-44 w-full object-cover transition-transform duration-200 hover:scale-[1.02]"
                            />
                          </a>
                        ) : (
                          <div className="flex h-28 items-center justify-center border-b border-[#1a363b] bg-[#071416]">
                            <FileText className="size-10 text-[#f2b705]/70" />
                          </div>
                        )}

                        <div className="flex flex-col gap-2 p-4">
                          <div className="flex items-start gap-2">
                            {isImage ? (
                              <ImageIcon className="mt-0.5 size-4 shrink-0 text-[#f2b705]" />
                            ) : (
                              <FileText className="mt-0.5 size-4 shrink-0 text-[#f2b705]" />
                            )}
                            <strong className="line-clamp-2 text-sm leading-snug font-bold break-all text-[#f8fafc]">
                              {item.name}
                            </strong>
                          </div>

                          <div className="flex flex-col gap-1 text-xs text-[#94a8ac]">
                            <div className="flex items-center gap-1.5">
                              <FileText className="size-3.5 shrink-0" />
                              <span className="truncate">
                                Conteúdo:{" "}
                                <span className="text-[#f8fafc]">
                                  {item.content?.title || "Sem conteúdo"}
                                </span>
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <Building2 className="size-3.5 shrink-0 text-[#f2b705]" />
                              <span className="truncate">
                                Cliente:{" "}
                                <span className="text-[#f8fafc]">
                                  {item.content?.client?.name || "Sem cliente"}
                                </span>
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <Calendar className="size-3.5 shrink-0" />
                              <span>
                                Enviado em: {formatDate(item.createdAt)}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 border-t border-[#1a363b] px-4 py-3">
                        <a
                          href={viewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#1a363b] bg-[#0d2023] px-3 text-xs font-semibold text-[#f8fafc] no-underline transition-colors hover:bg-[#143035]"
                        >
                          <ExternalLink className="size-3.5 text-[#f2b705]" />
                          <span>
                            {isImage ? "Abrir imagem" : "Abrir arquivo"}
                          </span>
                        </a>

                        {item.driveFileUrl && (
                          <a
                            href={item.driveFileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-300 no-underline transition-colors hover:bg-emerald-500/25"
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
                            onClick={() => deleteFile(item.id)}
                            disabled={deletingId === item.id}
                            className="ml-auto h-8 border border-red-500/30 bg-red-500/15 px-2.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                          >
                            <Trash2 className="size-3.5" />
                            <span>
                              {deletingId === item.id ? "..." : "Excluir"}
                            </span>
                          </Button>
                        )}
                      </div>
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

function isImageFile(fileName: string) {
  const lower = fileName.toLowerCase();

  return (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".png") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".gif")
  );
}

function formatDate(date?: string) {
  if (!date) return "Sem data";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Sem data";
  }

  return parsed.toLocaleDateString("pt-BR");
}
