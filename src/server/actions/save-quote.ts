
"use server";

import { createHash } from "node:crypto";

import { loadQuoteSimulation } from "@/server/actions/quote-simulation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadCurrentProfile } from "@/server/services/current-user";
import type { QuoteResult } from "@/features/cotacoes/engine/types";
import { Json } from "@/types/database.types";

const UUID_PATTERN =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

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

function addDaysToDate(date: string, days: number): string {
    const [year, month, day] = date.split("-").map(Number);
    const result = new Date(Date.UTC(year, month - 1, day + days));

    return [
        result.getUTCFullYear(),
        String(result.getUTCMonth() + 1).padStart(2, "0"),
        String(result.getUTCDate()).padStart(2, "0"),
    ].join("-");
}

function getString(formData: FormData, key: string): string {
    const value = formData.get(key);
    return typeof value === "string" ? value.trim() : "";
}

function isObject(value: unknown): value is Record<string, unknown> {
    return (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value)
    );
}

// function buildQuoteSnapshot(
//     context: Awaited<ReturnType<typeof loadQuoteSimulation>> extends infer T
//         ? T extends { status: "ready" }
//         ? T["context"]
//         : never
//         : never,
//     result: QuoteResult,
//     responsibleId: string,
//     quoteDate: string,
// ) {
//     const common = {
//         data_cotacao: quoteDate,
//         responsavel_id: responsibleId,
//         cliente: {
//             nome: context.client.name,
//             celular: context.client.phone,
//             email: context.client.email,
//         },
//         veiculo: {
//             tipo: context.vehicle.type,
//             marca: context.vehicle.brand,
//             modelo: context.vehicle.model,
//             ano_modelo: context.vehicle.modelYear,
//             placa: context.vehicle.plate,
//         },
//         fipe: {
//             valor_centavos: context.fipe.valueInCents,
//             codigo: context.fipe.code,
//             referencia_codigo: context.fipe.referenceCode,
//             referencia_mes: context.fipe.referenceMonth,
//             provedor: context.fipe.provider,
//             origem: context.fipe.origin,
//         },
//         base: {
//             id: context.baseId,
//             nome: context.baseName,
//             uf: context.uf,
//         },
//     };

//     if (result.status === "fora_da_tabela") {
//         const snapshot = {
//             ...common,
//             resultado_status: "fora_da_tabela",
//             motivo_fora_tabela: result.motivo,
//             regional: result.regional,
//             tabela: result.tabela,
//             categoria: result.categoria,
//             teto_centavos: result.teto_centavos,
//             cobre_desde: result.cobre_desde,
//             planos: [],
//         };

//         return {
//             snapshot,
//             publicSnapshot: {
//                 cliente: {
//                     nome: context.client.name,
//                 },
//                 veiculo: common.veiculo,
//                 fipe: common.fipe,
//                 cotacao: {
//                     resultado_status: "fora_da_tabela",
//                     motivo: result.motivo,
//                     regional: result.regional,
//                     tabela: result.tabela,
//                     categoria: result.categoria,
//                     teto_centavos: result.teto_centavos,
//                     cobre_desde: result.cobre_desde,
//                 },
//                 planos: [],
//             },
//         };
//     }

//     if (result.status !== "ok") {
//         throw new Error("Não é possível gerar snapshot para uma cotação inválida.");
//     }

//     const snapshot = {
//         ...common,
//         resultado_status: "ok",
//         motivo_fora_tabela: null,
//         regional: result.regional,
//         tabela: result.tabela,
//         categoria: result.categoria,
//         faixa: result.faixa,
//         participacao: result.participacao,
//         cobra_rastreador: result.cobra_rastreador,
//         adesao_original_centavos: result.adesao_original_centavos,
//         adesao_final_centavos: result.adesao_final_centavos,
//         contexto: result.contexto,
//         cupom_pct: result.cupom_pct,
//         plano_escolhido: result.plano_escolhido,
//         planos: result.planos,
//         valida_ate: result.valida_ate,
//     };

//     const publicPlans = result.planos.map((plan) => ({
//         plano: plan.plano,
//         nome: plan.nome,
//         selecionado: plan.selecionado,
//         servicos: plan.servicos.map((service) =>
//             typeof service === "string" ? service : service.nome,
//         ),
//         adicionais: plan.adicionais,
//         mensalidade_original_centavos:
//             plan.mensalidade_original_centavos,
//         mensalidade_adicionais_centavos:
//             plan.mensalidade_adicionais_centavos,
//         mensalidade_final_centavos:
//             plan.mensalidade_final_centavos,
//         adesao_original_centavos:
//             plan.adesao_original_centavos,
//         adesao_final_centavos:
//             plan.adesao_final_centavos,
//     }));

//     return {
//         snapshot,
//         publicSnapshot: {
//             cliente: {
//                 nome: context.client.name,
//             },
//             veiculo: common.veiculo,
//             fipe: common.fipe,
//             cotacao: {
//                 resultado_status: "ok",
//                 regional: result.regional,
//                 tabela: result.tabela,
//                 categoria: result.categoria,
//                 faixa: result.faixa,
//                 participacao: result.participacao,
//                 cobra_rastreador: result.cobra_rastreador,
//                 adesao_original_centavos:
//                     result.adesao_original_centavos,
//                 adesao_final_centavos:
//                     result.adesao_final_centavos,
//                 cupom_pct: result.cupom_pct,
//                 plano_escolhido: result.plano_escolhido,
//                 valida_ate: result.valida_ate,
//             },
//             planos: publicPlans,
//         },
//     };
// }

type ReadyQuoteSimulation = Extract<
    Awaited<ReturnType<typeof loadQuoteSimulation>>,
    { status: "ready" }
>;

function toJson(value: unknown): Json {
    return JSON.parse(JSON.stringify(value)) as Json;
}

function buildQuoteSnapshot(
    context: ReadyQuoteSimulation["context"],
    result: QuoteResult,
    responsibleId: string,
    quoteDate: string,
) {
    const common = {
        data_cotacao: quoteDate,
        responsavel_id: responsibleId,
        cliente: {
            nome: context.client.name,
            celular: context.client.phone,
            email: context.client.email,
        },
        veiculo: {
            tipo: context.vehicle.type,
            marca: context.vehicle.brand,
            modelo: context.vehicle.model,
            ano_modelo: context.vehicle.modelYear,
            placa: context.vehicle.plate,
        },
        fipe: {
            valor_centavos: context.fipe.valueInCents,
            codigo: context.fipe.code,
            referencia_codigo: context.fipe.referenceCode,
            referencia_mes: context.fipe.referenceMonth,
            provedor: context.fipe.provider,
            origem: context.fipe.origin,
        },
        base: {
            id: context.baseId,
            nome: context.baseName,
            uf: context.uf,
        },
    };

    if (result.status === "fora_da_tabela") {
        const snapshot = {
            ...common,
            resultado_status: "fora_da_tabela",
            motivo_fora_tabela: result.motivo,
            regional: result.regional,
            tabela: result.tabela,
            categoria: result.categoria,
            teto_centavos: result.teto_centavos,
            cobre_desde: result.cobre_desde,
            planos: [],
        };

        const publicSnapshot = {
            cliente: {
                nome: context.client.name,
            },
            veiculo: common.veiculo,
            fipe: common.fipe,
            cotacao: {
                resultado_status: "fora_da_tabela",
                motivo: result.motivo,
                regional: result.regional,
                tabela: result.tabela,
                categoria: result.categoria,
                teto_centavos: result.teto_centavos,
                cobre_desde: result.cobre_desde,
                planos: [],
            },
        };

        return {
            snapshot: toJson(snapshot),
            publicSnapshot: toJson(publicSnapshot),
        };
    }

    if (result.status !== "ok") {
        throw new Error(
            "Não é possível gerar snapshot para uma cotação inválida.",
        );
    }

    const snapshot = {
        ...common,
        resultado_status: "ok",
        motivo_fora_tabela: null,
        regional: result.regional,
        tabela: result.tabela,
        categoria: result.categoria,
        faixa: result.faixa,
        participacao: result.participacao,
        cobra_rastreador: result.cobra_rastreador,
        adesao_original_centavos: result.adesao_original_centavos,
        adesao_final_centavos: result.adesao_final_centavos,
        contexto: result.contexto,
        cupom_pct: result.cupom_pct,
        plano_escolhido: result.plano_escolhido,
        planos: result.planos,
        valida_ate: result.valida_ate,
    };

    const publicPlans = result.planos.map((plan) => ({
        plano: plan.plano,
        nome: plan.nome,
        selecionado: plan.selecionado,
        servicos: plan.servicos.map((service) =>
            typeof service === "string" ? service : service.nome,
        ),
        adicionais: plan.adicionais.map((additional) => ({
            id: additional.id,
            nome: additional.nome,
            preco_centavos: additional.preco_centavos,
            marcado: additional.marcado,
        })),
        mensalidade_original_centavos:
            plan.mensalidade_original_centavos,
        adicionais_centavos: plan.adicionais_centavos,
        mensalidade_final_centavos:
            plan.mensalidade_final_centavos,
        adesao_original_centavos:
            plan.adesao_original_centavos,
        adesao_final_centavos:
            plan.adesao_final_centavos,
    }));

    const publicSnapshot = {
        cliente: {
            nome: context.client.name,
        },
        veiculo: common.veiculo,
        fipe: common.fipe,
        cotacao: {
            resultado_status: "ok",
            regional: result.regional,
            tabela: result.tabela,
            categoria: result.categoria,
            faixa: result.faixa,
            participacao: {
                valor_centavos: result.participacao.valor_centavos,
                percentual_bps:
                    result.participacao.tipo === "percentual"
                        ? result.participacao.bps
                        : null,
            },
            cobra_rastreador: result.cobra_rastreador,
            adesao_original_centavos:
                result.adesao_original_centavos,
            adesao_final_centavos:
                result.adesao_final_centavos,
            cupom_pct: result.cupom_pct,
            plano_escolhido: result.plano_escolhido,
            valida_ate: result.valida_ate,
            planos: publicPlans,
        },
    };

    return {
        snapshot: toJson(snapshot),
        publicSnapshot: toJson(publicSnapshot),
    };
}

export interface SaveQuoteResult {
    status: "success" | "error";
    message: string;
    quoteId?: string;
    quoteNumber?: number;
    proposalId?: string;
    proposalUrl?: string;
    negotiationStage?: string;
}

export async function saveQuoteAction(
    negotiationId: string,
    formData: FormData,
): Promise<SaveQuoteResult> {
    try {
        if (!negotiationId || !UUID_PATTERN.test(negotiationId)) {
            return {
                status: "error",
                message: "Identificador da negociação inválido.",
            };
        }

        const idempotencyKey = getString(formData, "idempotencyKey");

        if (!UUID_PATTERN.test(idempotencyKey)) {
            return {
                status: "error",
                message:
                    "Chave de segurança inválida. Atualize a página antes de salvar.",
            };
        }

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
                message: "Entre novamente para salvar esta cotação.",
            };
        }

        // Recalcula a cotação no servidor usando os dados atuais da negociação.
        const simulation = await loadQuoteSimulation(
            negotiationId,
            formData,
        );

        if (simulation.status === "error") {
            return {
                status: "error",
                message: simulation.message,
            };
        }

        if (simulation.formError) {
            return {
                status: "error",
                message: simulation.formError,
            };
        }

        const result = simulation.result;

        if (result.status === "erro") {
            return {
                status: "error",
                message: result.mensagem,
            };
        }

        const supabase = await createSupabaseServerClient();

        const {
            data: { user },
            error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
            return {
                status: "error",
                message: "Sua sessão expirou. Entre novamente.",
            };
        }

        const quoteDate = getCommercialDateInSaoPaulo();
        const validityDate = addDaysToDate(quoteDate, 7);

        const { snapshot, publicSnapshot } = buildQuoteSnapshot(
            simulation.context,
            result,
            user.id,
            quoteDate,
        );

        // O token público não é armazenado em texto puro no banco.
        // A mesma UUID é usada como chave de idempotência.
        const token = idempotencyKey;
        const tokenHashHex = createHash("sha256")
            .update(token, "utf8")
            .digest("hex");

        const tokenHashBytea = `\\x${tokenHashHex}`;

        const { data, error } = await supabase.rpc(
            "save_quote_and_proposal",
            {
                p_negociacao_id: negotiationId,
                p_data_cotacao: quoteDate,
                p_resultado_status: result.status,
                p_motivo_fora_tabela:
                    result.status === "fora_da_tabela"
                        ? result.motivo
                        : null,
                p_valor_fipe_centavos:
                    simulation.context.fipe.valueInCents,
                p_fipe_codigo: simulation.context.fipe.code,
                p_fipe_referencia_codigo:
                    simulation.context.fipe.referenceCode,
                p_fipe_referencia_mes:
                    simulation.context.fipe.referenceMonth,
                p_fipe_provedor: simulation.context.fipe.provider,
                p_fipe_origem: simulation.context.fipe.origin,
                p_snapshot: snapshot,
                p_public_snapshot: publicSnapshot,
                p_token_hash: tokenHashBytea,
                p_valida_ate: validityDate,
                p_idempotency_key: idempotencyKey,
            },
        );

        if (error) {
            console.error("Erro ao salvar cotação:", error);

            return {
                status: "error",
                message:
                    "Não foi possível salvar a cotação. Nenhuma etapa foi avançada.",
            };
        }

        const savedQuote = Array.isArray(data) ? data[0] : null;

        if (
            !isObject(savedQuote) ||
            typeof savedQuote.quote_id !== "string" ||
            typeof savedQuote.proposal_id !== "string"
        ) {
            return {
                status: "error",
                message:
                    "A cotação foi processada, mas não foi possível confirmar o retorno do banco. Tente novamente usando a mesma chave de segurança.",
            };
        }

        const quoteNumber =
            typeof savedQuote.quote_number === "number"
                ? savedQuote.quote_number
                : typeof savedQuote.quote_number === "string"
                    ? Number(savedQuote.quote_number)
                    : undefined;

        return {
            status: "success",
            message: "Cotação salva e proposta pública gerada.",
            quoteId: savedQuote.quote_id,
            quoteNumber,
            proposalId: savedQuote.proposal_id,
            proposalUrl: `/proposta/${token}`,
            negotiationStage:
                typeof savedQuote.negotiation_stage === "string"
                    ? savedQuote.negotiation_stage
                    : undefined,
        };
    } catch (error) {
        console.error("Erro inesperado ao salvar cotação:", error);

        return {
            status: "error",
            message: "Ocorreu um erro inesperado ao salvar a cotação.",
        };
    }
}
