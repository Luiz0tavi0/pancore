import type { Metadata } from "next";
import { CarFront, Search } from "lucide-react";
import { EmptyState, Notice } from "@/components/shared/feedback";
import { PageHeading } from "@/components/shared/page-heading";
import {
  formatCommercialDate,
  getNegotiationsOverview,
  getStageLabel,
} from "@/server/repositories/operations";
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

export default async function NegotiationsPage() {
  const result = await getNegotiationsOverview();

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

      <section aria-label="Lista de negociações">
        {result.status === "error" ? (
          <Notice tone="error">{result.message}</Notice>
        ) : result.data.length === 0 ? (
          <EmptyState
            description="Quando houver negociações registradas para o seu perfil, elas aparecerão nesta lista. O cadastro de novas negociações será disponibilizado em uma próxima etapa."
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
                </article>
              ))}
            </div>
            <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-sm md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[690px] table-fixed text-left text-sm">
                  <thead className="bg-background text-xs uppercase tracking-wide text-muted">
                    <tr>
                      <th className="w-[24%] px-5 py-4 font-medium">Cliente</th>
                      <th className="w-[29%] px-5 py-4 font-medium">Veículo</th>
                      <th className="w-[18%] px-5 py-4 font-medium">Etapa</th>
                      <th className="w-[13%] px-5 py-4 font-medium">UF</th>
                      <th className="w-[16%] px-5 py-4 font-medium">Data</th>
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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </section>

      {result.status === "ok" && result.data.length === 0 && (
        <div className="mt-5 flex items-center gap-2 text-xs text-muted">
          <CarFront aria-hidden="true" size={16} />
          Os registros serão exibidos conforme as permissões aplicadas pelo banco.
        </div>
      )}
    </div>
  );
}
