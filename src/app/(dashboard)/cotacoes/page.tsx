import type { Metadata } from "next";
import { FileClock, History } from "lucide-react";
import { EmptyState, Notice } from "@/components/shared/feedback";
import { PageHeading } from "@/components/shared/page-heading";
import {
  formatCommercialDate,
  formatCurrencyFromCents,
  getQuotesOverview,
} from "@/server/repositories/operations";

export const metadata: Metadata = {
  title: "Cotações",
};

export default async function QuotesPage() {
  const result = await getQuotesOverview();

  return (
    <div className="mx-auto w-full max-w-7xl">
      <PageHeading
        breadcrumbs={[
          { label: "Início", href: "/inicio" },
          { label: "Cotações" },
        ]}
        description="Histórico de cotações efetivamente registradas, preservadas conforme o snapshot do banco."
        title="Cotações"
      />

      {result.status === "error" ? (
        <Notice tone="error">{result.message}</Notice>
      ) : result.data.length === 0 ? (
        <EmptyState
          description="As cotações registradas para o seu perfil aparecerão aqui. Esta tela não apresenta valores de exemplo nem recalcula registros históricos."
          icon={History}
          title="Nenhuma cotação encontrada"
        />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            Exibindo as {result.data.length} cotações mais recentes
          </p>
          <div className="space-y-3 md:hidden">
            {result.data.map((quote) => (
              <article className="rounded-2xl border border-border bg-surface p-4 shadow-sm" key={quote.id}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">Cotação #{quote.number}</p>
                    <p className="mt-1 truncate text-sm text-muted">{quote.clientName}</p>
                    <p className="truncate text-sm text-muted">{quote.vehicleDescription}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                    quote.result === "ok"
                      ? "bg-emerald-50 text-emerald-800"
                      : "bg-amber-50 text-amber-900"
                  }`}>
                    {quote.result === "ok" ? "Calculada" : "Fora da tabela"}
                  </span>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted">
                  <span>{formatCommercialDate(quote.date)}</span>
                  <span className="font-medium text-foreground">{formatCurrencyFromCents(quote.fipeValueInCents)}</span>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-surface shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] table-fixed text-left text-sm">
                <thead className="bg-background text-xs uppercase tracking-wide text-muted">
                  <tr>
                    <th className="w-[16%] px-5 py-4 font-medium">Número</th>
                    <th className="w-[20%] px-5 py-4 font-medium">Data</th>
                    <th className="w-[24%] px-5 py-4 font-medium">Cliente</th>
                    <th className="w-[25%] px-5 py-4 font-medium">Veículo</th>
                    <th className="w-[15%] px-5 py-4 font-medium">FIPE</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {result.data.map((quote) => (
                    <tr key={quote.id}>
                      <td className="px-5 py-4 font-semibold">#{quote.number}</td>
                      <td className="px-5 py-4 text-muted">{formatCommercialDate(quote.date)}</td>
                      <td className="truncate px-5 py-4">{quote.clientName}</td>
                      <td className="truncate px-5 py-4 text-muted">{quote.vehicleDescription}</td>
                      <td className="px-5 py-4 font-medium">{formatCurrencyFromCents(quote.fipeValueInCents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="mt-4 flex items-center gap-2 text-xs text-muted">
            <FileClock aria-hidden="true" size={15} />
            Os valores apresentados vêm dos registros persistidos, sem novo cálculo no carregamento.
          </p>
        </>
      )}
    </div>
  );
}
