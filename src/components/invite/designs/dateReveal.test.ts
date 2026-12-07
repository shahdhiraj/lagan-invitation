import { describe, expect, it } from "vitest";
import en from "../../../i18n/en.json";
import ne from "../../../i18n/ne.json";
import hi from "../../../i18n/hi.json";
import { INVITE_DESIGNS } from "../../../lib/types";
import { DESIGNS } from "./meta";

const STYLES = ["foil", "gulal", "shadow", "seal", "lotus", "gate", "scroll"];

describe("date reveal styles", () => {
  it("gives every design one of the known styles", () => {
    for (const design of INVITE_DESIGNS) expect(STYLES, design).toContain(DESIGNS[design].dateReveal);
  });

  it("uses every style at least once, so none is dead code", () => {
    const used = new Set(INVITE_DESIGNS.map((d) => DESIGNS[d].dateReveal));
    for (const s of STYLES) expect(used.has(s as never), s).toBe(true);
  });

  it.each([["en", en], ["ne", ne], ["hi", hi]])("has a hint and a button label for every style in %s", (_l, dict) => {
    const text = dict.invite.dateReveal as Record<string, { hint: string; label: string }>;
    expect(Object.keys(text).sort()).toEqual([...STYLES].sort());
    for (const s of STYLES) {
      expect(text[s].hint.trim(), s + " hint").toBeTruthy();
      expect(text[s].label.trim(), s + " label").toBeTruthy();
    }
  });
});
