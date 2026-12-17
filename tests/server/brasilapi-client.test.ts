import { describe, expect, it, vi } from "vitest";
import {
  getBrasilApiVehicleDetails,
} from "../../src/server/providers/fipe/brasilapi-client";

function response(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  } as Response;
}

const fiatMobiResponse = {
  valor: "R$ 44.656,00",
  marca: "Fiat",
  modelo: "MOBI LIKE 1.0 Fire Flex 5p.",
  anoModelo: 2020,
  combustivel: "Flex",
  codigoFipe: "001461-3",
  mesReferencia: "dezembro de 2026",
  tipoVeiculo: 1,
  siglaCombustivel: "F",
};

describe("BrasilAPI FIPE client", () => {
  it("normalizes the documented details payload and converts currency to cents", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      response(fiatMobiResponse),
    );

    await expect(
      getBrasilApiVehicleDetails("carro", "21", "7540", "2020-5", fetcher),
    ).resolves.toEqual({
      brand: "Fiat",
      model: "MOBI LIKE 1.0 Fire Flex 5p.",
      modelYear: 2020,
      fuel: "Flex",
      fuelAcronym: "F",
      codeFipe: "001461-3",
      referenceMonth: "dezembro de 2026",
      valueInCents: 4_465_600,
    });

    expect(fetcher.mock.calls[0]?.[0]).toBe(
      "https://brasilapi.com.br/api/fipe/detalhes/v1/carros/21/7540/2020-5",
    );
    expect(fetcher.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it.each([
    ["moto", "motos", 2],
    ["caminhao", "caminhoes", 3],
  ] as const)("maps %s to the BrasilAPI type path", async (type, path, apiType) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      response({ ...fiatMobiResponse, tipoVeiculo: apiType }),
    );

    await getBrasilApiVehicleDetails(type, "21", "7540", "2020-5", fetcher);

    expect(fetcher.mock.calls[0]?.[0]).toBe(
      `https://brasilapi.com.br/api/fipe/detalhes/v1/${path}/21/7540/2020-5`,
    );
  });

  it("rejects malformed, failed, and unavailable responses", async () => {
    await expect(
      getBrasilApiVehicleDetails(
        "carro",
        "21",
        "7540",
        "2020-5",
        vi.fn().mockResolvedValue(response({})),
      ),
    ).rejects.toMatchObject({ kind: "invalid_response" });

    await expect(
      getBrasilApiVehicleDetails(
        "carro",
        "21",
        "7540",
        "2020-5",
        vi.fn().mockResolvedValue(response({}, 503)),
      ),
    ).rejects.toMatchObject({ kind: "http", status: 503 });

    await expect(
      getBrasilApiVehicleDetails(
        "carro",
        "21",
        "7540",
        "2020-5",
        vi.fn().mockRejectedValue(new Error("network down")),
      ),
    ).rejects.toMatchObject({ kind: "network" });
  });
});
