/**
 * Himal: a photograph of the Himalaya at first light, held in a night exposure with stars. On tap the exposure opens
 * to dawn, the camera eases back and the sun blooms between the peaks. Prayer flags (lungta) flutter the whole time.
 */
import { n, quad, rand } from "./util";

const FLAG_COLORS = ["#2f6bd1", "#f6f6f6", "#d63b2f", "#2e9b57", "#f2c230"]; // sky, air, fire, water, earth

/** A string of prayer flags sagging along a curve. Exported so the page background can hang a row too. */
export function FlagString({
  p0, p1, p2, count, delay = 0,
}: { p0: [number, number]; p1: [number, number]; p2: [number, number]; count: number; delay?: number }) {
  return (
    <g>
      <path d={`M${p0[0]} ${p0[1]} Q${p1[0]} ${p1[1]} ${p2[0]} ${p2[1]}`} fill="none" stroke="#efe4cc" strokeWidth="1" opacity="0.85" />
      {Array.from({ length: count }, (_, i) => {
        const [x, y] = quad((i + 0.6) / (count + 0.2), p0, p1, p2);
        return (
          <rect
            key={i}
            x={n(x - 5)}
            y={n(y + 0.5)}
            width="10"
            height="13"
            className="inv-himal-flag"
            style={{ fill: FLAG_COLORS[i % FLAG_COLORS.length], animationDelay: `${n(delay + i * 0.17)}s` }}
          />
        );
      })}
    </g>
  );
}

/** The gate: a photograph of the peaks at first light, held in a night exposure until the tap. Image: /art/himal/dawn.webp. */
export function HimalGate() {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[14px] ring-2 ring-trim" aria-hidden="true">
      <img src="/art/himal/dawn.webp" alt="" draggable={false} className="inv-hm-photo absolute inset-0 h-full w-full select-none object-cover" />
      <div className="inv-hm-veil absolute inset-0" style={{ background: "linear-gradient(180deg, #0b1536 0%, #1b2a5c 70%, #2a2f66 100%)" }} />
      <div className="inv-hm-stars absolute inset-x-0 top-0 h-[46%]">
        {Array.from({ length: 28 }, (_, i) => (
          <span
            key={i}
            className="inv-twinkle absolute rounded-full bg-white"
            style={{ left: `${n(rand(i, 1) * 96 + 2)}%`, top: `${n(rand(i, 2) * 92)}%`, width: n(1 + rand(i, 3) * 1.8), height: n(1 + rand(i, 3) * 1.8), animationDelay: `${n(rand(i, 4) * 3)}s` }}
          />
        ))}
      </div>
      <div
        className="inv-hm-bloom absolute rounded-full"
        style={{ left: "59%", top: "50.6%", width: "90%", aspectRatio: "1", background: "radial-gradient(circle, #fff3bd 0%, #ffd36b88 30%, #ffb34700 68%)", mixBlendMode: "screen" }}
      />
      <svg viewBox="0 0 300 440" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
        <FlagString p0={[-6, 26]} p1={[150, 70]} p2={[306, 20]} count={13} />
        <FlagString p0={[-6, 62]} p1={[150, 104]} p2={[306, 64]} count={11} delay={0.4} />
      </svg>
    </div>
  );
}

export function HimalEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <circle cx="32" cy="34" r="25" fill="none" className="stroke-trim" strokeWidth="0.6" strokeDasharray="2 3" />
      <circle cx="40" cy="25" r="7" className="fill-trim" />
      <path d="M13 47 L25 28 L32 38 L41 24 L51 47Z" className="fill-brand" />
      <path d="M25 28 L21 34 L25 33 L28 35Z M41 24 L37 30 L41 29 L44 32Z" className="fill-surface" />
    </svg>
  );
}

export function HimalDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 14 H64 L76 6 L86 14 L100 3 L114 14 L124 7 L136 14 H198" fill="none" className="stroke-trim" strokeWidth="1.2" strokeLinejoin="round" />
      <circle cx="100" cy="3" r="1.8" className="fill-brand" />
    </svg>
  );
}
