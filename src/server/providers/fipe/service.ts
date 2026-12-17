import type { VehicleType } from "@/types/database.types";
import { FipeProviderError } from "./errors";
import {
  getBrasilApiVehicleDetails,
  type BrasilApiVehicleDetails,
} from "./brasilapi-client";
import { getFipeVehicleDetails, type FipeVehicleDetails } from "./parallelum-client";

export type FipeProviderSource = "parallelum" | "brasilapi";
export type FipeProviderMode = "auto" | FipeProviderSource;

export type ResolvedFipeVehicleDetails =
  | (FipeVehicleDetails & { provider: "parallelum" })
  | (BrasilApiVehicleDetails & { provider: "brasilapi" });

export function normalizeFipeReferenceMonth(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\bde\b/g, " ")
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function assertReferenceMonth(actual: string, expected: string): void {
  if (
    normalizeFipeReferenceMonth(actual) !==
    normalizeFipeReferenceMonth(expected)
  ) {
    throw new FipeProviderError(
      "A resposta FIPE não corresponde à referência selecionada.",
      "invalid_response",
    );
  }
}

function canTryFallback(error: unknown): boolean {
  return error instanceof FipeProviderError;
}

export async function resolveFipeVehicleDetails(
  type: VehicleType,
  brandCode: string,
  modelCode: string,
  yearCode: string,
  referenceCode: string,
  referenceMonth: string,
  provider: FipeProviderMode = "auto",
): Promise<ResolvedFipeVehicleDetails> {
  if (provider === "brasilapi") {
    const details = await getBrasilApiVehicleDetails(
      type,
      brandCode,
      modelCode,
      yearCode,
    );
    assertReferenceMonth(details.referenceMonth, referenceMonth);
    return { ...details, provider: "brasilapi" };
  }

  const loadParallelum = async (): Promise<ResolvedFipeVehicleDetails> => {
    const details = await getFipeVehicleDetails(
      type,
      brandCode,
      modelCode,
      yearCode,
      referenceCode,
    );
    assertReferenceMonth(details.referenceMonth, referenceMonth);
    return { ...details, provider: "parallelum" };
  };

  if (provider === "parallelum") return loadParallelum();

  try {
    return await loadParallelum();
  } catch (error) {
    if (!canTryFallback(error)) throw error;
    const details = await getBrasilApiVehicleDetails(
      type,
      brandCode,
      modelCode,
      yearCode,
    );
    assertReferenceMonth(details.referenceMonth, referenceMonth);
    return { ...details, provider: "brasilapi" };
  }
}
