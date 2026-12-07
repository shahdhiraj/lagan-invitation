/**
 * A peacock in the manner of Indian miniature painting: the train fanned behind the body, every feather ending in an eye,
 * a long train of covert feathers falling below, an S-curved neck, a crest of three stalks. It is drawn, not photographed,
 * from a few gradients in <SvgDefs/> and gold line work. The fan opens by turning each feather about the base of the tail:
 * set `open` and the CSS transition (staggered) fans them out. `flip` mirrors it, so one drawing serves the left and right.
 */
import type { CSSProperties } from "react";

const BASE = { x: 150, y: 330 };

/** one feather pointing straight up from the tail base: a long leaf of barbs, a quill, and an eye at the tip */
function FeatherShape({ length, eye = 1 }: { length: number; eye?: number }) {
  const tipY = BASE.y - length;
  const w = 15 + length * 0.04;
  return (
    <>
      <path d={`M${BASE.x} ${BASE.y} C${BASE.x - w} ${BASE.y - length * 0.3} ${BASE.x - w} ${BASE.y - length * 0.78} ${BASE.x} ${tipY + 8} C${BASE.x + w} ${BASE.y - length * 0.78} ${BASE.x + w} ${BASE.y - length * 0.3} ${BASE.x} ${BASE.y}Z`} fill="url(#or-barb)" stroke="#c7a15a" strokeOpacity="0.5" strokeWidth="0.6" />
      <path d={`M${BASE.x} ${BASE.y} L${BASE.x} ${tipY + 20}`} stroke="#e6c98d" strokeOpacity="0.7" strokeWidth="0.9" />
      <g transform={`translate(${BASE.x} ${tipY + 20}) scale(${eye})`}>
        <ellipse rx="13" ry="19" fill="#c7a15a" />
        <ellipse rx="10.5" ry="16" fill="#0e7a7d" />
        <ellipse rx="7.5" ry="12" fill="#1c4fa3" />
        <ellipse rx="4" ry="6.6" fill="#0b1c4a" />
        <ellipse cx="-1.4" cy="-2.4" rx="1.6" ry="2.4" fill="#fff" fillOpacity="0.55" />
      </g>
    </>
  );
}

const FAN = Array.from({ length: 21 }, (_, i) => {
  const t = i / 20;
  return { angle: -86 + t * 172, length: 178 + Math.cos((t - 0.5) * Math.PI * 0.92) * 118 };
});

/** covert feathers: a few long ones hanging down below the body */
const TRAIN = [
  { angle: 158, length: 150 },
  { angle: 172, length: 176 },
  { angle: 188, length: 168 },
  { angle: 203, length: 140 },
];

export function Peacock({ className, open = false, flip = false }: { className?: string; open?: boolean; flip?: boolean }) {
  return (
    <svg className={`or-pk ${flip ? "is-flipped" : ""} ${className ?? ""}`} data-open={open ? "" : undefined} viewBox="-50 -10 400 560" aria-hidden="true" focusable="false">
      {/* the fanned train, behind everything */}
      <g className="or-pk-fan">
        {FAN.map((f, i) => (
          <g key={i} className="or-pk-f" style={{ ["--a" as string]: f.angle, ["--i" as string]: Math.abs(i - 10) } as CSSProperties}>
            <FeatherShape length={f.length} eye={0.9 + (1 - Math.abs(i - 10) / 10) * 0.25} />
          </g>
        ))}
      </g>
      {/* the long train hanging below */}
      <g className="or-pk-train">
        {TRAIN.map((f, i) => (
          <g key={i} transform={`rotate(${f.angle} ${BASE.x + 24} ${BASE.y + 40})`}>
            <g transform="translate(24 40)">
              <FeatherShape length={f.length} eye={0.85} />
            </g>
          </g>
        ))}
      </g>
      {/* legs */}
      <path d="M142 392 L136 470 M152 392 L152 470 M136 470 l-14 8 M136 470 l2 12 M136 470 l12 8 M152 470 l-12 8 M152 470 l2 12 M152 470 l12 8" stroke="#c7a15a" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      {/* body, neck, head */}
      <path d="M112 352 C114 316 150 302 180 316 C196 324 202 342 198 360 C192 388 150 400 126 386 C116 380 112 366 112 352Z" fill="url(#or-body)" stroke="#e6c98d" strokeWidth="1.1" />
      <path d="M170 322 C190 298 184 268 194 244 L207 249 C200 274 208 302 198 328Z" fill="url(#or-neck)" stroke="#e6c98d" strokeWidth="1.1" />
      <circle cx="203" cy="243" r="12" fill="url(#or-neck)" stroke="#e6c98d" strokeWidth="1.1" />
      <path d="M213 241 L231 249 L214 252Z" fill="#c7a15a" />
      <circle cx="207" cy="241" r="2.4" fill="#0b1c4a" />
      <circle cx="207.8" cy="240.2" r="0.8" fill="#fff" />
      <path d="M200 233 C198 216 192 206 186 198 M204 232 C206 214 206 204 210 194 M208 234 C214 220 220 212 228 206" stroke="#e6c98d" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      <circle cx="186" cy="197" r="3.2" fill="#1fb0b4" stroke="#e6c98d" strokeWidth="0.8" />
      <circle cx="210" cy="193" r="3.2" fill="#1fb0b4" stroke="#e6c98d" strokeWidth="0.8" />
      <circle cx="228" cy="205" r="3.2" fill="#1fb0b4" stroke="#e6c98d" strokeWidth="0.8" />
      {/* gold scale work on the wing and the breast */}
      <path d="M124 344 C138 332 160 330 184 342 M122 358 C140 348 164 348 190 358 M128 372 C144 364 164 364 184 372" stroke="#e6c98d" strokeOpacity="0.8" strokeWidth="1" fill="none" />
      <path d="M180 270 q6 6 0 12 M184 286 q6 6 0 12 M178 302 q6 6 0 12" stroke="#e6c98d" strokeOpacity="0.7" strokeWidth="0.9" fill="none" />
    </svg>
  );
}

/** a single peacock feather (mor pankh): a curved quill, soft barbs on both sides, and an eye at the top */
export function PeacockFeather({ className }: { className?: string }) {
  return (
    <svg className={`or-feather ${className ?? ""}`} viewBox="0 0 70 300" aria-hidden="true" focusable="false">
      <path d="M35 296 C38 220 30 130 35 52" stroke="#c7a15a" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M35 292 C6 240 4 130 33 60 C10 140 14 230 35 292Z" fill="url(#or-barb)" opacity="0.92" />
      <path d="M35 292 C64 240 66 130 37 60 C60 140 56 230 35 292Z" fill="url(#or-barb)" opacity="0.92" />
      {Array.from({ length: 18 }, (_, i) => {
        const y = 70 + i * 12;
        return <path key={i} d={`M${35 + Math.sin(i) * 1} ${y} l-${10 + (i % 3) * 3} 7 M${35} ${y} l${10 + (i % 3) * 3} 7`} stroke="#e6c98d" strokeOpacity="0.4" strokeWidth="0.6" fill="none" />;
      })}
      <g transform="translate(35 52)">
        <ellipse rx="19" ry="27" fill="#c7a15a" />
        <ellipse rx="15.5" ry="23" fill="#0e7a7d" />
        <ellipse rx="11" ry="17" fill="#1c4fa3" />
        <ellipse rx="6" ry="9.5" fill="#0b1c4a" />
        <ellipse cx="-2" cy="-3.4" rx="2.2" ry="3.4" fill="#fff" fillOpacity="0.5" />
      </g>
    </svg>
  );
}
