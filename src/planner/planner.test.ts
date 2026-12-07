import { describe, expect, it } from "vitest";
import { vendors } from "../data/seed";
import { adToBs, formatBs } from "../lib/bsdate";
import { DEFAULT_WEDDING } from "../data/weddingData";
import { readRequest } from "./ask";
import { GUEST_COLUMNS, guestKey, parseCsv, records, toCsv } from "./csv";
import { PACKAGES, SUGGESTED_SPLIT, suggestedAllocation } from "./data";
import { budgetFindings, budgetSummary, cateringCost, estimateCost, netPaid, nights, quotationTotals, stayCost } from "./finance";
import { generateChecklist, generatePlan, nepalTodayIso } from "./generate";
import { weddingToInvitation } from "./invitation";
import { L } from "./labels";
import { canRead, canWrite, redactGuest } from "./permissions";
import { PLACES, PROVINCES } from "./places";
import { clean, cleanAnswers, EMPTY_ANSWERS, FieldError } from "./schema";
import type { Expense, Payment } from "./types";
import { matchesVenue, rankVenues, venueFacts, type VenueFacts } from "./venues";

const rs = (n: number) => n * 100;
const expense = (id: string, over: Partial<Expense> = {}): Expense => ({
  ...(clean("expense", { title: id, category: "other" }) as Omit<Expense, "id">),
  id,
  ...over,
});
const payment = (expenseId: string, amount: number, over: Partial<Payment> = {}): Payment => ({
  ...(clean("payment", { expenseId, amount, status: "successful", method: "cash" }) as Omit<Payment, "id">),
  id: `p${amount}`,
  ...over,
});

describe("budget arithmetic", () => {
  it("uses the confirmed amount when there is one, else the estimate", () => {
    const s = budgetSummary(rs(1_500_000), [expense("a", { estimated: rs(100), confirmed: rs(150) }), expense("b", { estimated: rs(200) })], []);
    expect(s.projected).toBe(rs(350));
    expect(s.confirmed).toBe(rs(150));
    expect(s.remaining).toBe(rs(1_500_000) - rs(350));
  });

  it("does not count a package and the services inside it twice", () => {
    const list = [expense("pkg", { confirmed: rs(500_000) }), expense("food", { estimated: rs(300_000), includedIn: "pkg" })];
    expect(budgetSummary(0, list, []).projected).toBe(rs(500_000));
    // if the package is cancelled, the inner line counts again
    expect(budgetSummary(0, [{ ...list[0], cancelled: true }, list[1]], []).projected).toBe(rs(300_000));
  });

  it("handles part payments, refunds, failed payments and cancellations", () => {
    expect(netPaid({ status: "successful", amount: 100, refunded: 0 })).toBe(100);
    expect(netPaid({ status: "partial_refund", amount: 100, refunded: 30 })).toBe(70);
    for (const status of ["pending", "processing", "failed", "refunded"]) expect(netPaid({ status, amount: 100, refunded: 0 })).toBe(0);
    const s = budgetSummary(0, [expense("a", { confirmed: rs(1000) })], [payment("a", rs(400)), payment("a", rs(200), { status: "failed" }), payment("a", rs(100), { status: "partial_refund", refunded: rs(40) })]);
    expect(s.paid).toBe(rs(460));
    expect(s.outstanding).toBe(rs(540));
  });

  it("owes nothing on an estimate, and keeps money already paid on a cancelled line visible", () => {
    const s = budgetSummary(0, [expense("est", { estimated: rs(900) }), expense("gone", { confirmed: rs(500), cancelled: true })], [payment("gone", rs(100))]);
    expect(s.outstanding).toBe(0);
    expect(s.paid).toBe(rs(100));
    expect(s.projected).toBe(rs(900));
  });

  it("reports over-budget, duplicates and a missing contingency", () => {
    const s = budgetSummary(rs(100), [expense("x", { title: "Hall", estimated: rs(80) }), expense("y", { title: "hall", estimated: rs(80) })], []);
    expect(budgetFindings(s, 15).map((f) => f.code)).toEqual(expect.arrayContaining(["over_budget", "duplicate", "no_contingency", "cut_target"]));
    expect(budgetFindings(s, 15).find((f) => f.code === "cut_target")).toMatchObject({ amount: rs(24) });
  });

  it("splits a 15 lakh budget as the sample plan does, leaving 1 lakh free", () => {
    const a = suggestedAllocation(rs(1_500_000));
    expect(a.venue_catering).toBe(rs(550_000));
    expect(a.contingency).toBe(rs(80_000));
    expect(rs(1_500_000) - Object.values(a).reduce((x, y) => x + y, 0)).toBe(rs(100_000));
    expect(SUGGESTED_SPLIT.reduce((s, [, n]) => s + n, 0)).toBe(1400);
  });
});

describe("catering and quotations", () => {
  const base = { adults: 300, children: 0, minimumGuarantee: 0, adultRate: rs(1500), childRate: 0, staffMeals: 0, staffRate: 0, extraMeals: 0, beverages: 0, liveCounters: 0, venueRental: rs(50_000), rentalIncluded: true, equipment: 0, discount: 0, serviceChargePct: 0, taxPct: 0 };

  it("300 plates at Rs. 1,500 is Rs. 4,50,000, and an included rental is not added", () => {
    expect(cateringCost(base).total).toBe(rs(450_000));
    expect(cateringCost({ ...base, rentalIncluded: false }).total).toBe(rs(500_000));
  });

  it("bills the minimum guarantee and applies service charge before tax", () => {
    const r = cateringCost({ ...base, adults: 180, children: 20, childRate: rs(900), minimumGuarantee: 250, serviceChargePct: 10, taxPct: 13 });
    expect(r.chargeableGuests).toBe(250);
    expect(r.food).toBe(230 * rs(1500) + 20 * rs(900));
    expect(r.serviceCharge).toBe(Math.round(r.food * 0.1));
    expect(r.tax).toBe(Math.round((r.food + r.serviceCharge) * 0.13));
  });

  it("adds quotation lines once and skips included ones", () => {
    const t = quotationTotals({ items: [{ name: "Plates", qty: 200, unitPrice: rs(1000), included: false }, { name: "Stage", qty: 1, unitPrice: rs(20_000), included: true }], discount: rs(10_000), serviceChargePct: 10, taxPct: 13, deposit: rs(50_000) });
    expect(t.subtotal).toBe(rs(200_000));
    expect(t.total).toBe(Math.round(rs(190_000) * 1.1 * 1.13));
    expect(t.balance).toBe(t.total - rs(50_000));
  });

  it("counts nights between check-in and check-out", () => {
    expect(nights("2027-02-10", "2027-02-13")).toBe(3);
    expect(stayCost({ rooms: 5, nightly: rs(3000), checkIn: "2027-02-10", checkOut: "2027-02-12", status: "booked" })).toBe(rs(30_000));
    expect(stayCost({ rooms: 5, nightly: rs(3000), checkIn: "2027-02-10", checkOut: "2027-02-12", status: "cancelled" })).toBe(0);
  });

  it("estimates from the allowances and says what it cannot price", () => {
    const e = estimateCost({ guests: 300, level: "standard", mealEvents: 1, services: ["venue_catering", "decoration", "invitation"] });
    expect(e.lines[0]).toMatchObject({ low: 300 * rs(1500), plan: 300 * rs(2000), high: 300 * rs(2500) });
    expect(e.unpriced).toEqual(["invitation"]);
    expect(e.plan).toBe(e.lines.reduce((s, l) => s + l.plan, 0) + e.contingency);
    expect(e.low).toBe(e.lines.reduce((s, l) => s + l.low, 0) * 1.05);
    expect(e.high).toBe(e.lines.reduce((s, l) => s + l.high, 0) * 1.05);
    const own = estimateCost({ guests: 100, level: "economy", mealEvents: 2, perPlate: rs(1200), services: ["venue_catering"] });
    expect(own.lines[0]).toMatchObject({ plan: 200 * rs(1200), basis: "own_figure" });
  });
});

describe("plan generation", () => {
  const answers = cleanAnswers({ guests: 300, budget: rs(1_500_000), city: "kathmandu", dateMode: "exact", date: "2027-02-15", traditions: ["mithila"] });

  it("builds a dated checklist with no auspicious timings invented", () => {
    const plan = generatePlan(answers, "en", "2026-12-04");
    expect(plan.events.map((e) => e.key)).toContain("matkor");
    expect(plan.events.every((e) => e.start === "" && e.end === "")).toBe(true);
    expect(plan.events.find((e) => e.key === "wedding")?.date).toBe("2027-02-15");
    expect(plan.checklist.every((t) => t.status === "todo")).toBe(true);
    // a task that should already have happened is due today, never in the past
    expect(plan.checklist.filter((t) => t.due && t.due < "2026-12-04")).toEqual([]);
    expect(plan.risks.map((r) => r.code)).toContain("short_notice");
  });

  it("gives no due dates without a date, and Nepali and Hindi titles", () => {
    const open = cleanAnswers({ guests: 100 });
    expect(generateChecklist(open, "en", "2026-12-04").every((t) => !t.due)).toBe(true);
    for (const lang of ["ne", "hi"] as const) expect(generateChecklist(open, lang, "2026-12-04")[0].title).toMatch(/[ऀ-ॿ]/);
  });

  it("has all three languages for every label", () => {
    for (const group of Object.values(L)) for (const t of Object.values(group)) expect(t.filter((x) => x.trim()).length).toBe(3);
    for (const p of PACKAGES) expect(L.package[p.slug as keyof typeof L.package]).toBeDefined();
  });

  it("reads Nepal's date for the countdown", () => {
    expect(nepalTodayIso(Date.parse("2026-12-04T20:00:00Z"))).toBe("2026-12-05");
  });

  it("converts the wedding date to Bikram Sambat with the app's own converter", () => {
    expect(adToBs("2026-12-05").year).toBe(2083);
    expect(formatBs("2027-04-14", "en")).toContain("Baisakh 2084");
  });
});

describe("validation and permissions", () => {
  it("drops unknown fields and rejects bad values", () => {
    expect(clean("guest", { name: "A", isAdmin: true, rsvpToken: "x" })).not.toHaveProperty("isAdmin");
    expect(clean("guest", { name: "A" })).not.toHaveProperty("rsvpToken");
    expect(() => clean("guest", { name: "" })).toThrow(FieldError);
    expect(() => clean("expense", { title: "t", estimated: -1 })).toThrow(FieldError);
    expect(() => clean("expense", { title: "t", estimated: 1.5 })).toThrow(FieldError);
    expect(() => clean("task", { title: "t", due: "2027-02-30" })).toThrow(FieldError);
    expect(() => clean("booking", { vendor: "v", status: "paid-in-full" })).toThrow(FieldError);
  });

  it("an update changes only the fields it names", () => {
    const current = clean("task", { title: "Book hall", due: "2027-01-01" });
    expect(clean("task", { status: "done" }, current)).toMatchObject({ title: "Book hall", due: "2027-01-01", status: "done" });
  });

  it("keeps money away from guest managers and contacts away from viewers", () => {
    expect(canRead("guests", "expense")).toBe(false);
    expect(canWrite("viewer", "task")).toBe(false);
    expect(canWrite("budget", "guest")).toBe(false);
    expect(redactGuest("viewer", { name: "A", phone: "98", email: "e", notes: "n", rsvpToken: "t" })).toEqual({ name: "A", phone: "", email: "", notes: "" });
  });

  it("covers all 7 provinces and 77 districts, and every city names a real district", () => {
    expect(PROVINCES).toHaveLength(7);
    expect(new Set(PROVINCES.flatMap((p) => p.districts)).size).toBe(77);
    for (const p of PLACES) expect(PROVINCES.find((x) => x.slug === p.province)?.districts).toContain(p.district);
  });

  it("keeps a posted answers object within bounds", () => {
    expect(cleanAnswers({ traditions: ["hindu", "martian"], guests: 5 }).traditions).toEqual(["hindu"]);
    expect(() => cleanAnswers({ guests: 10_000_000 })).toThrow(FieldError);
    expect(cleanAnswers(null)).toEqual(EMPTY_ANSWERS);
  });
});

describe("venues", () => {
  const sample = vendors.filter((v) => v.category_slugs.includes("venues")).map((v) => venueFacts(v, true));
  const real: VenueFacts = { ...sample[0], slug: "real", sample: false, verified: true, rating: 4.5, ratingCount: 10, capacity: 500, perPlateMin: rs(1400), perPlateMax: rs(1800), rental: null, priceUpdated: "2026-11-01", city: "kathmandu" };

  it("never counts a sample listing as verified or rated", () => {
    expect(sample.every((v) => !v.verified && v.rating === null && v.ratingCount === 0)).toBe(true);
    // a "from" price is not a per-plate price
    expect(sample.every((v) => v.perPlateMin === null)).toBe(true);
  });

  it("excludes a venue known to be too small or booked, and keeps unknowns visible", () => {
    expect(matchesVenue(real, { guests: 600 })).toBe(false);
    expect(matchesVenue({ ...real, capacity: null }, { guests: 600 })).toBe(true);
    expect(matchesVenue(real, { date: "2027-02-02" }, new Set(["real|2027-02-02"]))).toBe(false);
    expect(matchesVenue(real, { city: "pokhara" })).toBe(false);
    expect(matchesVenue(real, { facilities: ["generator"] })).toBe(false);
  });

  it("filters by plate price only where a plate price is published", () => {
    expect(matchesVenue(real, { plateMax: 1499 })).toBe(true);
    expect(matchesVenue(real, { plateMin: 3001 })).toBe(false);
    expect(matchesVenue(sample[0], { plateMax: 1499 })).toBe(false);
    expect(matchesVenue(sample[0], { onRequest: true })).toBe(true);
  });

  it("explains its ranking and always says availability is unconfirmed", () => {
    const ranked = rankVenues([sample[0], real], { city: "kathmandu", guests: 300, budget: rs(600_000), today: "2026-12-04" });
    expect(ranked[0].venue.slug).toBe("real");
    expect(ranked[0].reasons).toEqual(expect.arrayContaining(["within_budget", "fits_guests", "in_city", "rated", "recent_price"]));
    expect(ranked[0].total).toBe(rs(420_000));
    for (const r of ranked) expect(r.missing).toContain("availability");
  });

  it("never lets paid placement change the order", () => {
    const paid = { ...sample[1], slug: "paid", featured: true };
    const free = { ...sample[1], slug: "free", featured: false };
    const [a, b] = rankVenues([paid, free], { today: "2026-12-04" });
    expect(a.score).toBe(b.score);
  });
});

describe("reading a request", () => {
  it("reads the landing page example", () => {
    expect(readRequest("Plan a wedding in Kathmandu for 300 guests under Rs. 15 lakh.")).toMatchObject({ city: "kathmandu", guests: 300, budget: rs(1_500_000), intent: "plan" });
  });

  it("reads Nepali and Hindi numbers and places", () => {
    expect(readRequest("जनकपुरमा ८ लाख भित्र विवाह, २०० पाहुना")).toMatchObject({ city: "janakpur", guests: 200, budget: rs(800_000) });
    expect(readRequest("पोखरा में 100 मेहमान के लिए होटल")).toMatchObject({ city: "pokhara", guests: 100, intent: "venues" });
  });

  it("knows the intent of the suggested prompts", () => {
    expect(readRequest("Find party palaces near Baneshwor for 400 guests")).toMatchObject({ intent: "venues", city: "kathmandu", guests: 400 });
    expect(readRequest("Reduce my wedding cost by 15%")).toMatchObject({ intent: "savings", percent: 15 });
    expect(readRequest("What are my pending payments?").intent).toBe("payments");
    expect(readRequest("What are this week's tasks?").intent).toBe("tasks");
    expect(readRequest("Create a Mithila wedding schedule")).toMatchObject({ intent: "timeline", tradition: "mithila" });
    expect(readRequest("Venues under Rs 1500 per plate")).toMatchObject({ perPlate: rs(1500), budget: 0 });
  });
});

describe("CSV and invitation", () => {
  it("round-trips quoting and defuses spreadsheet formulas", () => {
    const out = toCsv([["a,b", 'say "hi"', "=HYPERLINK(1)", "+977 9800000000"]]);
    expect(parseCsv(out)[0]).toEqual(["a,b", 'say "hi"', "'=HYPERLINK(1)", "+977 9800000000"]);
  });

  it("maps guest columns by common header names and spots duplicates", () => {
    const { rows, unknown } = records("Guest Name,Mobile,Family,Invited,Shoe size\nAsha,+977 9800-000000,Shah,3,38", GUEST_COLUMNS);
    expect(rows[0]).toEqual({ name: "Asha", phone: "+977 9800-000000", group: "Shah", party: "3" });
    expect(unknown).toEqual(["Shoe size"]);
    expect(guestKey({ name: "x", phone: "9800000000" })).toBe(guestKey({ name: "y", phone: "+977 9800-000000" }));
  });

  it("fills the invitation without keeping the previous couple's names in the text", () => {
    const answers = cleanAnswers({ brideName: "अनिशा", groomName: "आरव" });
    const events = [{ ...(clean("event", { key: "wedding", name: "शुभ विवाह", date: "2027-02-15", venue: "Hall" }) as object), id: "1" }] as never;
    const next = weddingToInvitation(answers, events, DEFAULT_WEDDING, { groomFather: "", groomMother: "", brideFather: "", brideMother: "", contactName: "", contactPhone: "" }, (d) => d);
    expect(next.groom.shortName).toBe("आरव");
    expect(next.events).toEqual([{ id: "vivah", title: "शुभ विवाह", dateLabel: "2027-02-15", iso: "2027-02-15", place: "Hall" }]);
    expect(next.introBody).not.toContain("दीपु");
    expect(next.introBody).not.toContain("सुमन");
    expect(next.mantra).toEqual(DEFAULT_WEDDING.mantra);
  });
});
