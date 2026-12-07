/** A full-bleed photographic surface (velvet) with studio vignette and film grain on top. */
import type { CSSProperties, ReactNode } from "react";

export function TexturedSurface({ children, className, style, surface = "velvet" }: { children?: ReactNode; className?: string; style?: CSSProperties; surface?: "velvet" | "wine" | "teal" }) {
  return (
    <div className={`st-surface ${className ?? ""}`} data-surface={surface} style={style}>
      {children}
    </div>
  );
}
