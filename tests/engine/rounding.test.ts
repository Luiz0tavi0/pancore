
import { describe, expect, it } from "vitest";

import { roundHalfUp } from "../../src/features/cotacoes/engine";

describe("arredondamento monetário", () => {
    it("mantém resultado exato, sem fração", () => {
        expect(roundHalfUp(1_000, 100)).toBe(10);
    });

    it("arredonda fração menor que meio centavo para baixo", () => {
        expect(roundHalfUp(1_049, 100)).toBe(10);
    });

    it("arredonda exatamente meio centavo para cima", () => {
        expect(roundHalfUp(1_050, 100)).toBe(11);
    });

    it("arredonda fração maior que meio centavo para cima", () => {
        expect(roundHalfUp(1_051, 100)).toBe(11);
    });

    it("arredonda participação percentual sem ponto flutuante", () => {
        expect(roundHalfUp(2_580_150 * 700, 10_000)).toBe(180_611);
    });

    it("arredonda cupom conforme o exemplo oficial", () => {
        expect(roundHalfUp(26_467 * 90, 100)).toBe(23_820);
    });

    it("não perde precisão no limite de inteiros seguros", () => {
        expect(roundHalfUp(Number.MAX_SAFE_INTEGER, 1)).toBe(
            Number.MAX_SAFE_INTEGER,
        );
    });

    it("rejeita numerador negativo", () => {
        expect(() => roundHalfUp(-1, 100)).toThrow();
    });

    it("rejeita divisor zero", () => {
        expect(() => roundHalfUp(100, 0)).toThrow();
    });

    it("rejeita divisor negativo", () => {
        expect(() => roundHalfUp(100, -1)).toThrow();
    });

    it("rejeita números que não são inteiros seguros", () => {
        expect(() => roundHalfUp(1.5, 100)).toThrow();
        expect(() => roundHalfUp(Number.MAX_SAFE_INTEGER + 1, 1)).toThrow();
    });

    it("rejeita resultado acima do limite de inteiro seguro", () => {
        expect(() => roundHalfUp(Number.MAX_SAFE_INTEGER, 0.5)).toThrow();
    });
});
