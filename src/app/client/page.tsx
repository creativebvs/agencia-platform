"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Eye,
  FileBarChart2,
  MousePointerClick,
  RotateCcw,
  Send,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import AppShell from "@/components/AppShell";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Content = {
  id: string;
  title: string;
  type: string;
  status: string;
  scheduledDate?: string | null;
};

type Report = {
  id: string;
  title: string;
  periodLabel: string;
  impressions: number;
  reach: number;
  engagement: number;
  clicks: number;
  followersGained: number;
  notes?: string | null;
  createdAt?: string;
};

export default function ClientDashboardPage() {
  const { user, loading: userLoading } = useCurrentUser({
    redirectToLogin: true,
  });

  const [contents, setContents] = useState<Content[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (userLoading || !user) return;

    let active = true;

    async function loadDashboard() {
      try {
        const [contentsRes, reportsRes] = await Promise.all([
          fetch("/api/contents", {
            credentials: "include",
            cache: "no-store",
          }),
          fetch("/api/reports", {
            credentials: "include",
            cache: "no-store",
          }),
        ]);

        const [contentsData, reportsData] = await Promise.all([
          contentsRes.ok ? contentsRes.json() : [],
          reportsRes.ok ? reportsRes.json() : [],
        ]);

        if (!active) return;

        setContents(Array.isArray(contentsData) ? contentsData : []);
        setReports(Array.isArray(reportsData) ? reportsData : []);
      } catch (error) {
        console.error("Erro ao carregar painel do cliente:", error);
        if (active) {
          setContents([]);
          setReports([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      active = false;
    };
  }, [userLoading, user]);

  const demandStats = useMemo(() => {
    let waiting = 0;
    let approved = 0;
    let changesRequested = 0;
    let published = 0;

    for (const item of contents) {
      if (item.status === "waiting_client") waiting += 1;
      else if (item.status === "approved") approved += 1;
      else if (item.status === "changes_requested") changesRequested += 1;
      else if (item.status === "published") published += 1;
    }

    return {
      waiting,
      approved,
      changesRequested,
      published,
      total: contents.length,
    };
  }, [contents]);

  const reportTotals = useMemo(() => {
    return reports.reduce(
      (acc, report) => {
        acc.impressions += Number(report.impressions || 0);
        acc.reach += Number(report.reach || 0);
        acc.engagement += Number(report.engagement || 0);
        acc.clicks += Number(report.clicks || 0);
        acc.followersGained += Number(report.followersGained || 0);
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
  }, [reports]);

  const recentReports = useMemo(() => reports.slice(0, 5), [reports]);

  if (userLoading || !user) return null;

  return (
    <AppShell
      title="Painel do Cliente"
      subtitle="Acompanhe suas demandas, aprovações e resultados"
    >
      <div className="flex flex-col gap-6">
        <Card className="border border-[#1a363b] bg-[#0d2023] py-5 ring-0">
          <CardContent className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold tracking-wider text-[#f2b705] uppercase">
                  Bem-vindo(a)
                </span>
                {user.client?.name && (
                  <Badge
                    variant="outline"
                    className="h-5 border-[#1a363b] bg-[#0b1a1d] px-2 text-xs font-semibold text-[#f8fafc]"
                  >
                    <Building2 className="size-3 text-[#f2b705]" />
                    <span>{user.client.name}</span>
                  </Badge>
                )}
              </div>

              <h2 className="m-0 text-xl font-bold tracking-tight text-[#f8fafc] sm:text-2xl">
                Olá, {user.name}
                {user.client?.name ? ` • ${user.client.name}` : ""}
              </h2>

              <p className="m-0 text-sm text-[#94a8ac]">
                Confira o andamento dos conteúdos produzidos pela Creative e os
                resultados dos seus relatórios.
              </p>
            </div>

            {!loading && demandStats.waiting > 0 && (
              <Link
                href="/client/approvals"
                className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#f2b705] px-4 text-xs font-bold text-[#071416] no-underline transition-colors hover:bg-[#eab308]"
              >
                <Clock className="size-4" />
                <span>
                  {demandStats.waiting} conteúdo(s) aguardando aprovação
                </span>
                <ArrowRight className="size-3.5" />
              </Link>
            )}
          </CardContent>
        </Card>

        {loading ? (
          <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
            <CardContent className="py-6 text-sm text-[#94a8ac]">
              Carregando resumo...
            </CardContent>
          </Card>
        ) : (
          <>
            <section className="flex flex-col gap-3.5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="m-0 text-lg font-bold tracking-tight text-[#f8fafc]">
                  Resumo das demandas
                </h2>
                <Badge
                  variant="outline"
                  className="border-[#1a363b] bg-[#0d2023] text-[#94a8ac]"
                >
                  {demandStats.total} conteúdo(s)
                </Badge>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <DemandStatCard
                  label="Aguardando sua aprovação"
                  value={demandStats.waiting}
                  subtitle="prontos para sua análise"
                  icon={Clock}
                  accentClass="border-l-[#f2b705]"
                  iconClass="text-[#f2b705]"
                />
                <DemandStatCard
                  label="Aprovados"
                  value={demandStats.approved}
                  subtitle="liberados para publicação"
                  icon={CheckCircle2}
                  accentClass="border-l-emerald-500"
                  iconClass="text-emerald-400"
                />
                <DemandStatCard
                  label="Ajustes pedidos"
                  value={demandStats.changesRequested}
                  subtitle="em revisão pela equipe"
                  icon={RotateCcw}
                  accentClass="border-l-red-500"
                  iconClass="text-red-400"
                />
                <DemandStatCard
                  label="Publicados"
                  value={demandStats.published}
                  subtitle="conteúdos finalizados"
                  icon={Send}
                  accentClass="border-l-cyan-400"
                  iconClass="text-cyan-400"
                />
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="m-0 text-lg font-bold tracking-tight text-[#f8fafc]">
                  Resumo de resultados
                </h2>
                <Badge
                  variant="outline"
                  className="border-[#1a363b] bg-[#0d2023] text-[#94a8ac]"
                >
                  {reports.length} relatório(s)
                </Badge>
              </div>

              {reports.length === 0 ? (
                <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
                  <CardContent className="flex items-center gap-3 py-6 text-sm text-[#94a8ac]">
                    <BarChart3 className="size-4 text-[#f2b705]" />
                    <span>Nenhum relatório lançado ainda.</span>
                  </CardContent>
                </Card>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    <ResultKpiCard
                      label="Impressões"
                      value={formatNumber(reportTotals.impressions)}
                      icon={Eye}
                    />
                    <ResultKpiCard
                      label="Alcance"
                      value={formatNumber(reportTotals.reach)}
                      icon={Users}
                    />
                    <ResultKpiCard
                      label="Engajamento"
                      value={formatNumber(reportTotals.engagement)}
                      icon={TrendingUp}
                    />
                    <ResultKpiCard
                      label="Cliques"
                      value={formatNumber(reportTotals.clicks)}
                      icon={MousePointerClick}
                    />
                    <ResultKpiCard
                      label="Seguidores ganhos"
                      value={formatNumber(reportTotals.followersGained)}
                      icon={UserPlus}
                    />
                  </div>

                  <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
                    <CardHeader className="border-b border-[#1a363b] pb-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <CardTitle className="flex items-center gap-2 text-base font-bold text-[#f8fafc]">
                            <FileBarChart2 className="size-4 text-[#f2b705]" />
                            <span>Últimos relatórios</span>
                          </CardTitle>
                          <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                            Detalhamento dos períodos mais recentes
                          </CardDescription>
                        </div>
                        <Badge
                          variant="outline"
                          className="border-[#1a363b] bg-[#0b1a1d] text-[#f2b705]"
                        >
                          {recentReports.length} exibido(s)
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="flex flex-col gap-3 pt-4">
                      {recentReports.map((report) => (
                        <div
                          key={report.id}
                          className="flex flex-col gap-3 rounded-xl border border-[#1a363b] bg-[#0b1a1d] p-4"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-base font-bold text-[#f8fafc]">
                                {report.title}
                              </div>
                              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#94a8ac]">
                                <Calendar className="size-3.5 text-[#f2b705]" />
                                <span>{report.periodLabel}</span>
                              </div>
                            </div>

                            <Badge
                              variant="outline"
                              className="h-6 border-[#f2b705]/35 bg-[#f2b705]/10 px-2.5 text-xs font-semibold text-[#f2b705]"
                            >
                              Relatório
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
                            <MiniMetric
                              label="Impressões"
                              value={formatNumber(report.impressions || 0)}
                            />
                            <MiniMetric
                              label="Alcance"
                              value={formatNumber(report.reach || 0)}
                            />
                            <MiniMetric
                              label="Engajamento"
                              value={formatNumber(report.engagement || 0)}
                            />
                            <MiniMetric
                              label="Cliques"
                              value={formatNumber(report.clicks || 0)}
                            />
                            <MiniMetric
                              label="Seguidores ganhos"
                              value={formatNumber(report.followersGained || 0)}
                            />
                          </div>

                          {report.notes?.trim() ? (
                            <div className="rounded-lg border border-[#1a363b] bg-[#071416] p-3 text-xs leading-relaxed whitespace-pre-wrap text-[#f8fafc]/90">
                              {report.notes}
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </>
              )}
            </section>

            <Card className="border border-[#1a363b] bg-[#0d2023] py-5 ring-0">
              <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="text-base font-bold text-[#f8fafc]">
                    Acesso rápido
                  </div>
                  <p className="m-0 mt-1 text-xs text-[#94a8ac]">
                    Navegue diretamente para aprovar conteúdos pendentes ou
                    consultar o calendário editorial.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    href="/client/approvals"
                    className="inline-flex h-11 items-center gap-2.5 rounded-lg bg-[#f2b705] px-5 text-sm font-bold text-[#071416] no-underline transition-colors hover:bg-[#eab308]"
                  >
                    <CheckSquare className="size-4" />
                    <span>Ir para Aprovações</span>
                    <Badge className="h-5 min-w-5 bg-[#071416] px-1.5 text-xs font-bold text-[#f2b705]">
                      {demandStats.waiting}
                    </Badge>
                  </Link>

                  <Link
                    href="/calendar"
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-[#1a363b] bg-[#0b1a1d] px-5 text-sm font-semibold text-[#f8fafc] no-underline transition-colors hover:border-[#f2b705]/50 hover:bg-[#143035]"
                  >
                    <Calendar className="size-4 text-[#f2b705]" />
                    <span>Abrir Calendário</span>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}

function DemandStatCard({
  label,
  value,
  subtitle,
  icon: Icon,
  accentClass,
  iconClass,
}: {
  label: string;
  value: number;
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
            {label}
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

function ResultKpiCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon: LucideIcon;
}) {
  return (
    <Card className="border border-[#1a363b] bg-[#0d2023] py-4 ring-0">
      <CardContent className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#94a8ac]">{label}</span>
          <Icon className="size-4 shrink-0 text-[#f2b705]" />
        </div>
        <strong className="text-2xl leading-none font-bold tracking-tight text-[#f8fafc]">
          {value}
        </strong>
      </CardContent>
    </Card>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#1a363b] bg-[#071416] px-3 py-2.5">
      <div className="text-[11px] font-medium text-[#94a8ac]">{label}</div>
      <div className="mt-1 text-base font-bold text-[#f8fafc]">{value}</div>
    </div>
  );
}

function formatNumber(value: number) {
  return value.toLocaleString("pt-BR");
}
