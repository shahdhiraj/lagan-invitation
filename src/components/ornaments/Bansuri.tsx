/**
 * The bansuri (bamboo flute), the notes that rise from it and the rings of sound around its mouth. While `playing` is set the
 * finger holes glow in turn and the notes drift up and sway; the actual sound is the recorded bansuri track the shell plays.
 */
import type { CSSProperties } from "react";

const HOLES = [262, 306, 350, 394, 438, 482];

export function Bansuri({ className }: { className?: string }) {
  return (
    <svg className={`bs-flute ${className ?? ""}`} viewBox="0 0 640 70" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="bs-bamboo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0cf8a" />
          <stop offset="0.28" stopColor="#d9a24c" />
          <stop offset="0.7" stopColor="#a8702a" />
          <stop offset="1" stopColor="#6e4112" />
        </linearGradient>
      </defs>
      <ellipse cx="320" cy="62" rx="290" ry="5" fill="#000" opacity="0.35" />
      <rect x="14" y="16" width="612" height="30" rx="15" fill="url(#bs-bamboo)" stroke="#5a3410" strokeWidth="1" />
      <rect x="22" y="20" width="596" height="6" rx="3" fill="#fff" opacity="0.28" />
      {/* the nodes of the bamboo and the red thread bindings */}
      {[78, 560].map((x) => (
        <g key={x}>
          <rect x={x - 5} y="15" width="10" height="32" rx="2" fill="#7a4a14" />
          <rect x={x - 1} y="15" width="2" height="32" fill="#e6c98d" opacity="0.6" />
        </g>
      ))}
      {[38, 600].map((x) => (
        <g key={x}>
          <rect x={x - 6} y="14" width="12" height="34" rx="2" fill="#8b1a28" />
          <rect x={x - 6} y="14" width="12" height="3" fill="#e6c98d" />
          <rect x={x - 6} y="45" width="12" height="3" fill="#e6c98d" />
        </g>
      ))}
      {/* the blowing hole and the six finger holes */}
      <ellipse className="bs-mouth" cx="140" cy="31" rx="10" ry="6.5" fill="#2b1304" />
      {HOLES.map((x, i) => (
        <ellipse key={x} className="bs-hole" cx={x} cy="31" rx="7.5" ry="6" fill="#2b1304" style={{ ["--i" as string]: i } as CSSProperties} />
      ))}
    </svg>
  );
}

function Note({ double = false }: { double?: boolean }) {
  return (
    <svg viewBox="0 0 30 36" aria-hidden="true" focusable="false">
      {double ? (
        <>
          <ellipse cx="7" cy="29" rx="5.6" ry="4" transform="rotate(-20 7 29)" fill="currentColor" />
          <ellipse cx="22" cy="26" rx="5.6" ry="4" transform="rotate(-20 22 26)" fill="currentColor" />
          <path d="M11.6 28 V7 L26.6 4 V25" stroke="currentColor" strokeWidth="2" fill="none" />
          <path d="M11.6 11 L26.6 8" stroke="currentColor" strokeWidth="3.2" />
        </>
      ) : (
        <>
          <ellipse cx="10" cy="29" rx="6" ry="4.4" transform="rotate(-20 10 29)" fill="currentColor" />
          <path d="M15.6 28 V5 C20 9 25 12 22 21" stroke="currentColor" strokeWidth="2" fill="none" />
        </>
      )}
    </svg>
  );
}

const NOTES = [
  { x: 40, d: 0, s: 1, sw: 22, double: false },
  { x: 52, d: 0.7, s: 0.8, sw: -26, double: true },
  { x: 61, d: 1.5, s: 1.1, sw: 18, double: false },
  { x: 69, d: 2.2, s: 0.85, sw: -20, double: false },
  { x: 77, d: 0.4, s: 0.95, sw: 28, double: true },
  { x: 46, d: 2.9, s: 0.75, sw: -16, double: false },
  { x: 57, d: 3.5, s: 1, sw: 24, double: true },
  { x: 73, d: 1.1, s: 0.8, sw: -22, double: false },
];

/** notes rising from the flute (positioned over it by percentage) and rings of sound spreading from its mouth */
export function BansuriMusic() {
  return (
    <div className="bs-music" aria-hidden="true">
      <span className="bs-wave" style={{ ["--w" as string]: 0 } as CSSProperties} />
      <span className="bs-wave" style={{ ["--w" as string]: 1 } as CSSProperties} />
      <span className="bs-wave" style={{ ["--w" as string]: 2 } as CSSProperties} />
      {NOTES.map((n, i) => (
        <span key={i} className="bs-note" style={{ ["--x" as string]: `${n.x}%`, ["--d" as string]: `${n.d}s`, ["--s" as string]: n.s, ["--sw" as string]: `${n.sw}px` } as CSSProperties}>
          <Note double={n.double} />
        </span>
      ))}
    </div>
  );
}
