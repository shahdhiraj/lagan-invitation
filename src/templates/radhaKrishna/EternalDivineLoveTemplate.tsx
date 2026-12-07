/** Template 09 — Eternal Divine Love (अनंत प्रेम). A sticky cinematic stage: Radha and Krishna stay anchored while chapters of the wedding rise through a vertical mask on the parchment, with a thin gold progress line and one golden light sweep at each chapter. */
import type { WeddingData } from "@/data/weddingData";
import { ChapterExperience } from "./ChapterExperience";
import { SPECS } from "./config";

export function EternalDivineLoveTemplate({ data }: { data: WeddingData }) {
  return <ChapterExperience spec={SPECS["eternal-divine-love"]} data={data} />;
}
