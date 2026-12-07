/**
 * Guest replies to the Nepali invitations (RSVP and the good-wishes message), kept in this browser.
 *
 * The invitation is a static page with no server of its own, so a reply cannot reach the host from here: it is validated, stored on the
 * device, and the guest's wish is shown back on the invitation's blessings wall. (The Supabase-backed RSVP of the numbered invitation designs
 * needs a published invitation record; these demo templates have none.) Nothing is sent anywhere.
 */
import { useSyncExternalStore } from "react";
import type { NepalStrings } from "@/data/nepal/strings";

export type ReplyStatus = "yes" | "no" | "later";
export type NepalReply = { id: string; name: string; mobile: string; guests: number; status: ReplyStatus; wish: string; at: string };
export type ReplyInput = { name: string; mobile: string; guests: string; status: string; wish: string };
export type ReplyErrors = Partial<Record<"name" | "mobile" | "guests" | "status", string>>;

const KEY = "lagan.nepal.replies.v1";
const listeners = new Set<() => void>();
let cache: { raw: string | null; list: NepalReply[] } | null = null;
const EMPTY: NepalReply[] = [];

const ASCII = (s: string) => s.replace(/[०-९]/g, (c) => String("०१२३४५६७८९".indexOf(c)));
const PHONE = /^\+?\d[\d\s-]{6,15}$/;

export function validateReply(i: ReplyInput, t: NepalStrings): { ok: true; reply: Omit<NepalReply, "id" | "at"> } | { ok: false; errors: ReplyErrors } {
  const errors: ReplyErrors = {};
  const name = i.name.replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 80) errors.name = t.errName;
  const mobile = ASCII(i.mobile).trim();
  if (!PHONE.test(mobile)) errors.mobile = t.errMobile;
  const status = i.status as ReplyStatus;
  if (status !== "yes" && status !== "no" && status !== "later") errors.status = t.errStatus;
  const guests = Number.parseInt(ASCII(i.guests), 10);
  if (status === "yes" && !(guests >= 1 && guests <= 20)) errors.guests = t.errGuests;
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, reply: { name, mobile, status, guests: status === "yes" ? guests : 0, wish: i.wish.trim().slice(0, 500) } };
}

function read(): NepalReply[] {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    raw = null;
  }
  if (cache && cache.raw === raw) return cache.list;
  let list = EMPTY;
  if (raw) {
    try {
      const v = JSON.parse(raw) as unknown;
      if (Array.isArray(v)) list = v.filter((r): r is NepalReply => !!r && typeof (r as NepalReply).name === "string");
    } catch {
      list = EMPTY;
    }
  }
  cache = { raw, list };
  return list;
}

export function saveReply(r: Omit<NepalReply, "id" | "at">): NepalReply {
  const reply: NepalReply = { ...r, id: `r${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, at: new Date().toISOString() };
  const next = [reply, ...read()].slice(0, 100);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    cache = { raw: JSON.stringify(next), list: next };
  }
  listeners.forEach((l) => l());
  return reply;
}

function subscribe(cb: () => void) {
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

export const useReplies = (): NepalReply[] => useSyncExternalStore(subscribe, read, () => EMPTY);
