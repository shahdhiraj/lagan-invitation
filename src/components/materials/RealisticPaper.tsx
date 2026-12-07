/**
 * Paper that sits in the world: a photographed paper texture, an edge that shows thickness, a warm cast shadow and a
 * slight uneven discolouration. `torn` roughens the whole outline with the st-torn filter (applied to the texture layers
 * only, never to the text), and the shadow follows the torn outline.
 */
import type { CSSProperties, ReactNode } from "react";

export type PaperTone = "ivory" | "cream" | "parchment";

export function PaperShadow({ torn = false, strength = 1, className }: { torn?: boolean; strength?: number; className?: string }) {
  return <span aria-hidden="true" className={`st-paper-shadow ${className ?? ""}`} data-torn={torn ? "" : undefined} style={{ ["--shadow-k" as string]: strength }} />;
}

export function RealisticPaper({
  children,
  tone = "ivory",
  torn = false,
  deckle = false,
  rotate = 0,
  className,
  style,
  shadow = 1,
  as: Tag = "div",
  ...rest
}: {
  children?: ReactNode;
  tone?: PaperTone;
  torn?: boolean;
  /** the gentler hand-trimmed edge of heirloom parchment */
  deckle?: boolean;
  /** degrees; a sheet is never perfectly square to the table */
  rotate?: number;
  className?: string;
  style?: CSSProperties;
  shadow?: number;
  as?: "div" | "section" | "article";
} & Omit<React.HTMLAttributes<HTMLElement>, "style" | "className" | "children">) {
  const edge = torn ? "torn" : deckle ? "deckle" : "clean";
  return (
    <Tag className={`st-paper ${className ?? ""}`} data-tone={tone} data-edge={edge} style={{ ...style, ["--rot" as string]: `${rotate}deg` }} {...(rest as object)}>
      <PaperShadow torn={torn || deckle} strength={shadow} />
      <span aria-hidden="true" className="st-paper-thickness" />
      <span aria-hidden="true" className="st-paper-sheet" />
      <span aria-hidden="true" className="st-paper-stain" />
      <div className="st-paper-body">{children}</div>
    </Tag>
  );
}
