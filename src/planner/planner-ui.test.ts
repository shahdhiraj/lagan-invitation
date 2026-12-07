import { describe, expect, it } from "vitest";
import { plateText } from "@/components/planner/util";
import en from "@/i18n/en.json";
import hi from "@/i18n/hi.json";
import ne from "@/i18n/ne.json";
import { plannerText } from "@/i18n/planner";
import { safeNext } from "@/pages/SignInPage";
import { draftFromRequest, loadDraft, withCity } from "@/lib/plannerDraft";
import { ALL_CITIES } from "@/lib/cities";
import { cities } from "@/data/seed";
import { PLACES } from "./places";
import { readQuery } from "./venueQuery";
import type { VenueFacts } from "./venues";

describe("venue search address", () => {
  it("reads a plate band, a budget in rupees and facilities", () => {
    const q = readQuery(new URLSearchParams("city=pokhara&plate=1500to2000&budget=500000&f=parking&f=nonsense&sort=nope"));
    expect(q).toMatchObject({ city: "pokhara", plateMin: 1500, plateMax: 2000, budget: 50_000_000, facilities: ["parking"], sort: "recommended" });
  });
  it("takes a custom range, price on request, and drops bad values", () => {
    expect(readQuery(new URLSearchParams("min=1200&max=1800"))).toMatchObject({ plateMin: 1200, plateMax: 1800 });
    expect(readQuery(new URLSearchParams("plate=request")).onRequest).toBe(true);
    const bad = readQuery(new URLSearchParams("guests=-5&date=2027-13-45&type=castle"));
    expect([bad.guests, bad.date, bad.type]).toEqual([undefined, undefined, undefined]);
  });
});

describe("a typed request becomes a draft", () => {
  it("takes only what the sentence states", () => {
    const a = draftFromRequest("Plan a wedding in Kathmandu for 300 guests under Rs. 15 lakh.", "en");
    expect(a).toMatchObject({ city: "kathmandu", district: "Kathmandu", province: "bagmati", guests: 300, budget: 150_000_000 });
    expect(a.traditions).toEqual([]);
    expect(a.brideName).toBe("");
  });
  it("starts empty without storage and keeps the district a city implies", () => {
    expect(loadDraft("ne").language).toBe("ne");
    expect(withCity(loadDraft("en"), "pokhara").district).toBe("Kaski");
  });
});

describe("listing cities", () => {
  it("keeps the original cities first and adds each other place once", () => {
    expect(ALL_CITIES.slice(0, cities.length)).toEqual(cities);
    const slugs = ALL_CITIES.map((c) => c.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const p of PLACES) expect(slugs).toContain(p.slug);
  });
});

describe("unknown prices", () => {
  it("say price on request rather than a number", () => {
    const venue = { perPlateMin: null, perPlateMax: null } as VenueFacts;
    expect(plateText(venue, "en")).toBe(plannerText("en").priceOnRequest);
  });
});

describe("returning after sign-in", () => {
  it("goes back to the plan the couple was about to save", () => {
    expect(safeNext("/en/wedding-planner/results", "en", "client")).toBe("/en/wedding-planner/results");
    expect(safeNext("/en/my-wedding/overview?join=abc", "en", "client")).toBe("/en/my-wedding/overview?join=abc");
  });
});

describe("planner navigation words", () => {
  it("exist in all three languages", () => {
    for (const d of [en, ne, hi]) for (const key of ["home", "planner", "prices", "venues", "myWedding"]) expect((d.nav as Record<string, string>)[key]).toBeTruthy();
  });
});
