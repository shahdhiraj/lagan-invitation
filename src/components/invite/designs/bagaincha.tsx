/**
 * Bagaincha: a white garden pavilion on a sheet of ivory paper, ringed by translucent green leaves that look like
 * watercolour washes where they overlap. Closed, the leaves are small and held at the corners; on tap they grow
 * in, one after another, and warm light fills the pavilion.
 * Geometry: viewBox 0 0 300 440. Pavilion centred on x = 150, roof apex at y = 140, floor at y = 350.
 * Leaves pivot on a cluster point; `--a` is each leaf's angle (0 = straight up, clockwise) and `--s` its size.
 */
import { css, n, rand } from "./util";

const LEAF = "M0 0 C-14 -10 -17 -36 0 -64 C17 -36 14 -10 0 0Z";
const GREENS = ["#5f9a6a", "#7fb07f", "#4f8a5e", "#a6cfa0", "#6fa273"];

/** A corner cluster: the point the leaves grow from, and the range of angles they fan across. */
const CLUSTERS = [
  { x: 14, y: 36, from: 70, to: 175 }, // top left, fanning down and right
  { x: 288, y: 44, from: 185, to: 290 }, // top right, fanning down and left
  { x: 12, y: 416, from: 5, to: 100 }, // bottom left, fanning up and right
  { x: 290, y: 420, from: -100, to: -5 }, // bottom right, fanning up and left
];

function Cluster({ x, y, from, to, ci }: (typeof CLUSTERS)[number] & { ci: number }) {
  const count = 8;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="inv-bg-sway" style={{ animationDelay: `${n(ci * -1.3)}s` }}>
        {Array.from({ length: count }, (_, i) => {
          const a = from + ((to - from) * i) / (count - 1) + (rand(i + ci * 9, 1) - 0.5) * 14;
          const s = 0.8 + rand(i + ci * 9, 2) * 0.8;
          return (
            <path
              key={i}
              d={LEAF}
              fill={GREENS[(i + ci) % GREENS.length]}
              fillOpacity="0.72"
              stroke="#3f7a52"
              strokeOpacity="0.25"
              strokeWidth="0.7"
              className="inv-bg-leaf"
              style={css({ "--a": n(a), "--s": n(s), "--d": `${n(ci * 0.12 + i * 0.09)}s` })}
            />
          );
        })}
      </g>
    </g>
  );
}

export function BagainchaGate() {
  return (
    <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="bg-paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdfef9" />
          <stop offset="1" stopColor="#eef5e4" />
        </linearGradient>
        <radialGradient id="bg-light" cx="50%" cy="55%" r="55%">
          <stop offset="0" stopColor="#fff4c4" />
          <stop offset="0.6" stopColor="#ffe08a" stopOpacity="0.8" />
          <stop offset="1" stopColor="#ffd35c" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect x="14" y="14" width="272" height="412" rx="18" fill="url(#bg-paper)" stroke="#c9d6bd" strokeWidth="1.2" />

      {/* the pavilion, scaled up about the middle of the card */}
      <g transform="translate(150 250) scale(1.2) translate(-150 -250)">
      <ellipse cx="150" cy="368" rx="86" ry="9" fill="#9bb59d" opacity="0.4" />
      <rect x="72" y="352" width="156" height="10" fill="#f3f6ea" stroke="#b7c6ad" strokeWidth="1" />
      <rect x="82" y="362" width="136" height="10" fill="#eaf0de" stroke="#b7c6ad" strokeWidth="1" />
      {/* the room inside, lit when the garden wakes */}
      <path d="M96 352 V272 Q150 232 204 272 V352 Z" fill="#dbe6cf" />
      <path className="inv-bg-light" d="M96 352 V272 Q150 232 204 272 V352 Z" fill="url(#bg-light)" />
      {[84, 116, 184, 216].map((x) => (
        <g key={x}>
          <rect x={x - 4} y="246" width="8" height="106" fill="#fffdf8" stroke="#b7c6ad" strokeWidth="1" />
          <rect x={x - 6} y="244" width="12" height="5" fill="#fffdf8" stroke="#b7c6ad" strokeWidth="0.8" />
          <rect x={x - 6} y="348" width="12" height="5" fill="#fffdf8" stroke="#b7c6ad" strokeWidth="0.8" />
        </g>
      ))}
      <path d="M116 352 V282 Q150 262 184 282 V352" fill="none" stroke="#b7c6ad" strokeWidth="1" />
      <rect x="76" y="246" width="148" height="6" fill="#fffdf8" stroke="#b7c6ad" strokeWidth="1" />
      {/* roof: a dome with a scalloped rim */}
      <path d="M70 248 Q150 132 230 248 Z" fill="#fffdf8" stroke="#b7c6ad" strokeWidth="1.2" />
      <path d="M92 236 Q150 156 208 236" fill="none" stroke="#dfe8d3" strokeWidth="1.2" />
      <path d="M122 214 Q150 176 178 214" fill="none" stroke="#dfe8d3" strokeWidth="1.2" />
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M${72 + i * 19.7} 248 a9.85 8 0 0 0 19.7 0`} fill="#fffdf8" stroke="#b7c6ad" strokeWidth="0.9" />
      ))}
      {/* finial, standing on the apex of the dome (y = 190) */}
      <path d="M150 190 V172" stroke="#b79a3c" strokeWidth="2" />
      <circle cx="150" cy="168" r="5" fill="#d9bb5a" />
      <path d="M150 163 V153" stroke="#b79a3c" strokeWidth="1.6" />
      </g>

      <text x="150" y="414" textAnchor="middle" lang="ne" className="font-display fill-brand" fontSize="16">
        शुभ विवाह
      </text>

      {CLUSTERS.map((c, i) => (
        <Cluster key={i} {...c} ci={i} />
      ))}
    </svg>
  );
}

export function BagainchaEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <g transform="translate(32 46)">
        {[-70, -38, -8, 24, 56].map((a, i) => (
          <path key={a} d="M0 0 C-6 -4 -7 -16 0 -28 C7 -16 6 -4 0 0Z" transform={`rotate(${a})`} className={i % 2 ? "fill-brand" : "fill-trim"} opacity="0.85" />
        ))}
      </g>
      <path d="M22 44 Q32 30 42 44 Z" className="fill-surface stroke-brand" strokeWidth="1.2" />
    </svg>
  );
}

export function BagainchaDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 10 C22 4 40 16 60 10 S92 4 100 10 S140 16 160 10 S190 4 198 10" fill="none" className="stroke-trim" strokeWidth="1.1" strokeLinecap="round" />
      {[44, 76, 124, 156].map((x, i) => (
        <path key={x} d={`M${x} 10 C${x - 3} ${i % 2 ? 15 : 5} ${x + 3} ${i % 2 ? 17 : 3} ${x + 8} 10 C${x + 3} ${i % 2 ? 12 : 8} ${x} 10 ${x} 10Z`} className="fill-brand" opacity="0.8" />
      ))}
      <circle cx="100" cy="10" r="2.6" className="fill-trim" />
    </svg>
  );
}
