import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { invitationHostKeys, invitations } from "@/data/invitations";
import { getAllTemplateDemos } from "@/data/templateDemos";
import type { Invitation, Rsvp } from "../types";
import { mergeInvitation } from "./dashboard";
import { usingSupabase } from "./index";

/**
 * Invitations and guest replies (RSVPs).
 * - Supabase: public reads come from the `public_invitations` view; replies go through the
 *   `submit_rsvp` and `invitation_replies` functions (supabase/migrations/0002_invitations.sql),
 *   so the anon key can neither read other guests' replies nor the host key hash.
 * - Local seed: invitations come from src/data/invitations.ts and replies are stored in browser
 *   localStorage (with an in-memory fallback when localStorage is unavailable).
 */

let client: SupabaseClient | null = null;
function db(): SupabaseClient {
  if (!client) {
    client = createClient(import.meta.env.VITE_SUPABASE_URL!, import.meta.env.VITE_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
    });
  }
  return client;
}

const LOCAL_STORAGE_KEY = "lagan-local-rsvps";
let memoryRsvps: Rsvp[] = [];

function readLocalRsvps(): Rsvp[] {
  try {
    if (typeof localStorage === "undefined") return memoryRsvps;
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Rsvp[]) : [];
  } catch {
    return memoryRsvps;
  }
}

function writeLocalRsvps(all: Rsvp[]) {
  memoryRsvps = all;
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(all));
    }
  } catch {
    // Ignore storage quota/privacy mode errors; memoryRsvps holds the session state.
  }
}

export async function getInvitation(slug: string): Promise<Invitation | null> {
  if (usingSupabase()) {
    const { data, error } = await db().from("public_invitations").select("*").eq("slug", slug).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Invitation | null) ?? null;
  }
  const all = getAllTemplateDemos();
  const found = all.find((i) => i.slug === slug) ?? invitations.find((i) => i.slug === slug);
  return found ? mergeInvitation(found) : null;
}

export async function listInvitationSlugs(): Promise<string[]> {
  if (usingSupabase()) {
    const { data, error } = await db().from("public_invitations").select("slug");
    if (error) throw new Error(error.message);
    return (data as { slug: string }[]).map((r) => r.slug);
  }
  return getAllTemplateDemos().map((i) => i.slug);
}

export type RsvpInput = Omit<Rsvp, "id" | "invitation_id" | "created_at">;

export async function addRsvp(inv: Invitation, input: RsvpInput): Promise<void> {
  if (usingSupabase()) {
    const { error } = await db().rpc("submit_rsvp", {
      p_slug: inv.slug,
      p_guest_name: input.guest_name,
      p_phone: input.phone,
      p_attending: input.attending,
      p_guests: input.guests,
      p_ceremonies: input.ceremonies,
      p_message: input.message,
    });
    if (error) throw new Error(error.message);
    return;
  }
  const all = readLocalRsvps();
  const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
  all.push({ ...input, id, invitation_id: inv.id, created_at: new Date().toISOString() });
  writeLocalRsvps(all);
}

function sameSecret(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Replies for the host. Returns null when the key is wrong, so callers can show a 404. */
export async function listRsvps(slug: string, key: string): Promise<Rsvp[] | null> {
  if (!key) return null;
  if (usingSupabase()) {
    const { data, error } = await db().rpc("invitation_replies", { p_slug: slug, p_key: key });
    if (error) {
      if (/invalid_key/.test(error.message)) return null;
      throw new Error(error.message);
    }
    return data as Rsvp[];
  }
  const expected = invitationHostKeys[slug];
  if (!expected || !sameSecret(expected, key)) return null;
  const inv = invitations.find((i) => i.slug === slug);
  const all = readLocalRsvps();
  return all
    .filter((r) => r.invitation_id === inv?.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}
