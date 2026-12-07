import type { VenueProfile } from "@/planner/packages";
/** The browser's side of the wedding planner API, and the venue list built from the marketplace's own records. */
import type { Answers, Collections, Kind, Member, MemberRole, Quotation, Wedding } from "@/planner/types";
import type { WeddingDocument } from "@/planner/documents";
import { venueFacts, type VenueFacts } from "@/planner/venues";
import { availability, packages as seedPackages, vendors as seedVendors } from "@/data/seed";
import type { Package, Vendor } from "./types";
import { api, ApiError } from "./api";
import { liveVendors } from "./repo/live";

export type Membership = { id: number; role: MemberRole; title: string };
export type Workspace = { wedding: Wedding | null; role: MemberRole | null; members: Member[]; items: Collections | null; documents?: WeddingDocument[]; memberships: Membership[] };
export type QuotationReading = { quotation: Omit<Quotation, "id">; statedTotal: number; unread: string };

const item = (wid: number, kind: Kind, id?: string) => `/api/wedding/${wid}/items/${kind}${id ? `/${id}` : ""}`;

export const weddingApi = {
  load: (id?: number) => api<Workspace>(`/api/wedding${id ? `?id=${id}` : ""}`),
  create: (answers: Answers, lang: string) => api<{ id: number }>("/api/wedding", { body: { answers, lang } }),
  update: (wid: number, patch: { answers?: Partial<Answers>; allocation?: Record<string, number> }) => api(`/api/wedding/${wid}`, { method: "PATCH", body: patch }),
  remove: (wid: number) => api(`/api/wedding/${wid}`, { method: "DELETE", body: { confirm: "delete" } }),
  add: <K extends Kind>(wid: number, kind: K, data: Record<string, unknown>) => api<{ item: Collections[K][number] }>(item(wid, kind), { body: { data } }),
  change: <K extends Kind>(wid: number, kind: K, id: string, data: Record<string, unknown>) => api<{ item: Collections[K][number] }>(item(wid, kind, id), { method: "PATCH", body: { data } }),
  drop: (wid: number, kind: Kind, id: string) => api(item(wid, kind, id), { method: "DELETE" }),
  importGuests: (wid: number, rows: Record<string, string>[]) => api<ImportResult>(`/api/wedding/${wid}/guests/import`, { body: { rows } }),
  invite: (wid: number, role: MemberRole) => api<{ token: string; role: MemberRole; expiresAt: string }>(`/api/wedding/${wid}/invites`, { body: { role } }),
  join: (token: string) => api<{ id: number; role: MemberRole }>("/api/wedding/join", { body: { token } }),
  removeMember: (wid: number, userId: number) => api(`/api/wedding/${wid}/members/${userId}`, { method: "DELETE" }),
  upload: (wid: number, file: File, category: string, itemId?: string) => sendFile(`/api/wedding/${wid}/documents?${new URLSearchParams({ category, name: file.name, ...(itemId ? { itemId } : {}) })}`, file),
  documentUrl: (wid: number, id: string) => `/api/wedding/${wid}/documents/${id}`,
  attachDocument: (wid: number, id: string, itemId: string) => api(`/api/wedding/${wid}/documents/${id}`, { method: "PATCH", body: { itemId } }),
  removeDocument: (wid: number, id: string) => api(`/api/wedding/${wid}/documents/${id}`, { method: "DELETE" }),
  readQuotation: (wid: number, id: string) => api<QuotationReading>(`/api/wedding/${wid}/documents/${id}/extract`, { body: { consent: true } }),
};

/** a file goes up as its own bytes; the server decides its type from them */
async function sendFile(path: string, file: File) {
  const res = await fetch(path, { method: "POST", body: file, headers: { "Content-Type": file.type || "application/octet-stream" }, credentials: "same-origin" }).catch(() => null);
  const data = (await res?.json().catch(() => null)) as { document?: WeddingDocument; error?: string; message?: string } | null;
  if (!res || !data) throw new ApiError(0, "offline", "The Lagan server could not be reached.");
  if (!res.ok || !data.document) throw new ApiError(res.status, data.error ?? "error", data.message ?? "Something went wrong.");
  return data.document;
}

export type ImportResult = { added: number; duplicates: number; errors: { row: number; message: string }[] };

export type RsvpView = {
  guest: { name: string; party: number; status: string; attending: number; meal: string; accommodation: boolean; transport: boolean };
  wedding: { brideName: string; groomName: string; date: string; city: string; language: string; sample: boolean };
  events: { name: string; date: string; start: string; venue: string }[];
};
export const rsvpApi = {
  view: (token: string) => api<RsvpView>(`/api/rsvp/${encodeURIComponent(token)}`),
  reply: (token: string, body: Record<string, unknown>) => api<RsvpView>(`/api/rsvp/${encodeURIComponent(token)}`, { method: "PUT", body }),
};

export type PriceRecord = {
  id: number; service: string; title: string; city: string; unit: string; min: number; max: number; currency: string; guests: number; level: string;
  inclusions: string; exclusions: string; taxStatus: string; sourceName: string; sourceUrl: string; vendorSlug: string; status: string; validUntil: string; updatedAt: string;
};
/** the published price records; empty when there are none or the server cannot be reached */
export const priceRecords = () => api<{ records: PriceRecord[] }>("/api/price-records").then((r) => r.records).catch(() => [] as PriceRecord[]);

/* ---------- venues: the marketplace's venue listings ---------- */

export type VenueEntry = { facts: VenueFacts; vendor: Vendor; packages: Package[] };

const seedSlug = new Map(seedVendors.map((v) => [v.id, v.slug]));

export async function loadVenues(): Promise<{ venues: VenueEntry[]; blocked: Set<string> }> {
  const live = await liveVendors();
  const seen = new Set(seedVendors.map((v) => v.slug));
  const extra = live.filter((l) => !seen.has(l.vendor.slug));
  const blocked = new Set(availability.filter((a) => a.status === "booked" || a.status === "blocked").map((a) => `${seedSlug.get(a.vendor_id)}|${a.date}`));
  for (const l of extra) for (const a of l.availability) blocked.add(`${l.vendor.slug}|${a.date}`);
  const venues = [
    ...seedVendors.map((v) => ({ vendor: v, sample: true, packages: seedPackages.filter((p) => p.vendor_id === v.id) })),
    ...extra.map((l) => ({ vendor: l.vendor, sample: false, packages: l.packages })),
  ]
    .filter((x) => x.vendor.category_slugs.includes("venues"))
    .map((x) => ({ vendor: x.vendor, facts: venueFacts(x.vendor, x.sample), packages: x.packages }));
  return { venues, blocked };
}

/* ---------- assistant ---------- */

export type VenueCardData = {
  slug: string; name: string; nameNe: string; city: string; sample: boolean; verified: boolean; capacity: number | null; perPlateMin: number | null; perPlateMax: number | null;
  rental: number | null; startingPrice: number | null; priceUpdated: string; total: number | null; score: number; reasons: string[]; missing: string[]; limitations: string[];
};
export type Block =
  | { type: "venues"; compare?: boolean; guests: number; items: VenueCardData[] }
  | { type: "vendors"; items: { slug: string; name: string; nameNe: string; category: string; city: string; priceFrom: number; priceType: string; sample: boolean; verified: boolean }[] }
  | { type: "estimate"; guests: number; level: string; budget: number; estimate: import("@/planner/finance").Estimate }
  | { type: "budget"; budget: number; projected: number; confirmed: number; paid: number; outstanding: number; remaining: number; byCategory: { category: string; planned: number; projected: number; paid: number }[] }
  | { type: "findings"; items: import("@/planner/finance").Finding[] }
  | { type: "payments"; items: { title: string; outstanding: number; deadline: string }[] }
  | { type: "tasks"; items: { title: string; due: string; priority: string }[] }
  | { type: "timeline"; items: { name: string; date: string; start: string; end?: string; venue: string }[] }
  | { type: "proposals"; items: { kind: "task" | "expense" | "shortlist" | "menu"; data: Record<string, unknown> }[] }
  | { type: "sources"; items: { name: string; url: string }[] };

export type ChatMessage = { role: "user" | "assistant"; text: string; blocks?: Block[]; mode?: "ai" | "basic"; model?: string; notice?: string };

export const aiApi = {
  status: () => api<{ configured: boolean; model: string }>("/api/ai/status"),
  list: () => api<{ conversations: { id: number; title: string; updatedAt: string }[] }>("/api/ai/conversations"),
  open: (id: number) => api<{ id: number; title: string; messages: ChatMessage[] }>(`/api/ai/conversations/${id}`),
  remove: (id: number) => api(`/api/ai/conversations/${id}`, { method: "DELETE" }),
  chat: (message: string, lang: string, conversationId?: number, weddingId?: number) => api<{ conversationId: number; message: ChatMessage }>("/api/ai/chat", { body: { message, lang, conversationId, weddingId } }),
};

/* ---------- vendor and admin ---------- */

export type VenueDetails = { details: { [key: string]: unknown; profile?: VenueProfile }; priceUpdatedAt: string; updatedAt: string };
export const venueApi = {
  mine: () => api<VenueDetails>("/api/vendor/venue"),
  save: (body: Record<string, unknown>) => api<VenueDetails>("/api/vendor/venue", { method: "PUT", body }),
};

export type AdminPrice = PriceRecord & { published: boolean; expired: boolean; history: { min: number; max: number; status: string; at: string }[] };
export type Research = {
  id: number; name: string; category: string; province: string; district: string; city: string; address: string; capacity: number; phone: string; email: string; website: string;
  priceMin: number; priceMax: number; unit: string; sourceUrl: string; status: string; note: string; updatedAt: string; missing: string[];
};
export const plannerAdminApi = {
  prices: () => api<{ records: AdminPrice[] }>("/api/admin/price-records"),
  addPrice: (body: Record<string, unknown>) => api("/api/admin/price-records", { body }),
  changePrice: (id: number, body: Record<string, unknown>) => api(`/api/admin/price-records/${id}`, { method: "PATCH", body }),
  dropPrice: (id: number) => api(`/api/admin/price-records/${id}`, { method: "DELETE" }),
  research: () => api<{ businesses: Research[] }>("/api/admin/research"),
  importResearch: (rows: Record<string, string>[]) => api<ImportResult>("/api/admin/research/import", { body: { rows } }),
  changeResearch: (id: number, body: Record<string, unknown>) => api(`/api/admin/research/${id}`, { method: "PATCH", body }),
  dropResearch: (id: number) => api(`/api/admin/research/${id}`, { method: "DELETE" }),
  usage: () =>
    api<{ configured: boolean; model: string; limits: { hourly: number; daily: number }; byDay: { day: string; mode: string; model: string; questions: number; input: number; output: number; cacheRead: number; failed: number }[] }>("/api/admin/ai-usage"),
};
