/**
 * Saptapadi: the seven steps around the sacred fire. Seven lotus marks sit on a ring around a kindled fire. On tap the
 * fire rises, a spark of light (with a comet tail) walks the ring once and lights each mark as it passes, then the
 * glow fills the screen. The ring is an ellipse: the orbit group is squashed vertically and the spark stretched back.
 * Geometry: viewBox 0 0 300 340, fire base (150, 262), ring rx 118 ry 44, steps start at the front and go clockwise.
 */
import { Fire, FireDefs } from "./fire";
import { css, n, rand } from "./util";

const CX = 150, CY = 262, RX = 118, RY = 44, SQ = RY / RX;
const TRAVEL = 1.9; // seconds for the spark to walk from the first mark to the seventh
const STEPS = Array.from({ length: 7 }, (_, i) => {
  const a = ((90 + (i * 360) / 7) * Math.PI) / 180;
  return { i, x: n(CX + Math.cos(a) * RX), y: n(CY + Math.sin(a) * RY), behind: Math.sin(a) < 0 };
});

function Mark({ x, y, i }: { x: number; y: number; i: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="inv-sp-mark" style={css({ "--d": `${n(0.9 + (i / 6) * TRAVEL)}s` })}>
        <circle cy="-6" r="26" fill="url(#sp-halo)" className="inv-sp-halo" />
        <ellipse rx="14" ry="5" fill="#7a2c0b" stroke="#e8a03a" strokeWidth="0.8" />
        {[-60, -30, 0, 30, 60].map((a) => (
          <path key={a} d="M0 0 C-3.5 -3 -4 -9 0 -15 C4 -9 3.5 -3 0 0Z" transform={`translate(0 -2) rotate(${a})`} fill={a === 0 ? "#ffe9a0" : "#f2b24a"} stroke="#a8641a" strokeWidth="0.4" />
        ))}
      </g>
    </g>
  );
}

export function SaptapadiGate() {
  return (
    <svg viewBox="0 0 300 340" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <FireDefs id="sp" />
        <radialGradient id="sp-halo">
          <stop offset="0" stopColor="#ffd070" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff8a1a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sp-glow">
          <stop offset="0" stopColor="#ffb347" stopOpacity="0.8" />
          <stop offset="0.5" stopColor="#ff6a10" stopOpacity="0.25" />
          <stop offset="1" stopColor="#ff4d0a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sp-flood">
          <stop offset="0" stopColor="#fff3c8" />
          <stop offset="0.45" stopColor="#ffb347" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ff6a10" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="sp-orb">
          <stop offset="0" stopColor="#fffbe6" />
          <stop offset="0.5" stopColor="#ffd070" />
          <stop offset="1" stopColor="#ff9a1e" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g fill="#fff3d6">
        {Array.from({ length: 20 }, (_, i) => (
          <circle key={i} cx={n(rand(i, 1) * 290 + 5)} cy={n(rand(i, 2) * 110 + 6)} r={n(0.7 + rand(i, 3) * 1.2)} className="inv-twinkle"
            style={{ animationDelay: `${n(rand(i, 4) * 3)}s`, animationDuration: `${n(2 + rand(i, 5) * 2.5)}s` }} />
        ))}
      </g>

      <ellipse className="inv-ag-glow" cx={CX} cy="215" rx="150" ry="120" fill="url(#sp-glow)" />

      {/* the ground: a rangoli ring the steps walk on */}
      <ellipse cx={CX} cy={CY} rx="140" ry="52" fill="none" stroke="#e8a03a" strokeWidth="1" opacity="0.55" />
      <ellipse cx={CX} cy={CY} rx={RX} ry={RY} fill="none" stroke="#e8a03a" strokeWidth="1.2" strokeDasharray="2 5" opacity="0.8" />
      <ellipse cx={CX} cy={CY} rx="96" ry="34" fill="none" stroke="#e8a03a" strokeWidth="0.6" opacity="0.5" />

      {STEPS.filter((s) => s.behind).map((s) => <Mark key={s.i} {...s} />)}

      {/* the kunda and the fire */}
      <ellipse cx={CX} cy={CY + 6} rx="58" ry="19" fill="#7a2c14" stroke="#e8a03a" strokeWidth="1" />
      <ellipse cx={CX} cy={CY} rx="52" ry="16" fill="#b5502a" />
      <path d="M118 262 L186 250 M122 250 L188 264" stroke="#4a2410" strokeWidth="6" strokeLinecap="round" />
      <g transform={`translate(${CX} ${CY - 2}) scale(0.82)`}>
        <g className="inv-ag-fire">
          <Fire id="sp" />
        </g>
      </g>

      {STEPS.filter((s) => !s.behind).map((s) => <Mark key={s.i} {...s} />)}

      {/* the spark that walks the seven steps */}
      <g transform={`translate(${CX} ${CY}) scale(1 ${n(SQ)})`}>
        <g className="inv-sp-orbit">
          {[0, 1, 2, 3, 4].map((k) => {
            const a = (-k * 7 * Math.PI) / 180;
            const r = 8 - k * 1.3;
            return <ellipse key={k} cx={n(Math.cos(a) * RX)} cy={n(Math.sin(a) * RX)} rx={n(r)} ry={n(r / SQ)} fill="url(#sp-orb)" opacity={n(1 - k * 0.18)} />;
          })}
        </g>
      </g>

      <circle className="inv-ag-flood" cx={CX} cy="200" r="40" fill="url(#sp-flood)" />
    </svg>
  );
}

export function SaptapadiEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      {Array.from({ length: 7 }, (_, i) => {
        const a = ((i * 360) / 7 - 90) * (Math.PI / 180);
        return <circle key={i} cx={n(32 + Math.cos(a) * 21)} cy={n(34 + Math.sin(a) * 21)} r="2.6" className="fill-trim" />;
      })}
      <g className="dhoka-flame" style={{ transformOrigin: "32px 40px" }}>
        <path d="M32 18 C39 27 40 34 36 40 C35 36 33 35 32 33 C31 36 29 37 28 40 C24 34 26 26 32 18Z" className="fill-brand" />
      </g>
    </svg>
  );
}

export function SaptapadiDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 14 H50 M150 14 H198" className="stroke-trim" strokeWidth="1" />
      {Array.from({ length: 7 }, (_, i) => (
        <circle key={i} cx={64 + i * 12} cy={i === 3 ? 7 : 14} r={i === 3 ? 3 : 2.4} className={i === 3 ? "fill-brand" : "fill-trim"} />
      ))}
    </svg>
  );
}
