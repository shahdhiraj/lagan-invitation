/**
 * Gulabi: a blush-pink arched card. On tap the gold outline draws itself, lanterns drop in on their strings
 * and settle into a gentle swing, and the blossoms at the foot of the arch open.
 * Geometry: viewBox 0 0 300 440, arch from x 30 to 270. Lanterns hang from y = 0.
 * (CSS transforms sit on groups that have no `transform` attribute: positions live on the outer group.)
 */
import { css, n } from "./util";

const ARCH = "M30 424 V172 C30 84 90 26 150 26 C210 26 270 84 270 172 V424 Z";
const ARCH_IN = "M45 412 V174 C45 94 98 42 150 42 C202 42 255 94 255 174 V412 Z";

const LANTERNS = [
  { x: 62, drop: 96, s: 1, d: 0.15 },
  { x: 238, drop: 128, s: 1, d: 0.4 },
  { x: 150, drop: 46, s: 0.82, d: 0.65 },
  { x: 196, drop: 74, s: 0.7, d: 0.85 },
];

const BLOSSOMS = [
  { x: 62, y: 374, s: 1.15, d: 0.5 },
  { x: 238, y: 368, s: 1.05, d: 0.7 },
  { x: 150, y: 404, s: 0.8, d: 0.9 },
  { x: 38, y: 262, s: 0.62, d: 1.1 },
  { x: 262, y: 270, s: 0.62, d: 1.25 },
];

const LEAF = "M0 0 C-10 -8 -12 -26 0 -42 C12 -26 10 -8 0 0Z";

function Lantern({ x, drop, s, d }: (typeof LANTERNS)[number]) {
  return (
    <g transform={`translate(${x} 0)`}>
      <g className="inv-gu-drop" style={css({ "--d": `${d}s`, "--up": `${-(drop + 70)}px` })}>
        <g className="inv-gu-swing" style={css({ "--sd": `${n(d * 0.6)}s` })}>
          <line x1="0" y1="0" x2="0" y2={drop} stroke="#d9a65a" strokeWidth="1.2" />
          <g transform={`translate(0 ${drop}) scale(${s})`}>
            <circle cx="0" cy="24" r="30" fill="url(#gu-glow)" />
            <path d="M-9 0 h18 l4 7 h-26 z" fill="#c98f3c" />
            <rect x="-14" y="6" width="28" height="36" rx="12" fill="url(#gu-lantern)" stroke="#c98f3c" strokeWidth="1" />
            <path d="M0 6 V42 M-7 7 C-12 20 -12 28 -7 41 M7 7 C12 20 12 28 7 41" fill="none" stroke="#c98f3c" strokeWidth="0.8" opacity="0.8" />
            <path d="M-8 42 h16 l-3 6 h-10 z" fill="#c98f3c" />
            <path d="M0 48 V60" stroke="#c98f3c" strokeWidth="1.4" />
            <circle cx="0" cy="62" r="2.4" fill="#e8b25e" />
          </g>
        </g>
      </g>
    </g>
  );
}

function Blossom({ x, y, s, d }: (typeof BLOSSOMS)[number]) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[-62, -18, 24, 66].map((a) => (
        <path key={a} d={LEAF} transform={`rotate(${a + 180}) scale(${n(s * 0.85)})`} fill="#7fa878" />
      ))}
      <g className="inv-gu-bloom" style={css({ "--s": s, "--d": `${d}s` })}>
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={`o${i}`} cx="0" cy="-15" rx="11" ry="16" transform={`rotate(${i * 45})`} fill="#f4a7bd" stroke="#e98aa8" strokeWidth="0.6" />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <ellipse key={`m${i}`} cx="0" cy="-10" rx="8" ry="11.5" transform={`rotate(${i * 60 + 20})`} fill="#f08aa8" stroke="#e0658c" strokeWidth="0.5" />
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <ellipse key={`i${i}`} cx="0" cy="-6" rx="5" ry="7.5" transform={`rotate(${i * 72})`} fill="#e86a92" />
        ))}
        <circle r="4" fill="#ffd27a" />
      </g>
    </g>
  );
}

export function GulabiGate() {
  return (
    <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="gu-glow">
          <stop offset="0" stopColor="#ffd88a" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gu-lantern" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f2b24a" />
          <stop offset="0.5" stopColor="#ffe3a1" />
          <stop offset="1" stopColor="#e89f35" />
        </linearGradient>
        <linearGradient id="gu-card" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffeee9" />
          <stop offset="1" stopColor="#fbd9dd" />
        </linearGradient>
      </defs>

      <ellipse cx="150" cy="430" rx="124" ry="8" fill="#000" opacity="0.28" />
      <path d={ARCH} fill="url(#gu-card)" />
      {/* faint outline, drawn over by the gold one on tap */}
      <path d={ARCH_IN} fill="none" stroke="#e0ae7c" strokeWidth="1.2" strokeDasharray="1.5 4" opacity="0.6" />
      <path d={ARCH_IN} pathLength={1} fill="none" className="inv-gu-line stroke-trim" strokeWidth="2.4" strokeLinecap="round" />
      <path d={ARCH} pathLength={1} fill="none" className="inv-gu-line inv-gu-line-outer stroke-trim" strokeWidth="2" strokeLinecap="round" />

      <text x="150" y="176" textAnchor="middle" lang="ne" className="font-display fill-brand" fontSize="26">
        शुभ विवाह
      </text>
      <path d="M96 196 H140 M160 196 H204" className="stroke-trim" strokeWidth="1" />
      <path d="M150 190 L155 196 L150 202 L145 196Z" className="fill-brand" />

      {BLOSSOMS.map((b, i) => (
        <Blossom key={i} {...b} />
      ))}
      {LANTERNS.map((l, i) => (
        <Lantern key={i} {...l} />
      ))}
    </svg>
  );
}

export function GulabiEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <path d="M32 6 V16" className="stroke-trim" strokeWidth="1.4" />
      <path d="M24 16 h16 l3 6 h-22 z" className="fill-trim" />
      <rect x="19" y="22" width="26" height="24" rx="10" className="fill-brand" />
      <path d="M32 22 V46 M25 23 C21 31 21 37 25 45 M39 23 C43 31 43 37 39 45" fill="none" className="stroke-surface" strokeWidth="0.9" opacity="0.7" />
      <path d="M25 46 h14 l-3 5 h-8 z" className="fill-trim" />
      <path d="M32 51 V56" className="stroke-trim" strokeWidth="1.4" />
    </svg>
  );
}

export function GulabiDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 10 H78 M122 10 H198" className="stroke-trim" strokeWidth="1" />
      <g transform="translate(100 10)">
        {[0, 72, 144, 216, 288].map((a) => (
          <ellipse key={a} cx="0" cy="-5" rx="3.4" ry="5" transform={`rotate(${a})`} className="fill-brand" opacity="0.85" />
        ))}
        <circle r="2.4" className="fill-trim" />
      </g>
      <path d="M84 10 C88 6 92 6 94 9 C90 12 87 12 84 10Z M116 10 C112 6 108 6 106 9 C110 12 113 12 116 10Z" className="fill-trim" opacity="0.7" />
    </svg>
  );
}
