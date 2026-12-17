//src/app/(dashboard)/negociacoes/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import { Calculator, Plus, Search } from "lucide-react";
import { EmptyState, Notice } from "@/components/shared/feedback";
import { PageHeading } from "@/components/shared/page-heading";
import {
  formatCommercialDate,
  getNegotiationsOverview,
  getStageLabel,
} from "@/server/repositories/operations";
import { loadCurrentProfile } from "@/server/services/current-user";
import type { NegotiationStage } from "@/types/database.types";

export const metadata: Metadata = {
  title: "Negociações",
};

const stageStyles: Record<NegotiationStage, string> = {
  novo_lead: "bg-sky-50 text-sky-800",
  cotacao: "bg-blue-50 text-blue-800",
  em_negociacao: "bg-amber-50 text-amber-900",
  venda: "bg-emerald-50 text-emerald-800",
  perdida: "bg-slate-100 text-slate-700",
};

interface NegotiationsPageProps {
  searchParams: Promise<{ criada?: string }>;
}

export default async function NegotiationsPage({
  searchParams,
}: NegotiationsPageProps) {
  const [result, profileResult, query] = await Promise.all([
    getNegotiationsOverview(),
    loadCurrentProfile(),
    searchParams,
  ]);
  const canCreate =
    profileResult.status === "ready" && profileResult.profile.base_id !== null;

  return (
    <div className="mx-auto w-full max-w-7xl">
      <PageHeading
        breadcrumbs={[
          { label: "Início", href: "/inicio" },
          { label: "Negociações" },
        ]}
        description="Acompanhe as oportunidades comerciais visíveis para o seu perfil."
        title="Negociações"
      />

      {query.criada === "1" && (
        <div className="mb-5">
          <Notice tone="success">Negociação registrada com sucesso.</Notice>
        </div>
      )}
      {profileResult.status === "ready" && !profileResult.profile.base_id && (
        <div className="mb-5">
          <Notice tone="warning">
            Seu perfil ainda não possui uma base associada. Solicite o ajuste ao administrador para iniciar uma negociação.
          </Notice>
        </div>
      )}
      {canCreate && (
        <div className="mb-5 flex justify-end">
          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-institutional px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1d4a6b]"
            href="/negociacoes/nova"
          >
            <Plus aria-hidden="true" size={18} />
            Nova negociação
          </Link>
        </div>
      )}

      <section aria-label="Lista de negociações">
        {result.status === "error" ? (
          <Notice tone="error">{result.message}</Notice>
        ) : result.data.length === 0 ? (
          <EmptyState
            description="As oportunidades comerciais registradas para o seu perfil aparecerão nesta lista."
            icon={Search}
            title="Nenhuma negociação encontrada"
          />
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between gap-3">
              <p className="text-sm text-muted">
                Exibindo as {result.data.length} negociações mais recentes
              </p>
            </div>
            <div className="space-y-3 md:hidden">
              {result.data.map((negotiation) => (
                <article className="rounded-2xl border border-border bg-surface p-4 shadow-sm" key={negotiation.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{negotiation.clientName}</p>
                      <p className="mt-1 truncate text-sm text-muted">{negotiation.vehicleDescription}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${stageStyles[negotiation.stage]}`}>
                      {getStageLabel(negotiation.stage)}
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-border pt-3 text-xs text-muted">
                    <span>Circulação: {negotiation.circulationState}</span>
                    <span>{formatCommercialDate(negotiation.createdAt)}</span>
                  </div>
                  <p className="mt-2 truncate text-xs text-muted">
                    Responsável: {negotiation.ownerName}
                  </p>
                  <Link
                    className="mt-4 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border px-3 text-sm font-medium transition-colors hover:bg-background"
                    href={`/cotacoes/negociacao/${negotiation.id}`}
                  >
                    <Calculator aria-hidden="true" size={16} />
                    Cotar
                  </Link>
                </article>
              ))}
            </div>
            <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-sm md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-172.5 table-fixed text-left text-sm">
                  <thead className="bg-background text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th className="w-[24%] px-5 py-4 font-medium">Cliente</th>
                      <th className="w-[29%] px-5 py-4 font-medium">Veículo</th>
                      <th className="w-[18%] px-5 py-4 font-medium">Etapa</th>
                      <th className="w-[13%] px-5 py-4 font-medium">UF</th>
                      <th className="w-[12%] px-5 py-4 font-medium">Data</th>
                      <th className="w-[4%] px-5 py-4 font-medium" aria-label="Ações" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {result.data.map((negotiation) => (
                      <tr key={negotiation.id}>
                        <td className="truncate px-5 py-4 font-medium">{negotiation.clientName}</td>
                        <td className="truncate px-5 py-4 text-muted">{negotiation.vehicleDescription}</td>
                        <td className="px-5 py-4">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${stageStyles[negotiation.stage]}`}>
                            {getStageLabel(negotiation.stage)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-muted">{negotiation.circulationState}</td>
                        <td className="px-5 py-4 text-muted">{formatCommercialDate(negotiation.createdAt)}</td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            aria-label={`Cotar negociação de ${negotiation.clientName}`}
                            className="inline-flex size-9 items-center justify-center rounded-xl border border-border transition-colors hover:bg-background"
                            href={`/cotacoes/negociacao/${negotiation.id}`}
                          >
                            <Calculator aria-hidden="true" size={16} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>

    </div>
  );
}
