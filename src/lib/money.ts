export function parseBrazilianMoneyToCents(value: string): number | null {
  const normalized = value
    .trim()
    .replace(/^R\$\s*/i, "")
    .replace(/\s/g, "");

  if (!normalized || normalized.length > 32) return null;

  const validFormat =
    /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test(normalized);
  if (!validFormat) return null;

  const [wholePart, fractionPart = ""] = normalized.split(",");
  const wholeValue = wholePart.replace(/\./g, "");
  const cents = BigInt(wholeValue) * 100n + BigInt(fractionPart.padEnd(2, "0"));

  if (cents > BigInt(Number.MAX_SAFE_INTEGER)) return null;
  return Number(cents);
}

export function formatMoneyFromCents(valueInCents: number): string {
  const cents = BigInt(valueInCents);
  const wholeReais = cents / 100n;
  const fractionalCents = (cents % 100n).toString().padStart(2, "0");
  const formattedReais = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(wholeReais);
  return `${formattedReais},${fractionalCents}`;
}
