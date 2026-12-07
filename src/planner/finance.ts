/**
 * Every money calculation in the planner. All amounts are integer paisa and percentages are applied once, rounded to
 * the nearest paisa. Nothing here is left to a language model.
 */
import { allowance, CATERING_BANDS, type PackageService } from "./data.ts";
import type { Expense, Payment, Quotation, ServiceLevel, Stay } from "./types.ts";

export const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const pct = (amount: number, percent: number) => Math.round((amount * percent) / 100);

/* ---------- expenses and payments ---------- */

/** what actually left the family's pocket for this payment: only completed money counts, less what came back */
export function netPaid(p: Pick<Payment, "status" | "amount" | "refunded">): number {
  if (p.status === "successful") return p.amount;
  if (p.status === "partial_refund") return Math.max(0, p.amount - p.refunded);
  return 0; // pending, processing, failed, refunded in full
}

/** an expense counted in the budget: not cancelled and not already inside a package that is counted */
export function counts(e: Expense, all: Expense[]): boolean {
  if (e.cancelled) return false;
  if (!e.includedIn || e.includedIn === e.id) return true;
  const parent = all.find((x) => x.id === e.includedIn);
  return !parent || parent.cancelled;
}

/** the agreed amount if there is one, otherwise the estimate (or the quotation when nothing was estimated) */
export function projected(e: Expense): number {
  return e.confirmed ?? (e.estimated || e.quoted);
}

export type ExpenseLine = { expense: Expense; projected: number; paid: number; outstanding: number; counted: boolean };

export type BudgetSummary = {
  budget: number;
  estimated: number;
  projected: number;
  confirmed: number;
  paid: number;
  outstanding: number;
  /** negative when the plan is over budget */
  remaining: number;
  byCategory: { category: string; planned: number; projected: number; paid: number }[];
  byEvent: { eventId: string; projected: number }[];
  byContributor: { contributor: string; projected: number; paid: number }[];
  upcoming: { expense: Expense; outstanding: number }[];
  lines: ExpenseLine[];
};

export function budgetSummary(budget: number, expenses: Expense[], payments: Payment[], allocation: Record<string, number> = {}): BudgetSummary {
  const lines: ExpenseLine[] = expenses.map((e) => {
    const counted = counts(e, expenses);
    const paid = sum(payments.filter((p) => p.expenseId === e.id).map(netPaid));
    // money is owed only on an agreed amount; a cancelled or package-covered line owes nothing
    const outstanding = counted && e.confirmed !== null ? Math.max(0, e.confirmed - paid) : 0;
    return { expense: e, counted, paid, outstanding, projected: counted ? projected(e) : 0 };
  });
  const counted = lines.filter((l) => l.counted);
  const group = <K extends string>(key: (l: ExpenseLine) => K) => {
    const m = new Map<K, ExpenseLine[]>();
    for (const l of lines) m.set(key(l), [...(m.get(key(l)) ?? []), l]);
    return m;
  };
  const cats = group((l) => l.expense.category);
  const categories = new Set([...Object.keys(allocation), ...cats.keys()]);
  const total = sum(counted.map((l) => l.projected));
  return {
    budget,
    estimated: sum(counted.map((l) => l.expense.estimated)),
    projected: total,
    confirmed: sum(counted.map((l) => l.expense.confirmed ?? 0)),
    // paid counts every completed payment, even on a line since cancelled: the money did leave
    paid: sum(lines.map((l) => l.paid)),
    outstanding: sum(lines.map((l) => l.outstanding)),
    remaining: budget - total,
    byCategory: [...categories].map((category) => ({
      category,
      planned: allocation[category] ?? 0,
      projected: sum((cats.get(category) ?? []).map((l) => l.projected)),
      paid: sum((cats.get(category) ?? []).map((l) => l.paid)),
    })),
    byEvent: [...group((l) => l.expense.eventId)].map(([eventId, ls]) => ({ eventId, projected: sum(ls.map((l) => l.projected)) })),
    byContributor: [...group((l) => l.expense.contributor)].map(([contributor, ls]) => ({ contributor, projected: sum(ls.map((l) => l.projected)), paid: sum(ls.map((l) => l.paid)) })),
    upcoming: lines.filter((l) => l.outstanding > 0).sort((a, b) => (a.expense.deadline || "9999").localeCompare(b.expense.deadline || "9999")).map((l) => ({ expense: l.expense, outstanding: l.outstanding })),
    lines,
  };
}

/** Findings the couple can act on. Nothing is changed for them. */
export type Finding =
  | { code: "over_budget"; amount: number }
  | { code: "category_over"; category: string; amount: number }
  | { code: "duplicate"; title: string }
  | { code: "no_contingency" }
  | { code: "missing_category"; category: string }
  | { code: "overpaid"; title: string; amount: number }
  | { code: "cut_target"; amount: number };

export function budgetFindings(s: BudgetSummary, cutPercent = 0): Finding[] {
  const out: Finding[] = [];
  if (s.budget && s.remaining < 0) out.push({ code: "over_budget", amount: -s.remaining });
  for (const c of s.byCategory) if (c.planned && c.projected > c.planned) out.push({ code: "category_over", category: c.category, amount: c.projected - c.planned });
  const seen = new Map<string, number>();
  for (const l of s.lines.filter((x) => x.counted)) {
    const key = `${l.expense.title.toLowerCase()}|${l.expense.eventId}`;
    seen.set(key, (seen.get(key) ?? 0) + 1);
    if (seen.get(key) === 2) out.push({ code: "duplicate", title: l.expense.title });
    if (l.expense.confirmed !== null && l.paid > l.expense.confirmed) out.push({ code: "overpaid", title: l.expense.title, amount: l.paid - l.expense.confirmed });
  }
  const has = (c: string) => s.byCategory.some((x) => x.category === c && (x.projected > 0 || x.planned > 0));
  if (!has("contingency")) out.push({ code: "no_contingency" });
  if (s.lines.length) {
    for (const category of ["venue_catering", "photography", "ritual"] as const) {
      if (!has(category) && !(category === "venue_catering" && has("catering"))) out.push({ code: "missing_category", category });
    }
  }
  if (cutPercent > 0) out.push({ code: "cut_target", amount: pct(s.projected, cutPercent) });
  return out;
}

/* ---------- catering ---------- */

export type CateringInput = {
  adults: number;
  children: number;
  minimumGuarantee: number;
  adultRate: number;
  childRate: number;
  staffMeals: number;
  staffRate: number;
  extraMeals: number;
  beverages: number;
  liveCounters: number;
  venueRental: number;
  rentalIncluded: boolean;
  equipment: number;
  discount: number;
  serviceChargePct: number;
  /** entered from the provider's terms; there is no assumed rate */
  taxPct: number;
};

export type CateringResult = { chargeableGuests: number; food: number; venue: number; addOns: number; discount: number; serviceCharge: number; tax: number; total: number };

export function cateringCost(i: CateringInput): CateringResult {
  const guests = i.adults + i.children;
  // the guarantee is a floor on plates billed; the shortfall is billed at the adult rate
  const shortfall = guests > 0 || i.minimumGuarantee > 0 ? Math.max(0, i.minimumGuarantee - guests) : 0;
  const food = (i.adults + shortfall + i.extraMeals) * i.adultRate + i.children * (i.childRate || i.adultRate) + i.staffMeals * i.staffRate;
  const venue = i.rentalIncluded ? 0 : i.venueRental;
  const addOns = i.beverages + i.liveCounters + i.equipment;
  const before = food + venue + addOns;
  const discount = Math.min(i.discount, before);
  const serviceCharge = pct(before - discount, i.serviceChargePct);
  const tax = pct(before - discount + serviceCharge, i.taxPct);
  return { chargeableGuests: guests + shortfall + i.extraMeals, food, venue, addOns, discount, serviceCharge, tax, total: before - discount + serviceCharge + tax };
}

/* ---------- quotations ---------- */

/** what one line comes to after its own discount; included lines add nothing */
export function lineAmount(x: Quotation["items"][number]) {
  if (x.included) return 0;
  const gross = x.qty * x.unitPrice;
  return gross - Math.min(x.discount ?? 0, gross);
}

export function quotationTotals(q: Pick<Quotation, "items" | "discount" | "serviceChargePct" | "taxPct" | "deposit" | "taxMode">) {
  // an "included" line is part of the price of another line, and an "optional" one has not been chosen: neither is added
  const counted = q.items.filter((x) => !x.included && !x.optional);
  const subtotal = sum(counted.map((x) => x.qty * x.unitPrice));
  const lineDiscounts = subtotal - sum(counted.map(lineAmount));
  const net = subtotal - lineDiscounts;
  const discount = Math.min(q.discount, net);
  const serviceCharge = pct(net - discount, q.serviceChargePct);
  // tax is never worked out until its treatment is stated
  const taxed = q.taxMode !== "pending" && q.taxMode !== "none";
  const tax = taxed ? pct(net - discount + serviceCharge, q.taxPct) : 0;
  const total = net - discount + serviceCharge + tax;
  const optional = sum(q.items.filter((x) => x.optional && !x.included).map(lineAmount));
  return { subtotal, lineDiscounts, discount, serviceCharge, tax, total, balance: Math.max(0, total - q.deposit), optional, taxPending: q.taxMode === "pending" };
}

/* ---------- accommodation ---------- */

export function nights(checkIn: string, checkOut: string): number {
  if (!checkIn || !checkOut) return 0;
  return Math.max(0, Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / 86_400_000));
}
export const stayCost = (s: Pick<Stay, "rooms" | "nightly" | "checkIn" | "checkOut" | "status">) => (s.status === "cancelled" ? 0 : s.rooms * s.nightly * nights(s.checkIn, s.checkOut));

/* ---------- planning estimate from the allowances ---------- */

export type EstimateInput = {
  guests: number;
  level: ServiceLevel;
  /** paisa per plate when the couple has a figure; otherwise the allowance band for the level */
  perPlate?: number;
  /** how many ceremonies serve a meal, and decoration is set up for */
  mealEvents: number;
  services: PackageService[];
};

export type EstimateLine = { service: PackageService; low: number; plan: number; high: number; units: number; basis: "per_guest" | "per_package" | "per_event" | "own_figure" | "not_estimated" };
export type Estimate = { lines: EstimateLine[]; low: number; plan: number; high: number; contingency: number; unpriced: PackageService[] };

const SERVICE_ALLOWANCE: Partial<Record<PackageService, string>> = {
  decoration: "decoration", photo_video: "photo_video", bridal_makeup: "bridal_makeup", mehendi: "mehendi", panche_baja: "panche_baja", dj_sound: "dj_sound", ritual: "ritual", transport: "transport", planner: "planner",
};

export const CONTINGENCY_PCT = 5;

/** the point inside a range that a service level plans with: the low end, the middle or the high end */
const planning = (min: number, max: number, level: ServiceLevel) => (level === "economy" ? min : level === "premium" ? max : Math.round((min + max) / 2));

export function estimateCost(i: EstimateInput): Estimate {
  const events = Math.max(1, i.mealEvents);
  const lines: EstimateLine[] = [];
  const unpriced: PackageService[] = [];
  for (const service of i.services) {
    if (service === "venue_catering") {
      const plates = i.guests * events;
      if (i.perPlate) lines.push({ service, low: plates * i.perPlate, plan: plates * i.perPlate, high: plates * i.perPlate, units: plates, basis: "own_figure" });
      else {
        const b = CATERING_BANDS[i.level];
        lines.push({ service, low: plates * b.min, plan: plates * planning(b.min, b.max, i.level), high: plates * b.max, units: plates, basis: "per_guest" });
      }
      continue;
    }
    const key = SERVICE_ALLOWANCE[service];
    if (!key) {
      unpriced.push(service);
      continue;
    }
    const a = allowance(key);
    const units = a.unit === "per_event" && key === "decoration" ? events : 1;
    lines.push({ service, low: a.min * units, plan: planning(a.min, a.max, i.level) * units, high: a.max * units, units, basis: a.unit });
  }
  const plan = sum(lines.map((l) => l.plan));
  const contingency = pct(plan, CONTINGENCY_PCT);
  // the low and high totals carry their own contingency, so the three figures compare like with like
  const withContingency = (amount: number) => amount + pct(amount, CONTINGENCY_PCT);
  return { lines, unpriced, contingency, low: withContingency(sum(lines.map((l) => l.low))), plan: plan + contingency, high: withContingency(sum(lines.map((l) => l.high))) };
}
