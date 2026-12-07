import { describe, expect, it } from "vitest";
import { duplicates, listingProblems, type ListingRecord } from "./quality.ts";

const record = (over: Partial<ListingRecord> = {}): ListingRecord => ({
  id: "1", name: "Hall One", source: "listing", category: "venues", status: "verified", phone: "9800000001", description: "d", address: "a",
  priceFrom: 100, priceDate: "2026-11-01", capacity: 200, perPlate: 150_000, facilities: 2, ...over,
});

describe("directory data quality", () => {
  it("reports what is missing or old", () => {
    expect(listingProblems(record(), "2026-12-05")).toEqual([]);
    expect(listingProblems(record({ priceDate: "2026-01-01" }), "2026-12-05")).toEqual(["stale_price"]);
    expect(listingProblems(record({ category: "photography", priceFrom: 0, perPlate: null, capacity: null, facilities: 0 }), "2026-12-05")).toEqual(["price"]);
  });

  it("finds shared names and phone numbers, ignoring blanks and formatting", () => {
    const found = duplicates([record(), record({ id: "2", name: "hall-one", phone: "" }), record({ id: "r3", name: "Other", phone: "+977 980-000-0001", source: "research" })]);
    expect(found).toEqual([{ by: "name", names: ["Hall One", "hall-one"] }, { by: "phone", names: ["Hall One", "Other (research)"] }]);
  });
});
