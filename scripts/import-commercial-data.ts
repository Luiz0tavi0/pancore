import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

import {
  executeCommercialImport,
  prepareCommercialImport,
} from "./commercial-data-import.ts";

async function main(): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !supabaseServiceRoleKey) {
    throw new Error(
      "Defina NEXT_PUBLIC_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em .env.local antes da importação.",
    );
  }

  const source = await readFile(new URL("../docs/requisitos/dados.json", import.meta.url));
  const parsedSource: unknown = JSON.parse(source.toString("utf8"));
  const { payload, counts } = prepareCommercialImport(parsedSource);
  const sourceHash = createHash("sha256").update(source).digest("hex");

  const supabase = createClient(url!, supabaseServiceRoleKey!, {
    auth: { autoRefreshToken: false, persistSession: false },
  }
  );
  const report = await executeCommercialImport(payload, sourceHash, async (args) => {
    const result = await supabase.rpc("import_commercial_data", args);
    return {
      data: result.data,
      error: result.error ? { message: result.error.message } : null,
    };
  });

  console.log(JSON.stringify({ origem: counts, resultado: report }, null, 2));
}

main().catch((cause: unknown) => {
  const message = cause instanceof Error ? cause.message : "Falha inesperada na importação.";
  console.error(`Importação abortada: ${message}`);
  process.exitCode = 1;
});