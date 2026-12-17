export class FipeProviderError extends Error {
  constructor(
    message: string,
    readonly kind: "http" | "network" | "invalid_response" | "not_found",
    readonly status?: number,
  ) {
    super(message);
    this.name = "FipeProviderError";
  }
}
