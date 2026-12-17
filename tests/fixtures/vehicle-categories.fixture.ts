/**
 * Dados artificiais para testar a identificação de categoria.
 *
 * Não representam regras comerciais adicionais.
 * Servem para testar as regras de prioridade já existentes:
 *
 * 1. Versão exata vence família.
 * 2. Família mais longa vence família mais curta.
 * 3. Menor valor de desempate vence.
 */

export const vehicleCategoryFixture = {
    categorias: [
        {
            id: "carro",
            nome: "Carro",
            tipo_veiculo: "carro",
            desempate: 4,
        },
        {
            id: "importado",
            nome: "Importado",
            tipo_veiculo: "carro",
            desempate: 3,
        },
        {
            id: "caminhonete_especial",
            nome: "Caminhonete e Especial",
            tipo_veiculo: "carro",
            desempate: 1,
        },
        {
            id: "van",
            nome: "Van",
            tipo_veiculo: "carro",
            desempate: 2,
        },
    ],

    lista: {
        carro: [
            {
                marca: "MARCA TESTE",
                ano_minimo: null,
                familias: ["MODELO"],
                versoes: ["MODELO VERSAO EXATA"],
            },
        ],

        importado: [
            {
                marca: "MARCA TESTE",
                ano_minimo: null,
                familias: ["MODELO"],
                versoes: [],
            },
        ],

        caminhonete_especial: [
            {
                marca: "MARCA TESTE",
                ano_minimo: null,
                familias: ["MODELO ESPECIAL"],
                versoes: [],
            },
        ],

        van: [
            {
                marca: "MARCA TESTE",
                ano_minimo: null,
                familias: ["MODELO"],
                versoes: [],
            },
        ],
    },

    casos: [
        {
            nome: "Versão exata vence família",
            marca: "MARCA TESTE",
            modelo: "MODELO VERSAO EXATA",
            categoria_esperada: "carro",
        },
        {
            nome: "Família mais longa vence",
            marca: "MARCA TESTE",
            modelo: "MODELO ESPECIAL VERSAO",
            categoria_esperada: "caminhonete_especial",
        },
        {
            nome: "Desempate pela menor ordem",
            marca: "MARCA TESTE",
            modelo: "MODELO OUTRA VERSAO",
            categoria_esperada: "caminhonete_especial",
        },
    ],
} as const;