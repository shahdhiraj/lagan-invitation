/**
 * The planner's reference figures.
 *
 * ALLOWANCES are editable *estimated planning allowances* supplied for this product. They are not market averages,
 * not quotations and not any provider's price; every screen that shows them says so.
 */
import type { BudgetCategory, ServiceLevel } from "./types.ts";

const rs = (rupees: number) => rupees * 100; // paisa

export type AllowanceUnit = "per_guest" | "per_package" | "per_event";
export type Allowance = { key: string; category: BudgetCategory; unit: AllowanceUnit; min: number; max: number; open?: boolean };

export const CATERING_BANDS: Record<ServiceLevel, { min: number; max: number }> = {
  economy: { min: rs(800), max: rs(1500) },
  standard: { min: rs(1500), max: rs(2500) },
  premium: { min: rs(2500), max: rs(4000) },
};

export const ALLOWANCES: Allowance[] = [
  { key: "photo_video", category: "photography", unit: "per_package", min: rs(40_000), max: rs(300_000) },
  { key: "decoration", category: "decoration", unit: "per_event", min: rs(30_000), max: rs(300_000) },
  { key: "bridal_makeup", category: "makeup", unit: "per_package", min: rs(10_000), max: rs(40_000) },
  { key: "mehendi", category: "mehendi", unit: "per_package", min: rs(5_000), max: rs(25_000) },
  { key: "panche_baja", category: "music", unit: "per_event", min: rs(15_000), max: rs(75_000) },
  { key: "dj_sound", category: "entertainment", unit: "per_event", min: rs(15_000), max: rs(80_000) },
  { key: "transport", category: "transport", unit: "per_package", min: rs(15_000), max: rs(100_000) },
  { key: "ritual", category: "ritual", unit: "per_package", min: rs(10_000), max: rs(50_000) },
  { key: "planner", category: "planner", unit: "per_package", min: rs(30_000), max: rs(200_000), open: true },
];
export const allowance = (key: string) => ALLOWANCES.find((a) => a.key === key)!;

/**
 * A suggested split of a total budget, as shares of the product's sample 15 lakh plan. It leaves part unallocated on
 * purpose. The couple edits every line.
 */
export const SUGGESTED_SPLIT: [BudgetCategory, number][] = [
  ["venue_catering", 550], ["decoration", 150], ["photography", 120], ["makeup", 50], ["clothing", 100], ["jewellery", 200],
  ["music", 50], ["transport", 40], ["ritual", 30], ["invitations", 30], ["contingency", 80],
];
export const SPLIT_BASE = 1500;

export function suggestedAllocation(budget: number): Record<string, number> {
  if (!budget) return {};
  // whole rupees, so the lines read cleanly
  return Object.fromEntries(SUGGESTED_SPLIT.map(([c, part]) => [c, Math.floor((budget * part) / SPLIT_BASE / 100) * 100]));
}

/** the wizard's budget choices: [id, lower, upper] in paisa (0 = open) */
/** the amounts offered with one tap, in paisa; any other figure can be typed */
export const BUDGET_PRESETS = [1, 3, 5, 8, 10, 15, 20, 25, 35, 50, 100].map((lakh) => rs(lakh * 100_000));
export const GUEST_PRESETS = [50, 100, 150, 200, 300, 500, 750, 1000];

/** venue-by-plate search bands: [id, min, max] in rupees (0 = open) */
export const PLATE_BANDS: [string, number, number][] = [
  ["under1500", 0, 1499],
  ["1500to2000", 1500, 2000],
  ["2000to3000", 2000, 3000],
  ["over3000", 3001, 0],
];

export const PACKAGE_SERVICES = ["venue_catering", "decoration", "photo_video", "bridal_makeup", "groom_styling", "mehendi", "panche_baja", "dj_sound", "ritual", "transport", "accommodation", "invitation", "planner"] as const;
export type PackageService = (typeof PACKAGE_SERVICES)[number];

export type PackageTemplate = { slug: string; guests: number; level: ServiceLevel; services: PackageService[] };

const base: PackageService[] = ["venue_catering", "decoration", "photo_video", "bridal_makeup", "ritual", "invitation"];

/** Planning templates: a starting list of services. They are not packages offered or approved by any provider. */
export const PACKAGES: PackageTemplate[] = [
  { slug: "small-family", guests: 75, level: "economy", services: ["venue_catering", "decoration", "photo_video", "bridal_makeup", "ritual", "invitation"] },
  { slug: "essential", guests: 200, level: "economy", services: [...base, "panche_baja"] },
  { slug: "traditional-nepali", guests: 300, level: "standard", services: [...base, "mehendi", "panche_baja", "transport"] },
  { slug: "mithila", guests: 400, level: "standard", services: [...base, "mehendi", "panche_baja", "transport", "accommodation"] },
  { slug: "newari", guests: 300, level: "standard", services: [...base, "panche_baja", "transport"] },
  { slug: "standard", guests: 300, level: "standard", services: [...base, "groom_styling", "mehendi", "dj_sound", "transport"] },
  { slug: "premium", guests: 400, level: "premium", services: [...base, "groom_styling", "mehendi", "panche_baja", "dj_sound", "transport"] },
  { slug: "luxury", guests: 500, level: "premium", services: [...base, "groom_styling", "mehendi", "panche_baja", "dj_sound", "transport", "accommodation", "planner"] },
  { slug: "destination", guests: 120, level: "standard", services: [...base, "mehendi", "dj_sound", "transport", "accommodation", "planner"] },
  // the couple's own: nothing chosen until they choose it
  { slug: "custom", guests: 200, level: "standard", services: [] },
];
export const packageBySlug = (slug: string) => PACKAGES.find((x) => x.slug === slug);
