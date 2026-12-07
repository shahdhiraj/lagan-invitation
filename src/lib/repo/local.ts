import * as seed from "@/data/seed";
import { ALL_CITIES } from "../cities";
import { distanceKm, PAGE_SIZE } from "../filters";
import type { SearchFilters, SearchResult, Vendor, VendorCard } from "../types";
import { applyVendorOverride, getRemovedReviewIds } from "./dashboard";
import { liveVendors } from "./live";
import type { Repo } from "./types";

/** In-memory repo over src/data/seed.ts. Same behaviour as the Supabase search_vendors() function. */

const seedUnavailable = new Set(
  seed.availability.filter((a) => a.status === "booked" || a.status === "blocked").map((a) => `${a.vendor_id}|${a.date}`),
);

/** the seed listings plus the approved vendors that signed up on this platform */
async function pool() {
  const live = await liveVendors();
  const seen = new Set(seed.vendors.map((v) => v.slug));
  const extra = live.filter((l) => !seen.has(l.vendor.slug));
  const unavailable = new Set(seedUnavailable);
  for (const l of extra) for (const a of l.availability) unavailable.add(`${a.vendor_id}|${a.date}`);
  return { vendors: [...seed.vendors, ...extra.map((l) => l.vendor)], extra, unavailable };
}

function norm(s: string): string {
  return s.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();
}

function matches(v: Vendor, f: SearchFilters, unavailable: Set<string>): boolean {
  if (f.category && !v.category_slugs.includes(f.category)) return false;
  if (f.city && v.city_slug !== f.city && !v.service_area_city_slugs.includes(f.city)) return false;
  if (f.date && unavailable.has(`${v.id}|${f.date}`)) return false;
  // budget overlap: vendor range must touch the requested range
  if (f.max && v.price_from / 100 > f.max) return false;
  if (f.min && v.price_to / 100 < f.min) return false;
  if (f.guests && typeof v.attributes.capacity === "number" && v.attributes.capacity < f.guests) return false;
  if (f.faith && !v.faiths_served.includes(f.faith)) return false;
  if (f.rating && v.rating_avg < f.rating) return false;
  if (f.verified && v.verification_status !== "verified") return false;
  if (f.q) {
    const q = norm(f.q);
    const hay = norm(`${v.business_name_en} ${v.business_name_ne} ${v.category_slugs.join(" ")} ${v.city_slug}`);
    if (!q.split(" ").every((t) => hay.includes(t))) return false;
  }
  return true;
}

/** Organic ranking ignores tier: paid placement only shows in the labelled Featured strip. */
function recommendedScore(v: Vendor): number {
  return v.rating_avg * Math.log10(v.rating_count + 10) - v.response_time_hours * 0.02;
}

function sortCards(list: VendorCard[], f: SearchFilters) {
  const by: Record<string, (a: VendorCard, b: VendorCard) => number> = {
    // vendors based in the chosen city come before ones that only travel there
    recommended: (a, b) =>
      Number(b.city_slug === f.city) - Number(a.city_slug === f.city) || recommendedScore(b) - recommendedScore(a),
    price_asc: (a, b) => a.price_from - b.price_from,
    price_desc: (a, b) => b.price_from - a.price_from,
    rating: (a, b) => b.rating_avg - a.rating_avg || b.rating_count - a.rating_count,
    distance: (a, b) => (a.distance_km ?? Infinity) - (b.distance_km ?? Infinity),
    response: (a, b) => a.response_time_hours - b.response_time_hours,
  };
  return list.sort(by[f.sort] ?? by.recommended);
}

export const localRepo: Repo = {
  async listCategories() {
    return [...seed.categories].sort((a, b) => a.sort_order - b.sort_order);
  },
  async listCities() {
    // a city outside the original list appears once an approved vendor is listed there
    const used = new Set((await pool()).extra.flatMap((l) => [l.vendor.city_slug, ...l.vendor.service_area_city_slugs]));
    return ALL_CITIES.filter((c) => seed.cities.includes(c) || used.has(c.slug));
  },
  async listLaganDates() {
    return seed.laganDates;
  },
  async listVendorSlugs() {
    return (await pool()).vendors.map((v) => v.slug);
  },
  async getVendor(slug) {
    const { vendors, extra } = await pool();
    const found = vendors.find((v) => v.slug === slug);
    if (!found) return null;
    const own = extra.find((l) => l.vendor.slug === slug);
    if (own) return { vendor: found, packages: own.packages, reviews: [], availability: own.availability };
    const vendor = applyVendorOverride(found);
    const removed = new Set(getRemovedReviewIds());
    return {
      vendor,
      packages: seed.packages.filter((p) => p.vendor_id === vendor.id),
      reviews: seed.reviews
        .filter((r) => r.vendor_id === vendor.id && !removed.has(r.id))
        .sort((a, b) => b.created_at.localeCompare(a.created_at)),
      availability: seed.availability.filter((a) => a.vendor_id === vendor.id),
    };
  },
  async searchVendors(f): Promise<SearchResult> {
    const city = f.city ? seed.cities.find((c) => c.slug === f.city) : undefined;
    const origin = f.near ?? (city ? { lat: city.lat, lng: city.lng } : undefined);
    const { vendors, unavailable } = await pool();
    const all: VendorCard[] = vendors
      .map(applyVendorOverride)
      .filter((v) => matches(v, f, unavailable))
      .map((v) => ({ ...v, distance_km: origin ? +distanceKm(origin, v).toFixed(1) : undefined }));
    const sorted = sortCards(all, f);
    const featured = sorted
      .filter((v) => v.tier === "featured")
      .sort((a, b) => recommendedScore(b) - recommendedScore(a))
      .slice(0, 3);
    const start = (f.page - 1) * PAGE_SIZE;
    return { featured, results: sorted.slice(start, start + PAGE_SIZE), total: sorted.length, page: f.page, pageSize: PAGE_SIZE };
  },
  async similarVendors(vendor, limit = 4) {
    return (await pool()).vendors
      .map(applyVendorOverride)
      .filter((v) => v.id !== vendor.id && v.category_slugs.some((c) => vendor.category_slugs.includes(c)))
      .map((v) => ({ v, score: (v.city_slug === vendor.city_slug ? 2 : 0) + recommendedScore(v) / 10 }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.v);
  },
};
