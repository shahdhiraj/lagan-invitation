import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PACKAGE_SERVICES, packageBySlug, PACKAGES } from "./data";
import { allowanceRate, billItems, buildBill, newDraft, readDraft, type EstimateDraft } from "./estimateBill";
import { estimateCost } from "./finance";
import { PACKAGE_ABOUT, PACKAGE_PHOTOS, SERVICE_ABOUT } from "./packageContent";
import { clean } from "./schema";

const draft = (slug: string, patch: Partial<EstimateDraft> = {}) => ({ ...newDraft(packageBySlug(slug)!), ...patch });
const on = (d: EstimateDraft, service: keyof EstimateDraft["rows"], row: Partial<EstimateDraft["rows"]["ritual"]> = {}) => ({
  ...d,
  rows: { ...d.rows, [service]: { ...d.rows[service], on: true, ...row } },
});

describe("package estimate", () => {
  it("every package has a photo that exists and a description, and every service has notes", () => {
    for (const p of PACKAGES) {
      expect(existsSync(`public${PACKAGE_PHOTOS[p.slug].src}`), p.slug).toBe(true);
      expect(PACKAGE_ABOUT[p.slug], p.slug).toHaveLength(3);
    }
    for (const s of PACKAGE_SERVICES) expect(SERVICE_ABOUT[s].ask).toHaveLength(3);
  });

  it("agrees with the planner's own estimate for an untouched package", () => {
    for (const p of PACKAGES) {
      const bill = buildBill(newDraft(p));
      const e = estimateCost({ guests: p.guests, level: p.level, mealEvents: 2, services: p.services });
      expect([bill.low, bill.totals.total, bill.high], p.slug).toEqual([e.low, e.plan, e.high]);
    }
  });

  it("starts the make-your-own package empty", () => {
    const bill = buildBill(draft("custom"));
    expect(bill.lines).toEqual([]);
    expect(bill.totals.total).toBe(0);
  });

  it("uses a typed rate and quantity instead of the allowance", () => {
    const bill = buildBill(on(draft("custom", { guests: "300", ceremonies: "1", contingency: false }), "venue_catering", { rate: "1,500" }));
    expect(bill.lines).toMatchObject([{ qty: 300, unitPrice: 150_000, amount: 45_000_000, source: "own" }]);
    expect(bill.low).toBe(bill.high);
    const fewer = buildBill(on(draft("custom", { contingency: false }), "decoration", { qty: "3", level: "premium" }));
    expect(fewer.lines[0]).toMatchObject({ qty: 3, unitPrice: allowanceRate("decoration", "premium")!.plan, source: "allowance" });
  });

  it("invents no price for a service without an allowance", () => {
    const bill = buildBill(on(draft("custom"), "accommodation"));
    expect(bill.lines).toMatchObject([{ service: "accommodation", amount: 0, source: "none" }]);
    expect(bill.totals.total).toBe(0);
  });

  it("applies items, contingency, discount, service charge, tax and advance in that order", () => {
    const d = draft("custom", { extras: [{ name: "Sari", qty: "2", rate: "10000" }, { name: "  ", qty: "1", rate: "999" }], discount: "1000", servicePct: "10", taxPct: "13", advance: "5000" });
    const bill = buildBill(d);
    expect(bill.lines.map((l) => [l.kind, l.amount])).toEqual([["extra", 2_000_000], ["contingency", 100_000]]);
    // (21,000 - 1,000) + 10% = 22,000; + 13% = 24,860
    expect(bill.totals).toMatchObject({ subtotal: 2_100_000, discount: 100_000, serviceCharge: 200_000, tax: 286_000, total: 2_486_000, balance: 1_986_000 });
  });

  it("never goes negative or unbounded on odd input", () => {
    const bill = buildBill(on(draft("custom", { guests: "-5", discount: "-100", taxPct: "900" }), "venue_catering", { rate: "abc", qty: "-2" }));
    expect(bill.totals.total).toBe(0);
    expect(bill.charges).toMatchObject({ discount: 0, taxPct: 100 });
  });

  it("makes lines the quotation record accepts", () => {
    const d = on(draft("luxury", { extras: [{ name: "x".repeat(300), qty: "", rate: "50" }] }), "accommodation");
    const items = billItems(buildBill(d), (l) => l.name || l.key);
    const stored = clean("quotation", { vendor: "My own estimate", status: "draft", items, ...buildBill(d).charges });
    expect(stored.items).toHaveLength(items.length);
  });

  it("reads a stored draft back without trusting it", () => {
    const template = packageBySlug("essential")!;
    const kept = draft("essential", { client: "A & B", date: "2027-02-01", extras: [{ name: "Gifts", qty: "1", rate: "100" }] });
    expect(readDraft(JSON.parse(JSON.stringify(kept)), template)).toEqual(kept);
    expect(readDraft("nonsense", template)).toEqual(newDraft(template));
    const bad = readDraft({ level: "gold", date: "soon", client: 7, rows: { ritual: { on: "yes", level: "x" }, hack: {} }, extras: "no" }, template);
    expect(bad).toMatchObject({ level: "economy", date: "", client: "", extras: [], rows: { ritual: { on: false, level: "" } } });
    expect(Object.keys(bad.rows)).toHaveLength(PACKAGE_SERVICES.length);
  });
});
