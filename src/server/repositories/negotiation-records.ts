import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  ClientSearchResult,
  VehicleSearchResult,
} from "@/features/negociacoes/contracts";

const SEARCH_LIMIT = 10;

function escapeLikeTerm(value: string): string {
  return value.replace(/[\\%_]/g, "\\$&");
}

function mergeUnique<T extends { id: string }>(...groups: T[][]): T[] {
  const found = new Map<string, T>();
  for (const group of groups) {
    for (const item of group) {
      if (!found.has(item.id)) found.set(item.id, item);
    }
  }
  return [...found.values()].slice(0, SEARCH_LIMIT);
}

export async function searchClients(
  ownerId: string,
  searchTerm: string,
): Promise<ClientSearchResult[]> {
  const supabase = await createSupabaseServerClient();
  const pattern = `%${escapeLikeTerm(searchTerm)}%`;
  const [byName, byPhone, byEmail] = await Promise.all([
    supabase
      .from("clientes")
      .select("id, nome, celular, email")
      .eq("owner_id", ownerId)
      .ilike("nome", pattern)
      .order("nome")
      .limit(SEARCH_LIMIT),
    supabase
      .from("clientes")
      .select("id, nome, celular, email")
      .eq("owner_id", ownerId)
      .ilike("celular", pattern)
      .order("nome")
      .limit(SEARCH_LIMIT),
    supabase
      .from("clientes")
      .select("id, nome, celular, email")
      .eq("owner_id", ownerId)
      .ilike("email", pattern)
      .order("nome")
      .limit(SEARCH_LIMIT),
  ]);
  const failed = [byName, byPhone, byEmail].find((result) => result.error);
  if (failed?.error) {
    console.error("[NEGOTIATION CLIENT SEARCH]", { code: failed.error.code });
    throw new Error("Não foi possível buscar clientes.");
  }

  const toResult = (
    rows: typeof byName.data,
  ): ClientSearchResult[] =>
    (rows ?? []).map((client) => ({
      id: client.id,
      name: client.nome,
      phone: client.celular,
      email: client.email,
    }));

  return mergeUnique(
    toResult(byName.data),
    toResult(byPhone.data),
    toResult(byEmail.data),
  );
}

export async function searchVehicles(
  ownerId: string,
  searchTerm: string,
): Promise<VehicleSearchResult[]> {
  const supabase = await createSupabaseServerClient();
  const pattern = `%${escapeLikeTerm(searchTerm)}%`;
  const [byPlate, byBrand, byModel] = await Promise.all([
    supabase
      .from("veiculos")
      .select("id, tipo, placa, marca, modelo, ano_modelo")
      .eq("owner_id", ownerId)
      .ilike("placa", pattern)
      .order("marca")
      .limit(SEARCH_LIMIT),
    supabase
      .from("veiculos")
      .select("id, tipo, placa, marca, modelo, ano_modelo")
      .eq("owner_id", ownerId)
      .ilike("marca", pattern)
      .order("marca")
      .limit(SEARCH_LIMIT),
    supabase
      .from("veiculos")
      .select("id, tipo, placa, marca, modelo, ano_modelo")
      .eq("owner_id", ownerId)
      .ilike("modelo", pattern)
      .order("marca")
      .limit(SEARCH_LIMIT),
  ]);
  const failed = [byPlate, byBrand, byModel].find((result) => result.error);
  if (failed?.error) {
    console.error("[NEGOTIATION VEHICLE SEARCH]", { code: failed.error.code });
    throw new Error("Não foi possível buscar veículos.");
  }

  const toResult = (
    rows: typeof byPlate.data,
  ): VehicleSearchResult[] =>
    (rows ?? []).map((vehicle) => ({
      id: vehicle.id,
      type: vehicle.tipo,
      plate: vehicle.placa,
      brand: vehicle.marca,
      model: vehicle.modelo,
      modelYear: vehicle.ano_modelo,
    }));

  return mergeUnique(
    toResult(byPlate.data),
    toResult(byBrand.data),
    toResult(byModel.data),
  );
}
