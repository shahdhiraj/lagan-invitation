import { describe, expect, it } from "vitest";
import type { Package } from "../lib/types.ts";
import { compareNotes, pickPackage } from "./compare.ts";
import { cleanTerms, cleanVenueProfile, packageEstimate, scaleTerms } from "./packages.ts";

const terms = cleanTerms({
  per: "plate", minGuests: 200, hallRental: 5_000_000, serviceChargePct: 10, taxStatus: "excluded", taxPct: 13, advancePct: 20,
  seasons: [{ from: "2027-01-01", to: "2027-02-28", price: 200_000 }], addOns: [{ name: "Band", price: 1_500_000 }], validUntil: "2027-06-30",
})!;

describe("package terms", () => {
  it("is null when a vendor states nothing, and keeps unstated facts unstated", () => {
    expect(cleanTerms(undefined)).toBeNull();
    expect(cleanTerms({})).toMatchObject({ taxStatus: "unknown", advancePct: null, decoration: null, stage: null, seasons: [], addOns: [] });
    expect(cleanTerms({ taxStatus: "included", taxPct: 13 })!.taxPct).toBe(0);
    expect(cleanTerms({ advancePct: 0 })!.advancePct).toBe(0);
  });

  it("refuses impossible figures", () => {
    expect(() => cleanTerms({ hallRental: -1 })).toThrow();
    expect(() => cleanTerms({ serviceChargePct: 101 })).toThrow();
    expect(() => cleanTerms({ validUntil: "next year" })).toThrow();
    expect(() => cleanTerms({ seasons: [{ from: "2027-02-01", to: "2027-01-01", price: 1 }] })).toThrow();
  });

  it("scales amounts and leaves percentages alone", () => {
    const s = scaleTerms(terms, 100);
    expect(s.hallRental).toBe(500_000_000);
    expect(s.seasons[0].price).toBe(20_000_000);
    expect(s.addOns[0].price).toBe(150_000_000);
    expect(s.serviceChargePct).toBe(10);
  });
});

describe("package estimate", () => {
  const pkg = { price: 150_000, per: "plate" as const, terms };

  it("bills the minimum guests and adds only the stated charges", () => {
    const e = packageEstimate(pkg, { guests: 100, addOns: [0], today: "2026-12-05" })!;
    // 200 plates x 150,000 + 5,000,000 rental + 1,500,000 band = 36,500,000; +10% = 40,150,000; +13% = 45,369,500
    expect(e).toMatchObject({ guests: 200, base: 30_000_000, rental: 5_000_000, addOns: 1_500_000, serviceCharge: 3_650_000, tax: 5_219_500, total: 45_369_500, deposit: 9_073_900, taxUnknown: false, expired: false });
  });

  it("uses the season's price inside the season only, and marks an expired price", () => {
    expect(packageEstimate(pkg, { guests: 200, date: "2027-02-28" })!.unit).toBe(200_000);
    expect(packageEstimate(pkg, { guests: 200, date: "2027-03-01" })!.unit).toBe(150_000);
    expect(packageEstimate(pkg, { guests: 200, today: "2027-07-01" })!.expired).toBe(true);
  });

  it("makes no estimate without a price or, per plate, without guests; assumes no tax or deposit", () => {
    expect(packageEstimate(pkg, {})).toBeNull();
    expect(packageEstimate({ price: 0, per: "package" }, { guests: 10 })).toBeNull();
    expect(packageEstimate({ price: 900, per: "package" }, {})).toMatchObject({ total: 900, tax: 0, deposit: null, taxUnknown: true });
  });
});

describe("venue profile", () => {
  it("keeps named spaces and menus and drops the rest", () => {
    const p = cleanVenueProfile({ spaces: [{ name: "Hall A", setting: "roof", seated: 200 }, { seated: 5 }], menus: [{ name: "Veg", diet: "vegan" }, {}], landmark: "  near the park  " });
    expect(p.spaces).toEqual([{ name: "Hall A", setting: "indoor", seated: 200, floating: 0 }]);
    expect(p.menus).toEqual([{ name: "Veg", diet: "vegan", dishes: "" }]);
    expect(p.landmark).toBe("near the park");
  });
});

describe("venue comparison", () => {
  const pack = (id: string, price: number, extra: Partial<Package> = {}): Package => ({
    id, vendor_id: "v", name_en: id, name_ne: id, price, price_type: "per_plate", inclusions_en: [], inclusions_ne: [], min_guests: null, max_guests: null, advance_percent: null, ...extra,
  });

  it("picks the package with the lowest estimate, not the lowest unit price", () => {
    const flat = pack("flat", 20_000_000, { price_type: "fixed" });
    expect(pickPackage([pack("plate", 150_000), flat], { guests: 100 })!.pkg.id).toBe("plate");
    expect(pickPackage([pack("plate", 150_000), flat], { guests: 200 })!.pkg.id).toBe("flat");
    expect(pickPackage([pack("none", 0)], { guests: 100 })).toBeNull();
  });

  it("reports stated and unstated facts, and calls nothing lowest on its own", () => {
    const a = { name: "A", capacity: 100, floating: null, picked: pickPackage([pack("a", 150_000, { terms: scaleTerms({ ...terms, minGuests: 0, decoration: true, cancellation: "No refund." }, 1) })], { guests: 300 }), taken: false };
    const b = { name: "B", capacity: null, floating: null, picked: null, taken: true };
    const notes = Object.fromEntries(compareNotes([a, b], 300).map((n) => [n.key, n.names]));
    expect(notes).toEqual({ decoration: ["A"], taken: ["B"], too_small: ["A"], capacity_unknown: ["B"], no_price: ["B"] });
    const c = { ...a, name: "C", picked: pickPackage([pack("c", 100_000)], { guests: 300 }) };
    expect(compareNotes([a, c], 300).find((n) => n.key === "lowest")!.names).toEqual(["C"]);
  });
});
