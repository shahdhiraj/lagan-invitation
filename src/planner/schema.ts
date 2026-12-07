/**
 * Validation for everything the planner stores. The server runs every create and update through `clean`, so a request
 * (or an AI proposal) can only ever write known fields, with bounded sizes and sane values.
 */
import { BUDGET_CATEGORIES, DATE_MODES, PRIORITIES, SERVICE_LEVELS, STAGES, TRADITIONS, VENUE_TYPES } from "./types.ts";
import type { Answers, Kind, PlannedEvent } from "./types.ts";
import { PACKAGE_SERVICES } from "./data.ts";

export class FieldError extends Error {
  field: string;
  constructor(field: string, message: string) {
    super(message);
    this.field = field;
  }
}

type Rule =
  | { t: "text"; max: number; required?: boolean; multiline?: boolean }
  | { t: "int"; max: number; min: number; def: number }
  | { t: "money" }
  | { t: "money?" }
  | { t: "pct" }
  | { t: "bool" }
  | { t: "date" }
  | { t: "time" }
  | { t: "datetime" }
  | { t: "enum"; of: readonly string[] }
  | { t: "ids"; max: number }
  | { t: "lines" }
  | { t: "steps" };

export const MAX_MONEY = 100_000_000_000; // Rs. 100 crore in paisa
export const MAX_LINES = 100;
export const UNITS = ["fixed", "plate", "guest", "event", "package", "day", "hour", "item", "vehicle", "room_night"] as const;

const text = (max: number, extra: { required?: boolean; multiline?: boolean } = {}): Rule => ({ t: "text", max, ...extra });
const int = (max: number, def = 0, min = 0): Rule => ({ t: "int", max, def, min });
const one = (...of: string[]): Rule => ({ t: "enum", of });
const oneOf = (of: readonly string[]): Rule => ({ t: "enum", of });
const money: Rule = { t: "money" };
const bool: Rule = { t: "bool" };
const date: Rule = { t: "date" };
const time: Rule = { t: "time" };

export const PAYMENT_METHODS = ["cash", "bank", "esewa", "khalti", "fonepay", "cheque", "other"] as const;
export const PAYMENT_STATUSES = ["pending", "processing", "successful", "failed", "refunded", "partial_refund"] as const;
export const GUEST_STATUSES = ["pending", "attending", "declined", "maybe"] as const;
export const SIDES = ["bride", "groom", "both"] as const;
export const CONTRIBUTORS = ["shared", "bride", "groom", "family", "other"] as const;
export const TASK_STAGES = ["six_months", "three_months", "one_month", "final_week", "wedding_day", "after"] as const;
export const TASK_STATUSES = ["todo", "doing", "done"] as const;
export const PRIORITY_LEVELS = ["normal", "low", "high"] as const;
export const SHORTLIST_DECISIONS = ["", "proposed", "approved", "rejected"] as const;
export const QUOTE_STATUSES = ["draft", "sent", "awaiting", "received", "review", "negotiating", "accepted", "declined", "expired"] as const;
export const BOOKING_STATUSES = ["inquiry", "availability_pending", "tentative", "deposit_pending", "confirmed", "in_progress", "completed", "cancelled"] as const;
export const STAY_TYPES = ["hotel", "resort", "guest_house", "family"] as const;
export const STAY_STATUSES = ["planned", "requested", "booked", "paid", "cancelled"] as const;
export const TRIP_TYPES = ["janti_bus", "guest_bus", "bride_car", "groom_car", "hotel_transfer", "airport_transfer", "family", "vendor"] as const;
export const TRIP_STATUSES = ["planned", "requested", "booked", "done", "cancelled"] as const;
export const COURSES = ["welcome", "starter", "snack", "nepali", "newari", "mithila", "main", "rice_bread", "salad", "dessert", "sweet", "live", "beverage"] as const;
export const DIETS = ["veg", "nonveg", "vegan"] as const;

export const SCHEMA: Record<Kind, Record<string, Rule>> = {
  event: {
    key: text(40), name: text(80, { required: true }), date, start: time, end: time, venue: text(120), venueSlug: text(80), guests: int(20_000),
    coordinator: text(80), vendors: text(300), equipment: text(300), catering: text(300), notes: text(1000, { multiline: true }),
  },
  expense: {
    title: text(100, { required: true }), category: oneOf(BUDGET_CATEGORIES), eventId: text(40), vendor: text(100), estimated: money, quoted: money,
    confirmed: { t: "money?" }, deadline: date, method: one("", ...PAYMENT_METHODS), contributor: oneOf(CONTRIBUTORS), receipt: text(200), notes: text(800, { multiline: true }), cancelled: bool, includedIn: text(40),
  },
  payment: {
    expenseId: text(40, { required: true }), amount: money, refunded: money, date, method: oneOf(PAYMENT_METHODS), status: oneOf(PAYMENT_STATUSES), reference: text(100), notes: text(300),
  },
  task: {
    title: text(140, { required: true }), description: text(800, { multiline: true }), assignee: text(80), due: date, stage: one("", ...TASK_STAGES), category: text(40),
    priority: oneOf(PRIORITY_LEVELS), status: oneOf(TASK_STATUSES), eventId: text(40), vendor: text(100), notes: text(800, { multiline: true }),
  },
  guest: {
    name: text(100, { required: true }), phone: text(20), email: text(120), group: text(80), side: one("both", "bride", "groom"), party: int(50, 1, 1), events: { t: "ids", max: 30 },
    status: oneOf(GUEST_STATUSES), attending: int(50), meal: one("", ...DIETS), accommodation: bool, transport: bool, tableId: text(40), vip: bool, accessible: bool, notes: text(400), invitedOn: date,
  },
  table: { name: text(60, { required: true }), size: int(100, 8, 1), side: one("both", "bride", "groom"), vip: bool, accessible: bool },
  quotation: {
    vendor: text(100, { required: true }), vendorSlug: text(80), service: text(100), status: oneOf(QUOTE_STATUSES), date, guests: int(20_000), items: { t: "lines" },
    discount: money, serviceChargePct: { t: "pct" }, taxPct: { t: "pct" }, deposit: money, terms: text(2000, { multiline: true }), cancellation: text(1500, { multiline: true }), validUntil: date, notes: text(800, { multiline: true }),
    subject: text(160), intro: text(600, { multiline: true }), eventName: text(100), eventTime: time, location: text(160), taxMode: one("", "pending", "none", "rate"), taxLabel: text(30),
    inclusions: text(1500, { multiline: true }), exclusions: text(1500, { multiline: true }), paymentSteps: { t: "steps" }, representative: text(80), representativeRole: text(60),
  },
  booking: { vendor: text(100, { required: true }), vendorSlug: text(80), service: text(100), date, guests: int(20_000), amount: money, deposit: money, status: oneOf(BOOKING_STATUSES), notes: text(800, { multiline: true }) },
  stay: {
    name: text(120, { required: true }), type: oneOf(STAY_TYPES), allocation: text(500, { multiline: true }), rooms: int(1000, 1, 1), roomType: text(60), capacity: int(20, 2, 1),
    checkIn: date, checkOut: date, nightly: money, meals: bool, status: oneOf(STAY_STATUSES), notes: text(500, { multiline: true }),
  },
  trip: {
    type: oneOf(TRIP_TYPES), vendor: text(100), capacity: int(200, 1, 1), driver: text(80), driverPhone: text(20), pickup: text(160), destination: text(160), departAt: { t: "datetime" },
    passengers: int(2000), price: money, status: oneOf(TRIP_STATUSES), notes: text(500, { multiline: true }),
  },
  shortlist: { vendorSlug: text(80, { required: true }), name: text(120, { required: true }), notes: text(300), decision: oneOf(SHORTLIST_DECISIONS) },
  menu: { eventId: text(40), course: oneOf(COURSES), name: text(100, { required: true }), diet: oneOf(DIETS), allergens: text(120), perPlate: money, approved: bool, notes: text(300) },
  comment: { itemId: text(40, { required: true }), text: text(600, { required: true, multiline: true }), author: text(80) },
};

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATETIME_RE = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/;

function realDate(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  const x = new Date(Date.UTC(y, m - 1, d));
  return x.getUTCFullYear() === y && x.getUTCMonth() === m - 1 && x.getUTCDate() === d;
}

export function isDate(v: unknown): v is string {
  return typeof v === "string" && DATE_RE.test(v) && realDate(v);
}

const str = (v: unknown, multiline = false) => {
  const s = typeof v === "string" ? v.trim() : "";
  return multiline ? s : s.replace(/\s+/g, " ");
};

function num(field: string, v: unknown, min: number, max: number, def: number): number {
  if (v === undefined || v === null || v === "") return def;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new FieldError(field, `${field} must be a whole number between ${min} and ${max}.`);
  return n;
}

function value(field: string, rule: Rule, v: unknown): unknown {
  switch (rule.t) {
    case "text": {
      const s = str(v, rule.multiline);
      if (s.length > rule.max) throw new FieldError(field, `${field} is too long (${rule.max} characters at most).`);
      if (rule.required && !s) throw new FieldError(field, `${field} is required.`);
      return s;
    }
    case "int":
      return num(field, v, rule.min, rule.max, rule.def);
    case "money":
      return num(field, v, 0, MAX_MONEY, 0);
    case "money?":
      return v === null || v === undefined || v === "" ? null : num(field, v, 0, MAX_MONEY, 0);
    case "pct": {
      const n = v === undefined || v === "" || v === null ? 0 : Number(v);
      if (!Number.isFinite(n) || n < 0 || n > 100) throw new FieldError(field, `${field} must be between 0 and 100.`);
      return Math.round(n * 100) / 100;
    }
    case "bool":
      return v === true;
    case "date": {
      const s = str(v);
      if (s && !isDate(s)) throw new FieldError(field, `${field} must be a date like 2026-12-05.`);
      return s;
    }
    case "time": {
      const s = str(v);
      if (s && !TIME_RE.test(s)) throw new FieldError(field, `${field} must be a time like 17:30.`);
      return s;
    }
    case "datetime": {
      const s = str(v);
      if (s && !(DATETIME_RE.test(s) && realDate(s.slice(0, 10)))) throw new FieldError(field, `${field} must be a date and time.`);
      return s;
    }
    case "enum": {
      // the first allowed value is the default
      if (v === undefined || v === null || (v === "" && !rule.of.includes(""))) return rule.of[0];
      if (typeof v !== "string" || !rule.of.includes(v)) throw new FieldError(field, `${field} is not one of the allowed values.`);
      return v;
    }
    case "ids":
      return Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string" && x.length <= 40))].slice(0, rule.max) : [];
    case "lines": {
      if (v === undefined) return [];
      if (!Array.isArray(v) || v.length > MAX_LINES) throw new FieldError(field, `A quotation can have up to ${MAX_LINES} lines.`);
      return v.map((raw) => {
        const x = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
        return {
          name: value("item name", text(120, { required: true }), x.name),
          qty: num("quantity", x.qty, 0, 100_000, 1),
          unitPrice: num("unit price", x.unitPrice, 0, MAX_MONEY, 0),
          included: x.included === true,
          optional: x.optional === true,
          detail: value("item detail", text(400, { multiline: true }), x.detail) as string,
          unit: value("unit", text(20), x.unit) as string,
          discount: num("line discount", x.discount, 0, MAX_MONEY, 0),
        };
      });
    }
    case "steps": {
      if (v === undefined) return [];
      if (!Array.isArray(v) || v.length > 10) throw new FieldError(field, "A payment schedule can have up to 10 steps.");
      return v.map((raw) => {
        const x = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
        return {
          label: value("payment step", text(80, { required: true }), x.label),
          pct: value("payment percentage", { t: "pct" }, x.pct),
          amount: num("payment amount", x.amount, 0, MAX_MONEY, 0),
          due: value("payment due", text(80), x.due),
        };
      });
    }
  }
}

/**
 * A stored record of `kind` from untrusted input. With `current` (an update) only the fields present in `input` change;
 * unknown fields are dropped either way.
 */
export function clean(kind: Kind, input: unknown, current?: Record<string, unknown>): Record<string, unknown> {
  const rules = SCHEMA[kind];
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [field, rule] of Object.entries(rules)) {
    if (current && !(field in o) && current[field] !== undefined) out[field] = current[field];
    else out[field] = value(field, rule, o[field]);
  }
  return out;
}

/* ---------- onboarding answers ---------- */

const list = <T extends string>(v: unknown, of: readonly T[]): T[] => (Array.isArray(v) ? [...new Set(v.filter((x): x is T => (of as readonly string[]).includes(x)))] : []);
const pick = <T extends string>(v: unknown, of: readonly T[], def: T): T => ((of as readonly unknown[]).includes(v) ? (v as T) : def);

export const EMPTY_ANSWERS: Answers = {
  brideName: "", groomName: "", language: "en", stage: "exploring", dateMode: "flexible", date: "", month: "",
  province: "", district: "", municipality: "", city: "", neighborhood: "", destination: false,
  guests: 0, brideSide: 0, groomSide: 0, children: 0, needAccommodation: 0, needTransport: 0,
  budget: 0, brideContribution: 0, groomContribution: 0, level: "standard",
  traditions: [], customTradition: "", events: [], venueTypes: [], priorities: [], services: [], arranged: [], servicesPicked: false, strictBudget: false,
};

export function cleanAnswers(input: unknown): Answers {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const t = (k: string, max = 80) => value(k, text(max), o[k]) as string;
  const n = (k: string, max = 20_000) => num(k, o[k], 0, max, 0);
  const month = str(o.month);
  if (month && !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) throw new FieldError("month", "month must look like 2027-02.");
  const events: PlannedEvent[] = (Array.isArray(o.events) ? o.events.slice(0, 20) : []).map((raw) => {
    const x = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    return {
      key: value("event", text(40, { required: true }), x.key) as string,
      name: value("event name", text(80), x.name) as string,
      date: value("event date", date, x.date) as string,
      guests: num("event guests", x.guests, 0, 20_000, 0),
    };
  });
  return {
    brideName: t("brideName"),
    groomName: t("groomName"),
    language: pick(o.language, ["en", "ne", "hi"] as const, "en"),
    stage: pick(o.stage, STAGES, "exploring"),
    dateMode: pick(o.dateMode, DATE_MODES, "flexible"),
    date: value("date", date, o.date) as string,
    month,
    province: t("province"),
    district: t("district"),
    municipality: t("municipality", 100),
    city: t("city"),
    neighborhood: t("neighborhood", 100),
    destination: o.destination === true,
    guests: n("guests"),
    brideSide: n("brideSide"),
    groomSide: n("groomSide"),
    children: n("children"),
    needAccommodation: n("needAccommodation"),
    needTransport: n("needTransport"),
    budget: n("budget", MAX_MONEY),
    brideContribution: n("brideContribution", MAX_MONEY),
    groomContribution: n("groomContribution", MAX_MONEY),
    level: pick(o.level, SERVICE_LEVELS, "standard"),
    traditions: list(o.traditions, TRADITIONS),
    customTradition: t("customTradition"),
    events,
    venueTypes: list(o.venueTypes, VENUE_TYPES),
    priorities: list(o.priorities, PRIORITIES),
    services: list(o.services, PACKAGE_SERVICES),
    arranged: list(o.arranged, PACKAGE_SERVICES),
    servicesPicked: o.servicesPicked === true,
    strictBudget: o.strictBudget === true,
  };
}

/** The planned budget split from untrusted input: known categories only. */
export function cleanAllocation(input: unknown): Record<string, number> {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const out: Record<string, number> = {};
  for (const c of BUDGET_CATEGORIES) if (o[c] !== undefined && o[c] !== null && o[c] !== "") out[c] = num(c, o[c], 0, MAX_MONEY, 0);
  return out;
}
