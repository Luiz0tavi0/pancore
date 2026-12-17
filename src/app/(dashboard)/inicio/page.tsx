//src/app/(dashboard)/inicio/page.tsx
import type { Metadata } from "next";
import Link from "next/link";

import {
  ArrowUpRight,
  BarChart3,
  FileClock,
  Plus,
} from "lucide-react";
import { Notice } from "@/components/shared/feedback";
import { PageHeading } from "@/components/shared/page-heading";
import { getDashboardSummary } from "@/server/repositories/operations";
import { loadCurrentProfile } from "@/server/services/current-user";
import { connection } from "next/server";

export const metadata: Metadata = {
  title: "Início",
};

interface HomePageProps {
  searchParams: Promise<{ logout_error?: string; reason?: string }>;
}

const shortcutItems = [
  {
    href: "/negociacoes",
    title: "Negociações",
    description: "Consulte o andamento das oportunidades comerciais.",
    icon: BarChart3,
  },
  {
    href: "/cotacoes",
    title: "Histórico de cotações",
    description: "Acesse os registros de cotações disponíveis para seu perfil.",
    icon: FileClock,
  },
];

export default async function HomePage({ searchParams }: HomePageProps) {

  await connection();
  const [summary, currentProfile, query] = await Promise.all([
    getDashboardSummary(),
    loadCurrentProfile(),
    searchParams,
  ]);
  const userName =
    currentProfile.status === "ready" ? currentProfile.profile.nome : "equipe";

  return (
    <div className="mx-auto w-full max-w-7xl">
      <PageHeading
        breadcrumbs={[{ label: "Início" }]}
        description="Acompanhe os registros comerciais disponíveis e acesse rapidamente suas áreas de trabalho."
        title={`Olá, ${userName}`}
      />

      {query.logout_error === "1" && (
        <div className="mb-6">
          <Notice tone="error">
            Não foi possível encerrar a sessão. Você continua conectado; tente sair novamente.
          </Notice>
        </div>
      )}
      {query.reason === "forbidden" && (
        <div className="mb-6">
          <Notice tone="warning">
            Essa área está disponível somente para administradores.
          </Notice>
        </div>
      )}

      {summary.status === "error" ? (
        <div className="mb-6">
          <Notice tone="error">{summary.message}</Notice>
        </div>
      ) : (
        <section aria-label="Indicadores reais" className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <article className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-muted">Negociações</p>
                <p className="mt-3 text-3xl font-semibold tracking-tight">{summary.data.negotiations}</p>
                <p className="mt-1 text-xs text-muted">Oportunidades registradas</p>
              </div>
              <span className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-institutional">
                <BarChart3 aria-hidden="true" size={21} />
              </span>
            </div>
          </article>
          <article className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-muted">Cotações</p>
                <p className="mt-3 text-3xl font-semibold tracking-tight">{summary.data.quotes}</p>
                <p className="mt-1 text-xs text-muted">Cotações registradas</p>
              </div>
              <span className="flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-green">
                <FileClock aria-hidden="true" size={21} />
              </span>
            </div>
          </article>
        </section>
      )}

      <section className="mb-8">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Acesso rápido</h2>
            <p className="mt-1 text-sm text-muted">Continue seu trabalho no Pancore.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {shortcutItems.map(({ href, title, description, icon: Icon }) => (
            <Link
              className="group flex min-h-32 items-start gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-6"
              href={href}
              key={href}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-background text-institutional">
                <Icon aria-hidden="true" size={21} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-semibold">
                  {title}
                  <ArrowUpRight aria-hidden="true" className="text-muted transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-institutional" size={16} />
                </span>
                <span className="mt-2 block text-sm leading-6 text-muted">{description}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-blue-100 bg-blue-50/70 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-white text-institutional">
            <Plus aria-hidden="true" size={19} />
          </span>
          <div className="min-w-0">
            <h2 className="font-semibold">Nova oportunidade comercial</h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-muted">
              Registre os dados do cliente e do veículo para acompanhar uma nova negociação.
            </p>
            {currentProfile.status === "ready" &&
            currentProfile.profile.base_id ? (
              <Link className="mt-3 inline-flex min-h-10 items-center gap-2 text-sm font-semibold text-institutional hover:underline" href="/negociacoes/nova">
                Registrar negociação
                <ArrowUpRight aria-hidden="true" size={15} />
              </Link>
            ) : (
              <p className="mt-3 text-sm font-medium text-amber-900">
                Solicite ao administrador a associação de uma base antes de iniciar.
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
