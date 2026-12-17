import { commercialDataFixture } from "../fixtures/commercial-data.fixture";
import type { CommercialData } from "../../src/features/cotacoes/engine/types";

export const syntheticAdditionalIds = {
  free: "synthetic_free",
  conflict: "synthetic_conflict",
  compatible: "synthetic_compatible",
  notOffered: "synthetic_not_offered",
} as const;

export function createAdditionalConflictsFixture(): CommercialData {
  const data = structuredClone(commercialDataFixture);
  const { free, conflict, compatible, notOffered } = syntheticAdditionalIds;

  data.adicionais.push(
    { id: free, nome: "Gratuito", preco_centavos: 0, conflita_com: [conflict] },
    { id: conflict, nome: "Conflitante", preco_centavos: 1234, conflita_com: [free] },
    { id: compatible, nome: "Compatível", preco_centavos: 456, conflita_com: [] },
    { id: notOffered, nome: "Não oferecido", preco_centavos: 999, conflita_com: [free] },
  );

  const essential = data.planos.find((plan) => plan.id === "essencial");
  const principal = data.planos.find((plan) => plan.id === "principal");
  if (!essential || !principal) throw new Error("Planos necessários para a fixture não encontrados.");

  essential.composicao.sudeste.adicionais.push(
    { adicional: free, preco_centavos: 0 },
    { adicional: conflict, preco_centavos: 1234 },
    { adicional: compatible, preco_centavos: 456 },
  );
  principal.composicao.sudeste.adicionais.push({ adicional: conflict, preco_centavos: 1234 });
  return data;
}
