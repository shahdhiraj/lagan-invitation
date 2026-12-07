import { isIsoDate } from "./bsdate";
import { FAITHS, type Faith, type SearchFilters, type SortKey } from "./types";

const SORTS: SortKey[] = ["recommended", "price_asc", "price_desc", "rating", "distance", "response"];
export const PAGE_SIZE = 12;

type Raw = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined): string | undefined {
  const s = Array.isArray(v) ? v[0] : v;
  return s && s.trim() ? s.trim() : undefined;
}

function posInt(v: string | undefined, max = 10_000_000): number | undefined {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? Math.min(Math.floor(n), max) : undefined;
}

/** Parse URL search params into validated filters. Unknown or bad values are dropped, never trusted. */
export function parseFilters(raw: Raw): SearchFilters {
  const near = one(raw.near)?.split(",").map(Number);
  const faith = one(raw.faith);
  const sort = one(raw.sort) as SortKey | undefined;
  const ratingN = Number(one(raw.rating));
  const nearOk = near && near.length === 2 && near.every(Number.isFinite) && Math.abs(near[0]) <= 90 && Math.abs(near[1]) <= 180;
  const date = one(raw.date);
  return {
    q: one(raw.q)?.slice(0, 80),
    category: one(raw.category)?.slice(0, 40),
    city: one(raw.city)?.slice(0, 40),
    date: isIsoDate(date) ? date : undefined,
    min: posInt(one(raw.min)),
    max: posInt(one(raw.max)),
    guests: posInt(one(raw.guests), 10_000),
    faith: faith && (FAITHS as string[]).includes(faith) ? (faith as Faith) : undefined,
    rating: ratingN >= 1 && ratingN <= 5 ? ratingN : undefined,
    verified: one(raw.verified) === "1",
    near: nearOk ? { lat: near![0], lng: near![1] } : undefined,
    sort: sort && SORTS.includes(sort) ? sort : "recommended",
    page: posInt(one(raw.page), 1000) ?? 1,
  };
}

/** Turn filters back into a query string (for links, pagination, map/list toggle). */
export function filtersToQuery(f: Partial<SearchFilters>, overrides: Record<string, string | undefined> = {}): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.category) p.set("category", f.category);
  if (f.city) p.set("city", f.city);
  if (f.date) p.set("date", f.date);
  if (f.min) p.set("min", String(f.min));
  if (f.max) p.set("max", String(f.max));
  if (f.guests) p.set("guests", String(f.guests));
  if (f.faith) p.set("faith", f.faith);
  if (f.rating) p.set("rating", String(f.rating));
  if (f.verified) p.set("verified", "1");
  if (f.near) p.set("near", `${f.near.lat},${f.near.lng}`);
  if (f.sort && f.sort !== "recommended") p.set("sort", f.sort);
  if (f.page && f.page > 1) p.set("page", String(f.page));
  for (const [k, v] of Object.entries(overrides)) {
    if (v === undefined || v === "") p.delete(k);
    else p.set(k, v);
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}

export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}
