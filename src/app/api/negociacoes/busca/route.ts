import { NextResponse } from "next/server";
import { z } from "zod";
import { loadCurrentProfile } from "@/server/services/current-user";
import {
  searchClients,
  searchVehicles,
} from "@/server/repositories/negotiation-records";

const searchQuerySchema = z.object({
  tipo: z.enum(["cliente", "veiculo"]),
  q: z.string().trim().min(2).max(100),
});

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

  const parsed = searchQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams.entries()),
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Informe ao menos dois caracteres para pesquisar." },
      { status: 400 },
    );
  }

  try {
    const results =
      parsed.data.tipo === "cliente"
        ? await searchClients(profileResult.userId, parsed.data.q)
        : await searchVehicles(profileResult.userId, parsed.data.q);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { error: "Não foi possível concluir a busca. Tente novamente." },
      { status: 500 },
    );
  }
}
