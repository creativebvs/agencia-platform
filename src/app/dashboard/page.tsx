"use client";

import { useEffect, useMemo, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  CheckCircle2,
  Clock,
  Eye,
  FileBarChart2,
  Layers,
  MousePointerClick,
  Send,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import AppShell from "@/components/AppShell";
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
  status: string;
  type?: string | null;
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
  client?: {
    id: string;
    name: string;
  } | null;
};

export default function DashboardPage() {
  const [contents, setContents] = useState<Content[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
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

        const contentsData = contentsRes.ok ? await contentsRes.json() : [];
        const reportsData = reportsRes.ok ? await reportsRes.json() : [];

        setContents(Array.isArray(contentsData) ? contentsData : []);
        setReports(Array.isArray(reportsData) ? reportsData : []);
      } catch (error) {
        console.error("Erro ao carregar dashboard:", error);
        setContents([]);
        setReports([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  const pending = useMemo(() => {
    return contents.filter(
      (c) => c.status === "waiting_client" || c.status === "in_review"
    );
  }, [contents]);

  const approved = useMemo(() => {
    return contents.filter((c) => c.status === "approved");
  }, [contents]);

  const published = useMemo(() => {
    return contents.filter((c) => c.status === "published");
  }, [contents]);

  const totals = useMemo(() => {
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

  const topReports = useMemo(() => {
    return [...reports]
      .sort((a, b) => Number(b.reach || 0) - Number(a.reach || 0))
      .slice(0, 5);
  }, [reports]);

  const averageReach =
    reports.length > 0 ? Math.round(totals.reach / reports.length) : 0;

  const averageEngagement =
    reports.length > 0 ? Math.round(totals.engagement / reports.length) : 0;

  return (
    <AppShell
      title="Dashboard"
      subtitle="Visão geral da operação e dos resultados"
    >
      {loading ? (
        <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
          <CardContent className="py-6 text-sm text-[#94a8ac]">
            Carregando...
          </CardContent>
        </Card>
      ) : (
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 text-lg font-bold tracking-tight text-[#f8fafc]">
                Resumo de conteúdos
              </h2>
              <Badge
                variant="outline"
                className="border-[#1a363b] bg-[#0d2023] text-[#94a8ac]"
              >
                {contents.length} total
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Pendentes"
                value={pending.length}
                accentClass="border-l-[#f2b705]"
                icon={Clock}
                iconClass="text-[#f2b705]"
                subtitle="aguardando cliente ou revisão"
              />
              <StatCard
                label="Aprovados"
                value={approved.length}
                accentClass="border-l-emerald-500"
                icon={CheckCircle2}
                iconClass="text-emerald-400"
                subtitle="prontos para avançar"
              />
              <StatCard
                label="Publicados"
                value={published.length}
                accentClass="border-l-sky-400"
                icon={Send}
                iconClass="text-sky-400"
                subtitle="já finalizados"
              />
              <StatCard
                label="Total"
                value={contents.length}
                accentClass="border-l-[#94a8ac]"
                icon={Layers}
                iconClass="text-[#94a8ac]"
                subtitle="todos os conteúdos"
              />
            </div>
          </section>

          <section className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 text-lg font-bold tracking-tight text-[#f8fafc]">
                Resumo de relatórios
              </h2>
              <Badge
                variant="outline"
                className="border-[#1a363b] bg-[#0d2023] text-[#94a8ac]"
              >
                {reports.length} relatório(s)
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Relatórios"
                value={reports.length}
                accentClass="border-l-[#94a8ac]"
                icon={FileBarChart2}
                iconClass="text-[#94a8ac]"
                subtitle="quantidade total"
              />
              <StatCard
                label="Impressões"
                value={formatNumber(totals.impressions)}
                accentClass="border-l-sky-400"
                icon={Eye}
                iconClass="text-sky-400"
                subtitle="soma geral"
              />
              <StatCard
                label="Alcance"
                value={formatNumber(totals.reach)}
                accentClass="border-l-emerald-500"
                icon={Users}
                iconClass="text-emerald-400"
                subtitle={`média ${formatNumber(averageReach)}`}
              />
              <StatCard
                label="Engajamento"
                value={formatNumber(totals.engagement)}
                accentClass="border-l-[#f2b705]"
                icon={TrendingUp}
                iconClass="text-[#f2b705]"
                subtitle={`média ${formatNumber(averageEngagement)}`}
              />
            </div>
          </section>

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
              <CardHeader className="border-b border-[#1a363b] pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-bold text-[#f8fafc]">
                      Conteúdos pendentes
                    </CardTitle>
                    <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                      Itens em revisão interna ou aguardando aprovação
                    </CardDescription>
                  </div>
                  <Badge className="bg-[#f2b705] font-bold text-[#071416]">
                    {pending.length}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="pt-2">
                {pending.length === 0 ? (
                  <p className="m-0 py-4 text-sm text-[#94a8ac]">
                    Nenhum conteúdo pendente
                  </p>
                ) : (
                  <div className="divide-y divide-[#1a363b]">
                    {pending.map((content) => (
                      <div
                        key={content.id}
                        className="flex items-center justify-between gap-3 py-3.5 first:pt-2 last:pb-1"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#f8fafc]">
                            {content.title}
                          </div>
                          <div className="mt-0.5 text-xs text-[#94a8ac] capitalize">
                            {content.type || "Sem tipo"}
                          </div>
                        </div>

                        <StatusBadge status={content.status} />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
              <CardHeader className="border-b border-[#1a363b] pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-bold text-[#f8fafc]">
                      Conteúdos aprovados
                    </CardTitle>
                    <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                      Prontos para agendamento ou publicação
                    </CardDescription>
                  </div>
                  <Badge
                    variant="secondary"
                    className="border border-emerald-500/30 bg-emerald-500/15 font-bold text-emerald-300"
                  >
                    {approved.length}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="pt-2">
                {approved.length === 0 ? (
                  <p className="m-0 py-4 text-sm text-[#94a8ac]">
                    Nenhum conteúdo aprovado
                  </p>
                ) : (
                  <div className="divide-y divide-[#1a363b]">
                    {approved.map((content) => (
                      <div
                        key={content.id}
                        className="flex items-center justify-between gap-3 py-3.5 first:pt-2 last:pb-1"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#f8fafc]">
                            {content.title}
                          </div>
                          <div className="mt-0.5 text-xs text-[#94a8ac] capitalize">
                            {content.type || "Sem tipo"}
                          </div>
                        </div>

                        <StatusBadge status={content.status} />
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
              <CardHeader className="border-b border-[#1a363b] pb-4">
                <CardTitle className="text-base font-bold text-[#f8fafc]">
                  KPIs consolidados
                </CardTitle>
                <CardDescription className="text-xs text-[#94a8ac]">
                  Somatório acumulado dos relatórios cadastrados
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-4">
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <MiniStatCard
                    label="Cliques"
                    value={formatNumber(totals.clicks)}
                    icon={MousePointerClick}
                  />
                  <MiniStatCard
                    label="Seguidores ganhos"
                    value={formatNumber(totals.followersGained)}
                    icon={UserPlus}
                  />
                  <MiniStatCard
                    label="Alcance"
                    value={formatNumber(totals.reach)}
                    icon={Users}
                  />
                  <MiniStatCard
                    label="Engajamento"
                    value={formatNumber(totals.engagement)}
                    icon={TrendingUp}
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
              <CardHeader className="border-b border-[#1a363b] pb-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-base font-bold text-[#f8fafc]">
                      Melhores relatórios por alcance
                    </CardTitle>
                    <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                      Top 5 resultados ordenados por alcance
                    </CardDescription>
                  </div>
                  <Badge
                    variant="outline"
                    className="border-[#1a363b] bg-[#0b1a1d] text-[#f2b705]"
                  >
                    Top {topReports.length}
                  </Badge>
                </div>
              </CardHeader>

              <CardContent className="pt-2">
                {topReports.length === 0 ? (
                  <p className="m-0 py-4 text-sm text-[#94a8ac]">
                    Sem relatórios ainda
                  </p>
                ) : (
                  <div className="divide-y divide-[#1a363b]">
                    {topReports.map((report) => (
                      <div
                        key={report.id}
                        className="flex items-center justify-between gap-3 py-3.5 first:pt-2 last:pb-1"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-semibold text-[#f8fafc]">
                            {report.title}
                          </div>
                          <div className="mt-0.5 truncate text-xs text-[#94a8ac]">
                            {report.periodLabel}
                            {report.client?.name
                              ? ` • ${report.client.name}`
                              : ""}
                          </div>
                        </div>

                        <Badge className="shrink-0 bg-[#f2b705]/15 px-2.5 py-1 text-xs font-bold text-[#f2b705] border border-[#f2b705]/30">
                          {formatNumber(report.reach)}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        </div>
      )}
    </AppShell>
  );
}

function StatCard({
  label,
  value,
  accentClass,
  icon: Icon,
  iconClass,
  subtitle,
}: {
  label: string;
  value: string | number;
  accentClass: string;
  icon: LucideIcon;
  iconClass: string;
  subtitle: string;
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

function MiniStatCard({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-lg border border-[#1a363b] bg-[#0b1a1d] p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#94a8ac]">{label}</span>
        <Icon className="size-4 text-[#f2b705]" />
      </div>
      <div className="text-2xl font-bold tracking-tight text-[#f8fafc]">
        {value}
      </div>
    </div>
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
      label: "Alterações",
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
      className={cn("h-6 shrink-0 px-2.5 text-xs font-semibold", config.className)}
    >
      {config.label}
    </Badge>
  );
}

function formatNumber(value: number) {
  return value.toLocaleString("pt-BR");
}
