/**
 * The signed-in account of this browser.
 *
 * With the Lagan API running, an account is a real row in the database: signing up and signing in go through the server (scrypt-hashed
 * password, HttpOnly session cookie), the profile and preferences are saved there, and this module only keeps a cached copy for a fast first
 * paint, re-checked against the server at start (`hydrateAccount`). Without the API (a static preview) only the demo accounts work: they are
 * created on the device, marked `source: "local"`, and nothing leaves the browser.
 *
 * The rest of the app asks `useAccount()` and never needs to know which of the two it is.
 */
import { useSyncExternalStore } from "react";
import { ApiError, api } from "./api";

export type Role = "client" | "vendor" | "admin";

export type Prefs = {
  /** a bell notice when a guest replies */
  notifyReplies: boolean;
  /** a bell notice for open planner tasks */
  notifyTasks: boolean;
  /** news about new invitation designs */
  notifyProduct: boolean;
  /** the guest list's counts are shown on the public card */
  showRsvpCount: boolean;
  /** denser tables and lists in the dashboard */
  compact: boolean;
  /** the language the site opens in after sign-in */
  language: "en" | "ne" | "hi";
};

export type VendorSummary = { slug: string; businessName: string; status: "pending" | "verified" | "rejected"; category: string; city: string };

export type Account = {
  /** the database id (null for a device-only demo account) */
  id: number | null;
  source: "api" | "local";
  name: string;
  email: string;
  phone: string;
  city: string;
  /** the wedding date, "YYYY-MM-DD" or "" */
  weddingDate: string;
  /** which of the avatar colours */
  tone: number;
  role: Role;
  isDemo: boolean;
  /** ISO time the account was created */
  since: string;
  prefs: Prefs;
  vendor?: VendorSummary;
  /** ISO time the bell was last opened */
  seenAt: string;
};

export const DEFAULT_PREFS: Prefs = { notifyReplies: true, notifyTasks: true, notifyProduct: false, showRsvpCount: true, compact: false, language: "en" };
export const TONES = ["#a8113a", "#7a4a2a", "#0f5a66", "#4b3f8f", "#2f6b3e", "#8a5a00"] as const;

const KEY = "lagan.account.v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: Account | null } | null = null;
let ready = false;
const readyListeners = new Set<() => void>();
const hooks = new Set<(a: Account) => void>();

const str = (v: unknown, f = "") => (typeof v === "string" ? v : f);

function normalize(input: unknown): Account | null {
  if (!input || typeof input !== "object") return null;
  const o = input as Record<string, unknown>;
  const p = (o.prefs && typeof o.prefs === "object" ? o.prefs : {}) as Record<string, unknown>;
  const bool = (k: keyof Prefs) => (typeof p[k] === "boolean" ? (p[k] as boolean) : (DEFAULT_PREFS[k] as boolean));
  const lang = p.language === "ne" || p.language === "hi" || p.language === "en" ? p.language : DEFAULT_PREFS.language;
  const v = o.vendor && typeof o.vendor === "object" ? (o.vendor as Record<string, unknown>) : null;
  const role: Role = o.role === "admin" ? "admin" : o.role === "vendor" ? "vendor" : "client";
  return {
    id: typeof o.id === "number" ? o.id : null,
    source: o.source === "api" ? "api" : "local",
    name: str(o.name),
    email: str(o.email),
    phone: str(o.phone),
    city: str(o.city),
    weddingDate: /^\d{4}-\d{2}-\d{2}$/.test(str(o.weddingDate)) ? str(o.weddingDate) : "",
    tone: typeof o.tone === "number" && o.tone >= 0 && o.tone < TONES.length ? Math.floor(o.tone) : 0,
    role,
    isDemo: o.isDemo === true,
    since: str(o.since, new Date().toISOString()),
    prefs: { notifyReplies: bool("notifyReplies"), notifyTasks: bool("notifyTasks"), notifyProduct: bool("notifyProduct"), showRsvpCount: bool("showRsvpCount"), compact: bool("compact"), language: lang },
    vendor: v ? { slug: str(v.slug), businessName: str(v.businessName), status: v.status === "verified" || v.status === "rejected" ? v.status : "pending", category: str(v.category), city: str(v.city) } : undefined,
    seenAt: str(o.seenAt, "1970-01-01T00:00:00.000Z"),
  };
}

function readRaw(): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function getAccount(): Account | null {
  const raw = readRaw();
  if (cache && cache.raw === raw) return cache.value;
  let value: Account | null = null;
  if (raw) {
    try {
      value = normalize(JSON.parse(raw));
    } catch {
      value = null;
    }
  }
  cache = { raw, value };
  return value;
}

function write(next: Account | null) {
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* storage may be unavailable: the account then lasts for this page only */
    cache = { raw: next ? JSON.stringify(next) : null, value: next };
  }
  listeners.forEach((l) => l());
}

export function subscribeAccount(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

/** something that must run when an account signs in from the server (the invitation store pulls the account's own invitation) */
export function onAccountSignedIn(cb: (a: Account) => void) {
  hooks.add(cb);
}

/* ---------- the server ---------- */

type ServerUser = Omit<Account, "source" | "seenAt"> & { status?: string };

function fromServer(u: ServerUser): Account {
  const prev = getAccount();
  const next = normalize({ ...u, source: "api", seenAt: prev && prev.id === u.id ? prev.seenAt : new Date().toISOString() })!;
  write(next);
  hooks.forEach((h) => h(next));
  return next;
}

export async function apiSignIn(email: string, password: string): Promise<Account> {
  const { user } = await api<{ user: ServerUser }>("/api/auth/signin", { body: { email, password } });
  return fromServer(user);
}

export type SignUpInput =
  | { role: "client"; name: string; email: string; password: string; phone?: string; weddingDate?: string }
  | { role: "vendor"; name: string; email: string; password: string; phone: string; businessName: string; category: string; city: string; companyType: string; accept: boolean }
  | { role: "admin"; name: string; email: string; password: string; phone?: string; adminCode: string };

export async function apiSignUp(input: SignUpInput): Promise<Account> {
  const { user } = await api<{ user: ServerUser }>("/api/auth/signup", { body: input });
  return fromServer(user);
}

/** sign in as the seeded demo account of a role: through the server when it is there, else a device-only demo */
export async function demoSignIn(role: Role): Promise<Account> {
  try {
    const { user } = await api<{ user: ServerUser }>("/api/auth/demo", { body: { role } });
    return fromServer(user);
  } catch (e) {
    if (!(e instanceof ApiError) || !e.offline) throw e;
    return localDemo(role);
  }
}

const DEMO_NAMES: Record<Role, string> = { client: "Demo Couple", vendor: "Demo Vendor", admin: "Demo Admin" };
function localDemo(role: Role): Account {
  const acc = normalize({
    id: null,
    source: "local",
    name: DEMO_NAMES[role],
    role,
    isDemo: true,
    city: role === "client" ? "Kathmandu" : "",
    since: new Date().toISOString(),
    seenAt: new Date().toISOString(),
    vendor: role === "vendor" ? { slug: "demo-studio-lalitpur", businessName: "Demo Studio Lalitpur (sample listing)", status: "verified", category: "photographers", city: "lalitpur" } : undefined,
  })!;
  write(acc);
  return acc;
}

/** the session as the server sees it: signed in, signed out, or (unreachable) whatever this device last knew */
export async function hydrateAccount(): Promise<void> {
  try {
    const { user } = await api<{ user: ServerUser | null }>("/api/auth/me");
    if (user) fromServer(user);
    else if (getAccount()?.source === "api") write(null);
  } catch {
    /* the server is not there: keep what the device knows */
  } finally {
    ready = true;
    readyListeners.forEach((l) => l());
  }
}

/** false until the first check against the server has finished (so a guard does not send a signed-in person to sign in) */
export function useAuthReady(): boolean {
  return useSyncExternalStore(
    (cb) => {
      readyListeners.add(cb);
      return () => readyListeners.delete(cb);
    },
    () => ready,
    () => true,
  );
}

export async function signOut(): Promise<void> {
  const cur = getAccount();
  write(null);
  if (cur?.source === "api") {
    try {
      await fetch("/api/auth/signout", { method: "POST", credentials: "same-origin", keepalive: true });
    } catch {
      /* the cookie expires on its own */
    }
  }
}

/* ---------- profile and preferences ---------- */

const PROFILE_KEYS = ["name", "email", "phone", "city", "weddingDate", "tone"] as const;

function push(patch: Record<string, unknown>) {
  const cur = getAccount();
  if (cur?.source !== "api") return;
  api<{ user: ServerUser }>("/api/me", { method: "PATCH", body: patch })
    .then(({ user }) => {
      const now = getAccount();
      // the server's answer is the truth; keep the local bell marker
      if (now && now.id === user.id) write(normalize({ ...user, source: "api", seenAt: now.seenAt }));
    })
    .catch(() => {
      /* the change stays on this device until the next successful save */
    });
}

export function updateAccount(patch: Partial<Pick<Account, (typeof PROFILE_KEYS)[number]>>): Account | null {
  const cur = getAccount();
  if (!cur) return null;
  const next = normalize({ ...cur, ...patch });
  if (next) write(next);
  push(Object.fromEntries(Object.entries(patch).filter(([k]) => (PROFILE_KEYS as readonly string[]).includes(k))));
  return next;
}

export function updatePrefs(patch: Partial<Prefs>): Account | null {
  const cur = getAccount();
  if (!cur) return null;
  const next = normalize({ ...cur, prefs: { ...cur.prefs, ...patch } });
  if (next) write(next);
  push({ prefs: patch });
  return next;
}

/** local sign-in kept for tests and the device-only demos: a role and a name, nothing else */
export function signIn(patch: Partial<Pick<Account, "name" | "email" | "phone" | "city" | "role">> = {}): Account {
  const cur = getAccount();
  const base: Account = cur ?? { id: null, source: "local", name: "", email: "", phone: "", city: "", weddingDate: "", tone: 0, role: "client", isDemo: false, since: new Date().toISOString(), prefs: { ...DEFAULT_PREFS }, seenAt: new Date().toISOString() };
  const merged = { ...base, ...Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined && v !== "")) } as Account;
  write(merged);
  return merged;
}

export function markNotificationsSeen(): void {
  const cur = getAccount();
  if (cur) write({ ...cur, seenAt: new Date().toISOString() });
}

/** an account's key in the browser's storage: its own invitation lives under it, so two accounts on one device never share details */
export const accountStorageKey = (): string => {
  const a = getAccount();
  return a ? `u${a.id ?? "local"}` : "guest";
};

/** the signed-in account, live (null when signed out) */
export function useAccount(): Account | null {
  return useSyncExternalStore(subscribeAccount, getAccount, () => null);
}

/** where each role's dashboard lives */
export const dashboardPath = (lang: string, role: Role) => `/${lang}/dashboard/${role}`;

export const initialsOf = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
};

/** how complete the profile is, 0-100, and the fields still empty */
export function profileCompleteness(a: Pick<Account, "name" | "email" | "phone" | "city" | "weddingDate">): { percent: number; missing: ("name" | "email" | "phone" | "city" | "weddingDate")[] } {
  const fields = ["name", "email", "phone", "city", "weddingDate"] as const;
  const missing = fields.filter((f) => !a[f].trim());
  return { percent: Math.round(((fields.length - missing.length) / fields.length) * 100), missing: [...missing] };
}

/** everything Lagan keeps in this browser, as one JSON text (the host's right to take their data with them) */
export function exportAllData(): string {
  const out: Record<string, unknown> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k || !/^lagan[.-]/.test(k)) continue;
      const raw = localStorage.getItem(k);
      try {
        out[k] = raw ? JSON.parse(raw) : raw;
      } catch {
        out[k] = raw;
      }
    }
  } catch {
    /* nothing readable */
  }
  return JSON.stringify({ exportedAt: new Date().toISOString(), data: out }, null, 2);
}

/** delete everything Lagan stored in this browser (the cached account, wedding details, replies, dashboard data) and sign out */
export function deleteAllData(): void {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && /^lagan[.-]/.test(k)) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
  cache = null;
  listeners.forEach((l) => l());
}
