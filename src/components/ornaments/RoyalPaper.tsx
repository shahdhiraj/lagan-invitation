/**
 * Royal old paper: the photographed parchment, aged further (scorched corners, foxing spots, faint fold creases), a double gold
 * border just inside the edge, a pale mandala watermark behind the writing and a quarter-mandala in each corner. The ornament
 * is clipped to the sheet and never takes a click; the writing sits above it.
 */
import type { CSSProperties, ReactNode } from "react";
import { RealisticPaper } from "../materials/RealisticPaper";
import { Mandala } from "./Mandala";

export function RoyalPaper({ children, rotate = 0, className, style, shadow = 1.1 }: { children: ReactNode; rotate?: number; className?: string; style?: CSSProperties; shadow?: number }) {
  return (
    <RealisticPaper tone="parchment" rotate={rotate} className={`ro-paper ${className ?? ""}`} style={style} shadow={shadow}>
      <div className="ro-paper-art" aria-hidden="true">
        <Mandala className="ro-wm" fillAlpha={0.04} />
        <Mandala className="ro-corner ro-c-tl" fillAlpha={0.05} />
        <Mandala className="ro-corner ro-c-tr" fillAlpha={0.05} />
        <Mandala className="ro-corner ro-c-bl" fillAlpha={0.05} />
        <Mandala className="ro-corner ro-c-br" fillAlpha={0.05} />
        <span className="ro-frame" />
      </div>
      <div className="ro-paper-content">{children}</div>
    </RealisticPaper>
  );
}
