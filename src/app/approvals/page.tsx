"use client";

import { useEffect, useState } from "react";
import {
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  RotateCcw,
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

type Content = {
  id: string;
  title: string;
  type?: string | null;
  status: string;
  scheduledDate?: string | null;
  approvalNote?: string | null;
  client?: {
    id: string;
    name: string;
  } | null;
};

export default function ApprovalsPage() {
  const { user, loading: userLoading } = useCurrentUser({
    redirectToLogin: true,
  });

  const [items, setItems] = useState<Content[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function load() {
    try {
      const res = await fetch("/api/contents", {
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();

      if (Array.isArray(data)) {
        setItems(data.filter((content) => content.status === "waiting_client"));
      } else {
        setItems([]);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!userLoading && user) {
      load();
    }
  }, [userLoading, user]);

  async function update(id: string, status: string) {
    try {
      setUpdatingId(id);
      const response = await fetch(`/api/contents/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ status }),
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data?.message || "Erro ao atualizar aprovação.");
        return;
      }

      await load();
    } finally {
      setUpdatingId(null);
    }
  }

  if (userLoading || !user) {
    return null;
  }

  return (
    <AppShell
      title="Aprovações"
      subtitle="Conteúdos aguardando retorno do cliente."
    >
      <Card className="border border-[#1a363b] bg-[#0d2023] ring-0">
        <CardHeader className="border-b border-[#1a363b] pb-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg font-bold text-[#f8fafc]">
                <CheckSquare className="size-4 text-[#f2b705]" />
                <span>Fila de aprovação</span>
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs text-[#94a8ac]">
                Conteúdos com status aguardando retorno do cliente.
              </CardDescription>
            </div>
            <Badge className="bg-[#f2b705] font-bold text-[#071416]">
              {items.length}
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="pt-4">
          {loading ? (
            <p className="m-0 py-4 text-sm text-[#94a8ac]">
              Carregando aprovações...
            </p>
          ) : items.length === 0 ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-[#1a363b] bg-[#0b1a1d] p-4 text-sm text-[#94a8ac]">
              <CheckCircle2 className="size-4 text-emerald-400" />
              <span>Nenhum conteúdo aguardando aprovação.</span>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {items.map((content) => (
                <div
                  key={content.id}
                  className="flex flex-col gap-3 rounded-xl border border-[#1a363b] bg-[#0b1a1d] p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <strong className="block text-base font-bold text-[#f8fafc]">
                        {content.title}
                      </strong>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#94a8ac]">
                        {content.client?.name && (
                          <span className="inline-flex items-center gap-1.5">
                            <Building2 className="size-3.5 text-[#f2b705]" />
                            <span className="text-[#f8fafc]">
                              {content.client.name}
                            </span>
                          </span>
                        )}
                        {content.type && (
                          <Badge
                            variant="secondary"
                            className="h-5 bg-[#122a2e] px-2 text-xs text-[#f8fafc] capitalize"
                          >
                            {content.type}
                          </Badge>
                        )}
                        {content.scheduledDate && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="size-3.5" />
                            <span>
                              {new Date(
                                content.scheduledDate
                              ).toLocaleDateString("pt-BR")}
                            </span>
                          </span>
                        )}
                      </div>
                    </div>

                    <Badge
                      variant="outline"
                      className="h-6 border-[#f2b705]/40 bg-[#f2b705]/15 px-2.5 text-xs font-semibold text-[#f2b705]"
                    >
                      <Clock className="size-3" />
                      <span>Aguardando cliente</span>
                    </Badge>
                  </div>

                  {user.role === "client" && (
                    <div className="flex flex-wrap gap-2.5 border-t border-[#1a363b] pt-3">
                      <Button
                        type="button"
                        onClick={() => update(content.id, "approved")}
                        disabled={updatingId === content.id}
                        className="h-9 bg-[#f2b705] px-4 text-xs font-bold text-[#071416] hover:bg-[#eab308]"
                      >
                        <CheckCircle2 className="size-3.5" />
                        <span>Aprovar</span>
                      </Button>

                      <Button
                        type="button"
                        variant="destructive"
                        onClick={() => update(content.id, "changes_requested")}
                        disabled={updatingId === content.id}
                        className="h-9 border border-red-500/35 bg-red-500/15 px-4 text-xs font-semibold text-red-200 hover:bg-red-500/25"
                      >
                        <RotateCcw className="size-3.5" />
                        <span>Ajustar</span>
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}
