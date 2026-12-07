/**
 * Raj Mahal (Royal Palace): a symmetrical palace gate at dusk. A central chhatri and two domed turrets crown a facade
 * of golden pillars and two jharokha windows; hanging lamps sway over a pair of carved doors under a "सादर आमंत्रण"
 * plaque. Tap and the doors swing slowly inward on an illuminated courtyard: a mandap with its sacred fire, Shri
 * Ganesh above it in a halo, string lights, the jharokha windows warming to amber and petals drifting down.
 * Geometry: viewBox 0 0 300 440; door opening x 70-230, y 178-404 (RM_OPENING). Doors hinge in CSS (.inv-rm-leaf);
 * all other motion is CSS (.inv-rm-*) keyed to `data-open`, so the artwork is static markup.
 */
import { RM_OPENING } from "../geometry";
import { css, n, rand } from "./util";

const GOLD = "#cda45e";
const GOLD_LIGHT = "#f1d792";
const DEEP = "#24130f";
const AMBER = "#e9ac50";
const CHAMP = "#f6e7cc";

/** A fluted golden pillar with a lotus capital and a stepped base. */
function Pillar({ x, y, h, w = 22 }: { x: number; y: number; h: number; w?: number }) {
  const l = x - w / 2;
  return (
    <g>
      <rect x={l} y={y + 10} width={w} height={h - 22} fill="url(#rm-pillar)" stroke={DEEP} strokeWidth="0.6" />
      {Array.from({ length: 3 }, (_, i) => (
        <line key={i} x1={l + 5.5 + i * 5.5} y1={y + 12} x2={l + 5.5 + i * 5.5} y2={y + h - 14} stroke={DEEP} strokeWidth="0.5" opacity="0.5" />
      ))}
      <path d={`M${l - 4} ${y + 10} Q${x} ${y - 2} ${l + w + 4} ${y + 10}Z`} fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
      <rect x={l - 5} y={y + 6} width={w + 10} height="5" rx="1.5" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
      <rect x={l - 4} y={y + h - 12} width={w + 8} height="7" rx="1.5" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
      <rect x={l - 7} y={y + h - 6} width={w + 14} height="6" rx="1.5" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
    </g>
  );
}

/** A jharokha: a projecting balcony window with a jali screen, corbels and a small dome. It warms to amber on tap. */
function Jharokha({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* dome and kalash */}
      <path d="M-17 0 Q-17 -22 0 -26 Q17 -22 17 0Z" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.7" />
      <path d="M0 -26 V-33" stroke={GOLD} strokeWidth="1.6" />
      <circle cx="0" cy="-34" r="2.2" fill={GOLD_LIGHT} />
      <rect x="-20" y="0" width="40" height="5" rx="1.5" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
      {/* the window */}
      <rect x="-16" y="5" width="32" height="40" fill={DEEP} stroke={GOLD} strokeWidth="1" />
      <path d="M-11 45 V19 Q-11 9 0 8 Q11 9 11 19 V45Z" className="inv-rm-window" fill="#7a3a10" stroke={GOLD_LIGHT} strokeWidth="0.8" />
      <g stroke={GOLD} strokeWidth="0.55" opacity="0.9">
        {[-6, 0, 6].map((dx) => <line key={dx} x1={dx} y1="10" x2={dx} y2="45" />)}
        {[18, 28, 38].map((dy) => <line key={dy} x1="-11" y1={dy} x2="11" y2={dy} />)}
      </g>
      {/* balcony floor on corbels */}
      <rect x="-21" y="45" width="42" height="5" rx="1.5" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
      <path d="M-14 50 q-2 9 -9 11 M14 50 q2 9 9 11 M-5 50 q0 7 -3 10 M5 50 q0 7 3 10" fill="none" stroke={GOLD} strokeWidth="1.8" strokeLinecap="round" />
    </g>
  );
}

/** A hanging brass lamp on a chain that sways from its top. */
function HangingLamp({ x, top, len, d }: { x: number; top: number; len: number; d: number }) {
  const y = top + len;
  return (
    <g className="inv-rm-sway" style={css({ transformOrigin: `${x}px ${top}px`, animationDelay: `${d}s` })}>
      <path d={`M${x} ${top} V${y - 12}`} stroke={GOLD} strokeWidth="1.1" strokeDasharray="2.2 1.3" />
      <circle className="inv-rm-lamp-glow" cx={x} cy={y} r="18" fill="url(#rm-lamp-glow)" style={css({ "--i": d * 3 })} />
      <path d={`M${x - 6} ${y - 12} H${x + 6} L${x + 8} ${y - 6} H${x - 8}Z`} fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.5" />
      <path d={`M${x - 8} ${y - 6} Q${x - 9} ${y + 6} ${x} ${y + 9} Q${x + 9} ${y + 6} ${x + 8} ${y - 6}Z`} fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.5" />
      <g className="inv-rm-flame" style={css({ "--i": d * 2.7, transformOrigin: `${x}px ${y - 1}px` })}>
        <path d={`M${x} ${y - 1} C${x - 4} ${y - 5} ${x - 2} ${y - 11} ${x} ${y - 15} C${x + 2} ${y - 11} ${x + 4} ${y - 5} ${x} ${y - 1}Z`} fill={AMBER} />
        <path d={`M${x} ${y - 2} C${x - 1.8} ${y - 5} ${x - 0.8} ${y - 8} ${x} ${y - 10} C${x + 0.8} ${y - 8} ${x + 1.8} ${y - 5} ${x} ${y - 2}Z`} fill="#fff6dc" />
      </g>
    </g>
  );
}

/** A small golden Ganesh in a halo, for the back of the courtyard. Centre x = 150, feet at y = 322. */
function MiniGanesh() {
  const G = "url(#rm-gold)";
  const L = { stroke: DEEP, strokeWidth: 0.7, strokeLinejoin: "round" as const };
  return (
    <g>
      <circle cx="150" cy="268" r="46" fill="url(#rm-halo)" />
      <circle cx="150" cy="268" r="46" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.2" />
      <circle cx="150" cy="268" r="41" fill="none" stroke={CHAMP} strokeWidth="0.5" strokeDasharray="1 3" />
      <ellipse cx="150" cy="320" rx="32" ry="8" fill={G} {...L} />
      <path d="M128 300 C124 318 134 322 150 322 C166 322 176 318 172 300 C168 286 160 280 150 280 C140 280 132 286 128 300Z" fill={G} {...L} />
      <path d="M126 312 Q150 326 174 312 L176 320 Q150 330 124 320Z" fill="#9a1f33" stroke={CHAMP} strokeWidth="0.5" />
      <path d="M170 294 C180 292 184 284 185 276" fill="none" stroke={DEEP} strokeWidth="8.4" strokeLinecap="round" />
      <path d="M170 294 C180 292 184 284 185 276" fill="none" stroke={G} strokeWidth="6.8" strokeLinecap="round" />
      <ellipse cx="185.5" cy="271" rx="5" ry="6" fill={G} {...L} />
      <path d="M130 294 C120 296 116 304 116 311" fill="none" stroke={DEEP} strokeWidth="8.4" strokeLinecap="round" />
      <path d="M130 294 C120 296 116 304 116 311" fill="none" stroke={G} strokeWidth="6.8" strokeLinecap="round" />
      <g transform="rotate(-10 134 262)"><ellipse cx="134" cy="262" rx="11" ry="15" fill={G} {...L} /></g>
      <g transform="rotate(10 166 262)"><ellipse cx="166" cy="262" rx="11" ry="15" fill={G} {...L} /></g>
      <ellipse cx="150" cy="263" rx="16" ry="17" fill={G} {...L} />
      <path d="M135 250 L137 232 L144 241 L150 226 L156 241 L163 232 L165 250Z" fill={G} {...L} />
      <circle cx="144" cy="260" r="1.3" fill={DEEP} />
      <circle cx="156" cy="260" r="1.3" fill={DEEP} />
      <path d="M150 268 C150 282 148 290 141 295 C134 299 132 291 138 289" fill="none" stroke={DEEP} strokeWidth="9" strokeLinecap="round" />
      <path d="M150 268 C150 282 148 290 141 295 C134 299 132 291 138 289" fill="none" stroke={G} strokeWidth="7" strokeLinecap="round" />
    </g>
  );
}

/** The mandap: four pillars under a gilded canopy, drapes, garlands and the sacred fire. */
function Mandap() {
  return (
    <g>
      {/* back pillars, then drapes, then front pillars */}
      {[124, 176].map((x) => <rect key={x} x={x - 2.5} y="338" width="5" height="46" fill="url(#rm-pillar)" opacity="0.75" />)}
      <path d="M110 336 Q150 356 190 336 L190 345 Q150 365 110 345Z" fill="#9a1f33" opacity="0.9" />
      {[106, 194].map((x) => (
        <g key={x}>
          <rect x={x - 3.6} y="330" width="7.2" height="62" fill="url(#rm-pillar)" stroke={DEEP} strokeWidth="0.5" />
          <rect x={x - 6} y="388" width="12" height="5" fill="url(#rm-gold)" />
          <path d={`M${x} 336 q${x < 150 ? 9 : -9} 12 ${x < 150 ? 3 : -3} 30`} fill="none" stroke={AMBER} strokeWidth="2.6" strokeDasharray="0.1 4.2" strokeLinecap="round" />
        </g>
      ))}
      {/* canopy */}
      <path d="M92 332 Q150 304 208 332 L200 336 Q150 316 100 336Z" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.7" />
      <path d="M150 312 V304" stroke={GOLD} strokeWidth="1.4" />
      <circle cx="150" cy="302" r="2.4" fill={GOLD_LIGHT} />
      <g stroke={AMBER} strokeWidth="1.4" strokeLinecap="round" opacity="0.9">
        {Array.from({ length: 11 }, (_, i) => {
          const x = 100 + i * 10;
          const y = 336 - Math.sin(((x - 92) / 116) * Math.PI) * 15 + 2;
          return <line key={i} x1={x} y1={n(y)} x2={x} y2={n(y + 5)} />;
        })}
      </g>
      {/* the sacred fire */}
      <ellipse cx="150" cy="384" rx="22" ry="5" fill={DEEP} stroke={GOLD} strokeWidth="0.8" />
      <rect x="128" y="372" width="44" height="12" rx="1.5" fill="#7a2a10" stroke={GOLD} strokeWidth="0.8" />
      <rect x="132" y="368" width="36" height="6" rx="1" fill={DEEP} />
      <circle className="inv-rm-fire-glow" cx="150" cy="364" r="26" fill="url(#rm-lamp-glow)" />
      <g className="inv-rm-flame inv-rm-fire" style={css({ "--i": 1, transformOrigin: "150px 370px" })}>
        <path d="M150 370 C140 360 144 348 150 338 C156 348 160 360 150 370Z" fill={AMBER} />
        <path d="M150 370 C145 363 147 355 150 349 C153 355 155 363 150 370Z" fill="#fff6dc" />
      </g>
    </g>
  );
}

/** One door leaf, drawn as the LEFT leaf (hinge on the left); mirrored in CSS for the right. */
function Leaf() {
  return (
    <svg viewBox="0 0 80 226" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id="rm-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2e0a12" />
          <stop offset="0.55" stopColor="#55141f" />
          <stop offset="1" stopColor="#3a0c15" />
        </linearGradient>
      </defs>
      <rect width="80" height="226" fill="url(#rm-wood)" />
      <rect x="3" y="3" width="74" height="220" fill="none" stroke={GOLD} strokeWidth="1.5" />
      <rect x="7" y="7" width="66" height="212" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.5" strokeDasharray="1.5 2.5" />
      {/* arched jali window */}
      <path d="M14 78 V40 Q14 18 40 15 Q66 18 66 40 V78Z" fill="#1c0508" stroke={GOLD} strokeWidth="1.1" />
      <g stroke={GOLD} strokeWidth="0.6" opacity="0.85">
        {Array.from({ length: 5 }, (_, i) => <line key={`a${i}`} x1={18 + i * 11} y1="20" x2={18 + i * 11 - 16} y2="78" />)}
        {Array.from({ length: 5 }, (_, i) => <line key={`b${i}`} x1={18 + i * 11 - 16} y1="20" x2={18 + i * 11} y2="78" />)}
      </g>
      {/* sun-lotus medallion */}
      <g transform="translate(40 120)">
        <circle r="23" fill="#2a070d" stroke={GOLD} strokeWidth="1.1" />
        <circle r="18" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.5" strokeDasharray="1.2 2.2" />
        {Array.from({ length: 12 }, (_, i) => (
          <path key={i} d="M0 -4 C4 -9 4 -14 0 -18 C-4 -14 -4 -9 0 -4Z" fill={GOLD} transform={`rotate(${i * 30})`} />
        ))}
        <circle r="4.4" fill={GOLD_LIGHT} />
      </g>
      {/* studded lower panels */}
      <rect x="13" y="158" width="54" height="54" rx="2" fill="#2a070d" stroke={GOLD} strokeWidth="1" />
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => <circle key={`${r}${c}`} cx={25 + c * 15} cy={170 + r * 15} r="2.8" fill={GOLD} stroke={GOLD_LIGHT} strokeWidth="0.5" />))}
      {/* a brass ring at the meeting edge */}
      <circle cx="72" cy="124" r="3.6" fill={GOLD} />
      <circle cx="72" cy="134" r="7" fill="none" stroke={GOLD} strokeWidth="2.2" />
      <rect x="77" y="0" width="3" height="226" fill="#000" opacity="0.3" />
    </svg>
  );
}

export function RajMahalGate() {
  const sparks = Array.from({ length: 16 }, (_, i) => ({ x: n(80 + rand(i, 1) * 140), y: n(196 + rand(i, 2) * 12), dur: n(3 + rand(i, 3) * 2), del: n(rand(i, 4) * 2) }));
  const bulbs = Array.from({ length: 13 }, (_, i) => ({ x: n(78 + i * 12), y: n(192 + Math.sin((i / 12) * Math.PI) * 12) }));
  const petals = Array.from({ length: 14 }, (_, i) => ({
    x: n(60 + rand(i, 7) * 180), dur: n(5 + rand(i, 8) * 4), del: n(rand(i, 9) * 4), r: n(rand(i, 10) * 360), c: i % 3,
  }));
  // marigolds strung along the arch above the doors
  const toran = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    return { x: n(70 + t * 160), y: n(178 + Math.sin(t * Math.PI) * 11), c: i % 3 };
  });
  const MARIGOLD = ["#e9ac50", "#f4c15f", "#d98a2a"];
  return (
    <>
      <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id="rm-gold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#8f6a24" />
            <stop offset="0.4" stopColor="#f1d792" />
            <stop offset="0.7" stopColor="#cda45e" />
            <stop offset="1" stopColor="#80591c" />
          </linearGradient>
          <linearGradient id="rm-pillar" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#85601f" />
            <stop offset="0.35" stopColor="#f1d792" />
            <stop offset="0.7" stopColor="#c19b52" />
            <stop offset="1" stopColor="#6e4d17" />
          </linearGradient>
          <linearGradient id="rm-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#51121f" />
            <stop offset="1" stopColor="#2e0a13" />
          </linearGradient>
          <radialGradient id="rm-court" cx="50%" cy="68%" r="75%">
            <stop offset="0" stopColor="#ffd98a" />
            <stop offset="0.35" stopColor="#e9ac50" />
            <stop offset="0.8" stopColor="#7a2c18" />
            <stop offset="1" stopColor="#2e0a13" />
          </radialGradient>
          <radialGradient id="rm-halo" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#fff1c4" stopOpacity="0.8" />
            <stop offset="0.7" stopColor="#e9ac50" stopOpacity="0.4" />
            <stop offset="1" stopColor="#e9ac50" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="rm-lamp-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#ffd98a" stopOpacity="0.8" />
            <stop offset="0.5" stopColor="#e9ac50" stopOpacity="0.25" />
            <stop offset="1" stopColor="#e9ac50" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="rm-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#8a4a1c" />
            <stop offset="1" stopColor="#3a1708" />
          </linearGradient>
          <clipPath id="rm-clip">
            <path d="M70 404 V190 Q70 178 82 178 H218 Q230 178 230 190 V404Z" />
          </clipPath>
        </defs>

        {/* roofline: the central chhatri, two turrets and the parapet */}
        <g>
          <rect x="22" y="100" width="256" height="8" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
          {Array.from({ length: 21 }, (_, i) => (
            <path key={i} d={`M${24 + i * 12} 100 V94 Q${24 + i * 12} 88 ${30 + i * 12} 88 Q${36 + i * 12} 88 ${36 + i * 12} 94 V100Z`} fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.5" />
          ))}
          {[60, 240].map((x) => (
            <g key={x}>
              <rect x={x - 14} y="78" width="28" height="12" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
              <path d={`M${x - 15} 78 Q${x - 15} 50 ${x} 44 Q${x + 15} 50 ${x + 15} 78Z`} fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.7" />
              <path d={`M${x} 44 V34`} stroke={GOLD} strokeWidth="1.6" />
              <circle cx={x} cy="32" r="2.4" fill={GOLD_LIGHT} />
            </g>
          ))}
          {/* central chhatri */}
          <rect x="116" y="76" width="68" height="12" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
          {[124, 150, 176].map((x) => <rect key={x} x={x - 3} y="56" width="6" height="22" fill="url(#rm-pillar)" stroke={DEEP} strokeWidth="0.4" />)}
          <path d="M120 56 Q150 44 180 56 L178 60 Q150 50 122 60Z" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
          <path d="M126 52 Q126 24 150 14 Q174 24 174 52Z" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.8" />
          <path d="M150 14 V4" stroke={GOLD} strokeWidth="1.8" />
          <path d="M146 6 L150 0 L154 6Z" fill={GOLD_LIGHT} />
          <path d="M138 52 Q138 34 150 28 Q162 34 162 52" fill="none" stroke={DEEP} strokeWidth="0.5" opacity="0.6" />
        </g>

        {/* the facade, its trim and the plaque */}
        <rect x="22" y="108" width="256" height="296" fill="url(#rm-wall)" stroke={GOLD} strokeWidth="1.4" />
        <rect x="28" y="114" width="244" height="284" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.5" strokeDasharray="1.5 3" />
        <Jharokha x={58} y={122} />
        <Jharokha x={242} y={122} />
        <rect x="96" y="114" width="108" height="34" rx="3" fill="#2a070d" stroke={GOLD} strokeWidth="1.2" />
        <rect x="100" y="118" width="100" height="26" rx="2" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.5" strokeDasharray="1.4 2.6" />
        <text className="inv-rm-plaque" x="150" y="137" textAnchor="middle" fontSize="15" fill="url(#rm-gold)" lang="hi">
          सादर आमंत्रण
        </text>
        {/* the courtyard behind the doors: drawn over the wall so the opening shows it */}
        <path d="M70 404 V190 Q70 178 82 178 H218 Q230 178 230 190 V404Z" fill="url(#rm-court)" />
        <g clipPath="url(#rm-clip)" className="inv-rm-court">
          {/* rear arcade */}
          <rect x="70" y="196" width="160" height="140" fill="#3a0f17" opacity="0.85" />
          {[0, 1, 2].map((i) => (
            <path key={i} d={`M${82 + i * 48} 336 V248 Q${82 + i * 48} 214 ${106 + i * 48} 214 Q${130 + i * 48} 214 ${130 + i * 48} 248 V336Z`} fill="#6a1c20" stroke={GOLD} strokeWidth="0.8" opacity="0.9" />
          ))}
          {[0, 1, 2].map((i) => (
            <path key={`g${i}`} d={`M${90 + i * 48} 336 V252 Q${90 + i * 48} 224 ${106 + i * 48} 224 Q${122 + i * 48} 224 ${122 + i * 48} 252 V336Z`} fill="#c9791f" opacity="0.5" />
          ))}
          {/* string lights */}
          <path d={`M70 192 Q150 214 230 192`} fill="none" stroke={GOLD} strokeWidth="0.6" />
          {bulbs.map((b, i) => (
            <circle key={i} className="inv-rm-bulb" cx={b.x} cy={b.y} r="1.7" fill="#fff1c4" style={css({ "--i": i })} />
          ))}
          <g transform="translate(0 -24) translate(150 268) scale(0.9) translate(-150 -268)">
            <g className="inv-rm-ganesh">
              <MiniGanesh />
            </g>
          </g>
          {/* the floor, with a rangoli */}
          <rect x="70" y="392" width="160" height="14" fill="url(#rm-floor)" />
          <ellipse cx="150" cy="396" rx="46" ry="6" fill="none" stroke={AMBER} strokeWidth="0.8" strokeDasharray="1.4 2.6" />
          <ellipse cx="150" cy="396" rx="30" ry="3.8" fill="none" stroke={CHAMP} strokeWidth="0.6" />
          <Mandap />
          {sparks.map((s, i) => (
            <circle key={i} className="inv-rm-spark" cx={s.x} cy={s.y + 120} r="1.1" fill="#ffd98a" style={css({ "--dur": `${s.dur}s`, "--del": `${s.del}s` })} />
          ))}
        </g>

        {/* cusped arch above the doors */}
        <path d="M66 404 V190 Q66 176 80 176 H220 Q234 176 234 190 V404 H230 V190 Q230 180 220 180 H80 Q70 180 70 190 V404Z" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
        <path d="M70 178 Q150 142 230 178" fill="none" stroke={GOLD_LIGHT} strokeWidth="1.4" />
        <path d="M70 178 Q150 148 230 178" fill="none" stroke={GOLD} strokeWidth="0.6" strokeDasharray="1.4 3" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <circle key={i} cx={n(92 + i * 19.3)} cy={n(168 - Math.sin(((92 + i * 19.3 - 70) / 160) * Math.PI) * 14 + 2)} r="2.3" fill={AMBER} stroke={DEEP} strokeWidth="0.4" />
        ))}

        {/* pillars either side of the gateway, and a plinth of three steps */}
        <Pillar x={44} y={156} h={248} w={22} />
        <Pillar x={256} y={156} h={248} w={22} />
        <rect x="30" y="404" width="240" height="9" fill="url(#rm-gold)" stroke={DEEP} strokeWidth="0.6" />
        <rect x="20" y="413" width="260" height="10" fill="#9a7a45" stroke={DEEP} strokeWidth="0.6" />
        <rect x="10" y="423" width="280" height="11" fill="#7a5f36" stroke={DEEP} strokeWidth="0.6" />
      </svg>

      {/* the doors: two leaves that swing inward from the hinges */}
      <span
        className="absolute"
        style={{
          left: `${RM_OPENING.left * 100}%`,
          top: `${RM_OPENING.top * 100}%`,
          width: `${RM_OPENING.width * 100}%`,
          height: `${RM_OPENING.height * 100}%`,
          transformStyle: "preserve-3d",
        }}
      >
        <span className="inv-rm-leaf inv-rm-leaf-l absolute inset-y-0 left-0 w-1/2 origin-left">
          <Leaf />
        </span>
        <span className="inv-rm-leaf inv-rm-leaf-r absolute inset-y-0 right-0 w-1/2 origin-right">
          <span className="block h-full w-full -scale-x-100">
            <Leaf />
          </span>
        </span>
      </span>

      {/* garlands, lamps and petals in front of everything */}
      <svg viewBox="0 0 300 440" className="pointer-events-none absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
        {toran.map((t, i) => (
          <g key={i}>
            <circle cx={t.x} cy={t.y} r="4.6" fill={MARIGOLD[t.c]} stroke="#a85a10" strokeOpacity="0.4" strokeWidth="0.6" />
            <circle cx={t.x} cy={t.y} r="1.8" fill="#fff1c2" opacity="0.55" />
          </g>
        ))}
        <HangingLamp x={104} top={178} len={34} d={0} />
        <HangingLamp x={196} top={178} len={34} d={0.9} />
        <HangingLamp x={150} top={150} len={26} d={0.45} />
        {petals.map((p, i) => (
          <g key={i} transform={`translate(${p.x} 150) rotate(${p.r})`}>
            <path
              className="inv-rm-petal"
              d="M0 0 C-4 -4 -3 -9 0 -12 C3 -9 4 -4 0 0Z"
              fill={["#e9ac50", "#f6e7cc", "#c9453a"][p.c]}
              style={css({ "--dur": `${p.dur}s`, "--del": `${p.del}s` })}
            />
          </g>
        ))}
      </svg>
    </>
  );
}

/** A small palace arch with a dome, for the top of the card. */
export function RajMahalEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <circle cx="32" cy="32" r="25" fill="none" className="stroke-trim" strokeWidth="0.6" strokeDasharray="1.5 3" />
      <path d="M32 9 V13" className="stroke-trim" strokeWidth="1.6" />
      <path d="M22 26 Q22 14 32 12 Q42 14 42 26Z" className="fill-trim" />
      <rect x="20" y="26" width="24" height="3.5" rx="1" className="fill-brand" />
      <path d="M22 51 V38 Q22 31 32 31 Q42 31 42 38 V51Z" className="fill-brand" />
      <path d="M27 51 V40 Q27 35.5 32 35.5 Q37 35.5 37 40 V51Z" className="fill-surface" />
      <rect x="14" y="51" width="36" height="3" rx="1" className="fill-trim" />
      <rect x="15" y="31" width="5" height="20" rx="1" className="fill-trim" opacity="0.8" />
      <rect x="44" y="31" width="5" height="20" rx="1" className="fill-trim" opacity="0.8" />
    </svg>
  );
}

/** A tiny palace arcade between two rules. */
export function RajMahalDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 14 H78 M122 14 H198" className="stroke-trim" strokeWidth="1" />
      <path d="M84 15 V10 Q84 6 88 6 Q92 6 92 10 V15 M92 15 V10 Q92 4 100 2 Q108 4 108 10 V15 M108 15 V10 Q108 6 112 6 Q116 6 116 10 V15" fill="none" className="stroke-brand" strokeWidth="1.3" />
      <path d="M100 2 V0" className="stroke-trim" strokeWidth="1.2" />
      <path d="M82 15 H118" className="stroke-trim" strokeWidth="1.2" />
    </svg>
  );
}
