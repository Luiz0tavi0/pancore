"use client";

import Link from "next/link";
import { CarFront, LoaderCircle, Save, UserRound } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { z } from "zod";
import { Notice } from "@/components/shared/feedback";
import { formatMoneyFromCents } from "@/lib/money";
import type { VehicleType } from "@/types/database.types";
import {
  clientSearchResultSchema,
  fipeDetailsSchema,
  fipeItemSchema,
  fipeReferenceSchema,
  vehicleSearchResultSchema,
  type ClientSearchResult,
  type FipeDetailsResult,
  type FipeItemResult,
  type FipeReferenceResult,
  type VehicleSearchResult,
} from "./contracts";
import { createNegotiationAction } from "./actions";
import { vehicleTypeSchema } from "./negotiation-schema";

interface CreateNegotiationFormProps {
  availableStates: string[];
}

type SearchEntity = "cliente" | "veiculo";

const inputClassName =
  "h-12 w-full rounded-xl border border-border bg-white px-3.5 text-sm outline-none transition focus:border-institutional focus:ring-4 focus:ring-blue-100 disabled:bg-background disabled:text-muted";
const buttonClassName =
  "inline-flex min-h-11 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium transition hover:bg-background";
const initialState = { error: null };
const clientSearchResponseSchema = z.object({
  results: z.array(clientSearchResultSchema),
});
const vehicleSearchResponseSchema = z.object({
  results: z.array(vehicleSearchResultSchema),
});

async function fetchApiData<T>(
  endpoint: string,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(endpoint, { signal });
  if (!response.ok) throw new Error("A solicitação não foi concluída.");
  const body: unknown = await response.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw new Error("A resposta recebida é inválida.");
  return parsed.data;
}

function useRecordSearch<T>(
  entity: SearchEntity,
  search: string,
  enabled: boolean,
  responseSchema: z.ZodType<{ results: T[] }>,
) {
  const [results, setResults] = useState<T[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const query = search.trim();
    const controller = new AbortController();
    const active = enabled && query.length >= 2;
    const timeout = window.setTimeout(() => {
      if (!active) {
        setResults([]);
        setLoading(false);
        setError(null);
        return;
      }
      setResults([]);
      setError(null);
      setLoading(true);
      const params = new URLSearchParams({ tipo: entity, q: query });
      void fetchApiData(`/api/negociacoes/busca?${params}`, responseSchema, controller.signal)
        .then((response) => setResults(response.results))
        .catch(() => {
          if (!controller.signal.aborted) {
            setError("Não foi possível realizar a busca. Tente novamente.");
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, active ? 300 : 0);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [enabled, entity, responseSchema, search]);

  return { results, loading, error };
}

function formatVehicle(vehicle: VehicleSearchResult): string {
  const year = vehicle.modelYear ? ` · ${vehicle.modelYear}` : "";
  const plate = vehicle.plate ? ` · ${vehicle.plate}` : "";
  return `${vehicle.brand} ${vehicle.model}${year}${plate}`;
}

function getFipeEndpoint(values: Record<string, string>): string {
  return `/api/fipe?${new URLSearchParams(values)}`;
}

export function CreateNegotiationForm({
  availableStates,
}: CreateNegotiationFormProps) {
  const [state, formAction, pending] = useActionState(
    createNegotiationAction,
    initialState,
  );
  const [clientMode, setClientMode] = useState<"new" | "existing">("new");
  const [clientSearch, setClientSearch] = useState("");
  const [selectedClient, setSelectedClient] =
    useState<ClientSearchResult | null>(null);
  const clientResults = useRecordSearch(
    "cliente",
    clientSearch,
    clientMode === "existing" && !selectedClient,
    clientSearchResponseSchema,
  );

  const [vehicleMode, setVehicleMode] = useState<"new" | "existing">("new");
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [selectedVehicle, setSelectedVehicle] =
    useState<VehicleSearchResult | null>(null);
  const vehicleResults = useRecordSearch(
    "veiculo",
    vehicleSearch,
    vehicleMode === "existing" && !selectedVehicle,
    vehicleSearchResponseSchema,
  );

  const [vehicleEntryMode, setVehicleEntryMode] = useState<"manual" | "fipe">(
    "manual",
  );
  const [vehicleType, setVehicleType] = useState<VehicleType | "">("");
  const [vehiclePlate, setVehiclePlate] = useState("");
  const [vehicleBrand, setVehicleBrand] = useState("");
  const [vehicleModel, setVehicleModel] = useState("");
  const [vehicleYear, setVehicleYear] = useState("");
  const [fipeValue, setFipeValue] = useState("");
  const [fipeError, setFipeError] = useState<string | null>(null);
  const [reference, setReference] = useState<FipeReferenceResult | null>(null);
  const [brands, setBrands] = useState<FipeItemResult[]>([]);
  const [brandCode, setBrandCode] = useState("");
  const [models, setModels] = useState<FipeItemResult[]>([]);
  const [modelCode, setModelCode] = useState("");
  const [years, setYears] = useState<FipeItemResult[]>([]);
  const [yearCode, setYearCode] = useState("");
  const [fipeDetails, setFipeDetails] = useState<FipeDetailsResult | null>(null);
  const [loadingBrands, setLoadingBrands] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [loadingYears, setLoadingYears] = useState(false);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    if (
      vehicleMode !== "new" ||
      vehicleEntryMode !== "fipe" ||
      !vehicleType
    ) {
      return;
    }

    const controller = new AbortController();
    void (async () => {
      try {
        const references = await fetchApiData(
          getFipeEndpoint({ resource: "references" }),
          z.array(fipeReferenceSchema),
          controller.signal,
        );
        const latestReference = references[0];
        if (!latestReference) throw new Error("Referência indisponível.");
        const availableBrands = await fetchApiData(
          getFipeEndpoint({
            resource: "brands",
            type: vehicleType,
            reference: latestReference.code,
          }),
          z.array(fipeItemSchema),
          controller.signal,
        );
        if (controller.signal.aborted) return;
        setReference(latestReference);
        setBrands(availableBrands);
      } catch {
        if (!controller.signal.aborted) {
          setFipeError(
            "Não foi possível carregar as opções da FIPE. Você pode continuar pelo preenchimento manual.",
          );
        }
      } finally {
        if (!controller.signal.aborted) setLoadingBrands(false);
      }
    })();

    return () => controller.abort();
  }, [vehicleEntryMode, vehicleMode, vehicleType]);

  useEffect(() => {
    if (
      vehicleMode !== "new" ||
      vehicleEntryMode !== "fipe" ||
      !vehicleType ||
      !reference ||
      !brandCode
    ) {
      return;
    }

    const controller = new AbortController();
    void fetchApiData(
      getFipeEndpoint({
        resource: "models",
        type: vehicleType,
        brand: brandCode,
        reference: reference.code,
      }),
      z.array(fipeItemSchema),
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) setModels(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFipeError("Não foi possível carregar os modelos desta marca.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingModels(false);
      });

    return () => controller.abort();
  }, [brandCode, reference, vehicleEntryMode, vehicleMode, vehicleType]);

  useEffect(() => {
    if (
      vehicleMode !== "new" ||
      vehicleEntryMode !== "fipe" ||
      !vehicleType ||
      !reference ||
      !brandCode ||
      !modelCode
    ) {
      return;
    }

    const controller = new AbortController();
    void fetchApiData(
      getFipeEndpoint({
        resource: "years",
        type: vehicleType,
        brand: brandCode,
        model: modelCode,
        reference: reference.code,
      }),
      z.array(fipeItemSchema),
      controller.signal,
    )
      .then((result) => {
        if (!controller.signal.aborted) setYears(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFipeError("Não foi possível carregar os anos/modelos disponíveis.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingYears(false);
      });

    return () => controller.abort();
  }, [
    brandCode,
    modelCode,
    reference,
    vehicleEntryMode,
    vehicleMode,
    vehicleType,
  ]);

  useEffect(() => {
    if (
      vehicleMode !== "new" ||
      vehicleEntryMode !== "fipe" ||
      !vehicleType ||
      !reference ||
      !brandCode ||
      !modelCode ||
      !yearCode
    ) {
      return;
    }

    const controller = new AbortController();
    void fetchApiData(
      getFipeEndpoint({
        resource: "details",
        type: vehicleType,
        brand: brandCode,
        model: modelCode,
        year: yearCode,
        reference: reference.code,
        referenceMonth: reference.month,
      }),
      fipeDetailsSchema,
      controller.signal,
    )
      .then((details) => {
        setFipeDetails(details);
        setVehicleBrand(details.brand);
        setVehicleModel(details.model);
        const currentYear = new Date().getFullYear();
        setVehicleYear(
          details.modelYear >= 1886 && details.modelYear <= currentYear + 1
            ? String(details.modelYear)
            : "",
        );
        setFipeValue(formatMoneyFromCents(details.valueInCents));
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setFipeError(
            "Não foi possível carregar os dados deste veículo. Você pode preencher os dados manualmente.",
          );
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingDetails(false);
      });

    return () => controller.abort();
  }, [
    brandCode,
    modelCode,
    reference,
    vehicleEntryMode,
    vehicleMode,
    vehicleType,
    yearCode,
  ]);

  function resetFipeSelection() {
    setReference(null);
    setBrands([]);
    setBrandCode("");
    setModels([]);
    setModelCode("");
    setYears([]);
    setYearCode("");
    setFipeDetails(null);
    setFipeError(null);
  }

  function changeVehicleType(value: string) {
    const parsed = vehicleTypeSchema.safeParse(value);
    if (!parsed.success) {
      setVehicleType("");
      return;
    }
    resetFipeSelection();
    setVehicleType(parsed.data);
    setVehicleBrand("");
    setVehicleModel("");
    setVehicleYear("");
    setFipeValue("");
    setFipeError(null);
    setLoadingBrands(vehicleEntryMode === "fipe");
  }

  function chooseVehicleMode(mode: "new" | "existing") {
    setVehicleMode(mode);
    setSelectedVehicle(null);
    setVehicleSearch("");
    setVehicleType("");
    setVehiclePlate("");
    setVehicleBrand("");
    setVehicleModel("");
    setVehicleYear("");
    setFipeValue("");
    resetFipeSelection();
    setVehicleEntryMode("manual");
    setLoadingBrands(false);
    setLoadingModels(false);
    setLoadingYears(false);
    setLoadingDetails(false);
  }

  function switchEntryMode(mode: "manual" | "fipe") {
    setVehicleEntryMode(mode);
    resetFipeSelection();
    setVehicleBrand("");
    setVehicleModel("");
    setVehicleYear("");
    setFipeValue("");
    setFipeError(null);
    setLoadingBrands(mode === "fipe" && Boolean(vehicleType));
    setLoadingModels(false);
    setLoadingYears(false);
    setLoadingDetails(false);
  }

  const useFipe = vehicleMode === "new" && vehicleEntryMode === "fipe";
  const apiValueSelected = useFipe && fipeDetails !== null && reference !== null;

  return (
    <form action={formAction} className="space-y-6">
      {state.error && <Notice tone="error">{state.error}</Notice>}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
        <h2 className="text-lg font-semibold">1. Cliente</h2>
        <p className="mt-1 text-sm text-muted">
          Selecione um cadastro existente ou informe um novo cliente.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            aria-pressed={clientMode === "existing"}
            className={buttonClassName}
            onClick={() => {
              setClientMode("existing");
              setSelectedClient(null);
              setClientSearch("");
            }}
            type="button"
          >
            Buscar cliente
          </button>
          <button
            aria-pressed={clientMode === "new"}
            className={buttonClassName}
            onClick={() => {
              setClientMode("new");
              setSelectedClient(null);
              setClientSearch("");
            }}
            type="button"
          >
            Cadastrar novo
          </button>
        </div>
        <input
          name="existingClientId"
          type="hidden"
          value={selectedClient?.id ?? ""}
        />

        {clientMode === "existing" ? (
          selectedClient ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-background p-4">
              <div className="flex items-start gap-3">
                <UserRound aria-hidden="true" className="mt-0.5 text-institutional" size={20} />
                <div>
                  <p className="font-semibold">{selectedClient.name}</p>
                  <p className="mt-1 text-sm text-muted">{selectedClient.phone}</p>
                  {selectedClient.email && (
                    <p className="text-sm text-muted">{selectedClient.email}</p>
                  )}
                </div>
              </div>
              <button
                className={buttonClassName}
                onClick={() => setSelectedClient(null)}
                type="button"
              >
                Trocar cliente
              </button>
            </div>
          ) : (
            <div className="mt-5">
              <label className="mb-2 block text-sm font-medium" htmlFor="clientSearch">
                Buscar por nome, celular ou e-mail
              </label>
              <input
                autoComplete="off"
                className={inputClassName}
                id="clientSearch"
                onChange={(event) => setClientSearch(event.target.value)}
                placeholder="Digite ao menos 2 caracteres"
                value={clientSearch}
              />
              {clientResults.loading && (
                <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                  <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
                  Buscando clientes...
                </p>
              )}
              {clientResults.error && (
                <p className="mt-3 text-sm text-danger" role="alert">
                  {clientResults.error}
                </p>
              )}
              {clientSearch.trim().length >= 2 &&
                !clientResults.loading &&
                !clientResults.error &&
                clientResults.results.length === 0 && (
                  <p className="mt-3 text-sm text-muted">Nenhum cliente encontrado.</p>
                )}
              {clientResults.results.length > 0 && (
                <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
                  {clientResults.results.map((client) => (
                    <li key={client.id}>
                      <button
                        className="w-full px-4 py-3 text-left transition hover:bg-background"
                        onClick={() => {
                          setSelectedClient(client);
                          setClientSearch("");
                        }}
                        type="button"
                      >
                        <span className="block font-medium">{client.name}</span>
                        <span className="mt-1 block text-sm text-muted">
                          {client.phone}
                          {client.email ? ` · ${client.email}` : ""}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        ) : (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-2 block text-sm font-medium" htmlFor="clientName">
                Nome completo
              </label>
              <input
                autoComplete="name"
                className={inputClassName}
                id="clientName"
                maxLength={200}
                name="clientName"
                required
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="clientPhone">
                Celular
              </label>
              <input
                autoComplete="tel"
                className={inputClassName}
                id="clientPhone"
                maxLength={30}
                name="clientPhone"
                required
                type="tel"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium" htmlFor="clientEmail">
                E-mail <span className="font-normal text-muted">(opcional)</span>
              </label>
              <input
                autoComplete="email"
                className={inputClassName}
                id="clientEmail"
                name="clientEmail"
                type="email"
              />
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
        <h2 className="text-lg font-semibold">2. Veículo</h2>
        <p className="mt-1 text-sm text-muted">
          Escolha um veículo cadastrado ou informe os dados de outro.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            aria-pressed={vehicleMode === "existing"}
            className={buttonClassName}
            onClick={() => chooseVehicleMode("existing")}
            type="button"
          >
            Buscar veículo
          </button>
          <button
            aria-pressed={vehicleMode === "new"}
            className={buttonClassName}
            onClick={() => chooseVehicleMode("new")}
            type="button"
          >
            Cadastrar novo
          </button>
        </div>
        <input
          name="existingVehicleId"
          type="hidden"
          value={selectedVehicle?.id ?? ""}
        />

        {vehicleMode === "existing" ? (
          selectedVehicle ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-background p-4">
              <div className="flex items-start gap-3">
                <CarFront aria-hidden="true" className="mt-0.5 text-institutional" size={20} />
                <div>
                  <p className="font-semibold">{formatVehicle(selectedVehicle)}</p>
                  <p className="mt-1 text-sm text-muted">
                    {selectedVehicle.type === "carro"
                      ? "Carro"
                      : selectedVehicle.type === "moto"
                        ? "Moto"
                        : "Caminhão"}
                  </p>
                </div>
              </div>
              <button
                className={buttonClassName}
                onClick={() => setSelectedVehicle(null)}
                type="button"
              >
                Trocar veículo
              </button>
            </div>
          ) : (
            <div className="mt-5">
              <label className="mb-2 block text-sm font-medium" htmlFor="vehicleSearch">
                Buscar por placa, marca ou modelo
              </label>
              <input
                autoComplete="off"
                className={inputClassName}
                id="vehicleSearch"
                onChange={(event) => setVehicleSearch(event.target.value)}
                placeholder="Digite ao menos 2 caracteres"
                value={vehicleSearch}
              />
              {vehicleResults.loading && (
                <p className="mt-3 flex items-center gap-2 text-sm text-muted">
                  <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
                  Buscando veículos...
                </p>
              )}
              {vehicleResults.error && (
                <p className="mt-3 text-sm text-danger" role="alert">
                  {vehicleResults.error}
                </p>
              )}
              {vehicleSearch.trim().length >= 2 &&
                !vehicleResults.loading &&
                !vehicleResults.error &&
                vehicleResults.results.length === 0 && (
                  <p className="mt-3 text-sm text-muted">Nenhum veículo encontrado.</p>
                )}
              {vehicleResults.results.length > 0 && (
                <ul className="mt-3 divide-y divide-border rounded-xl border border-border">
                  {vehicleResults.results.map((vehicle) => (
                    <li key={vehicle.id}>
                      <button
                        className="w-full px-4 py-3 text-left transition hover:bg-background"
                        onClick={() => {
                          setSelectedVehicle(vehicle);
                          setVehicleSearch("");
                          setFipeValue("");
                        }}
                        type="button"
                      >
                        <span className="block font-medium">{formatVehicle(vehicle)}</span>
                        <span className="mt-1 block text-sm text-muted">
                          {vehicle.type === "carro"
                            ? "Carro"
                            : vehicle.type === "moto"
                              ? "Moto"
                              : "Caminhão"}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        ) : (
          <>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                aria-pressed={vehicleEntryMode === "fipe"}
                className={buttonClassName}
                onClick={() => switchEntryMode("fipe")}
                type="button"
              >
                Buscar pela FIPE
              </button>
              <button
                aria-pressed={vehicleEntryMode === "manual"}
                className={buttonClassName}
                onClick={() => switchEntryMode("manual")}
                type="button"
              >
                Preencher manualmente
              </button>
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium" htmlFor="vehicleType">
                  Tipo
                </label>
                <select
                  className={inputClassName}
                  id="vehicleType"
                  name="vehicleType"
                  onChange={(event) => changeVehicleType(event.target.value)}
                  required
                  value={vehicleType}
                >
                  <option value="">Selecione</option>
                  <option value="carro">Carro</option>
                  <option value="moto">Moto</option>
                  <option value="caminhao">Caminhão</option>
                </select>
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium" htmlFor="vehiclePlate">
                  Placa <span className="font-normal text-muted">(opcional)</span>
                </label>
                <input
                  autoCapitalize="characters"
                  className={inputClassName}
                  id="vehiclePlate"
                  maxLength={10}
                  name="vehiclePlate"
                  onChange={(event) => setVehiclePlate(event.target.value)}
                  value={vehiclePlate}
                />
              </div>
              {useFipe ? (
                <>
                  <input name="vehicleBrand" type="hidden" value={vehicleBrand} />
                  <input name="vehicleModel" type="hidden" value={vehicleModel} />
                  <input name="vehicleYear" type="hidden" value={vehicleYear} />
                  <div>
                    <label className="mb-2 block text-sm font-medium" htmlFor="fipeBrand">
                      Marca
                    </label>
                    <select
                      className={inputClassName}
                      disabled={!vehicleType || loadingBrands || brands.length === 0}
                      id="fipeBrand"
                      onChange={(event) => {
                        const selected = brands.find(
                          ({ code }) => code === event.target.value,
                        );
                        setBrandCode(selected?.code ?? "");
                        setVehicleBrand(selected?.name ?? "");
                        setModelCode("");
                        setModels([]);
                        setVehicleModel("");
                        setYearCode("");
                        setYears([]);
                        setVehicleYear("");
                        setFipeDetails(null);
                        setFipeValue("");
                        setFipeError(null);
                        setLoadingModels(Boolean(selected));
                      }}
                      value={brandCode}
                    >
                      <option value="">
                        {loadingBrands ? "Carregando..." : "Selecione a marca"}
                      </option>
                      {brands.map((brand) => (
                        <option key={brand.code} value={brand.code}>
                          {brand.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium" htmlFor="fipeModel">
                      Modelo
                    </label>
                    <select
                      className={inputClassName}
                      disabled={!brandCode || loadingModels || models.length === 0}
                      id="fipeModel"
                      onChange={(event) => {
                        const selected = models.find(
                          ({ code }) => code === event.target.value,
                        );
                        setModelCode(selected?.code ?? "");
                        setVehicleModel(selected?.name ?? "");
                        setYearCode("");
                        setYears([]);
                        setVehicleYear("");
                        setFipeDetails(null);
                        setFipeValue("");
                        setFipeError(null);
                        setLoadingYears(Boolean(selected));
                      }}
                      value={modelCode}
                    >
                      <option value="">
                        {loadingModels ? "Carregando..." : "Selecione o modelo"}
                      </option>
                      {models.map((model) => (
                        <option key={model.code} value={model.code}>
                          {model.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium" htmlFor="fipeYear">
                      Ano/modelo
                    </label>
                    <select
                      className={inputClassName}
                      disabled={!modelCode || loadingYears || years.length === 0}
                      id="fipeYear"
                      onChange={(event) => {
                        setYearCode(event.target.value);
                        const yearMatch = /^(\d{4})-\d+$/.exec(event.target.value);
                        setVehicleYear(yearMatch?.[1] ?? "");
                        setFipeDetails(null);
                        setFipeValue("");
                        setFipeError(null);
                        setLoadingDetails(Boolean(event.target.value));
                      }}
                      value={yearCode}
                    >
                      <option value="">
                        {loadingYears ? "Carregando..." : "Selecione o ano/modelo"}
                      </option>
                      {years.map((year) => (
                        <option key={year.code} value={year.code}>
                          {year.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {loadingDetails && (
                    <p className="flex items-center gap-2 text-sm text-muted sm:col-span-2">
                      <LoaderCircle aria-hidden="true" className="animate-spin" size={16} />
                      Consultando valor e dados do veículo...
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div>
                    <label className="mb-2 block text-sm font-medium" htmlFor="vehicleBrand">
                      Marca
                    </label>
                    <input
                      autoComplete="off"
                      className={inputClassName}
                      id="vehicleBrand"
                      maxLength={120}
                      name="vehicleBrand"
                      onChange={(event) => setVehicleBrand(event.target.value)}
                      required
                      value={vehicleBrand}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium" htmlFor="vehicleModel">
                      Modelo
                    </label>
                    <input
                      autoComplete="off"
                      className={inputClassName}
                      id="vehicleModel"
                      maxLength={160}
                      name="vehicleModel"
                      onChange={(event) => setVehicleModel(event.target.value)}
                      required
                      value={vehicleModel}
                    />
                  </div>
                  <div>
                    <label className="mb-2 block text-sm font-medium" htmlFor="vehicleYear">
                      Ano/modelo <span className="font-normal text-muted">(opcional)</span>
                    </label>
                    <input
                      className={inputClassName}
                      id="vehicleYear"
                      inputMode="numeric"
                      maxLength={4}
                      name="vehicleYear"
                      onChange={(event) => setVehicleYear(event.target.value)}
                      pattern="[0-9]{4}"
                      placeholder="Ex.: 2022"
                      value={vehicleYear}
                    />
                  </div>
                </>
              )}
            </div>
            {useFipe && (
              <p className="mt-3 text-sm text-muted" aria-live="polite">
                {reference
                  ? `Referência FIPE: ${reference.month}`
                  : vehicleType && loadingBrands
                    ? "Carregando a referência mais recente..."
                    : ""}
              </p>
            )}
          </>
        )}

        {fipeError && (
          <p className="mt-4 text-sm text-danger" role="alert">
            {fipeError}
          </p>
        )}

        <div className="mt-5 max-w-sm">
          <label className="mb-2 block text-sm font-medium" htmlFor="fipeValue">
            Valor FIPE
          </label>
          <input
            aria-describedby="fipeValueHint"
            autoComplete="off"
            className={inputClassName}
            id="fipeValue"
            inputMode="decimal"
            name="fipeValue"
            onChange={(event) => setFipeValue(event.target.value)}
            placeholder="Ex.: 77.829,00"
            readOnly={apiValueSelected}
            required
            value={fipeValue}
          />
          <p className="mt-2 text-xs text-muted" id="fipeValueHint">
            {apiValueSelected
              ? "Valor obtido na FIPE e registrado em centavos."
              : "Informe o valor em reais. Ex.: 77.829,00."}
          </p>
        </div>

        <input
          name="fipeOrigin"
          type="hidden"
          value={apiValueSelected ? "api" : "manual"}
        />
        <input
          name="fipeProvider"
          type="hidden"
          value={apiValueSelected ? fipeDetails.provider : "manual"}
        />
        <input
          name="fipeCode"
          type="hidden"
          value={apiValueSelected ? fipeDetails.codeFipe : ""}
        />
        <input
          name="fipeReferenceCode"
          type="hidden"
          value={apiValueSelected ? reference.code : ""}
        />
        <input
          name="fipeReferenceMonth"
          type="hidden"
          value={apiValueSelected ? reference.month : ""}
        />
        <input
          name="fipeType"
          type="hidden"
          value={apiValueSelected ? vehicleType : ""}
        />
        <input
          name="fipeBrandCode"
          type="hidden"
          value={apiValueSelected ? brandCode : ""}
        />
        <input
          name="fipeModelCode"
          type="hidden"
          value={apiValueSelected ? modelCode : ""}
        />
        <input
          name="fipeYearCode"
          type="hidden"
          value={apiValueSelected ? yearCode : ""}
        />
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
        <h2 className="text-lg font-semibold">3. Circulação</h2>
        <div className="mt-5 max-w-sm">
          <label className="mb-2 block text-sm font-medium" htmlFor="circulationState">
            UF de circulação
          </label>
          <select
            className={inputClassName}
            defaultValue=""
            id="circulationState"
            name="circulationState"
            required
          >
            <option disabled value="">
              Selecione a UF
            </option>
            {availableStates.map((stateCode) => (
              <option key={stateCode} value={stateCode}>
                {stateCode}
              </option>
            ))}
          </select>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          className="inline-flex min-h-12 items-center justify-center rounded-xl border border-border px-5 text-sm font-semibold transition hover:bg-background"
          href="/negociacoes"
        >
          Cancelar
        </Link>
        <button
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-institutional px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1d4a6b] disabled:cursor-not-allowed disabled:opacity-70"
          disabled={pending}
          type="submit"
        >
          {pending ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" size={18} />
          ) : (
            <Save aria-hidden="true" size={18} />
          )}
          {pending ? "Salvando..." : "Registrar negociação"}
        </button>
      </div>
    </form>
  );
}
