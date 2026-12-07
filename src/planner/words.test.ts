import { describe, expect, it } from "vitest";
import { lineAmount, quotationTotals } from "./finance";
import { chosenServices, servicesFor } from "./generate";
import { clean, cleanAnswers, EMPTY_ANSWERS } from "./schema";
import type { QuoteLine } from "./types";
import { groupedRupees, rupees, rupeesInWords } from "./words";

describe("money on documents", () => {
  it("groups rupees the Nepali way, to the paisa", () => {
    expect(rupees(520_000_00)).toBe("Rs. 5,20,000.00");
    expect(groupedRupees(0)).toBe("0.00");
    expect(groupedRupees(5)).toBe("0.05");
    expect(groupedRupees(999_99)).toBe("999.99");
    expect(groupedRupees(1_000_00)).toBe("1,000.00");
    expect(groupedRupees(100_000_000_000)).toBe("1,00,00,00,000.00");
    expect(groupedRupees(-5_000_00)).toBe("-5,000.00");
  });

  it("writes an amount in words", () => {
    expect(rupeesInWords(520_000_00)).toBe("Nepalese Rupees Five Lakh Twenty Thousand Only");
    expect(rupeesInWords(0)).toBe("Nepalese Rupees Zero Only");
    expect(rupeesInWords(1_01_70_00_000_00)).toBe("Nepalese Rupees One Hundred One Crore Seventy Lakh Only");
    expect(rupeesInWords(1_115_19)).toBe("Nepalese Rupees One Thousand One Hundred Fifteen and Nineteen Paisa Only");
    expect(() => rupeesInWords(-1)).toThrow();
    expect(() => rupeesInWords(1.5)).toThrow();
  });
});

const line = (patch: Partial<QuoteLine>): QuoteLine => ({ name: "x", qty: 1, unitPrice: 100_00, included: false, ...patch });
const base = { discount: 0, serviceChargePct: 0, taxPct: 0, deposit: 0 };

describe("quotation totals", () => {
  it("takes line discounts first and leaves optional and included lines out", () => {
    const t = quotationTotals({ ...base, discount: 50_00, serviceChargePct: 10, taxPct: 13, taxMode: "rate", deposit: 100_00, items: [line({ qty: 3, discount: 20_00 }), line({ optional: true, unitPrice: 999_00 }), line({ included: true })] });
    expect(t).toMatchObject({ subtotal: 300_00, lineDiscounts: 20_00, discount: 50_00, serviceCharge: 23_00, optional: 999_00 });
    expect(t.tax).toBe(Math.round(253_00 * 0.13));
    expect(t.total).toBe(253_00 + t.tax);
    expect(t.balance).toBe(t.total - 100_00);
  });

  it("works out no tax while the treatment is unconfirmed", () => {
    const t = quotationTotals({ ...base, taxPct: 13, taxMode: "pending", items: [line({})] });
    expect(t).toMatchObject({ tax: 0, total: 100_00, taxPending: true });
    // a record made before tax treatment existed keeps its rate
    expect(quotationTotals({ ...base, taxPct: 13, items: [line({})] }).total).toBe(113_00);
  });

  it("never discounts a line below nothing", () => {
    expect(lineAmount(line({ discount: 500_00 }))).toBe(0);
  });

  it("refuses negative figures and keeps up to 100 lines", () => {
    expect(() => clean("quotation", { vendor: "v", items: [line({ unitPrice: -1 })] })).toThrow();
    expect(() => clean("quotation", { vendor: "v", items: [line({ discount: -1 })] })).toThrow();
    expect(() => clean("quotation", { vendor: "v", items: [], deposit: -1 })).toThrow();
    expect((clean("quotation", { vendor: "v", items: Array.from({ length: 100 }, () => line({})) }).items as unknown[]).length).toBe(100);
    expect(() => clean("quotation", { vendor: "v", items: Array.from({ length: 101 }, () => line({})) })).toThrow();
  });
});

describe("chosen services", () => {
  it("suggests until the couple chooses, and leaves out what they have", () => {
    expect(chosenServices(EMPTY_ANSWERS)).toEqual(servicesFor(EMPTY_ANSWERS));
    const a = cleanAnswers({ services: ["decoration", "ritual", "nonsense"], arranged: ["ritual"], strictBudget: true });
    expect(a.services).toEqual(["decoration", "ritual"]);
    expect(a.strictBudget).toBe(true);
    expect(chosenServices(a)).toEqual(["decoration"]);
    // "not needed" for everything is an answer, and survives being stored
    expect(chosenServices(cleanAnswers({ servicesPicked: true, services: [] }))).toEqual([]);
  });
});
