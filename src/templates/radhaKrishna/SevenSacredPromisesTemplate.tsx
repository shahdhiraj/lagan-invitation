/** Template 13 — Seven Sacred Promises (सात पवित्र वचन). Seven named chapters with a marker for each (all names visible, each a direct link), slow cross-dissolves, steps inside chapters (the two families, the formal invitation in two readings, then contact, blessing and the final promise). */
import type { WeddingData } from "@/data/weddingData";
import { ChapterExperience } from "./ChapterExperience";
import { SPECS } from "./config";

export function SevenSacredPromisesTemplate({ data }: { data: WeddingData }) {
  return <ChapterExperience spec={SPECS["seven-sacred-promises"]} data={data} />;
}
