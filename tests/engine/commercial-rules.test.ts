import { commercialDataFixture as data } from "../fixtures/commercial-data.fixture";
import { describe, expect, it } from "vitest";

import {
    calculateQuote,
    validateCommercialData,
} from "../../src/features/cotacoes/engine";

import type {
    CommercialData,
    QuoteInput,
} from "../../src/features/cotacoes/engine/types";


const baseInput: QuoteInput = {
    data: "2026-12-14",
    base: "ligados-internos",
    uf: "SP",
    tipo: "carro",
    marca: "Hyundai",
    modelo: "Creta Attitude 1.6 16V Flex Aut.",
    ano_modelo: 2018,
    valor_fipe_centavos: 7_782_900,
};

describe("validação da configuração comercial", () => {
    it("aceita o pacote oficial sem inconsistências estruturais", () => {
        expect(validateCommercialData(data)).toEqual([]);
    });

    it("identifica regional inexistente referenciada por uma base", () => {
        const invalid = structuredClone(data);

        invalid.bases[0].regionais.push("regional_inexistente");

        const issues = validateCommercialData(invalid);

        expect(
            issues.some((issue) =>
                issue.message.includes("Regional inexistente"),
            ),
        ).toBe(true);
    });

    it("identifica preço negativo em adicional", () => {
        const invalid = structuredClone(data);

        invalid.adicionais[0].preco_centavos = -1;

        const issues = validateCommercialData(invalid);

        expect(
            issues.some((issue) =>
                issue.message.includes("Preço deve ser inteiro seguro"),
            ),
        ).toBe(true);
    });

    it("identifica faixas sobrepostas", () => {
        const invalid = structuredClone(data);

        const table = invalid.tabelas[0];
        const firstRange = table.faixas[0];

        table.faixas.push({
            ...structuredClone(firstRange),
            fipe_de_centavos: firstRange.fipe_de_centavos,
            fipe_ate_centavos: firstRange.fipe_ate_centavos,
        });

        const issues = validateCommercialData(invalid);

        expect(
            issues.some((issue) =>
                issue.message.includes("Faixas sobrepostas"),
            ),
        ).toBe(true);
    });
});

describe("regras comerciais", () => {
    it("exige UF quando a base atende mais de uma regional", () => {
        const result = calculateQuote(
            {
                ...baseInput,
                uf: null,
                base: "ligados-externos-geral",
            },
            data,
        );

        expect(result).toMatchObject({
            status: "erro",
            codigo: "uf_obrigatoria",
        });
    });

    // it("rejeita UF que não pertence à regional atendida pela base", () => {
    //     const result = calculateQuote(
    //         {
    //             ...baseInput,
    //             uf: "RS",
    //         },
    //         data,
    //     );

    //     expect(result).toMatchObject({
    //         status: "erro",
    //         codigo: "regional_fora_da_base",
    //     });
    // });
    it("rejeita UF que não pertence à regional atendida pela base", () => {
        const dataWithRestrictedBase: CommercialData = {
            ...data,
            bases: data.bases.map((base) =>
                base.id === "ligados-externos-geral"
                    ? {
                        ...base,
                        regionais: base.regionais.filter(
                            (regional) => regional !== "sul",
                        ),
                    }
                    : base,
            ),
        };

        const result = calculateQuote(
            {
                ...baseInput,
                base: "ligados-externos-geral",
                uf: "RS",
            },
            dataWithRestrictedBase,
        );

        expect(result).toMatchObject({
            status: "erro",
            codigo: "regional_fora_da_base",
        });
    });
    it("retorna erro quando a base não existe", () => {
        const result = calculateQuote(
            {
                ...baseInput,
                base: "base_inexistente",
            },
            data,
        );

        expect(result).toMatchObject({
            status: "erro",
            codigo: "base_inexistente",
        });
    });

    it("seleciona uma tabela vigente para a data informada", () => {
        const result = calculateQuote(baseInput, data);

        expect(result).toMatchObject({
            status: "ok",
            regional: "sudeste",
            tabela: "sudeste-2026-09-30",
        });
    });

    it("não permite selecionar plano indisponível para a faixa", () => {
        const result = calculateQuote(
            {
                ...baseInput,
                plano: "motocicleta",
            },
            data,
        );

        expect(result).toMatchObject({
            status: "erro",
            codigo: "plano_indisponivel",
        });
    });

    it("mantém a adesão original quando nenhum valor negociado é informado", () => {
        const result = calculateQuote(baseInput, data);

        expect(result).toMatchObject({
            status: "ok",
            adesao_original_centavos: 24_999,
            adesao_final_centavos: 24_999,
        });
    });

    it("permite negociar adesão igual a zero por plano", () => {
        const result = calculateQuote(
            {
                ...baseInput,
                plano: "essencial",
                adesoes: {
                    essencial: 0,
                },
            },
            data,
        );

        expect(result).toMatchObject({
            status: "ok",
            adesao_original_centavos: 24_999,
            adesao_final_centavos: 0,
        });
    });

    it("não altera adesão ao aplicar cupom", () => {
        const withoutCoupon = calculateQuote(baseInput, data);
        const withCoupon = calculateQuote(
            {
                ...baseInput,
                cupom_pct: 10,
            },
            data,
        );

        expect(withoutCoupon.status).toBe("ok");
        expect(withCoupon.status).toBe("ok");

        if (withoutCoupon.status === "ok" && withCoupon.status === "ok") {
            expect(withCoupon.adesao_original_centavos).toBe(
                withoutCoupon.adesao_original_centavos,
            );

            expect(withCoupon.adesao_final_centavos).toBe(
                withoutCoupon.adesao_final_centavos,
            );
        }
    });

    it("não permite cupom fora dos percentuais autorizados", () => {
        const result = calculateQuote(
            {
                ...baseInput,
                cupom_pct: 12,
            },
            data,
        );

        expect(result).toMatchObject({
            status: "erro",
            codigo: "entrada_invalida",
        });
    });
});
