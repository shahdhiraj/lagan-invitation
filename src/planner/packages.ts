/**
 * A vendor's stated package terms and the one estimate made from them. Amounts are in whatever unit the caller holds
 * (the vendor's profile stores rupees, the public Package record paisa); percentages come only from the vendor.
 * Nothing is assumed: an unstated charge is not added, and is reported as unstated.
 */
import { FieldError, isDate } from "./schema.ts";

export type Season = { from: string; to: string; price: number };
export type AddOn = { name: string; price: number };
export type TaxStatus = "unknown" | "included" | "excluded";

export type PackageTerms = {
  per: "plate" | "package";
  minGuests: number;
  hallRental: number;
  serviceChargePct: number;
  taxStatus: TaxStatus;
  /** only used when tax is "excluded" */
  taxPct: number;
  /** the deposit the vendor asks for, percent; null when not stated */
  advancePct: number | null;
  decoration: boolean | null;
  stage: boolean | null;
  exclusions: string[];
  cancellation: string;
  validUntil: string;
  seasons: Season[];
  addOns: AddOn[];
  /** ISO date the package price was last set, kept by the server */
  priceDate: string;
};

const MAX = 1_000_000_000;

const whole = (field: string, v: unknown, max = MAX) => {
  if (v === undefined || v === null || v === "") return 0;
  const n = Number(v);
  if (!Number.isInteger(n) || n < 0 || n > max) throw new FieldError(field, `${field} must be a whole number between 0 and ${max}.`);
  return n;
};
const percent = (field: string, v: unknown) => {
  const n = v === undefined || v === null || v === "" ? 0 : Number(v);
  if (!Number.isFinite(n) || n < 0 || n > 100) throw new FieldError(field, `${field} must be between 0 and 100.`);
  return Math.round(n * 100) / 100;
};
const words = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const day = (field: string, v: unknown) => {
  const s = words(v, 10);
  if (s && !isDate(s)) throw new FieldError(field, `${field} must be a date like 2026-12-05.`);
  return s;
};
const yesNo = (v: unknown) => (typeof v === "boolean" ? v : null);
const rows = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max) : []).map((x) => (x && typeof x === "object" ? x : {}) as Record<string, unknown>);

/** terms from untrusted input, or null when the vendor stated none */
export function cleanTerms(input: unknown): PackageTerms | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  const seasons = rows(o.seasons, 8)
    .map((x) => ({ from: day("season start", x.from), to: day("season end", x.to), price: whole("season price", x.price) }))
    .filter((x) => x.from && x.to && x.price);
  for (const s of seasons) if (s.to < s.from) throw new FieldError("seasons", "A season ends before it starts.");
  return {
    per: o.per === "plate" ? "plate" : "package",
    minGuests: whole("minimum guests", o.minGuests, 20_000),
    hallRental: whole("hall rental", o.hallRental),
    serviceChargePct: percent("service charge", o.serviceChargePct),
    taxStatus: o.taxStatus === "included" || o.taxStatus === "excluded" ? o.taxStatus : "unknown",
    taxPct: o.taxStatus === "excluded" ? percent("tax", o.taxPct) : 0,
    advancePct: o.advancePct === null || o.advancePct === undefined || o.advancePct === "" ? null : percent("deposit", o.advancePct),
    decoration: yesNo(o.decoration),
    stage: yesNo(o.stage),
    exclusions: (Array.isArray(o.exclusions) ? o.exclusions : []).map((x) => words(x, 100)).filter(Boolean).slice(0, 12),
    cancellation: words(o.cancellation, 500),
    validUntil: day("valid until", o.validUntil),
    seasons,
    addOns: rows(o.addOns, 20)
      .map((x) => ({ name: words(x.name, 60), price: whole("add-on price", x.price) }))
      .filter((x) => x.name),
    priceDate: day("price date", o.priceDate),
  };
}

/** the same terms with every amount multiplied (rupees to paisa) */
export function scaleTerms(t: PackageTerms, by: number): PackageTerms {
  return {
    ...t,
    hallRental: t.hallRental * by,
    seasons: t.seasons.map((s) => ({ ...s, price: s.price * by })),
    addOns: t.addOns.map((a) => ({ ...a, price: a.price * by })),
  };
}

export type PackageEstimate = {
  /** the guests billed: never fewer than the package's minimum */
  guests: number;
  unit: number;
  season: Season | null;
  base: number;
  rental: number;
  addOns: number;
  serviceCharge: number;
  tax: number;
  total: number;
  deposit: number | null;
  taxUnknown: boolean;
  expired: boolean;
};

/** null when there is nothing to calculate: no price, or a per-plate package with no guest count */
export function packageEstimate(
  pkg: { price: number; per: "plate" | "package"; terms?: PackageTerms | null },
  q: { guests?: number; date?: string; addOns?: number[]; today?: string },
): PackageEstimate | null {
  const t = pkg.terms;
  const season = (q.date && t?.seasons.find((s) => s.from <= q.date! && q.date! <= s.to)) || null;
  const unit = season?.price ?? pkg.price;
  if (!unit) return null;
  if (pkg.per === "plate" && !q.guests) return null;
  const guests = Math.max(q.guests ?? 0, t?.minGuests ?? 0);
  const base = pkg.per === "plate" ? unit * guests : unit;
  const rental = t?.hallRental ?? 0;
  const addOns = (q.addOns ?? []).reduce((s, i) => s + (t?.addOns[i]?.price ?? 0), 0);
  const serviceCharge = Math.round(((base + rental + addOns) * (t?.serviceChargePct ?? 0)) / 100);
  const tax = t?.taxStatus === "excluded" ? Math.round(((base + rental + addOns + serviceCharge) * t.taxPct) / 100) : 0;
  const total = base + rental + addOns + serviceCharge + tax;
  return {
    guests,
    unit,
    season,
    base,
    rental,
    addOns,
    serviceCharge,
    tax,
    total,
    deposit: t?.advancePct === null || t?.advancePct === undefined ? null : Math.round((total * t.advancePct) / 100),
    taxUnknown: !t || t.taxStatus === "unknown" || (t.taxStatus === "excluded" && !t.taxPct),
    expired: Boolean(t?.validUntil && q.today && t.validUntil < q.today),
  };
}

/* ---------- a venue's spaces and menus ---------- */

export type Space = { name: string; setting: "indoor" | "outdoor" | "ceremony"; seated: number; floating: number };
export type VenueMenu = { name: string; diet: "veg" | "nonveg" | "vegan"; dishes: string };
export type VenueProfile = { spaces: Space[]; menus: VenueMenu[]; landmark: string };

export function cleanVenueProfile(input: unknown): VenueProfile {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return {
    spaces: rows(o.spaces, 12)
      .map((x) => ({
        name: words(x.name, 60),
        setting: x.setting === "outdoor" || x.setting === "ceremony" ? x.setting : ("indoor" as Space["setting"]),
        seated: whole("seated", x.seated, 20_000),
        floating: whole("floating", x.floating, 30_000),
      }))
      .filter((x) => x.name),
    menus: rows(o.menus, 10)
      .map((x) => ({ name: words(x.name, 60), diet: x.diet === "nonveg" || x.diet === "vegan" ? x.diet : ("veg" as VenueMenu["diet"]), dishes: words(x.dishes, 600) }))
      .filter((x) => x.name),
    landmark: words(o.landmark, 160),
  };
}
