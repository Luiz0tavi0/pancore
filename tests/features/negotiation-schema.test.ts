import { describe, expect, it } from "vitest";
import { negotiationSchema } from "../../src/features/negociacoes/negotiation-schema";

const validInput = {
  existingClientId: "",
  clientName: "  Ana Silva  ",
  clientPhone: "(11) 99999-1234",
  clientEmail: "",
  existingVehicleId: "",
  vehiclePlate: "",
  vehicleType: "carro",
  vehicleBrand: "Honda",
  vehicleModel: "Civic",
  vehicleYear: "2022",
  circulationState: "sp",
  fipeValue: "77.829,00",
  fipeOrigin: "manual",
  fipeProvider: "manual",
  fipeCode: "",
  fipeReferenceCode: "",
  fipeReferenceMonth: "",
  fipeType: "",
  fipeBrandCode: "",
  fipeModelCode: "",
  fipeYearCode: "",
};

describe("negotiationSchema", () => {
  it("normalizes client, year, UF, and manual FIPE value", () => {
    expect(negotiationSchema.parse(validInput)).toMatchObject({
      clientName: "Ana Silva",
      vehicleYear: 2022,
      circulationState: "SP",
      fipeValue: 7_782_900,
    });
  });

  it("allows an omitted vehicle year", () => {
    expect(
      negotiationSchema.parse({ ...validInput, vehicleYear: "" }).vehicleYear,
    ).toBeNull();
  });

  it("accepts existing customer and vehicle records without new-record fields", () => {
    expect(
      negotiationSchema.parse({
        ...validInput,
        existingClientId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        clientName: "",
        clientPhone: "",
        existingVehicleId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        vehiclePlate: "",
        vehicleType: "",
        vehicleBrand: "",
        vehicleModel: "",
        vehicleYear: "",
      }),
    ).toMatchObject({
      existingClientId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      existingVehicleId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      fipeValue: 7_782_900,
    });
  });

  it("accepts mixed existing and new customer/vehicle combinations", () => {
    const existingClient = negotiationSchema.safeParse({
      ...validInput,
      existingClientId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      clientName: "",
      clientPhone: "",
    });
    const existingVehicle = negotiationSchema.safeParse({
      ...validInput,
      existingVehicleId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      vehiclePlate: "",
      vehicleType: "",
      vehicleBrand: "",
      vehicleModel: "",
      vehicleYear: "",
    });

    expect(existingClient.success).toBe(true);
    expect(existingVehicle.success).toBe(true);
  });

  it("rejects conflicting existing IDs and new-record data", () => {
    const result = negotiationSchema.safeParse({
      ...validInput,
      existingClientId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      clientName: "Conflicting name",
    });

    expect(result.success).toBe(false);
  });

  it.each(["parallelum", "brasilapi"] as const)(
    "accepts complete FIPE metadata from %s",
    (fipeProvider) => {
      const result = negotiationSchema.safeParse({
        ...validInput,
        fipeOrigin: "api",
        fipeProvider,
        fipeCode: "060001-6",
        fipeReferenceCode: "340",
        fipeReferenceMonth: "dezembro/2026",
        fipeType: "carro",
        fipeBrandCode: "2",
        fipeModelCode: "4",
        fipeYearCode: "2007-3",
      });

      expect(result.success).toBe(true);
    },
  );

  it("rejects invalid contact data, money, and malformed UF/year", () => {
    const result = negotiationSchema.safeParse({
      ...validInput,
      clientPhone: "123",
      clientEmail: "not-an-email",
      circulationState: "Sao Paulo",
      vehicleYear: "20x2",
      fipeValue: "R$ 77,829.999",
    });

    expect(result.success).toBe(false);
  });
});
