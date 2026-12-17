import { commercialDataFixture } from "../fixtures/commercial-data.fixture";
import type { CommercialData } from "../../src/features/cotacoes/engine/types";

/**
 * Cria uma cópia dos dados comerciais com um conflito artificial.
 *
 * R21: dois adicionais conflitantes não podem ser marcados
 * juntos no mesmo plano.
 *
 * Os dados originais permanecem intactos.
 */
export function createAdditionalConflictsFixture(): CommercialData {
    const data = structuredClone(commercialDataFixture);

    const additional15 = data.adicionais.find(
        (item) => item.id === "carro_reserva_mais_15_dias",
    );

    const additional30 = data.adicionais.find(
        (item) => item.id === "carro_reserva_mais_30_dias",
    );

    if (!additional15 || !additional30) {
        throw new Error("Adicionais necessários para a fixture não encontrados.");
    }

    additional15.conflita_com = [additional30.id];
    additional30.conflita_com = [additional15.id];

    return data;
}

export const conflictingAdditionalIds = [
    "carro_reserva_mais_15_dias",
    "carro_reserva_mais_30_dias",
] as const;