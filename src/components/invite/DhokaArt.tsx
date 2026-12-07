/**
 * Original artwork for the "Dhoka" invitation design: a carved wooden door frame with a domed crown,
 * lacquered red door leaves with brass rings, a toran of mango leaves and marigolds, and two lit kalash.
 * Pure SVG, no hooks, so it renders on the server. Pass a unique `uid` when a page shows it twice.
 *
 * Geometry (viewBox 0 0 300 440): the door opening is x 56–244, y 118–404.
 * DhokaGate positions the two leaves over that opening (see OPENING in geometry.ts).
 */

/** Rounds coordinates so server and browser render identical attribute strings. */
const n = (v: number) => Math.round(v * 100) / 100;

const WOOD = "#4a1d0d";
const WOOD_LIGHT = "#6b2f16";
const GOLD = "#d4a537";
const GOLD_LIGHT = "#f3d98b";
const LACQUER = "#a3221a";
const LACQUER_DARK = "#7a150f";

/** Frame, crown, threshold and the warm light behind the doors. */
export function DhokaFrame({ uid }: { uid: string }) {
  const glow = `${uid}-glow`;
  const crown = `${uid}-crown`;
  return (
    <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <radialGradient id={glow} cx="50%" cy="55%" r="65%">
          <stop offset="0%" stopColor="#fff4cf" />
          <stop offset="45%" stopColor="#f6c35c" />
          <stop offset="100%" stopColor="#b8321f" />
        </radialGradient>
        <linearGradient id={crown} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8f1b13" />
          <stop offset="100%" stopColor="#5e110c" />
        </linearGradient>
      </defs>

      {/* light behind the doors */}
      <rect x="56" y="118" width="188" height="286" fill={`url(#${glow})`} />
      <g opacity="0.35" stroke="#fff" strokeWidth="1" fill="none">
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <path key={i} d={`M150 262 Q${n(150 + Math.cos(a) * 30)} ${n(262 + Math.sin(a) * 30)} ${n(150 + Math.cos(a) * 60)} ${n(262 + Math.sin(a) * 60)}`} />;
        })}
        <circle cx="150" cy="262" r="22" />
        <circle cx="150" cy="262" r="64" />
      </g>

      {/* domed crown */}
      <path d="M14 108 Q16 46 86 34 Q120 4 150 4 Q180 4 214 34 Q284 46 286 108 Z" fill={WOOD} stroke={GOLD} strokeWidth="2" />
      <path d="M34 104 Q38 58 94 48 Q124 20 150 20 Q176 20 206 48 Q262 58 266 104 Z" fill={`url(#${crown})`} stroke={GOLD} strokeWidth="1.2" />
      {/* carved rays in the crown */}
      <g stroke={GOLD} strokeWidth="1" opacity="0.7">
        {Array.from({ length: 15 }, (_, i) => {
          const a = Math.PI + (i + 1) * (Math.PI / 16);
          return <line key={i} x1={n(150 + Math.cos(a) * 40)} y1={n(102 + Math.sin(a) * 40)} x2={n(150 + Math.cos(a) * 74)} y2={n(102 + Math.sin(a) * 66)} />;
        })}
      </g>
      {/* scalloped edge under the crown */}
      <g fill={WOOD} stroke={GOLD} strokeWidth="1">
        {Array.from({ length: 13 }, (_, i) => (
          <path key={i} d={`M${n(40 + i * 17.7)} 104 a8.85 8 0 0 0 17.7 0`} />
        ))}
      </g>
      {/* kalash emblem at the apex */}
      <g transform="translate(150 70)">
        <ellipse cx="0" cy="8" rx="13" ry="11" fill={GOLD} />
        <rect x="-6" y="-6" width="12" height="5" rx="1" fill={GOLD} />
        <path d="M-14 -6 Q-8 -20 0 -8 Q8 -20 14 -6" fill="#3f7d3a" />
        <circle cx="0" cy="-12" r="5" fill="#b8742a" />
        <path d="M-9 8 h18" stroke={LACQUER_DARK} strokeWidth="1.5" />
        <circle cx="0" cy="14" r="2.2" fill={LACQUER_DARK} />
      </g>

      {/* posts and lintel */}
      <path d="M20 104 H280 V410 H244 V118 H56 V410 H20 Z" fill={WOOD} stroke={GOLD} strokeWidth="1.5" />
      <rect x="20" y="104" width="260" height="14" fill={WOOD_LIGHT} stroke={GOLD} strokeWidth="1" />
      <g fill={GOLD} opacity="0.85">
        {Array.from({ length: 26 }, (_, i) => (
          <rect key={i} x={n(24 + i * 9.9)} y="108" width="5" height="6" rx="1" />
        ))}
      </g>
      {/* carved diamonds down each post */}
      {[38, 262].map((x) => (
        <g key={x} stroke={GOLD} strokeWidth="1" fill="none">
          <line x1={x - 12} y1="124" x2={x - 12} y2="404" opacity="0.6" />
          <line x1={x + 12} y1="124" x2={x + 12} y2="404" opacity="0.6" />
          {Array.from({ length: 11 }, (_, i) => {
            const y = 136 + i * 25;
            return (
              <g key={i}>
                <path d={`M${x} ${y - 10} L${x + 8} ${y} L${x} ${y + 10} L${x - 8} ${y} Z`} />
                <circle cx={x} cy={y} r="2" fill={GOLD} stroke="none" />
              </g>
            );
          })}
        </g>
      ))}
      {/* beading round the opening */}
      <rect x="53" y="115" width="194" height="292" fill="none" stroke={GOLD} strokeWidth="1.2" />
      <rect x="50" y="112" width="200" height="298" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.6" opacity="0.6" />

      {/* threshold */}
      <rect x="8" y="404" width="284" height="16" rx="2" fill="#8a6a4c" />
      <rect x="0" y="420" width="300" height="14" rx="2" fill="#6d5139" />
      <path d="M8 404 H292" stroke="#b39373" strokeWidth="1.5" />
    </svg>
  );
}

/** One door leaf, drawn as the LEFT leaf (hinge on the left). Mirror it with CSS for the right leaf. */
export function DhokaLeaf({ uid }: { uid: string }) {
  const g = `${uid}-lac`;
  const lat = `${uid}-lat`;
  return (
    <svg viewBox="0 0 94 286" preserveAspectRatio="none" className="h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={g} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={LACQUER_DARK} />
          <stop offset="55%" stopColor={LACQUER} />
          <stop offset="100%" stopColor="#8e1b14" />
        </linearGradient>
        <pattern id={lat} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M0 0 V10 M0 0 H10" stroke={GOLD} strokeWidth="1.2" />
        </pattern>
      </defs>
      <rect x="0" y="0" width="94" height="286" fill={`url(#${g})`} />
      <rect x="4" y="4" width="86" height="278" fill="none" stroke={GOLD} strokeWidth="1.5" />
      <rect x="8" y="8" width="78" height="270" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.5" opacity="0.5" />

      {/* top: lattice under a little arch */}
      <path d="M14 96 V36 Q14 16 47 14 Q80 16 80 36 V96 Z" fill={LACQUER_DARK} stroke={GOLD} strokeWidth="1.2" />
      <path d="M18 92 V38 Q18 20 47 18 Q76 20 76 38 V92 Z" fill={`url(#${lat})`} opacity="0.9" />

      {/* middle: lotus medallion */}
      <rect x="14" y="106" width="66" height="84" rx="4" fill={LACQUER_DARK} stroke={GOLD} strokeWidth="1.2" />
      <g transform="translate(47 148)">
        <circle r="24" fill="none" stroke={GOLD} strokeWidth="1" />
        <circle r="18" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.6" opacity="0.7" />
        {Array.from({ length: 8 }, (_, i) => (
          <path key={i} d="M0 -4 Q6 -12 0 -20 Q-6 -12 0 -4" fill={GOLD} transform={`rotate(${i * 45})`} />
        ))}
        <circle r="4" fill={GOLD_LIGHT} />
      </g>

      {/* bottom: studded panel */}
      <rect x="14" y="200" width="66" height="72" rx="4" fill={LACQUER_DARK} stroke={GOLD} strokeWidth="1.2" />
      {[0, 1, 2].map((r) =>
        [0, 1].map((c) => <circle key={`${r}${c}`} cx={32 + c * 30} cy={216 + r * 20} r="3.2" fill={GOLD} stroke={GOLD_LIGHT} strokeWidth="0.6" />),
      )}

      {/* brass ring knocker near the meeting edge */}
      <circle cx="80" cy="146" r="5" fill={GOLD} />
      <circle cx="80" cy="160" r="9" fill="none" stroke={GOLD} strokeWidth="2.6" />
      <circle cx="80" cy="160" r="9" fill="none" stroke={GOLD_LIGHT} strokeWidth="0.8" />

      {/* meeting edge shadow */}
      <rect x="90" y="0" width="4" height="286" fill="#000" opacity="0.25" />
    </svg>
  );
}

/** Toran, side garlands and kalash: drawn above the doors so the doors open beneath them. */
export function DhokaDressing({ uid, flicker = true }: { uid: string; flicker?: boolean }) {
  const brass = `${uid}-brass`;
  // toran along a gentle curve across the top of the opening
  const toran = Array.from({ length: 15 }, (_, i) => {
    const t = i / 14;
    const x = n(58 + t * 184);
    const y = n(120 + Math.sin(t * Math.PI) * 6);
    return { x, y, leaf: i % 2 === 0 };
  });
  return (
    <svg viewBox="0 0 300 440" className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <linearGradient id={brass} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#8a5f12" />
          <stop offset="40%" stopColor="#f1cd6b" />
          <stop offset="100%" stopColor="#a8761a" />
        </linearGradient>
      </defs>

      <path d="M56 120 Q150 132 244 120" fill="none" stroke="#5b3a12" strokeWidth="1.2" />
      {toran.map((p, i) =>
        p.leaf ? (
          <path key={i} d={`M${p.x} ${p.y} q-6 12 0 26 q6 -14 0 -26`} fill="#3f7d3a" stroke="#2c5a28" strokeWidth="0.6" />
        ) : (
          <g key={i}>
            <circle cx={p.x} cy={p.y + 5} r="6.5" fill="#f08c1a" />
            <circle cx={p.x} cy={p.y + 5} r="3.5" fill="#f7b733" />
            <circle cx={p.x} cy={p.y + 14} r="4" fill="#e8a317" />
          </g>
        ),
      )}

      {/* marigold strings down the outside of each post */}
      {[24, 276].map((x) => (
        <g key={x}>
          {Array.from({ length: 12 }, (_, i) => (
            <circle key={i} cx={x} cy={112 + i * 12} r={i % 3 === 2 ? 4 : 5} fill={i % 3 === 2 ? "#c0392b" : i % 2 ? "#f7b733" : "#f08c1a"} />
          ))}
          <path d={`M${x} 250 q-4 8 0 14 q4 -6 0 -14`} fill="#3f7d3a" />
        </g>
      ))}

      {/* kalash with diyo at each side of the threshold */}
      {[36, 264].map((x) => (
        <g key={x} transform={`translate(${x} 372)`}>
          <ellipse cx="0" cy="20" rx="16" ry="14" fill={`url(#${brass})`} />
          <rect x="-8" y="2" width="16" height="6" rx="1.5" fill={`url(#${brass})`} />
          <path d="M-12 14 h24" stroke="#a8231b" strokeWidth="2" />
          <circle cx="0" cy="24" r="2.4" fill="#a8231b" />
          <path d="M-14 2 Q-10 -10 -2 0 M14 2 Q10 -10 2 0" fill="#3f7d3a" stroke="#2c5a28" strokeWidth="0.6" />
          <ellipse cx="0" cy="0" rx="8" ry="3" fill="#b5651d" />
          <g className={flicker ? "dhoka-flame" : undefined} style={{ transformOrigin: "0px -2px" }}>
            <path d="M0 -18 Q6 -8 0 -2 Q-6 -8 0 -18" fill="#ffcf4a" />
            <path d="M0 -12 Q3 -7 0 -3 Q-3 -7 0 -12" fill="#fff3c4" />
          </g>
        </g>
      ))}
    </svg>
  );
}
