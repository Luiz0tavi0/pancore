import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: vi.fn(async () => ({ from: mocks.from })),
}));

import {
  searchClients,
  searchVehicles,
} from "@/server/repositories/negotiation-records";

interface QueryLog {
  table: string;
  selected: string;
  owner: string | null;
  likeFields: string[];
  limit: number | null;
}

const queryLog: QueryLog[] = [];
let responseData: unknown[] | null = [];
let responseError: { code: string } | null = null;

function createQuery(table: string) {
  const log: QueryLog = {
    table,
    selected: "",
    owner: null,
    likeFields: [],
    limit: null,
  };
  queryLog.push(log);

  const query = {
    select(columns: string) {
      log.selected = columns;
      return query;
    },
    eq(field: string, value: string) {
      if (field === "owner_id") log.owner = value;
      return query;
    },
    ilike(field: string) {
      log.likeFields.push(field);
      return query;
    },
    order() {
      return query;
    },
    limit(value: number) {
      log.limit = value;
      return Promise.resolve({ data: responseData, error: responseError });
    },
  };
  return query;
}

beforeEach(() => {
  queryLog.length = 0;
  responseData = [];
  responseError = null;
  mocks.from.mockImplementation((table: string) => createQuery(table));
});

describe("negotiation record searches", () => {
  it("searches clients by name, phone, and email, scoped and limited to the owner", async () => {
    responseData = [
      {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        nome: "Ana Silva",
        celular: "11999990000",
        email: "ana@example.test",
      },
    ];

    await expect(searchClients("owner-1", "ana")).resolves.toEqual([
      {
        id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
        name: "Ana Silva",
        phone: "11999990000",
        email: "ana@example.test",
      },
    ]);

    expect(queryLog).toHaveLength(3);
    expect(queryLog.map(({ likeFields }) => likeFields[0])).toEqual([
      "nome",
      "celular",
      "email",
    ]);
    expect(queryLog.every(({ owner, limit }) => owner === "owner-1" && limit === 10))
      .toBe(true);
  });

  it("searches vehicles by plate, brand, and model and merges duplicate results", async () => {
    responseData = [
      {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        tipo: "carro",
        placa: "ABC1234",
        marca: "Honda",
        modelo: "Civic",
        ano_modelo: 2022,
      },
    ];

    await expect(searchVehicles("owner-2", "civ")).resolves.toEqual([
      {
        id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
        type: "carro",
        plate: "ABC1234",
        brand: "Honda",
        model: "Civic",
        modelYear: 2022,
      },
    ]);
    expect(queryLog.map(({ likeFields }) => likeFields[0])).toEqual([
      "placa",
      "marca",
      "modelo",
    ]);
    expect(queryLog.every(({ owner, limit }) => owner === "owner-2" && limit === 10))
      .toBe(true);
  });

  it("returns an empty result and reports database errors", async () => {
    await expect(searchClients("owner-1", "zz")).resolves.toEqual([]);

    responseError = { code: "XX000" };
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(searchVehicles("owner-1", "zz")).rejects.toThrow(
      "Não foi possível buscar veículos.",
    );
    expect(errorLog).toHaveBeenCalledWith("[NEGOTIATION VEHICLE SEARCH]", {
      code: "XX000",
    });
    errorLog.mockRestore();
  });
});
