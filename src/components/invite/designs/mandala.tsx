/**
 * Mandala: five rings of petals, saffron and violet, that start as a tight bud and unfurl outwards, each ring
 * turning as it grows. Every ring also turns slowly at its own speed the whole time.
 * Geometry: viewBox -150 -150 300 300, so the origin is the centre and CSS rotations pivot there.
 * Ring 1 is the innermost. The outer wrapper scales/turns it open; the inner group does the idle spin.
 */
import { css, n } from "./util";

type Petal = { d: string; count: number; fills: string[]; stroke?: string };

const RINGS: { petal: Petal; spin: string; dir: "normal" | "reverse"; circle?: number }[] = [
  { petal: { d: "M0 -24 C9 -34 9 -46 0 -56 C-9 -46 -9 -34 0 -24Z", count: 8, fills: ["#f1a62f"] }, spin: "38s", dir: "normal", circle: 22 },
  { petal: { d: "M0 -56 C10 -68 10 -80 0 -90 C-10 -80 -10 -68 0 -56Z", count: 12, fills: ["#ff7eb3", "#f1a62f"] }, spin: "52s", dir: "reverse", circle: 58 },
  { petal: { d: "M0 -88 C13 -102 13 -116 0 -126 C-13 -116 -13 -102 0 -88Z", count: 16, fills: ["#8a5cd6"], stroke: "#ffdc8e" }, spin: "70s", dir: "normal", circle: 92 },
  { petal: { d: "M0 -118 C5 -124 5 -132 0 -138 C-5 -132 -5 -124 0 -118Z", count: 24, fills: ["#ffdc8e", "#ff9f6b"] }, spin: "90s", dir: "reverse" },
  { petal: { d: "M0 -142 m-1.8 0 a1.8 1.8 0 1 0 3.6 0 a1.8 1.8 0 1 0 -3.6 0", count: 36, fills: ["#f1a62f"] }, spin: "120s", dir: "normal", circle: 146 },
];

/** Eight-pointed star for the centre. */
const STAR = Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? 9 : 21;
  const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
  return `${n(Math.cos(a) * r)},${n(Math.sin(a) * r)}`;
}).join(" ");

export function MandalaArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-150 -150 300 300" className={`overflow-visible ${className}`} aria-hidden="true">
      {RINGS.map((ring, ri) => {
        const i = ri + 1;
        return (
          <g key={i} className="inv-mandala-ring" style={css({ "--i": i })}>
            <g className="inv-mandala-spin" style={css({ "--dur": ring.spin, "--dir": ring.dir })}>
              {ring.circle && <circle r={ring.circle} fill="none" stroke="#ffdc8e" strokeWidth="0.8" opacity="0.8" />}
              {Array.from({ length: ring.petal.count }, (_, k) => (
                <path
                  key={k}
                  d={ring.petal.d}
                  transform={`rotate(${n((k / ring.petal.count) * 360)})`}
                  fill={ring.petal.fills[k % ring.petal.fills.length]}
                  fillOpacity={i === 3 ? 0.78 : 0.92}
                  stroke={ring.petal.stroke}
                  strokeWidth={ring.petal.stroke ? 0.9 : undefined}
                />
              ))}
            </g>
          </g>
        );
      })}
      {/* centre */}
      <polygon points={STAR} fill="#fff1c7" stroke="#f1a62f" strokeWidth="1" />
      <circle r="7" fill="#e0457b" />
      <circle r="2.6" fill="#fff1c7" />
    </svg>
  );
}

export function MandalaGate() {
  return <MandalaArt className="absolute inset-0 h-full w-full" />;
}

export function MandalaEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-32 -32 64 64" className={className} aria-hidden="true">
      <circle r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <g className="inv-spin-slow inv-svg-origin">
        {Array.from({ length: 12 }, (_, k) => (
          <path key={k} d="M0 -14 C4 -19 4 -24 0 -27 C-4 -24 -4 -19 0 -14Z" transform={`rotate(${k * 30})`} className="fill-trim" />
        ))}
      </g>
      <g className="inv-spin-slow inv-svg-origin inv-spin-rev">
        {Array.from({ length: 8 }, (_, k) => (
          <path key={k} d="M0 -5 C5 -9 5 -14 0 -17 C-5 -14 -5 -9 0 -5Z" transform={`rotate(${k * 45})`} className="fill-brand" />
        ))}
      </g>
      <circle r="4" className="fill-surface stroke-brand" strokeWidth="1" />
    </svg>
  );
}

export function MandalaDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 10 H82 M118 10 H198" className="stroke-trim" strokeWidth="1" />
      {[86, 92].map((x) => <circle key={x} cx={x} cy="10" r="1.5" className="fill-trim" />)}
      {[108, 114].map((x) => <circle key={x} cx={x} cy="10" r="1.5" className="fill-trim" />)}
      <g transform="translate(100 10)">
        {Array.from({ length: 8 }, (_, k) => (
          <path key={k} d="M0 -2 C2.5 -4 2.5 -7 0 -9 C-2.5 -7 -2.5 -4 0 -2Z" transform={`rotate(${k * 45})`} className={k % 2 ? "fill-trim" : "fill-brand"} />
        ))}
        <circle r="1.8" className="fill-surface" />
      </g>
    </svg>
  );
}
