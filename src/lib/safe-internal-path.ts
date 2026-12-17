const INTERNAL_ORIGIN = "https://pancore.invalid";

export function getSafeInternalPath(
  value: string | null,
  fallback = "/inicio",
): string {
  if (!value?.startsWith("/")) return fallback;

  try {
    const url = new URL(value, INTERNAL_ORIGIN);
    if (url.origin !== INTERNAL_ORIGIN) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
