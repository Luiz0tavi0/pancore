import { z } from "zod";
import { vehicleTypeSchema } from "./negotiation-schema";

export const clientSearchResultSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  phone: z.string(),
  email: z.string().nullable(),
});

export const vehicleSearchResultSchema = z.object({
  id: z.string().uuid(),
  type: vehicleTypeSchema,
  plate: z.string().nullable(),
  brand: z.string(),
  model: z.string(),
  modelYear: z.number().int().nullable(),
});

export const fipeItemSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
});

export const fipeReferenceSchema = z.object({
  code: z.string().min(1),
  month: z.string().min(1),
});

export const fipeDetailsSchema = z.object({
  brand: z.string(),
  model: z.string(),
  modelYear: z.number().int(),
  fuel: z.string(),
  fuelAcronym: z.string(),
  codeFipe: z.string(),
  referenceMonth: z.string(),
  valueInCents: z.number().int().nonnegative().safe(),
  provider: z.enum(["parallelum", "brasilapi"]),
});

export type ClientSearchResult = z.infer<typeof clientSearchResultSchema>;
export type VehicleSearchResult = z.infer<typeof vehicleSearchResultSchema>;
export type FipeItemResult = z.infer<typeof fipeItemSchema>;
export type FipeReferenceResult = z.infer<typeof fipeReferenceSchema>;
export type FipeDetailsResult = z.infer<typeof fipeDetailsSchema>;
