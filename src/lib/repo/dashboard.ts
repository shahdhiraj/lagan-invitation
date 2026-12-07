import { invitations } from "@/data/invitations";
import { getAllTemplateDemos } from "@/data/templateDemos";
import * as seed from "@/data/seed";
import type { Invitation, Review, Rsvp, Tier, Vendor, VerificationStatus } from "../types";

const KEYS = {
  INVITE_OVERRIDES: "lagan-custom-invites",
  RSVPS: "lagan-local-rsvps",
  RSVPS_INIT: "lagan-local-rsvps-init",
  CHECKLIST: "lagan-client-checklist",
  SHORTLIST: "lagan-client-shortlist",
  VENDOR_OVERRIDES: "lagan-admin-vendor-overrides",
  REMOVED_REVIEWS: "lagan-admin-removed-reviews",
  DEMO_ROLE: "lagan-demo-role",
} as const;

export type ChecklistTask = {
  id: string;
  title: string;
  category: string;
  done: boolean;
  dueLabel?: string;
};

export type VendorAdminOverride = {
  verification_status?: VerificationStatus;
  tier?: Tier;
};

function readJson<T>(key: string, fallback: T): T {
  try {
    if (typeof localStorage === "undefined") return fallback;
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    /* ignore quota errors */
  }
}

/* ---------- Demo Role Helper (Client vs Admin session state) ---------- */

export function getDemoRole(): "client" | "admin" {
  const r = readJson<"client" | "admin">(KEYS.DEMO_ROLE, "client");
  return r === "admin" ? "admin" : "client";
}

export function setDemoRole(role: "client" | "admin"): void {
  writeJson(KEYS.DEMO_ROLE, role);
}

/* ---------- Invitations Customizations ---------- */

export function getCustomInviteMap(): Record<string, Partial<Invitation>> {
  return readJson<Record<string, Partial<Invitation>>>(KEYS.INVITE_OVERRIDES, {});
}

export function mergeInvitation(base: Invitation): Invitation {
  const overrides = getCustomInviteMap()[base.slug];
  if (!overrides) return base;
  return {
    ...base,
    ...overrides,
    sections: {
      ...(base.sections ?? {}),
      ...(overrides.sections ?? {}),
    },
  };
}

export function listDashboardInvitations(): Invitation[] {
  return getAllTemplateDemos().map(mergeInvitation);
}

export function saveCustomInvitation(slug: string, patch: Partial<Invitation>): Invitation | null {
  const base = getAllTemplateDemos().find((i) => i.slug === slug);
  if (!base) return null;
  const map = getCustomInviteMap();
  const prev = map[slug] ?? {};
  map[slug] = {
    ...prev,
    ...patch,
    sections: patch.sections
      ? { ...(base.sections ?? {}), ...(prev.sections ?? {}), ...patch.sections }
      : prev.sections,
  };
  writeJson(KEYS.INVITE_OVERRIDES, map);
  return mergeInvitation(base);
}

/* ---------- RSVPs ---------- */

const DEMO_RSVPS: Rsvp[] = [
  {
    id: "demo-rsvp-1",
    invitation_id: invitations[0].id,
    guest_name: "Ram Hari Sharma & Family",
    phone: "+977 9841000101",
    attending: true,
    guests: 4,
    ceremonies: ["mehendi", "haldi", "janti", "wedding", "reception"],
    message: "Heartiest congratulations to both families! We will arrive early for Mehendi.",
    created_at: "2026-11-20T10:15:00Z",
  },
  {
    id: "demo-rsvp-2",
    invitation_id: invitations[0].id,
    guest_name: "Prakash & Sunita Thapa",
    phone: "+977 9851000202",
    attending: true,
    guests: 3,
    ceremonies: ["wedding", "reception"],
    message: "So excited to celebrate Aarati & Sujan's big day!",
    created_at: "2026-11-22T14:40:00Z",
  },
  {
    id: "demo-rsvp-3",
    invitation_id: invitations[0].id,
    guest_name: "Dr. Bimala Adhikari",
    phone: "+977 9803000303",
    attending: true,
    guests: 2,
    ceremonies: ["haldi", "wedding", "reception"],
    message: "Sending endless blessings from Pokhara.",
    created_at: "2026-11-24T08:05:00Z",
  },
  {
    id: "demo-rsvp-4",
    invitation_id: invitations[0].id,
    guest_name: "Rohan Joshi",
    phone: "+977 9818000404",
    attending: false,
    guests: 0,
    ceremonies: [],
    message: "Travel conflict in February, wishing you a lifetime of joy!",
    created_at: "2026-11-25T16:22:00Z",
  },
  {
    id: "demo-rsvp-5",
    invitation_id: invitations[0].id,
    guest_name: "Meera & Kiran Amatya",
    phone: "+977 9849000505",
    attending: true,
    guests: 5,
    ceremonies: ["janti", "wedding", "reception"],
    message: "Looking forward to joining the Janti procession!",
    created_at: "2026-11-26T09:12:00Z",
  },
];

function ensureDemoRsvps(): Rsvp[] {
  const initialized = readJson<string>(KEYS.RSVPS_INIT, "");
  const existing = readJson<Rsvp[]>(KEYS.RSVPS, []);
  if (!initialized && existing.length === 0) {
    writeJson(KEYS.RSVPS, DEMO_RSVPS);
    writeJson(KEYS.RSVPS_INIT, "1");
    return DEMO_RSVPS;
  }
  return existing;
}

export function listDashboardRsvps(slug?: string): Rsvp[] {
  const all = ensureDemoRsvps();
  const filtered = slug
    ? all.filter((r) => {
        const inv = invitations.find((i) => i.slug === slug);
        return inv ? r.invitation_id === inv.id : true;
      })
    : all;
  return [...filtered].sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function addDashboardRsvp(slug: string, input: Omit<Rsvp, "id" | "invitation_id" | "created_at">): Rsvp[] {
  const inv = invitations.find((i) => i.slug === slug) ?? invitations[0];
  const all = ensureDemoRsvps();
  const entry: Rsvp = {
    ...input,
    id: typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `rsvp-${Date.now()}`,
    invitation_id: inv.id,
    created_at: new Date().toISOString(),
  };
  const next = [entry, ...all];
  writeJson(KEYS.RSVPS, next);
  writeJson(KEYS.RSVPS_INIT, "1");
  return listDashboardRsvps(slug);
}

export function deleteDashboardRsvp(id: string, slug: string): Rsvp[] {
  const next = ensureDemoRsvps().filter((r) => r.id !== id);
  writeJson(KEYS.RSVPS, next);
  return listDashboardRsvps(slug);
}

/* ---------- Client Checklist & Shortlist ---------- */

const DEFAULT_CHECKLIST: ChecklistTask[] = [
  { id: "chk-1", title: "Confirm Himali Garden Palace mandap layout", category: "Venues", done: true, dueLabel: "Completed" },
  { id: "chk-2", title: "Finalize invitation card sections & Sanskrit/Nepali proof", category: "Invitations", done: true, dueLabel: "Completed" },
  { id: "chk-3", title: "Send personalized invitation links to out-of-town relatives", category: "Guests", done: false, dueLabel: "80 days left" },
  { id: "chk-4", title: "Book Panche Baja band timing for Janti procession", category: "Bands", done: false, dueLabel: "60 days left" },
  { id: "chk-5", title: "Coordinate catering tasting & veg/sweet menu", category: "Caterers", done: false, dueLabel: "45 days left" },
];

export function listChecklist(): ChecklistTask[] {
  return readJson<ChecklistTask[]>(KEYS.CHECKLIST, DEFAULT_CHECKLIST);
}

export function saveChecklist(tasks: ChecklistTask[]): ChecklistTask[] {
  writeJson(KEYS.CHECKLIST, tasks);
  return tasks;
}

export function listShortlist(): string[] {
  return readJson<string[]>(KEYS.SHORTLIST, ["himali-garden-palace", "sundar-dhara-banquet"]);
}

export function toggleShortlist(slug: string): string[] {
  const cur = new Set(listShortlist());
  if (cur.has(slug)) cur.delete(slug);
  else cur.add(slug);
  const next = [...cur];
  writeJson(KEYS.SHORTLIST, next);
  return next;
}

/* ---------- Admin Vendor Governance & Review Moderation ---------- */

export function getVendorOverrideMap(): Record<string, VendorAdminOverride> {
  return readJson<Record<string, VendorAdminOverride>>(KEYS.VENDOR_OVERRIDES, {});
}

export function applyVendorOverride(v: Vendor): Vendor {
  const ov = getVendorOverrideMap()[v.id];
  return ov ? { ...v, ...ov } : v;
}

export function listAdminVendors(): Vendor[] {
  return seed.vendors.map(applyVendorOverride);
}

export function updateAdminVendor(vendorId: string, patch: VendorAdminOverride): Vendor[] {
  const map = getVendorOverrideMap();
  map[vendorId] = { ...(map[vendorId] ?? {}), ...patch };
  writeJson(KEYS.VENDOR_OVERRIDES, map);
  return listAdminVendors();
}

export function getRemovedReviewIds(): string[] {
  return readJson<string[]>(KEYS.REMOVED_REVIEWS, []);
}

export function listAdminReviews(): (Review & { vendor_name: string })[] {
  const removed = new Set(getRemovedReviewIds());
  return seed.reviews
    .filter((r) => !removed.has(r.id))
    .map((r) => {
      const vendor = seed.vendors.find((v) => v.id === r.vendor_id);
      return { ...r, vendor_name: vendor?.business_name_en ?? r.vendor_id };
    })
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export function removeAdminReview(reviewId: string): (Review & { vendor_name: string })[] {
  const next = [...new Set([...getRemovedReviewIds(), reviewId])];
  writeJson(KEYS.REMOVED_REVIEWS, next);
  return listAdminReviews();
}

export function resetAllDemoData(): void {
  try {
    if (typeof localStorage === "undefined") return;
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}
