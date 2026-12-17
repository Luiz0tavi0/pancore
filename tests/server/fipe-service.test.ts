import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  parallelum: vi.fn(),
  brasilapi: vi.fn(),
}));

vi.mock("../../src/server/providers/fipe/parallelum-client", () => ({
  getFipeVehicleDetails: mocks.parallelum,
}));
vi.mock("../../src/server/providers/fipe/brasilapi-client", () => ({
  getBrasilApiVehicleDetails: mocks.brasilapi,
}));

import { FipeProviderError } from "../../src/server/providers/fipe/errors";
import {
  normalizeFipeReferenceMonth,
  resolveFipeVehicleDetails,
} from "../../src/server/providers/fipe/service";

const details = {
  brand: "Fiat",
  model: "MOBI LIKE 1.0 Fire Flex 5p.",
  modelYear: 2020,
  fuel: "Flex",
  fuelAcronym: "F",
  codeFipe: "001461-3",
  referenceMonth: "dezembro de 2026",
  valueInCents: 4_465_600,
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.parallelum.mockResolvedValue(details);
  mocks.brasilapi.mockResolvedValue(details);
});

describe("FIPE provider selection", () => {
  it("uses BrasilAPI after a Parallelum failure and returns the chosen provider", async () => {
    mocks.parallelum.mockRejectedValue(
      new FipeProviderError("unavailable", "http", 503),
    );

    await expect(
      resolveFipeVehicleDetails(
        "carro",
        "21",
        "7540",
        "2020-5",
        "340",
        "dezembro/2026",
      ),
    ).resolves.toMatchObject({
      provider: "brasilapi",
      valueInCents: 4_465_600,
    });
    expect(mocks.brasilapi).toHaveBeenCalledWith(
      "carro",
      "21",
      "7540",
      "2020-5",
    );
  });

  it("rejects fallback prices from a different reference month", async () => {
    mocks.parallelum.mockRejectedValue(
      new FipeProviderError("unavailable", "http", 503),
    );
    mocks.brasilapi.mockResolvedValue({
      ...details,
      referenceMonth: "novembro de 2026",
    });

    await expect(
      resolveFipeVehicleDetails(
        "carro",
        "21",
        "7540",
        "2020-5",
        "340",
        "dezembro/2026",
      ),
    ).rejects.toMatchObject({ kind: "invalid_response" });
  });

  it("can revalidate a saved source without silently switching providers", async () => {
    mocks.parallelum.mockRejectedValue(
      new FipeProviderError("unavailable", "http", 503),
    );

    await expect(
      resolveFipeVehicleDetails(
        "carro",
        "21",
        "7540",
        "2020-5",
        "340",
        "dezembro/2026",
        "parallelum",
      ),
    ).rejects.toMatchObject({ kind: "http" });
    expect(mocks.brasilapi).not.toHaveBeenCalled();
  });

  it("normalizes month names from both providers for exact reference comparison", () => {
    expect(normalizeFipeReferenceMonth("dezembro/2026")).toBe(
      normalizeFipeReferenceMonth("dezembro de 2026"),
    );
  });
});
