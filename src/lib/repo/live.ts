/** Vendors that signed up on this platform and were approved. They come from the Lagan API and are merged into the seed listings. If the server is not reachable the list is simply empty. */
import type { Availability, Package, Vendor } from "../types";

export type LiveVendor = { vendor: Vendor; packages: Package[]; availability: Availability[] };

let cache: Promise<LiveVendor[]> | null = null;
let loadedAt = 0;
const TTL = 30_000;

export function liveVendors(): Promise<LiveVendor[]> {
  if (cache && Date.now() - loadedAt < TTL) return cache;
  loadedAt = Date.now();
  cache = fetch("/api/vendors", { headers: { Accept: "application/json" } })
    .then((r) => (r.ok && (r.headers.get("content-type") ?? "").includes("json") ? r.json() : { vendors: [] }))
    .then((j: { vendors?: { vendor: Vendor; packages: Package[]; blocks?: { date: string; status: "booked" | "blocked" }[] }[] }) =>
      (j.vendors ?? []).map((x) => ({
        vendor: x.vendor,
        packages: x.packages,
        availability: (x.blocks ?? []).map((b) => ({ vendor_id: x.vendor.id, date: b.date, slot: "full_day" as const, status: b.status })),
      })),
    )
    .catch(() => []);
  return cache;
}

export const resetLiveVendors = () => {
  cache = null;
};
