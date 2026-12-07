/**
 * Saubhagya: a carved Newar gate. Two tiers of tiled roof with brass bells sit over a carved wooden lintel and posts;
 * the opening is hung with marigold garlands and a brass kalash of flowers stands at each side. The red doors are
 * closed at first; on tap they swing open on a sanctum where Shri Ganesh sits in a halo of marigolds, lit from behind.
 * Geometry: viewBox 0 0 300 440; door opening x 66-234, y 150-404 (SB_OPENING). Doors hinge in CSS (.inv-sb-leaf).
 */
import { SB_OPENING } from "../geometry";
import { css, n } from "./util";


const MARIGOLD = ["#f08c1a", "#f7b733", "#e8a317"];
const WOOD = "#3b1a0d";
const WOOD_LIGHT = "#5a2a14";
const GOLD = "#d9a62e";
const GOLD_LIGHT = "#f6d77a";

/** Marigold flowers strung along a quadratic curve. */
function Garland({ from, via, to, count, r = 6 }: { from: [number, number]; via: [number, number]; to: [number, number]; count: number; r?: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const x = (1 - t) * (1 - t) * from[0] + 2 * (1 - t) * t * via[0] + t * t * to[0];
        const y = (1 - t) * (1 - t) * from[1] + 2 * (1 - t) * t * via[1] + t * t * to[1];
        return (
          <g key={i}>
            <circle cx={n(x)} cy={n(y)} r={r} fill={MARIGOLD[i % 3]} stroke="#b9560f" strokeOpacity="0.35" strokeWidth="0.7" />
            <circle cx={n(x)} cy={n(y)} r={n(r * 0.4)} fill="#fff1c2" opacity="0.5" />
          </g>
        );
      })}
    </>
  );
}

function Kalash({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-13 30 L13 30 L11 20 L-11 20Z" fill="url(#sb-brass)" />
      <path d="M-14 20 C-20 6 -16 -8 -6 -12 L6 -12 C16 -8 20 6 14 20Z" fill="url(#sb-brass)" />
      <path d="M-15 8 H15" stroke="#a3141c" strokeWidth="2.4" />
      <rect x="-7" y="-18" width="14" height="7" rx="2" fill="url(#sb-brass)" />
      <ellipse cx="0" cy="-18" rx="10" ry="3" fill={GOLD_LIGHT} />
      {[-8, -3, 3, 8].map((dx, i) => (
        <path key={dx} d={`M${dx} -18 q${dx / 2} -12 ${dx * 1.4} -20`} stroke="#3f7d3a" strokeWidth="2" fill="none" opacity={i % 2 ? 0.8 : 1} />
      ))}
      {[[-9, -34], [0, -40], [9, -34], [-4, -28], [5, -27]].map(([cx, cy], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="6.5" fill={MARIGOLD[i % 3]} />
          <circle cx={cx} cy={cy} r="2.6" fill="#fff1c2" opacity="0.6" />
        </g>
      ))}
    </g>
  );
}

function Bell({ x, y, d }: { x: number; y: number; d: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="inv-sb-bell" style={{ animationDelay: `${d}s` }}>
        <path d="M0 0 V6" stroke={GOLD} strokeWidth="1.2" />
        <path d="M-5 16 C-5 8 -3 6 0 6 C3 6 5 8 5 16Z" fill="url(#sb-brass)" />
        <circle cx="0" cy="17.5" r="1.8" fill={GOLD_LIGHT} />
      </g>
    </g>
  );
}

/** Shri Ganesh seated on a lotus in a halo of marigolds, drawn at the centre of the sanctum. */
function Ganesh() {
  return (
    <g>
      {/* the halo (prabha) and the marigolds round it */}
      <path d="M92 404 V252 C92 186 118 160 150 160 C182 160 208 186 208 252 V404Z" fill="#7a1020" stroke={GOLD} strokeWidth="3" />
      <path d="M100 404 V254 C100 194 122 170 150 170 C178 170 200 194 200 254 V404Z" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.8" strokeDasharray="2 3" opacity="0.8" />
      <g className="inv-sb-rays" stroke={GOLD_LIGHT} strokeWidth="1.2" strokeLinecap="round" opacity="0.7">
        {Array.from({ length: 14 }, (_, i) => {
          const a = Math.PI + ((i + 0.5) / 14) * Math.PI;
          return <line key={i} x1={n(150 + Math.cos(a) * 62)} y1={n(280 + Math.sin(a) * 62)} x2={n(150 + Math.cos(a) * 84)} y2={n(280 + Math.sin(a) * 84)} />;
        })}
      </g>
      <Garland from={[88, 300]} via={[84, 150]} to={[150, 154]} count={11} r={5} />
      <Garland from={[212, 300]} via={[216, 150]} to={[150, 154]} count={11} r={5} />

      {/* lotus seat */}
      {[-70, -46, -22, 0, 22, 46, 70].map((a, i) => (
        <path key={a} d="M0 0 C-9 -6 -10 -18 0 -28 C10 -18 9 -6 0 0Z" transform={`translate(150 400) rotate(${a})`} fill={i % 2 ? "#f4a7bd" : "#f7c3d2"} stroke="#d8648a" strokeWidth="0.6" />
      ))}
      <ellipse cx="150" cy="398" rx="46" ry="6" fill="#e8b948" />

      {/* body, dhoti and ornaments */}
      <ellipse cx="150" cy="338" rx="40" ry="44" fill="#f08a24" />
      <path d="M110 366 Q150 392 190 366 L194 392 Q150 406 106 392Z" fill="#f2c230" stroke="#c98f12" strokeWidth="0.8" />
      <path d="M118 306 Q150 330 182 306" fill="none" stroke={GOLD_LIGHT} strokeWidth="2.4" strokeDasharray="1 4" strokeLinecap="round" />
      <path d="M126 316 Q150 340 174 316" fill="none" stroke="#c0392b" strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" />

      {/* arms: the right raised in blessing, the left holding a bowl of modak */}
      <path d="M184 304 C198 296 204 280 206 264" fill="none" stroke="#f08a24" strokeWidth="13" strokeLinecap="round" />
      <circle cx="207" cy="256" r="9" fill="#f4a04a" />
      <circle cx="207" cy="256" r="3.6" fill="#c0392b" />
      <path d="M116 308 C100 316 94 328 94 336" fill="none" stroke="#f08a24" strokeWidth="13" strokeLinecap="round" />
      <ellipse cx="92" cy="342" rx="15" ry="7" fill="url(#sb-brass)" />
      {[[-6, 334], [2, 331], [9, 335]].map(([dx, cy], i) => (
        <path key={i} d={`M${92 + dx} ${cy + 4} q-5 -9 0 -9 q5 0 0 9Z`} fill="#ffd36b" stroke="#c98f12" strokeWidth="0.5" />
      ))}

      {/* head: big ears, crown, face and the curling trunk */}
      <g transform="rotate(-10 116 264)">
        <ellipse cx="116" cy="264" rx="20" ry="29" fill="#f4a04a" stroke="#c9661a" strokeWidth="1" />
        <ellipse cx="117" cy="264" rx="11" ry="20" fill="#f6b9a0" />
      </g>
      <g transform="rotate(10 184 264)">
        <ellipse cx="184" cy="264" rx="20" ry="29" fill="#f4a04a" stroke="#c9661a" strokeWidth="1" />
        <ellipse cx="183" cy="264" rx="11" ry="20" fill="#f6b9a0" />
      </g>
      <ellipse cx="150" cy="260" rx="31" ry="33" fill="#f08a24" />
      <path d="M126 236 L131 206 L141 222 L150 192 L159 222 L169 206 L174 236Z" fill="url(#sb-brass)" stroke="#a8761a" strokeWidth="0.8" />
      <rect x="124" y="232" width="52" height="8" rx="2" fill="url(#sb-brass)" />
      {[[150, 200, "#d63b2f"], [138, 224, "#2e9b57"], [162, 224, "#2f6bd1"]].map(([cx, cy, f], i) => (
        <circle key={i} cx={cx as number} cy={cy as number} r="3.2" fill={f as string} stroke="#fff3c4" strokeWidth="0.6" />
      ))}
      <path d="M142 246 Q150 256 158 246" fill="none" stroke={GOLD_LIGHT} strokeWidth="2" />
      <circle cx="150" cy="250" r="2.6" fill="#c0392b" />
      <ellipse cx="139" cy="258" rx="4" ry="2.6" fill="#fff" />
      <ellipse cx="161" cy="258" rx="4" ry="2.6" fill="#fff" />
      <circle cx="139" cy="258" r="1.7" fill="#2a1408" />
      <circle cx="161" cy="258" r="1.7" fill="#2a1408" />
      <path d="M133 251 Q139 247 145 251 M155 251 Q161 247 167 251" fill="none" stroke="#7a3a0a" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M150 268 C150 292 148 308 134 314 C120 320 117 304 128 303" fill="none" stroke="#c9661a" strokeWidth="15" strokeLinecap="round" />
      <path d="M150 268 C150 292 148 308 134 314 C120 320 117 304 128 303" fill="none" stroke="#f08a24" strokeWidth="12" strokeLinecap="round" />
      <path d="M166 280 Q180 294 173 310" fill="none" stroke="#fff7e6" strokeWidth="5" strokeLinecap="round" />
      <path d="M134 282 q-8 8 -4 16" fill="none" stroke="#fff7e6" strokeWidth="4" strokeLinecap="round" />
    </g>
  );
}

/** The carved gate, the sanctum behind the doors, and everything that stays put. Positions: see SB_OPENING. */
export function SaubhagyaFrame() {
  return (
    <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="sb-brass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a5f12" />
          <stop offset="0.4" stopColor="#f6d77a" />
          <stop offset="1" stopColor="#a8761a" />
        </linearGradient>
        <radialGradient id="sb-glow" cx="50%" cy="60%" r="70%">
          <stop offset="0" stopColor="#fff1c2" />
          <stop offset="0.5" stopColor="#f7b13a" />
          <stop offset="1" stopColor="#8a1a12" />
        </radialGradient>
        <linearGradient id="sb-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2c1208" />
          <stop offset="0.5" stopColor={WOOD_LIGHT} />
          <stop offset="1" stopColor="#2c1208" />
        </linearGradient>
        <linearGradient id="sb-tile" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b5502a" />
          <stop offset="1" stopColor="#7a2c14" />
        </linearGradient>
        <clipPath id="sb-clip">
          <rect x="66" y="150" width="168" height="254" />
        </clipPath>
      </defs>

      {/* the lit sanctum and Ganesh */}
      <rect x="66" y="150" width="168" height="254" fill="url(#sb-glow)" />
      <g clipPath="url(#sb-clip)" className="inv-sb-ganesh">
        <Ganesh />
      </g>

      {/* two tiers of tiled roof */}
      <path d="M150 4 V30" stroke={GOLD} strokeWidth="2.4" />
      <circle cx="150" cy="8" r="5" fill="url(#sb-brass)" />
      <path d="M92 58 L108 30 L192 30 L208 58Z" fill="url(#sb-tile)" stroke={GOLD} strokeWidth="1.2" />
      <path d="M52 108 L74 76 L226 76 L248 108Z" fill="url(#sb-tile)" stroke={GOLD} strokeWidth="1.2" />
      <g stroke="#e0a070" strokeWidth="0.7" opacity="0.55">
        {Array.from({ length: 9 }, (_, i) => <line key={`a${i}`} x1={116 + i * 8.5} y1="30" x2={106 + i * 9.8} y2="58" />)}
        {Array.from({ length: 13 }, (_, i) => <line key={`b${i}`} x1={82 + i * 12} y1="76" x2={66 + i * 14.3} y2="108" />)}
      </g>
      <path d="M92 58 H208 M52 108 H248" stroke={GOLD_LIGHT} strokeWidth="2" />

      {/* carved wooden bands, lintel and posts */}
      <rect x="84" y="58" width="132" height="18" fill="url(#sb-wood)" stroke={GOLD} strokeWidth="1" />
      {[100, 125, 150, 175, 200].map((x) => (
        <circle key={x} cx={x} cy="67" r="4.6" fill="none" stroke={GOLD_LIGHT} strokeWidth="1" />
      ))}
      <rect x="30" y="108" width="240" height="42" fill="url(#sb-wood)" stroke={GOLD} strokeWidth="1.2" />
      {Array.from({ length: 15 }, (_, i) => (
        <path key={i} d={`M${34 + i * 15.8} 138 a7.9 8 0 0 1 15.8 0`} fill="none" stroke={GOLD_LIGHT} strokeWidth="1" />
      ))}
      <g transform="translate(150 122)">
        <circle r="12" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.2" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M0 -3 C3 -6 3 -9 0 -11 C-3 -9 -3 -6 0 -3Z" transform={`rotate(${i * 45})`} fill={GOLD} />
        ))}
        <circle r="2.4" fill={GOLD_LIGHT} />
      </g>
      {[42, 258].map((x) => (
        <g key={x}>
          <path d="M-0 0" />
          <rect x={x - 12} y="150" width="24" height="258" fill="url(#sb-wood)" stroke={GOLD} strokeWidth="1" />
          {Array.from({ length: 10 }, (_, i) => {
            const y = 168 + i * 24;
            return (
              <g key={i} stroke={GOLD_LIGHT} strokeWidth="0.9" fill="none">
                <path d={`M${x} ${y - 9} L${x + 7} ${y} L${x} ${y + 9} L${x - 7} ${y}Z`} />
                <circle cx={x} cy={y} r="2" fill={GOLD} stroke="none" />
              </g>
            );
          })}
        </g>
      ))}
      <rect x="62" y="150" width="4" height="254" fill={WOOD} />
      <rect x="234" y="150" width="4" height="254" fill={WOOD} />
      <rect x="22" y="404" width="256" height="14" rx="2" fill="#8a6a4c" />
      <rect x="14" y="418" width="272" height="12" rx="2" fill="#6d5139" />

      {/* brass bells at the eaves */}
      <Bell x={56} y={108} d={0} />
      <Bell x={244} y={108} d={0.6} />
      <Bell x={110} y={58} d={0.3} />
      <Bell x={190} y={58} d={0.9} />
    </svg>
  );
}

/** One door leaf, drawn as the LEFT leaf (hinge on the left); mirrored in CSS for the right. */
export function SaubhagyaLeaf() {
  return (
    <svg viewBox="0 0 94 286" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="sb-lac" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6e0c12" />
          <stop offset="0.55" stopColor="#a3141c" />
          <stop offset="1" stopColor="#85101a" />
        </linearGradient>
      </defs>
      <rect width="94" height="286" fill="url(#sb-lac)" />
      <rect x="4" y="4" width="86" height="278" fill="none" stroke={GOLD} strokeWidth="1.6" />
      {/* a column of carved diamonds along the hinge edge */}
      {Array.from({ length: 11 }, (_, i) => (
        <path key={i} d={`M10 ${22 + i * 24} l4 5 l-4 5 l-4 -5Z`} fill={GOLD} opacity="0.8" />
      ))}
      {/* carved window (jali) */}
      <path d="M22 98 V44 Q22 22 50 20 Q78 22 78 44 V98Z" fill="#3e060a" stroke={GOLD} strokeWidth="1.2" />
      <g stroke={GOLD} strokeWidth="0.8" opacity="0.85">
        {Array.from({ length: 6 }, (_, i) => <line key={`a${i}`} x1={26 + i * 9} y1="24" x2={26 + i * 9 - 20} y2="98" />)}
        {Array.from({ length: 6 }, (_, i) => <line key={`b${i}`} x1={26 + i * 9 - 20} y1="24" x2={26 + i * 9} y2="98" />)}
      </g>
      {/* lotus medallion */}
      <g transform="translate(50 150)">
        <circle r="27" fill="#4a0a0e" stroke={GOLD} strokeWidth="1.2" />
        <circle r="21" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.6" strokeDasharray="1.5 2.5" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M0 -5 C5 -11 5 -17 0 -21 C-5 -17 -5 -11 0 -5Z" fill={GOLD} transform={`rotate(${i * 30})`} />
        ))}
        <circle r="5" fill={GOLD_LIGHT} />
      </g>
      {/* studded lower panel */}
      <rect x="16" y="198" width="66" height="74" rx="3" fill="#4a0a0e" stroke={GOLD} strokeWidth="1.2" />
      {[0, 1, 2].map((r) => [0, 1].map((c) => <circle key={`${r}${c}`} cx={34 + c * 30} cy={218 + r * 21} r="3.4" fill={GOLD} stroke={GOLD_LIGHT} strokeWidth="0.6" />))}
      {/* brass ring */}
      <circle cx="82" cy="150" r="5" fill={GOLD} />
      <circle cx="82" cy="165" r="9" fill="none" stroke={GOLD} strokeWidth="2.6" />
      <rect x="90" y="0" width="4" height="286" fill="#000" opacity="0.28" />
    </svg>
  );
}

/** Garlands, side kalash and falling strings: drawn over the doors so the doors open beneath them. */
export function SaubhagyaDressing() {
  return (
    <svg viewBox="0 0 300 440" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      {/* the toran across the opening, with strings hanging from it */}
      <g className="inv-sb-garland">
        <Garland from={[66, 152]} via={[150, 188]} to={[234, 152]} count={17} r={6.5} />
        {[0, 1, 2, 3, 4, 5, 6].map((k) => {
          const t = (k + 1) / 8;
          const x = n((1 - t) * (1 - t) * 66 + 2 * (1 - t) * t * 150 + t * t * 234);
          const y = n((1 - t) * (1 - t) * 152 + 2 * (1 - t) * t * 188 + t * t * 152);
          return (
            <g key={k} className="inv-sb-string" style={css({ "--i": k, transformOrigin: `${x}px ${y}px` })}>
              {Array.from({ length: k % 2 ? 3 : 4 }, (_, j) => <circle key={j} cx={x} cy={y + 9 + j * 10} r="4.6" fill={MARIGOLD[(j + k) % 3]} />)}
            </g>
          );
        })}
      </g>
      {/* garlands down the posts */}
      {[42, 258].map((x) => (
        <g key={x}>
          <Garland from={[x, 152]} via={[x + (x < 150 ? 12 : -12), 270]} to={[x, 394]} count={15} r={5.5} />
        </g>
      ))}
      {/* a brass kalash of flowers on each side */}
      <Kalash x={22} y={376} />
      <Kalash x={278} y={376} />
    </svg>
  );
}

export function SaubhagyaGate() {
  return (
    <>
      <SaubhagyaFrame />
      <span
        className="absolute"
        style={{
          left: `${SB_OPENING.left * 100}%`,
          top: `${SB_OPENING.top * 100}%`,
          width: `${SB_OPENING.width * 100}%`,
          height: `${SB_OPENING.height * 100}%`,
          transformStyle: "preserve-3d",
        }}
      >
        <span className="inv-sb-leaf inv-sb-leaf-l absolute inset-y-0 left-0 w-1/2 origin-left">
          <SaubhagyaLeaf />
        </span>
        <span className="inv-sb-leaf inv-sb-leaf-r absolute inset-y-0 right-0 w-1/2 origin-right">
          <span className="block h-full w-full -scale-x-100">
            <SaubhagyaLeaf />
          </span>
        </span>
      </span>
      <SaubhagyaDressing />
    </>
  );
}

/** A small Ganesh head for the top of the card: ears, crown, curling trunk. */
export function SaubhagyaEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <ellipse cx="19" cy="34" rx="8" ry="11" className="fill-trim" opacity="0.75" />
      <ellipse cx="45" cy="34" rx="8" ry="11" className="fill-trim" opacity="0.75" />
      <ellipse cx="32" cy="33" rx="12" ry="13" className="fill-brand" />
      <path d="M22 24 L24 13 L28 19 L32 10 L36 19 L40 13 L42 24Z" className="fill-trim" />
      <path d="M32 40 C32 49 31 53 26 55 C21 57 21 51 25 51" fill="none" className="stroke-brand" strokeWidth="4.6" strokeLinecap="round" />
      <circle cx="28" cy="32" r="1.4" className="fill-surface" />
      <circle cx="36" cy="32" r="1.4" className="fill-surface" />
      <path d="M29 26 Q32 29 35 26" fill="none" className="stroke-surface" strokeWidth="1.2" />
    </svg>
  );
}

/** A two-tier Newar roof between two rules. */
export function SaubhagyaDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 14 H80 M120 14 H198" className="stroke-trim" strokeWidth="1" />
      <path d="M88 15 L92 10 H108 L112 15Z" className="fill-brand" />
      <path d="M93 10 L96 6 H104 L107 10Z" className="fill-trim" />
      <path d="M100 6 V2" className="stroke-trim" strokeWidth="1.2" />
      <circle cx="100" cy="1.8" r="1.4" className="fill-brand" />
    </svg>
  );
}
