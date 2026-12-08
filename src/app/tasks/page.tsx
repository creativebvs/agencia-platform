"use client";

import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  FileText,
  Flag,
  Pencil,
  Plus,
  Trash2,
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
};

type Content = {
  id: string;
  title: string;
  type: string;
  status: string;
  clientId: string;
  client?: Client | null;
};

type Task = {
  id: string;
  title: string;
  description?: string | null;
  status: string;
  priority?: string | null;
  dueDate?: string | null;
  assignee?: string | null;
  client?: Client | null;
  content?: Content | null;
  clientId?: string | null;
  contentId?: string | null;
};

type TaskForm = {
  title: string;
  clientId: string;
  contentId: string;
  description: string;
  priority: string;
  dueDate: string;
  assignee: string;
};

const columns = ["todo", "doing", "done"] as const;

const initialForm: TaskForm = {
  title: "",
  clientId: "",
  contentId: "",
  description: "",
  priority: "medium",
  dueDate: "",
  assignee: "",
};

const inputClassName =
  "h-10 border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] placeholder:text-[#94a8ac]/70 focus-visible:border-[#f2b705] focus-visible:ring-[#f2b705]/25";

const selectClassName =
  "h-10 w-full rounded-lg border border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] outline-none transition-colors focus:border-[#f2b705] focus:ring-2 focus:ring-[#f2b705]/25 disabled:cursor-not-allowed disabled:opacity-50";

export default function TasksPage() {
  const { user, loading: userLoading } = useCurrentUser({
    redirectToLogin: true,
  });

  const [tasks, setTasks] = useState<Task[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [contents, setContents] = useState<Content[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [movingTaskId, setMovingTaskId] = useState<string | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [savingTaskId, setSavingTaskId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState<TaskForm>(initialForm);
  const [editForm, setEditForm] = useState<TaskForm>(initialForm);

  async function loadData() {
    try {
      setLoading(true);

      const [tasksRes, clientsRes, contentsRes] = await Promise.all([
        fetch("/api/tasks", {
          credentials: "include",
          cache: "no-store",
        }),
        fetch("/api/clients", {
          credentials: "include",
          cache: "no-store",
        }),
        fetch("/api/contents", {
          credentials: "include",
          cache: "no-store",
        }),
      ]);

      const [tasksData, clientsData, contentsData] = await Promise.all([
        tasksRes.json(),
        clientsRes.json(),
        contentsRes.json(),
      ]);

      if (!tasksRes.ok) {
        throw new Error(tasksData?.message || "Erro ao carregar tarefas.");
      }

      if (!clientsRes.ok) {
        throw new Error(clientsData?.message || "Erro ao carregar clientes.");
      }

      if (!contentsRes.ok) {
        throw new Error(
          contentsData?.message || "Erro ao carregar conteúdos."
        );
      }

      setTasks(Array.isArray(tasksData) ? tasksData : []);
      setClients(Array.isArray(clientsData) ? clientsData : []);
      setContents(Array.isArray(contentsData) ? contentsData : []);
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao carregar dados.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!userLoading && user) {
      loadData();
    }
  }, [userLoading, user]);

  const availableContents = useMemo(() => {
    if (!form.clientId) return [];

    return contents.filter((content) => {
      const contentClientId = content.clientId || content.client?.id;
      return contentClientId === form.clientId;
    });
  }, [contents, form.clientId]);

  const editAvailableContents = useMemo(() => {
    if (!editForm.clientId) return [];

    return contents.filter((content) => {
      const contentClientId = content.clientId || content.client?.id;
      return contentClientId === editForm.clientId;
    });
  }, [contents, editForm.clientId]);

  const visibleTasks = useMemo(() => {
    if (!user) return [];

    if (user.role === "client" && user.client?.id) {
      return tasks.filter((task) => task.client?.id === user.client?.id);
    }

    return tasks;
  }, [tasks, user]);

  async function createTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim() || !form.clientId) {
      alert("Preencha o título e selecione um cliente.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await fetch("/api/tasks", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao criar tarefa.");
      }

      setForm(initialForm);
      await loadData();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao criar tarefa.");
    } finally {
      setSubmitting(false);
    }
  }

  function startEditTask(task: Task) {
    setEditingTaskId(task.id);
    setEditForm({
      title: task.title || "",
      clientId: task.client?.id || task.clientId || "",
      contentId: task.content?.id || task.contentId || "",
      description: task.description || "",
      priority: task.priority || "medium",
      dueDate: task.dueDate ? formatDateForInput(task.dueDate) : "",
      assignee: task.assignee || "",
    });
  }

  function cancelEditTask() {
    setEditingTaskId(null);
    setEditForm(initialForm);
  }

  async function saveEditTask(taskId: string) {
    if (!editForm.title.trim() || !editForm.clientId) {
      alert("Preencha o título e selecione um cliente.");
      return;
    }

    try {
      setSavingTaskId(taskId);

      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(editForm),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao editar tarefa.");
      }

      cancelEditTask();
      await loadData();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao editar tarefa.");
    } finally {
      setSavingTaskId(null);
    }
  }

  async function moveTask(id: string, newStatus: string) {
    try {
      setMovingTaskId(id);

      const response = await fetch(`/api/tasks/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          status: newStatus,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao mover tarefa.");
      }

      await loadData();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao mover tarefa.");
    } finally {
      setMovingTaskId(null);
    }
  }

  async function deleteTask(taskId: string) {
    const confirmed = window.confirm(
      "Tem certeza que deseja excluir esta tarefa?"
    );

    if (!confirmed) return;

    try {
      setDeletingTaskId(taskId);

      const response = await fetch(`/api/tasks/${taskId}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao excluir tarefa.");
      }

      if (editingTaskId === taskId) {
        cancelEditTask();
      }

      await loadData();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao excluir tarefa.");
    } finally {
      setDeletingTaskId(null);
    }
  }

  function updateForm(field: keyof TaskForm, value: string) {
    setForm((current) => {
      if (field === "clientId") {
        return {
          ...current,
          clientId: value,
          contentId: "",
        };
      }

      return {
        ...current,
        [field]: value,
      };
    });
  }

  function updateEditForm(field: keyof TaskForm, value: string) {
    setEditForm((current) => {
      if (field === "clientId") {
        return {
          ...current,
          clientId: value,
          contentId: "",
        };
      }

      return {
        ...current,
        [field]: value,
      };
    });
  }

  if (userLoading || !user) {
    return null;
  }

  return (
    <AppShell
      title="Tarefas"
      subtitle="Kanban de tarefas por cliente e conteúdo vinculado."
    >
      <div className="flex flex-col gap-6">
        {user.role !== "client" && (
          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardHeader className="border-b border-[#1a363b] pb-4">
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                <Plus className="size-4 text-[#f2b705]" />
                <span>Nova tarefa</span>
              </CardTitle>
              <CardDescription className="text-xs text-[#94a8ac]">
                Crie uma tarefa vinculada a um cliente e, opcionalmente, a um
                conteúdo.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
              <form
                onSubmit={createTask}
                className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-6"
              >
                <div className="flex flex-col gap-1.5 lg:col-span-2">
                  <Label htmlFor="task-title" className="text-xs text-[#94a8ac]">
                    Título
                  </Label>
                  <Input
                    id="task-title"
                    placeholder="Nova tarefa"
                    value={form.title}
                    onChange={(event) => updateForm("title", event.target.value)}
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="task-client"
                    className="text-xs text-[#94a8ac]"
                  >
                    Cliente
                  </Label>
                  <select
                    id="task-client"
                    value={form.clientId}
                    onChange={(event) =>
                      updateForm("clientId", event.target.value)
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
                  <Label
                    htmlFor="task-content"
                    className="text-xs text-[#94a8ac]"
                  >
                    Conteúdo vinculado
                  </Label>
                  <select
                    id="task-content"
                    value={form.contentId}
                    onChange={(event) =>
                      updateForm("contentId", event.target.value)
                    }
                    className={selectClassName}
                    disabled={!form.clientId}
                  >
                    <option value="">
                      {form.clientId
                        ? "Sem conteúdo vinculado"
                        : "Escolha um cliente primeiro"}
                    </option>

                    {availableContents.map((content) => (
                      <option key={content.id} value={content.id}>
                        {content.title} • {getContentStatusLabel(content.status)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="task-priority"
                    className="text-xs text-[#94a8ac]"
                  >
                    Prioridade
                  </Label>
                  <select
                    id="task-priority"
                    value={form.priority}
                    onChange={(event) =>
                      updateForm("priority", event.target.value)
                    }
                    className={selectClassName}
                  >
                    <option value="low">Prioridade baixa</option>
                    <option value="medium">Prioridade média</option>
                    <option value="high">Prioridade alta</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label htmlFor="task-due" className="text-xs text-[#94a8ac]">
                    Prazo
                  </Label>
                  <Input
                    id="task-due"
                    type="date"
                    value={form.dueDate}
                    onChange={(event) =>
                      updateForm("dueDate", event.target.value)
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5 lg:col-span-2">
                  <Label
                    htmlFor="task-assignee"
                    className="text-xs text-[#94a8ac]"
                  >
                    Responsável
                  </Label>
                  <Input
                    id="task-assignee"
                    placeholder="Responsável"
                    value={form.assignee}
                    onChange={(event) =>
                      updateForm("assignee", event.target.value)
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-3">
                  <Label
                    htmlFor="task-description"
                    className="text-xs text-[#94a8ac]"
                  >
                    Descrição
                  </Label>
                  <Input
                    id="task-description"
                    placeholder="Descrição"
                    value={form.description}
                    onChange={(event) =>
                      updateForm("description", event.target.value)
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex items-end">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="h-10 w-full bg-[#f2b705] text-sm font-bold text-[#071416] hover:bg-[#eab308]"
                  >
                    <Plus className="size-4" />
                    <span>{submitting ? "Criando..." : "Criar"}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {loading ? (
          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardContent className="py-6 text-sm text-[#94a8ac]">
              Carregando tarefas...
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {columns.map((column) => {
              const columnTasks = visibleTasks.filter(
                (task) => task.status === column
              );
              const meta = getColumnMeta(column);
              const ColumnIcon = meta.icon;

              return (
                <Card
                  key={column}
                  className={cn(
                    "min-h-[380px] border border-[#1a363b] border-t-4 bg-[#0d2023] py-4 ring-0",
                    meta.topBorderClass
                  )}
                >
                  <CardHeader className="border-b border-[#1a363b] pb-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2 text-base font-bold text-[#f8fafc]">
                        <ColumnIcon
                          className={cn("size-4 shrink-0", meta.iconClass)}
                        />
                        <span>{meta.label}</span>
                      </CardTitle>
                      <Badge
                        variant="outline"
                        className="border-[#1a363b] bg-[#0b1a1d] text-xs font-bold text-[#f8fafc]"
                      >
                        {columnTasks.length}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="flex flex-col gap-3 pt-3.5">
                    {columnTasks.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[#1a363b] bg-[#0b1a1d] px-4 py-6 text-center text-xs text-[#94a8ac]">
                        Nenhuma tarefa.
                      </div>
                    ) : (
                      columnTasks.map((task) => {
                        const isEditing = editingTaskId === task.id;
                        const isSaving = savingTaskId === task.id;
                        const isMoving = movingTaskId === task.id;
                        const isDeleting = deletingTaskId === task.id;

                        return (
                          <div
                            key={task.id}
                            className="rounded-xl border border-[#1a363b] bg-[#0b1a1d] p-4"
                          >
                            {isEditing ? (
                              <div className="flex flex-col gap-3">
                                <div className="flex flex-col gap-1">
                                  <Label className="text-xs text-[#94a8ac]">
                                    Título
                                  </Label>
                                  <Input
                                    value={editForm.title}
                                    onChange={(e) =>
                                      updateEditForm("title", e.target.value)
                                    }
                                    className={inputClassName}
                                  />
                                </div>

                                <div className="flex flex-col gap-1">
                                  <Label className="text-xs text-[#94a8ac]">
                                    Cliente
                                  </Label>
                                  <select
                                    value={editForm.clientId}
                                    onChange={(e) =>
                                      updateEditForm("clientId", e.target.value)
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

                                <div className="flex flex-col gap-1">
                                  <Label className="text-xs text-[#94a8ac]">
                                    Conteúdo vinculado
                                  </Label>
                                  <select
                                    value={editForm.contentId}
                                    onChange={(e) =>
                                      updateEditForm("contentId", e.target.value)
                                    }
                                    disabled={!editForm.clientId}
                                    className={selectClassName}
                                  >
                                    <option value="">
                                      {editForm.clientId
                                        ? "Sem conteúdo vinculado"
                                        : "Escolha um cliente primeiro"}
                                    </option>
                                    {editAvailableContents.map((content) => (
                                      <option
                                        key={content.id}
                                        value={content.id}
                                      >
                                        {content.title} •{" "}
                                        {getContentStatusLabel(content.status)}
                                      </option>
                                    ))}
                                  </select>
                                </div>

                                <div className="grid grid-cols-2 gap-2.5">
                                  <div className="flex flex-col gap-1">
                                    <Label className="text-xs text-[#94a8ac]">
                                      Prioridade
                                    </Label>
                                    <select
                                      value={editForm.priority}
                                      onChange={(e) =>
                                        updateEditForm(
                                          "priority",
                                          e.target.value
                                        )
                                      }
                                      className={selectClassName}
                                    >
                                      <option value="low">Baixa</option>
                                      <option value="medium">Média</option>
                                      <option value="high">Alta</option>
                                    </select>
                                  </div>

                                  <div className="flex flex-col gap-1">
                                    <Label className="text-xs text-[#94a8ac]">
                                      Prazo
                                    </Label>
                                    <Input
                                      type="date"
                                      value={editForm.dueDate}
                                      onChange={(e) =>
                                        updateEditForm(
                                          "dueDate",
                                          e.target.value
                                        )
                                      }
                                      className={inputClassName}
                                    />
                                  </div>
                                </div>

                                <div className="flex flex-col gap-1">
                                  <Label className="text-xs text-[#94a8ac]">
                                    Responsável
                                  </Label>
                                  <Input
                                    placeholder="Responsável"
                                    value={editForm.assignee}
                                    onChange={(e) =>
                                      updateEditForm("assignee", e.target.value)
                                    }
                                    className={inputClassName}
                                  />
                                </div>

                                <div className="flex flex-col gap-1">
                                  <Label className="text-xs text-[#94a8ac]">
                                    Descrição
                                  </Label>
                                  <Input
                                    placeholder="Descrição"
                                    value={editForm.description}
                                    onChange={(e) =>
                                      updateEditForm(
                                        "description",
                                        e.target.value
                                      )
                                    }
                                    className={inputClassName}
                                  />
                                </div>

                                <div className="flex flex-wrap gap-2 pt-1">
                                  <Button
                                    type="button"
                                    size="sm"
                                    onClick={() => saveEditTask(task.id)}
                                    disabled={isSaving}
                                    className="h-8 bg-[#f2b705] px-3 text-xs font-bold text-[#071416] hover:bg-[#eab308]"
                                  >
                                    <Check className="size-3.5" />
                                    <span>
                                      {isSaving ? "Salvando..." : "Salvar"}
                                    </span>
                                  </Button>

                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={cancelEditTask}
                                    disabled={isSaving}
                                    className="h-8 border-[#1a363b] bg-[#0d2023] px-3 text-xs text-[#f8fafc] hover:bg-[#143035]"
                                  >
                                    <X className="size-3.5" />
                                    <span>Cancelar</span>
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="mb-3 flex items-start justify-between gap-2">
                                  <strong className="text-sm leading-snug font-bold text-[#f8fafc]">
                                    {task.title}
                                  </strong>
                                  <PriorityBadge priority={task.priority} />
                                </div>

                                <div className="flex flex-col gap-1.5 text-xs text-[#94a8ac]">
                                  <div className="flex items-center gap-1.5">
                                    <Building2 className="size-3.5 shrink-0 text-[#f2b705]" />
                                    <span className="truncate">
                                      Cliente:{" "}
                                      <span className="text-[#f8fafc]">
                                        {task.client?.name || "Sem cliente"}
                                      </span>
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <FileText className="size-3.5 shrink-0 text-[#94a8ac]" />
                                    <span className="truncate">
                                      Conteúdo:{" "}
                                      <span className="text-[#f8fafc]">
                                        {task.content?.title || "Sem vínculo"}
                                      </span>
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <User className="size-3.5 shrink-0 text-[#94a8ac]" />
                                    <span className="truncate">
                                      Responsável:{" "}
                                      <span className="text-[#f8fafc]">
                                        {task.assignee?.trim() ||
                                          "Não definido"}
                                      </span>
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <Calendar className="size-3.5 shrink-0 text-[#94a8ac]" />
                                    <span>
                                      Prazo:{" "}
                                      <span className="text-[#f8fafc]">
                                        {formatDate(task.dueDate)}
                                      </span>
                                    </span>
                                  </div>
                                </div>

                                {task.description?.trim() ? (
                                  <div className="mt-3 rounded-lg border border-[#1a363b] bg-[#071416] p-2.5 text-xs leading-relaxed text-[#f8fafc]/90">
                                    {task.description}
                                  </div>
                                ) : null}

                                {user.role !== "client" && (
                                  <div className="mt-3.5 flex flex-wrap items-center gap-2 border-t border-[#1a363b] pt-3">
                                    {column !== "todo" && (
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="xs"
                                        onClick={() =>
                                          moveTask(task.id, "todo")
                                        }
                                        disabled={isMoving}
                                        className="h-7 border-[#1a363b] bg-[#0d2023] px-2.5 text-xs font-semibold text-[#f8fafc] hover:bg-[#143035]"
                                      >
                                        <ArrowLeft className="size-3" />
                                        <span>TODO</span>
                                      </Button>
                                    )}

                                    {column !== "doing" && (
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="xs"
                                        onClick={() =>
                                          moveTask(task.id, "doing")
                                        }
                                        disabled={isMoving}
                                        className="h-7 border-[#f2b705]/35 bg-[#f2b705]/10 px-2.5 text-xs font-semibold text-[#f2b705] hover:bg-[#f2b705]/20"
                                      >
                                        <span>DOING</span>
                                      </Button>
                                    )}

                                    {column !== "done" && (
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="xs"
                                        onClick={() =>
                                          moveTask(task.id, "done")
                                        }
                                        disabled={isMoving}
                                        className="h-7 border-emerald-500/35 bg-emerald-500/15 px-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                                      >
                                        <span>DONE</span>
                                        <ArrowRight className="size-3" />
                                      </Button>
                                    )}

                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="xs"
                                      onClick={() => startEditTask(task)}
                                      disabled={isMoving || isDeleting}
                                      className="h-7 border-[#1a363b] bg-[#0d2023] px-2.5 text-xs font-semibold text-[#f8fafc] hover:bg-[#143035]"
                                    >
                                      <Pencil className="size-3" />
                                      <span>Editar</span>
                                    </Button>

                                    <Button
                                      type="button"
                                      variant="destructive"
                                      size="xs"
                                      onClick={() => deleteTask(task.id)}
                                      disabled={isDeleting}
                                      className="h-7 border border-red-500/30 bg-red-500/15 px-2.5 text-xs font-semibold text-red-300 hover:bg-red-500/25"
                                    >
                                      <Trash2 className="size-3" />
                                      <span>
                                        {isDeleting ? "..." : "Excluir"}
                                      </span>
                                    </Button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function getColumnMeta(status: (typeof columns)[number]): {
  label: string;
  icon: LucideIcon;
  iconClass: string;
  topBorderClass: string;
} {
  if (status === "todo") {
    return {
      label: "A fazer",
      icon: Circle,
      iconClass: "text-[#94a8ac]",
      topBorderClass: "border-t-[#94a8ac]",
    };
  }
  if (status === "doing") {
    return {
      label: "Em andamento",
      icon: Clock,
      iconClass: "text-[#f2b705]",
      topBorderClass: "border-t-[#f2b705]",
    };
  }
  return {
    label: "Concluídas",
    icon: CheckCircle2,
    iconClass: "text-emerald-400",
    topBorderClass: "border-t-emerald-500",
  };
}

function PriorityBadge({ priority }: { priority?: string | null }) {
  if (priority === "high") {
    return (
      <Badge
        variant="outline"
        className="h-5 shrink-0 border-red-500/35 bg-red-500/15 px-2 text-[11px] font-semibold text-red-300"
      >
        <Flag className="size-3" />
        <span>Alta</span>
      </Badge>
    );
  }

  if (priority === "low") {
    return (
      <Badge
        variant="outline"
        className="h-5 shrink-0 border-[#1a363b] bg-[#122a2e] px-2 text-[11px] font-semibold text-[#94a8ac]"
      >
        <Flag className="size-3" />
        <span>Baixa</span>
      </Badge>
    );
  }

  return (
    <Badge
      variant="outline"
      className="h-5 shrink-0 border-[#f2b705]/40 bg-[#f2b705]/15 px-2 text-[11px] font-semibold text-[#f2b705]"
    >
      <Flag className="size-3" />
      <span>Média</span>
    </Badge>
  );
}

function getContentStatusLabel(status: string) {
  if (status === "draft") return "Rascunho";
  if (status === "in_review") return "Em revisão";
  if (status === "waiting_client") return "Aguardando cliente";
  if (status === "approved") return "Aprovado";
  if (status === "published") return "Publicado";
  if (status === "changes_requested") return "Ajustes solicitados";
  return status;
}

function formatDate(date?: string | null) {
  if (!date) return "Sem prazo";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "Sem prazo";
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
