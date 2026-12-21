
//src/app/(dashboard)/cotacoes/negociacao/[negotiationId]/page.tsx

import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LoadingRows, Notice } from "@/components/shared/feedback";
import { PageHeading } from "@/components/shared/page-heading";
import { QuoteSimulationPanel } from "@/features/cotacoes/quote-simulation-panel";
import { QuotesSectionList } from "./QuotesSection";
import { formatMoneyFromCents } from "@/lib/money";
import {
  loadQuoteSimulation,
  saveQuoteAction,
  simulateQuoteAction,
} from "@/server/actions/quote-simulation";
import {
  formatCommercialDate,
  getQuotesOverview,
  getStageLabel,
} from "@/server/repositories/operations";

export const metadata: Metadata = {
  title: "Simular cotação",
};

interface NegotiationQuotePageProps {
  params: Promise<{ negotiationId: string }>;
}

function detail(label: string, value: string | null) {
  return (
    <div className="rounded-xl bg-background p-3">
      <dt className="text-xs font-medium uppercase tracking-wide text-muted">
        {label}
      </dt>
      <dd className="mt-1 wrap-break-word text-sm font-semibold">
        {value ?? "Não informado"}
      </dd>
    </div>
  );
}

export default function NegotiationQuotePage(props: NegotiationQuotePageProps) {
  return (
    <Suspense fallback={<LoadingRows />}>
      <NegotiationQuoteContent {...props} />
    </Suspense>
  );
}

async function NegotiationQuoteContent({ params }: NegotiationQuotePageProps) {
  await io();
  const { negotiationId } = await params;

  if (!negotiationId) notFound();

  const [initialState, quotes] = await Promise.all([
    loadQuoteSimulation(negotiationId),
    getQuotesOverview(negotiationId),
  ]);

  return (
    <div className="mx-auto w-full max-w-7xl">
      <PageHeading
        breadcrumbs={[
          { label: "Início", href: "/inicio" },
          { label: "Cotações", href: "/cotacoes" },
          { label: "Simular" },
        ]}
        description="Compare os planos comerciais usando os dados FIPE já registrados na negociação."
        title="Simular cotação"
      />

      {initialState.status === "error" ? (
        <Notice tone="error">{initialState.message}</Notice>
      ) : (
        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <div className="flex flex-col gap-3 border-b border-border pb-4 md:flex-row md:items-start md:justify-between">
              <div>
                <h2 className="text-base font-semibold">
                  {initialState.context.client.name}
                </h2>

                <p className="mt-1 text-sm text-muted">
                  {initialState.context.vehicle.brand}{" "}
                  {initialState.context.vehicle.model}
                  {initialState.context.vehicle.modelYear
                    ? ` · ${initialState.context.vehicle.modelYear}`
                    : ""}
                  {initialState.context.vehicle.plate
                    ? ` · ${initialState.context.vehicle.plate}`
                    : ""}
                </p>
              </div>

              <span className="inline-flex w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800">
                {getStageLabel(initialState.context.stage)}
              </span>
            </div>

            <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {detail("Celular", initialState.context.client.phone)}
              {detail("E-mail", initialState.context.client.email)}
              {detail("Base", initialState.context.baseName)}
              {detail("UF", initialState.context.uf)}
              {detail(
                "FIPE",
                formatMoneyFromCents(
                  initialState.context.fipe.valueInCents,
                ),
              )}
              {detail("Código FIPE", initialState.context.fipe.code)}
              {detail(
                "Referência",
                initialState.context.fipe.referenceMonth,
              )}
              {detail(
                "Criada em",
                formatCommercialDate(initialState.context.createdAt),
              )}
            </dl>
          </section>

          <QuoteSimulationPanel
            action={simulateQuoteAction.bind(null, negotiationId)}
            saveAction={saveQuoteAction.bind(null, negotiationId)}
            initialState={initialState}
          />
        </div>
      )}

      <QuotesSectionList result={quotes} />
    </div>
  );
}
