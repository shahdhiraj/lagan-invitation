/** Template 10 — Vrindavan Darshan (वृंदावन दर्शन). A devotional camera journey: the whole picture starts a little small in its burgundy room, pushes in through the chapters on a scrubbed camera with a travelling light, and pulls back to the whole composition for the blessing. Chapters cross-dissolve. */
import type { WeddingData } from "@/data/weddingData";
import { ChapterExperience } from "./ChapterExperience";
import { SPECS } from "./config";

export function VrindavanDarshanTemplate({ data }: { data: WeddingData }) {
  return <ChapterExperience spec={SPECS["vrindavan-darshan"]} data={data} />;
}
