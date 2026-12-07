/** Which Nepali demo preset each Nepali template shows until the host has saved details of their own. */
import type { WeddingData } from "../weddingData";
import { NEPALI_DEMO_WEDDING } from "./preset";
import { NEPALI_DEMO_WEDDING_2 } from "./preset2";

export const NEPAL_PRESET_FOR: Readonly<Record<string, WeddingData>> = {
  "royal-parchment-scroll": NEPALI_DEMO_WEDDING,
  "royal-narsingha": NEPALI_DEMO_WEDDING,
  "royal-heritage-scroll": NEPALI_DEMO_WEDDING_2,
  "royal-peacock-scroll": NEPALI_DEMO_WEDDING_2,
};

/** the preset a Nepali template starts from, or undefined for any other template */
export const nepalPresetFor = (slug: string | undefined): WeddingData | undefined => (slug ? NEPAL_PRESET_FOR[slug] : undefined);
