/**
 * What can honestly be said about venues side by side, from their own listings. Plain rules over stated facts:
 * paid placement is not an input, and a fact a listing leaves out is reported as left out.
 */
import type { Package } from "../lib/types.ts";
import { packageEstimate, type PackageEstimate } from "./packages.ts";

export type Picked = { pkg: Package; estimate: PackageEstimate | null };

/** the package with the lowest estimate for these guests and date; without an estimate, the lowest stated price */
export function pickPackage(packages: Package[], q: { guests?: number; date?: string; today?: string }): Picked | null {
  const priced = packages
    .filter((pkg) => pkg.price > 0)
    .map((pkg) => ({ pkg, estimate: packageEstimate({ price: pkg.price, per: pkg.price_type === "per_plate" ? "plate" : "package", terms: pkg.terms }, q) }));
  const rank = (p: Picked) => (p.estimate ? p.estimate.total : Number.MAX_SAFE_INTEGER);
  return priced.sort((a, b) => rank(a) - rank(b) || a.pkg.price - b.pkg.price)[0] ?? null;
}

export type CompareItem = { name: string; capacity: number | null; floating: number | null; picked: Picked | null; taken: boolean };

export type NoteKey = "lowest" | "decoration" | "taken" | "too_small" | "capacity_unknown" | "no_price" | "tax_unknown" | "no_cancellation";
export type CompareNote = { key: NoteKey; names: string[] };

export function compareNotes(items: CompareItem[], guests?: number): CompareNote[] {
  const names = (test: (i: CompareItem) => boolean) => items.filter(test).map((i) => i.name);
  const totals = items.flatMap((i) => (i.picked?.estimate ? [i.picked.estimate.total] : []));
  // "lowest" means nothing when only one listing can be estimated
  const lowest = totals.length > 1 ? Math.min(...totals) : null;
  const notes: CompareNote[] = [
    { key: "lowest", names: names((i) => lowest !== null && i.picked?.estimate?.total === lowest) },
    { key: "decoration", names: names((i) => i.picked?.pkg.terms?.decoration === true) },
    { key: "taken", names: names((i) => i.taken) },
    { key: "too_small", names: names((i) => Boolean(guests) && i.capacity !== null && i.capacity < guests! && (i.floating ?? 0) < guests!) },
    { key: "capacity_unknown", names: names((i) => i.capacity === null) },
    { key: "no_price", names: names((i) => !i.picked) },
    { key: "tax_unknown", names: names((i) => Boolean(i.picked) && (i.picked!.pkg.terms?.taxStatus ?? "unknown") === "unknown") },
    { key: "no_cancellation", names: names((i) => Boolean(i.picked) && !i.picked!.pkg.terms?.cancellation) },
  ];
  return notes.filter((n) => n.names.length > 0);
}
