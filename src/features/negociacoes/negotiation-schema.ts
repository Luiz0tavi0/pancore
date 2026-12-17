import { z } from "zod";
import { parseBrazilianMoneyToCents } from "../../lib/money";

export const vehicleTypeSchema = z.enum(["carro", "moto", "caminhao"]);

const currentYear = new Date().getFullYear();

const optionalText = (max: number) =>
  z.string().trim().max(max).optional().default("");

export const negotiationSchema = z
  .object({
    existingClientId: z.string().uuid().or(z.literal("")),
    clientName: optionalText(200),
    clientPhone: optionalText(30),
    clientEmail: z.string().trim().email().or(z.literal("")).optional().default(""),
    existingVehicleId: z.string().uuid().or(z.literal("")),
    vehiclePlate: optionalText(10),
    vehicleType: vehicleTypeSchema.or(z.literal("")),
    vehicleBrand: optionalText(120),
    vehicleModel: optionalText(160),
    vehicleYear: z
      .string()
      .trim()
      .regex(/^\d{0,4}$/, "Informe o ano com quatro dígitos.")
      .transform((value) => (value ? Number(value) : null))
      .refine(
        (value) => value === null || (value >= 1886 && value <= currentYear + 1),
        "Informe um ano de fabricação válido.",
      ),
    circulationState: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2}$/, "Selecione uma UF válida."),
    fipeValue: z
      .string()
      .trim()
      .min(1, "Informe o valor FIPE.")
      .max(32, "O valor informado é muito longo.")
      .transform((value, context) => {
        const cents = parseBrazilianMoneyToCents(value);
        if (cents === null || cents <= 0) {
          context.addIssue({
            code: "custom",
            message: "Informe um valor em reais válido.",
          });
          return z.NEVER;
        }
        return cents;
      }),
    fipeOrigin: z.enum(["api", "manual"]),
    fipeProvider: z.enum(["parallelum", "brasilapi", "manual"]),
    fipeCode: optionalText(32),
    fipeReferenceCode: optionalText(16),
    fipeReferenceMonth: optionalText(40),
    fipeType: vehicleTypeSchema.or(z.literal("")),
    fipeBrandCode: optionalText(32),
    fipeModelCode: optionalText(32),
    fipeYearCode: optionalText(32),
  })
  .superRefine((data, context) => {
    if (data.existingClientId) {
      if (data.clientName || data.clientPhone || data.clientEmail) {
        context.addIssue({
          code: "custom",
          message: "Selecione um cliente ou informe os dados de um novo cliente.",
          path: ["existingClientId"],
        });
      }
    } else {
      if (!data.clientName) {
        context.addIssue({
          code: "custom",
          message: "Informe o nome do cliente.",
          path: ["clientName"],
        });
      }
      if (data.clientPhone.length < 8) {
        context.addIssue({
          code: "custom",
          message: "Informe um celular válido.",
          path: ["clientPhone"],
        });
      }
    }

    if (data.existingVehicleId) {
      if (
        data.vehiclePlate ||
        data.vehicleType ||
        data.vehicleBrand ||
        data.vehicleModel ||
        data.vehicleYear !== null
      ) {
        context.addIssue({
          code: "custom",
          message: "Selecione um veículo ou informe os dados de um novo veículo.",
          path: ["existingVehicleId"],
        });
      }
      if (data.fipeOrigin === "api") {
        context.addIssue({
          code: "custom",
          message:
            "Para usar os dados FIPE, cadastre o veículo com os dados consultados.",
          path: ["fipeOrigin"],
        });
      }
    } else {
      if (!data.vehicleType) {
        context.addIssue({
          code: "custom",
          message: "Selecione o tipo de veículo.",
          path: ["vehicleType"],
        });
      }
      if (!data.vehicleBrand) {
        context.addIssue({
          code: "custom",
          message: "Informe a marca do veículo.",
          path: ["vehicleBrand"],
        });
      }
      if (!data.vehicleModel) {
        context.addIssue({
          code: "custom",
          message: "Informe o modelo do veículo.",
          path: ["vehicleModel"],
        });
      }
    }

    if (data.fipeOrigin === "api") {
      if (
        data.fipeProvider === "manual" ||
        data.fipeType === "" ||
        data.vehicleType !== data.fipeType ||
        !data.fipeCode ||
        !data.fipeReferenceCode ||
        !data.fipeReferenceMonth ||
        !data.fipeBrandCode ||
        !data.fipeModelCode ||
        !data.fipeYearCode
      ) {
        context.addIssue({
          code: "custom",
          message: "Atualize os dados da consulta FIPE antes de continuar.",
          path: ["fipeOrigin"],
        });
      }
    } else if (data.fipeProvider !== "manual") {
      context.addIssue({
        code: "custom",
        message: "A origem do valor FIPE é inválida.",
        path: ["fipeProvider"],
      });
    }
  });

export type NegotiationFormInput = z.input<typeof negotiationSchema>;
export type NegotiationFormData = z.output<typeof negotiationSchema>;
