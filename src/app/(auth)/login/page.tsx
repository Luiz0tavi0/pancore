import type { Metadata } from "next";
import { connection } from "next/server";
import { LoginForm } from "@/features/auth/login-form";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Entrar",
};

export const instant = false;

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    reason?: string;
    error?: string;
    logged_out?: string;
  }>;
}

export default async function LoginPage({ searchParams }: LoginPageProps) {
  await connection();
  const query = await searchParams;
  const configured = getPublicSupabaseConfig().configured;
  const sessionMessage =
    query.reason === "session"
      ? "Sua sessão expirou ou não pôde ser validada. Entre novamente."
      : null;

  return (
    <main className="grid min-h-screen bg-surface lg:grid-cols-[minmax(0,1.05fr)_minmax(24rem,0.95fr)]">
      <section className="relative hidden min-h-screen flex-col justify-between overflow-hidden bg-[#14283F] px-12 py-10 text-white lg:flex xl:px-20">
        <div className="absolute -right-36 -top-32 size-[30rem] rounded-full border border-white/10" />
        <div className="absolute -right-16 top-16 size-[20rem] rounded-full border border-white/10" />
        <div className="relative flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-white/10 text-green">
            <svg aria-hidden="true" fill="none" height="26" viewBox="0 0 24 24" width="26">
              <path d="M12 3 19 6v5c0 4.7-2.9 8.1-7 10-4.1-1.9-7-5.3-7-10V6l7-3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.7" />
              <path d="m9 12 2 2 4-4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
          </span>
          <div>
            <p className="text-lg font-semibold">Vértice</p>
            <p className="text-xs text-blue-200">Proteção Veicular</p>
          </div>
        </div>
        <div className="relative max-w-xl py-16">
          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.22em] text-green">
            Pancore · Plataforma comercial
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight xl:text-5xl">
            Proteção para seguir em frente.
          </h1>
          <p className="mt-6 max-w-lg text-base leading-7 text-blue-100">
            Um espaço seguro para organizar negociações e preparar cotações com clareza e confiança.
          </p>
        </div>
        <p className="relative text-xs text-blue-200">
          Acesso exclusivo à equipe Vértice Proteção Veicular.
        </p>
      </section>

      <section className="flex min-h-screen flex-col px-5 py-7 sm:px-10 lg:px-12 xl:px-20">
        <div className="flex items-center gap-3 lg:hidden">
          <span className="flex size-10 items-center justify-center rounded-xl bg-[#14283F] text-green">
            <svg aria-hidden="true" fill="none" height="23" viewBox="0 0 24 24" width="23">
              <path d="M12 3 19 6v5c0 4.7-2.9 8.1-7 10-4.1-1.9-7-5.3-7-10V6l7-3Z" stroke="currentColor" strokeLinejoin="round" strokeWidth="1.7" />
              <path d="m9 12 2 2 4-4" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" />
            </svg>
          </span>
          <div>
            <p className="font-semibold">Vértice</p>
            <p className="text-xs text-muted">Proteção Veicular</p>
          </div>
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <div className="mb-8">
            <p className="text-sm font-semibold text-institutional">Bem-vindo ao Pancore</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">Acesse sua conta</h2>
            <p className="mt-3 text-sm leading-6 text-muted">
              Entre com seu e-mail corporativo e senha para continuar.
            </p>
          </div>
          <LoginForm
            configured={configured}
            loggedOut={query.logged_out === "1"}
            nextPath={query.next ?? "/inicio"}
            sessionMessage={sessionMessage}
          />
          <p className="mt-10 text-center text-xs leading-5 text-muted">
            Acesso protegido por Supabase Auth. Não compartilhe sua senha.
          </p>
        </div>
        <p className="text-center text-xs text-muted lg:text-right">
          © {new Date().getFullYear()} Vértice Proteção Veicular
        </p>
      </section>
    </main>
  );
}
