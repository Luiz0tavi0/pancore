import { NextResponse } from "next/server";
import { z } from "zod";
import { vehicleTypeSchema } from "@/features/negociacoes/negotiation-schema";
import { loadCurrentProfile } from "@/server/services/current-user";
import {
  getCachedFipeBrands,
  getCachedFipeModels,
  getCachedFipeReferences,
  getCachedFipeVehicleDetails,
  getCachedFipeYears,
} from "@/server/providers/fipe/cache";

const querySchema = z.discriminatedUnion("resource", [
  z.object({ resource: z.literal("references") }),
  z.object({
    resource: z.literal("brands"),
    type: vehicleTypeSchema,
    reference: z.string().regex(/^\d{1,8}$/),
  }),
  z.object({
    resource: z.literal("models"),
    type: vehicleTypeSchema,
    brand: z.string().regex(/^\d{1,8}$/),
    reference: z.string().regex(/^\d{1,8}$/),
  }),
  z.object({
    resource: z.literal("years"),
    type: vehicleTypeSchema,
    brand: z.string().regex(/^\d{1,8}$/),
    model: z.string().regex(/^\d{1,8}$/),
    reference: z.string().regex(/^\d{1,8}$/),
  }),
  z.object({
    resource: z.literal("details"),
    type: vehicleTypeSchema,
    brand: z.string().regex(/^\d{1,8}$/),
    model: z.string().regex(/^\d{1,8}$/),
    year: z.string().regex(/^\d{1,5}-\d{1,4}$/),
    reference: z.string().regex(/^\d{1,8}$/),
    referenceMonth: z.string().min(1).max(40),
  }),
]);

export async function GET(request: Request) {
  const profileResult = await loadCurrentProfile();
  if (profileResult.status === "unauthenticated") {
    return NextResponse.json({ error: "Acesse sua conta para continuar." }, { status: 401 });
  }
  if (profileResult.status !== "ready") {
    return NextResponse.json(
      { error: "Não foi possível validar seu acesso." },
      { status: 503 },
    );
  }

  const params = Object.fromEntries(new URL(request.url).searchParams.entries());
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "A consulta FIPE contém opções inválidas." },
      { status: 400 },
    );
  }

  try {
    const query = parsed.data;
    switch (query.resource) {
      case "references":
        return NextResponse.json(await getCachedFipeReferences());
      case "brands":
        return NextResponse.json(
          await getCachedFipeBrands(query.type, query.reference),
        );
      case "models":
        return NextResponse.json(
          await getCachedFipeModels(
            query.type,
            query.brand,
            query.reference,
          ),
        );
      case "years":
        return NextResponse.json(
          await getCachedFipeYears(
            query.type,
            query.brand,
            query.model,
            query.reference,
          ),
        );
      case "details":
        return NextResponse.json(
          await getCachedFipeVehicleDetails(
            query.type,
            query.brand,
            query.model,
            query.year,
            query.reference,
            query.referenceMonth,
          ),
        );
    }
  } catch {
    console.error("[FIPE] External lookup failed.");
    return NextResponse.json(
      {
        error:
          "Não foi possível consultar a FIPE agora. Você pode preencher os dados manualmente.",
      },
      { status: 503 },
    );
  }
}
