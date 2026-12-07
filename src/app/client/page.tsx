"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import { useCurrentUser } from "@/hooks/useCurrentUser";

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

function getStatusLabel(status: string) {
  if (status === "draft") return "Rascunho";
  if (status === "in_review") return "Em revisão";
  if (status === "waiting_client") return "Aguardando aprovação";
  if (status === "approved") return "Aprovado";
  if (status === "published") return "Publicado";
  if (status === "changes_requested") return "Ajustes solicitados";
  return status;
}

function getStatusColor(status: string) {
  if (status === "waiting_client") return "#f39c12";
  if (status === "approved") return "#27ae60";
  if (status === "published") return "#8e44ad";
  if (status === "changes_requested") return "#d35400";
  if (status === "in_review") return "#2980b9";
  return "#7f8c8d";
}

export default function ClientPage() {
  const { user, loading: userLoading } = useCurrentUser({ redirectToLogin: true });

  const [contents, setContents] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ [key: string]: string }>({});
  const [selectedContentId, setSelectedContentId] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);
  const [banner, setBanner] = useState<BannerState>(null);

  async function loadData() {
    try {
      const res = await fetch("/api/contents", { cache: "no-store" });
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
      title={`Olá, ${user.name}`}
      subtitle="Aprove ou solicite ajustes nos seus conteúdos"
    >
      {banner && (
        <div
          style={{
            ...bannerStyle,
            ...(banner.type === "success" ? bannerSuccessStyle : bannerErrorStyle),
          }}
        >
          <span>{banner.message}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            style={bannerCloseBtnStyle}
            aria-label="Fechar aviso"
          >
            ✕
          </button>
        </div>
      )}

      {loading ? (
        <div style={box}>Carregando...</div>
      ) : (
        <>
          <section style={sectionStyle}>
            <div style={sectionHeaderStyle}>
              <h2 style={title}>Aguardando aprovação</h2>
              <span style={counterBadgeStyle}>{pending.length}</span>
            </div>

            {pending.length === 0 ? (
              <div style={emptyBoxStyle}>Tudo aprovado por aqui. Nenhum conteúdo pendente.</div>
            ) : (
              <div style={list}>
                {pending.map((item) => {
                  const fileCount = item.files?.length || 0;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openContentModal(item.id)}
                      style={listItemButtonStyle}
                    >
                      <div style={listItemMainStyle}>
                        <div style={listItemTitleStyle}>{item.title}</div>
                        <div style={listItemMetaRowStyle}>
                          <span style={typeTagStyle}>{item.type}</span>
                          <span>Agendado: {formatScheduledDate(item.scheduledDate)}</span>
                          {fileCount > 0 && (
                            <span style={fileCountBadgeStyle}>
                              {fileCount} arquivo(s)
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={listItemActionHintStyle}>Ver detalhes →</div>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          {recentHistory.length > 0 && (
            <section style={sectionStyle}>
              <div style={sectionHeaderStyle}>
                <h2 style={title}>Histórico recente</h2>
                <span style={counterBadgeStyle}>{recentHistory.length}</span>
              </div>

              <div style={list}>
                {recentHistory.map((item) => {
                  const fileCount = item.files?.length || 0;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openContentModal(item.id)}
                      style={historyItemButtonStyle}
                    >
                      <div style={listItemMainStyle}>
                        <div style={listItemTitleStyle}>{item.title}</div>
                        <div style={listItemMetaRowStyle}>
                          <span style={typeTagStyle}>{item.type}</span>
                          <span>Agendado: {formatScheduledDate(item.scheduledDate)}</span>
                          {fileCount > 0 && (
                            <span style={fileCountBadgeStyle}>
                              {fileCount} arquivo(s)
                            </span>
                          )}
                        </div>
                      </div>

                      <span
                        style={{
                          ...statusBadgeStyle,
                          borderColor: getStatusColor(item.status),
                          color: "#fff",
                        }}
                      >
                        <span
                          style={{
                            ...statusDotStyle,
                            backgroundColor: getStatusColor(item.status),
                          }}
                        />
                        {getStatusLabel(item.status)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      {selectedContent && (
        <div style={modalOverlayStyle} onClick={closeContentModal}>
          <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <div style={{ minWidth: 0 }}>
                <h3 style={modalTitleStyle}>{selectedContent.title}</h3>
                <div style={modalMetaRowStyle}>
                  <span style={typeTagStyle}>{selectedContent.type}</span>
                  <span>
                    Agendado: {formatScheduledDate(selectedContent.scheduledDate)}
                  </span>
                  <span
                    style={{
                      ...statusBadgeStyle,
                      borderColor: getStatusColor(selectedContent.status),
                    }}
                  >
                    <span
                      style={{
                        ...statusDotStyle,
                        backgroundColor: getStatusColor(selectedContent.status),
                      }}
                    />
                    {getStatusLabel(selectedContent.status)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={closeContentModal}
                disabled={processingId === selectedContent.id}
                style={modalCloseBtnStyle}
                aria-label="Fechar detalhes"
              >
                ✕
              </button>
            </div>

            <div style={modalBodyStyle}>
              {selectedContent.caption && (
                <div style={detailBlockStyle}>
                  <div style={detailLabelStyle}>Legenda</div>
                  <div style={detailTextStyle}>{selectedContent.caption}</div>
                </div>
              )}

              {selectedContent.description && (
                <div style={detailBlockStyle}>
                  <div style={detailLabelStyle}>Descrição</div>
                  <div style={detailTextStyle}>{selectedContent.description}</div>
                </div>
              )}

              <div style={detailBlockStyle}>
                <div style={detailLabelStyle}>Arquivos anexados</div>

                {!selectedContent.files || selectedContent.files.length === 0 ? (
                  <div style={emptyFilesBoxStyle}>
                    Nenhum arquivo anexado neste conteúdo.
                  </div>
                ) : (
                  <div style={filesGridStyle}>
                    {selectedContent.files.map((file) => {
                      const viewUrl = `/api/files/${file.id}/view`;

                      if (isImageFile(file.name)) {
                        return (
                          <div key={file.id} style={fileCardStyle}>
                            <a
                              href={viewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={mediaLinkWrapperStyle}
                              title={`Abrir ${file.name} em nova aba`}
                            >
                              <img
                                src={viewUrl}
                                alt={file.name}
                                style={imagePreviewStyle}
                              />
                            </a>
                            <div style={fileFooterStyle}>
                              <span style={fileNameStyle}>{file.name}</span>
                              <a
                                href={viewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={openLinkStyle}
                              >
                                Abrir em nova aba
                              </a>
                            </div>
                          </div>
                        );
                      }

                      if (isVideoFile(file.name)) {
                        return (
                          <div key={file.id} style={fileCardStyle}>
                            <video
                              controls
                              src={viewUrl}
                              style={videoPreviewStyle}
                            />
                            <div style={fileFooterStyle}>
                              <span style={fileNameStyle}>{file.name}</span>
                              <a
                                href={viewUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={openLinkStyle}
                              >
                                Abrir em nova aba
                              </a>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={file.id} style={genericFileCardStyle}>
                          <div style={fileNameStyle}>{file.name}</div>
                          <a
                            href={viewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={openFileButtonStyle}
                          >
                            Abrir em nova aba
                          </a>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {selectedContent.status === "waiting_client" ? (
                <div style={approvalSectionStyle}>
                  {modalError && (
                    <div style={{ ...bannerStyle, ...bannerErrorStyle, marginBottom: 12 }}>
                      <span>{modalError}</span>
                    </div>
                  )}

                  <label style={feedbackLabelStyle}>
                    <span>Observação / Feedback</span>
                    <textarea
                      placeholder="Escreva um comentário ou descreva o ajuste desejado..."
                      value={feedback[selectedContent.id] || ""}
                      onChange={(e) =>
                        setFeedback((prev) => ({
                          ...prev,
                          [selectedContent.id]: e.target.value,
                        }))
                      }
                      style={textarea}
                    />
                  </label>

                  <div style={modalActionsStyle}>
                    <button
                      type="button"
                      onClick={() => handleAction(selectedContent.id, "reject")}
                      disabled={processingId === selectedContent.id}
                      style={rejectBtn}
                    >
                      {processingId === selectedContent.id
                        ? "Enviando..."
                        : "Pedir ajuste"}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleAction(selectedContent.id, "approve")}
                      disabled={processingId === selectedContent.id}
                      style={approveBtn}
                    >
                      {processingId === selectedContent.id
                        ? "Enviando..."
                        : "Aprovar"}
                    </button>
                  </div>
                </div>
              ) : (
                (selectedContent.feedback || selectedContent.approvalNote) && (
                  <div style={detailBlockStyle}>
                    <div style={detailLabelStyle}>Registro da revisão</div>
                    <div style={detailTextStyle}>
                      {selectedContent.feedback || selectedContent.approvalNote}
                    </div>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

const bannerStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  padding: "12px 16px",
  borderRadius: 10,
  marginBottom: 20,
  fontSize: 14,
};

const bannerSuccessStyle: CSSProperties = {
  background: "rgba(39, 174, 96, 0.15)",
  border: "1px solid #27ae60",
  color: "#d5f5e3",
};

const bannerErrorStyle: CSSProperties = {
  background: "rgba(192, 57, 43, 0.18)",
  border: "1px solid #c0392b",
  color: "#fadbd8",
};

const bannerCloseBtnStyle: CSSProperties = {
  background: "transparent",
  border: "none",
  color: "inherit",
  cursor: "pointer",
  fontSize: 14,
  padding: 4,
};

const box: CSSProperties = {
  background: "#111",
  border: "1px solid #2a2a2a",
  padding: 16,
  borderRadius: 12,
  color: "#aaa",
};

const sectionStyle: CSSProperties = {
  background: "#111",
  border: "1px solid #2a2a2a",
  borderRadius: 12,
  padding: 20,
  marginBottom: 24,
};

const sectionHeaderStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  marginBottom: 16,
};

const title: CSSProperties = {
  margin: 0,
  fontSize: 20,
};

const counterBadgeStyle: CSSProperties = {
  padding: "2px 10px",
  borderRadius: 999,
  background: "#222",
  border: "1px solid #333",
  color: "#ddd",
  fontSize: 12,
  fontWeight: "bold",
};

const emptyBoxStyle: CSSProperties = {
  padding: 16,
  borderRadius: 10,
  background: "#161616",
  border: "1px solid #262626",
  color: "#999",
  fontSize: 14,
};

const list: CSSProperties = {
  display: "grid",
  gap: 10,
};

const listItemButtonStyle: CSSProperties = {
  width: "100%",
  textAlign: "left",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 16,
  flexWrap: "wrap",
  background: "#1a1a1a",
  border: "1px solid #2c2c2c",
  borderRadius: 10,
  padding: "14px 16px",
  color: "#fff",
  cursor: "pointer",
};

const historyItemButtonStyle: CSSProperties = {
  ...listItemButtonStyle,
  background: "#151515",
  border: "1px solid #242424",
};

const listItemMainStyle: CSSProperties = {
  display: "grid",
  gap: 6,
  minWidth: 0,
};

const listItemTitleStyle: CSSProperties = {
  fontSize: 16,
  fontWeight: "bold",
  color: "#fff",
};

const listItemMetaRowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  flexWrap: "wrap",
  fontSize: 13,
  color: "#bdbdbd",
};

const typeTagStyle: CSSProperties = {
  padding: "3px 8px",
  borderRadius: 6,
  background: "#262626",
  color: "#e0e0e0",
  fontSize: 12,
  textTransform: "capitalize",
};

const fileCountBadgeStyle: CSSProperties = {
  padding: "3px 8px",
  borderRadius: 999,
  background: "#202a36",
  border: "1px solid #2f4358",
  color: "#c5dff8",
  fontSize: 12,
};

const listItemActionHintStyle: CSSProperties = {
  fontSize: 13,
  fontWeight: "bold",
  color: "#fff",
  whiteSpace: "nowrap",
};

const statusBadgeStyle: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  padding: "4px 10px",
  borderRadius: 999,
  border: "1px solid #333",
  background: "#1c1c1c",
  fontSize: 12,
  color: "#eee",
  whiteSpace: "nowrap",
};

const statusDotStyle: CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: 999,
  display: "inline-block",
};

const modalOverlayStyle: CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 100,
  background: "rgba(0, 0, 0, 0.75)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
};

const modalCardStyle: CSSProperties = {
  width: "100%",
  maxWidth: 760,
  maxHeight: "90vh",
  overflowY: "auto",
  background: "#111",
  border: "1px solid #2a2a2a",
  borderRadius: 14,
  padding: 22,
  boxSizing: "border-box",
};

const modalHeaderStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: 12,
  paddingBottom: 16,
  borderBottom: "1px solid #222",
  marginBottom: 18,
};

const modalTitleStyle: CSSProperties = {
  margin: 0,
  marginBottom: 8,
  fontSize: 22,
};

const modalMetaRowStyle: CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  flexWrap: "wrap",
  fontSize: 13,
  color: "#bdbdbd",
};

const modalCloseBtnStyle: CSSProperties = {
  background: "#1a1a1a",
  border: "1px solid #333",
  color: "#fff",
  width: 34,
  height: 34,
  borderRadius: 8,
  cursor: "pointer",
  flexShrink: 0,
};

const modalBodyStyle: CSSProperties = {
  display: "grid",
  gap: 18,
};

const detailBlockStyle: CSSProperties = {
  display: "grid",
  gap: 8,
};

const detailLabelStyle: CSSProperties = {
  fontSize: 12,
  fontWeight: "bold",
  textTransform: "uppercase",
  letterSpacing: 0.5,
  color: "#9a9a9a",
};

const detailTextStyle: CSSProperties = {
  background: "#181818",
  border: "1px solid #262626",
  borderRadius: 10,
  padding: 12,
  fontSize: 14,
  lineHeight: 1.5,
  color: "#ececec",
  whiteSpace: "pre-wrap",
};

const emptyFilesBoxStyle: CSSProperties = {
  background: "#181818",
  border: "1px dashed #333",
  borderRadius: 10,
  padding: 14,
  color: "#999",
  fontSize: 14,
};

const filesGridStyle: CSSProperties = {
  display: "grid",
  gap: 14,
};

const fileCardStyle: CSSProperties = {
  background: "#181818",
  border: "1px solid #2a2a2a",
  borderRadius: 10,
  overflow: "hidden",
};

const mediaLinkWrapperStyle: CSSProperties = {
  display: "block",
  background: "#0d0d0d",
  textAlign: "center",
};

const imagePreviewStyle: CSSProperties = {
  display: "block",
  maxWidth: "100%",
  maxHeight: 420,
  margin: "0 auto",
  objectFit: "contain",
};

const videoPreviewStyle: CSSProperties = {
  display: "block",
  width: "100%",
  maxHeight: 420,
  background: "#000",
};

const fileFooterStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  flexWrap: "wrap",
  padding: "10px 12px",
  borderTop: "1px solid #242424",
};

const genericFileCardStyle: CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  flexWrap: "wrap",
  background: "#181818",
  border: "1px solid #2a2a2a",
  borderRadius: 10,
  padding: "12px 14px",
};

const fileNameStyle: CSSProperties = {
  fontSize: 13,
  color: "#e0e0e0",
  wordBreak: "break-word",
};

const openLinkStyle: CSSProperties = {
  fontSize: 13,
  color: "#7fb3ff",
  textDecoration: "underline",
  whiteSpace: "nowrap",
};

const openFileButtonStyle: CSSProperties = {
  padding: "8px 12px",
  borderRadius: 8,
  background: "#262626",
  border: "1px solid #3a3a3a",
  color: "#fff",
  textDecoration: "none",
  fontSize: 13,
  fontWeight: "bold",
  whiteSpace: "nowrap",
};

const approvalSectionStyle: CSSProperties = {
  paddingTop: 16,
  borderTop: "1px solid #222",
  display: "grid",
  gap: 12,
};

const feedbackLabelStyle: CSSProperties = {
  display: "grid",
  gap: 8,
  fontSize: 13,
  color: "#d0d0d0",
};

const textarea: CSSProperties = {
  width: "100%",
  minHeight: 88,
  background: "#181818",
  border: "1px solid #333",
  color: "#fff",
  borderRadius: 8,
  padding: 10,
  fontFamily: "inherit",
  fontSize: 14,
  boxSizing: "border-box",
  resize: "vertical",
};

const modalActionsStyle: CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
  gap: 10,
  flexWrap: "wrap",
};

const approveBtn: CSSProperties = {
  background: "#27ae60",
  color: "#fff",
  fontWeight: "bold",
  border: "none",
  padding: "10px 18px",
  borderRadius: 8,
  cursor: "pointer",
};

const rejectBtn: CSSProperties = {
  background: "#c0392b",
  color: "#fff",
  fontWeight: "bold",
  border: "none",
  padding: "10px 18px",
  borderRadius: 8,
  cursor: "pointer",
};
