import { z } from "zod";

const currentYear = new Date().getFullYear();

export const negotiationSchema = z.object({
  clientName: z.string().trim().min(1, "Informe o nome do cliente.").max(200),
  clientPhone: z
    .string()
    .trim()
    .min(8, "Informe um celular válido.")
    .max(30, "O celular informado é muito longo."),
  clientEmail: z
    .string()
    .trim()
    .email("Informe um e-mail válido.")
    .or(z.literal("")),
  vehiclePlate: z.string().trim().max(10, "A placa informada é muito longa."),
  vehicleType: z.enum(["carro", "moto", "caminhao"], {
    error: "Selecione o tipo de veículo.",
  }),
  vehicleBrand: z.string().trim().min(1, "Informe a marca do veículo.").max(120),
  vehicleModel: z.string().trim().min(1, "Informe o modelo do veículo.").max(160),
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
});

export type NegotiationFormInput = z.infer<typeof negotiationSchema>;
