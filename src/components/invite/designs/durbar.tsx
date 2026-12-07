/**
 * Durbar: a golden palace gate between ivory pillars, tied with a satin ribbon and bow, under climbing roses.
 * On tap the bow comes untied and falls, the ribbon lets go, and the two gate leaves slide apart into the
 * pillars to show a pale garden. Geometry: viewBox 0 0 300 440; opening x 62-238, y 124-412.
 * The gates slide inside a clip of the opening, so they vanish "into" the pillars.
 */
import { n } from "./util";

const BARS = Array.from({ length: 8 }, (_, i) => 6 + i * 11);

/** One gate leaf, 88 wide, drawn at the origin of its own group (left leaf; mirrored for the right). */
function Leaf() {
  return (
    <g>
      <rect x="0" y="0" width="88" height="288" fill="none" stroke="url(#du-gold)" strokeWidth="3" />
      {BARS.map((x) => (
        <g key={x}>
          <rect x={x} y="12" width="3" height="270" fill="url(#du-gold)" />
          <path d={`M${x - 2} 12 L${x + 1.5} 0 L${x + 5} 12Z`} fill="url(#du-gold)" />
        </g>
      ))}
      {[40, 150, 252].map((y) => (
        <rect key={y} x="0" y={y} width="88" height="5" fill="url(#du-gold)" />
      ))}
      {[96, 198].map((y) => (
        <g key={y} transform={`translate(44 ${y})`}>
          <circle r="15" fill="none" stroke="url(#du-gold)" strokeWidth="2.4" />
          <circle r="6" fill="url(#du-gold)" />
        </g>
      ))}
    </g>
  );
}

function Rose({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <circle r="9" fill="#f3c6cf" stroke="#e29bad" strokeWidth="0.8" />
      <path d="M-6 0 a6 6 0 0 1 12 0 a3.6 3.6 0 0 1 -7 0 a1.8 1.8 0 0 1 3.4 0" fill="none" stroke="#d6819a" strokeWidth="1" strokeLinecap="round" />
    </g>
  );
}

function Spray({ x, y, flip = 1 }: { x: number; y: number; flip?: 1 | -1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip} 1)`}>
      <path d="M0 0 C10 -6 22 -4 30 4 C20 8 8 8 0 0Z M-4 8 C4 18 14 22 24 20 C16 12 6 8 -4 8Z M6 -10 C10 -22 18 -28 28 -28 C24 -16 16 -10 6 -10Z" fill="#7fa878" />
      <Rose x={0} y={0} s={1.1} />
      <Rose x={14} y={-14} s={0.85} />
      <Rose x={-8} y={-16} s={0.75} />
    </g>
  );
}

export function DurbarGate() {
  return (
    <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="du-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8e6a1c" />
          <stop offset="0.45" stopColor="#f0d17a" />
          <stop offset="1" stopColor="#a8801f" />
        </linearGradient>
        <linearGradient id="du-stone" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#e9dfca" />
          <stop offset="0.5" stopColor="#fffaf0" />
          <stop offset="1" stopColor="#e2d6bd" />
        </linearGradient>
        <linearGradient id="du-satin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffdf7" />
          <stop offset="0.5" stopColor="#efe5d0" />
          <stop offset="1" stopColor="#fffaf0" />
        </linearGradient>
        <radialGradient id="du-garden" cx="50%" cy="70%" r="75%">
          <stop offset="0" stopColor="#fffbea" />
          <stop offset="0.6" stopColor="#e3efd2" />
          <stop offset="1" stopColor="#b9d3a6" />
        </radialGradient>
        <clipPath id="du-clip">
          <rect x="62" y="122" width="176" height="292" />
        </clipPath>
      </defs>

      {/* the pale garden behind the gates */}
      <rect x="62" y="124" width="176" height="288" fill="url(#du-garden)" />
      <ellipse cx="150" cy="330" rx="110" ry="40" fill="#cfe2bd" opacity="0.7" />
      <circle cx="100" cy="300" r="26" fill="#a9c99a" opacity="0.8" />
      <circle cx="205" cy="310" r="32" fill="#9bc08c" opacity="0.8" />
      <path d="M150 412 L132 330 H168Z" fill="#f4ead2" opacity="0.8" />

      {/* the gate leaves */}
      <g clipPath="url(#du-clip)">
        <g transform="translate(62 124)">
          <g className="inv-du-gate inv-du-gate-l">
            <Leaf />
          </g>
        </g>
        <g transform="translate(150 124)">
          <g className="inv-du-gate inv-du-gate-r">
            <Leaf />
          </g>
        </g>
      </g>

      {/* ribbon across both leaves, then the bow */}
      <g className="inv-du-band">
        <rect x="62" y="262" width="176" height="14" fill="url(#du-satin)" stroke="#d8cbb0" strokeWidth="0.8" />
      </g>
      <g transform="translate(150 269)">
        <g className="inv-du-bow">
          <path d="M-3 4 C-10 40 -20 62 -30 86 L-18 82 L-12 92 C-4 64 0 36 3 6Z" fill="url(#du-satin)" stroke="#d8cbb0" strokeWidth="0.8" />
          <path d="M3 4 C10 36 18 60 26 84 L14 82 L10 92 C2 64 -2 36 -3 6Z" fill="url(#du-satin)" stroke="#d8cbb0" strokeWidth="0.8" />
          <path d="M0 0 C-12 -26 -40 -22 -34 -4 C-30 8 -10 8 0 0Z" fill="url(#du-satin)" stroke="#d8cbb0" strokeWidth="0.9" />
          <path d="M0 0 C12 -26 40 -22 34 -4 C30 8 10 8 0 0Z" fill="url(#du-satin)" stroke="#d8cbb0" strokeWidth="0.9" />
          <rect x="-7" y="-8" width="14" height="16" rx="4" fill="#efe5d0" stroke="#d8cbb0" strokeWidth="0.9" />
        </g>
      </g>

      {/* pillars, finials and the arch */}
      {[22, 238].map((x) => (
        <g key={x}>
          <rect x={x} y="118" width="40" height="300" fill="url(#du-stone)" stroke="#d3c5a6" strokeWidth="1" />
          <rect x={x - 5} y="108" width="50" height="14" fill="url(#du-gold)" />
          <rect x={x - 5} y="404" width="50" height="14" fill="url(#du-gold)" />
          {[150, 220, 290, 360].map((y) => (
            <rect key={y} x={x + 8} y={y} width="24" height="38" rx="2" fill="none" stroke="#d3c5a6" strokeWidth="1" />
          ))}
          <circle cx={x + 20} cy="98" r="9" fill="url(#du-gold)" />
        </g>
      ))}
      <path d="M22 122 C22 64 90 28 150 28 C210 28 278 64 278 122 L238 122 C238 90 200 66 150 66 C100 66 62 90 62 122 Z" fill="url(#du-stone)" stroke="#d3c5a6" strokeWidth="1" />
      <path d="M62 122 C62 90 100 66 150 66 C200 66 238 90 238 122" fill="none" stroke="url(#du-gold)" strokeWidth="3" />
      <circle cx="150" cy="22" r="8" fill="url(#du-gold)" />
      <path d="M150 8 L155 22 L150 36 L145 22Z" fill="url(#du-gold)" />

      {/* roses climbing the arch and the pillars */}
      <Spray x={44} y={96} />
      <Spray x={256} y={96} flip={-1} />
      <Spray x={96} y={58} />
      <Spray x={204} y={58} flip={-1} />
      {[{ x: 42, y: 190 }, { x: 258, y: 214 }, { x: 40, y: 300 }, { x: 260, y: 330 }].map((r, i) => (
        <Rose key={i} x={r.x} y={r.y} s={n(0.8 + (i % 2) * 0.15)} />
      ))}
    </svg>
  );
}

export function DurbarEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <path d="M32 33 C22 14 8 20 14 30 C18 38 28 38 32 33Z M32 33 C42 14 56 20 50 30 C46 38 36 38 32 33Z" className="fill-brand" />
      <path d="M31 36 C28 46 24 52 20 58 L27 55 L30 59 C33 51 33 44 32 36Z M33 36 C36 46 40 52 44 58 L37 55 L34 59 C31 51 31 44 32 36Z" className="fill-trim" />
      <rect x="28" y="29" width="8" height="9" rx="2.5" className="fill-trim" />
    </svg>
  );
}

export function DurbarDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 10 H84 M116 10 H198" className="stroke-trim" strokeWidth="1" />
      <path d="M100 10 C94 2 86 4 87 9 C88 13 95 12 100 10Z M100 10 C106 2 114 4 113 9 C112 13 105 12 100 10Z" className="fill-brand" />
      <rect x="97.5" y="7.5" width="5" height="5" rx="1.5" className="fill-trim" />
    </svg>
  );
}
