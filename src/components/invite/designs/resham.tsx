/**
 * Resham: a photograph of crimson silk drapes under a marigold garland (/art/resham/drapes.webp). On tap the two halves
 * gather to either side, bunching their folds as they go, and a golden light blooms behind them.
 */
import { GarlandLine } from "./garland";
import { n, rand } from "./util";

const DRAPES = "/art/resham/drapes.webp";
/** The seam where the two panels meet, in percent of the frame width (measured on the photo after it is cropped to fit). */
const SEAM = 50.8;

export function ReshamGate() {
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[10px] ring-2 ring-trim" style={{ background: "#2a0410" }} aria-hidden="true">
      {/* the golden light behind the drapes */}
      <div className="inv-rs-bloom absolute left-1/2 top-[55%] h-[90%] w-[130%] rounded-[50%]" style={{ background: "radial-gradient(ellipse, #ffe9a8 0%, #f2a63a99 38%, #7a0e2000 72%)" }} />
      {Array.from({ length: 20 }, (_, i) => (
        <span
          key={i}
          className="inv-rs-spark inv-twinkle absolute rounded-full bg-[#ffe9a8]"
          style={{ left: `${n(18 + rand(i, 1) * 64)}%`, top: `${n(25 + rand(i, 2) * 60)}%`, width: n(1.5 + rand(i, 3) * 2.5), height: n(1.5 + rand(i, 3) * 2.5), animationDelay: `${n(rand(i, 4) * 2.5)}s` }}
        />
      ))}

      {/* the drapes: one photograph, drawn twice and clipped at the seam; each half gathers to its own side */}
      <img src={DRAPES} alt="" draggable={false} className="inv-rs-d inv-rs-d-l absolute inset-0 h-full w-full select-none object-cover object-top" style={{ clipPath: `inset(0 ${100 - SEAM}% 0 0)` }} />
      <img src={DRAPES} alt="" draggable={false} className="inv-rs-d inv-rs-d-r absolute inset-0 h-full w-full select-none object-cover object-top" style={{ clipPath: `inset(0 0 0 ${SEAM}%)` }} />
    </div>
  );
}

export function ReshamEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <path d="M17 17 Q24 25 32 17 Q40 25 47 17 V22 Q40 30 32 22 Q24 30 17 22Z" className="fill-brand" />
      <path d="M22 50 C17 42 20 33 27 32 L37 32 C44 33 47 42 42 50Z" className="fill-trim" />
      <rect x="26" y="29" width="12" height="5" rx="1.5" className="fill-trim" />
      <path d="M24 29 Q28 18 32 27 Q36 18 40 29" className="fill-brand" opacity="0.85" />
    </svg>
  );
}

export function ReshamDivider({ className = "" }: { className?: string }) {
  return <GarlandLine className={className} />;
}
