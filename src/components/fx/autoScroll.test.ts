import { describe, expect, it } from "vitest";
import { stageRate } from "./autoScroll";

describe("auto scroll speed", () => {
  const weights = [1, 3, 1];
  const seconds = [5, 30, 5];
  it("moves through a chapter in the seconds set for it", () => {
    // chapter 0 is 1/5 of the scroll and gets 5 seconds
    expect(stageRate(0.05, weights, seconds)).toBeCloseTo(1 / 5 / 5, 6);
    // chapter 1 is 3/5 of the scroll and gets 30 seconds, so it is slower
    expect(stageRate(0.4, weights, seconds)).toBeCloseTo(3 / 5 / 30, 6);
    expect(stageRate(0.4, weights, seconds)).toBeLessThan(stageRate(0.05, weights, seconds));
  });
  it("integrates to the planned total time", () => {
    let p = 0;
    let t = 0;
    while (p < 1 && t < 200) {
      p += stageRate(p, weights, seconds) * 0.01;
      t += 0.01;
    }
    expect(t).toBeGreaterThan(39);
    expect(t).toBeLessThan(41); // 5 + 30 + 5
  });
  it("stays defined at the very ends", () => {
    expect(stageRate(0, weights, seconds)).toBeGreaterThan(0);
    expect(stageRate(1, weights, seconds)).toBeGreaterThan(0);
    expect(Number.isFinite(stageRate(2, weights, seconds))).toBe(true);
  });
});
