import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import en from "../../../i18n/en.json";
import ne from "../../../i18n/ne.json";
import hi from "../../../i18n/hi.json";
import { INVITE_DESIGNS, isInviteDesign, resolveDesign } from "../../../lib/types";
import { CARD_SHAPES, shapeGeometry } from "../cardShapes";
import { DESIGNS, PALETTE_VARS, themeStyle, type Palette } from "./meta";

const read = (rel: string) => readFileSync(new URL(rel, import.meta.url), "utf8");
const globals = read("../../../styles/globals.css");

/** A colour token from the @theme block of globals.css. */
function token(name: string): string {
  const m = new RegExp(`${name}:\\s*(#[0-9a-fA-F]{6})`).exec(globals);
  if (!m) throw new Error(`${name} not found in globals.css`);
  return m[1];
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (hex: string) => {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast ratio between two opaque colours. */
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
/** `fg` at `alpha` opacity over `bg`, as Tailwind's `text-on-stage/80` would paint it. */
const over = (fg: string, bg: string, alpha: number) => {
  const mixed = rgb(fg).map((v, i) => Math.round(v * alpha + rgb(bg)[i] * (1 - alpha)));
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

const AA = 4.5;
const INK = token("--color-ink");
const MUTED = token("--color-muted");
const WHITE = "#ffffff";

describe("card shapes", () => {
  it("gives every design its own silhouette", () => {
    const used = INVITE_DESIGNS.map((d) => DESIGNS[d].cardShape);
    expect(new Set(used).size).toBe(INVITE_DESIGNS.length);
    for (const s of used) expect(CARD_SHAPES).toContain(s);
  });

  it("draws every shape as a closed path with finite numbers at phone and tablet sizes", () => {
    for (const s of CARD_SHAPES) {
      for (const [w, h] of [[300, 480], [384, 560], [520, 640], [220, 260]]) {
        const g = shapeGeometry(s, w, h);
        expect(g.d, s).toMatch(/^M/);
        expect(g.d, s).toMatch(/Z$/);
        expect(g.d, s).not.toMatch(/NaN|Infinity/);
        expect(g.padTop).toBeGreaterThanOrEqual(0);
        expect(g.padBottom).toBeGreaterThanOrEqual(0);
      }
    }
  });
});

describe("design registry", () => {
  it("has metadata for exactly the designs in INVITE_DESIGNS", () => {
    expect(Object.keys(DESIGNS).sort()).toEqual([...INVITE_DESIGNS].sort());
  });

  it("resolves unknown stored values to the original design", () => {
    expect(resolveDesign("kamal")).toBe("kamal");
    expect(resolveDesign("from-the-future")).toBe("dhoka");
    expect(resolveDesign(null)).toBe("dhoka");
    expect(isInviteDesign("himal")).toBe(true);
    expect(isInviteDesign("nope")).toBe(false);
  });

  it("sets every colour role and the display font in each theme", () => {
    for (const design of INVITE_DESIGNS) {
      const style = themeStyle(design) as Record<string, string>;
      for (const cssVar of Object.values(PALETTE_VARS)) expect(style[cssVar], `${design} ${cssVar}`).toMatch(/^#[0-9a-f]{6}$/i);
      expect(style["--font-display"]).toContain("--font-");
    }
  });

  it("gives each design a gate that finishes after it starts to fade", () => {
    for (const design of INVITE_DESIGNS) {
      const { timing, aspect } = DESIGNS[design];
      expect(timing.finishAt, design).toBeGreaterThan(timing.enterAt);
      expect(aspect, design).toBeGreaterThan(0);
    }
  });

  it("assigns varied architectural layout tokens across all 17 designs", () => {
    const heroFormats = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].layout.hero));
    const ceremonyFormats = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].layout.ceremony));
    const patraFormats = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].layout.patra));
    const coupleFormats = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].layout.couple));
    const dateFormats = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].layout.date));
    const storyFormats = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].layout.story));
    const vowsFormats = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].layout.vows));
    const travelFormats = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].layout.travel));
    const rsvpFormats = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].layout.rsvp));
    const videoFormats = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].layout.video));

    expect(heroFormats.size).toBeGreaterThanOrEqual(5);
    expect(ceremonyFormats.size).toBeGreaterThanOrEqual(5);
    expect(patraFormats.size).toBeGreaterThanOrEqual(4);
    expect(coupleFormats.size).toBeGreaterThanOrEqual(4);
    expect(dateFormats.size).toBeGreaterThanOrEqual(3);
    expect(storyFormats.size).toBeGreaterThanOrEqual(3);
    expect(vowsFormats.size).toBeGreaterThanOrEqual(3);
    expect(travelFormats.size).toBeGreaterThanOrEqual(3);
    expect(rsvpFormats.size).toBeGreaterThanOrEqual(3);
    expect(videoFormats.size).toBeGreaterThanOrEqual(2);
  });
});

describe("keeping the copies of the design list in step", () => {
  it("matches the Dhoka palette to the defaults in globals.css", () => {
    for (const key of Object.keys(PALETTE_VARS) as (keyof Palette)[]) {
      expect(DESIGNS.dhoka.palette[key].toLowerCase(), key).toBe(token(PALETTE_VARS[key]).toLowerCase());
    }
  });

  it("lists the same designs in the latest check constraint", () => {
    const dir = new URL("../../../../supabase/migrations/", import.meta.url);
    const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
    const latest = files.filter((f) => readFileSync(new URL(f, dir), "utf8").includes("invitations_design_check")).pop();
    expect(latest, "a migration defining invitations_design_check").toBeDefined();
    const sql = readFileSync(new URL(latest!, dir), "utf8");
    const list = /check\s*\(\s*design\s+in\s*\(([^)]*)\)/i.exec(sql)?.[1] ?? "";
    const names = [...list.matchAll(/'([a-z]+)'/g)].map((m) => m[1]);
    expect([...names].sort()).toEqual([...INVITE_DESIGNS].sort());
  });

  it.each([
    ["en", en],
    ["ne", ne],
    ["hi", hi],
  ])("has a name, blurb, button label and note for every design in %s", (_lang, dict) => {
    const designs = dict.invitations.designs as Record<string, Record<string, string>>;
    expect(Object.keys(designs).sort()).toEqual([...INVITE_DESIGNS].sort());
    for (const design of INVITE_DESIGNS) {
      for (const field of ["name", "blurb", "cta", "note"]) expect(designs[design][field]?.trim(), `${design}.${field}`).toBeTruthy();
    }
  });
});

describe("palette contrast (WCAG AA, 4.5:1)", () => {
  describe.each(INVITE_DESIGNS)("%s", (design) => {
    const p = DESIGNS[design].palette;
    const pairs: [string, string, string][] = [
      // text on the backdrop, including the translucent variants used for small print
      ["on-stage on stage", p.onStage, p.stage],
      ["on-stage on stage-deep", p.onStage, p.stageDeep],
      ["on-stage on stage-glow", p.onStage, p.stageGlow],
      ["on-stage/90 on stage (skip link)", over(p.onStage, p.stage, 0.9), p.stage],
      ["on-stage/85 on stage-deep (notes)", over(p.onStage, p.stageDeep, 0.85), p.stageDeep],
      ["on-stage/80 on stage (small label)", over(p.onStage, p.stage, 0.8), p.stage],
      // the gate button: stage-coloured label on an on-stage button
      ["stage on on-stage (button)", p.stage, p.onStage],
      // text on the card
      ["ink on surface", INK, p.surface],
      ["muted on surface", MUTED, p.surface],
      ["muted on white", MUTED, WHITE],
      ["brand on surface", p.brand, p.surface],
      ["brand on surface-soft", p.brand, p.surfaceSoft],
      ["brand on white", p.brand, WHITE],
      ["trim-ink on surface", p.trimInk, p.surface],
      ["trim-ink on white", p.trimInk, WHITE],
      // white label on the brand buttons
      ["white on brand", WHITE, p.brand],
      ["white on brand-dark", WHITE, p.brandDark],
    ];
    it.each(pairs)("%s", (_label, fg, bg) => {
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(AA);
    });
  });
});
