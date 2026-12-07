/**
 * A flame drawn as three nested teardrops (red, orange, white-yellow) that flicker independently with CSS, over a pulsing glow.
 * The gradients live once in <FlameDefs/> (rendered once per section), so a row of small lamps costs almost nothing.
 */
const TEAR = "M50 2C58 26 70 38 80 58C92 82 90 112 76 130C68 141 58 148 50 148C42 148 32 141 24 130C10 112 8 82 20 58C28 42 36 36 42 18C45 10 48 6 50 2Z";

export function FlameDefs() {
  return (
    <svg width="0" height="0" className="fx-defs" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="fx-fl-outer" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff7a2a" />
          <stop offset="0.55" stopColor="#e8381a" />
          <stop offset="1" stopColor="#8d1210" />
        </linearGradient>
        <linearGradient id="fx-fl-mid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc247" />
          <stop offset="0.6" stopColor="#ff8a1f" />
          <stop offset="1" stopColor="#f0501a" />
        </linearGradient>
        <linearGradient id="fx-fl-core" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbe0" />
          <stop offset="1" stopColor="#ffd45a" />
        </linearGradient>
        <radialGradient id="fx-fl-glow">
          <stop offset="0" stopColor="#ff9a3c" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#ff5a1f" stopOpacity="0.14" />
          <stop offset="1" stopColor="#ff5a1f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="fx-brass" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f0cd83" />
          <stop offset="0.5" stopColor="#b98a3a" />
          <stop offset="1" stopColor="#6b4614" />
        </linearGradient>
        <radialGradient id="fx-coal" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd070" stopOpacity="0.95" />
          <stop offset="0.5" stopColor="#ff6a1f" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ff4a10" stopOpacity="0" />
        </radialGradient>
        {/* a slow ripple that bends the big flame's edge, so it licks and wavers instead of only scaling */}
        <filter id="fx-warp" x="-25%" y="-15%" width="150%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.014 0.04" numOctaves="2" seed="4" result="n">
            <animate attributeName="baseFrequency" dur="3.4s" values="0.014 0.04;0.02 0.056;0.014 0.04" repeatCount="indefinite" />
          </feTurbulence>
          <feDisplacementMap in="SourceGraphic" in2="n" scale="11" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}

export function Flame({ className }: { className?: string }) {
  return (
    <svg className={`fx-flame ${className ?? ""}`} viewBox="0 0 100 150" aria-hidden="true" focusable="false">
      <ellipse className="fx-fl-glow" cx="50" cy="104" rx="58" ry="62" fill="url(#fx-fl-glow)" />
      <path className="fx-fl-o" d={TEAR} fill="url(#fx-fl-outer)" />
      <g transform="translate(50 148) scale(.7) translate(-50 -148)">
        <path className="fx-fl-m" d={TEAR} fill="url(#fx-fl-mid)" />
      </g>
      <g transform="translate(50 148) scale(.4) translate(-50 -148)">
        <path className="fx-fl-i" d={TEAR} fill="url(#fx-fl-core)" />
      </g>
    </svg>
  );
}

/** the havan kund: a stepped brass fire-bowl with two logs laid across glowing coals */
export function Kund({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 118" aria-hidden="true" focusable="false">
      <ellipse cx="120" cy="22" rx="92" ry="20" fill="url(#fx-coal)" />
      <rect x="44" y="12" width="152" height="17" rx="8.5" transform="rotate(-7 120 20)" fill="#4a2410" />
      <rect x="44" y="14" width="152" height="17" rx="8.5" transform="rotate(8 120 22)" fill="#5e3216" />
      <path d="M26 30H214L192 102H48Z" fill="url(#fx-brass)" />
      <path d="M26 30H214L212 36H28Z" fill="#f6dc9c" opacity="0.8" />
      <path d="M44 52H196M52 76H188" stroke="#4a2c0c" strokeOpacity="0.45" strokeWidth="1.5" />
      <path d="M48 102H192L200 112H40Z" fill="#6b4614" />
      <path d="M62 38 70 96" stroke="#fff3c9" strokeOpacity="0.25" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** a small brass lamp (diya): the flame above it is a separate <Flame/> that ignites with the vow */
export function Lamp({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 60 22" aria-hidden="true" focusable="false">
      <path d="M3 5H57C55 15 44 21 30 21C16 21 5 15 3 5Z" fill="url(#fx-brass)" />
      <path d="M3 5H57L56 8H4Z" fill="#f6dc9c" opacity="0.75" />
    </svg>
  );
}
