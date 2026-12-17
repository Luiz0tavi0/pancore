import { z } from "zod";
import type { VehicleType } from "@/types/database.types";
import { parseBrazilianMoneyToCents } from "../../../lib/money";
import { FipeProviderError } from "./errors";

export { FipeProviderError } from "./errors";

const BASE_URL = "https://fipe.parallelum.com.br/api/v2";
const REQUEST_TIMEOUT_MS = 8_000;

const itemSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
});

const referenceSchema = z.object({
  code: z.string().min(1),
  month: z.string().min(1),
});

const detailResponseSchema = z.object({
  vehicleType: z.number().int(),
  price: z.string(),
  brand: z.string().min(1),
  model: z.string().min(1),
  modelYear: z.number().int(),
  fuel: z.string().min(1),
  codeFipe: z.string().min(1),
  referenceMonth: z.string().min(1),
  fuelAcronym: z.string().min(1),
});

export type FipeReference = z.infer<typeof referenceSchema>;
export type FipeItem = z.infer<typeof itemSchema>;

export interface FipeVehicleDetails {
  brand: string;
  model: string;
  modelYear: number;
  fuel: string;
  fuelAcronym: string;
  codeFipe: string;
  referenceMonth: string;
  valueInCents: number;
}

const vehiclePaths: Record<VehicleType, string> = {
  carro: "cars",
  moto: "motorcycles",
  caminhao: "trucks",
};

async function getJson<T>(
  path: string,
  schema: z.ZodType<T>,
  fetcher: typeof fetch = fetch,
): Promise<T> {
  let response: Response;
  try {
    response = await fetcher(`${BASE_URL}${path}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch {
    throw new FipeProviderError("A consulta FIPE está indisponível.", "network");
  }

  if (!response.ok) {
    throw new FipeProviderError(
      "A consulta FIPE não pôde ser concluída.",
      response.status === 404 ? "not_found" : "http",
      response.status,
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new FipeProviderError(
      "A resposta FIPE está inválida.",
      "invalid_response",
    );
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new FipeProviderError(
      "A resposta FIPE está inválida.",
      "invalid_response",
    );
  }
  return parsed.data;
}

function referenceQuery(referenceCode?: string): string {
  return referenceCode
    ? `?${new URLSearchParams({ reference: referenceCode })}`
    : "";
}

export function getFipeReferences(fetcher?: typeof fetch): Promise<FipeReference[]> {
  return getJson("/references", z.array(referenceSchema), fetcher);
}

export function getFipeBrands(
  type: VehicleType,
  referenceCode: string,
  fetcher?: typeof fetch,
): Promise<FipeItem[]> {
  return getJson(
    `/${vehiclePaths[type]}/brands${referenceQuery(referenceCode)}`,
    z.array(itemSchema),
    fetcher,
  );
}

export function getFipeModels(
  type: VehicleType,
  brandCode: string,
  referenceCode: string,
  fetcher?: typeof fetch,
): Promise<FipeItem[]> {
  return getJson(
    `/${vehiclePaths[type]}/brands/${encodeURIComponent(brandCode)}/models${referenceQuery(referenceCode)}`,
    z.array(itemSchema),
    fetcher,
  );
}

export function getFipeYears(
  type: VehicleType,
  brandCode: string,
  modelCode: string,
  referenceCode: string,
  fetcher?: typeof fetch,
): Promise<FipeItem[]> {
  return getJson(
    `/${vehiclePaths[type]}/brands/${encodeURIComponent(brandCode)}/models/${encodeURIComponent(modelCode)}/years${referenceQuery(referenceCode)}`,
    z.array(itemSchema),
    fetcher,
  );
}

export async function getFipeVehicleDetails(
  type: VehicleType,
  brandCode: string,
  modelCode: string,
  yearCode: string,
  referenceCode: string,
  fetcher?: typeof fetch,
): Promise<FipeVehicleDetails> {
  const response = await getJson(
    `/${vehiclePaths[type]}/brands/${encodeURIComponent(brandCode)}/models/${encodeURIComponent(modelCode)}/years/${encodeURIComponent(yearCode)}${referenceQuery(referenceCode)}`,
    detailResponseSchema,
    fetcher,
  );
  const valueInCents = parseBrazilianMoneyToCents(response.price);
  if (valueInCents === null || response.vehicleType !== vehicleTypeNumber[type]) {
    throw new FipeProviderError(
      "A resposta FIPE está inválida.",
      "invalid_response",
    );
  }

  return {
    brand: response.brand,
    model: response.model,
    modelYear: response.modelYear,
    fuel: response.fuel,
    fuelAcronym: response.fuelAcronym,
    codeFipe: response.codeFipe,
    referenceMonth: response.referenceMonth,
    valueInCents,
  };
}

const vehicleTypeNumber: Record<VehicleType, number> = {
  carro: 1,
  moto: 2,
  caminhao: 3,
};
