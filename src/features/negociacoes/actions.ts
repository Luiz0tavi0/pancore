//src/features/negociacoes/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadCurrentProfile } from "@/server/services/current-user";
import { negotiationSchema } from "./negotiation-schema";
import {
  getCachedFipeReferences,
  getCachedFipeVehicleDetails,
} from "@/server/providers/fipe/cache";

export interface CreateNegotiationActionState {
  error: string | null;
}

function getString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function getFriendlyCreationError(code: string): string {
  if (code === "23514") {
    return "A base associada ao seu perfil não atende à UF selecionada. Escolha outra UF ou solicite ajuste ao administrador.";
  }
  if (code === "22023") {
    return "Confira os dados informados e selecione uma UF atendida.";
  }
  if (code === "42501") {
    return "Não foi possível validar seu acesso. Atualize a página e tente novamente.";
  }
  return "Não foi possível registrar a negociação. Tente novamente.";
}

export async function createNegotiationAction(
  _previousState: CreateNegotiationActionState,
  formData: FormData,
): Promise<CreateNegotiationActionState> {
  const parsed = negotiationSchema.safeParse({
    clientName: getString(formData, "clientName"),
    clientPhone: getString(formData, "clientPhone"),
    clientEmail: getString(formData, "clientEmail"),
    existingVehicleId: getString(formData, "existingVehicleId"),
    existingClientId: getString(formData, "existingClientId"),
    vehiclePlate: getString(formData, "vehiclePlate"),
    vehicleType: getString(formData, "vehicleType"),
    vehicleBrand: getString(formData, "vehicleBrand"),
    vehicleModel: getString(formData, "vehicleModel"),
    vehicleYear: getString(formData, "vehicleYear"),
    circulationState: getString(formData, "circulationState"),
    fipeValue: getString(formData, "fipeValue"),
    fipeOrigin: getString(formData, "fipeOrigin"),
    fipeProvider: getString(formData, "fipeProvider"),
    fipeCode: getString(formData, "fipeCode"),
    fipeReferenceCode: getString(formData, "fipeReferenceCode"),
    fipeReferenceMonth: getString(formData, "fipeReferenceMonth"),
    fipeType: getString(formData, "fipeType"),
    fipeBrandCode: getString(formData, "fipeBrandCode"),
    fipeModelCode: getString(formData, "fipeModelCode"),
    fipeYearCode: getString(formData, "fipeYearCode"),
  });

  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Confira os dados informados e tente novamente.",
    };
  }

  const profileResult = await loadCurrentProfile();
  if (profileResult.status !== "ready") {
    return { error: "Não foi possível validar seu perfil. Entre novamente." };
  }
  if (!profileResult.profile.base_id) {
    return {
      error:
        "Seu perfil ainda não possui uma base associada. Solicite o ajuste ao administrador.",
    };
  }

  let fipeValueInCents = parsed.data.fipeValue;
  let fipeCode = parsed.data.fipeCode || null;
  let fipeReferenceCode = parsed.data.fipeReferenceCode || null;
  let fipeReferenceMonth = parsed.data.fipeReferenceMonth || null;
  let vehicleType = parsed.data.vehicleType || null;
  let vehicleBrand = parsed.data.vehicleBrand || null;
  let vehicleModel = parsed.data.vehicleModel || null;
  let vehicleYear = parsed.data.vehicleYear;

  if (parsed.data.fipeOrigin === "api") {
    if (parsed.data.fipeProvider === "manual") {
      return {
        error: "Atualize a consulta FIPE antes de registrar a negociação.",
      };
    }

    try {
      const references = await getCachedFipeReferences();
      const reference = references.find(
        ({ code, month }) =>
          code === parsed.data.fipeReferenceCode &&
          month === parsed.data.fipeReferenceMonth,
      );
      if (!reference || parsed.data.fipeType === "") {
        return {
          error:
            "A referência FIPE mudou. Atualize a consulta antes de registrar a negociação.",
        };
      }

      const details = await getCachedFipeVehicleDetails(
        parsed.data.fipeType,
        parsed.data.fipeBrandCode,
        parsed.data.fipeModelCode,
        parsed.data.fipeYearCode,
        reference.code,
        reference.month,
        parsed.data.fipeProvider,
      );
      const currentYear = new Date().getFullYear();
      const normalizedModelYear =
        details.modelYear >= 1886 && details.modelYear <= currentYear + 1
          ? details.modelYear
          : null;
      if (
        details.codeFipe !== parsed.data.fipeCode ||
        details.provider !== parsed.data.fipeProvider ||
        details.valueInCents !== parsed.data.fipeValue ||
        details.brand !== parsed.data.vehicleBrand ||
        details.model !== parsed.data.vehicleModel ||
        normalizedModelYear !== parsed.data.vehicleYear
      ) {
        return {
          error:
            "Os dados consultados na FIPE foram alterados. Consulte o veículo novamente.",
        };
      }

      fipeValueInCents = details.valueInCents;
      fipeCode = details.codeFipe;
      fipeReferenceCode = reference.code;
      fipeReferenceMonth = reference.month;
      vehicleType = parsed.data.fipeType;
      vehicleBrand = details.brand;
      vehicleModel = details.model;
      vehicleYear = normalizedModelYear;
    } catch {
      console.error("[FIPE VERIFY] Não foi possível confirmar a consulta.");
      return {
        error:
          "Não foi possível confirmar os dados FIPE agora. Tente novamente ou use o preenchimento manual.",
      };
    }
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_negotiation_with_fipe", {
    p_existing_cliente_id: parsed.data.existingClientId || null,
    p_cliente_nome: parsed.data.existingClientId ? null : parsed.data.clientName,
    p_cliente_celular: parsed.data.existingClientId
      ? null
      : parsed.data.clientPhone,
    p_cliente_email: parsed.data.existingClientId
      ? null
      : parsed.data.clientEmail || null,
    p_existing_veiculo_id: parsed.data.existingVehicleId || null,
    p_veiculo_placa: parsed.data.existingVehicleId
      ? null
      : parsed.data.vehiclePlate || null,
    p_veiculo_tipo: parsed.data.existingVehicleId ? null : vehicleType,
    p_veiculo_marca: parsed.data.existingVehicleId ? null : vehicleBrand,
    p_veiculo_modelo: parsed.data.existingVehicleId ? null : vehicleModel,
    p_veiculo_ano_modelo: parsed.data.existingVehicleId ? null : vehicleYear,
    p_uf_circulacao: parsed.data.circulationState,
    p_fipe_valor_centavos: fipeValueInCents,
    p_fipe_codigo: fipeCode,
    p_fipe_referencia_codigo: fipeReferenceCode,
    p_fipe_referencia_mes: fipeReferenceMonth,
    p_fipe_provedor: parsed.data.fipeProvider,
    p_fipe_origem: parsed.data.fipeOrigin,
  });

  if (error) {
    console.error("[NEGOTIATION CREATE]", { code: error.code });
    return { error: getFriendlyCreationError(error.code) };
  }
  if (!data?.length) {
    return { error: "Não foi possível confirmar o registro da negociação." };
  }

  revalidatePath("/negociacoes");
  revalidatePath("/inicio");
  redirect("/negociacoes?criada=1");
}

export async function changeNegotiationStage(negotiationId: string, formData: FormData) {
  const stage = getString(formData, "stage");
  const reason = getString(formData, "reason").trim();
  const profile = await loadCurrentProfile();
  if (profile.status !== "ready") redirect("/login");

  if (!["em_negociacao", "venda", "perdida"].includes(stage) ||
      (stage === "perdida" && !reason)) {
    redirect("/negociacoes?etapa=erro");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("update_negotiation_stage", {
    p_negociacao_id: negotiationId,
    p_nova_etapa: stage,
    p_motivo: reason || null,
  });
  if (error) redirect("/negociacoes?etapa=erro");

  revalidatePath("/negociacoes");
  revalidatePath(`/cotacoes/negociacao/${negotiationId}`);
  redirect("/negociacoes?etapa=atualizada");
}
