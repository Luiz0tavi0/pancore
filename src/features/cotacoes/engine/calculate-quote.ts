// src/features/cotacoes/engine/calculate-quote.ts
import type {
  BusinessError,
  CommercialData,
  OutOfTableQuote,
  QuoteInput,
  QuoteResult,
  SuccessfulQuote,
} from "./types";
import { validateCommercialData } from "./validate-commercial-data";

const ALLOWED_COUPONS = new Set([5, 10, 15]);
const ALLOWED_VEHICLE_TYPES = new Set(["carro", "moto", "caminhao"]);

export function normalizeCommercialText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

/** Rounds a positive rational amount to the nearest cent, with half a cent upwards. */
export function roundHalfUp(numerator: number, divisor: number): number {
  if (!Number.isSafeInteger(numerator) || !Number.isSafeInteger(divisor) || numerator < 0 || divisor <= 0) {
    throw new Error("roundHalfUp aceita somente inteiros positivos seguros.");
  }

  const n = BigInt(numerator);
  const d = BigInt(divisor);
  const rounded = (2n * n + d) / (2n * d);
  return Number(rounded);
}

/** Multiplica inteiros seguros sem perder precisão antes do arredondamento. */
function multiplyAndRoundHalfUp(left: number, right: number, divisor: number): number | null {
  const n = BigInt(left) * BigInt(right);
  const d = BigInt(divisor);
  const rounded = (2n * n + d) / (2n * d);
  if (rounded > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(rounded);
}

function addSafeIntegers(left: number, right: number): number | null {
  const result = BigInt(left) + BigInt(right);
  if (result > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(result);
}

function error(codigo: BusinessError["codigo"], mensagem: string): BusinessError {
  return { status: "erro", codigo, mensagem };
}

function isCommercialDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function addDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  const value = new Date(Date.UTC(year, month - 1, day + days));
  return value.toISOString().slice(0, 10);
}

function isStringArrayRecord(value: unknown): value is Record<string, string[]> | undefined {
  if (value === undefined) return true;
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.entries(value).every(
    ([key, values]) => key.trim().length > 0 && Array.isArray(values) && values.every((item) => typeof item === "string"),
  );
}

function isAdhesionRecord(value: unknown): value is Record<string, number> | undefined {
  if (value === undefined) return true;
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  return Object.entries(value).every(
    ([key, amount]) => key.trim().length > 0 && Number.isSafeInteger(amount) && Number(amount) >= 0,
  );
}

function isValidInput(input: unknown): input is QuoteInput {
  if (typeof input !== "object" || input === null || Array.isArray(input)) return false;
  const candidate = input as Record<string, unknown>;
  return (
    isCommercialDate(candidate.data) &&
    typeof candidate.base === "string" &&
    candidate.base.trim().length > 0 &&
    typeof candidate.tipo === "string" &&
    ALLOWED_VEHICLE_TYPES.has(candidate.tipo) &&
    typeof candidate.marca === "string" &&
    candidate.marca.trim().length > 0 &&
    typeof candidate.modelo === "string" &&
    candidate.modelo.trim().length > 0 &&
    (candidate.uf === undefined || candidate.uf === null || typeof candidate.uf === "string") &&
    Number.isSafeInteger(candidate.valor_fipe_centavos) &&
    Number(candidate.valor_fipe_centavos) >= 0 &&
    (
      candidate.ano_modelo === null ||
      (
        Number.isSafeInteger(candidate.ano_modelo) &&
        Number(candidate.ano_modelo) >= 0
      )
    ) &&
    (candidate.plano === undefined || candidate.plano === null ||
      (typeof candidate.plano === "string" && candidate.plano.trim().length > 0)) &&
    isStringArrayRecord(candidate.adicionais) &&
    isAdhesionRecord(candidate.adesoes) &&
    (candidate.cupom_pct === undefined || candidate.cupom_pct === null ||
      (typeof candidate.cupom_pct === "number" && ALLOWED_COUPONS.has(candidate.cupom_pct)))
  );
}

export function calculateQuote(input: unknown, data: CommercialData): QuoteResult {
  if (!isValidInput(input)) {
    return error("entrada_invalida", "Verifique os dados informados para a cotação.");
  }
  const dataIssues = validateCommercialData(data);
  if (dataIssues.length > 0) {
    const [issue] = dataIssues;
    return error("dados_comerciais_invalidos", `Configuração inválida em ${issue.path}: ${issue.message}`);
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
  const ceiling = table.teto_centavos[category];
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

  let participation: SuccessfulQuote["participacao"];
  if (range.participacao.tipo === "fixa") {
    participation = { tipo: "fixa", bps: null, valor_centavos: range.participacao.centavos };
  } else {
    const participationAmount = multiplyAndRoundHalfUp(
      input.valor_fipe_centavos,
      range.participacao.bps,
      10_000,
    );
    if (participationAmount === null) {
      return error("limite_financeiro_excedido", "O resultado monetário excede o inteiro seguro.");
    }
    participation = {
      tipo: "percentual",
      bps: range.participacao.bps,
      valor_centavos: participationAmount,
    };
  }
  const originalMembership = range.adesao_centavos ?? table.adesao_padrao_centavos;
  const serviceById = new Map(data.servicos.map((service) => [service.id, service]));
  const additionalById = new Map(data.adicionais.map((additional) => [additional.id, additional]));

  const plans: SuccessfulQuote["planos"] = [];
  for (const plan of availablePlans) {
    const composition = plan.composicao[regional.id];
    const requestedAdditionalIds = new Set(input.adicionais?.[plan.id] ?? []);
    const selectedAdditionals = composition.adicionais.filter((additional) =>
      requestedAdditionalIds.has(additional.adicional),
    );
    const selectedAdditionalIds = selectedAdditionals.map((additional) => additional.adicional);
    if (hasAdditionalConflict(selectedAdditionalIds, data)) {
      return error("adicionais_conflitantes", "Há adicionais conflitantes no mesmo plano.");
    }
    let additionalTotal = 0;
    for (const additional of selectedAdditionals) {
      const total = addSafeIntegers(additionalTotal, additional.preco_centavos);
      if (total === null) {
        return error("limite_financeiro_excedido", "A soma monetária excede o inteiro seguro.");
      }
      additionalTotal = total;
    }
    const originalMonthly = range.mensalidades[plan.id];
    const monthlyWithAdditionals = addSafeIntegers(originalMonthly, additionalTotal);
    if (monthlyWithAdditionals === null) {
      return error("limite_financeiro_excedido", "A soma monetária excede o inteiro seguro.");
    }
    const finalMonthly = input.cupom_pct
      ? Number(
        (2n * BigInt(monthlyWithAdditionals) * BigInt(100 - input.cupom_pct) + 100n) / 200n,
      )
      : monthlyWithAdditionals;
    const finalMembership = input.adesoes?.[plan.id] ?? originalMembership;

    plans.push({
      plano: plan.id,
      nome: plan.nome,
      selecionado: input.plano === plan.id,
      servicos: composition.servicos.map((service) => ({
        id: service.servico,
        nome: serviceById.get(service.servico)!.nome,
        ...(service.detalhe ? { detalhe: service.detalhe } : {}),
      })),
      adicionais: composition.adicionais.map((additional) => ({
        id: additional.adicional,
        nome: additionalById.get(additional.adicional)!.nome,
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
    contexto: {
      data: input.data,
      base: input.base,
      uf: input.uf ?? null,
      tipo: input.tipo,
      marca: input.marca,
      modelo: input.modelo,
      ano_modelo: input.ano_modelo,
      valor_fipe_centavos: input.valor_fipe_centavos,
    },
    cupom_pct: input.cupom_pct ?? null,
    plano_escolhido: input.plano ?? null,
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
    const truck = allowedCategories.find((category) => category.id === "caminhao");
    return truck ? { categoria: truck.id } : outsideTable("", "", null, "nao_coberto");
  }
  const list = data.listas_de_veiculos[listId];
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
  const selectedIds = new Set(ids);
  return data.adicionais.some(
    (additional) =>
      selectedIds.has(additional.id) &&
      additional.conflita_com.some((conflictingId) => selectedIds.has(conflictingId)),
  );
}
