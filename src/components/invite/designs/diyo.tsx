/**
 * Diyo: a real hammered-brass thali with five clay lamps (a photograph, cut out). It waits dim; on tap a warm glow
 * blooms around each lamp one after another, the brass catches the light, embers drift up, and the glow floods the
 * screen. Image: /art/diyo/thali.webp (1000 x 701, transparent). Flame positions are percentages of that image.
 */
import { css, n, rand } from "./util";

const THALI = "/art/diyo/thali.webp";
/** Where each flame sits in the photo, in percent of its width and height. Lit in this order. */
const FLAMES: [number, number][] = [[51.5, 25.8], [36.5, 35.7], [64.7, 38.7], [40.1, 53.2], [58.1, 54.6]];

export function DiyoGate() {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      {/* the brass catching lamplight, behind the thali */}
      <div className="inv-dy-aura absolute left-1/2 top-[56%] h-[78%] w-[118%] -translate-x-1/2 -translate-y-1/2 rounded-[50%]" style={{ background: "radial-gradient(ellipse, #ffb347 0%, #f08a1c66 38%, #f08a1c00 70%)" }} />

      <div className="absolute inset-x-0 top-[27%]" style={{ aspectRatio: "1000 / 701" }}>
        <img src={THALI} alt="" draggable={false} className="inv-dy-photo absolute inset-0 h-full w-full select-none" />

        {FLAMES.map(([x, y], i) => (
          <span key={i} className="inv-dy-halo absolute rounded-full" style={css({ left: `${x}%`, top: `${y}%`, "--i": i })} />
        ))}
        {/* a pulse on the first lamp invites the tap */}
        <span className="inv-dy-hint absolute rounded-full border-2 border-[#ffd27a]" style={{ left: `${FLAMES[0][0]}%`, top: `${FLAMES[0][1]}%` }} />

        {Array.from({ length: 14 }, (_, i) => {
          const [x, y] = FLAMES[i % FLAMES.length];
          return (
            <span
              key={i}
              className="inv-diyo-ember absolute rounded-full bg-[#ffcf6a]"
              style={css({ left: `${n(x + (rand(i, 1) - 0.5) * 6)}%`, top: `${y}%`, width: n(2 + rand(i, 2) * 3), height: n(2 + rand(i, 2) * 3), animationDelay: `${n(1.2 + rand(i, 3) * 2.2)}s` })}
            />
          );
        })}
      </div>

      <span className="inv-diyo-flood absolute left-1/2 top-[52%] aspect-square w-[16%] rounded-full" style={{ marginLeft: "-8%", marginTop: "-8%", background: "radial-gradient(circle closest-side, #fff3c4 0%, #ffb347 45%, #f08a1c00 100%)" }} />
    </div>
  );
}

export function DiyoEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <circle cx="32" cy="34" r="25" fill="none" className="stroke-trim" strokeWidth="0.6" strokeDasharray="2 3" />
      <path d="M15 38 C15 49 23 54 32 54 C41 54 49 49 49 38Z" className="fill-brand" />
      <ellipse cx="32" cy="38" rx="17" ry="4.5" className="fill-trim" />
      <g className="dhoka-flame" style={{ transformOrigin: "32px 36px" }}>
        <path d="M32 12 C40 23 39 31 32 36 C25 31 24 23 32 12Z" fill="#f2a417" />
        <path d="M32 21 C36 27 35.5 31 32 33.5 C28.5 31 28 27 32 21Z" fill="#fff3c4" />
      </g>
    </svg>
  );
}

export function DiyoDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 14 H66 M134 14 H198" className="stroke-trim" strokeWidth="1" />
      {[72, 100, 128].map((x, i) => (
        <g key={x} transform={`translate(${x} 15)`}>
          <path d="M-7 0 C-7 5 -3 8 0 8 C3 8 7 5 7 0Z" className="fill-brand" />
          <path className="fill-trim" d={i === 1 ? "M0 -13 C4 -8 3.5 -4 0 -2 C-3.5 -4 -4 -8 0 -13Z" : "M0 -9 C3 -5 2.6 -3 0 -1.5 C-2.6 -3 -3 -5 0 -9Z"} />
        </g>
      ))}
    </svg>
  );
}
