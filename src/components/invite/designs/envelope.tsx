/**
 * Envelope: a wine-red envelope sealed with a gold wax lotus. The seal pops, the flap lifts back and the
 * card slides out. Built from HTML layers (not one SVG) because the flap needs real 3D perspective.
 * Geometry: the envelope is 3:2; the flap tip and the fold of the pocket meet at 55% of its height.
 */
import type { GateProps } from "./util";

/** Five-petal lotus used on the seal and on the card. Centred on 0,0 and about 20 units tall. */
function Lotus({ className }: { className?: string }) {
  return (
    <g className={className}>
      {[-64, -32, 0, 32, 64].map((a) => (
        <path key={a} d="M0 0 C-5 -5 -6 -13 0 -20 C6 -13 5 -5 0 0Z" transform={`rotate(${a})`} />
      ))}
    </g>
  );
}

export function EnvelopeSeal({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      {/* scalloped wax edge */}
      <path
        className="fill-trim stroke-trim-ink"
        strokeWidth="1"
        d="M32 3 L37 6 L43 4 L47 9 L53 10 L55 16 L60 20 L59 26 L62 32 L59 38 L60 44 L55 48 L53 54 L47 55 L43 60 L37 58 L32 61 L27 58 L21 60 L17 55 L11 54 L9 48 L4 44 L5 38 L2 32 L5 26 L4 20 L9 16 L11 10 L17 9 L21 4 L27 6Z"
      />
      <circle cx="32" cy="32" r="21" className="fill-none stroke-trim-ink" strokeWidth="1" opacity="0.55" />
      <g transform="translate(32 40)">
        <Lotus className="fill-brand-dark" />
      </g>
    </svg>
  );
}

export function EnvelopeGate({ names }: GateProps) {
  return (
    <div className="inv-env">
      <div className="inv-env-back" />

      {/* the card inside */}
      <div className="inv-env-card">
        <svg viewBox="-14 -24 28 28" className="inv-env-card-mark" aria-hidden="true">
          <Lotus className="fill-brand" />
        </svg>
        <p lang="ne" className="inv-env-card-title font-display">शुभ विवाह</p>
        {names && <p className="inv-env-card-names font-display">{names}</p>}
        <span className="inv-env-card-rule" />
      </div>

      {/* the folded front of the envelope */}
      <svg className="inv-env-pocket" viewBox="0 0 300 200" preserveAspectRatio="none" aria-hidden="true">
        <polygon className="inv-env-tri-b" points="0,200 150,110 300,200" />
        <polygon className="inv-env-tri-l" points="0,0 150,110 0,200" />
        <polygon className="inv-env-tri-r" points="300,0 150,110 300,200" />
        <path className="inv-env-fold" d="M0 200 L150 110 L300 200 M0 0 L150 110 M300 0 L150 110" />
      </svg>

      {/* the flap: outside face, then the lining you see once it is open */}
      <div className="inv-env-flap">
        <svg className="inv-env-face inv-env-face-out" viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden="true">
          <polygon className="inv-env-flap-out" points="0,0 300,0 150,110" />
          <path className="inv-env-fold" d="M0 0 L150 110 L300 0" />
        </svg>
        <svg className="inv-env-face inv-env-face-in" viewBox="0 0 300 110" preserveAspectRatio="none" aria-hidden="true">
          <polygon className="inv-env-flap-in" points="0,0 300,0 150,110" />
          <path className="inv-env-lining" d="M30 0 L150 80 L270 0 M60 0 L150 60 L240 0" />
        </svg>
      </div>

      <EnvelopeSeal className="inv-env-seal" />
    </div>
  );
}

export const EnvelopeEmblem = EnvelopeSeal;

export function EnvelopeDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 10 H86 M114 10 H198" className="stroke-trim" strokeWidth="1" />
      <circle cx="90" cy="10" r="1.8" className="fill-trim" />
      <circle cx="110" cy="10" r="1.8" className="fill-trim" />
      <path d="M100 3 L107 10 L100 17 L93 10Z" className="fill-brand" />
      <path d="M100 7 L103 10 L100 13 L97 10Z" className="fill-surface" />
    </svg>
  );
}
