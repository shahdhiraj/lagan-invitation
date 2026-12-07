/**
 * The wedding planner's domain types. This folder (src/planner) is pure TypeScript with no React or browser code,
 * so the Node server imports the same calculations the browser uses (Node strips the types): keep relative imports
 * with their .ts extension and import types with `import type`.
 *
 * Money is always integer paisa. Dates are ISO AD ("YYYY-MM-DD"); the UI shows Bikram Sambat beside them.
 */
import type { Locale } from "../lib/types.ts";

import type { PackageService } from "./data.ts";

export const STAGES = ["exploring", "date_set", "booking", "final_weeks"] as const;
export const DATE_MODES = ["exact", "month", "flexible"] as const;
export const TRADITIONS = ["hindu", "newari", "mithila", "madhesi", "buddhist", "kirat", "muslim", "christian", "intercultural", "custom"] as const;
export const EVENT_KEYS = ["engagement", "swayambar", "haldi", "mehendi", "matkor", "puja", "janti", "wedding", "reception", "bidai", "griha_pravesh"] as const;
export const VENUE_TYPES = ["party_palace", "banquet_hall", "hotel", "luxury_hotel", "garden", "resort", "temple", "community_hall", "destination", "home", "heritage", "rooftop", "lakeside", "mountain_view", "outdoor"] as const;
export const PRIORITIES = ["budget", "food", "decoration", "photography", "comfort", "accessibility", "traditions", "luxury", "accommodation", "location"] as const;
export const SERVICE_LEVELS = ["economy", "standard", "premium"] as const;

export type Stage = (typeof STAGES)[number];
export type DateMode = (typeof DATE_MODES)[number];
export type Tradition = (typeof TRADITIONS)[number];
export type EventKey = (typeof EVENT_KEYS)[number];
export type VenueType = (typeof VENUE_TYPES)[number];
export type Priority = (typeof PRIORITIES)[number];
export type ServiceLevel = (typeof SERVICE_LEVELS)[number];

export type PlannedEvent = { key: string; name: string; date: string; guests: number };

/** What the onboarding wizard collects. Nothing here is inferred from a name. */
export type Answers = {
  brideName: string;
  groomName: string;
  language: Locale;
  stage: Stage;
  dateMode: DateMode;
  /** ISO AD, for dateMode "exact" */
  date: string;
  /** "YYYY-MM", for dateMode "month" */
  month: string;
  province: string;
  district: string;
  municipality: string;
  city: string;
  neighborhood: string;
  destination: boolean;
  guests: number;
  brideSide: number;
  groomSide: number;
  children: number;
  needAccommodation: number;
  needTransport: number;
  /** paisa; 0 = not decided */
  budget: number;
  brideContribution: number;
  groomContribution: number;
  level: ServiceLevel;
  traditions: Tradition[];
  customTradition: string;
  events: PlannedEvent[];
  venueTypes: VenueType[];
  /** most important first */
  priorities: Priority[];
  /** services chosen to be found and paid for */
  services: PackageService[];
  /** services the family already has, so they are not estimated */
  arranged: PackageService[];
  /** the couple has answered for themselves, so an empty list means none rather than "suggest for me" */
  servicesPicked: boolean;
  /** the budget is a ceiling rather than a guide */
  strictBudget: boolean;
};

export const BUDGET_CATEGORIES = [
  "venue_catering", "catering", "decoration", "photography", "videography", "makeup", "mehendi", "clothing", "jewellery", "ritual",
  "music", "entertainment", "transport", "accommodation", "invitations", "gifts", "planner", "taxes", "contingency", "other",
] as const;
export type BudgetCategory = (typeof BUDGET_CATEGORIES)[number];

export type Expense = {
  id: string;
  title: string;
  category: string;
  eventId: string;
  vendor: string;
  estimated: number;
  quoted: number;
  /** the agreed amount; null until something is actually agreed */
  confirmed: number | null;
  deadline: string;
  method: string;
  contributor: string;
  receipt: string;
  notes: string;
  cancelled: boolean;
  /** the id of the package expense that already covers this one: counted there, not twice */
  includedIn: string;
};

export type Payment = {
  id: string;
  expenseId: string;
  amount: number;
  /** only read for status "partial_refund" */
  refunded: number;
  date: string;
  method: string;
  status: string;
  reference: string;
  notes: string;
};

export type WeddingEventItem = {
  id: string;
  key: string;
  name: string;
  date: string;
  start: string;
  end: string;
  venue: string;
  venueSlug: string;
  guests: number;
  coordinator: string;
  vendors: string;
  equipment: string;
  catering: string;
  notes: string;
};

export type Task = {
  id: string;
  title: string;
  description: string;
  assignee: string;
  due: string;
  stage: string;
  category: string;
  priority: string;
  status: string;
  eventId: string;
  vendor: string;
  notes: string;
};

export type Guest = {
  id: string;
  name: string;
  phone: string;
  email: string;
  group: string;
  side: string;
  party: number;
  events: string[];
  status: string;
  attending: number;
  meal: string;
  accommodation: boolean;
  transport: boolean;
  tableId: string;
  vip: boolean;
  accessible: boolean;
  notes: string;
  /** ISO date the family sent this guest the invitation, or "" */
  invitedOn?: string;
  /** the secret in this guest's RSVP link (never listed to read-only members) */
  rsvpToken?: string;
};

export type SeatingTable = { id: string; name: string; size: number; side: string; vip: boolean; accessible: boolean };

export type QuoteLine = {
  name: string;
  qty: number;
  unitPrice: number;
  /** part of another line's price: listed, not added */
  included: boolean;
  /** offered extra: listed with its price, not added to the total */
  optional?: boolean;
  detail?: string;
  unit?: string;
  /** paisa taken off this line */
  discount?: number;
};
export type PaymentStep = { label: string; pct: number; amount: number; due: string };
export type Quotation = {
  id: string;
  vendor: string;
  vendorSlug: string;
  service: string;
  status: string;
  date: string;
  guests: number;
  items: QuoteLine[];
  discount: number;
  serviceChargePct: number;
  taxPct: number;
  deposit: number;
  terms: string;
  cancellation: string;
  validUntil: string;
  notes: string;
  /** what a vendor's issued quotation adds; absent on a record the couple typed themselves */
  subject?: string;
  intro?: string;
  eventName?: string;
  eventTime?: string;
  location?: string;
  /** "pending": tax treatment not stated, so the final amount is not settled. "": use taxPct as written */
  taxMode?: string;
  taxLabel?: string;
  inclusions?: string;
  exclusions?: string;
  paymentSteps?: PaymentStep[];
  representative?: string;
  representativeRole?: string;
};

export type Booking = { id: string; vendor: string; vendorSlug: string; service: string; date: string; guests: number; amount: number; deposit: number; status: string; notes: string };

export type Stay = {
  id: string;
  name: string;
  type: string;
  allocation: string;
  rooms: number;
  roomType: string;
  capacity: number;
  checkIn: string;
  checkOut: string;
  nightly: number;
  meals: boolean;
  status: string;
  notes: string;
};

export type Trip = {
  id: string;
  type: string;
  vendor: string;
  capacity: number;
  driver: string;
  driverPhone: string;
  pickup: string;
  destination: string;
  departAt: string;
  passengers: number;
  price: number;
  status: string;
  notes: string;
};

export type Shortlist = { id: string; vendorSlug: string; name: string; notes: string; decision?: string; decidedBy?: string };
export type MenuDish = { id: string; eventId: string; course: string; name: string; diet: string; allergens: string; perPlate: number; approved: boolean; notes: string };
export type Comment = { id: string; itemId: string; text: string; author: string; authorId?: number };

export type Collections = {
  event: WeddingEventItem[];
  expense: Expense[];
  payment: Payment[];
  task: Task[];
  guest: Guest[];
  table: SeatingTable[];
  quotation: Quotation[];
  booking: Booking[];
  stay: Stay[];
  trip: Trip[];
  shortlist: Shortlist[];
  menu: MenuDish[];
  comment: Comment[];
};
export type Kind = keyof Collections;
export const KINDS: Kind[] = ["event", "expense", "payment", "task", "guest", "table", "quotation", "booking", "stay", "trip", "shortlist", "menu", "comment"];

export const MEMBER_ROLES = ["owner", "bride", "groom", "parent", "coordinator", "planner", "budget", "guests", "viewer"] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export type Member = { userId: number; name: string; role: MemberRole; you: boolean };

export type Wedding = {
  id: number;
  answers: Answers;
  /** the planned split of the budget by category, paisa */
  allocation: Record<string, number>;
  /** a fictional demonstration workspace */
  sample: boolean;
  updatedAt: string;
};
