/** The minimal loading screen: burgundy, the two first names, "सप्रेम निमंत्रण", and a thin gold line that fills as the pictures and fonts arrive. CSS and text only. */
import type { CSSProperties } from "react";
import type { WeddingData } from "@/data/weddingData";
import { firstNames } from "./config";

export function Preloader({ data, progress, done }: { data: WeddingData; progress: number; done: boolean }) {
  return (
    <div className="rp-pre-screen" data-done={done ? "" : undefined} role="status" aria-label="निमंत्रण खुल रहा है" aria-hidden={done}>
      <p className="rp-pre-names st-deva-display" lang="hi">
        {firstNames(data)}
      </p>
      <p className="rp-pre-sub st-deva-text" lang="hi">
        {data.introTitle}
      </p>
      <span className="rp-pre-line" style={{ ["--p" as string]: progress } as CSSProperties} />
    </div>
  );
}
