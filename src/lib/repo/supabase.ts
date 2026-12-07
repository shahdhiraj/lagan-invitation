import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { PAGE_SIZE } from "../filters";
import type { Availability, Category, City, LaganDate, Package, Review, Vendor, VendorCard } from "../types";
import type { Repo } from "./types";

/**
 * Supabase-backed repo. Uses the anon key only: every read goes through Row Level Security,
 * so this can only ever see published vendors and public data.
 * Column names match supabase/migrations/0001_init.sql.
 */

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!client) {
    client = createClient(import.meta.env.VITE_SUPABASE_URL!, import.meta.env.VITE_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
    });
  }
  return client;
}

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

type VendorRow = Omit<Vendor, "category_slugs" | "city_slug" | "service_area_city_slugs"> & {
  category_slugs: string[];
  city_slug: string;
  service_area_city_slugs: string[];
  distance_km?: number | null;
  total_count?: number;
};

const VENDOR_VIEW = "public_vendors";

function toVendor(r: VendorRow): VendorCard {
  return { ...r, distance_km: r.distance_km ?? undefined };
}

export const supabaseRepo: Repo = {
  async listCategories() {
    return must(await db().from("categories").select("*").order("sort_order")) as Category[];
  },
  async listCities() {
    return must(await db().from("cities").select("slug,name_en,name_ne,province,lat,lng").order("name_en")) as City[];
  },
  async listLaganDates() {
    return must(await db().from("lagan_dates").select("date,note_en,note_ne").order("date")) as LaganDate[];
  },
  async listVendorSlugs() {
    const rows = must(await db().from(VENDOR_VIEW).select("slug")) as { slug: string }[];
    return rows.map((r) => r.slug);
  },
  async getVendor(slug) {
    const v = must(await db().from(VENDOR_VIEW).select("*").eq("slug", slug).maybeSingle()) as VendorRow | null;
    if (!v) return null;
    const [packages, reviews, availability] = await Promise.all([
      db().from("packages").select("*").eq("vendor_id", v.id).order("price"),
      db().from("public_reviews").select("*").eq("vendor_id", v.id).order("created_at", { ascending: false }).limit(20),
      db().from("availability").select("vendor_id,date,slot,status").eq("vendor_id", v.id),
    ]);
    return {
      vendor: toVendor(v),
      packages: must(packages) as Package[],
      reviews: must(reviews) as Review[],
      availability: must(availability) as Availability[],
    };
  },
  async searchVendors(f) {
    const args = {
      p_q: f.q ?? null,
      p_category: f.category ?? null,
      p_city: f.city ?? null,
      p_date: f.date ?? null,
      p_min: f.min ? f.min * 100 : null,
      p_max: f.max ? f.max * 100 : null,
      p_guests: f.guests ?? null,
      p_faith: f.faith ?? null,
      p_rating: f.rating ?? null,
      p_verified: f.verified ?? false,
      p_lat: f.near?.lat ?? null,
      p_lng: f.near?.lng ?? null,
      p_sort: f.sort,
    };
    const [page, featured] = await Promise.all([
      db().rpc("search_vendors", { ...args, p_limit: PAGE_SIZE, p_offset: (f.page - 1) * PAGE_SIZE }),
      db().rpc("search_vendors", { ...args, p_sort: "recommended", p_featured_only: true, p_limit: 3, p_offset: 0 }),
    ]);
    const rows = must(page) as VendorRow[];
    return {
      results: rows.map(toVendor),
      featured: (must(featured) as VendorRow[]).map(toVendor),
      total: rows[0]?.total_count ?? 0,
      page: f.page,
      pageSize: PAGE_SIZE,
    };
  },
  async similarVendors(vendor, limit = 4) {
    const rows = must(
      await db()
        .from(VENDOR_VIEW)
        .select("*")
        .overlaps("category_slugs", vendor.category_slugs)
        .neq("id", vendor.id)
        .order("rating_avg", { ascending: false })
        .limit(limit * 3),
    ) as VendorRow[];
    return rows
      .sort((a, b) => Number(b.city_slug === vendor.city_slug) - Number(a.city_slug === vendor.city_slug))
      .slice(0, limit)
      .map(toVendor);
  },
};
