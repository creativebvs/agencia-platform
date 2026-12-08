"use client";

import { useEffect, useState } from "react";
import { Lock, LogIn, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function getHomePathForRole(role?: string | null) {
  return role === "client" ? "/client" : "/dashboard";
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function checkSession() {
      try {
        const res = await fetch("/api/auth/me", {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        });

        const data = await res.json();

        if (data && data.id) {
          window.location.replace(getHomePathForRole(data.role));
          return;
        }
      } catch (error) {
        console.error("Erro ao verificar sessão:", error);
      } finally {
        setCheckingSession(false);
      }
    }

    checkSession();
  }, []);

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    try {
      setLoading(true);

      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({
          email,
          password,
        }),
      });

      let data: {
        message?: string;
        role?: string;
        user?: { role?: string };
      } | null = null;

      try {
        data = await res.json();
      } catch {
        data = null;
      }

      if (!res.ok) {
        setErrorMessage(data?.message || "Erro ao fazer login.");
        return;
      }

      const role = data?.user?.role || data?.role;
      window.location.replace(getHomePathForRole(role));
    } catch (error) {
      console.error("Erro ao fazer login:", error);
      setErrorMessage("Erro ao fazer login.");
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#071416] p-4 text-[#f8fafc]">
        <Card className="w-full max-w-sm border border-[#1a363b] bg-[#0d2023] ring-0">
          <CardContent className="flex items-center justify-center gap-3 py-6 text-sm text-[#94a8ac]">
            <img
              src="/favi.png"
              alt="Creative Hub"
              className="h-5 w-5 shrink-0 object-contain"
            />
            <span>Carregando...</span>
          </CardContent>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#071416] p-4 text-[#f8fafc]">
      <section className="flex w-full max-w-[440px] flex-col gap-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#1a363b] bg-[#0d2023] p-2">
              <img
                src="/favi.png"
                alt="Ícone Creative"
                className="h-full w-full object-contain"
              />
            </div>

            <img
              src="/logo.png"
              alt="Creative Marketing Digital"
              className="h-9 w-auto object-contain"
            />
          </div>

          <p className="m-0 text-sm text-[#94a8ac]">
            Creative Hub — Gestão de conteúdos, aprovações e clientes.
          </p>
        </div>

        <Card className="border border-[#1a363b] bg-[#0d2023] py-6 ring-0">
          <CardHeader className="px-6 pb-2">
            <CardTitle className="text-2xl font-bold tracking-tight text-[#f8fafc]">
              Entrar
            </CardTitle>
            <CardDescription className="text-sm text-[#94a8ac]">
              Faça login para acessar a plataforma.
            </CardDescription>
          </CardHeader>

          <CardContent className="px-6 pt-3">
            <form onSubmit={handleLogin} className="flex flex-col gap-4">
              {errorMessage && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/15 px-3.5 py-2.5 text-sm text-red-200">
                  {errorMessage}
                </div>
              )}

              <div className="flex flex-col gap-2">
                <Label htmlFor="login-email" className="text-[#f8fafc]">
                  <Mail className="size-3.5 text-[#f2b705]" />
                  <span>E-mail</span>
                </Label>
                <Input
                  id="login-email"
                  type="email"
                  placeholder="Digite seu e-mail"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  required
                  className="h-11 border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] placeholder:text-[#94a8ac]/70 focus-visible:border-[#f2b705] focus-visible:ring-[#f2b705]/25"
                />
              </div>

              <div className="flex flex-col gap-2">
                <Label htmlFor="login-password" className="text-[#f8fafc]">
                  <Lock className="size-3.5 text-[#f2b705]" />
                  <span>Senha</span>
                </Label>
                <Input
                  id="login-password"
                  type="password"
                  placeholder="Digite sua senha"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
                  required
                  className="h-11 border-[#1a363b] bg-[#071416] px-3 text-sm text-[#f8fafc] placeholder:text-[#94a8ac]/70 focus-visible:border-[#f2b705] focus-visible:ring-[#f2b705]/25"
                />
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="mt-2 h-11 w-full bg-[#f2b705] text-sm font-bold text-[#071416] hover:bg-[#eab308]"
              >
                <LogIn className="size-4" />
                <span>{loading ? "Entrando..." : "Entrar"}</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
