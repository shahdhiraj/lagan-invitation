/**
 * Sindoor: a real brass-and-enamel sindoor box (a photograph, cut out). On tap the lid lifts away along its seam,
 * a mound of vermilion powder shows in the open box, a burst of powder rises in a cloud and then floods the screen.
 *
 * The photo is one image drawn twice: the lid is the part above the curved seam, the base the part below it, each
 * clipped with a polygon that follows the seam, so the two halves can part like a real lid. Image: /art/sindoor/box.webp
 * (1000 x 894, transparent). The seam runs (15,400) -> (500,610) -> (985,415) in that image's pixels.
 */
import { css, n, rand } from "./util";

const W = 1000;
const H = 894;
/** Points along the seam (a quadratic curve), as percentages of the image. */
const SEAM = Array.from({ length: 11 }, (_, i) => {
  const t = i / 10;
  const x = (1 - t) * (1 - t) * 15 + 2 * (1 - t) * t * 500 + t * t * 985;
  const y = (1 - t) * (1 - t) * 400 + 2 * (1 - t) * t * 812 + t * t * 415;
  return [n((x / W) * 100), n((y / H) * 100)] as const;
});
const pt = ([x, y]: readonly [number, number]) => `${x}% ${y}%`;
const LID_CLIP = `polygon(0% 0%, 100% 0%, 100% ${SEAM[10][1]}%, ${[...SEAM].reverse().map(pt).join(", ")}, 0% ${SEAM[0][1]}%)`;
const BASE_CLIP = `polygon(0% ${SEAM[0][1]}%, ${SEAM.map(pt).join(", ")}, 100% ${SEAM[10][1]}%, 100% 100%, 0% 100%)`;

const BOX = "/art/sindoor/box.webp";

export function SindoorGate() {
  return (
    <div className="absolute inset-0" aria-hidden="true">
      <svg width="0" height="0" className="absolute" focusable="false">
        <filter id="sd-powder" x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="34" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      {/* soft contact shadow */}
      <div className="inv-sd-shadow absolute left-[6%] right-[6%] bottom-[7%] h-[7%] rounded-[50%] bg-[#4a1608]/40 blur-[10px]" />

      {/* the box: back rim and powder (hidden until the lid leaves), then base, then lid */}
      <div className="absolute inset-x-0 bottom-[11%]" style={{ aspectRatio: `${W} / ${H}` }}>
        <span className="inv-sd-rim absolute rounded-[50%]" style={{ left: "1.6%", width: "96.8%", top: "22.5%", height: "49%", background: "linear-gradient(180deg, #b78a2a, #f4d27a 40%, #9a6a14)" }} />
        <span
          className="inv-sd-mound absolute rounded-[50%]"
          style={{ left: "3.2%", width: "93.6%", top: "24.5%", height: "45%", background: "radial-gradient(ellipse at 50% 38%, #ff5a2e 0%, #e0260f 45%, #a8140a 100%)", boxShadow: "inset 0 -14px 24px #6a0c0540" }}
        />
        <img src={BOX} alt="" draggable={false} className="absolute inset-0 h-full w-full select-none" style={{ clipPath: BASE_CLIP }} />
        <img src={BOX} alt="" draggable={false} className="inv-sd-lid absolute inset-0 h-full w-full select-none" style={{ clipPath: LID_CLIP }} />

        {/* flecks thrown up from the open box */}
        {Array.from({ length: 80 }, (_, i) => {
          const size = n(2 + rand(i, 2) * rand(i, 8) * 16);
          return (
            <span
              key={i}
              className="inv-sd-dust absolute rounded-full bg-[#e8310f]"
              style={css({
                left: `${n(22 + rand(i, 1) * 56)}%`, top: "38%", width: size, height: size,
                "--dx": `${Math.round((rand(i, 3) - 0.5) * 70)}cqw`, "--dy": `${-Math.round(18 + rand(i, 4) * 80)}cqw`,
                animationDuration: `${n(1.2 + rand(i, 5) * 1.6)}s`, animationDelay: `${n(0.55 + rand(i, 6) * 1.4)}s`,
                filter: `blur(${n(rand(i, 7) * 2)}px)`,
              })}
            />
          );
        })}
      </div>


      {/* the powder cloud: it blooms from the open box and rises in front of the lid, its edges billowed by turbulence */}
      <div className="absolute inset-0" style={{ filter: "url(#sd-powder)" }}>
        {[
          { l: "50%", t: "46%", s: 62, d: 0.55, c: "#e0260f" },
          { l: "34%", t: "50%", s: 46, d: 0.7, c: "#c81d0b" },
          { l: "66%", t: "50%", s: 48, d: 0.65, c: "#e8310f" },
          { l: "44%", t: "34%", s: 40, d: 0.9, c: "#ff4a1f" },
          { l: "58%", t: "30%", s: 44, d: 0.85, c: "#d3200c" },
          { l: "50%", t: "20%", s: 36, d: 1.05, c: "#ff3b1f" },
        ].map((b, i) => (
          <span
            key={i}
            className="inv-sd-puff absolute rounded-full"
            style={css({
              left: b.l, top: b.t, width: `${b.s}%`, aspectRatio: "1", marginLeft: `${-b.s / 2}%`, marginTop: `${-b.s / 2 / 1.6}%`,
              background: `radial-gradient(circle, ${b.c} 0%, ${b.c}cc 35%, ${b.c}00 70%)`, "--delay": `${b.d}s`,
            })}
          />
        ))}
      </div>

      <span className="inv-sd-flood absolute left-1/2 top-[40%] aspect-square w-[22%] rounded-full" style={{ background: "radial-gradient(circle closest-side, #fff0de 0%, #ff9a6a 45%, #e0260f00 100%)" }} />
    </div>
  );
}

export function SindoorEmblem({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <circle cx="32" cy="34" r="29" fill="none" className="stroke-trim" strokeWidth="1.2" />
      <path d="M32 14 V40" className="stroke-brand" strokeWidth="4" strokeLinecap="round" />
      <path d="M22 44 h20 v6 a10 4 0 0 1 -20 0z" className="fill-trim" />
      <ellipse cx="32" cy="44" rx="10" ry="3.4" className="fill-brand" />
    </svg>
  );
}

export function SindoorDivider({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 20" className={className} aria-hidden="true">
      <path d="M2 10 H84 M116 10 H198" className="stroke-trim" strokeWidth="1" />
      <circle cx="100" cy="10" r="5" className="fill-brand" />
      <circle cx="100" cy="10" r="8.5" fill="none" className="stroke-trim" strokeWidth="0.8" />
    </svg>
  );
}
