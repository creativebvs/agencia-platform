"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import { useCurrentUser } from "@/hooks/useCurrentUser";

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
  const { user, loading: userLoading } = useCurrentUser({ redirectToLogin: true });

  const [contents, setContents] = useState<ContentItem[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);

  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedClientId, setSelectedClientId] = useState("");
  const [selectedItem, setSelectedItem] = useState<ContentItem | null>(null);
  const [hoveredItemId, setHoveredItemId] = useState<string | null>(null);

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
      <section style={toolbarStyle}>
        <div style={monthNavStyle}>
          <button type="button" onClick={goToPreviousMonth} style={navButtonStyle}>
            ←
          </button>

          <div style={monthLabelStyle}>{capitalize(monthLabel)}</div>

          <button type="button" onClick={goToNextMonth} style={navButtonStyle}>
            →
          </button>
        </div>

        {user.role !== "client" && (
          <div>
            <select
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              style={selectStyle}
            >
              <option value="">Todos os clientes</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {loading ? (
        <div style={loadingBoxStyle}>Carregando calendário...</div>
      ) : (
        <>
          <div style={weekHeaderStyle}>
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => (
              <div key={day} style={weekHeaderCellStyle}>
                {day}
              </div>
            ))}
          </div>

          <div style={gridStyle}>
            {days.map((day) => {
              const items = getContentsForDay(filteredContents, day.date);
              const isToday = isSameDate(day.date, new Date());

              return (
                <div
                  key={day.date.toISOString()}
                  style={{
                    ...dayCellStyle,
                    opacity: day.isCurrentMonth ? 1 : 0.35,
                    borderColor: isToday ? "#ffffff" : "#2a2a2a",
                  }}
                >
                  <div style={dayHeaderStyle}>
                    <span style={dayNumberStyle}>{day.date.getDate()}</span>
                  </div>

                  <div style={eventsListStyle}>
                    {items.length === 0 ? (
                      <span style={emptyTextStyle}>—</span>
                    ) : (
                      items.map((item) => {
                        const isHovered = hoveredItemId === item.id;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setSelectedItem(item)}
                            onMouseEnter={() => setHoveredItemId(item.id)}
                            onMouseLeave={() =>
                              setHoveredItemId((curr) =>
                                curr === item.id ? null : curr
                              )
                            }
                            style={{
                              ...eventCardButtonStyle,
                              borderLeft: `4px solid ${getStatusColor(item.status)}`,
                              background: isHovered ? "#242424" : "#1a1a1a",
                              borderTopColor: isHovered ? "#3f3f3f" : "#2a2a2a",
                              borderRightColor: isHovered ? "#3f3f3f" : "#2a2a2a",
                              borderBottomColor: isHovered ? "#3f3f3f" : "#2a2a2a",
                            }}
                          >
                            <div style={eventTitleStyle}>{item.title}</div>
                            <div style={eventMetaStyle}>
                              {item.client?.name} • {item.type}
                            </div>
                            <div style={eventMetaStyle}>
                              {getStatusLabel(item.status)}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <section style={legendSectionStyle}>
            <div style={legendTitleStyle}>Legenda de status</div>

            <div style={legendItemsStyle}>
              <Legend color="#7f8c8d" label="Rascunho" />
              <Legend color="#2980b9" label="Em revisão" />
              <Legend color="#f39c12" label="Aguardando cliente" />
              <Legend color="#27ae60" label="Aprovado" />
              <Legend color="#8e44ad" label="Publicado" />
              <Legend color="#d35400" label="Ajustes solicitados" />
            </div>
          </section>
        </>
      )}

      {selectedItem && (
        <div
          style={modalOverlayStyle}
          onClick={() => setSelectedItem(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Detalhes de ${selectedItem.title}`}
        >
          <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <div style={{ minWidth: 0 }}>
                <h3 style={modalTitleStyle}>{selectedItem.title}</h3>
                <div style={modalMetaRowStyle}>
                  {selectedItem.client?.name && (
                    <span style={clientNameTagStyle}>
                      {selectedItem.client.name}
                    </span>
                  )}
                  <span style={typeTagStyle}>{selectedItem.type}</span>
                  <span>
                    Agendado: {formatScheduledDate(selectedItem.scheduledDate)}
                  </span>
                  <span
                    style={{
                      ...statusBadgeStyle,
                      borderColor: getStatusColor(selectedItem.status),
                    }}
                  >
                    <span
                      style={{
                        ...statusDotStyle,
                        backgroundColor: getStatusColor(selectedItem.status),
                      }}
                    />
                    {getStatusLabel(selectedItem.status)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                style={modalCloseIconBtnStyle}
                aria-label="Fechar detalhes"
              >
                ✕
              </button>
            </div>

            <div style={modalBodyStyle}>
              {selectedItem.caption && (
                <div style={detailBlockStyle}>
                  <div style={detailLabelStyle}>Legenda</div>
                  <div style={detailTextStyle}>{selectedItem.caption}</div>
                </div>
              )}

              {selectedItem.description && (
                <div style={detailBlockStyle}>
                  <div style={detailLabelStyle}>Descrição</div>
                  <div style={detailTextStyle}>{selectedItem.description}</div>
                </div>
              )}

              {reviewNote && (
                <div style={detailBlockStyle}>
                  <div style={detailLabelStyle}>
                    Observação de aprovação / ajuste
                  </div>
                  <div style={detailTextStyle}>{reviewNote}</div>
                </div>
              )}

              <div style={detailBlockStyle}>
                <div style={detailLabelStyle}>Arquivos anexados</div>

                {!selectedItem.files || selectedItem.files.length === 0 ? (
                  <div style={emptyFilesTextStyle}>Nenhum arquivo anexado.</div>
                ) : (
                  <div style={filesGridStyle}>
                    {selectedItem.files.map((file) => {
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
                              <div style={fileLinksGroupStyle}>
                                {file.driveFileUrl && (
                                  <a
                                    href={file.driveFileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={driveFileLinkStyle}
                                  >
                                    Ver no Drive
                                  </a>
                                )}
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
                              <div style={fileLinksGroupStyle}>
                                {file.driveFileUrl && (
                                  <a
                                    href={file.driveFileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    style={driveFileLinkStyle}
                                  >
                                    Ver no Drive
                                  </a>
                                )}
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
                          </div>
                        );
                      }

                      return (
                        <div key={file.id} style={genericFileCardStyle}>
                          <span style={fileNameStyle}>{file.name}</span>
                          <div style={fileLinksGroupStyle}>
                            {file.driveFileUrl && (
                              <a
                                href={file.driveFileUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                style={driveFileLinkStyle}
                              >
                                Ver no Drive
                              </a>
                            )}
                            <a
                              href={viewUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              style={openFileButtonStyle}
                            >
                              Abrir em nova aba
                            </a>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div style={modalFooterStyle}>
              {(selectedItem.status === "approved" ||
                selectedItem.status === "published") &&
                selectedItem.client?.driveFolderId && (
                  <a
                    href={`https://drive.google.com/drive/folders/${selectedItem.client.driveFolderId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={driveFolderButtonStyle}
                  >
                    Abrir pasta no Google Drive
                  </a>
                )}

              {user.role !== "client" && (
                <Link href="/contents" style={primaryLinkButtonStyle}>
                  Abrir em Conteúdos
                </Link>
              )}

              {user.role === "client" &&
                selectedItem.status === "waiting_client" && (
                  <Link href="/client" style={primaryLinkButtonStyle}>
                    Ir para Aprovação
                  </Link>
                )}

              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                style={secondaryButtonStyle}
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div style={legendItemStyle}>
      <span
        style={{
          ...legendDotStyle,
          backgroundColor: color,
        }}
      />
      <span>{label}</span>
    </div>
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
  if (status === "draft") return "#7f8c8d";
  if (status === "in_review") return "#2980b9";
  if (status === "approved") return "#27ae60";
  if (status === "published") return "#8e44ad";
  if (status === "waiting_client") return "#f39c12";
  if (status === "changes_requested") return "#d35400";
  return "#95a5a6";
}

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const toolbarStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  flexWrap: "wrap",
  marginBottom: 20,
};

const monthNavStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 12,
};

const navButtonStyle: React.CSSProperties = {
  width: 40,
  height: 40,
  borderRadius: 10,
  border: "1px solid #333",
  background: "#1a1a1a",
  color: "#fff",
  cursor: "pointer",
  fontSize: 18,
};

const monthLabelStyle: React.CSSProperties = {
  fontSize: 20,
  fontWeight: "bold",
  minWidth: 220,
};

const selectStyle: React.CSSProperties = {
  padding: 10,
  borderRadius: 8,
  border: "1px solid #333",
  background: "#1a1a1a",
  color: "#fff",
  minWidth: 220,
};

const loadingBoxStyle: React.CSSProperties = {
  padding: 20,
  borderRadius: 12,
  border: "1px solid #2a2a2a",
  background: "#111",
  color: "#aaa",
};

const weekHeaderStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(7, 1fr)",
  gap: 10,
  marginBottom: 10,
};

const weekHeaderCellStyle: React.CSSProperties = {
  background: "#111",
  border: "1px solid #2a2a2a",
  borderRadius: 10,
  padding: "10px 12px",
  textAlign: "center",
  fontWeight: "bold",
  color: "#d0d0d0",
};

const gridStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(7, 1fr)",
  gap: 10,
};

const dayCellStyle: React.CSSProperties = {
  minHeight: 160,
  background: "#111",
  border: "1px solid #2a2a2a",
  borderRadius: 12,
  padding: 10,
  display: "flex",
  flexDirection: "column",
};

const dayHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: 8,
};

const dayNumberStyle: React.CSSProperties = {
  fontWeight: "bold",
  fontSize: 16,
};

const eventsListStyle: React.CSSProperties = {
  display: "grid",
  gap: 8,
};

const eventCardButtonStyle: React.CSSProperties = {
  width: "100%",
  textAlign: "left",
  background: "#1a1a1a",
  border: "1px solid #2a2a2a",
  borderRadius: 8,
  padding: 8,
  color: "#fff",
  cursor: "pointer",
  transition: "background 0.15s ease, border-color 0.15s ease",
};

const eventTitleStyle: React.CSSProperties = {
  fontWeight: "bold",
  fontSize: 13,
  marginBottom: 4,
  lineHeight: 1.3,
};

const eventMetaStyle: React.CSSProperties = {
  fontSize: 11,
  color: "#bdbdbd",
  lineHeight: 1.3,
};

const emptyTextStyle: React.CSSProperties = {
  fontSize: 12,
  color: "#666",
};

const legendSectionStyle: React.CSSProperties = {
  marginTop: 24,
  background: "#111",
  border: "1px solid #2a2a2a",
  borderRadius: 12,
  padding: 16,
};

const legendTitleStyle: React.CSSProperties = {
  fontWeight: "bold",
  marginBottom: 12,
};

const legendItemsStyle: React.CSSProperties = {
  display: "flex",
  gap: 16,
  flexWrap: "wrap",
};

const legendItemStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  color: "#ddd",
  fontSize: 14,
};

const legendDotStyle: React.CSSProperties = {
  width: 12,
  height: 12,
  borderRadius: 999,
  display: "inline-block",
};

const modalOverlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 100,
  background: "rgba(0, 0, 0, 0.75)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
};

const modalCardStyle: React.CSSProperties = {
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

const modalHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: 12,
  paddingBottom: 16,
  borderBottom: "1px solid #222",
  marginBottom: 18,
};

const modalTitleStyle: React.CSSProperties = {
  margin: 0,
  marginBottom: 8,
  fontSize: 22,
};

const modalMetaRowStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  flexWrap: "wrap",
  fontSize: 13,
  color: "#bdbdbd",
};

const clientNameTagStyle: React.CSSProperties = {
  fontWeight: "bold",
  color: "#e6e6e6",
};

const typeTagStyle: React.CSSProperties = {
  padding: "3px 8px",
  borderRadius: 6,
  background: "#262626",
  color: "#e0e0e0",
  fontSize: 12,
  textTransform: "capitalize",
};

const statusBadgeStyle: React.CSSProperties = {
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

const statusDotStyle: React.CSSProperties = {
  width: 8,
  height: 8,
  borderRadius: 999,
  display: "inline-block",
};

const modalCloseIconBtnStyle: React.CSSProperties = {
  background: "#1a1a1a",
  border: "1px solid #333",
  color: "#fff",
  width: 34,
  height: 34,
  borderRadius: 8,
  cursor: "pointer",
  flexShrink: 0,
};

const modalBodyStyle: React.CSSProperties = {
  display: "grid",
  gap: 18,
};

const detailBlockStyle: React.CSSProperties = {
  display: "grid",
  gap: 8,
};

const detailLabelStyle: React.CSSProperties = {
  fontSize: 12,
  fontWeight: "bold",
  textTransform: "uppercase",
  letterSpacing: 0.5,
  color: "#9a9a9a",
};

const detailTextStyle: React.CSSProperties = {
  background: "#181818",
  border: "1px solid #262626",
  borderRadius: 10,
  padding: 12,
  fontSize: 14,
  lineHeight: 1.5,
  color: "#ececec",
  whiteSpace: "pre-wrap",
};

const emptyFilesTextStyle: React.CSSProperties = {
  fontSize: 13,
  color: "#888",
};

const filesGridStyle: React.CSSProperties = {
  display: "grid",
  gap: 14,
};

const fileCardStyle: React.CSSProperties = {
  background: "#181818",
  border: "1px solid #2a2a2a",
  borderRadius: 10,
  overflow: "hidden",
};

const mediaLinkWrapperStyle: React.CSSProperties = {
  display: "block",
  background: "#0d0d0d",
  textAlign: "center",
};

const imagePreviewStyle: React.CSSProperties = {
  display: "block",
  maxWidth: "100%",
  maxHeight: 420,
  margin: "0 auto",
  objectFit: "contain",
};

const videoPreviewStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  maxHeight: 420,
  background: "#000",
};

const fileFooterStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  flexWrap: "wrap",
  padding: "10px 12px",
  borderTop: "1px solid #242424",
};

const genericFileCardStyle: React.CSSProperties = {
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

const fileNameStyle: React.CSSProperties = {
  fontSize: 13,
  color: "#e0e0e0",
  wordBreak: "break-word",
};

const openLinkStyle: React.CSSProperties = {
  fontSize: 13,
  color: "#7fb3ff",
  textDecoration: "underline",
  whiteSpace: "nowrap",
};

const openFileButtonStyle: React.CSSProperties = {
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

const modalFooterStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
  alignItems: "center",
  gap: 10,
  flexWrap: "wrap",
  marginTop: 20,
  paddingTop: 16,
  borderTop: "1px solid #222",
};

const primaryLinkButtonStyle: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 8,
  background: "#fff",
  color: "#111",
  textDecoration: "none",
  fontSize: 14,
  fontWeight: "bold",
  whiteSpace: "nowrap",
};

const secondaryButtonStyle: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 8,
  border: "1px solid #333",
  background: "#1a1a1a",
  color: "#fff",
  fontSize: 14,
  fontWeight: "bold",
  cursor: "pointer",
};

const fileLinksGroupStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  flexWrap: "wrap",
};

const driveFileLinkStyle: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: 8,
  border: "1px solid #2b5b3c",
  background: "rgba(39, 174, 96, 0.15)",
  color: "#a9e6c1",
  fontSize: 12,
  fontWeight: "bold",
  textDecoration: "none",
  whiteSpace: "nowrap",
};

const driveFolderButtonStyle: React.CSSProperties = {
  padding: "10px 16px",
  borderRadius: 8,
  border: "1px solid #2b5b3c",
  background: "rgba(39, 174, 96, 0.18)",
  color: "#d5f5e3",
  textDecoration: "none",
  fontSize: 14,
  fontWeight: "bold",
  whiteSpace: "nowrap",
};
