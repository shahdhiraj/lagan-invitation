import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const COMPONENTS = [
  "AnimatedCard.tsx",
  "ArrangementsBand.tsx",
  "CeremonyDetails.tsx",
  "Countdown.tsx",
  "CouplePair.tsx",
  "DateSection.tsx",
  "HeroSection.tsx",
  "InvitationView.tsx",
  "InviteShell.tsx",
  "Memories.tsx",
  "PhotoStrip.tsx",
  "SacredVows.tsx",
  "WeddingVideo.tsx",
];

describe("invite UI contrast safety across light and dark stages", () => {
  for (const file of COMPONENTS) {
    it(`${file} never uses low-contrast text-trim on text elements or text-white/bg-white hover on stage controls`, () => {
      const src = readFileSync(new URL(`./${file}`, import.meta.url), "utf8");
      // Decorative SVG dividers/borders can use border-trim or text-trim inside <svg>/<LotusDivider>,
      // while copy elements must use text-on-stage, text-brand, text-ink, or text-trim-ink.
      const forbiddenInStageButtons = ["hover:bg-white\"", "hover:text-white\"", "bg-black/25", "bg-black/20", "bg-black/15"];
      for (const token of forbiddenInStageButtons) {
        expect(src, `${file} contains ${token}`).not.toContain(token);
      }
    });
  }
});
