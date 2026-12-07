import { describe, expect, it } from "vitest";
import { adToBs, bsToAd, daysInBsMonth, formatBs, isIsoDate, addDays } from "./bsdate";
import { formatNPR, groupNepali, toNeDigits } from "./format";

// New Year (1 Baisakh) dates from the official Nepali calendar.
const KNOWN: [string, { year: number; month: number; day: number }][] = [
  ["2022-04-14", { year: 2079, month: 1, day: 1 }],
  ["2023-04-14", { year: 2080, month: 1, day: 1 }],
  ["2024-04-13", { year: 2081, month: 1, day: 1 }],
  ["2026-04-14", { year: 2083, month: 1, day: 1 }],
  ["2026-11-17", { year: 2083, month: 8, day: 1 }],
];

describe("BS/AD conversion", () => {
  it.each(KNOWN)("AD %s converts to the right BS date", (ad, bs) => {
    expect(adToBs(ad)).toEqual(bs);
  });

  it.each(KNOWN)("BS converts back to AD %s", (ad, bs) => {
    expect(bsToAd(bs)).toBe(ad);
  });

  it("round-trips every day for two years", () => {
    let d = "2025-01-01";
    for (let i = 0; i < 730; i++) {
      expect(bsToAd(adToBs(d))).toBe(d);
      d = addDays(d, 1);
    }
  });

  it("knows month lengths", () => {
    const len = daysInBsMonth(2083, 8);
    expect(len).toBeGreaterThanOrEqual(29);
    expect(len).toBeLessThanOrEqual(32);
  });

  it("formats in all languages", () => {
    expect(formatBs("2026-11-26", "en")).toBe("10 Mangsir 2083");
    expect(formatBs("2026-11-26", "ne")).toBe("१० मंसिर २०८३");
    expect(formatBs("2026-11-26", "hi")).toBe("१० मार्गशीर्ष २०८३");
  });

  it("validates ISO dates", () => {
    expect(isIsoDate("2026-02-30")).toBe(false);
    expect(isIsoDate("2026-11-26")).toBe(true);
    expect(isIsoDate("26-11-2026")).toBe(false);
  });
});

describe("number formatting", () => {
  it("groups the Nepali way", () => {
    expect(groupNepali(150000)).toBe("1,50,000");
    expect(groupNepali(1250000)).toBe("12,50,000");
    expect(groupNepali(999)).toBe("999");
  });
  it("formats paisa as NPR", () => {
    expect(formatNPR(15000000, "en")).toBe("Rs. 1,50,000");
    expect(formatNPR(15000000, "ne")).toBe("रु. १,५०,०००");
    expect(formatNPR(15000000, "hi")).toBe("₹ १,५०,०००");
  });
  it("converts digits", () => {
    expect(toNeDigits("2083")).toBe("२०८३");
  });
});
