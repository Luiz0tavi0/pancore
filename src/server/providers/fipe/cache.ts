import { cacheLife } from "next/cache";
import type { VehicleType } from "@/types/database.types";
import {
  getFipeBrands,
  getFipeModels,
  getFipeReferences,
  getFipeYears,
} from "./parallelum-client";
import {
  resolveFipeVehicleDetails,
  type FipeProviderMode,
} from "./service";

export async function getCachedFipeReferences() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 86_400, expire: 172_800 });
  return getFipeReferences();
}

export async function getCachedFipeBrands(
  type: VehicleType,
  referenceCode: string,
) {
  "use cache";
  cacheLife({ stale: 3_600, revalidate: 604_800, expire: 2_592_000 });
  return getFipeBrands(type, referenceCode);
}

export async function getCachedFipeModels(
  type: VehicleType,
  brandCode: string,
  referenceCode: string,
) {
  "use cache";
  cacheLife({ stale: 3_600, revalidate: 604_800, expire: 2_592_000 });
  return getFipeModels(type, brandCode, referenceCode);
}

export async function getCachedFipeYears(
  type: VehicleType,
  brandCode: string,
  modelCode: string,
  referenceCode: string,
) {
  "use cache";
  cacheLife({ stale: 3_600, revalidate: 604_800, expire: 2_592_000 });
  return getFipeYears(type, brandCode, modelCode, referenceCode);
}

export async function getCachedFipeVehicleDetails(
  type: VehicleType,
  brandCode: string,
  modelCode: string,
  yearCode: string,
  referenceCode: string,
  referenceMonth: string,
  provider: FipeProviderMode = "auto",
) {
  "use cache";
  cacheLife({ stale: 300, revalidate: 86_400, expire: 172_800 });
  return resolveFipeVehicleDetails(
    type,
    brandCode,
    modelCode,
    yearCode,
    referenceCode,
    referenceMonth,
    provider,
  );
}
