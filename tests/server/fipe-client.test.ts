import { describe, expect, it, vi } from "vitest";
import {
  FipeProviderError,
  getFipeBrands,
  getFipeModels,
  getFipeReferences,
  getFipeVehicleDetails,
  getFipeYears,
} from "../../src/server/providers/fipe/parallelum-client";

function response(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => data,
  } as Response;
}

describe("Parallelum FIPE client", () => {
  it("parses references and calls the correct catalog endpoints for all vehicle types", async () => {
    const fetcher = vi.fn<typeof fetch>();
    fetcher.mockResolvedValueOnce(
      response([{ code: "340", month: "dezembro/2026" }]),
    );
    fetcher.mockResolvedValue(
      response([{ code: "2", name: "Marca de teste" }]),
    );

    await expect(getFipeReferences(fetcher)).resolves.toEqual([
      { code: "340", month: "dezembro/2026" },
    ]);

    await getFipeBrands("carro", "340", fetcher);
    await getFipeBrands("moto", "340", fetcher);
    await getFipeBrands("caminhao", "340", fetcher);

    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      "https://fipe.parallelum.com.br/api/v2/references",
      "https://fipe.parallelum.com.br/api/v2/cars/brands?reference=340",
      "https://fipe.parallelum.com.br/api/v2/motorcycles/brands?reference=340",
      "https://fipe.parallelum.com.br/api/v2/trucks/brands?reference=340",
    ]);
  });

  it("queries models, years, and details using the selected reference", async () => {
    const fetcher = vi.fn<typeof fetch>();
    fetcher
      .mockResolvedValueOnce(response([{ code: "4", name: "Modelo" }]))
      .mockResolvedValueOnce(response([{ code: "2007-3", name: "2007 Diesel" }]))
      .mockResolvedValueOnce(
        response({
          vehicleType: 1,
          price: "R$ 52.278,00",
          brand: "Marca",
          model: "Modelo",
          modelYear: 2007,
          fuel: "Diesel",
          codeFipe: "060001-6",
          referenceMonth: "dezembro de 2026",
          fuelAcronym: "D",
        }),
      );

    await getFipeModels("carro", "2", "340", fetcher);
    await getFipeYears("carro", "2", "4", "340", fetcher);
    await expect(
      getFipeVehicleDetails("carro", "2", "4", "2007-3", "340", fetcher),
    ).resolves.toMatchObject({
      codeFipe: "060001-6",
      valueInCents: 5_227_800,
      modelYear: 2007,
    });

    expect(fetcher.mock.calls.map(([url]) => url)).toEqual([
      "https://fipe.parallelum.com.br/api/v2/cars/brands/2/models?reference=340",
      "https://fipe.parallelum.com.br/api/v2/cars/brands/2/models/4/years?reference=340",
      "https://fipe.parallelum.com.br/api/v2/cars/brands/2/models/4/years/2007-3?reference=340",
    ]);
    expect(fetcher.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
  });

  it("rejects invalid payloads, HTTP errors, and unavailable providers", async () => {
    await expect(
      getFipeBrands("carro", "340", vi.fn().mockResolvedValue(response({}))),
    ).rejects.toMatchObject({
      name: "FipeProviderError",
      kind: "invalid_response",
    });
    await expect(
      getFipeBrands(
        "carro",
        "340",
        vi.fn().mockResolvedValue(response({}, 503)),
      ),
    ).rejects.toMatchObject({ kind: "http" });
    await expect(
      getFipeBrands("carro", "340", vi.fn().mockRejectedValue(new Error("timeout"))),
    ).rejects.toBeInstanceOf(FipeProviderError);
  });

  it.each([
    ["moto", 2],
    ["caminhao", 3],
  ] as const)("validates vehicle type %s in detail response", async (type, apiType) => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      response({
        vehicleType: apiType,
        price: "R$ 1.485,00",
        brand: "Marca",
        model: "Modelo",
        modelYear: 2022,
        fuel: "Gasolina",
        codeFipe: "123",
        referenceMonth: "dezembro de 2026",
        fuelAcronym: "G",
      }),
    );
    await expect(
      getFipeVehicleDetails(type, "1", "2", "2022-1", "340", fetcher),
    ).resolves.toMatchObject({ valueInCents: 148_500 });
  });

  it("rejects a detail response for a different vehicle type", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      response({
        vehicleType: 2,
        price: "R$ 1.485,00",
        brand: "Marca",
        model: "Modelo",
        modelYear: 2022,
        fuel: "Gasolina",
        codeFipe: "123",
        referenceMonth: "dezembro de 2026",
        fuelAcronym: "G",
      }),
    );
    await expect(
      getFipeVehicleDetails("carro", "1", "2", "2022-1", "340", fetcher),
    ).rejects.toMatchObject({ kind: "invalid_response" });
  });
});
