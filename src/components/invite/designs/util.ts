import type { CSSProperties } from "react";

/** Rounds a coordinate so generated SVG attributes are short and identical wherever they render. */
export const n = (v: number) => Math.round(v * 100) / 100;

/** A `style` value made of CSS custom properties (`{ "--i": 3 }`) and ordinary properties. */
export const css = (o: Record<string, string | number>) => o as CSSProperties;

/**
 * Deterministic pseudo-random number in [0, 1) from an index and a salt, so scattered elements never differ
 * between renders. (A plain linear formula in `i` puts x and y on a straight line; the sine hash does not.)
 */
export const rand = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Point on a quadratic Bézier, used to hang prayer flags along a sagging string. */
export function quad(t: number, p0: [number, number], p1: [number, number], p2: [number, number]): [number, number] {
  const a = (1 - t) * (1 - t);
  const b = 2 * (1 - t) * t;
  const c = t * t;
  return [n(a * p0[0] + b * p1[0] + c * p2[0]), n(a * p0[1] + b * p1[1] + c * p2[1])];
}

/** What every design's gate artwork receives. */
export type GateProps = {
  /** "Aarati & Sujan" style line, for designs that print the couple on the artwork */
  names?: string;
};
