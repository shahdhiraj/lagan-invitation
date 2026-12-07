/**
 * The silhouette of a ceremony card (and of the frames in the photo memories), one per design.
 *
 * Each shape is an SVG path drawn in pixels for the card's measured width and height, so its curves keep their true
 * proportions at any size. All shapes feature content-safe straight vertical sidewalls and flat/rounded bases so
 * that text, addresses, action buttons, and day plans never get clipped or distorted.
 * Pure data and functions: no React, so tests and server code can import it.
 */
export const CARD_SHAPES = [
  "temple", "flap", "ridge", "bowl", "petal", "octagon", "ogee", "dome", "garland",
  "scoop", "squircle", "roof", "drape", "lancet", "heptagon", "drop", "step", "cusp", "parapet",
] as const;
export type CardShape = (typeof CARD_SHAPES)[number];

export type ShapeGeometry = {
  /** closed SVG path, in px, inside a w x h box */
  d: string;
  /** extra space the content needs under a cut-away top / above a cut-away bottom, in px */
  padTop: number;
  padBottom: number;
  /** extra space at the sides, for shapes that narrow toward the bottom */
  padX?: number;
};

const f = (n: number) => Math.round(n * 10) / 10;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Scallops along a horizontal edge from x0 to x1 at height y; `down` bulges toward +y. Returns arc commands. */
function scallops(x0: number, x1: number, y: number, count: number, bulge: number, sweep: 0 | 1): string {
  const sw = (x1 - x0) / count;
  let s = "";
  for (let i = 1; i <= count; i++) s += ` A${f(Math.abs(sw) / 2)} ${f(bulge)} 0 0 ${sweep} ${f(x0 + sw * i)} ${f(y)}`;
  return s;
}

const builders: Record<CardShape, (w: number, h: number) => ShapeGeometry> = {
  /** a temple doorway: royal arched crown, straight vertical side walls, rounded base */
  temple(w, h) {
    const a = clamp(w * 0.22, 28, 44);
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${f(a)} A${f(w / 2)} ${f(a)} 0 0 1 ${f(w)} ${f(a)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: a * 0.42,
      padBottom: 4,
    };
  },

  /** an opened envelope: subtle envelope V-crest at top, straight sides, rounded base */
  flap(w, h) {
    const d = 16;
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${r} Q0 0 ${r} 0 H${f(w * 0.34)} L${f(w / 2)} ${d} L${f(w * 0.66)} 0 H${f(w - r)} Q${f(w)} 0 ${f(w)} ${r} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: d + 6,
      padBottom: 4,
    };
  },

  /** a mountain ridge along the top, straight sides, rounded base */
  ridge(w, h) {
    const p = 18;
    const r = 18;
    const xs = [0, 0.14, 0.28, 0.42, 0.52, 0.66, 0.8, 0.92, 1];
    const ys = [0.8, 0.35, 0.65, 0.15, 0.55, 0.05, 0.5, 0.22, 0.75];
    const top = xs.map((x, i) => `${i ? "L" : "M"}${f(x * w)} ${f(ys[i] * p)}`).join(" ");
    return {
      d: `${top} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: p + 4,
      padBottom: 4,
    };
  },

  /** a clay lamp: diya flame finial rising at top center, straight sides, rounded base */
  bowl(w, h) {
    const c = w / 2;
    const r = 18;
    const y0 = 12;
    return {
      d: `M0 ${f(h - r)} V${f(y0 + r)} Q0 ${y0} ${r} ${y0} H${f(c - 28)} C${f(c - 14)} ${y0} ${f(c - 5)} 2 ${f(c)} 0 C${f(c + 5)} 2 ${f(c + 14)} ${y0} ${f(c + 28)} ${y0} H${f(w - r)} Q${f(w)} ${y0} ${f(w)} ${f(y0 + r)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: 16,
      padBottom: 4,
    };
  },

  /** a lotus petal arch: pointed lotus tip at top center, straight sides, rounded base */
  petal(w, h) {
    const a = clamp(w * 0.18, 24, 38);
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${f(a)} Q${f(w * 0.25)} ${f(a * 0.35)} ${f(w / 2)} 0 Q${f(w * 0.75)} ${f(a * 0.35)} ${f(w)} ${f(a)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: a * 0.42,
      padBottom: 4,
    };
  },

  /** a chamfered octagon: subtle 16px chamfers on corners, straight walls */
  octagon(w, h) {
    const c = 16;
    return {
      d: `M0 ${f(h - c)} V${c} L${c} 0 H${f(w - c)} L${f(w)} ${c} V${f(h - c)} L${f(w - c)} ${f(h)} H${c} L0 ${f(h - c)} Z`,
      padTop: c * 0.4,
      padBottom: c * 0.4,
    };
  },

  /** an ogee arch: graceful convex-concave tip at top, straight vertical sides, rounded base */
  ogee(w, h) {
    const a = clamp(w * 0.22, 30, 46);
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${f(a)} C0 ${f(a * 0.3)} ${f(w * 0.42)} ${f(a * 0.5)} ${f(w / 2)} 0 C${f(w * 0.58)} ${f(a * 0.5)} ${f(w)} ${f(a * 0.3)} ${f(w)} ${f(a)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: a * 0.45,
      padBottom: 4,
    };
  },

  /** a full round dome arch above, straight sides, rounded base */
  dome(w, h) {
    const a = clamp(w * 0.22, 28, 44);
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${f(a)} A${f(w / 2)} ${f(a)} 0 0 1 ${f(w)} ${f(a)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: a * 0.4,
      padBottom: 4,
    };
  },

  /** marigold garland scallops hanging along the top, straight sides, rounded base */
  garland(w, h) {
    const n = Math.max(4, Math.round(w / 52));
    const sh = 12;
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${f(sh)} ${scallops(0, w, sh, n, sh, 1)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: sh + 8,
      padBottom: 4,
    };
  },

  /** a palace plaque: elegant concave scoops at corners (16px), straight sides */
  scoop(w, h) {
    const s = 16;
    return {
      d: `M${s} 0 H${f(w - s)} A${s} ${s} 0 0 0 ${f(w)} ${s} V${f(h - s)} A${s} ${s} 0 0 0 ${f(w - s)} ${f(h)} H${s} A${s} ${s} 0 0 0 0 ${f(h - s)} V${s} A${s} ${s} 0 0 0 ${s} 0 Z`,
      padTop: 8,
      padBottom: 8,
    };
  },

  /** a super-ellipse: continuous smooth card silhouette */
  squircle(w, h) {
    const r = 24;
    return {
      d: `M0 ${r} Q0 0 ${r} 0 H${f(w - r)} Q${f(w)} 0 ${f(w)} ${r} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: 6,
      padBottom: 6,
    };
  },

  /** a garden pavilion roof with flared eaves at shoulders, straight sides, rounded base */
  roof(w, h) {
    const a = clamp(w * 0.14, 20, 32);
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${f(a)} C${f(w * 0.1)} ${f(a)} ${f(w * 0.12)} ${f(a * 0.1)} ${f(w * 0.24)} 0 H${f(w * 0.76)} C${f(w * 0.88)} ${f(a * 0.1)} ${f(w * 0.9)} ${f(a)} ${f(w)} ${f(a)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: a * 0.45,
      padBottom: 4,
    };
  },

  /** a silk drape valance along top, straight sides, rounded base */
  drape(w, h) {
    const sh = 12;
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${r} Q0 0 ${r} 0 H${f(w * 0.3)} Q${f(w * 0.4)} ${sh} ${f(w / 2)} ${sh} Q${f(w * 0.6)} ${sh} ${f(w * 0.7)} 0 H${f(w - r)} Q${f(w)} 0 ${f(w)} ${r} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: sh + 6,
      padBottom: 4,
    };
  },

  /** a lancet arch: regal pointed Vedic arch at top, straight sides, rounded base */
  lancet(w, h) {
    const a = clamp(w * 0.24, 30, 48);
    const R = w * 0.76;
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${f(a)} A${f(R)} ${f(R)} 0 0 1 ${f(w / 2)} 0 A${f(R)} ${f(R)} 0 0 1 ${f(w)} ${f(a)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: a * 0.42,
      padBottom: 4,
    };
  },

  /** seven facets for the seven sacred steps: elegant 7-faceted crown at top, straight vertical sides, flat rounded base */
  heptagon(w, h) {
    const hf = 22;
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${hf} L${f(w * 0.18)} ${f(hf * 0.38)} L${f(w * 0.5)} 0 L${f(w * 0.82)} ${f(hf * 0.38)} L${f(w)} ${hf} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: hf * 0.55,
      padBottom: 4,
    };
  },

  /** a maang tikka drop: graceful teardrop arch at top, straight vertical sides, flat rounded base */
  drop(w, h) {
    const a = clamp(w * 0.2, 26, 40);
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${f(a)} A${f(w / 2)} ${f(a)} 0 0 1 ${f(w)} ${f(a)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: a * 0.4,
      padBottom: 4,
    };
  },

  /** a Newar window: stepped carved toran crown at top, straight sides, rounded base */
  step(w, h) {
    const s = 14;
    const a = 20;
    const r = 18;
    return {
      d: `M0 ${f(h - r)} V${a} H${s} V${f(a * 0.45)} H${f(s * 2)} V0 H${f(w - s * 2)} V${f(a * 0.45)} H${f(w - s)} V${a} H${f(w)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`,
      padTop: a * 0.55,
      padBottom: 4,
    };
  },
  /** a Mughal cusped arch: lobes rising to a pointed crown, straight side walls, rounded base (Shree) */
  cusp(w, h) {
    const p = clamp(w * 0.13, 22, 38);
    const r = 18;
    const half: [number, number][] = [[0, 1], [0.2, 0.52], [0.37, 0.2], [0.5, 0]];
    const pts: [number, number][] = [...half, ...half.slice(0, 3).reverse().map(([x, y]) => [1 - x, y] as [number, number])];
    // pts is the left half, the crown, then the right half mirrored; each lobe is a shallow arc bulging outward
    let d = `M0 ${f(h - r)} V${f(p)}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const chord = Math.hypot((x1 - x0) * w, (y1 - y0) * p);
      d += ` A${f(chord * 0.9)} ${f(chord * 0.9)} 0 0 1 ${f(x1 * w)} ${f(y1 * p)}`;
    }
    d += ` V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`;
    return { d, padTop: p * 0.62, padBottom: 4 };
  },

  /** a palace parapet: a row of rounded merlons along the top, straight side walls, rounded base (Raj Mahal) */
  parapet(w, h) {
    const n = w < 260 ? 4 : 5;
    const p = 20;
    const r = 18;
    const m = 7;
    const cw = w / n;
    let d = `M0 ${f(h - r)} V${p}`;
    for (let k = 0; k < n; k++) {
      const x0 = k * cw + cw * 0.17;
      const x1 = (k + 1) * cw - cw * 0.17;
      d += ` H${f(x0)} V${m} Q${f(x0)} 0 ${f(x0 + m)} 0 H${f(x1 - m)} Q${f(x1)} 0 ${f(x1)} ${m} V${p}`;
    }
    d += ` H${f(w)} V${f(h - r)} Q${f(w)} ${f(h)} ${f(w - r)} ${f(h)} H${r} Q0 ${f(h)} 0 ${f(h - r)} Z`;
    return { d, padTop: p + 4, padBottom: 4 };
  },
};

/** The path and padding for a shape at a given size. */
export function shapeGeometry(shape: CardShape, w: number, h: number): Required<ShapeGeometry> {
  const g = builders[shape](Math.max(40, w), Math.max(60, h));
  return { ...g, padX: g.padX ?? 0 };
}

/** The same shape, inset by `by` px on every side, for the inner keyline of a double border. */
export function insetPath(shape: CardShape, w: number, h: number, by: number): string {
  return builders[shape](Math.max(40, w - by * 2), Math.max(60, h - by * 2)).d;
}
