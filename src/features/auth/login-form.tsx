"use client";

import { LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { useActionState } from "react";
import { loginAction, type LoginActionState } from "./actions";

interface LoginFormProps {
  configured: boolean;
  nextPath: string;
  loggedOut: boolean;
  sessionMessage: string | null;
}

const initialState: LoginActionState = { error: null };

export function LoginForm({
  configured,
  nextPath,
  loggedOut,
  sessionMessage,
}: LoginFormProps) {
  const [state, formAction, pending] = useActionState(loginAction, initialState);

  return (
    <>
      {loggedOut && (
        <div className="mb-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900" role="status">
          Você saiu da sua conta com segurança.
        </div>
      )}
      {sessionMessage && (
        <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950" role="status">
          {sessionMessage}
        </div>
      )}
      {!configured && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900" role="alert">
          O Supabase não está configurado neste ambiente. Defina a URL e a chave pública para habilitar o login.
        </div>
      )}
      {state.error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-900" role="alert">
          {state.error}
        </div>
      )}

      <form action={formAction} className="space-y-5">
        <input name="next" type="hidden" value={nextPath} />
        <div>
          <label className="mb-2 block text-sm font-medium" htmlFor="email">
            E-mail
          </label>
          <div className="relative">
            <Mail aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={18} />
            <input
              autoComplete="email"
              className="h-12 w-full rounded-xl border border-border bg-white pl-11 pr-4 text-sm outline-none transition focus:border-institutional focus:ring-4 focus:ring-blue-100"
              id="email"
              name="email"
              placeholder="nome@empresa.com"
              required
              type="email"
            />
          </div>
        </div>
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <label className="text-sm font-medium" htmlFor="password">
              Senha
            </label>
          </div>
          <div className="relative">
            <LockKeyhole aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={18} />
            <input
              autoComplete="current-password"
              className="h-12 w-full rounded-xl border border-border bg-white pl-11 pr-4 text-sm outline-none transition focus:border-institutional focus:ring-4 focus:ring-blue-100"
              id="password"
              name="password"
              placeholder="Sua senha"
              required
              type="password"
            />
          </div>
        </div>
        <button
          className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-institutional px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1d4a6b] disabled:cursor-not-allowed disabled:opacity-70"
          disabled={pending}
          type="submit"
        >
          {pending && <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />}
          {pending ? "Entrando..." : "Entrar"}
        </button>
      </form>
    </>
  );
}
