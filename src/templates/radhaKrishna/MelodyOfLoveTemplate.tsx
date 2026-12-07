/** Template 11 — Melody of Love (प्रेम की बाँसुरी). A calm, slow rhythm (every reveal at 1.7x the usual delay), chapters that dissolve into each other, text that breathes, and an optional sound switch (the existing bansuri, off by default). The picture stays still. */
import type { WeddingData } from "@/data/weddingData";
import { ChapterExperience } from "./ChapterExperience";
import { SPECS } from "./config";

export function MelodyOfLoveTemplate({ data }: { data: WeddingData }) {
  return <ChapterExperience spec={SPECS["melody-of-love"]} data={data} />;
}
