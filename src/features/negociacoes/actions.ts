"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadCurrentProfile } from "@/server/services/current-user";
import { negotiationSchema } from "./negotiation-schema";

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
    vehiclePlate: getString(formData, "vehiclePlate"),
    vehicleType: getString(formData, "vehicleType"),
    vehicleBrand: getString(formData, "vehicleBrand"),
    vehicleModel: getString(formData, "vehicleModel"),
    vehicleYear: getString(formData, "vehicleYear"),
    circulationState: getString(formData, "circulationState"),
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

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("create_negotiation", {
    p_existing_cliente_id: null,
    p_cliente_nome: parsed.data.clientName,
    p_cliente_celular: parsed.data.clientPhone,
    p_cliente_email: parsed.data.clientEmail || null,
    p_existing_veiculo_id: null,
    p_veiculo_placa: parsed.data.vehiclePlate || null,
    p_veiculo_tipo: parsed.data.vehicleType,
    p_veiculo_marca: parsed.data.vehicleBrand,
    p_veiculo_modelo: parsed.data.vehicleModel,
    p_veiculo_ano_modelo: parsed.data.vehicleYear,
    p_uf_circulacao: parsed.data.circulationState,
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
