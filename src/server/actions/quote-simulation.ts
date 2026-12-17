import commercialData from "../../../docs/requisitos/dados.json";
import { calculateQuote } from "@/features/cotacoes/engine";
import type {
  CommercialData,
  QuoteInput,
  QuoteResult,
  VehicleType,
} from "@/features/cotacoes/engine/types";
import { parseBrazilianMoneyToCents } from "@/lib/money";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadCurrentProfile } from "@/server/services/current-user";
import type { FipeOrigin, FipeProvider, NegotiationStage } from "@/types/database.types";

const commercialDataset = commercialData as unknown as CommercialData;
const allowedCouponValues = new Set(["", "5", "10", "15"]);
const commercialIdPattern = /^[a-z0-9_-]+$/;

export interface QuoteNegotiationContext {
  negotiationId: string;
  createdAt: string;
  stage: NegotiationStage;
  baseId: string;
  baseName: string;
  uf: string;
  client: {
    name: string;
    phone: string;
    email: string | null;
  };
  vehicle: {
    type: VehicleType;
    brand: string;
    model: string;
    modelYear: number | null;
    plate: string | null;
  };
  fipe: {
    valueInCents: number;
    code: string | null;
    referenceCode: string | null;
    referenceMonth: string | null;
    provider: FipeProvider | null;
    origin: FipeOrigin | null;
  };
}

export interface QuoteSimulationSelection {
  planId: string | null;
  couponPct: number | null;
  additionalIdsByPlan: Record<string, string[]>;
  adhesionsInCentsByPlan: Record<string, number>;
}

export type QuoteSimulationState =
  | {
      status: "ready";
      context: QuoteNegotiationContext;
      baseResult: QuoteResult;
      result: QuoteResult;
      selection: QuoteSimulationSelection;
      formError: string | null;
    }
  | { status: "error"; message: string };

interface ParsedSelectionResult {
  selection: QuoteSimulationSelection;
  error: string | null;
}

interface NegotiationRow {
  id: string;
  owner_id: string;
  cliente_id: string;
  veiculo_id: string;
  base_id: string;
  uf_circulacao: string;
  etapa: NegotiationStage;
  valor_fipe_centavos: number | null;
  fipe_codigo: string | null;
  fipe_referencia_codigo: string | null;
  fipe_referencia_mes: string | null;
  fipe_provedor: FipeProvider | null;
  fipe_origem: FipeOrigin | null;
  created_at: string;
}

interface ClientRow {
  nome: string;
  celular: string;
  email: string | null;
}

interface VehicleRow {
  placa: string | null;
  tipo: VehicleType;
  marca: string;
  modelo: string;
  ano_modelo: number | null;
}

interface BaseRow {
  nome: string;
}

function emptySelection(): QuoteSimulationSelection {
  return {
    planId: null,
    couponPct: null,
    additionalIdsByPlan: {},
    adhesionsInCentsByPlan: {},
  };
}

function isCommercialId(value: string): boolean {
  return commercialIdPattern.test(value);
}

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function getCommercialDateInSaoPaulo(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    day: "2-digit",
    month: "2-digit",
    timeZone: "America/Sao_Paulo",
    year: "numeric",
  }).formatToParts(new Date());
  const byType = new Map(parts.map((part) => [part.type, part.value]));
  return `${byType.get("year")}-${byType.get("month")}-${byType.get("day")}`;
}

export function parseQuoteSimulationFormData(
  formData: FormData | null,
): ParsedSelectionResult {
  if (!formData) return { selection: emptySelection(), error: null };

  const planId = getString(formData, "planId");
  const couponValue = getString(formData, "couponPct");
  if (planId && !isCommercialId(planId)) {
    return {
      selection: emptySelection(),
      error: "O plano selecionado é inválido.",
    };
  }
  if (!allowedCouponValues.has(couponValue)) {
    return {
      selection: emptySelection(),
      error: "O cupom informado é inválido.",
    };
  }

  const additionalIdsByPlan: Record<string, string[]> = {};
  const adhesionsInCentsByPlan: Record<string, number> = {};

  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string") continue;
    if (key.startsWith("additional:")) {
      const plan = key.slice("additional:".length);
      const additionalId = value.trim();
      if (!isCommercialId(plan) || !isCommercialId(additionalId)) {
        return {
          selection: emptySelection(),
          error: "Há um adicional inválido na simulação.",
        };
      }
      additionalIdsByPlan[plan] = [
        ...(additionalIdsByPlan[plan] ?? []),
        additionalId,
      ];
    }
    if (key.startsWith("adhesion:")) {
      const plan = key.slice("adhesion:".length);
      const rawAmount = value.trim();
      if (!rawAmount) continue;
      if (!isCommercialId(plan)) {
        return {
          selection: emptySelection(),
          error: "Há uma adesão vinculada a um plano inválido.",
        };
      }
      const amountInCents = parseBrazilianMoneyToCents(rawAmount);
      if (amountInCents === null) {
        return {
          selection: emptySelection(),
          error: "Informe a adesão combinada em reais, sem valores negativos.",
        };
      }
      adhesionsInCentsByPlan[plan] = amountInCents;
    }
  }

  return {
    selection: {
      planId: planId || null,
      couponPct: couponValue ? Number(couponValue) : null,
      additionalIdsByPlan,
      adhesionsInCentsByPlan,
    },
    error: null,
  };
}

export function buildQuoteInput(
  context: QuoteNegotiationContext,
  selection: QuoteSimulationSelection,
  date: string = getCommercialDateInSaoPaulo(),
): QuoteInput {
  return {
    data: date,
    base: context.baseId,
    uf: context.uf,
    tipo: context.vehicle.type,
    marca: context.vehicle.brand,
    modelo: context.vehicle.model,
    ano_modelo: context.vehicle.modelYear,
    valor_fipe_centavos: context.fipe.valueInCents,
    plano: selection.planId,
    adicionais: selection.additionalIdsByPlan,
    adesoes: selection.adhesionsInCentsByPlan,
    cupom_pct: selection.couponPct,
  };
}

function errorResult(message: string): QuoteResult {
  return {
    status: "erro",
    codigo: "entrada_invalida",
    mensagem: message,
  };
}

function buildContext(
  negotiation: NegotiationRow,
  client: ClientRow,
  vehicle: VehicleRow,
  base: BaseRow,
): QuoteSimulationState {
  if (
    negotiation.valor_fipe_centavos === null ||
    negotiation.valor_fipe_centavos <= 0 ||
    negotiation.fipe_origem === null ||
    negotiation.fipe_provedor === null
  ) {
    return {
      status: "error",
      message:
        "Esta negociação não possui dados FIPE suficientes para cotar. Atualize a negociação antes de simular os planos.",
    };
  }

  const context: QuoteNegotiationContext = {
    negotiationId: negotiation.id,
    createdAt: negotiation.created_at,
    stage: negotiation.etapa,
    baseId: negotiation.base_id,
    baseName: base.nome,
    uf: negotiation.uf_circulacao,
    client: {
      name: client.nome,
      phone: client.celular,
      email: client.email,
    },
    vehicle: {
      type: vehicle.tipo,
      brand: vehicle.marca,
      model: vehicle.modelo,
      modelYear: vehicle.ano_modelo,
      plate: vehicle.placa,
    },
    fipe: {
      valueInCents: negotiation.valor_fipe_centavos,
      code: negotiation.fipe_codigo,
      referenceCode: negotiation.fipe_referencia_codigo,
      referenceMonth: negotiation.fipe_referencia_mes,
      provider: negotiation.fipe_provedor,
      origin: negotiation.fipe_origem,
    },
  };
  const selection = emptySelection();
  const baseResult = calculateQuote(
    buildQuoteInput(context, selection),
    commercialDataset,
  );

  return {
    status: "ready",
    context,
    baseResult,
    result: baseResult,
    selection,
    formError: null,
  };
}

export async function loadQuoteSimulation(
  negotiationId: string,
  formData: FormData | null = null,
): Promise<QuoteSimulationState> {
  const profile = await loadCurrentProfile();
  if (profile.status === "not_configured") {
    return {
      status: "error",
      message: "A conexão com o Supabase não está configurada.",
    };
  }
  if (profile.status !== "ready") {
    return {
      status: "error",
      message: "Entre novamente para acessar esta cotação.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data: negotiation, error: negotiationError } = await supabase
    .from("negociacoes")
    .select(
      "id, owner_id, cliente_id, veiculo_id, base_id, uf_circulacao, etapa, valor_fipe_centavos, fipe_codigo, fipe_referencia_codigo, fipe_referencia_mes, fipe_provedor, fipe_origem, created_at",
    )
    .eq("id", negotiationId)
    .maybeSingle<NegotiationRow>();

  if (negotiationError || !negotiation) {
    return {
      status: "error",
      message:
        "Negociação não encontrada ou indisponível para o seu usuário.",
    };
  }

  const [clientResult, vehicleResult, baseResult] = await Promise.all([
    supabase
      .from("clientes")
      .select("nome, celular, email")
      .eq("id", negotiation.cliente_id)
      .maybeSingle<ClientRow>(),
    supabase
      .from("veiculos")
      .select("placa, tipo, marca, modelo, ano_modelo")
      .eq("id", negotiation.veiculo_id)
      .maybeSingle<VehicleRow>(),
    supabase
      .from("bases")
      .select("nome")
      .eq("id", negotiation.base_id)
      .maybeSingle<BaseRow>(),
  ]);

  if (
    clientResult.error ||
    vehicleResult.error ||
    baseResult.error ||
    !clientResult.data ||
    !vehicleResult.data ||
    !baseResult.data
  ) {
    return {
      status: "error",
      message: "Não foi possível carregar cliente, veículo ou base da negociação.",
    };
  }

  const contextState = buildContext(
    negotiation,
    clientResult.data,
    vehicleResult.data,
    baseResult.data,
  );
  if (contextState.status === "error") return contextState;

  const parsed = parseQuoteSimulationFormData(formData);
  if (parsed.error) {
    return {
      ...contextState,
      result: errorResult(parsed.error),
      formError: parsed.error,
    };
  }

  const selectedResult = calculateQuote(
    buildQuoteInput(contextState.context, parsed.selection),
    commercialDataset,
  );
  return {
    ...contextState,
    result: selectedResult,
    selection: parsed.selection,
    formError: null,
  };
}

export async function simulateQuoteAction(
  negotiationId: string,
  _previousState: QuoteSimulationState,
  formData: FormData,
): Promise<QuoteSimulationState> {
  "use server";
  return loadQuoteSimulation(negotiationId, formData);
}
