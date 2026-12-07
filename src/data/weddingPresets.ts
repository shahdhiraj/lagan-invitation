/**
 * Reusable wedding presets: ready-made, complete demonstration weddings that fill every field a template reads. A preset is never
 * written over the host's own details: a template shows its preset only until the host has saved something of their own, and the
 * editor loads one only when asked (after a confirmation).
 */
import type { WeddingData } from "./weddingData";
import { NEPALI_DEMO_WEDDING, NEPALI_PRESET_ID } from "./nepal/preset";
import { NEPALI_DEMO_WEDDING_2, NEPALI_PRESET_2_ID } from "./nepal/preset2";

export type WeddingPreset = { id: string; name: string; hindi: string; description: string; data: WeddingData };

export const WEDDING_PRESETS: readonly WeddingPreset[] = [
  {
    id: NEPALI_PRESET_ID,
    name: "Nepali wedding demo",
    hindi: "नेपाली विवाह नमुना",
    description: "A complete fictional Nepali wedding (Roshan Adhikari and Srishti Sharma, Lalitpur): Nepali text, Bikram Sambat dates, a five-event programme, venue, RSVP and blessings, with English alternatives.",
    data: NEPALI_DEMO_WEDDING,
  },
  {
    id: NEPALI_PRESET_2_ID,
    name: "Nepali royal wedding demo",
    hindi: "नेपाली शाही विवाह नमुना",
    description: "A second complete fictional Nepali wedding (Aditya Sharma of Kathmandu and Srishti Adhikari of Bhaktapur): the royal parchment wording, a five-event programme from 18 to 20 Mangsir 2083, Shubham Party Palace, with English alternatives.",
    data: NEPALI_DEMO_WEDDING_2,
  },
];

export const presetById = (id: string): WeddingPreset | undefined => WEDDING_PRESETS.find((p) => p.id === id);
