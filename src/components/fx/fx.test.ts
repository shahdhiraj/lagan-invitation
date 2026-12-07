import { describe, expect, it } from "vitest";
import { DEFAULT_WEDDING, dateOnly, mainEvent, weekdayOf } from "@/data/weddingData";
import { SEVEN_VOWS } from "@/data/sevenVows";
import { BurstField } from "./bursts";
import { dateTokens, rollFrame } from "./dateTokens";
import { EmberField } from "./embers";
import { PetalField } from "./petals";

/** a repeatable random source, so a failing run can be reproduced */
function seeded(seed = 7) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

describe("seven vows", () => {
  it("has exactly seven, each with an ordinal, a theme and a sentence, none repeated", () => {
    expect(SEVEN_VOWS).toHaveLength(7);
    for (const v of SEVEN_VOWS) {
      expect(v.ordinal.length).toBeGreaterThan(3);
      expect(v.theme.length).toBeGreaterThan(3);
      expect(v.text.length).toBeGreaterThan(20);
    }
    expect(new Set(SEVEN_VOWS.map((v) => v.ordinal)).size).toBe(7);
    expect(new Set(SEVEN_VOWS.map((v) => v.text)).size).toBe(7);
  });
});

describe("the date that is kept for the reveal", () => {
  it("is the wedding day, 06 December 2026, split into weekday and date", () => {
    const ev = mainEvent(DEFAULT_WEDDING);
    expect(ev?.iso).toBe("2026-12-06");
    expect(weekdayOf(ev?.dateLabel ?? "")).toBe("रविवार");
    expect(dateOnly(ev?.dateLabel ?? "")).toBe("06 दिसम्बर 2026");
  });

  it("falls back to the second, then first, event when none is called vivah", () => {
    const renamed = { ...DEFAULT_WEDDING, events: DEFAULT_WEDDING.events.map((e) => ({ ...e, id: `x-${e.id}` })) };
    expect(mainEvent(renamed)?.id).toBe("x-vivah");
    expect(mainEvent({ ...DEFAULT_WEDDING, events: [] })).toBeUndefined();
  });

  it("splits into one token per digit with the month word kept whole", () => {
    const t = dateTokens("06 दिसम्बर 2026");
    expect(t.filter((x) => x.digit)).toHaveLength(6);
    expect(t.map((x) => x.text).join("")).toBe("06 दिसम्बर 2026");
    expect(t.find((x) => !x.digit && x.text.includes("दिसम्बर"))).toBeTruthy();
  });

  it("rolls digits left to right and lands on exactly the real date, never a wrong one at the end", () => {
    const t = dateTokens("06 दिसम्बर 2026");
    const rand = seeded();
    const early = rollFrame(t, 0, rand);
    expect(early.done).toBe(false);
    const mid = rollFrame(t, 520 + 130 * 2, rand);
    expect(mid.done).toBe(false);
    expect(mid.shown[0]).toBe("0"); // the first digit has locked
    expect(mid.shown[1]).toBe("6");
    const end = rollFrame(t, 520 + 130 * 6, rand);
    expect(end.done).toBe(true);
    expect(end.shown.join("")).toBe("06 दिसम्बर 2026");
  });
});

describe("fireworks and confetti", () => {
  it("launch rockets that burst into sparks, then everything dies away", () => {
    const f = new BurstField(seeded(3));
    expect(f.active).toBe(false);
    f.fireworks(900, 600, 5);
    f.confettiBlast(900, 600, "both", 100);
    expect(f.rockets).toHaveLength(5);
    expect(f.confetti).toHaveLength(100);
    let peak = 0;
    for (let i = 0; i < 60 * 3; i++) {
      f.step(1 / 60);
      peak = Math.max(peak, f.sparks.length);
    }
    expect(peak).toBeGreaterThan(150); // rockets burst
    expect(f.rockets).toHaveLength(0);
    for (let i = 0; i < 60 * 12; i++) f.step(1 / 60);
    expect(f.active).toBe(false); // nothing keeps the animation loop awake
  });

  it("never exceeds its particle caps, however many blasts are asked for", () => {
    const f = new BurstField(seeded(5));
    for (let i = 0; i < 30; i++) {
      f.confettiBlast(800, 500, "both", 200);
      f.fireworks(800, 500, 7);
      for (let k = 0; k < 20; k++) f.step(1 / 60);
    }
    expect(f.confetti.length).toBeLessThanOrEqual(420);
    expect(f.sparks.length).toBeLessThanOrEqual(1500);
  });

  it("fires confetti up and toward the middle from each corner", () => {
    const f = new BurstField(seeded(9));
    f.confettiBlast(800, 500, "left", 40);
    expect(f.confetti.every((c) => c.x < 0 && c.vx > 0 && c.vy < 0)).toBe(true);
    const g = new BurstField(seeded(9));
    g.confettiBlast(800, 500, "right", 40);
    expect(g.confetti.every((c) => c.x > 800 && c.vx < 0 && c.vy < 0)).toBe(true);
  });
});

describe("petal rain", () => {
  it("fills the screen at once, with more on a wide screen than a phone", () => {
    const wide = new PetalField(4, 3, seeded(1));
    wide.resize(1440, 900);
    const phone = new PetalField(4, 3, seeded(1));
    phone.resize(390, 844);
    expect(phone.pieces.length).toBeGreaterThanOrEqual(22);
    expect(wide.pieces.length).toBeGreaterThan(phone.pieces.length);
    expect(wide.pieces.length).toBeGreaterThanOrEqual(70);
    expect(wide.pieces.some((p) => p.leaf)).toBe(true);
    expect(wide.pieces.every((p) => p.y >= 0 && p.y <= 900)).toBe(true);
  });

  it("keeps a steady count (recycling at the top) and a burst falls once and is gone", () => {
    const f = new PetalField(4, 3, seeded(2));
    f.resize(1000, 700);
    const steady = f.pieces.length;
    f.burst(40);
    expect(f.pieces.length).toBe(steady + 40);
    for (let i = 0; i < 60 * 40; i++) f.step(1 / 60);
    expect(f.pieces.some((p) => p.temp)).toBe(false);
    expect(Math.abs(f.pieces.length - steady)).toBeLessThanOrEqual(3);
    expect(f.pieces.every((p) => p.y < 700 + 40)).toBe(true);
  });

  it("sheds density on a slow device instead of stuttering", () => {
    const f = new PetalField(4, 3, seeded(4));
    f.resize(1200, 800);
    const before = f.target;
    for (let i = 0; i < 400; i++) f.step(0.045);
    expect(f.target).toBeLessThan(before);
    expect(f.quality).toBeGreaterThanOrEqual(0.45);
  });
});

describe("embers", () => {
  it("rise from the fire and fade out when it stops", () => {
    const e = new EmberField(seeded(6));
    for (let i = 0; i < 120; i++) e.step(1 / 60, 100, 300, 40, 40);
    expect(e.embers.length).toBeGreaterThan(10);
    expect(e.embers.every((m) => m.y < 300)).toBe(true);
    for (let i = 0; i < 60 * 6; i++) e.step(1 / 60, 100, 300, 40, 0);
    expect(e.active).toBe(false);
  });
});
