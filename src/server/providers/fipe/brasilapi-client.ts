import { z } from "zod";
import type { VehicleType } from "@/types/database.types";
import { parseBrazilianMoneyToCents } from "../../../lib/money";
import { FipeProviderError } from "./errors";

const BASE_URL = "https://brasilapi.com.br/api/fipe";
const REQUEST_TIMEOUT_MS = 8_000;

const detailResponseSchema = z.object({
  valor: z.string(),
  marca: z.string().min(1),
  modelo: z.string().min(1),
  anoModelo: z.number().int(),
  combustivel: z.string().min(1),
  codigoFipe: z.string().min(1),
  mesReferencia: z.string().min(1),
  tipoVeiculo: z.number().int(),
  siglaCombustivel: z.string().min(1),
});

export interface BrasilApiVehicleDetails {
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
  carro: "carros",
  moto: "motos",
  caminhao: "caminhoes",
};

const vehicleTypeNumber: Record<VehicleType, number> = {
  carro: 1,
  moto: 2,
  caminhao: 3,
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
    throw new FipeProviderError(
      "A alternativa FIPE está indisponível.",
      "network",
    );
  }

  if (!response.ok) {
    throw new FipeProviderError(
      "A alternativa FIPE não pôde concluir a consulta.",
      response.status === 404 ? "not_found" : "http",
      response.status,
    );
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new FipeProviderError(
      "A resposta da alternativa FIPE está inválida.",
      "invalid_response",
    );
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    throw new FipeProviderError(
      "A resposta da alternativa FIPE está inválida.",
      "invalid_response",
    );
  }
  return parsed.data;
}

export async function getBrasilApiVehicleDetails(
  type: VehicleType,
  brandCode: string,
  modelCode: string,
  yearCode: string,
  fetcher?: typeof fetch,
): Promise<BrasilApiVehicleDetails> {
  const result = await getJson(
    `/detalhes/v1/${vehiclePaths[type]}/${encodeURIComponent(brandCode)}/${encodeURIComponent(modelCode)}/${encodeURIComponent(yearCode)}`,
    detailResponseSchema,
    fetcher,
  );
  const valueInCents = parseBrazilianMoneyToCents(result.valor);
  if (
    valueInCents === null ||
    result.tipoVeiculo !== vehicleTypeNumber[type]
  ) {
    throw new FipeProviderError(
      "A resposta da alternativa FIPE está inválida.",
      "invalid_response",
    );
  }

  return {
    brand: result.marca,
    model: result.modelo,
    modelYear: result.anoModelo,
    fuel: result.combustivel,
    fuelAcronym: result.siglaCombustivel,
    codeFipe: result.codigoFipe,
    referenceMonth: result.mesReferencia,
    valueInCents,
  };
}
