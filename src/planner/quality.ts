/** Gaps and likely duplicates in the directory's own records. Plain rules for the administrator; nothing is changed. */
export type ListingRecord = {
  id: string;
  name: string;
  source: "listing" | "research";
  category: string;
  status: string;
  phone: string;
  description: string;
  address: string;
  priceFrom: number;
  /** ISO date the prices were last set, or "" */
  priceDate: string;
  capacity: number | null;
  perPlate: number | null;
  /** how many yes/no facilities a venue has answered */
  facilities: number;
};

export type Problem = "description" | "phone" | "address" | "price" | "price_date" | "stale_price" | "capacity" | "per_plate" | "facilities";

export const STALE_DAYS = 180;

export function listingProblems(r: ListingRecord, today: string): Problem[] {
  const out: Problem[] = [];
  if (!r.description.trim()) out.push("description");
  if (!r.phone.trim()) out.push("phone");
  if (!r.address.trim()) out.push("address");
  if (!r.priceFrom && !r.perPlate) out.push("price");
  else if (!r.priceDate) out.push("price_date");
  else if ((Date.parse(today) - Date.parse(r.priceDate)) / 86_400_000 > STALE_DAYS) out.push("stale_price");
  if (r.category === "venues") {
    if (!r.capacity) out.push("capacity");
    if (!r.perPlate) out.push("per_plate");
    if (!r.facilities) out.push("facilities");
  }
  return out;
}

const nameKey = (s: string) => s.toLowerCase().normalize("NFKC").replace(/[^\p{L}\p{M}\p{N}]+/gu, "");
const phoneKey = (s: string) => s.replace(/\D/g, "").slice(-10);

export type Duplicate = { by: "name" | "phone"; names: string[] };

/** records sharing a name or a phone number: candidates to check, not proof of a duplicate */
export function duplicates(records: ListingRecord[]): Duplicate[] {
  const out: Duplicate[] = [];
  for (const [by, key] of [["name", (r: ListingRecord) => nameKey(r.name)], ["phone", (r: ListingRecord) => phoneKey(r.phone)]] as const) {
    const groups = new Map<string, ListingRecord[]>();
    for (const r of records) {
      const k = key(r);
      if (k.length >= (by === "phone" ? 7 : 2)) groups.set(k, [...(groups.get(k) ?? []), r]);
    }
    for (const g of groups.values()) if (g.length > 1) out.push({ by, names: g.map((r) => (r.source === "research" ? `${r.name} (research)` : r.name)) });
  }
  return out;
}
