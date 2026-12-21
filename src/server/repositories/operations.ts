//src/server/repositories/operations.ts
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPublicSupabaseConfig } from "@/lib/supabase/env";
import type { NegotiationStage, VehicleType } from "@/types/database.types";

export interface DashboardSummary {
  negotiations: number;
  quotes: number;
}

export interface NegotiationOverviewRow {
  id: string;
  createdAt: string;
  stage: NegotiationStage;
  circulationState: string;
  clientName: string;
  vehicleDescription: string;
  ownerName: string;
}

export interface QuoteOverviewRow {
  id: string;
  number: number;
  date: string;
  result: "ok" | "fora_da_tabela";
  fipeValueInCents: number;
  clientName: string;
  vehicleDescription: string;
  idempotencyKey: string | null;
  validaAte: string | null;
  revokedAt: string | null;
  status: "ativa" | "vencida" | "revogada" | "sem_proposta";
}

export type AvailableStatesResult = QueryResult<string[]>;

export type QueryResult<T> =
  | { status: "ok"; data: T }
  | { status: "error"; message: string };

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function vehicleLabel(vehicle: {
  tipo: VehicleType;
  marca: string;
  modelo: string;
  ano_modelo: number | null;
  placa: string | null;
}): string {
  const year = vehicle.ano_modelo ? ` · ${vehicle.ano_modelo}` : "";
  const plate = vehicle.placa ? ` · ${vehicle.placa}` : "";
  return `${vehicle.marca} ${vehicle.modelo}${year}${plate}`;
}

async function loadRelatedNames(
  supabase: Awaited<ReturnType<typeof createSupabaseServerClient>>,
  clientIds: string[],
  vehicleIds: string[],
  ownerIds: string[],
) {
  const clientQuery = clientIds.length
    ? supabase.from("clientes").select("id, nome").in("id", clientIds)
    : Promise.resolve({ data: [], error: null });
  const vehicleQuery = vehicleIds.length
    ? supabase.from("veiculos").select("id, tipo, marca, modelo, ano_modelo, placa").in("id", vehicleIds)
    : Promise.resolve({ data: [], error: null });
  const ownerQuery = ownerIds.length
    ? supabase.from("profiles").select("id, nome").in("id", ownerIds)
    : Promise.resolve({ data: [], error: null });

  const [clients, vehicles, owners] = await Promise.all([
    clientQuery,
    vehicleQuery,
    ownerQuery,
  ]);
  if (clients.error || vehicles.error || owners.error) return null;

  return {
    clients: new Map((clients.data ?? []).map((client) => [client.id, client.nome])),
    vehicles: new Map(
      (vehicles.data ?? []).map((vehicle) => [
        vehicle.id,
        vehicleLabel(vehicle),
      ]),
    ),
    owners: new Map((owners.data ?? []).map((owner) => [owner.id, owner.nome])),
  };
}

export async function getDashboardSummary(): Promise<QueryResult<DashboardSummary>> {
  if (!getPublicSupabaseConfig().configured) {
    return {
      status: "error",
      message: "Não foi possível carregar os indicadores. Tente novamente mais tarde.",
    };
  }
  const supabase = await createSupabaseServerClient();
  const [negotiations, quotes] = await Promise.all([
    supabase.from("negociacoes").select("id", { count: "exact", head: true }),
    supabase.from("cotacoes").select("id", { count: "exact", head: true }),
  ]);
  if (negotiations.error || quotes.error) {
    return {
      status: "error",
      message: "Não foi possível carregar os indicadores. Atualize a página para tentar novamente.",
    };
  }
  if (negotiations.count === null || quotes.count === null) {
    return {
      status: "error",
      message: "Não foi possível carregar os indicadores. Atualize a página para tentar novamente.",
    };
  }

  return {
    status: "ok",
    data: { negotiations: negotiations.count, quotes: quotes.count },
  };
}

export async function getNegotiationsOverview(): Promise<
  QueryResult<NegotiationOverviewRow[]>
> {
  if (!getPublicSupabaseConfig().configured) {
    return {
      status: "error",
      message: "Não foi possível carregar as negociações. Tente novamente mais tarde.",
    };
  }
  const supabase = await createSupabaseServerClient();
  const { data: negotiations, error } = await supabase
    .from("negociacoes")
    .select("id, owner_id, cliente_id, veiculo_id, uf_circulacao, etapa, created_at")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return {
      status: "error",
      message: "Não foi possível carregar as negociações. Tente novamente.",
    };
  }
  if (!negotiations?.length) return { status: "ok", data: [] };

  const related = await loadRelatedNames(
    supabase,
    unique(negotiations.map(({ cliente_id }) => cliente_id)),
    unique(negotiations.map(({ veiculo_id }) => veiculo_id)),
    unique(negotiations.map(({ owner_id }) => owner_id)),
  );
  if (!related) {
    return {
      status: "error",
      message: "Não foi possível carregar os dados associados às negociações.",
    };
  }

  return {
    status: "ok",
    data: negotiations.map((negotiation) => ({
      id: negotiation.id,
      createdAt: negotiation.created_at,
      stage: negotiation.etapa,
      circulationState: negotiation.uf_circulacao,
      clientName: related.clients.get(negotiation.cliente_id) ?? "Cliente indisponível",
      vehicleDescription:
        related.vehicles.get(negotiation.veiculo_id) ?? "Veículo indisponível",
      ownerName: related.owners.get(negotiation.owner_id) ?? "Responsável indisponível",
    })),
  };
}

export async function getQuotesOverview(
  negotiationId?: string,
): Promise<QueryResult<QuoteOverviewRow[]>> {
  if (!getPublicSupabaseConfig().configured) {
    return {
      status: "error",
      message: "Não foi possível carregar o histórico de cotações. Tente novamente mais tarde.",
    };
  }
  const supabase = await createSupabaseServerClient();

  // Carregar cotações com idempotency_key para construir links de proposta
  const quotesQuery = supabase
    .from("cotacoes")
    .select(
      "id, numero, negociacao_id, data_cotacao, resultado_status, valor_fipe_centavos, idempotency_key",
    )
    .order("created_at", { ascending: false });

  const { data: quotes, error } = await (negotiationId === undefined
    ? quotesQuery.limit(50)
    : quotesQuery.eq("negociacao_id", negotiationId));

  if (error) {
    return {
      status: "error",
      message: "Não foi possível carregar o histórico de cotações. Tente novamente.",
    };
  }
  if (!quotes?.length) return { status: "ok", data: [] };

  const negotiationIds = unique(quotes.map(({ negociacao_id }) => negociacao_id));
  const { data: negotiations, error: negotiationsError } = await supabase
    .from("negociacoes")
    .select("id, cliente_id, veiculo_id")
    .in("id", negotiationIds);
  if (negotiationsError || !negotiations) {
    return {
      status: "error",
      message: "Não foi possível carregar as negociações relacionadas às cotações.",
    };
  }

  const related = await loadRelatedNames(
    supabase,
    unique(negotiations.map(({ cliente_id }) => cliente_id)),
    unique(negotiations.map(({ veiculo_id }) => veiculo_id)),
    [],
  );
  if (!related) {
    return {
      status: "error",
      message: "Não foi possível carregar os dados associados às cotações.",
    };
  }

  // Carregar propostas vinculadas às cotações para informar status e validade
  const quoteIds = quotes.map(({ id }) => id);
  const { data: proposals, error: proposalsError } = await supabase
    .from("propostas")
    .select("cotacao_id, valida_ate, revoked_at")
    .in("cotacao_id", quoteIds);
  if (proposalsError || !proposals) {
    return {
      status: "error",
      message: "Não foi possível carregar as propostas vinculadas às cotações.",
    };
  }
  const proposalByQuote = new Map(
    proposals.map((proposal) => [proposal.cotacao_id, proposal]),
  );

  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const negotiationById = new Map(negotiations.map((negotiation) => [negotiation.id, negotiation]));
  return {
    status: "ok",
    data: quotes.map((quote) => {
      const negotiation = negotiationById.get(quote.negociacao_id);
      const proposal = proposalByQuote.get(quote.id);
      let status: "ativa" | "vencida" | "revogada" | "sem_proposta" = "sem_proposta";
      if (proposal && quote.resultado_status === "ok") {
        if (proposal.revoked_at) {
          status = "revogada";
        } else if (proposal.valida_ate < today) {
          status = "vencida";
        } else {
          status = "ativa";
        }
      }
      return {
        id: quote.id,
        number: quote.numero,
        date: quote.data_cotacao,
        result: quote.resultado_status,
        fipeValueInCents: quote.valor_fipe_centavos,
        clientName: negotiation
          ? related.clients.get(negotiation.cliente_id) ?? "Cliente indisponível"
          : "Negociação indisponível",
        vehicleDescription: negotiation
          ? related.vehicles.get(negotiation.veiculo_id) ?? "Veículo indisponível"
          : "Veículo indisponível",
        idempotencyKey: status === "sem_proposta" ? null : quote.idempotency_key ?? null,
        validaAte: proposal?.valida_ate ?? null,
        revokedAt: proposal?.revoked_at ?? null,
        status,
      };
    }),
  };
}

export async function getAvailableStates(): Promise<AvailableStatesResult> {
  if (!getPublicSupabaseConfig().configured) {
    return {
      status: "error",
      message: "Não foi possível carregar as opções de atendimento. Tente novamente.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("regional_ufs")
    .select("uf")
    .order("uf", { ascending: true });

  if (error || !data) {
    return {
      status: "error",
      message: "Não foi possível carregar as opções de atendimento. Tente novamente.",
    };
  }

  return { status: "ok", data: data.map(({ uf }) => uf) };
}

export function formatCommercialDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  if (!year || !month || !day) return "Data indisponível";
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

export function formatCurrencyFromCents(valueInCents: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valueInCents / 100);
}

export function getStageLabel(stage: NegotiationStage): string {
  const labels: Record<NegotiationStage, string> = {
    novo_lead: "Novo lead",
    cotacao: "Cotação",
    em_negociacao: "Em negociação",
    venda: "Venda",
    perdida: "Perdida",
  };
  return labels[stage];
}
