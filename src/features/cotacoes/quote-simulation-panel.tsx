
"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  BadgePercent,
  Calculator,
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Save,
} from "lucide-react";
import { Notice } from "@/components/shared/feedback";
import { formatMoneyFromCents } from "@/lib/money";
import type { QuoteResult, SuccessfulQuote } from "./engine/types";
import type {
  QuoteSimulationState,
  SaveQuoteState,
} from "@/server/actions/quote-simulation";

type BoundQuoteAction = (
  previousState: QuoteSimulationState,
  formData: FormData,
) => Promise<QuoteSimulationState>;

type BoundSaveAction = (
  previousState: SaveQuoteState,
  formData: FormData,
) => Promise<SaveQuoteState>;

interface QuoteSimulationPanelProps {
  initialState: QuoteSimulationState;
  action: BoundQuoteAction;
  saveAction: BoundSaveAction;
}

const resultLabels = {
  nao_coberto: "Sem plano disponível para esse veículo.",
  ano_nao_coberto: "Ano/modelo fora da cobertura comercial.",
  sem_faixa: "Não existe faixa de preço para essa categoria.",
  acima_do_teto: "Valor FIPE acima do teto da categoria.",
};

function formatParticipation(result: SuccessfulQuote): string {
  const value = formatMoneyFromCents(result.participacao.valor_centavos);

  if (result.participacao.tipo === "fixa") return value;

  return `${value} (${result.participacao.bps / 100}% da FIPE)`;
}

function selectedAdditionalIds(
  state: QuoteSimulationState,
  planId: string,
): Set<string> {
  if (state.status !== "ready") return new Set();

  return new Set(state.selection.additionalIdsByPlan[planId] ?? []);
}

function selectedAdhesionValue(
  state: QuoteSimulationState,
  planId: string,
  fallbackInCents: number,
): string {
  if (state.status !== "ready") {
    return formatMoneyFromCents(fallbackInCents);
  }

  return formatMoneyFromCents(
    state.selection.adhesionsInCentsByPlan[planId] ?? fallbackInCents,
  );
}

function getPlansSource(state: QuoteSimulationState): QuoteResult | null {
  if (state.status !== "ready") return null;

  if (state.result.status === "ok") return state.result;

  return state.baseResult;
}

function QuoteStatus({ state }: { state: QuoteSimulationState }) {
  if (state.status === "error") {
    return <Notice tone="error">{state.message}</Notice>;
  }

  if (state.formError) {
    return <Notice tone="error">{state.formError}</Notice>;
  }

  if (state.result.status === "erro") {
    return <Notice tone="error">{state.result.mensagem}</Notice>;
  }

  if (state.result.status === "fora_da_tabela") {
    return (
      <Notice tone="warning">
        {resultLabels[state.result.motivo]}
        {state.result.teto_centavos !== null
          ? ` Teto: ${formatMoneyFromCents(state.result.teto_centavos)}.`
          : ""}
        {state.result.cobre_desde !== null
          ? ` Cobertura a partir de ${state.result.cobre_desde}.`
          : ""}
      </Notice>
    );
  }

  return null;
}

export function QuoteSimulationPanel({
  initialState,
  action,
  saveAction,
}: QuoteSimulationPanelProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [idempotencyKey, setIdempotencyKey] = useState("");

  const [state, formAction, simulationPending] = useActionState(
    action,
    initialState,
  );

  const [saveState, saveFormAction, savePending] = useActionState(
    saveAction,
    { status: "idle" } as SaveQuoteState,
  );

  useEffect(() => {
    setIdempotencyKey(window.crypto.randomUUID());
  }, []);

  const pending = simulationPending || savePending;
  const source = getPlansSource(state);
  const selectedQuote = state.status === "ready" ? state.result : null;

  function submitForm() {
    if (formRef.current && !pending) {
      formRef.current.requestSubmit();
    }
  }

  async function copyProposalUrl() {
    if (saveState.status !== "success") return;

    try {
      await navigator.clipboard.writeText(saveState.proposalUrl);
    } catch {
      // O usuário ainda pode selecionar e copiar o endereço manualmente.
    }
  }

  if (state.status === "error") {
    return <QuoteStatus state={state} />;
  }

  if (!source || source.status !== "ok") {
    return (
      <div className="space-y-5">
        <QuoteStatus state={state} />
        {state.status === "ready" && (
          <form action={saveFormAction}>
            <input
              name="idempotencyKey"
              type="hidden"
              value={idempotencyKey}
            />
            <button
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-institutional px-5 text-sm font-semibold text-white disabled:opacity-50"
              disabled={pending || !idempotencyKey || saveState.status === "success"}
              type="submit"
            >
              <Save size={18} />
              {savePending ? "Salvando..." : "Salvar cotação e gerar proposta"}
            </button>
          </form>
        )}
      </div>
    );
  }

  const selectedPlanId =
    state.status === "ready"
      ? state.selection.planId ??
      (source.planos.length === 1 ? source.planos[0].plano : "")
      : "";

  return (
    <div className="space-y-6">
      {/* <form
        ref={formRef}
        action={formAction}
        className="space-y-6"
      >
        <QuoteStatus state={state} />

        <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h2 className="text-base font-semibold">Ajustes da cotação</h2>
              <p className="mt-1 text-sm text-muted">
                Os valores são recalculados pelo motor comercial no servidor.
              </p>
            </div>

            <label className="w-full text-sm font-medium md:w-52">
              Cupom
              <select
                className="mt-2 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none transition focus:border-institutional focus:ring-4 focus:ring-blue-100"
                defaultValue={
                  state.status === "ready"
                    ? state.selection.couponPct?.toString() ?? ""
                    : ""
                }
                name="couponPct"
                disabled={pending}
                onChange={submitForm}
              >
                <option value="">Sem cupom</option>
                <option value="5">5%</option>
                <option value="10">10%</option>
                <option value="15">15%</option>
              </select>
            </label>
          </div>
        </section>

        <section
          aria-label="Comparação de planos"
          className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3"
        >
          {source.planos.map((plan) => {
            const selectedAdditionals = selectedAdditionalIds(
              state,
              plan.plano,
            );

            const isSelected =
              (selectedQuote?.status === "ok" &&
                selectedQuote.plano_escolhido === plan.plano) ||
              selectedPlanId === plan.plano;

            const discountApplied =
              selectedQuote?.status === "ok" &&
              selectedQuote.cupom_pct !== null;

            return (
              <article
                className={`flex min-h-full flex-col rounded-2xl border bg-surface p-4 shadow-sm transition sm:p-5 ${isSelected
                    ? "border-green ring-2 ring-green/20"
                    : "border-border"
                  }`}
                key={plan.plano}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold">{plan.nome}</h3>
                    <p className="mt-1 text-sm text-muted">
                      Validade: {source.valida_ate}
                    </p>
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-3 py-1.5 text-sm font-medium">
                    <input
                      className="sr-only"
                      defaultChecked={isSelected}
                      name="planId"
                      type="radio"
                      value={plan.plano}
                      disabled={pending}
                      onChange={submitForm}
                    />
                    {isSelected ? (
                      <CheckCircle2
                        aria-hidden="true"
                        className="text-green"
                        size={18}
                      />
                    ) : (
                      <Circle
                        aria-hidden="true"
                        className="text-muted"
                        size={18}
                      />
                    )}
                    {isSelected ? "Selecionado" : "Selecionar"}
                  </label>
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-background p-3">
                    <dt className="text-muted">Mensalidade</dt>
                    <dd className="mt-1 font-semibold">
                      {formatMoneyFromCents(plan.mensalidade_final_centavos)}
                    </dd>
                  </div>

                  <div className="rounded-xl bg-background p-3">
                    <dt className="text-muted">Adesão</dt>
                    <dd className="mt-1 font-semibold">
                      {formatMoneyFromCents(plan.adesao_final_centavos)}
                    </dd>
                  </div>

                  <div className="rounded-xl bg-background p-3">
                    <dt className="text-muted">Original</dt>
                    <dd className="mt-1 font-semibold">
                      {formatMoneyFromCents(plan.mensalidade_original_centavos)}
                    </dd>
                  </div>

                  <div className="rounded-xl bg-background p-3">
                    <dt className="text-muted">Participação</dt>
                    <dd className="mt-1 font-semibold">
                      {formatParticipation(source)}
                    </dd>
                  </div>
                </dl>

                {discountApplied && selectedQuote?.status === "ok" && (
                  <p className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-green">
                    <BadgePercent aria-hidden="true" size={17} />
                    Desconto de {selectedQuote.cupom_pct}% aplicado
                  </p>
                )}

                <label className="mt-5 block text-sm font-medium">
                  Adesão combinada
                  <input
                    className="mt-2 h-11 w-full rounded-xl border border-border bg-white px-3 text-sm outline-none transition focus:border-institutional focus:ring-4 focus:ring-blue-100"
                    defaultValue={selectedAdhesionValue(
                      state,
                      plan.plano,
                      plan.adesao_final_centavos,
                    )}
                    name={`adhesion:${plan.plano}`}
                    inputMode="decimal"
                    placeholder="R$ 0,00"
                    disabled={pending}
                    onBlur={submitForm}
                  />
                </label>

                {plan.adicionais.length > 0 && (
                  <div className="mt-5">
                    <p className="text-sm font-medium">
                      Adicionais disponíveis
                    </p>
                    <div className="mt-3 space-y-2">
                      {plan.adicionais.map((additional) => (
                        <label
                          className="flex cursor-pointer items-start gap-3 rounded-xl border border-border px-3 py-2 text-sm"
                          key={additional.id}
                        >
                          <input
                            className="mt-1 accent-green"
                            defaultChecked={
                              selectedAdditionals.has(additional.id) ||
                              additional.marcado
                            }
                            name={`additional:${plan.plano}`}
                            type="checkbox"
                            value={additional.id}
                            disabled={pending}
                            onChange={submitForm}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block font-medium">
                              {additional.nome}
                            </span>
                            <span className="block text-muted">
                              {formatMoneyFromCents(additional.preco_centavos)}
                            </span>
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                <details className="mt-5">
                  <summary className="cursor-pointer text-sm font-medium text-institutional">
                    Serviços incluídos
                  </summary>
                  <ul className="mt-3 space-y-2 text-sm text-muted">
                    {plan.servicos.map((service) => (
                      <li
                        key={`${plan.plano}-${service.id}-${service.detalhe ?? ""}`}
                      >
                        <span className="text-foreground">{service.nome}</span>
                        {service.detalhe ? ` - ${service.detalhe}` : ""}
                      </li>
                    ))}
                  </ul>
                </details>
              </article>
            );
          })}
        </section>

        <div className="sticky bottom-3 flex justify-end">
          <button
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-institutional px-5 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-[#1d4a6b] disabled:cursor-not-allowed disabled:opacity-70"
            disabled={pending}
            type="submit"
          >
            <Calculator aria-hidden="true" size={18} />
            {simulationPending ? "Calculando..." : "Atualizar simulação"}
          </button>
        </div>
      </form> */}
      <input
        name="idempotencyKey"
        type="hidden"
        value={idempotencyKey}
      />
      {/* <button
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-green px-5 text-sm font-semibold text-white shadow-lg transition-colors hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={pending || !idempotencyKey}
        formAction={saveFormAction}
        type="submit"
      >
      </button> */}
      <form action={saveFormAction} className="space-y-4">
        <input
          name="idempotencyKey"
          type="hidden"
          value={idempotencyKey}
        />

        {saveState.status === "error" && (
          <Notice tone="error">{saveState.message}</Notice>
        )}

        {saveState.status === "success" && (
          <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <Notice tone="success">
              Cotação nº {saveState.quoteNumber} salva. Proposta disponível até{" "}
              {saveState.validUntil}.
            </Notice>

            <label className="block text-sm font-medium">
              Link da proposta pública
              <input
                className="mt-2 h-11 w-full rounded-xl border border-border bg-background px-3 text-sm"
                readOnly
                value={saveState.proposalUrl}
                onFocus={(event) => event.currentTarget.select()}
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-border px-4 text-sm font-semibold hover:bg-background"
                onClick={copyProposalUrl}
                type="button"
              >
                <Copy size={16} />
                Copiar link
              </button>

              <a
                className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-institutional px-4 text-sm font-semibold text-white hover:bg-[#1d4a6b]"
                href={saveState.proposalUrl}
                rel="noreferrer"
                target="_blank"
              >
                <ExternalLink size={16} />
                Abrir proposta
              </a>
            </div>
          </section>
        )}

        <div className="flex justify-end">
          <button
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-green px-5 text-sm font-semibold text-white shadow-lg transition-colors hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={
              pending ||
              !idempotencyKey ||
              saveState.status === "success"
            }
            type="submit"
          >
            <Save size={18} />
            {savePending
              ? "Salvando cotação..."
              : "Salvar cotação e gerar proposta"}
          </button>
        </div>
      </form>
    </div>
  );
}
