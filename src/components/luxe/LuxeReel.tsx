import { useRef } from "react";
import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import type { CSSProperties } from "react";
import type { Lang, LuxeInvitation } from "./types";

const W = 360;
const H = 640;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/**
 * A scroll-scrubbed reprise of the opening. The section is tall and its stage is pinned (sticky); scroll position, run
 * through a spring so it glides, drives the doors, the lotus, the rays, the lens flare and the camera push-through.
 * It is the gate's own layers rendered live, so it is as sharp as the gate and perfectly smooth: scrub it with a thumb
 * or the wheel, forwards or back, like a video. Only transform and opacity change.
 *
 * Reduced motion: no pin, no scrub; the doors are shown open and still.
 */
export function LuxeReel({ inv, lang, reduced }: { inv: LuxeInvitation; lang: Lang; reduced: boolean }) {
  const { layers, doorway } = inv.theme;
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 110, damping: 26, mass: 0.35 });

  // timeline in scroll progress: 0.08-0.5 doors swing, 0.3-0.6 lotus + rays, 0.4-0.55 flare, 0.62-0.92 push through, 0.85-1 light
  const doorL = useTransform(p, [0.08, 0.5], [0, 105]);
  const doorR = useTransform(p, [0.08, 0.5], [0, -105]);
  const shade = useTransform(p, [0.08, 0.5], [0, 0.7]);
  const seamO = useTransform(p, [0.06, 0.14, 0.34, 0.5], [0, 1, 1, 0]);
  const seamX = useTransform(p, [0.14, 0.5], [1, 9]);
  const lotusO = useTransform(p, [0.28, 0.52], [0.001, 1]);
  const lotusS = useTransform(p, [0.28, 0.6], [0.92, 1]);
  const raysO = useTransform(p, [0.34, 0.62], [0, 0.85]);
  const raysS = useTransform(p, [0.34, 0.7], [0.7, 1]);
  const flareO = useTransform(p, [0.3, 0.42, 0.6], [0, 1, 0]);
  const flareX = useTransform(p, [0.3, 0.45, 0.6], [0.15, 1, 1.25]);
  const push = useTransform(p, [0.58, 0.94], [1, 1.5]);
  const garlandY = useTransform(p, [0.62, 0.86], ["0%", "-45%"]);
  const garlandO = useTransform(p, [0.62, 0.86], [1, 0]);
  const bloom = useTransform(p, [0.8, 0.98], [0, 1]);
  const hintO = useTransform(p, [0, 0.07], [1, 0]);
  const titleO = useTransform(p, [0.74, 0.9, 1], [0, 1, 1]);
  const titleY = useTransform(p, [0.74, 0.9], [18, 0]);

  const doorsBox: CSSProperties = { left: pct(doorway.x, W), top: pct(doorway.y, H), width: pct(doorway.w, W), height: pct(doorway.h, H) };
  const centre: CSSProperties = { left: "50%", top: pct(doorway.y + doorway.h / 2, H) };
  const caption = inv.copy.sections.reelCaption[lang];

  if (reduced) {
    return (
      <section className="lx-reel-static" aria-label={caption}>
        <div className="lx-bg" />
        <div className="lx-reel-sticky">
          <div className="lx-stage lx-reel-stage">
            <div className="lx-layer"><img src={layers.interior} alt="" draggable={false} /></div>
            <div className="lx-layer"><img src={layers.frame} alt="" draggable={false} /></div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} className="lx-reel" aria-label={caption}>
      <div className="lx-reel-sticky">
        <div className="lx-bg" />
        <div className="lx-stage-wrap lx-reel-wrap">
          <motion.div className="lx-stage lx-reel-stage" style={{ scale: push }}>
            <motion.div className="lx-par lx-par-still">
              <motion.div className="lx-glow" style={{ opacity: lotusO }} />
              <motion.div className="lx-rays" style={{ ...centre, opacity: raysO, scale: raysS }} />
              <motion.div className="lx-layer lx-interior" style={{ opacity: lotusO, scale: lotusS }}>
                <img src={layers.interior} alt="" draggable={false} />
              </motion.div>
            </motion.div>

            <div className="lx-par lx-par-still">
              <div className="lx-doors" style={doorsBox}>
                <motion.div className="lx-door lx-door-l" style={{ rotateY: doorL }}>
                  <img src={layers.doorLeft} alt="" draggable={false} />
                  <motion.span className="lx-door-shade" style={{ opacity: shade }} />
                </motion.div>
                <motion.div className="lx-door lx-door-r" style={{ rotateY: doorR }}>
                  <img src={layers.doorRight ?? layers.doorLeft} alt="" draggable={false} className={layers.doorRight ? "" : "lx-mirror"} />
                  <motion.span className="lx-door-shade" style={{ opacity: shade }} />
                </motion.div>
                <motion.span className="lx-seam" style={{ opacity: seamO, scaleY: 1, scaleX: seamX }} />
              </div>
              <div className="lx-layer"><img src={layers.frame} alt="" draggable={false} /></div>
            </div>

            <motion.div className="lx-par lx-par-still" style={{ y: garlandY, opacity: garlandO }}>
              {layers.garlandSide && (
                <>
                  <div className="lx-layer"><img src={layers.garlandSide} alt="" draggable={false} className="lx-layer" /></div>
                  <div className="lx-layer lx-mirror"><img src={layers.garlandSide} alt="" draggable={false} className="lx-layer" /></div>
                </>
              )}
              {layers.garlandTop && <div className="lx-layer"><img src={layers.garlandTop} alt="" draggable={false} className="lx-layer" /></div>}
            </motion.div>
            {layers.kalash && (
              <div className="lx-par lx-par-still">
                <div className="lx-layer"><img src={layers.kalash} alt="" draggable={false} /></div>
                <div className="lx-layer"><img src={layers.kalash} alt="" draggable={false} className="lx-mirror" /></div>
              </div>
            )}
            <motion.span className="lx-flare" style={{ ...centre, opacity: flareO, scaleX: flareX }} />
          </motion.div>
        </div>

        <motion.div className="lx-bloom" style={{ opacity: bloom }} />
        <div className="lx-grain" />
        <motion.p className="lx-reel-hint" style={{ opacity: hintO }} lang={lang}>{caption}</motion.p>
        <motion.h2 className="lx-reel-title" style={{ opacity: titleO, y: titleY }} lang={lang}>{inv.copy.title[lang]}</motion.h2>
      </div>
    </section>
  );
}
