import { PLATE_BANDS } from "./data.ts";
import { isDate } from "./schema.ts";
import { VENUE_TYPES, type VenueType } from "./types.ts";
import { FACILITIES, VENUE_SORTS, type Facility, type VenueSort } from "./venues.ts";

/** the search as the address bar holds it, so it can be shared and the back button works */
export function readQuery(p: URLSearchParams) {
  const n = (k: string) => Math.max(0, Math.trunc(Number(p.get(k)) || 0)) || undefined;
  const band = PLATE_BANDS.find((b) => b[0] === p.get("plate"));
  const type = p.get("type") as VenueType;
  const sort = p.get("sort") as VenueSort;
  const date = p.get("date");
  return {
    q: p.get("q") || undefined,
    city: p.get("city") || undefined,
    date: isDate(date) ? date : undefined,
    guests: n("guests"),
    plateMin: band ? band[1] || undefined : n("min"),
    plateMax: band ? band[2] || undefined : n("max"),
    onRequest: p.get("plate") === "request" || undefined,
    budget: n("budget") ? n("budget")! * 100 : undefined,
    type: VENUE_TYPES.includes(type) ? type : undefined,
    facilities: p.getAll("f").filter((x): x is Facility => (FACILITIES as readonly string[]).includes(x)),
    verified: p.get("verified") === "1" || undefined,
    sort: VENUE_SORTS.includes(sort) ? sort : ("recommended" as VenueSort),
  };
}
