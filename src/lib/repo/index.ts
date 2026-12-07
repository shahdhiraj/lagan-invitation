import type { SearchFilters, Vendor } from "../types";
import { localRepo } from "./local";
import type { Repo } from "./types";

/**
 * Picks the data source: Supabase when its env vars are set, otherwise the local seed.
 */
async function source(): Promise<Repo> {
  if (import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY) {
    return (await import("./supabase")).supabaseRepo;
  }
  return localRepo;
}

export const usingSupabase = () => Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

export async function listCategories() {
  return (await source()).listCategories();
}

export async function listCities() {
  return (await source()).listCities();
}

export async function listLaganDates() {
  return (await source()).listLaganDates();
}

export async function listVendorSlugs() {
  return (await source()).listVendorSlugs();
}

export async function getVendor(slug: string) {
  return (await source()).getVendor(slug);
}

export async function searchVendors(filters: SearchFilters) {
  return (await source()).searchVendors(filters);
}

export async function similarVendors(vendor: Vendor, limit = 4) {
  return (await source()).similarVendors(vendor, limit);
}
