import { describe, expect, it } from "vitest";
import { negotiationSchema } from "../../src/features/negociacoes/negotiation-schema";

const validInput = {
  clientName: "  Ana Silva  ",
  clientPhone: "(11) 99999-1234",
  clientEmail: "",
  vehiclePlate: "",
  vehicleType: "carro",
  vehicleBrand: "Honda",
  vehicleModel: "Civic",
  vehicleYear: "2022",
  circulationState: "sp",
};

describe("negotiationSchema", () => {
  it("normalizes the client, year, and circulation state", () => {
    expect(negotiationSchema.parse(validInput)).toMatchObject({
      clientName: "Ana Silva",
      vehicleYear: 2022,
      circulationState: "SP",
    });
  });

  it("allows an omitted vehicle year", () => {
    expect(
      negotiationSchema.parse({ ...validInput, vehicleYear: "" }).vehicleYear,
    ).toBeNull();
  });

  it("rejects invalid contact data and malformed UF/year", () => {
    const result = negotiationSchema.safeParse({
      ...validInput,
      clientPhone: "123",
      clientEmail: "not-an-email",
      circulationState: "Sao Paulo",
      vehicleYear: "20x2",
    });

    expect(result.success).toBe(false);
  });

  it("requires client and vehicle details", () => {
    const result = negotiationSchema.safeParse({
      ...validInput,
      clientName: "",
      vehicleBrand: " ",
      vehicleModel: "",
    });

    expect(result.success).toBe(false);
  });
});
