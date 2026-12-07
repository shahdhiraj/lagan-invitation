/** Template 12 — Sacred Manuscript (पावन विवाह पत्रिका). The picture opens from its centre outward by a clip-path; numbered chapters (01, 02, ...) are revealed by horizontal clipping, and each paragraph comes up line by line like ink on antique paper. */
import type { WeddingData } from "@/data/weddingData";
import { ChapterExperience } from "./ChapterExperience";
import { SPECS } from "./config";

export function SacredManuscriptTemplate({ data }: { data: WeddingData }) {
  return <ChapterExperience spec={SPECS["sacred-manuscript"]} data={data} />;
}
