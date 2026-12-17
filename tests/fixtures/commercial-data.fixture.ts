import commercialData from "../../docs/requisitos/dados.json";

import type { CommercialData } from "../../src/features/cotacoes/engine/types";

export const commercialDataFixture =
    commercialData as unknown as CommercialData;

export const officialCases = commercialData.casos_de_conferencia.casos;