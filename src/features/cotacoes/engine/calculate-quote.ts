// src/features/cotacoes/engine/calculate-quote.ts
import type {
  BusinessError,
  CommercialData,
  OutOfTableQuote,
  QuoteInput,
  QuoteResult,
  SuccessfulQuote,
} from "./types";

const ALLOWED_COUPONS = new Set([5, 10, 15]);

export function normalizeCommercialText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

/** Rounds a positive rational amount to the nearest cent, with half a cent upwards. */
export function roundHalfUp(numerator: number, divisor: number): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(divisor) || numerator < 0 || divisor <= 0) {
    throw new Error("roundHalfUp aceita somente inteiros positivos seguros.");
  }

  const n = BigInt(numerator);
  const d = BigInt(divisor);
  const rounded = (2n * n + d) / (2n * d);
  if (rounded > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("O resultado do arredondamento excede o inteiro seguro.");
  }
  return Number(rounded);
}

/** Multiplica inteiros seguros sem perder precisão antes do arredondamento. */
function multiplyAndRoundHalfUp(left: number, right: number, divisor: number): number {
  if (![left, right, divisor].every(Number.isSafeInteger) || left < 0 || right < 0 || divisor <= 0) {
    throw new Error("multiplyAndRoundHalfUp aceita inteiros seguros não negativos e divisor positivo.");
  }
  const n = BigInt(left) * BigInt(right);
  const d = BigInt(divisor);
  const rounded = (2n * n + d) / (2n * d);
  if (rounded > BigInt(Number.MAX_SAFE_INTEGER)) {
    throw new Error("O resultado monetário excede o inteiro seguro.");
  }
  return Number(rounded);
}

function addSafeIntegers(left: number, right: number): number {
  const result = BigInt(left) + BigInt(right);
  if (result > BigInt(Number.MAX_SAFE_INTEGER)) throw new Error("A soma monetária excede o inteiro seguro.");
  return Number(result);
}

function error(codigo: BusinessError["codigo"], mensagem: string): BusinessError {
  return { status: "erro", codigo, mensagem };
}

function isCommercialDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, day + days));
  return value.toISOString().slice(0, 10);
}

function isValidInput(input: QuoteInput): boolean {
  const monetaryValues = [input.valor_fipe_centavos, ...Object.values(input.adesoes ?? {})];
  return (
    isCommercialDate(input.data) &&
    input.base.trim().length > 0 &&
    input.marca.trim().length > 0 &&
    input.modelo.trim().length > 0 &&
    monetaryValues.every((value) => Number.isSafeInteger(value) && value >= 0) &&
    (
      input.ano_modelo === null ||
      (
        Number.isSafeInteger(input.ano_modelo) &&
        input.ano_modelo >= 0
      )
    ) &&
    (input.cupom_pct == null || ALLOWED_COUPONS.has(input.cupom_pct))
  );
}

export function calculateQuote(input: QuoteInput, data: CommercialData): QuoteResult {
  if (!isValidInput(input)) {
    return error("entrada_invalida", "Verifique os dados informados para a cotação.");
  }

  const base = data.bases.find((candidate) => candidate.id === input.base);
  if (!base) return error("base_inexistente", "A base informada não existe.");

  const normalizedUf = input.uf?.trim().toUpperCase();
  const regional = normalizedUf
    ? data.regionais.find((candidate) => candidate.ufs.includes(normalizedUf))
    : base.regionais.length === 1
      ? data.regionais.find((candidate) => candidate.id === base.regionais[0])
      : undefined;

  if (!regional) {
    return normalizedUf
      ? error("uf_sem_regional", "O estado de circulação não pertence a uma regional.")
      : error("uf_obrigatoria", "Escolha o estado de circulação.");
  }
  if (!base.regionais.includes(regional.id)) {
    return error("regional_fora_da_base", "A regional não é atendida pela base informada.");
  }

  const table = data.tabelas
    .filter(
      (candidate) =>
        candidate.regional === regional.id &&
        candidate.vigente_de <= input.data &&
        (candidate.vigente_ate === null || input.data <= candidate.vigente_ate),
    )
    .sort((left, right) => right.vigente_de.localeCompare(left.vigente_de))[0];
  if (!table) return error("sem_tabela_vigente", "Não há tabela vigente para esta regional e data.");

  const categoryResult = findCategory(input, data, table.lista_de_veiculos);
  if ("status" in categoryResult) {
    return { ...categoryResult, regional: regional.id, tabela: table.id };
  }
  const category = categoryResult.categoria;

  const categoryRanges = table.faixas.filter((range) => range.categoria === category);
  if (categoryRanges.length === 0) {
    return outsideTable(regional.id, table.id, category, "sem_faixa");
  }
  const ceiling = table.teto_centavos[category] ?? Math.max(...categoryRanges.map((range) => range.fipe_ate_centavos));
  if (input.valor_fipe_centavos > ceiling) {
    return outsideTable(regional.id, table.id, category, "acima_do_teto", ceiling);
  }
  const range = categoryRanges.find(
    (candidate) =>
      candidate.fipe_de_centavos <= input.valor_fipe_centavos &&
      input.valor_fipe_centavos <= candidate.fipe_ate_centavos,
  );
  if (!range) return outsideTable(regional.id, table.id, category, "sem_faixa");

  const availablePlans = data.planos
    .filter(
      (plan) =>
        range.mensalidades[plan.id] !== undefined &&
        plan.regionais.includes(regional.id) &&
        plan.composicao[regional.id] !== undefined,
    )
    .sort((left, right) => left.ordem - right.ordem);
  if (availablePlans.length === 0) {
    return error("sem_plano_na_faixa", "Não há plano disponível nesta faixa.");
  }
  if (input.plano && !availablePlans.some((plan) => plan.id === input.plano)) {
    return error("plano_indisponivel", "O plano escolhido não está disponível.");
  }

  const participation =
    range.participacao.tipo === "fixa"
      ? { tipo: "fixa" as const, bps: null, valor_centavos: range.participacao.centavos }
      : {
        tipo: "percentual" as const,
        bps: range.participacao.bps,
        valor_centavos: multiplyAndRoundHalfUp(input.valor_fipe_centavos, range.participacao.bps, 10_000),
      };
  const originalMembership = range.adesao_centavos ?? table.adesao_padrao_centavos;

  const plans: SuccessfulQuote["planos"] = [];
  for (const plan of availablePlans) {
    const composition = plan.composicao[regional.id];
    const selectedAdditionalIds = [...new Set(input.adicionais?.[plan.id] ?? [])].filter((id) =>
      composition.adicionais.some((additional) => additional.adicional === id),
    );
    if (hasAdditionalConflict(selectedAdditionalIds, data)) {
      return error("adicionais_conflitantes", "Há adicionais conflitantes no mesmo plano.");
    }
    const offeredAdditionalById = new Map(composition.adicionais.map((additional) => [additional.adicional, additional]));
    const additionalTotal = selectedAdditionalIds.reduce(
      (total, id) => addSafeIntegers(total, offeredAdditionalById.get(id)?.preco_centavos ?? 0),
      0,
    );
    const originalMonthly = range.mensalidades[plan.id];
    const monthlyWithAdditionals = addSafeIntegers(originalMonthly, additionalTotal);
    const finalMonthly = input.cupom_pct
      ? multiplyAndRoundHalfUp(monthlyWithAdditionals, 100 - input.cupom_pct, 100)
      : monthlyWithAdditionals;
    const finalMembership = input.adesoes?.[plan.id] ?? originalMembership;

    plans.push({
      plano: plan.id,
      nome: plan.nome,
      selecionado: input.plano === plan.id,
      servicos: composition.servicos.map((service) => ({
        id: service.servico,
        nome: data.servicos.find((candidate) => candidate.id === service.servico)?.nome ?? service.servico,
        ...(service.detalhe ? { detalhe: service.detalhe } : {}),
      })),
      adicionais: composition.adicionais.map((additional) => ({
        id: additional.adicional,
        nome: data.adicionais.find((candidate) => candidate.id === additional.adicional)?.nome ?? additional.adicional,
        preco_centavos: additional.preco_centavos,
        marcado: selectedAdditionalIds.includes(additional.adicional),
      })),
      mensalidade_original_centavos: originalMonthly,
      adicionais_centavos: additionalTotal,
      mensalidade_final_centavos: finalMonthly,
      adesao_original_centavos: originalMembership,
      adesao_final_centavos: finalMembership,
    });
  }

  return {
    status: "ok",
    regional: regional.id,
    tabela: table.id,
    categoria: category,
    faixa: [range.fipe_de_centavos, range.fipe_ate_centavos],
    participacao: participation,
    cobra_rastreador: range.cobra_rastreador,
    adesao_original_centavos: originalMembership,
    adesao_final_centavos: plans.find((plan) => plan.selecionado)?.adesao_final_centavos ?? originalMembership,
    planos: plans,
    valida_ate: addDays(input.data, 7),
  };
}

function findCategory(
  input: QuoteInput,
  data: CommercialData,
  listId: string,
): { categoria: string } | Pick<OutOfTableQuote, "status" | "categoria" | "motivo" | "teto_centavos" | "cobre_desde"> {
  const allowedCategories = data.categorias.filter((category) => category.tipo_veiculo === input.tipo);
  if (input.tipo === "caminhao") {
    const truck = allowedCategories[0];
    return truck ? { categoria: truck.id } : outsideTable("", "", null, "nao_coberto");
  }
  const list = data.listas_de_veiculos[listId] ?? {};
  const brand = normalizeCommercialText(input.marca);
  const model = normalizeCommercialText(input.modelo);
  const matches: Array<{ category: string; tiebreaker: number; priority: number; familyLength: number; minimumYear: number | null }> = [];

  for (const category of allowedCategories) {
    const brandEntry = (list[category.id] ?? []).find((entry) => normalizeCommercialText(entry.marca) === brand);
    if (!brandEntry) continue;
    if (brandEntry.versoes.some((version) => normalizeCommercialText(version) === model)) {
      matches.push({ category: category.id, tiebreaker: category.desempate, priority: 2, familyLength: 0, minimumYear: brandEntry.ano_minimo });
      continue;
    }
    const familyLength = Math.max(
      0,
      ...brandEntry.familias.filter((family) => model.startsWith(normalizeCommercialText(family))).map((family) => normalizeCommercialText(family).length),
    );
    if (familyLength > 0) {
      matches.push({ category: category.id, tiebreaker: category.desempate, priority: 1, familyLength, minimumYear: brandEntry.ano_minimo });
    }
  }
  if (matches.length === 0) return outsideTable("", "", null, "nao_coberto");
  matches.sort(
    (left, right) =>
      right.priority - left.priority || right.familyLength - left.familyLength || left.tiebreaker - right.tiebreaker,
  );
  const match = matches[0];
  if (
    match.minimumYear !== null &&
    input.ano_modelo !== null &&
    input.ano_modelo < match.minimumYear
  ) {
    return outsideTable(
      "",
      "",
      match.category,
      "ano_nao_coberto",
      null,
      match.minimumYear,
    );
  }

  return { categoria: match.category };
}

function outsideTable(
  regional: string,
  table: string,
  category: string | null,
  reason: OutOfTableQuote["motivo"],
  ceiling: number | null = null,
  minimumYear: number | null = null,
): OutOfTableQuote {
  return { status: "fora_da_tabela", regional, tabela: table, categoria: category, motivo: reason, teto_centavos: ceiling, cobre_desde: minimumYear };
}

function hasAdditionalConflict(ids: string[], data: CommercialData): boolean {
  return ids.some((id, index) => {
    const conflicts = data.adicionais.find((additional) => additional.id === id)?.conflita_com ?? [];
    return ids.slice(index + 1).some((otherId) =>
      conflicts.includes(otherId) || (data.adicionais.find((additional) => additional.id === otherId)?.conflita_com ?? []).includes(id),
    );
  });
}
