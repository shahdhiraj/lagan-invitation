/**
 * Venue search, estimates and recommendations over the marketplace's own vendor records (category "venues").
 * A fact the listing does not state is unknown (null), never assumed. Built-in sample listings are marked as samples
 * and their sample ratings do not count towards a recommendation.
 */
import type { Vendor } from "../lib/types.ts";
import type { Priority, VenueType } from "./types.ts";
import { VENUE_TYPES } from "./types.ts";

export const FACILITIES = ["parking", "outdoor", "indoor", "in_house_catering", "outside_catering", "veg_kitchen", "ac", "generator", "stage", "mandap", "bridal_room", "groom_room", "sound", "kitchen", "restrooms", "accommodation", "accessible"] as const;
export type Facility = (typeof FACILITIES)[number];

export type VenueFacts = {
  slug: string;
  name: string;
  nameNe: string;
  city: string;
  serviceCities: string[];
  lat: number;
  lng: number;
  sample: boolean;
  verified: boolean;
  featured: boolean;
  rating: number | null;
  ratingCount: number;
  capacity: number | null;
  floating: number | null;
  /** paisa */
  perPlateMin: number | null;
  perPlateMax: number | null;
  rental: number | null;
  /** the listing's "from" figure when it does not say what it buys */
  startingPrice: number | null;
  facilities: Record<Facility, boolean | null>;
  types: VenueType[];
  /** ISO date the venue last updated its prices, or "" */
  priceUpdated: string;
};

const numberOr = (v: unknown) => (typeof v === "number" && v > 0 ? v : null);

export function venueFacts(v: Vendor, sample: boolean): VenueFacts {
  const a = v.attributes ?? {};
  const plate = numberOr(a.per_plate_from) ?? (v.price_type === "per_plate" ? numberOr(v.price_from) : null);
  const plateTo = numberOr(a.per_plate_to) ?? (v.price_type === "per_plate" ? numberOr(v.price_to) : null);
  const ymd = numberOr(a.price_updated);
  return {
    slug: v.slug,
    name: v.business_name_en,
    nameNe: v.business_name_ne,
    city: v.city_slug,
    serviceCities: v.service_area_city_slugs,
    lat: v.lat,
    lng: v.lng,
    sample,
    // a sample listing is never presented as a verified business
    verified: !sample && v.verification_status === "verified",
    featured: v.tier === "featured",
    rating: !sample && v.rating_count > 0 ? v.rating_avg : null,
    ratingCount: sample ? 0 : v.rating_count,
    capacity: numberOr(a.capacity),
    floating: numberOr(a.floating),
    perPlateMin: plate,
    perPlateMax: plateTo ?? plate,
    rental: numberOr(a.rental),
    startingPrice: v.price_type !== "per_plate" ? numberOr(v.price_from) : null,
    facilities: Object.fromEntries(FACILITIES.map((f) => [f, typeof a[f] === "boolean" ? (a[f] as boolean) : null])) as Record<Facility, boolean | null>,
    types: VENUE_TYPES.filter((t) => a[`type_${t}`] === true),
    priceUpdated: ymd ? `${String(ymd).slice(0, 4)}-${String(ymd).slice(4, 6)}-${String(ymd).slice(6, 8)}` : "",
  };
}

export type VenueQuery = {
  q?: string;
  city?: string;
  /** ISO AD date */
  date?: string;
  guests?: number;
  /** per-plate range in rupees */
  plateMin?: number;
  plateMax?: number;
  /** only venues that publish no per-plate price */
  onRequest?: boolean;
  /** the most to spend on venue and catering, paisa */
  budget?: number;
  type?: VenueType;
  facilities?: Facility[];
  verified?: boolean;
};

/** per-plate price times guests, plus rental if stated; null when no per-plate price is published */
export function estimatedTotal(v: VenueFacts, guests: number | undefined): number | null {
  if (!guests || v.perPlateMin === null) return null;
  return v.perPlateMin * guests + (v.rental ?? 0);
}

const norm = (s: string) => s.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim();

/** the mandatory conditions. A venue is excluded only on a known fact; what is unknown stays in, and is reported. */
export function matchesVenue(v: VenueFacts, q: VenueQuery, blocked: ReadonlySet<string> = new Set()): boolean {
  if (q.city && v.city !== q.city && !v.serviceCities.includes(q.city)) return false;
  if (q.date && blocked.has(`${v.slug}|${q.date}`)) return false;
  if (q.guests && v.capacity !== null && v.capacity < q.guests && (v.floating ?? 0) < q.guests) return false;
  if (q.onRequest && v.perPlateMin !== null) return false;
  // a per-plate range can only be answered by venues that publish a per-plate price
  if (q.plateMin || q.plateMax) {
    if (v.perPlateMin === null) return false;
    if (q.plateMax && v.perPlateMin > q.plateMax * 100) return false;
    if (q.plateMin && (v.perPlateMax ?? v.perPlateMin) < q.plateMin * 100) return false;
  }
  if (q.budget) {
    const total = estimatedTotal(v, q.guests);
    if (total !== null && total > q.budget) return false;
    if (total === null && v.startingPrice !== null && v.startingPrice > q.budget) return false;
  }
  if (q.type && !v.types.includes(q.type)) return false;
  if (q.facilities?.some((f) => v.facilities[f] !== true)) return false;
  if (q.verified && !v.verified) return false;
  if (q.q) {
    const hay = norm(`${v.name} ${v.nameNe} ${v.city}`);
    if (!norm(q.q).split(" ").every((t) => hay.includes(t))) return false;
  }
  return true;
}

export const WEIGHTS = { budget: 30, capacity: 20, location: 20, facilities: 15, reviews: 10, freshness: 5 } as const;
export type Factor = keyof typeof WEIGHTS;

export type Reason = "within_budget" | "fits_guests" | "in_city" | "serves_city" | "has_facilities" | "rated" | "recent_price";
export type Gap = "no_per_plate" | "no_capacity" | "availability" | "no_reviews" | "price_date" | "facilities_unstated" | "sample_listing";
export type Limitation = "over_budget" | "outside_city" | "large_for_guests";

export type Recommendation = { venue: VenueFacts; score: number; total: number | null; reasons: Reason[]; missing: Gap[]; limitations: Limitation[] };

export function weightsFor(priorities: Priority[] = []): Record<Factor, number> {
  const w: Record<Factor, number> = { ...WEIGHTS };
  priorities.slice(0, 3).forEach((p, i) => {
    const bump = 12 - i * 4;
    if (p === "budget") w.budget += bump;
    else if (p === "location") w.location += bump;
    else if (p === "comfort" || p === "accessibility" || p === "accommodation") w.facilities += bump;
    else if (p === "luxury" || p === "food") w.reviews += bump;
  });
  const total = Object.values(w).reduce((a, b) => a + b, 0);
  return Object.fromEntries(Object.entries(w).map(([k, v]) => [k, (v * 100) / total])) as Record<Factor, number>;
}

export function scoreVenue(v: VenueFacts, q: VenueQuery & { priorities?: Priority[]; today: string }): Recommendation {
  const w = weightsFor(q.priorities);
  const reasons: Reason[] = [];
  const missing: Gap[] = [];
  const limitations: Limitation[] = [];
  const total = estimatedTotal(v, q.guests);
  const part: Record<Factor, number> = { budget: 0, capacity: 0, location: 0, facilities: 0, reviews: 0, freshness: 0 };

  if (v.perPlateMin === null) missing.push("no_per_plate");
  if (q.budget) {
    const cost = total ?? v.startingPrice;
    if (cost !== null) {
      if (cost <= q.budget) {
        // a starting price alone says less than a per-plate price
        part.budget = total === null ? 0.5 : 1;
        reasons.push("within_budget");
      } else {
        part.budget = Math.max(0, 1 - (cost - q.budget) / q.budget);
        limitations.push("over_budget");
      }
    }
  } else if (total !== null || v.startingPrice !== null) part.budget = 0.5;

  if (v.capacity === null) missing.push("no_capacity");
  else if (!q.guests) part.capacity = 0.5;
  else if (v.capacity >= q.guests) {
    const spare = v.capacity / q.guests - 1;
    part.capacity = 1 - Math.min(0.5, spare / 6);
    reasons.push("fits_guests");
    if (spare > 2) limitations.push("large_for_guests");
  }

  if (!q.city) part.location = 0.5;
  else if (v.city === q.city) {
    part.location = 1;
    reasons.push("in_city");
  } else if (v.serviceCities.includes(q.city)) {
    part.location = 0.6;
    reasons.push("serves_city");
    limitations.push("outside_city");
  }

  const wanted: readonly Facility[] = q.facilities?.length ? q.facilities : ["parking", "generator", "bridal_room", "accessible", "in_house_catering"];
  const yes = wanted.filter((f) => v.facilities[f] === true).length;
  part.facilities = yes / wanted.length;
  if (yes) reasons.push("has_facilities");
  if (wanted.some((f) => v.facilities[f] === null)) missing.push("facilities_unstated");

  if (v.verified && v.rating !== null) {
    part.reviews = v.rating / 5;
    reasons.push("rated");
  } else missing.push("no_reviews");

  if (v.priceUpdated) {
    const age = (Date.parse(q.today) - Date.parse(v.priceUpdated)) / 86_400_000;
    part.freshness = age <= 90 ? 1 : age <= 365 ? 0.5 : 0;
    if (age <= 90) reasons.push("recent_price");
  } else missing.push("price_date");

  // availability is only known when the venue has marked the date; an unmarked date is not a promise
  missing.push("availability");
  if (v.sample) missing.push("sample_listing");

  const score = Math.round((Object.keys(WEIGHTS) as Factor[]).reduce((s, k) => s + w[k] * part[k], 0));
  return { venue: v, score, total, reasons, missing, limitations };
}

export type VenueSort = "recommended" | "total" | "plate" | "distance" | "capacity" | "rating" | "updated";
export const VENUE_SORTS: VenueSort[] = ["recommended", "total", "plate", "distance", "capacity", "rating", "updated"];

const km = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
  const r = Math.PI / 180;
  const s = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(s));
};

/** filtered and ordered. Unknown values sort last. Paid placement never changes this order. */
export function rankVenues(
  venues: VenueFacts[],
  q: VenueQuery & { priorities?: Priority[]; today: string; sort?: VenueSort; origin?: { lat: number; lng: number } },
  blocked: ReadonlySet<string> = new Set(),
): Recommendation[] {
  const list = venues.filter((v) => matchesVenue(v, q, blocked)).map((v) => scoreVenue(v, q));
  const last = <T,>(x: T | null | "") => x === null || x === "";
  const by = (get: (r: Recommendation) => number | null, dir: 1 | -1) => (a: Recommendation, b: Recommendation) => {
    const x = get(a);
    const y = get(b);
    if (last(x) || last(y)) return Number(last(x)) - Number(last(y));
    return (x! - y!) * dir;
  };
  const sorts: Record<VenueSort, (a: Recommendation, b: Recommendation) => number> = {
    recommended: (a, b) => b.score - a.score || a.venue.name.localeCompare(b.venue.name),
    total: by((r) => r.total, 1),
    plate: by((r) => r.venue.perPlateMin, 1),
    distance: by((r) => (q.origin ? km(q.origin, r.venue) : null), 1),
    capacity: by((r) => r.venue.capacity, -1),
    rating: by((r) => (r.venue.verified ? r.venue.rating : null), -1),
    updated: by((r) => (r.venue.priceUpdated ? Date.parse(r.venue.priceUpdated) : null), -1),
  };
  return list.sort(sorts[q.sort ?? "recommended"]);
}
