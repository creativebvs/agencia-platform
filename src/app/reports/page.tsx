"use client";

import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Building2,
  Calendar,
  Check,
  Eye,
  FileBarChart2,
  MousePointerClick,
  Pencil,
  Plus,
  Trash2,
  TrendingUp,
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

type Client = {
  id: string;
  name: string;
};

type ReportItem = {
  id: string;
  title: string;
  periodLabel: string;
  impressions: number;
  reach: number;
  engagement: number;
  clicks: number;
  followersGained: number;
  notes?: string | null;
  createdAt: string;
  client: Client;
};

type ReportForm = {
  title: string;
  periodLabel: string;
  clientId: string;
  impressions: string;
  reach: string;
  engagement: string;
  clicks: string;
  followersGained: string;
  notes: string;
};

const initialForm: ReportForm = {
  title: "",
  periodLabel: "",
  clientId: "",
  impressions: "0",
  reach: "0",
  engagement: "0",
  clicks: "0",
  followersGained: "0",
  notes: "",
};

const inputClassName =
  "h-10 border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] placeholder:text-[#94a8ac]/70 focus-visible:border-[#f2b705] focus-visible:ring-[#f2b705]/25";

const selectClassName =
  "h-10 w-full rounded-lg border border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] outline-none transition-colors focus:border-[#f2b705] focus:ring-2 focus:ring-[#f2b705]/25";

const textareaClassName =
  "min-h-[90px] w-full resize-y rounded-lg border border-[#1a363b] bg-[#071416] px-3 py-2.5 text-sm text-[#f8fafc] placeholder:text-[#94a8ac]/70 outline-none transition-colors focus:border-[#f2b705] focus:ring-2 focus:ring-[#f2b705]/25";

export default function ReportsPage() {
  const { user, loading: userLoading } = useCurrentUser({
    redirectToLogin: true,
  });

  const [reports, setReports] = useState<ReportItem[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [form, setForm] = useState<ReportForm>(initialForm);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingForm, setEditingForm] = useState<ReportForm>(initialForm);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadData() {
    try {
      const [reportsRes, clientsRes] = await Promise.all([
        fetch("/api/reports", { credentials: "include", cache: "no-store" }),
        fetch("/api/clients", { credentials: "include", cache: "no-store" }),
      ]);

      const [reportsData, clientsData] = await Promise.all([
        reportsRes.json(),
        clientsRes.json(),
      ]);

      setReports(Array.isArray(reportsData) ? reportsData : []);
      setClients(Array.isArray(clientsData) ? clientsData : []);
    } catch (error) {
      console.error("Erro ao carregar relatórios:", error);
      alert("Erro ao carregar relatórios.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!userLoading && user) {
      loadData();
    }
  }, [userLoading, user]);

  const visibleReports = useMemo(() => {
    if (!user) return [];

    if (user.role === "client" && user.client?.id) {
      return reports.filter((report) => report.client?.id === user.client?.id);
    }

    return reports;
  }, [reports, user]);

  const totals = useMemo(() => {
    return visibleReports.reduce(
      (acc, report) => {
        acc.impressions += report.impressions || 0;
        acc.reach += report.reach || 0;
        acc.engagement += report.engagement || 0;
        acc.clicks += report.clicks || 0;
        acc.followersGained += report.followersGained || 0;
        return acc;
      },
      {
        impressions: 0,
        reach: 0,
        engagement: 0,
        clicks: 0,
        followersGained: 0,
      }
    );
  }, [visibleReports]);

  const averages = useMemo(() => {
    if (visibleReports.length === 0) {
      return {
        impressions: 0,
        reach: 0,
        engagement: 0,
        clicks: 0,
        followersGained: 0,
      };
    }

    return {
      impressions: Math.round(totals.impressions / visibleReports.length),
      reach: Math.round(totals.reach / visibleReports.length),
      engagement: Math.round(totals.engagement / visibleReports.length),
      clicks: Math.round(totals.clicks / visibleReports.length),
      followersGained: Math.round(
        totals.followersGained / visibleReports.length
      ),
    };
  }, [totals, visibleReports]);

  const bestReportsByReach = useMemo(() => {
    return [...visibleReports].sort((a, b) => b.reach - a.reach).slice(0, 5);
  }, [visibleReports]);

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.title.trim() || !form.periodLabel.trim() || !form.clientId) {
      alert("Preencha título, período e cliente.");
      return;
    }

    try {
      setCreating(true);

      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao criar relatório.");
      }

      setForm(initialForm);
      await loadData();
    } catch (error) {
      console.error(error);
      alert(error instanceof Error ? error.message : "Erro ao criar relatório.");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(report: ReportItem) {
    setEditingId(report.id);
    setEditingForm({
      title: report.title,
      periodLabel: report.periodLabel,
      clientId: report.client.id,
      impressions: String(report.impressions),
      reach: String(report.reach),
      engagement: String(report.engagement),
      clicks: String(report.clicks),
      followersGained: String(report.followersGained),
      notes: report.notes || "",
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditingForm(initialForm);
  }

  async function handleSave(reportId: string) {
    if (!editingForm.title.trim() || !editingForm.periodLabel.trim()) {
      alert("Preencha título e período.");
      return;
    }

    try {
      setSavingId(reportId);

      const response = await fetch(`/api/reports/${reportId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(editingForm),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao editar relatório.");
      }

      cancelEdit();
      await loadData();
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error ? error.message : "Erro ao editar relatório."
      );
    } finally {
      setSavingId(null);
    }
  }

  async function handleDelete(reportId: string) {
    const confirmed = window.confirm(
      "Tem certeza que deseja excluir este relatório?"
    );

    if (!confirmed) return;

    try {
      setDeletingId(reportId);

      const response = await fetch(`/api/reports/${reportId}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.message || "Erro ao excluir relatório.");
      }

      if (editingId === reportId) {
        cancelEdit();
      }

      await loadData();
    } catch (error) {
      console.error(error);
      alert(
        error instanceof Error ? error.message : "Erro ao excluir relatório."
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (userLoading || !user) {
    return null;
  }

  return (
    <AppShell
      title="Relatórios"
      subtitle="KPIs e análise de desempenho por cliente."
    >
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="m-0 text-lg font-bold tracking-tight text-[#f8fafc]">
              Resumo analítico
            </h2>
            <Badge
              variant="outline"
              className="border-[#1a363b] bg-[#0d2023] text-[#94a8ac]"
            >
              {visibleReports.length} relatório(s)
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <BigStatCard
              title="Relatórios"
              value={visibleReports.length}
              subtitle="quantidade total"
              icon={FileBarChart2}
              accentClass="border-l-[#94a8ac]"
              iconClass="text-[#94a8ac]"
            />
            <BigStatCard
              title="Impressões"
              value={formatNumber(totals.impressions)}
              subtitle={`média ${formatNumber(averages.impressions)}`}
              icon={Eye}
              accentClass="border-l-sky-400"
              iconClass="text-sky-400"
            />
            <BigStatCard
              title="Alcance"
              value={formatNumber(totals.reach)}
              subtitle={`média ${formatNumber(averages.reach)}`}
              icon={Users}
              accentClass="border-l-emerald-500"
              iconClass="text-emerald-400"
            />
            <BigStatCard
              title="Engajamento"
              value={formatNumber(totals.engagement)}
              subtitle={`média ${formatNumber(averages.engagement)}`}
              icon={TrendingUp}
              accentClass="border-l-[#f2b705]"
              iconClass="text-[#f2b705]"
            />
          </div>
        </section>

        {user.role !== "client" && (
          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardHeader className="border-b border-[#1a363b] pb-4">
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                <Plus className="size-4 text-[#f2b705]" />
                <span>Novo relatório</span>
              </CardTitle>
              <CardDescription className="text-xs text-[#94a8ac]">
                Registre os KPIs de desempenho de um período para o cliente.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
              <form
                onSubmit={handleCreate}
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="report-title"
                    className="text-xs text-[#94a8ac]"
                  >
                    Título
                  </Label>
                  <Input
                    id="report-title"
                    type="text"
                    placeholder="Título"
                    value={form.title}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        title: e.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="report-period"
                    className="text-xs text-[#94a8ac]"
                  >
                    Período
                  </Label>
                  <Input
                    id="report-period"
                    type="text"
                    placeholder="Período (ex: Abril 2026)"
                    value={form.periodLabel}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        periodLabel: e.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="report-client"
                    className="text-xs text-[#94a8ac]"
                  >
                    Cliente
                  </Label>
                  <select
                    id="report-client"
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

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="report-impressions"
                    className="text-xs text-[#94a8ac]"
                  >
                    Impressões
                  </Label>
                  <Input
                    id="report-impressions"
                    type="number"
                    placeholder="Impressões"
                    value={form.impressions}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        impressions: e.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="report-reach"
                    className="text-xs text-[#94a8ac]"
                  >
                    Alcance
                  </Label>
                  <Input
                    id="report-reach"
                    type="number"
                    placeholder="Alcance"
                    value={form.reach}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        reach: e.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="report-engagement"
                    className="text-xs text-[#94a8ac]"
                  >
                    Engajamento
                  </Label>
                  <Input
                    id="report-engagement"
                    type="number"
                    placeholder="Engajamento"
                    value={form.engagement}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        engagement: e.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="report-clicks"
                    className="text-xs text-[#94a8ac]"
                  >
                    Cliques
                  </Label>
                  <Input
                    id="report-clicks"
                    type="number"
                    placeholder="Cliques"
                    value={form.clicks}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        clicks: e.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <Label
                    htmlFor="report-followers"
                    className="text-xs text-[#94a8ac]"
                  >
                    Seguidores ganhos
                  </Label>
                  <Input
                    id="report-followers"
                    type="number"
                    placeholder="Seguidores ganhos"
                    value={form.followersGained}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        followersGained: e.target.value,
                      }))
                    }
                    className={inputClassName}
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
                  <Label
                    htmlFor="report-notes"
                    className="text-xs text-[#94a8ac]"
                  >
                    Observações
                  </Label>
                  <textarea
                    id="report-notes"
                    placeholder="Observações"
                    value={form.notes}
                    onChange={(e) =>
                      setForm((current) => ({
                        ...current,
                        notes: e.target.value,
                      }))
                    }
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
                    <span>{creating ? "Criando..." : "Criar relatório"}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardHeader className="border-b border-[#1a363b] pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-[#f8fafc]">
                <BarChart3 className="size-4 text-[#f2b705]" />
                <span>Melhores relatórios por alcance</span>
              </CardTitle>
              <CardDescription className="text-xs text-[#94a8ac]">
                Comparativo proporcional dos 5 maiores alcances
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
              {bestReportsByReach.length === 0 ? (
                <p className="m-0 py-2 text-sm text-[#94a8ac]">
                  Sem dados suficientes.
                </p>
              ) : (
                <SimpleComparisonChart
                  data={bestReportsByReach.map((report) => ({
                    id: report.id,
                    label: `${report.client.name} • ${report.periodLabel}`,
                    value: report.reach,
                    secondary: `${report.title} • Eng: ${formatNumber(report.engagement)}`,
                  }))}
                />
              )}
            </CardContent>
          </Card>

          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardHeader className="border-b border-[#1a363b] pb-4">
              <CardTitle className="flex items-center gap-2 text-base font-bold text-[#f8fafc]">
                <TrendingUp className="size-4 text-[#f2b705]" />
                <span>Médias por relatório</span>
              </CardTitle>
              <CardDescription className="text-xs text-[#94a8ac]">
                Desempenho médio consolidado entre os relatórios listados
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <StatItem
                  label="Impressões"
                  value={averages.impressions}
                  icon={Eye}
                />
                <StatItem label="Alcance" value={averages.reach} icon={Users} />
                <StatItem
                  label="Engajamento"
                  value={averages.engagement}
                  icon={TrendingUp}
                />
                <StatItem
                  label="Cliques"
                  value={averages.clicks}
                  icon={MousePointerClick}
                />
                <StatItem
                  label="Seguidores ganhos"
                  value={averages.followersGained}
                  icon={UserPlus}
                />
              </div>
            </CardContent>
          </Card>
        </section>

        <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
          <CardHeader className="border-b border-[#1a363b] pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                  <FileBarChart2 className="size-4 text-[#f2b705]" />
                  <span>Lista de relatórios</span>
                </CardTitle>
                <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                  Consulte, edite métricas ou exclua relatórios registrados.
                </CardDescription>
              </div>
              <Badge
                variant="outline"
                className="border-[#1a363b] bg-[#0b1a1d] text-[#f2b705]"
              >
                {visibleReports.length} relatório(s)
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            {loading ? (
              <p className="m-0 py-4 text-sm text-[#94a8ac]">
                Carregando relatórios...
              </p>
            ) : visibleReports.length === 0 ? (
              <p className="m-0 py-4 text-sm text-[#94a8ac]">
                Nenhum relatório cadastrado.
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {visibleReports.map((report) => {
                  const isEditing = editingId === report.id;
                  const isSaving = savingId === report.id;
                  const isDeleting = deletingId === report.id;

                  return (
                    <Card
                      key={report.id}
                      className="border border-[#1a363b] bg-[#0b1a1d] py-4 ring-0"
                    >
                      <CardContent className="flex flex-col gap-4">
                        {isEditing ? (
                          <div className="flex flex-col gap-4">
                            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Título
                                </Label>
                                <Input
                                  type="text"
                                  value={editingForm.title}
                                  onChange={(e) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      title: e.target.value,
                                    }))
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Período
                                </Label>
                                <Input
                                  type="text"
                                  value={editingForm.periodLabel}
                                  onChange={(e) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      periodLabel: e.target.value,
                                    }))
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Cliente
                                </Label>
                                <select
                                  value={editingForm.clientId}
                                  onChange={(e) =>
                                    setEditingForm((current) => ({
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

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Impressões
                                </Label>
                                <Input
                                  type="number"
                                  value={editingForm.impressions}
                                  onChange={(e) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      impressions: e.target.value,
                                    }))
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Alcance
                                </Label>
                                <Input
                                  type="number"
                                  value={editingForm.reach}
                                  onChange={(e) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      reach: e.target.value,
                                    }))
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Engajamento
                                </Label>
                                <Input
                                  type="number"
                                  value={editingForm.engagement}
                                  onChange={(e) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      engagement: e.target.value,
                                    }))
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Cliques
                                </Label>
                                <Input
                                  type="number"
                                  value={editingForm.clicks}
                                  onChange={(e) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      clicks: e.target.value,
                                    }))
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <Label className="text-xs text-[#94a8ac]">
                                  Seguidores ganhos
                                </Label>
                                <Input
                                  type="number"
                                  value={editingForm.followersGained}
                                  onChange={(e) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      followersGained: e.target.value,
                                    }))
                                  }
                                  className={inputClassName}
                                />
                              </div>

                              <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-4">
                                <Label className="text-xs text-[#94a8ac]">
                                  Observações
                                </Label>
                                <textarea
                                  value={editingForm.notes}
                                  onChange={(e) =>
                                    setEditingForm((current) => ({
                                      ...current,
                                      notes: e.target.value,
                                    }))
                                  }
                                  className={textareaClassName}
                                />
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2.5">
                              <Button
                                type="button"
                                onClick={() => handleSave(report.id)}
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
                                  {report.title}
                                </h3>
                                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#94a8ac]">
                                  <span className="inline-flex items-center gap-1.5">
                                    <Building2 className="size-3.5 text-[#f2b705]" />
                                    <span className="text-[#f8fafc]">
                                      {report.client.name}
                                    </span>
                                  </span>
                                  <span className="inline-flex items-center gap-1.5">
                                    <Calendar className="size-3.5" />
                                    <span>Período: {report.periodLabel}</span>
                                  </span>
                                  <span>
                                    Criado em:{" "}
                                    {new Date(
                                      report.createdAt
                                    ).toLocaleDateString("pt-BR")}
                                  </span>
                                </div>
                              </div>

                              <Badge
                                variant="outline"
                                className="h-6 border-[#f2b705]/35 bg-[#f2b705]/10 px-2.5 text-xs font-semibold text-[#f2b705]"
                              >
                                Relatório
                              </Badge>
                            </div>

                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                              <StatItem
                                label="Impressões"
                                value={report.impressions}
                                icon={Eye}
                              />
                              <StatItem
                                label="Alcance"
                                value={report.reach}
                                icon={Users}
                              />
                              <StatItem
                                label="Engajamento"
                                value={report.engagement}
                                icon={TrendingUp}
                              />
                              <StatItem
                                label="Cliques"
                                value={report.clicks}
                                icon={MousePointerClick}
                              />
                              <StatItem
                                label="Seguidores ganhos"
                                value={report.followersGained}
                                icon={UserPlus}
                              />
                            </div>

                            <div className="rounded-lg border border-[#1a363b] bg-[#071416] p-3 text-sm leading-relaxed whitespace-pre-wrap text-[#f8fafc]/90">
                              {report.notes?.trim() || "Sem observações."}
                            </div>

                            {user.role !== "client" && (
                              <div className="flex flex-wrap gap-2.5 border-t border-[#1a363b] pt-3">
                                <Button
                                  type="button"
                                  onClick={() => startEdit(report)}
                                  className="h-9 bg-[#f2b705] px-3.5 text-xs font-bold text-[#071416] hover:bg-[#eab308]"
                                >
                                  <Pencil className="size-3.5" />
                                  <span>Editar</span>
                                </Button>

                                <Button
                                  type="button"
                                  variant="destructive"
                                  onClick={() => handleDelete(report.id)}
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

function BigStatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accentClass,
  iconClass,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  accentClass: string;
  iconClass: string;
}) {
  return (
    <Card
      className={cn(
        "border border-[#1a363b] border-l-4 bg-[#0d2023] py-4 ring-0",
        accentClass
      )}
    >
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium tracking-wide text-[#94a8ac] uppercase">
            {title}
          </span>
          <Icon className={cn("size-4 shrink-0", iconClass)} />
        </div>
        <strong className="text-3xl leading-none font-bold tracking-tight text-[#f8fafc]">
          {value}
        </strong>
        <span className="text-xs text-[#94a8ac]">{subtitle}</span>
      </CardContent>
    </Card>
  );
}

function StatItem({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-lg border border-[#1a363b] bg-[#071416] p-3">
      <div className="mb-1.5 flex items-center justify-between gap-1.5 text-[11px] font-medium text-[#94a8ac]">
        <span className="truncate">{label}</span>
        <Icon className="size-3.5 shrink-0 text-[#f2b705]" />
      </div>
      <div className="text-lg font-bold tracking-tight text-[#f8fafc]">
        {formatNumber(value)}
      </div>
    </div>
  );
}

function SimpleComparisonChart({
  data,
}: {
  data: Array<{ id: string; label: string; value: number; secondary?: string }>;
}) {
  const max = Math.max(...data.map((item) => item.value), 1);

  return (
    <div className="flex flex-col gap-3.5">
      {data.map((item) => (
        <div key={item.id} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-sm">
            <strong className="truncate font-semibold text-[#f8fafc]">
              {item.label}
            </strong>
            <span className="shrink-0 font-bold text-[#f2b705]">
              {formatNumber(item.value)}
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#122a2e]">
            <div
              className="h-full rounded-full bg-[#f2b705]"
              style={{
                width: `${Math.max((item.value / max) * 100, 2)}%`,
              }}
            />
          </div>

          {item.secondary ? (
            <div className="text-xs text-[#94a8ac]">{item.secondary}</div>
          ) : null}
        </div>
      ))}
    </div>
  );
}

function formatNumber(value: number) {
  return value.toLocaleString("pt-BR");
}
