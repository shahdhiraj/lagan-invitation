/**
 * A mandala drawn from geometry: rings of pointed petals, lotus petals, scallops, a star and a small lotus at the centre, all
 * in one `currentColor` stroke (so the colour comes from CSS). It is split in two parts that share one centre, `outer` and
 * `inner`, so a stage can lay them over each other and turn them in opposite directions (the whole svg rotates, which the
 * browser does on the GPU, instead of animating hundreds of paths).
 */
import type { ReactNode } from "react";

const ring = (n: number, draw: (i: number) => ReactNode) =>
  Array.from({ length: n }, (_, i) => (
    <g key={i} transform={`rotate(${(i * 360) / n})`}>
      {draw(i)}
    </g>
  ));

export type MandalaPart = "all" | "outer" | "inner";

export function Mandala({ className, part = "all", fillAlpha = 0.1 }: { className?: string; part?: MandalaPart; /** how much the petals are tinted in, 0 for line work only */ fillAlpha?: number }) {
  const outer = part !== "inner";
  const inner = part !== "outer";
  return (
    <svg className={`or-mandala ${className ?? ""}`} viewBox="-200 -200 400 400" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinejoin="round">
      {outer && (
        <g>
          {ring(72, () => (
            <path d="M0 -198 L2.6 -190 L0 -182 L-2.6 -190Z" fill="currentColor" fillOpacity="0.6" />
          ))}
          <circle r="199" />
          <circle r="180" />
          {ring(36, () => (
            <path d="M-8 -180 A8 8 0 0 1 8 -180" />
          ))}
          {ring(36, () => (
            <path d="M0 -176 C8 -169 8 -158 0 -150 C-8 -158 -8 -169 0 -176Z" fill="currentColor" fillOpacity={fillAlpha} />
          ))}
          {ring(36, () => (
            <circle cy="-144" r="2.1" fill="currentColor" stroke="none" />
          ))}
          <circle r="140" />
          <circle r="134" strokeDasharray="1.5 4" />
        </g>
      )}
      {inner && (
        <g>
          {ring(24, () => (
            <g>
              <path d="M0 -130 C22 -116 22 -90 0 -74 C-22 -90 -22 -116 0 -130Z" fill="currentColor" fillOpacity={fillAlpha} />
              <path d="M0 -120 C10 -110 10 -97 0 -86 C-10 -97 -10 -110 0 -120Z" />
              <circle cy="-104" r="1.6" fill="currentColor" stroke="none" />
            </g>
          ))}
          <circle r="72" />
          {ring(12, () => (
            <path d="M0 -70 L13 -50 L0 -33 L-13 -50Z" fill="currentColor" fillOpacity={fillAlpha * 1.6} />
          ))}
          <circle r="60" />
          {/* an eight-pointed star: two squares, one turned by half a quarter */}
          <path d="M-42 -42 H42 V42 H-42Z" />
          <path d="M-42 -42 H42 V42 H-42Z" transform="rotate(45)" />
          <circle r="34" />
          {ring(8, () => (
            <path d="M0 -30 C9 -23 9 -12 0 -5 C-9 -12 -9 -23 0 -30Z" fill="currentColor" fillOpacity={fillAlpha * 2} />
          ))}
          <circle r="5" fill="currentColor" />
          <circle r="9" />
        </g>
      )}
    </svg>
  );
}
