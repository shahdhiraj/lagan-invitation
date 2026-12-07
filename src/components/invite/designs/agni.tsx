/**
 * Agni: the sacred fire of the wedding vedi. A brick havan kunda sits on a rangoli under a marigold mandap with
 * banana plants at its corners. While closed the fire burns low; on tap it rises, sparks fly, smoke curls up and
 * warm light floods the screen.
 *
 * The fire is four gradient flame layers that each flicker at their own pace (invite.css), all passed through an
 * animated turbulence displacement filter so the edges lick and waver like real flame. The filter is applied with
 * the `inv-fire` class, so reduced-motion visitors get steady flames.
 * Geometry: viewBox 0 0 300 440, fire base at (150, 338).
 */
import { css, n, rand } from "./util";

/** A many-tongued flame, base on the origin, about 100 wide and `h` tall. */
const flame = (h: number) =>
  `M-50 0 C-54 ${n(-h * 0.3)} -34 ${n(-h * 0.46)} -30 ${n(-h * 0.7)} C-22 ${n(-h * 0.52)} -14 ${n(-h * 0.5)} -12 ${n(-h * 0.82)} ` +
  `C-4 ${n(-h * 0.6)} 2 ${n(-h * 0.64)} 4 ${-h} C12 ${n(-h * 0.7)} 20 ${n(-h * 0.66)} 26 ${n(-h * 0.86)} ` +
  `C30 ${n(-h * 0.58)} 46 ${n(-h * 0.42)} 50 0 Z`;

const LAYERS = [
  { d: flame(150), fill: "url(#ag-f1)", s: 1, cls: "inv-ag-l1" },
  { d: flame(118), fill: "url(#ag-f2)", s: 0.82, cls: "inv-ag-l2" },
  { d: flame(86), fill: "url(#ag-f3)", s: 0.62, cls: "inv-ag-l3" },
  { d: flame(54), fill: "url(#ag-f4)", s: 0.4, cls: "inv-ag-l4" },
];

const MARIGOLD = ["#f08c1a", "#f7b733", "#e8a317"];

function BananaPlant({ x, flip = 1 }: { x: number; flip?: 1 | -1 }) {
  return (
    <g transform={`translate(${x} 0) scale(${flip} 1)`}>
      <path d="M-5 430 L-4 150 L5 150 L6 430Z" fill="#5d7f2e" />
      <path d="M-4 150 L5 150 L4 430 L-1 430Z" fill="#4a6a22" opacity="0.6" />
      {[
        "M0 160 C30 140 56 150 70 176 C48 170 26 168 0 172Z",
        "M0 190 C34 178 60 196 66 226 C44 212 22 206 0 202Z",
        "M0 150 C10 112 34 96 58 98 C40 114 22 130 2 160Z",
        "M0 156 C-14 120 -10 96 4 76 C8 102 8 128 2 158Z",
      ].map((d, i) => (
        <path key={i} d={d} fill={i % 2 ? "#6f9a36" : "#7fae3e"} stroke="#4a6a22" strokeWidth="0.7" className="inv-ag-leaf" style={{ animationDelay: `${i * -0.7}s` }} />
      ))}
    </g>
  );
}

export function AgniGate() {
  return (
    <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        {/* turbulence that drifts, pushing the flame edges around */}
        <filter id="ag-fire" x="-40%" y="-40%" width="180%" height="180%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.09" numOctaves="2" seed="7" result="noise">
            <animate attributeName="baseFrequency" dur="2.4s" values="0.035 0.09;0.045 0.13;0.03 0.1;0.035 0.09" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="14" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <linearGradient id="ag-f1" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff4d0a" />
          <stop offset="0.55" stopColor="#d8260a" stopOpacity="0.9" />
          <stop offset="1" stopColor="#8a1204" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ag-f2" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff9a1e" />
          <stop offset="0.7" stopColor="#ff6a10" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ff4d0a" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ag-f3" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ffe066" />
          <stop offset="0.7" stopColor="#ffb52e" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff9a1e" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="ag-f4" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fffbe6" />
          <stop offset="1" stopColor="#ffe9a0" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id="ag-glow">
          <stop offset="0" stopColor="#ffb347" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#ff6a10" stopOpacity="0.3" />
          <stop offset="1" stopColor="#ff4d0a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="ag-flood">
          <stop offset="0" stopColor="#fff3c8" />
          <stop offset="0.45" stopColor="#ffb347" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ff6a10" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ag-brick" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b5502a" />
          <stop offset="1" stopColor="#7a2c14" />
        </linearGradient>
        <linearGradient id="ag-cloth" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c2263a" />
          <stop offset="1" stopColor="#8e1226" />
        </linearGradient>
      </defs>

      {/* banana plants at the corners of the mandap */}
      <BananaPlant x={18} />
      <BananaPlant x={282} flip={-1} />

      {/* the warm glow of the fire on everything around it */}
      <ellipse className="inv-ag-glow" cx="150" cy="290" rx="150" ry="150" fill="url(#ag-glow)" />

      {/* rangoli on the floor */}
      <g transform="translate(150 392)">
        <ellipse rx="128" ry="30" fill="none" stroke="#e8a03a" strokeWidth="1.2" opacity="0.7" />
        <ellipse rx="112" ry="24" fill="none" stroke="#e8a03a" strokeWidth="0.6" strokeDasharray="2 4" opacity="0.7" />
        {Array.from({ length: 22 }, (_, i) => {
          const a = (i / 22) * Math.PI * 2;
          return <circle key={i} cx={n(Math.cos(a) * 120)} cy={n(Math.sin(a) * 27)} r="3.2" fill={i % 3 === 0 ? "#d6405e" : MARIGOLD[i % 3]} />;
        })}
      </g>

      {/* the havan kunda: three stepped brick tiers with gold edges */}
      <path d="M58 398 L242 398 L234 378 L66 378Z" fill="url(#ag-brick)" stroke="#e8a03a" strokeWidth="1" />
      <path d="M66 378 L234 378 L222 370 L78 370Z" fill="#c76434" />
      <path d="M80 370 L220 370 L213 354 L87 354Z" fill="url(#ag-brick)" stroke="#e8a03a" strokeWidth="1" />
      <path d="M87 354 L213 354 L203 347 L97 347Z" fill="#c76434" />
      <path d="M99 347 L201 347 L196 334 L104 334Z" fill="url(#ag-brick)" stroke="#e8a03a" strokeWidth="1" />
      {[90, 120, 150, 180, 210].map((x) => (
        <path key={x} d={`M${x} 382 l6 6 l-6 6 l-6 -6Z`} fill="#e8a03a" opacity="0.85" />
      ))}
      {[112, 150, 188].map((x) => (
        <circle key={x} cx={x} cy="362" r="2.2" fill="#e8a03a" />
      ))}
      {/* firewood */}
      <path d="M108 340 L190 326 M112 326 L192 342" stroke="#4a2410" strokeWidth="7" strokeLinecap="round" />
      <path d="M108 340 L190 326 M112 326 L192 342" stroke="#ff7a1e" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" className="inv-ag-coal" />

      {/* smoke curling up */}
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${140 + i * 10} 300)`}>
          <path
            d="M0 0 C-12 -20 12 -40 0 -60 C-12 -80 12 -100 0 -120"
            fill="none" stroke="#c9b8a6" strokeWidth="9" strokeLinecap="round"
            className="inv-ag-smoke"
            style={{ animationDelay: `${i * -2.2}s` }}
          />
        </g>
      ))}

      {/* the fire */}
      <g transform="translate(150 338)">
        <g className="inv-ag-fire">
          <g className="inv-fire" style={css({ "--fire": "url(#ag-fire)" })}>
            {LAYERS.map((l) => (
              <g key={l.cls} className={l.cls}>
                <path d={l.d} fill={l.fill} transform={`scale(${l.s} 1)`} />
              </g>
            ))}
          </g>
        </g>
      </g>

      {/* sparks */}
      <g className="inv-ag-sparks" fill="#ffd27a">
        {Array.from({ length: 16 }, (_, i) => (
          <circle
            key={i}
            cx={n(126 + rand(i, 1) * 48)}
            cy="300"
            r={n(0.9 + rand(i, 2) * 1.4)}
            className="inv-ag-spark"
            style={css({ "--dx": `${Math.round((rand(i, 3) - 0.5) * 70)}px`, animationDuration: `${n(1.6 + rand(i, 4) * 1.6)}s`, animationDelay: `${n(rand(i, 5) * -3)}s` })}
          />
        ))}
      </g>

      {/* the mandap canopy with marigold strings */}
      <path d="M0 0 H300 V28 Q225 66 150 32 Q75 66 0 28Z" fill="url(#ag-cloth)" />
      <path d="M0 28 Q75 66 150 32 Q225 66 300 28" fill="none" stroke="#e8a03a" strokeWidth="2" />
      {[46, 96, 150, 204, 254].map((x, k) => {
        const top = k === 2 ? 34 : k % 2 ? 50 : 44;
        return (
          <g key={x} className="inv-ag-string" style={{ animationDelay: `${k * -0.6}s`, transformOrigin: `${x}px ${top}px` }}>
            {Array.from({ length: k === 2 ? 4 : 6 }, (_, j) => (
              <circle key={j} cx={x} cy={top + 6 + j * 10} r="4.6" fill={MARIGOLD[(j + k) % 3]} />
            ))}
          </g>
        );
      })}

      {/* the light that floods the screen once the fire is kindled */}
      <circle className="inv-ag-flood" cx="150" cy="270" r="40" fill="url(#ag-flood)" />
    </svg>
  );
}

export function AgniEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <path d="M18 50 L46 50 L43 44 L21 44Z" className="fill-brand" />
      <g className="dhoka-flame" style={{ transformOrigin: "32px 44px" }}>
        <path d="M32 12 C40 22 44 30 40 38 C39 33 36 31 35 28 C34 34 30 36 32 44 C24 40 20 32 26 24 C27 28 29 29 30 30 C28 22 30 16 32 12Z" fill="#f2a417" />
        <path d="M32 26 C36 31 37 36 34 42 C31 40 29 36 32 26Z" fill="#fff3c4" />
      </g>
    </svg>
  );
}

export function AgniDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 14 H84 M116 14 H198" className="stroke-trim" strokeWidth="1" />
      <path d="M92 16 H108 L106 13 H94Z" className="fill-brand" />
      <path d="M100 1 C105 6 106 10 103 13 C102 11 101 10 100 9 C99 11 97 12 97 13 C94 10 96 5 100 1Z" className="fill-trim" />
    </svg>
  );
}
