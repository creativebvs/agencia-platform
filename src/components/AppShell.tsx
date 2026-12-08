"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CheckSquare,
  FileText,
  FolderOpen,
  Home,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type AppShellProps = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

type NavItem = {
  href: string;
  label: string;
  roles: Array<"admin" | "creative" | "client">;
  icon: LucideIcon;
};

const navItems: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    roles: ["admin", "creative"],
    icon: LayoutDashboard,
  },
  {
    href: "/client",
    label: "Início",
    roles: ["client"],
    icon: Home,
  },
  {
    href: "/client/approvals",
    label: "Aprovações",
    roles: ["client"],
    icon: CheckSquare,
  },
  {
    href: "/contents",
    label: "Conteúdos",
    roles: ["admin", "creative"],
    icon: FileText,
  },
  {
    href: "/approvals",
    label: "Aprovações",
    roles: ["admin", "creative"],
    icon: CheckSquare,
  },
  {
    href: "/calendar",
    label: "Calendário",
    roles: ["admin", "creative", "client"],
    icon: Calendar,
  },
  {
    href: "/files",
    label: "Arquivos",
    roles: ["admin", "creative"],
    icon: FolderOpen,
  },
  {
    href: "/reports",
    label: "Relatórios",
    roles: ["admin", "creative"],
    icon: BarChart3,
  },
  {
    href: "/clients",
    label: "Clientes",
    roles: ["admin"],
    icon: Building2,
  },
  {
    href: "/users",
    label: "Usuários",
    roles: ["admin"],
    icon: Users,
  },
  {
    href: "/tasks",
    label: "Tarefas",
    roles: ["admin", "creative"],
    icon: ListChecks,
  },
];

function getRoleLabel(role: "admin" | "creative" | "client") {
  if (role === "admin") return "Admin";
  if (role === "creative") return "Creative";
  return "Cliente";
}

export default function AppShell({
  title,
  subtitle,
  children,
}: AppShellProps) {
  const { user, loading } = useCurrentUser({ redirectToLogin: true });

  const router = useRouter();
  const pathname = usePathname();

  const [notif, setNotif] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
      credentials: "include",
    });

    router.replace("/login");
    router.refresh();
  }

  function toggleSidebar() {
    setSidebarOpen((current) => !current);
  }

  function closeSidebarOnMobile() {
    if (isMobile) {
      setSidebarOpen(false);
    }
  }

  useEffect(() => {
    function handleResize() {
      const mobile = window.innerWidth < 900;

      setIsMobile(mobile);

      if (mobile) {
        setSidebarOpen(false);
      } else {
        setSidebarOpen(true);
      }
    }

    handleResize();

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadNotifications() {
      try {
        const res = await fetch("/api/notifications", {
          credentials: "include",
          cache: "no-store",
        });

        if (!res.ok) return;

        const data = await res.json();

        if (active) {
          setNotif(typeof data.count === "number" ? data.count : 0);
        }
      } catch (error) {
        console.error("Erro ao buscar notificações:", error);
      }
    }

    if (!loading && user && user.role !== "client") {
      loadNotifications();

      const interval = setInterval(loadNotifications, 5000);

      return () => {
        active = false;
        clearInterval(interval);
      };
    }

    return () => {
      active = false;
    };
  }, [loading, user]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#071416] text-[#f8fafc]">
        <div className="flex items-center gap-3 rounded-xl border border-[#1a363b] bg-[#0d2023] px-5 py-4 text-sm text-[#94a8ac]">
          <img
            src="/favi.png"
            alt="Creative Hub"
            className="h-5 w-5 object-contain"
          />
          <span>Carregando...</span>
        </div>
      </main>
    );
  }

  if (!user) return null;

  const visibleItems = navItems.filter((item) =>
    item.roles.includes(user.role)
  );

  const homeHref = user.role === "client" ? "/client" : "/dashboard";

  return (
    <div className="flex min-h-screen bg-[#071416] text-[#f8fafc]">
      {isMobile && sidebarOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 cursor-pointer border-0 bg-black/65 p-0"
        />
      )}

      <aside
        className={cn(
          "flex shrink-0 flex-col bg-[#0b1a1d] transition-all duration-200",
          isMobile
            ? cn(
                "fixed inset-y-0 left-0 z-50 w-[264px] border-r border-[#1a363b]",
                sidebarOpen ? "translate-x-0 shadow-2xl" : "-translate-x-full"
              )
            : sidebarOpen
              ? "w-[264px] border-r border-[#1a363b]"
              : "w-0 overflow-hidden border-r-0"
        )}
      >
        <div className="flex items-center justify-between border-b border-[#1a363b] px-5 py-5">
          <Link
            href={homeHref}
            onClick={closeSidebarOnMobile}
            className="flex flex-col gap-1.5 no-underline"
          >
            <img
              src="/logo.png"
              alt="Creative Marketing Digital"
              className="h-7 w-auto object-contain object-left"
            />
            <span className="text-[11px] font-semibold tracking-[0.14em] text-[#94a8ac] uppercase">
              Creative Hub
            </span>
          </Link>

          {isMobile && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setSidebarOpen(false)}
              aria-label="Fechar menu"
              className="text-[#94a8ac] hover:bg-[#122a2e] hover:text-[#f8fafc]"
            >
              <X className="size-4" />
            </Button>
          )}
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
          {visibleItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeSidebarOnMobile}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm whitespace-nowrap no-underline transition-colors",
                  active
                    ? "bg-[#f2b705] font-semibold text-[#071416]"
                    : "font-medium text-[#94a8ac] hover:bg-[#122a2e] hover:text-[#f8fafc]"
                )}
              >
                <Icon
                  className={cn(
                    "size-4 shrink-0",
                    active ? "text-[#071416]" : "text-[#94a8ac]"
                  )}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[#1a363b] px-5 py-3.5">
          <div className="flex items-center gap-2.5 text-xs text-[#94a8ac]">
            <img
              src="/favi.png"
              alt="Creative"
              className="h-4 w-4 shrink-0 object-contain"
            />
            <span className="truncate">Creative Marketing Digital</span>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-4 border-b border-[#1a363b] bg-[#0b1a1d] px-5 py-4">
          <div className="flex min-w-0 items-center gap-3.5">
            <Button
              type="button"
              variant="outline"
              size="icon-lg"
              onClick={toggleSidebar}
              aria-label="Abrir ou fechar menu"
              className="shrink-0 border-[#1a363b] bg-[#0d2023] text-[#f8fafc] hover:bg-[#143035] hover:text-[#f8fafc]"
            >
              <Menu className="size-4" />
            </Button>

            <div className="min-w-0">
              <h1 className="m-0 truncate text-xl leading-tight font-bold tracking-tight text-[#f8fafc] sm:text-2xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 mb-0 truncate text-xs text-[#94a8ac] sm:text-sm">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user.role !== "client" && (
              <Button
                type="button"
                variant="outline"
                size="icon-lg"
                onClick={() => router.push("/approvals")}
                title="Notificações"
                aria-label="Notificações"
                className="relative border-[#1a363b] bg-[#0d2023] text-[#f8fafc] hover:bg-[#143035] hover:text-[#f2b705]"
              >
                <Bell className="size-4" />

                {notif > 0 && (
                  <Badge className="absolute -top-1.5 -right-1.5 h-5 min-w-5 bg-[#f2b705] px-1.5 text-[11px] font-bold text-[#071416]">
                    {notif}
                  </Badge>
                )}
              </Button>
            )}

            <div className="flex items-center gap-3 rounded-lg border border-[#1a363b] bg-[#0d2023] px-3 py-1.5">
              <div className="text-right leading-tight">
                <div className="text-sm font-semibold text-[#f8fafc]">
                  {user.name}
                </div>
                <div className="mt-0.5 flex items-center justify-end gap-1.5 text-xs text-[#94a8ac]">
                  <Badge
                    variant="secondary"
                    className="h-4 bg-[#143035] px-1.5 text-[10px] font-semibold tracking-wide text-[#f2b705] uppercase"
                  >
                    {getRoleLabel(user.role)}
                  </Badge>
                  {user.client?.name && (
                    <span className="max-w-[140px] truncate text-[#94a8ac]">
                      {user.client.name}
                    </span>
                  )}
                </div>
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="h-8 border-[#1a363b] bg-[#0b1a1d] px-3 text-xs font-semibold text-[#f8fafc] hover:border-red-500/40 hover:bg-red-500/15 hover:text-red-300"
              >
                <LogOut className="size-3.5" />
                <span>Sair</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="min-w-0 flex-1 p-5 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
