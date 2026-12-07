"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { useCurrentUser } from "@/hooks/useCurrentUser";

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

export default function UsersPage() {
  const { user, loading: userLoading } = useCurrentUser({ redirectToLogin: true });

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
        message: error instanceof Error ? error.message : "Erro ao criar usuário.",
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
        message: error instanceof Error ? error.message : "Erro ao excluir usuário.",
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
        <div style={emptyBoxStyle}>Você não tem permissão para acessar esta área.</div>
      </AppShell>
    );
  }

  return (
    <AppShell
      title="Usuários"
      subtitle="Cadastro e visualização de usuários da plataforma."
    >
      {feedback && (
        <div
          style={{
            ...feedbackBannerStyle,
            ...(feedback.type === "success"
              ? feedbackSuccessStyle
              : feedbackErrorStyle),
          }}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            style={feedbackCloseButtonStyle}
            aria-label="Fechar aviso"
          >
            ✕
          </button>
        </div>
      )}

      <section style={sectionStyle}>
        <h2 style={sectionTitleStyle}>Novo usuário</h2>

        <form onSubmit={handleCreate} style={formStyle}>
          <input
            type="text"
            placeholder="Nome"
            value={form.name}
            onChange={(e) =>
              setForm((current) => ({
                ...current,
                name: e.target.value,
              }))
            }
            style={inputStyle}
          />

          <input
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) =>
              setForm((current) => ({
                ...current,
                email: e.target.value,
              }))
            }
            style={inputStyle}
          />

          <input
            type="password"
            placeholder="Senha"
            value={form.password}
            onChange={(e) =>
              setForm((current) => ({
                ...current,
                password: e.target.value,
              }))
            }
            style={inputStyle}
          />

          <select
            value={form.role}
            onChange={(e) => {
              const nextRole = e.target.value as Role;
              setForm((current) => ({
                ...current,
                role: nextRole,
                clientId: nextRole === "client" ? current.clientId : "",
              }));
            }}
            style={inputStyle}
          >
            <option value="admin">Admin</option>
            <option value="creative">Creative</option>
            <option value="client">Client</option>
          </select>

          {form.role === "client" && (
            <select
              value={form.clientId}
              onChange={(e) =>
                setForm((current) => ({
                  ...current,
                  clientId: e.target.value,
                }))
              }
              style={inputStyle}
            >
              <option value="">Selecione o cliente</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </select>
          )}

          <div style={formButtonRowStyle}>
            <button type="submit" disabled={creating} style={buttonStyle}>
              {creating ? "Criando..." : "Criar usuário"}
            </button>
          </div>
        </form>
      </section>

      <section style={sectionStyle}>
        <h2 style={sectionTitleStyle}>Lista de usuários</h2>

        {loading ? (
          <div style={emptyBoxStyle}>Carregando usuários...</div>
        ) : users.length === 0 ? (
          <div style={emptyBoxStyle}>Nenhum usuário cadastrado.</div>
        ) : (
          <div style={listStyle}>
            {users.map((item) => {
              const isSelf = item.id === user.id;
              const isDeleting = deletingId === item.id;

              return (
                <div key={item.id} style={cardStyle}>
                  <div style={cardHeaderStyle}>
                    <div>
                      <div style={cardTitleStyle}>
                        {item.name}
                        {isSelf && <span style={selfTagStyle}>Você</span>}
                      </div>
                      <div style={metaStyle}>{item.email}</div>
                    </div>

                    <div style={cardHeaderRightStyle}>
                      <div style={badgeStyle}>{item.role}</div>

                      <div style={cardActionsStyle}>
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          disabled={isDeleting}
                          style={editButtonStyle}
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          disabled={isSelf || isDeleting}
                          title={
                            isSelf
                              ? "Você não pode excluir a própria conta"
                              : "Excluir usuário"
                          }
                          style={{
                            ...deleteButtonStyle,
                            ...(isSelf || isDeleting
                              ? disabledButtonStyle
                              : {}),
                          }}
                        >
                          {isDeleting ? "Excluindo..." : "Excluir"}
                        </button>
                      </div>
                    </div>
                  </div>

                  <div style={metaStyle}>
                    Cliente: {item.client?.name || "Não vinculado"}
                  </div>

                  <div style={metaStyle}>
                    Criado em: {new Date(item.createdAt).toLocaleDateString("pt-BR")}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {editingUser && (
        <div style={modalOverlayStyle} onClick={closeEditModal}>
          <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
            <div style={modalHeaderStyle}>
              <div>
                <h3 style={modalTitleStyle}>Editar usuário</h3>
                <div style={metaStyle}>{editingUser.email}</div>
              </div>

              <button
                type="button"
                onClick={closeEditModal}
                disabled={savingEdit}
                style={modalCloseButtonStyle}
                aria-label="Fechar modal"
              >
                ✕
              </button>
            </div>

            {editError && (
              <div style={{ ...feedbackBannerStyle, ...feedbackErrorStyle }}>
                <span>{editError}</span>
              </div>
            )}

            <form onSubmit={handleSaveEdit} style={modalFormStyle}>
              <label style={fieldLabelStyle}>
                <span>Nome</span>
                <input
                  type="text"
                  placeholder="Nome"
                  value={editForm.name}
                  onChange={(e) =>
                    setEditForm((current) => ({
                      ...current,
                      name: e.target.value,
                    }))
                  }
                  style={inputStyle}
                />
              </label>

              <label style={fieldLabelStyle}>
                <span>E-mail</span>
                <input
                  type="email"
                  placeholder="E-mail"
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm((current) => ({
                      ...current,
                      email: e.target.value,
                    }))
                  }
                  style={inputStyle}
                />
              </label>

              <label style={fieldLabelStyle}>
                <span>Perfil</span>
                <select
                  value={editForm.role}
                  onChange={(e) => {
                    const nextRole = e.target.value as Role;
                    setEditForm((current) => ({
                      ...current,
                      role: nextRole,
                      clientId: nextRole === "client" ? current.clientId : "",
                    }));
                  }}
                  style={inputStyle}
                >
                  <option value="admin">Admin</option>
                  <option value="creative">Creative</option>
                  <option value="client">Client</option>
                </select>
              </label>

              {editForm.role === "client" && (
                <label style={fieldLabelStyle}>
                  <span>Cliente vinculado</span>
                  <select
                    value={editForm.clientId}
                    onChange={(e) =>
                      setEditForm((current) => ({
                        ...current,
                        clientId: e.target.value,
                      }))
                    }
                    style={inputStyle}
                  >
                    <option value="">Selecione o cliente</option>
                    {clients.map((client) => (
                      <option key={client.id} value={client.id}>
                        {client.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label style={fieldLabelStyle}>
                <span>Nova senha (opcional — deixe em branco para manter a atual)</span>
                <input
                  type="password"
                  placeholder="Deixe em branco para manter a senha atual"
                  value={editForm.password}
                  onChange={(e) =>
                    setEditForm((current) => ({
                      ...current,
                      password: e.target.value,
                    }))
                  }
                  style={inputStyle}
                />
              </label>

              <div style={modalActionsStyle}>
                <button
                  type="button"
                  onClick={closeEditModal}
                  disabled={savingEdit}
                  style={secondaryButtonStyle}
                >
                  Cancelar
                </button>

                <button type="submit" disabled={savingEdit} style={buttonStyle}>
                  {savingEdit ? "Salvando..." : "Salvar alterações"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}

const feedbackBannerStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  padding: "12px 16px",
  borderRadius: 10,
  marginBottom: 20,
  fontSize: 14,
};

const feedbackSuccessStyle: React.CSSProperties = {
  background: "rgba(39, 174, 96, 0.15)",
  border: "1px solid #27ae60",
  color: "#d5f5e3",
};

const feedbackErrorStyle: React.CSSProperties = {
  background: "rgba(192, 57, 43, 0.18)",
  border: "1px solid #c0392b",
  color: "#fadbd8",
};

const feedbackCloseButtonStyle: React.CSSProperties = {
  background: "transparent",
  border: "none",
  color: "inherit",
  cursor: "pointer",
  fontSize: 14,
  padding: 4,
};

const sectionStyle: React.CSSProperties = {
  background: "#111",
  border: "1px solid #2a2a2a",
  borderRadius: 12,
  padding: 20,
  marginBottom: 24,
};

const sectionTitleStyle: React.CSSProperties = {
  marginTop: 0,
  marginBottom: 16,
  fontSize: 22,
};

const formStyle: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
  gap: 12,
};

const formButtonRowStyle: React.CSSProperties = {
  gridColumn: "1 / -1",
  display: "flex",
  justifyContent: "flex-end",
};

const inputStyle: React.CSSProperties = {
  padding: 12,
  borderRadius: 8,
  border: "1px solid #333",
  background: "#1a1a1a",
  color: "#fff",
  width: "100%",
  boxSizing: "border-box",
};

const buttonStyle: React.CSSProperties = {
  padding: "12px 14px",
  borderRadius: 8,
  border: "none",
  background: "#fff",
  color: "#111",
  fontWeight: "bold",
  cursor: "pointer",
};

const secondaryButtonStyle: React.CSSProperties = {
  padding: "12px 14px",
  borderRadius: 8,
  border: "1px solid #333",
  background: "#1a1a1a",
  color: "#fff",
  fontWeight: "bold",
  cursor: "pointer",
};

const emptyBoxStyle: React.CSSProperties = {
  padding: 20,
  borderRadius: 12,
  background: "#111",
  border: "1px solid #2a2a2a",
  color: "#aaa",
};

const listStyle: React.CSSProperties = {
  display: "grid",
  gap: 12,
};

const cardStyle: React.CSSProperties = {
  background: "#1a1a1a",
  border: "1px solid #2a2a2a",
  borderRadius: 10,
  padding: 16,
};

const cardHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: 12,
  flexWrap: "wrap",
  marginBottom: 10,
};

const cardHeaderRightStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 10,
  flexWrap: "wrap",
};

const cardActionsStyle: React.CSSProperties = {
  display: "flex",
  alignItems: "center",
  gap: 8,
};

const cardTitleStyle: React.CSSProperties = {
  fontSize: 18,
  fontWeight: "bold",
  marginBottom: 4,
  display: "flex",
  alignItems: "center",
  gap: 8,
};

const selfTagStyle: React.CSSProperties = {
  fontSize: 11,
  fontWeight: "normal",
  padding: "2px 8px",
  borderRadius: 999,
  background: "#2a2a2a",
  color: "#ccc",
};

const badgeStyle: React.CSSProperties = {
  padding: "6px 10px",
  borderRadius: 999,
  background: "#2a2a2a",
  fontSize: 12,
  whiteSpace: "nowrap",
};

const editButtonStyle: React.CSSProperties = {
  padding: "6px 12px",
  borderRadius: 8,
  border: "1px solid #3a3a3a",
  background: "#252525",
  color: "#fff",
  fontSize: 13,
  cursor: "pointer",
};

const deleteButtonStyle: React.CSSProperties = {
  padding: "6px 12px",
  borderRadius: 8,
  border: "1px solid #5c2620",
  background: "#3a1916",
  color: "#fadbd8",
  fontSize: 13,
  cursor: "pointer",
};

const disabledButtonStyle: React.CSSProperties = {
  opacity: 0.45,
  cursor: "not-allowed",
};

const metaStyle: React.CSSProperties = {
  color: "#bdbdbd",
  fontSize: 13,
  marginBottom: 6,
};

const modalOverlayStyle: React.CSSProperties = {
  position: "fixed",
  inset: 0,
  zIndex: 100,
  background: "rgba(0, 0, 0, 0.72)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: 16,
};

const modalCardStyle: React.CSSProperties = {
  width: "100%",
  maxWidth: 520,
  background: "#111",
  border: "1px solid #2a2a2a",
  borderRadius: 12,
  padding: 20,
  boxSizing: "border-box",
};

const modalHeaderStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  gap: 12,
  marginBottom: 16,
};

const modalTitleStyle: React.CSSProperties = {
  margin: 0,
  marginBottom: 4,
  fontSize: 20,
};

const modalCloseButtonStyle: React.CSSProperties = {
  background: "#1a1a1a",
  border: "1px solid #333",
  color: "#fff",
  width: 32,
  height: 32,
  borderRadius: 8,
  cursor: "pointer",
};

const modalFormStyle: React.CSSProperties = {
  display: "grid",
  gap: 14,
};

const fieldLabelStyle: React.CSSProperties = {
  display: "grid",
  gap: 6,
  fontSize: 13,
  color: "#d0d0d0",
};

const modalActionsStyle: React.CSSProperties = {
  display: "flex",
  justifyContent: "flex-end",
  gap: 10,
  marginTop: 6,
};
