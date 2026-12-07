/**
 * Mehendi: a symmetrical henna design inside an arch. While closed it is a faint dotted sketch; on tap the
 * henna vines draw themselves over it, the leaves and paisleys fill in and the dots pop, then the card appears.
 * Geometry: viewBox 0 0 300 440, centre line x = 150. The left half is drawn once and mirrored for the right.
 * Every line has pathLength="1" so a single dash-offset animation (see invite.css) works for any length.
 */
import { css, n } from "./util";

/** Left half, drawn outwards from the central stem. Each entry is one stroke. */
const ARMS = [
  "M150 388 C120 390 94 372 94 348 C94 328 118 324 121 342 C123 355 108 360 104 349",
  "M150 336 C112 340 68 318 60 276 C54 250 80 238 91 258 C99 274 82 284 74 272",
  "M150 266 C118 268 82 246 78 212 C75 188 100 178 109 198 C115 213 99 221 93 210",
  "M150 200 C124 198 102 180 102 154 C102 136 122 132 126 148 C129 160 115 164 111 155",
];

/** Leaves along the stem, pointing outwards and up. */
const leaf = (y: number) => `M150 ${y} C136 ${y - 2} 124 ${y - 14} 124 ${y - 30} C140 ${y - 26} 151 ${y - 14} 150 ${y}Z`;
const LEAVES = [366, 300, 234, 170].map(leaf);

/** Filled teardrop paisleys in the gaps beside the arms. */
const PAISLEYS = [
  "M72 410 C48 406 44 378 58 364 C68 354 84 360 84 374 C84 386 72 388 68 380 C65 374 72 371 75 375Z",
  "M62 152 C42 142 42 108 60 96 C72 88 86 94 86 108 C86 120 74 122 72 114 C70 108 76 106 78 110Z",
];

const DOTS: [number, number][] = [
  [112, 350], [80, 264], [100, 206], [118, 156],
  [98, 322], [90, 330], [82, 338], [66, 252], [60, 238], [88, 190], [84, 178], [96, 236], [106, 244],
  [118, 372], [126, 380], [56, 396], [92, 404], [64, 346],
];

/** Frame arches, stem and the flower on top: drawn once, not mirrored. */
const FRAME = [
  "M26 426 V152 C26 72 82 28 150 28 C218 28 274 72 274 152 V426 Z",
  "M42 412 V154 C42 84 90 46 150 46 C210 46 258 84 258 154 V412 Z",
];
const STEM = "M150 412 V132";
const FLOWER_PETAL = "M0 -5 C6 -11 6 -19 0 -26 C-6 -19 -6 -11 0 -5Z";

function Half({ live }: { live: boolean }) {
  const line = (d: string, i: number, extra = 0) =>
    live ? <path key={d} d={d} pathLength={1} className="inv-mh-line" style={css({ "--d": `${n(0.5 + i * 0.22 + extra)}s` })} /> : <path key={d} d={d} />;
  return (
    <>
      {ARMS.map((d, i) => line(d, i))}
      {PAISLEYS.map((d, i) =>
        live ? <path key={d} d={d} className="inv-mh-fill" style={css({ "--d": `${n(1.5 + i * 0.25)}s` })} /> : <path key={d} d={d} />,
      )}
      {DOTS.map(([x, y], i) =>
        live ? (
          <circle key={i} cx={x} cy={y} r="2.1" className="inv-mh-dot" style={css({ "--d": `${n(1.3 + (i % 9) * 0.1)}s` })} />
        ) : (
          <circle key={i} cx={x} cy={y} r="1.4" />
        ),
      )}
    </>
  );
}

function Layer({ live }: { live: boolean }) {
  return (
    <g className={live ? "inv-mh-live" : "inv-mh-ghost"}>
      {FRAME.map((d, i) => (live ? <path key={d} d={d} pathLength={1} className="inv-mh-line" style={css({ "--d": `${i * 0.15}s` })} /> : <path key={d} d={d} />))}
      {live ? <path d={STEM} pathLength={1} className="inv-mh-line" style={css({ "--d": "0.25s" })} /> : <path d={STEM} />}
      <g>
        <Half live={live} />
        {LEAVES.map((d, i) => (live ? <path key={d} d={d} className="inv-mh-fill" style={css({ "--d": `${n(1.1 + i * 0.2)}s` })} /> : <path key={d} d={d} />))}
      </g>
      <g transform="translate(300 0) scale(-1 1)">
        <Half live={live} />
        {LEAVES.map((d, i) => (live ? <path key={d} d={d} className="inv-mh-fill" style={css({ "--d": `${n(1.1 + i * 0.2)}s` })} /> : <path key={d} d={d} />))}
      </g>
      {/* the flower on top of the stem */}
      <g transform="translate(150 108)">
        {Array.from({ length: 8 }, (_, k) => (
          <path key={k} d={FLOWER_PETAL} transform={`rotate(${k * 45})`} className={live ? "inv-mh-fill" : undefined} style={live ? css({ "--d": `${n(1.4 + k * 0.05)}s` }) : undefined} />
        ))}
        <circle r="4" className={live ? "inv-mh-dot" : undefined} style={live ? css({ "--d": "1.8s" }) : undefined} />
      </g>
      <circle cx="150" cy="66" r="3.2" className={live ? "inv-mh-dot" : undefined} style={live ? css({ "--d": "2s" }) : undefined} />
    </g>
  );
}

export function MehendiGate() {
  return (
    <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <Layer live={false} />
      <Layer live />
    </svg>
  );
}

export function MehendiEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <path d="M32 50 C16 48 14 30 24 22 C32 16 42 20 42 29 C42 36 34 38 31 33 C29 29 33 26 36 28" className="fill-none stroke-brand" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M42 29 C48 24 49 16 44 12 C42 18 40 22 42 29Z" className="fill-trim" />
      <circle cx="26" cy="44" r="1.8" className="fill-brand" />
      <circle cx="35" cy="47" r="1.6" className="fill-brand" />
    </svg>
  );
}

export function MehendiDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 10 C18 2 30 18 48 10 S78 2 94 10 M106 10 C122 2 152 18 170 10 S188 2 198 10" fill="none" className="stroke-trim" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M100 3 C106 8 106 12 100 17 C94 12 94 8 100 3Z" className="fill-brand" />
      <path d="M56 8 C60 3 66 3 68 6 C64 9 60 10 56 8Z M144 8 C140 3 134 3 132 6 C136 9 140 10 144 8Z" className="fill-trim" />
    </svg>
  );
}
