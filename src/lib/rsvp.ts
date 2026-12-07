import { getInvitation, addRsvp } from "@/lib/repo/invites";
import { nepalToday } from "@/lib/invite-format";

export type RsvpState =
  | { status: "idle" }
  | { status: "ok"; name: string; attending: boolean }
  | { status: "error"; error: "name" | "phone" | "ceremony" | "closed" | "generic" };

const PHONE_RE = /^\+?[0-9][0-9 -]{5,18}$/;

/** Guest reply from the invitation card. Anyone with the link may reply, so validate everything here. */
export async function submitRsvp(slug: string, _prev: RsvpState, form: FormData): Promise<RsvpState> {
  // Bots fill the hidden "website" field; pretend it worked.
  if (String(form.get("website") ?? "")) return { status: "ok", name: "", attending: true };

  const inv = await getInvitation(slug);
  if (!inv) return { status: "error", error: "generic" };
  if (inv.rsvp_by && nepalToday() > inv.rsvp_by) return { status: "error", error: "closed" };

  const name = String(form.get("guest_name") ?? "").replace(/\s+/g, " ").trim();
  if (name.length < 1 || name.length > 80) return { status: "error", error: "name" };

  const phone = String(form.get("phone") ?? "").trim();
  if (phone && !PHONE_RE.test(phone)) return { status: "error", error: "phone" };

  const attending = form.get("attending") === "yes";
  const keys = new Set(inv.ceremonies.map((c) => c.key));
  const ceremonies = attending ? form.getAll("ceremonies").map(String).filter((k) => keys.has(k)) : [];
  if (attending && ceremonies.length === 0) return { status: "error", error: "ceremony" };

  const guestsRaw = Number.parseInt(String(form.get("guests") ?? "1"), 10);
  const guests = attending ? Math.min(20, Math.max(1, Number.isFinite(guestsRaw) ? guestsRaw : 1)) : 0;
  const message = String(form.get("message") ?? "").trim().slice(0, 500);

  try {
    await addRsvp(inv, { guest_name: name, phone, attending, guests, ceremonies: [...new Set(ceremonies)], message });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "";
    if (msg.startsWith("closed")) return { status: "error", error: "closed" };
    console.error("submitRsvp failed", e);
    return { status: "error", error: "generic" };
  }
  return { status: "ok", name, attending };
}
