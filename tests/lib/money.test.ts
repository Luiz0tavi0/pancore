import { describe, expect, it } from "vitest";
import {
  formatMoneyFromCents,
  parseBrazilianMoneyToCents,
} from "../../src/lib/money";

describe("Brazilian currency helpers", () => {
  it.each([
    ["R$ 77.829,00", 7_782_900],
    ["11.335,4", 1_133_540],
    ["0,01", 1],
    ["120", 12_000],
  ])("converts %s to integer cents", (value, expected) => {
    expect(parseBrazilianMoneyToCents(value)).toBe(expected);
  });

  it.each(["", "R$ 1.23", "1,234", "1.0000,00", "1,,00"])(
    "rejects malformed or incomplete value %s",
    (value) => {
      expect(parseBrazilianMoneyToCents(value)).toBeNull();
    },
  );

  it("formats cents for display", () => {
    expect(formatMoneyFromCents(7_782_900)).toBe("R$ 77.829,00");
  });
});
