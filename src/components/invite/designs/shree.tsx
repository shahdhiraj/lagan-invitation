/**
 * Shree (Royal Heritage): a golden Ganesh seated on a lotus inside a cusped Mughal arch, in a plum night. Three brass
 * diyas hang from the arch on chains, their flames flickering; gold dust drifts up through the lamplight; the mantra
 * "श्री गणेशाय नमः" develops in gold along the plinth. Tap and the lotus opens petal by petal, a burst of light fills
 * the arch and the whole gate pushes through (the shell's zoom).
 * Geometry: viewBox 0 0 300 440; arch x 30-270, base y 398, crown y 26 (see `arch`). All motion is CSS in invite.css
 * (.inv-sh-*), keyed to `data-open` on the gate, so the artwork is static markup.
 */
import { css, n, rand } from "./util";

const PLUM_LINE = "#3a0f2e";

/** The cusped arch: rising lobes that meet in points, then the pointed crown. `inset` shrinks it for the inner keylines. */
function arch(inset = 0): string {
  const base = 398;
  const left: [number, number][] = [[30, 214], [44, 160], [74, 112], [112, 64], [150, 26]];
  const pts: [number, number][] = [...left, ...left.slice(0, 4).reverse().map(([x, y]) => [300 - x, y] as [number, number])];
  const k = (x: number, y: number): [number, number] => [x + (x < 150 ? inset : x > 150 ? -inset : 0), y + inset * (y < 214 ? 0.9 : 0)];
  const P = pts.map(([x, y]) => k(x, y));
  let d = `M${P[0][0]} ${base} V${P[0][1]}`;
  for (let i = 1; i < P.length; i++) {
    const chord = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
    d += ` A${n(chord * 0.78)} ${n(chord * 0.78)} 0 0 1 ${n(P[i][0])} ${n(P[i][1])}`;
  }
  return `${d} V${base}Z`;
}

/** A lotus: two rings of petals that open on tap. `a` is each petal's fan angle; `k` (CSS) scales it from closed to open. */
function Lotus({ x, y, s = 1, id }: { x: number; y: number; s?: number; id: string }) {
  const back = [-64, -42, -21, 0, 21, 42, 64];
  const front = [-52, -26, 0, 26, 52];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {back.map((a, i) => (
        <path key={`b${a}`} className="inv-sh-petal" style={css({ "--a": a, "--i": i })} d="M0 0 C-13 -8 -15 -26 0 -44 C15 -26 13 -8 0 0Z" fill={`url(#${id}-pb)`} stroke="#c8416b" strokeWidth="0.7" />
      ))}
      {front.map((a, i) => (
        <path key={`f${a}`} className="inv-sh-petal inv-sh-petal-f" style={css({ "--a": a, "--i": i + 3 })} d="M0 2 C-11 -4 -12 -20 0 -34 C12 -20 11 -4 0 2Z" fill={`url(#${id}-pf)`} stroke="#d6798f" strokeWidth="0.6" />
      ))}
      <ellipse cx="0" cy="1" rx="9" ry="3.2" fill="#f4b65b" />
    </g>
  );
}

/** A hanging brass diya: chain, bowl, flame and glow. The whole lamp sways from the chain's top. */
function HangingDiya({ x, top, len, d }: { x: number; top: number; len: number; d: number }) {
  const y = top + len;
  return (
    <g className="inv-sh-hang" style={css({ transformOrigin: `${x}px ${top}px`, animationDelay: `${d}s` })}>
      <path d={`M${x} ${top} V${y - 10}`} stroke="url(#sh-gold)" strokeWidth="1.3" strokeDasharray="2.2 1.4" />
      <circle cx={x} cy={top} r="2.2" fill="url(#sh-gold)" />
      <circle className="inv-sh-glow" cx={x} cy={y - 8} r="20" fill="url(#sh-flame-glow)" style={css({ "--i": d * 3 })} />
      <path d={`M${x - 11} ${y - 4} C${x - 11} ${y + 6} ${x - 5} ${y + 9} ${x} ${y + 9} C${x + 5} ${y + 9} ${x + 11} ${y + 6} ${x + 11} ${y - 4}Z`} fill="url(#sh-gold)" stroke={PLUM_LINE} strokeWidth="0.6" />
      <path d={`M${x - 14} ${y - 4} H${x + 14} L${x + 11} ${y - 7} H${x - 11}Z`} fill="url(#sh-gold)" stroke={PLUM_LINE} strokeWidth="0.6" />
      <path d={`M${x + 11} ${y - 5} q8 -3 9 -8`} fill="none" stroke="url(#sh-gold)" strokeWidth="2.2" strokeLinecap="round" />
      <g className="inv-sh-flame" style={css({ "--i": d * 2.3, transformOrigin: `${x}px ${y - 7}px` })}>
        <path d={`M${x} ${y - 7} C${x - 6} ${y - 13} ${x - 3} ${y - 21} ${x} ${y - 27} C${x + 3} ${y - 21} ${x + 6} ${y - 13} ${x} ${y - 7}Z`} fill="#f4b65b" />
        <path d={`M${x} ${y - 8} C${x - 3} ${y - 12} ${x - 1.5} ${y - 17} ${x} ${y - 21} C${x + 1.5} ${y - 17} ${x + 3} ${y - 12} ${x} ${y - 8}Z`} fill="#fff6dc" />
      </g>
    </g>
  );
}

/** A golden Ganesh, seated, drawn in gold with plum linework. Centre x = 150. */
function Ganesh() {
  const G = "url(#sh-gold)";
  const L = { stroke: PLUM_LINE, strokeWidth: 1, strokeLinejoin: "round" as const };
  return (
    <g>
      {/* halo (prabha) */}
      <circle cx="150" cy="226" r="84" fill="url(#sh-halo)" />
      <circle cx="150" cy="226" r="84" fill="none" stroke="url(#sh-gold)" strokeWidth="2" />
      <circle cx="150" cy="226" r="76" fill="none" stroke="#fff1d6" strokeWidth="0.7" strokeDasharray="1.5 4" opacity="0.8" />

      {/* seat cushion */}
      <ellipse cx="150" cy="348" rx="62" ry="14" fill={G} {...L} />
      <path d="M96 346 Q150 372 204 346" fill="none" stroke={PLUM_LINE} strokeWidth="0.8" />

      {/* body, belly and dhoti */}
      <path d="M108 300 C100 336 114 352 150 352 C186 352 200 336 192 300 C186 268 168 254 150 254 C132 254 114 268 108 300Z" fill={G} {...L} />
      <ellipse cx="150" cy="300" rx="34" ry="38" fill="#fff1d6" opacity="0.2" />
      <path d="M106 328 Q150 360 194 328 L198 346 Q150 372 102 346Z" fill="#b53a63" stroke="#fff1d6" strokeWidth="0.8" />
      <path d="M112 335 Q150 358 188 335" fill="none" stroke="#fff1d6" strokeWidth="1" strokeDasharray="2 3" />
      {/* sacred thread and necklace */}
      <path d="M124 262 Q150 300 184 324" fill="none" stroke={PLUM_LINE} strokeWidth="1.6" strokeDasharray="1 2.4" strokeLinecap="round" />
      <path d="M126 258 Q150 284 174 258" fill="none" stroke="#fff1d6" strokeWidth="2.4" strokeDasharray="0.1 4" strokeLinecap="round" />

      {/* lower arms: right in blessing, left holding sweets */}
      <path d="M186 288 C202 284 210 270 212 254" fill="none" stroke={PLUM_LINE} strokeWidth="14.5" strokeLinecap="round" />
      <path d="M186 288 C202 284 210 270 212 254" fill="none" stroke={G} strokeWidth="12" strokeLinecap="round" />
      <ellipse cx="213" cy="246" rx="9" ry="11" fill={G} {...L} />
      <circle cx="213" cy="246" r="3.4" fill="#b53a63" />
      <path d="M114 288 C98 292 90 306 90 318" fill="none" stroke={PLUM_LINE} strokeWidth="14.5" strokeLinecap="round" />
      <path d="M114 288 C98 292 90 306 90 318" fill="none" stroke={G} strokeWidth="12" strokeLinecap="round" />
      <ellipse cx="90" cy="326" rx="15" ry="6.5" fill={G} {...L} />
      {[-6, 2, 9].map((dx) => (
        <path key={dx} d={`M${90 + dx} 324 q-5 -9 0 -9 q5 0 0 9Z`} fill="#fff1d6" stroke={PLUM_LINE} strokeWidth="0.6" />
      ))}
      {/* upper arms: a lotus bud and the goad */}
      <path d="M124 262 C106 256 96 240 94 224" fill="none" stroke={PLUM_LINE} strokeWidth="12.5" strokeLinecap="round" />
      <path d="M124 262 C106 256 96 240 94 224" fill="none" stroke={G} strokeWidth="10" strokeLinecap="round" />
      <path d="M94 224 C86 214 88 202 94 194 C100 202 102 214 94 224Z" fill="#e48aa4" stroke="#c8416b" strokeWidth="0.8" />
      <path d="M176 262 C194 256 204 240 206 224" fill="none" stroke={PLUM_LINE} strokeWidth="12.5" strokeLinecap="round" />
      <path d="M176 262 C194 256 204 240 206 224" fill="none" stroke={G} strokeWidth="10" strokeLinecap="round" />
      <path d="M206 224 V190 M200 196 Q206 186 212 196" fill="none" stroke="url(#sh-gold)" strokeWidth="2.6" strokeLinecap="round" />

      {/* ears, head, crown */}
      <g transform="rotate(-10 119 206)">
        <ellipse cx="119" cy="206" rx="19" ry="27" fill={G} {...L} />
        <ellipse cx="120" cy="206" rx="10" ry="19" fill="#b53a63" opacity="0.55" />
      </g>
      <g transform="rotate(10 181 206)">
        <ellipse cx="181" cy="206" rx="19" ry="27" fill={G} {...L} />
        <ellipse cx="180" cy="206" rx="10" ry="19" fill="#b53a63" opacity="0.55" />
      </g>
      <ellipse cx="150" cy="208" rx="29" ry="31" fill={G} {...L} />
      <path d="M121 184 L124 152 L136 168 L150 140 L164 168 L176 152 L179 184Z" fill={G} {...L} />
      <rect x="120" y="180" width="60" height="9" rx="3" fill={G} {...L} />
      {[[150, 148, "#c8416b"], [136, 174, "#f4b65b"], [164, 174, "#f4b65b"]].map(([cx, cy, f], i) => (
        <circle key={i} cx={cx as number} cy={cy as number} r="3.2" fill={f as string} stroke="#fff1d6" strokeWidth="0.6" />
      ))}
      <path d="M150 192 V202" stroke="#c8416b" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M133 198 Q140 193 147 198 M153 198 Q160 193 167 198" fill="none" stroke={PLUM_LINE} strokeWidth="1.4" strokeLinecap="round" />
      <ellipse cx="140" cy="203" rx="3.6" ry="2.2" fill="#fff1d6" />
      <ellipse cx="160" cy="203" rx="3.6" ry="2.2" fill="#fff1d6" />
      <circle cx="140" cy="203" r="1.6" fill={PLUM_LINE} />
      <circle cx="160" cy="203" r="1.6" fill={PLUM_LINE} />
      {/* trunk curling to the left, with the tusk */}
      <path d="M150 214 C150 240 147 258 134 268 C122 276 117 262 127 258" fill="none" stroke={PLUM_LINE} strokeWidth="16" strokeLinecap="round" />
      <path d="M150 214 C150 240 147 258 134 268 C122 276 117 262 127 258" fill="none" stroke={G} strokeWidth="13" strokeLinecap="round" />
      <path d="M149 222 C149 244 146 256 136 264" fill="none" stroke="#fff1d6" strokeWidth="2.4" strokeLinecap="round" opacity="0.5" />
      <path d="M164 224 q10 8 6 22" fill="none" stroke="#fff1d6" strokeWidth="4.6" strokeLinecap="round" />
    </g>
  );
}

export function ShreeGate() {
  // gold dust: positions are deterministic, so server and client agree
  const dust = Array.from({ length: 30 }, (_, i) => ({
    x: n(54 + rand(i, 1) * 192),
    y: n(250 + rand(i, 2) * 142),
    r: n(0.9 + rand(i, 3) * 1.7),
    dur: n(6 + rand(i, 4) * 6),
    del: n(-rand(i, 5) * 12),
    dx: n((rand(i, 6) - 0.5) * 34),
  }));
  const rays = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return { x1: n(150 + Math.cos(a) * 90), y1: n(226 + Math.sin(a) * 90), x2: n(150 + Math.cos(a) * (i % 2 ? 108 : 120)), y2: n(226 + Math.sin(a) * (i % 2 ? 108 : 120)) };
  });
  return (
    <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="sh-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9b7126" />
          <stop offset="0.35" stopColor="#f6dc98" />
          <stop offset="0.65" stopColor="#d4af66" />
          <stop offset="1" stopColor="#8f6820" />
        </linearGradient>
        <radialGradient id="sh-bg" cx="50%" cy="58%" r="68%">
          <stop offset="0" stopColor="#6a2347" />
          <stop offset="0.6" stopColor="#3c1235" />
          <stop offset="1" stopColor="#1e0a1b" />
        </radialGradient>
        <radialGradient id="sh-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#f4b65b" stopOpacity="0.55" />
          <stop offset="0.7" stopColor="#9b3a5a" stopOpacity="0.35" />
          <stop offset="1" stopColor="#50182e" stopOpacity="0.1" />
        </radialGradient>
        <radialGradient id="sh-flame-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffd98a" stopOpacity="0.85" />
          <stop offset="0.45" stopColor="#f4b65b" stopOpacity="0.28" />
          <stop offset="1" stopColor="#f4b65b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sh-burst" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fff6dc" />
          <stop offset="0.4" stopColor="#f4b65b" stopOpacity="0.85" />
          <stop offset="1" stopColor="#f4b65b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sh-lotus-pb" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#c8416b" />
          <stop offset="1" stopColor="#f6b6c8" />
        </linearGradient>
        <linearGradient id="sh-lotus-pf" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#e0708f" />
          <stop offset="1" stopColor="#ffe3ea" />
        </linearGradient>
        <linearGradient id="sh-mantra" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c89a3e" />
          <stop offset="0.5" stopColor="#fff1c4" />
          <stop offset="1" stopColor="#c89a3e" />
        </linearGradient>
        <clipPath id="sh-clip">
          <path d={arch(8)} />
        </clipPath>
      </defs>

      {/* corner spandrels: carved rosettes and hanging bead strings either side of the arch */}
      {[0, 1].map((side) => {
        const sx = side ? -1 : 1;
        const cx = side ? 262 : 38;
        return (
          <g key={side}>
            <g transform={`translate(${cx} 56)`}>
              <g className="inv-sh-rosette">
                <circle r="15" fill="none" stroke="url(#sh-gold)" strokeWidth="1" />
                {Array.from({ length: 8 }, (_, i) => (
                  <path key={i} d="M0 -3 C4 -7 4 -11 0 -14 C-4 -11 -4 -7 0 -3Z" transform={`rotate(${i * 45})`} fill="url(#sh-gold)" />
                ))}
                <circle r="2.6" fill="#fff1d6" />
              </g>
            </g>
            <path d={`M${cx - sx * 6} 76 q${sx * 8} 26 ${sx * 2} 66`} fill="none" stroke="url(#sh-gold)" strokeWidth="0.8" strokeDasharray="0.1 5" strokeLinecap="round" />
            <path d={`M${cx} 74 V150`} stroke="#d4af66" strokeWidth="0.6" strokeDasharray="0.1 4.4" strokeLinecap="round" className="inv-sh-hang" style={css({ transformOrigin: `${cx}px 74px`, animationDelay: `${side * 0.7}s` })} />
          </g>
        );
      })}

      {/* the arch, with its beaded keylines */}
      <path d={arch(0)} fill="url(#sh-bg)" stroke="url(#sh-gold)" strokeWidth="3" strokeLinejoin="round" />
      <path d={arch(6)} fill="none" stroke="#fff1d6" strokeWidth="0.8" strokeDasharray="1.2 3.6" strokeLinecap="round" opacity="0.85" />
      <path d={arch(11)} fill="none" stroke="url(#sh-gold)" strokeWidth="1" />

      <g clipPath="url(#sh-clip)">
        {/* slow rays behind the halo */}
        <g className="inv-sh-rays" stroke="#f4b65b" strokeWidth="1.1" strokeLinecap="round" opacity="0.5">
          {rays.map((r, i) => (
            <line key={i} {...r} />
          ))}
        </g>
        <g className="inv-sh-ganesh">
          <Ganesh />
        </g>
        {/* the burst of light on tap */}
        <circle className="inv-sh-burst" cx="150" cy="236" r="70" fill="url(#sh-burst)" />
        {/* gold dust */}
        {dust.map((p, i) => (
          <circle key={i} className="inv-sh-spark" cx={p.x} cy={p.y} r={p.r} fill="#ffd98a" style={css({ "--dur": `${p.dur}s`, "--del": `${p.del}s`, "--dx": `${p.dx}px` })} />
        ))}
      </g>

      {/* hanging diyas */}
      <HangingDiya x={64} top={112} len={92} d={0} />
      <HangingDiya x={236} top={112} len={92} d={0.8} />
      <HangingDiya x={150} top={30} len={66} d={0.4} />

      {/* the plinth, the lotuses and the mantra */}
      <path d="M22 398 H278 V412 H22Z" fill="url(#sh-gold)" stroke={PLUM_LINE} strokeWidth="0.8" />
      <path d="M22 405 H278" stroke={PLUM_LINE} strokeWidth="0.6" strokeDasharray="2 3" />
      <Lotus x={150} y={398} s={1.35} id="sh-lotus" />
      <Lotus x={58} y={398} s={0.75} id="sh-lotus" />
      <Lotus x={242} y={398} s={0.75} id="sh-lotus" />
      <text className="inv-sh-mantra" x="150" y="432" textAnchor="middle" fontSize="17" fill="url(#sh-mantra)" lang="hi">
        ॥ श्री गणेशाय नमः ॥
      </text>
    </svg>
  );
}

/** A small lotus with a diya flame, for the top of the card. */
export function ShreeEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="25" fill="none" className="stroke-trim" strokeWidth="0.6" strokeDasharray="1.5 3" />
      {[-56, -28, 28, 56].map((a) => (
        <path key={a} d="M0 0 C-7 -5 -8 -15 0 -24 C8 -15 7 -5 0 0Z" transform={`translate(32 46) rotate(${a})`} className="fill-brand" opacity="0.8" />
      ))}
      <path d="M0 0 C-7 -5 -8 -17 0 -27 C8 -17 7 -5 0 0Z" transform="translate(32 46)" className="fill-brand" />
      <path d="M32 24 C27 19 29 13 32 8 C35 13 37 19 32 24Z" className="fill-trim" />
      <path d="M32 22 C30 19 31 16 32 14 C33 16 34 19 32 22Z" className="fill-surface" />
    </svg>
  );
}

/** A small diya between two rules. */
export function ShreeDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 14 H82 M118 14 H198" className="stroke-trim" strokeWidth="1" />
      <path d="M90 13 H110 C109 18 105 19 100 19 C95 19 91 18 90 13Z" className="fill-brand" />
      <path d="M100 12 C96 9 97 5 100 1.5 C103 5 104 9 100 12Z" className="fill-trim" />
      <circle cx="84" cy="14" r="1.6" className="fill-trim" />
      <circle cx="116" cy="14" r="1.6" className="fill-trim" />
    </svg>
  );
}
