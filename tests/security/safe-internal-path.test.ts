import { describe, expect, it } from "vitest";

import { getSafeInternalPath } from "../../src/lib/safe-internal-path";

describe("redirecionamento interno", () => {
    it("preserva caminhos locais com query e fragmento", () => {
        expect(getSafeInternalPath("/negociacoes?status=novo#lista")).toBe(
            "/negociacoes?status=novo#lista",
        );
    });

    it.each(["//example.com", "/\\example.com", "https://example.com"])(
        "usa o destino padrão para uma URL externa: %s",
        (value) => {
            expect(getSafeInternalPath(value)).toBe("/inicio");
        },
    );

    it("usa o destino padrão quando o valor não é um caminho absoluto", () => {
        expect(getSafeInternalPath("inicio")).toBe("/inicio");
        expect(getSafeInternalPath(null)).toBe("/inicio");
    });
});
