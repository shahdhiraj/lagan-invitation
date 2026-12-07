/** Shared realistic fire: four gradient flame layers moved by an animated turbulence filter (see .inv-fire in invite.css). */
import { css, n } from "./util";

/** A many-tongued flame, base on the origin, about 100 wide and `h` tall. */
const flame = (h: number) =>
  `M-50 0 C-54 ${n(-h * 0.3)} -34 ${n(-h * 0.46)} -30 ${n(-h * 0.7)} C-22 ${n(-h * 0.52)} -14 ${n(-h * 0.5)} -12 ${n(-h * 0.82)} ` +
  `C-4 ${n(-h * 0.6)} 2 ${n(-h * 0.64)} 4 ${-h} C12 ${n(-h * 0.7)} 20 ${n(-h * 0.66)} 26 ${n(-h * 0.86)} ` +
  `C30 ${n(-h * 0.58)} 46 ${n(-h * 0.42)} 50 0 Z`;

const LAYERS = [
  { d: flame(150), s: 1, cls: "inv-ag-l1" },
  { d: flame(118), s: 0.82, cls: "inv-ag-l2" },
  { d: flame(86), s: 0.62, cls: "inv-ag-l3" },
  { d: flame(54), s: 0.4, cls: "inv-ag-l4" },
];

const STOPS: [string, [string, number, number][]][] = [
  ["f1", [["#ff4d0a", 0, 1], ["#d8260a", 0.55, 0.9], ["#8a1204", 1, 0]]],
  ["f2", [["#ff9a1e", 0, 1], ["#ff6a10", 0.7, 0.85], ["#ff4d0a", 1, 0]]],
  ["f3", [["#ffe066", 0, 1], ["#ffb52e", 0.7, 0.9], ["#ff9a1e", 1, 0]]],
  ["f4", [["#fffbe6", 0, 1], ["#ffe9a0", 1, 0.2]]],
];

/** Put inside <defs>. `id` prefixes every id so two fires can share a page. */
export function FireDefs({ id }: { id: string }) {
  return (
    <>
      <filter id={`${id}-fire`} x="-40%" y="-40%" width="180%" height="180%">
        <feTurbulence type="fractalNoise" baseFrequency="0.035 0.09" numOctaves="2" seed="7" result="noise">
          <animate attributeName="baseFrequency" dur="2.4s" values="0.035 0.09;0.045 0.13;0.03 0.1;0.035 0.09" repeatCount="indefinite" />
        </feTurbulence>
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="14" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      {STOPS.map(([k, ss]) => (
        <linearGradient key={k} id={`${id}-${k}`} x1="0" y1="1" x2="0" y2="0">
          {ss.map(([c, o, a]) => (
            <stop key={o} offset={o} stopColor={c} stopOpacity={a} />
          ))}
        </linearGradient>
      ))}
    </>
  );
}

/** The flames, base on the origin of the group they are placed in. */
export function Fire({ id }: { id: string }) {
  return (
    <g className="inv-fire" style={css({ "--fire": `url(#${id}-fire)` })}>
      {LAYERS.map((l, i) => (
        <g key={l.cls} className={l.cls}>
          <path d={l.d} fill={`url(#${id}-f${i + 1})`} transform={`scale(${l.s} 1)`} />
        </g>
      ))}
    </g>
  );
}
