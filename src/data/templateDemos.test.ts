import { describe, expect, it } from "vitest";
import { INVITE_DESIGNS } from "../lib/types";
import { getAllTemplateDemos, getTemplateDemo, getTemplateDemoBySlug } from "./templateDemos";

describe("wedding template demos", () => {
  it("provides a complete unique couple dataset for every design", () => {
    const all = getAllTemplateDemos();
    expect(all.length).toBe(INVITE_DESIGNS.length);

    const slugs = new Set(all.map((d) => d.slug));
    expect(slugs.size).toBe(INVITE_DESIGNS.length);

    const couples = new Set(all.map((d) => `${d.partner_one_en}|${d.partner_two_en}`));
    expect(couples.size).toBe(INVITE_DESIGNS.length);

    for (const design of INVITE_DESIGNS) {
      const demo = getTemplateDemo(design);
      expect(demo.design, design).toBe(design);
      expect(demo.shloka, design).toBeTruthy();
      expect(demo.muhurta_en && demo.muhurta_ne && demo.muhurta_hi, design).toBeTruthy();
      expect(demo.dress_theme_en && demo.dress_theme_ne && demo.dress_theme_hi, design).toBeTruthy();
      expect(demo.hospitality_en && demo.hospitality_ne && demo.hospitality_hi, design).toBeTruthy();
      expect(demo.ceremonies.length, design).toBeGreaterThanOrEqual(2);
      for (const c of demo.ceremonies) {
        expect(Boolean(c.photo && c.valet_en && c.music_en && c.seating_en), `${design}:${c.key}`).toBe(true);
      }
      expect(demo.arrangements?.length, design).toBe(6);
      expect(demo.story?.length ?? 0, design).toBeGreaterThanOrEqual(2);
      expect(demo.saptapadi?.length ?? 0, design).toBe(7);
      expect((demo.bride_elders?.length ?? 0) + (demo.groom_elders?.length ?? 0), design).toBeGreaterThanOrEqual(2);
      expect(getTemplateDemoBySlug(demo.slug)?.design).toBe(design);
    }
  });
});
