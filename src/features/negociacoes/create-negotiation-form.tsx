"use client";

import Link from "next/link";
import { LoaderCircle, Save } from "lucide-react";
import { useActionState } from "react";
import { Notice } from "@/components/shared/feedback";
import { createNegotiationAction } from "./actions";

interface CreateNegotiationFormProps {
  availableStates: string[];
}

const vehicleTypes = [
  { value: "carro", label: "Carro" },
  { value: "moto", label: "Moto" },
  { value: "caminhao", label: "Caminhão" },
] as const;

const inputClassName =
  "h-12 w-full rounded-xl border border-border bg-white px-3.5 text-sm outline-none transition focus:border-institutional focus:ring-4 focus:ring-blue-100";

const initialState = { error: null };

export function CreateNegotiationForm({
  availableStates,
}: CreateNegotiationFormProps) {
  const [state, formAction, pending] = useActionState(
    createNegotiationAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-6">
      {state.error && <Notice tone="error">{state.error}</Notice>}

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
        <h2 className="text-lg font-semibold">Dados do cliente</h2>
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
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-7">
        <h2 className="text-lg font-semibold">Dados do veículo</h2>
        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium" htmlFor="vehicleType">
              Tipo
            </label>
            <select
              className={inputClassName}
              defaultValue=""
              id="vehicleType"
              name="vehicleType"
              required
            >
              <option disabled value="">
                Selecione
              </option>
              {vehicleTypes.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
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
            />
          </div>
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
              required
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
              required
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
              pattern="[0-9]{4}"
              placeholder="Ex.: 2022"
            />
          </div>
          <div>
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
