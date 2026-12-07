/**
 * Template 07: Peacock Palace. A deep peacock-green night with two peacocks, one on each side, whose tails fan open as the page
 * arrives. Between them a sheet of royal old paper carries the heading and the names; on a wide screen the birds stay at the
 * edges while the invitation scrolls between them, and on a phone they stand at the foot of the first screen.
 */
import { useEffect, useState } from "react";
import type { WeddingData } from "@/data/weddingData";
import { CoupleNames, WeddingHeading } from "@/components/invitation/InvitationSections";
import { RoyalPanels } from "@/components/invitation/RoyalPanels";
import { TexturedSurface } from "@/components/materials/TexturedSurface";
import { CinematicEntrance } from "@/components/motion/CinematicEntrance";
import { MotionStage, ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { POINTER } from "@/components/motion/motionConfig";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { Mandala } from "@/components/ornaments/Mandala";
import { Peacock } from "@/components/ornaments/Peacock";
import { RoyalPaper } from "@/components/ornaments/RoyalPaper";
import "@/styles/stationery-royal.css";

export function PeacockPalaceTemplate({ data }: { data: WeddingData }) {
  const reduced = useReducedMotion();
  const [fanned, setFanned] = useState(false);
  const open = fanned || reduced;

  // the tails fan open a moment after the page arrives
  useEffect(() => {
    const t = window.setTimeout(() => setFanned(true), 900);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <MotionStage className="ro ro-pk" tilt={false}>
      <div className="ro-ground" aria-hidden="true">
        <ParallaxLayer className="ro-ground-tex" depth={0.12} pointer={POINTER.background} fixed>
          <TexturedSurface surface="teal" />
        </ParallaxLayer>
        <div className="ro-ground-mandala">
          <Mandala className="ro-spin-cw" part="outer" fillAlpha={0.05} />
          <Mandala className="ro-spin-ccw" part="inner" fillAlpha={0.05} />
        </div>
        <div className="ro-ground-glow" />
      </div>
      <CinematicEntrance duration={1.4} />

      <section className="ro-pk-hero" aria-label="शुभ विवाह">
        <div className="ro-pk-side ro-pk-l" aria-hidden="true">
          <Peacock open={open} />
        </div>
        <div className="ro-pk-side ro-pk-r" aria-hidden="true">
          <Peacock open={open} flip />
        </div>
        <RoyalPaper className="ro-pk-card" rotate={-0.3}>
          <div className="ro-pk-card-body">
            <WeddingHeading data={data} />
            <span className="st-rule" aria-hidden="true" />
            <CoupleNames data={data} connector="संग" />
          </div>
        </RoyalPaper>
        <p className="ro-cue st-latin" aria-hidden="true">
          Scroll
        </p>
      </section>

      <RoyalPanels data={data} withNames={false} />
      <div className="ro-end" />
    </MotionStage>
  );
}
