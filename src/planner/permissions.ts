/**
 * Who in the family can see and change what. The server enforces this on every request; the UI reads it only to
 * hide what would be refused.
 */
import { KINDS } from "./types.ts";
import type { Kind, MemberRole } from "./types.ts";

const FINANCE: Kind[] = ["expense", "payment", "quotation", "booking"];

/** the records family members can discuss; a comment is only as visible as the record it is on */
export const COMMENTABLE: Kind[] = ["task", "event", "expense", "quotation", "booking", "shortlist"];

const WRITE: Record<MemberRole, Kind[]> = {
  owner: KINDS,
  bride: KINDS,
  groom: KINDS,
  planner: KINDS,
  parent: ["event", "task", "guest", "table", "menu", "stay", "trip", "shortlist", "comment"],
  coordinator: ["event", "task", "guest", "table", "menu", "stay", "trip", "comment"],
  budget: ["expense", "payment", "quotation", "booking", "task", "comment"],
  guests: ["guest", "table", "stay", "trip", "task", "comment"],
  viewer: [],
};

const SEES_FINANCE: MemberRole[] = ["owner", "bride", "groom", "planner", "parent", "budget"];
const SEES_CONTACTS: MemberRole[] = ["owner", "bride", "groom", "planner", "parent", "coordinator", "guests"];

export const canWrite = (role: MemberRole, kind: Kind) => WRITE[role]?.includes(kind) ?? false;
export const canSeeFinance = (role: MemberRole) => SEES_FINANCE.includes(role);
export const canSeeContacts = (role: MemberRole) => SEES_CONTACTS.includes(role);
export const canRead = (role: MemberRole, kind: Kind) => (FINANCE.includes(kind) ? canSeeFinance(role) : true);
/** the wedding's own details, budget total and planned split */
export const canEditWedding = (role: MemberRole) => role === "owner" || role === "bride" || role === "groom" || role === "planner";
/** invite and remove family members */
export const canManageMembers = (role: MemberRole) => role === "owner";

/** a guest record with the private parts removed for members who do not handle guests */
export function redactGuest<T extends Record<string, unknown>>(role: MemberRole, guest: T): T {
  if (canSeeContacts(role)) return guest;
  const out: Record<string, unknown> = { ...guest, phone: "", email: "", notes: "" };
  delete out.rsvpToken;
  return out as T;
}
