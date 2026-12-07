/**
 * The estimate a couple builds from a package: their choices in, bill lines and totals out. Prices come only from the
 * product's planning allowances or from what the couple typed; a service with neither is listed without a price.
 * All amounts are integer paisa.
 */
import { PACKAGE_SERVICES, type PackageService, type PackageTemplate } from "./data.ts";
import { CONTINGENCY_PCT, estimateCost, quotationTotals, sum } from "./finance.ts";
import { SERVICE_LEVELS, type QuoteLine, type ServiceLevel } from "./types.ts";

/** the inputs are kept as the strings the person typed, so a half-typed figure is not rewritten under them */
export type ServiceChoice = { on: boolean; level: ServiceLevel | ""; qty: string; rate: string; note: string };
export type ExtraItem = { name: string; qty: string; rate: string };

export type EstimateDraft = {
  slug: string;
  guests: string;
  ceremonies: string;
  level: ServiceLevel;
  rows: Record<PackageService, ServiceChoice>;
  extras: ExtraItem[];
  contingency: boolean;
  discount: string;
  servicePct: string;
  taxPct: string;
  advance: string;
  client: string;
  phone: string;
  /** ISO AD */
  date: string;
  place: string;
  notes: string;
};

export const MAX_EXTRAS = 25;
const MAX_GUESTS = 20_000;
const MAX_QTY = 100_000;
const MAX_RUPEES = 100_000_000;

export function newDraft(template: PackageTemplate): EstimateDraft {
  return {
    slug: template.slug,
    guests: String(template.guests),
    ceremonies: "2",
    level: template.level,
    rows: Object.fromEntries(PACKAGE_SERVICES.map((s) => [s, { on: template.services.includes(s), level: "", qty: "", rate: "", note: "" }])) as EstimateDraft["rows"],
    extras: [],
    contingency: true,
    discount: "",
    servicePct: "",
    taxPct: "",
    advance: "",
    client: "",
    phone: "",
    date: "",
    place: "",
    notes: "",
  };
}

/** a typed number, never negative, never past `max`; blank and nonsense are 0 */
export function typed(v: string, max: number): number {
  const n = Number(v.replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0;
}
const count = (v: string, max: number) => Math.trunc(typed(v, max));
const paisa = (v: string) => Math.round(typed(v, MAX_RUPEES) * 100);

export const guestCount = (d: EstimateDraft) => count(d.guests, MAX_GUESTS);
export const ceremonyCount = (d: EstimateDraft) => Math.max(1, count(d.ceremonies, 20));

/** what one unit of a service plans at, from the allowances; null when there is no allowance for it */
export function allowanceRate(service: PackageService, level: ServiceLevel): { low: number; plan: number; high: number } | null {
  const line = estimateCost({ guests: 1, level, mealEvents: 1, services: [service] }).lines[0];
  return line ? { low: line.low, plan: line.plan, high: line.high } : null;
}

/** how many units a service needs before anyone changes it: plates, ceremonies, or one */
export function autoQty(service: PackageService, d: EstimateDraft): number {
  if (service === "venue_catering") return guestCount(d) * ceremonyCount(d);
  if (service === "decoration") return ceremonyCount(d);
  return 1;
}

export type PriceSource = "allowance" | "own" | "none";
export type BillLine = {
  key: string;
  /** empty for the couple's own items and for the contingency */
  service: PackageService | "";
  kind: "service" | "extra" | "contingency";
  name: string;
  note: string;
  qty: number;
  unitPrice: number;
  amount: number;
  source: PriceSource;
};

export type Bill = {
  lines: BillLine[];
  totals: ReturnType<typeof quotationTotals>;
  /** the same bill at the low and high end of the allowances */
  low: number;
  high: number;
  charges: { discount: number; serviceChargePct: number; taxPct: number; deposit: number };
};

export function buildBill(d: EstimateDraft): Bill {
  const lines: BillLine[] = [];
  const low: number[] = [];
  const high: number[] = [];
  for (const service of PACKAGE_SERVICES) {
    const c = d.rows[service];
    if (!c.on) continue;
    const range = allowanceRate(service, c.level || d.level);
    const own = paisa(c.rate);
    const qty = c.qty.trim() ? count(c.qty, MAX_QTY) : autoQty(service, d);
    const unitPrice = own || range?.plan || 0;
    lines.push({ key: service, service, kind: "service", name: "", note: c.note.trim(), qty, unitPrice, amount: qty * unitPrice, source: own ? "own" : range ? "allowance" : "none" });
    low.push(qty * (own || range?.low || 0));
    high.push(qty * (own || range?.high || 0));
  }
  d.extras.forEach((e, i) => {
    const name = e.name.trim();
    if (!name) return;
    const qty = e.qty.trim() ? count(e.qty, MAX_QTY) : 1;
    const unitPrice = paisa(e.rate);
    lines.push({ key: `extra-${i}`, service: "", kind: "extra", name, note: "", qty, unitPrice, amount: qty * unitPrice, source: unitPrice ? "own" : "none" });
    low.push(qty * unitPrice);
    high.push(qty * unitPrice);
  });

  const percent = (amount: number) => Math.round((amount * CONTINGENCY_PCT) / 100);
  const spare = percent(sum(lines.map((l) => l.amount)));
  if (d.contingency && spare > 0) {
    lines.push({ key: "contingency", service: "", kind: "contingency", name: "", note: "", qty: 1, unitPrice: spare, amount: spare, source: "allowance" });
    low.push(percent(sum(low)));
    high.push(percent(sum(high)));
  }

  const charges = { discount: paisa(d.discount), serviceChargePct: typed(d.servicePct, 100), taxPct: typed(d.taxPct, 100), deposit: paisa(d.advance) };
  const totalsAt = (amounts: number[]) => quotationTotals({ ...charges, items: amounts.map((a) => ({ name: "", qty: 1, unitPrice: a, included: false })) });
  return { lines, charges, totals: totalsAt(lines.map((l) => l.amount)), low: totalsAt(low).total, high: totalsAt(high).total };
}

/** the bill as the lines of a stored quotation; `label` names each line in the reader's language */
export function billItems(bill: Bill, label: (l: BillLine) => string): QuoteLine[] {
  return bill.lines.map((l) => ({ name: label(l).slice(0, 120), qty: l.qty, unitPrice: l.unitPrice, included: false }));
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");
const level = (v: unknown, other: ServiceLevel | "") => ((SERVICE_LEVELS as readonly unknown[]).includes(v) ? (v as ServiceLevel) : other);

/** a draft read back from storage: unknown fields dropped, missing ones filled from the template */
export function readDraft(input: unknown, template: PackageTemplate): EstimateDraft {
  const base = newDraft(template);
  const o = (input && typeof input === "object" ? input : null) as Record<string, unknown> | null;
  if (!o) return base;
  const rows = (o.rows && typeof o.rows === "object" ? o.rows : {}) as Record<string, Record<string, unknown> | undefined>;
  for (const s of PACKAGE_SERVICES) {
    const r = rows[s];
    if (r) base.rows[s] = { on: r.on === true, level: level(r.level, ""), qty: text(r.qty, 12), rate: text(r.rate, 16), note: text(r.note, 160) };
  }
  const extras = (Array.isArray(o.extras) ? o.extras : []).slice(0, MAX_EXTRAS).map((raw) => {
    const e = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    return { name: text(e.name, 100), qty: text(e.qty, 12), rate: text(e.rate, 16) };
  });
  return {
    ...base,
    guests: text(o.guests, 8),
    ceremonies: text(o.ceremonies, 4),
    level: level(o.level, base.level) as ServiceLevel,
    extras,
    contingency: o.contingency !== false,
    discount: text(o.discount, 16),
    servicePct: text(o.servicePct, 6),
    taxPct: text(o.taxPct, 6),
    advance: text(o.advance, 16),
    client: text(o.client, 100),
    phone: text(o.phone, 30),
    date: /^\d{4}-\d{2}-\d{2}$/.test(String(o.date)) ? String(o.date) : "",
    place: text(o.place, 160),
    notes: text(o.notes, 600),
  };
}
