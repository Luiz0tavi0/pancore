//src/app/(dashboard)/negociacoes/page.tsx
import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import Link from "next/link";
import { Calculator, Plus, Search } from "lucide-react";
import { EmptyState, LoadingRows, Notice } from "@/components/shared/feedback";
import { changeNegotiationStage } from "@/features/negociacoes/actions";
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
  searchParams: Promise<{ criada?: string; etapa?: string }>;
}

export default function NegotiationsPage(props: NegotiationsPageProps) {
  return (
    <Suspense fallback={<LoadingRows />}>
      <NegotiationsContent {...props} />
    </Suspense>
  );
}

async function NegotiationsContent({ searchParams }: NegotiationsPageProps) {
  await io();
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

      {query.etapa && (
        <div className="mb-5">
          {query.etapa === "atualizada" ? (
            <Notice tone="success">Etapa atualizada.</Notice>
          ) : (
            <Notice tone="error">Não foi possível atualizar a etapa. Confira a etapa atual e informe o motivo ao encerrar como perdida.</Notice>
          )}
        </div>
      )}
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
            <p className="mb-4 text-sm text-muted">
              Exibindo as {result.data.length} negociações mais recentes
            </p>

            <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-background text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th className="px-4 py-3 font-medium">Cliente</th>
                      <th className="px-4 py-3 font-medium">Veículo</th>
                      <th className="px-4 py-3 font-medium">Etapa</th>
                      <th className="px-4 py-3 font-medium">UF</th>
                      <th className="px-4 py-3 font-medium">Data</th>
                      <th className="px-4 py-3 text-right font-medium">
                        <span className="sr-only">Ações</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {result.data.map((negotiation) => (
                      <tr className="align-middle" key={negotiation.id}>
                        <td className="max-w-[12rem] truncate px-4 py-3 font-medium">
                          {negotiation.clientName}
                        </td>
                        <td className="max-w-[14rem] truncate px-4 py-3 text-muted">
                          {negotiation.vehicleDescription}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${stageStyles[negotiation.stage]}`}
                          >
                            {getStageLabel(negotiation.stage)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted">
                          {negotiation.circulationState}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted">
                          {formatCommercialDate(negotiation.createdAt)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {negotiation.stage !== "venda" && negotiation.stage !== "perdida" && (
                            <div className="space-y-2">
                              <Link
                                className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-border px-3 transition-colors hover:bg-background"
                                href={`/cotacoes/negociacao/${negotiation.id}`}
                              >
                                <Calculator aria-hidden="true" size={16} />
                                {negotiation.stage === "novo_lead" ? "Iniciar cotação" : "Nova cotação"}
                              </Link>
                              {negotiation.stage !== "novo_lead" && (
                                <form action={changeNegotiationStage.bind(null, negotiation.id)}>
                                  <button className="text-institutional underline" name="stage" type="submit" value={negotiation.stage === "cotacao" ? "em_negociacao" : "venda"}>
                                    {negotiation.stage === "cotacao" ? "Iniciar negociação" : "Marcar como venda"}
                                  </button>
                                </form>
                              )}
                              <details>
                                <summary className="cursor-pointer text-muted">Marcar como perdida</summary>
                                <form action={changeNegotiationStage.bind(null, negotiation.id)} className="mt-2 flex justify-end gap-2">
                                  <input aria-label="Motivo da perda" className="w-36 rounded-lg border border-border px-2" maxLength={500} name="reason" placeholder="Motivo da perda" required />
                                  <button className="rounded-lg border border-border px-2" name="stage" type="submit" value="perdida">Confirmar</button>
                                </form>
                              </details>
                            </div>
                          )}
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