import { Notice } from "@/components/shared/feedback";
import {
  formatCommercialDate,
  formatCurrencyFromCents,
  type QueryResult,
  type QuoteOverviewRow,
} from "@/server/repositories/operations";
import { CopyProposalLink } from "../../copy-proposal-link";

export function QuotesSectionList({ result }: { result: QueryResult<QuoteOverviewRow[]> }) {
  return (
    <section className="mt-4 space-y-3">
      <h2 className="text-lg font-semibold mb-2">Cotações vinculadas a esta negociação</h2>
      {result.status === "error" ? (
        <Notice tone="error">{result.message}</Notice>
      ) : result.data.length === 0 ? (
        <p className="text-sm text-muted">Nenhuma cotação registrada para esta negociação.</p>
      ) : result.data.map((quote) => {
        const proposalPath = quote.idempotencyKey ? `/proposta/${quote.idempotencyKey}` : null;
        return (
          <div key={quote.id} className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">Cotação #{quote.number}</p>
                <p className="mt-1 truncate text-sm text-muted">{quote.clientName}</p>
                <p className="truncate text-sm text-muted">{quote.vehicleDescription}</p>
              </div>
              <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${quote.result === "ok"
                ? "bg-emerald-50 text-emerald-800"
                : "bg-amber-50 text-amber-900"}`}>
                {quote.result === "ok" ? "Calculada" : "Fora da tabela"}
              </span>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted">
              <span>{formatCommercialDate(quote.date)}</span>
              <span className="font-medium text-foreground">{formatCurrencyFromCents(quote.fipeValueInCents)}</span>
            </div>
            {proposalPath && (
              <div className="mt-2 flex flex-wrap gap-2">
                <a
                  className="inline-flex min-h-9 items-center justify-center rounded-xl border border-border px-3 text-sm font-medium transition hover:bg-background"
                  href={proposalPath}
                >
                  Visualizar proposta
                </a>
                <CopyProposalLink path={proposalPath} />
              </div>
            )}
            {quote.validaAte && quote.revokedAt ? (
              <p className="mt-2 text-xs text-red-600">Revogada em {formatCommercialDate(quote.revokedAt)}</p>
            ) : quote.validaAte ? (
              <p className="mt-2 text-xs text-green-600">Válida até {formatCommercialDate(quote.validaAte)}</p>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}
