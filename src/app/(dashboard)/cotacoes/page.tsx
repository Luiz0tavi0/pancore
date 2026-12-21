import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { ExternalLink, FileClock, History } from "lucide-react";
import { EmptyState, LoadingRows, Notice } from "@/components/shared/feedback";
import { PageHeading } from "@/components/shared/page-heading";
import {
  formatCommercialDate,
  formatCurrencyFromCents,
  getQuotesOverview,
} from "@/server/repositories/operations";
import { CopyProposalLink } from "./copy-proposal-link";

export const metadata: Metadata = {
  title: "Cotações",
};

export default function QuotesPage() {
  return (
    <div className="mx-auto w-full max-w-7xl">
      <PageHeading
        breadcrumbs={[
          { label: "Início", href: "/inicio" },
          { label: "Cotações" },
        ]}
        description="Consulte as cotações emitidas e os valores registrados em cada atendimento."
        title="Cotações"
      />

      <Suspense fallback={<LoadingRows />}>
        <QuotesHistory />
      </Suspense>
    </div>
  );
}

const STATUS_STYLE: Record<string, string> = {
  ativa: "text-green-600",
  vencida: "text-red-600",
};

async function QuotesHistory() {
  await io();
  const result = await getQuotesOverview();

  if (result.status === "error") {
    return <Notice tone="error">{result.message}</Notice>;
  }

  if (result.data.length === 0) {
    return (
      <EmptyState
        description="As cotações realizadas para o seu perfil aparecerão aqui."
        icon={History}
        title="Nenhuma cotação encontrada"
      />
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-muted">
        Exibindo as {result.data.length} cotações mais recentes
      </p>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-background text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Número</th>
                <th className="px-4 py-3 font-medium">Data</th>
                <th className="px-4 py-3 font-medium">Cliente</th>
                <th className="px-4 py-3 font-medium">Veículo</th>
                <th className="px-4 py-3 text-right font-medium">FIPE</th>
                <th className="px-4 py-3 text-right font-medium">Proposta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {result.data.map((quote) => {
                const proposalPath = quote.idempotencyKey
                  ? `/proposta/${quote.idempotencyKey}`
                  : null;

                return (
                  <tr className="align-middle" key={quote.id}>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold">
                      #{quote.number}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">
                      {formatCommercialDate(quote.date)}
                    </td>
                    <td className="max-w-[12rem] truncate px-4 py-3">
                      {quote.clientName}
                    </td>
                    <td className="max-w-[14rem] truncate px-4 py-3 text-muted">
                      {quote.vehicleDescription}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right font-medium">
                      {formatCurrencyFromCents(quote.fipeValueInCents)}
                    </td>
                    <td className="px-4 py-3 text-right align-middle">
                      {proposalPath ? (
                        <div className="flex h-8 items-center justify-end gap-3 whitespace-nowrap">
                          <a
                            className="inline-flex items-center gap-1 font-medium text-institutional underline-offset-4 hover:underline"
                            href={proposalPath} target="_blank"
                          >
                            Visualizar
                            <ExternalLink aria-hidden="true" size={14} />
                          </a>
                          <CopyProposalLink path={proposalPath} />
                          <span className={`text-xs ${STATUS_STYLE[quote.status] ?? "text-gray-500"}`}>
                            ({quote.status})
                          </span>
                        </div>
                      ) : (
                        <span className="text-muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs text-muted">
        <FileClock aria-hidden="true" size={15} />
        Os valores refletem as condições registradas no momento da cotação.
      </p>
    </>
  );
}