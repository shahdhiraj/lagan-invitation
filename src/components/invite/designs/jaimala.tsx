/**
 * Jaimala: the garland exchange. A marigold garland and a rose garland, each a ring of flowers, hang apart;
 * on tap they glide together and interlock in the middle while a golden lotus lights between them.
 * Geometry: viewBox 0 0 300 300, rings of radius 62, centred at (86, 150) and (214, 150) while closed, and
 * 32px closer each when open. The left ring is drawn a second time, clipped to the lower crossing, so the two
 * rings weave over and under each other.
 */
import { n, rand } from "./util";

const R = 62;
const COUNT = 24;

type Ring = { id: string; colors: string[]; accent: string };
const MARIGOLD: Ring = { id: "l", colors: ["#f08c1a", "#f7b733", "#e8a317"], accent: "#fff1c2" };
const ROSE: Ring = { id: "r", colors: ["#d6405e", "#f07a92", "#e2506f"], accent: "#fbd0d8" };

function Flowers({ ring }: { ring: Ring }) {
  return (
    <>
      {Array.from({ length: COUNT }, (_, i) => {
        const a = (i / COUNT) * Math.PI * 2;
        const x = n(Math.cos(a) * R);
        const y = n(Math.sin(a) * R);
        const mid = a + Math.PI / COUNT;
        return (
          <g key={i}>
            <ellipse
              cx={n(Math.cos(mid) * R)} cy={n(Math.sin(mid) * R)} rx="7" ry="3"
              transform={`rotate(${n((mid * 180) / Math.PI + 90)} ${n(Math.cos(mid) * R)} ${n(Math.sin(mid) * R)})`}
              fill="#5f9a4a"
            />
            <circle cx={x} cy={y} r="9" fill={ring.colors[i % ring.colors.length]} stroke="#00000022" strokeWidth="0.6" />
            <circle cx={x} cy={y} r="3.9" fill={ring.accent} opacity="0.9" />
          </g>
        );
      })}
    </>
  );
}

/** One garland: placement (outer), slide (transition), spin (slow turn). */
function Garland({ ring, x, side }: { ring: Ring; x: number; side: "l" | "r" }) {
  return (
    <g transform={`translate(${x} 150)`}>
      <g className={`inv-ja-slide inv-ja-slide-${side}`}>
        <g className={`inv-ja-spin inv-ja-spin-${side}`}>
          <Flowers ring={ring} />
        </g>
      </g>
    </g>
  );
}

export function JaimalaGate() {
  return (
    <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="ja-glow">
          <stop offset="0" stopColor="#fff3b8" stopOpacity="0.95" />
          <stop offset="1" stopColor="#f7b733" stopOpacity="0" />
        </radialGradient>
        {/* the lower crossing, where the marigold garland passes over the rose one */}
        <clipPath id="ja-weave">
          <rect x="100" y="150" width="100" height="150" />
        </clipPath>
      </defs>

      <circle className="inv-ja-halo" cx="150" cy="150" r="96" fill="url(#ja-glow)" />
      <Garland ring={MARIGOLD} x={86} side="l" />
      <Garland ring={ROSE} x={214} side="r" />
      <g clipPath="url(#ja-weave)">
        <Garland ring={MARIGOLD} x={86} side="l" />
      </g>

      {/* sparks that twinkle around the linked garlands */}
      <g fill="#fff6c8">
        {Array.from({ length: 9 }, (_, i) => {
          const a = (i / 9) * Math.PI * 2 + 0.4;
          const d = 86 + rand(i, 3) * 40;
          return (
            <path
              key={i}
              className="inv-ja-spark"
              transform={`translate(${n(150 + Math.cos(a) * d * 1.15)} ${n(150 + Math.sin(a) * d * 0.9)}) scale(${n(0.8 + rand(i, 4))})`}
              d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z"
              style={{ animationDelay: `${n(1.8 + rand(i, 5) * 1.6)}s` }}
            />
          );
        })}
      </g>

      {/* a golden lotus lights between the garlands */}
      <g transform="translate(150 158)">
        <g className="inv-ja-core">
          {[-60, -30, 0, 30, 60].map((a) => (
            <path key={a} d="M0 0 C-5 -5 -6 -15 0 -24 C6 -15 5 -5 0 0Z" transform={`rotate(${a})`} fill={a === 0 ? "#f7b733" : "#ffd966"} stroke="#c98a10" strokeWidth="0.6" />
          ))}
        </g>
      </g>
    </svg>
  );
}

export function JaimalaEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <circle cx="25" cy="32" r="13" fill="none" className="stroke-brand" strokeWidth="4" strokeDasharray="1 5.2" strokeLinecap="round" />
      <circle cx="39" cy="32" r="13" fill="none" className="stroke-trim" strokeWidth="4" strokeDasharray="1 5.2" strokeLinecap="round" />
    </svg>
  );
}

export function JaimalaDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 10 H76 M124 10 H198" className="stroke-trim" strokeWidth="1" />
      <circle cx="94" cy="10" r="8" fill="none" className="stroke-brand" strokeWidth="3" strokeDasharray="1 4.4" strokeLinecap="round" />
      <circle cx="106" cy="10" r="8" fill="none" className="stroke-trim" strokeWidth="3" strokeDasharray="1 4.4" strokeLinecap="round" />
    </svg>
  );
}
