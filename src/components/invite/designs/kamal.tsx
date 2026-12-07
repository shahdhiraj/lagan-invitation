/**
 * Kamal: a lotus bud on a dark pond. On tap the petals open outwards, layer by layer, around a golden
 * seed pod while ripples spread across the water and two little lamps drift. Geometry: viewBox 0 0 300 300,
 * lotus base at (150, 224).
 * Each petal is one shape pointing up from the origin, turned by `--a` degrees; invite.css multiplies
 * that by `--k` (small while closed, 1 when open), so the bloom is a single CSS transition.
 */
import { css, n } from "./util";

const PETAL = "M0 0 C-17 -14 -20 -58 0 -100 C20 -58 17 -14 0 0Z";

const LAYERS: { fill: string; s: number; angles: number[]; delay: number }[] = [
  { fill: "url(#kp-out)", s: 0.86, angles: [-80, -54, -28, 28, 54, 80], delay: 0 },
  { fill: "url(#kp-mid)", s: 0.77, angles: [-64, -38, -13, 13, 38, 64], delay: 0.16 },
  { fill: "url(#kp-in)", s: 0.67, angles: [-44, -15, 15, 44], delay: 0.32 },
  { fill: "url(#kp-front)", s: 0.58, angles: [0], delay: 0.46 },
];

function Pad({ x, y, w, delay }: { x: number; y: number; w: number; delay: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="inv-bob" style={{ animationDelay: `${delay}s` }}>
        <ellipse rx={w} ry={w * 0.33} fill="#2c9368" />
        <ellipse rx={w * 0.85} ry={w * 0.22} fill="#3db37c" opacity="0.7" />
        <path d={`M0 0 L${w} ${n(-w * 0.18)} L${w} ${n(w * 0.12)}Z`} fill="#0d4a4e" />
      </g>
    </g>
  );
}

function FloatingLamp({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="inv-bob" style={{ animationDelay: `${delay}s` }}>
        <circle cx="0" cy="-8" r="24" fill="url(#kp-glow)" />
        <path d="M-10 0 C-10 7 -5 11 0 11 C5 11 10 7 10 0Z" fill="#d9772e" />
        <ellipse cx="0" cy="0" rx="10" ry="2.8" fill="#eb9c52" />
        <g className="dhoka-flame" style={{ transformOrigin: "0px -2px" }}>
          <path d="M0 -16 C4 -10 3.5 -6 0 -3 C-3.5 -6 -4 -10 0 -16Z" fill="#ffb300" />
          <path d="M0 -12 C2 -9 1.8 -7 0 -5.5 C-1.8 -7 -2 -9 0 -12Z" fill="#fff3c4" />
        </g>
      </g>
    </g>
  );
}

export function KamalGate() {
  return (
    <svg viewBox="0 0 300 300" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="kp-water" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#23858a" />
          <stop offset="1" stopColor="#0a3a3e" />
        </radialGradient>
        <linearGradient id="kp-out" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d84a86" />
          <stop offset="0.55" stopColor="#f39bbd" />
          <stop offset="1" stopColor="#fff1f5" />
        </linearGradient>
        <linearGradient id="kp-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e8689b" />
          <stop offset="0.6" stopColor="#f8b3cb" />
          <stop offset="1" stopColor="#fff5f8" />
        </linearGradient>
        <linearGradient id="kp-in" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f293b6" />
          <stop offset="1" stopColor="#fff8fa" />
        </linearGradient>
        <linearGradient id="kp-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f8b7ce" />
          <stop offset="1" stopColor="#ffffff" />
        </linearGradient>
        <radialGradient id="kp-glow">
          <stop offset="0" stopColor="#ffd070" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff9a2e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="kp-core">
          <stop offset="0" stopColor="#fff2b0" />
          <stop offset="1" stopColor="#f3b21d" />
        </radialGradient>
      </defs>

      {/* the pond */}
      <ellipse cx="150" cy="236" rx="146" ry="58" fill="url(#kp-water)" />
      <ellipse cx="150" cy="236" rx="146" ry="58" fill="none" stroke="#7fd1c7" strokeWidth="1" opacity="0.4" />
      {[0, 1.3, 2.6].map((d) => (
        <ellipse key={d} className="inv-kamal-ripple" cx="150" cy="238" rx="46" ry="15" fill="none" stroke="#bff0ea" strokeWidth="1.4" style={{ animationDelay: `${d}s` }} />
      ))}
      <Pad x={58} y={226} w={27} delay={0} />
      <Pad x={246} y={246} w={30} delay={1.2} />
      <Pad x={214} y={212} w={17} delay={0.6} />
      <FloatingLamp x={84} y={264} delay={0.4} />
      <FloatingLamp x={226} y={272} delay={1.5} />

      {/* the lotus */}
      <g transform="translate(150 224)">
        {LAYERS.map((layer) =>
          layer.angles.map((a) => (
            <path
              key={`${layer.s}-${a}`}
              d={PETAL}
              fill={layer.fill}
              stroke="#c2417a"
              strokeOpacity="0.3"
              strokeWidth="0.8"
              className="inv-kamal-petal"
              style={css({ "--a": a, "--s": layer.s, "--d": `${layer.delay}s` })}
            />
          )),
        )}
      </g>
      {/* (the CSS-animated group is nested: a CSS transform would replace the translate attribute) */}
      <g transform="translate(150 186)">
        <g className="inv-kamal-pod">
          <circle r="26" fill="url(#kp-glow)" className="inv-kamal-corona" />
          <circle r="10" fill="url(#kp-core)" />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <circle key={a} cx={n(Math.cos((a * Math.PI) / 180) * 5.6)} cy={n(Math.sin((a * Math.PI) / 180) * 5.6)} r="1.2" fill="#a2650a" />
          ))}
        </g>
      </g>
    </svg>
  );
}

export function KamalEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <g transform="translate(32 47)">
        {[-72, -36, 36, 72].map((a) => (
          <path key={a} d="M0 0 C-7 -6 -8 -20 0 -33 C8 -20 7 -6 0 0Z" transform={`rotate(${a})`} className="fill-trim" />
        ))}
        {[-18, 18].map((a) => (
          <path key={a} d="M0 0 C-7 -6 -8 -20 0 -33 C8 -20 7 -6 0 0Z" transform={`rotate(${a})`} className="fill-brand" opacity="0.8" />
        ))}
        <path d="M0 0 C-6 -5 -7 -17 0 -29 C7 -17 6 -5 0 0Z" className="fill-brand" />
      </g>
    </svg>
  );
}

export function KamalDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 11 H78 M122 11 H198" className="stroke-trim" strokeWidth="1" />
      <path d="M80 11 C86 5 92 7 94 11 C92 15 86 17 80 11Z M120 11 C114 5 108 7 106 11 C108 15 114 17 120 11Z" className="fill-trim" opacity="0.7" />
      <g transform="translate(100 17)">
        {[-48, 0, 48].map((a) => (
          <path key={a} d="M0 0 C-3 -3 -4 -9 0 -15 C4 -9 3 -3 0 0Z" transform={`rotate(${a})`} className={a === 0 ? "fill-brand" : "fill-trim"} />
        ))}
      </g>
    </svg>
  );
}
