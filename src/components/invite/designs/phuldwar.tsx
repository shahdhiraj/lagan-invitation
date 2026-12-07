/**
 * Phuldwar: a gate of marigold garlands under an ivory crest. Fourteen hanging strands cover the opening; on tap
 * they sway and gather to either side, and warm light shows through.
 * Geometry: viewBox 0 0 300 440. Opening x 58-242, y 128-400. Strands hang from y = 142.
 */
import { GarlandLine } from "./garland";
import { css, n } from "./util";

const STRANDS = 14;
const XS = Array.from({ length: STRANDS }, (_, i) => 66 + (i * 168) / (STRANDS - 1));
/** Where each strand ends up: bunched against the nearer pillar. */
const bunched = (i: number) => (i < STRANDS / 2 ? 66 + i * 2.6 : 234 - (STRANDS - 1 - i) * 2.6);
const COLORS = ["#f08c1a", "#f7b733", "#e8a317", "#f5a623"];
const rows = Array.from({ length: 18 }, (_, j) => 148 + j * 14);

export function PhuldwarGate() {
  return (
    <svg viewBox="0 0 300 440" className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <defs>
        <radialGradient id="ph-glow" cx="50%" cy="60%" r="65%">
          <stop offset="0" stopColor="#fff3c2" />
          <stop offset="0.45" stopColor="#f7b13a" />
          <stop offset="1" stopColor="#b9560f" />
        </radialGradient>
        <linearGradient id="ph-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5a2c08" />
          <stop offset="0.5" stopColor="#8a4a12" />
          <stop offset="1" stopColor="#5a2c08" />
        </linearGradient>
      </defs>

      {/* the glow behind the garlands */}
      <rect x="58" y="128" width="184" height="274" fill="url(#ph-glow)" />
      <path d="M58 402 H242" stroke="#7a3a0a" strokeWidth="6" />

      {/* the garland curtains */}
      {XS.map((x, i) => (
        <g key={i} transform={`translate(${x} 0)`}>
          <g className="inv-ph-move" style={css({ "--dx": `${n(bunched(i) - x)}px`, "--d": `${n(Math.abs(i - 6.5) * 0.04)}s` })}>
            <g className="inv-ph-sway" style={{ animationDelay: `${n(i * -0.22)}s` }}>
              <line x1="0" y1="140" x2="0" y2="400" stroke="#6a8a3a" strokeWidth="0.8" />
              {rows.map((y, j) => (
                <circle key={j} cx="0" cy={y} r={j % 5 === 4 ? 5 : 6.2} fill={j % 5 === 4 ? "#5f9a4a" : COLORS[(i + j) % COLORS.length]} />
              ))}
            </g>
          </g>
        </g>
      ))}

      {/* pillars with garlands running down them */}
      {[36, 242].map((x) => (
        <g key={x}>
          <rect x={x} y="120" width="22" height="288" rx="3" fill="url(#ph-wood)" />
          {Array.from({ length: 21 }, (_, j) => (
            <circle key={j} cx={x + 11} cy={134 + j * 13.4} r="6" fill={j % 5 === 4 ? "#5f9a4a" : COLORS[j % COLORS.length]} />
          ))}
        </g>
      ))}

      {/* arch of marigolds */}
      {Array.from({ length: 24 }, (_, k) => {
        const t = (k / 23) * Math.PI;
        const outer = [150 + Math.cos(t) * 108, 132 - Math.sin(t) * 102];
        const inner = [150 + Math.cos(t) * 92, 132 - Math.sin(t) * 86];
        return (
          <g key={k}>
            <circle cx={n(outer[0])} cy={n(outer[1])} r="8" fill={COLORS[k % COLORS.length]} />
            <circle cx={n(inner[0])} cy={n(inner[1])} r={k % 3 === 2 ? 4.5 : 5.5} fill={k % 3 === 2 ? "#5f9a4a" : COLORS[(k + 2) % COLORS.length]} />
          </g>
        );
      })}

      {/* the ivory crest */}
      <path d="M104 46 Q150 6 196 46 L196 84 Q150 106 104 84 Z" fill="#fff7e6" stroke="#d9a31a" strokeWidth="2" />
      <path d="M112 50 Q150 16 188 50 L188 80 Q150 98 112 80 Z" fill="none" stroke="#d9a31a" strokeWidth="0.8" opacity="0.7" />
      <text x="150" y="68" textAnchor="middle" lang="ne" className="font-display fill-brand" fontSize="18">
        शुभ विवाह
      </text>

      <rect x="26" y="402" width="248" height="12" rx="2" fill="#8a4a12" />
      <rect x="16" y="414" width="268" height="10" rx="2" fill="#6a3508" />
    </svg>
  );
}

export function PhuldwarEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="-32 -32 64 64" className={className} aria-hidden="true">
      <circle r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      {Array.from({ length: 10 }, (_, k) => (
        <ellipse key={k} cx="0" cy="-14" rx="6.5" ry="11" transform={`rotate(${k * 36})`} className={k % 2 ? "fill-trim" : "fill-brand"} opacity="0.9" />
      ))}
      <circle r="7" className="fill-surface stroke-trim" strokeWidth="1" />
      <circle r="2.6" className="fill-brand" />
    </svg>
  );
}

export function PhuldwarDivider({ className = "" }: { className?: string }) {
  return <GarlandLine className={className} />;
}
