/**
 * Template 06: Royal Mandala Durbar. A carved palace gate stands closed on a maroon ground under two great golden mandalas
 * that turn against each other. Touch the gate: the doors, which together show one mandala, swing inward and the light behind
 * them shows the heading and the names. The rest of the invitation follows on aged royal paper with mandala corners.
 */
import { useCallback, useEffect, useState } from "react";
import type { WeddingData } from "@/data/weddingData";
import { RoyalPanels } from "@/components/invitation/RoyalPanels";
import { useShell } from "@/components/invitation/InvitationShell";
import { TexturedSurface } from "@/components/materials/TexturedSurface";
import { CinematicEntrance } from "@/components/motion/CinematicEntrance";
import { POINTER } from "@/components/motion/motionConfig";
import { MotionStage, ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { Mandala } from "@/components/ornaments/Mandala";
import { MandalaArch } from "@/components/ornaments/scenes";
import "@/styles/stationery-royal.css";

export function RoyalMandalaTemplate({ data }: { data: WeddingData }) {
  const reduced = useReducedMotion();
  const { startSound, fx } = useShell();
  const [open, setOpen] = useState(false);
  const shown = open || reduced;

  // the page stays put until the gate is open
  useEffect(() => {
    document.documentElement.style.overflow = shown ? "" : "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [shown]);

  const openIt = useCallback(() => {
    setOpen(true);
    startSound();
    fx.petalBurst();
  }, [startSound, fx]);

  return (
    <MotionStage className="ro ro-md" tilt={false}>
      <div className="ro-ground" aria-hidden="true">
        <ParallaxLayer className="ro-ground-tex" depth={0.12} pointer={POINTER.background} fixed>
          <TexturedSurface surface="wine" />
        </ParallaxLayer>
        <div className="ro-ground-mandala">
          <Mandala className="ro-spin-cw" part="outer" fillAlpha={0.06} />
          <Mandala className="ro-spin-ccw" part="inner" fillAlpha={0.06} />
        </div>
        <div className="ro-ground-glow" />
      </div>
      <CinematicEntrance duration={1.4} />

      <section className="ro-hero" aria-label="शुभ विवाह">
        <MandalaArch data={data} open={shown} onOpen={openIt} />
        <p className="ro-hint" data-visible={shown ? undefined : ""} aria-hidden={shown}>
          <span lang="hi" className="st-deva-display">राज दरबार के द्वार खोलें</span>
          <span className="st-latin">Touch the gate to open</span>
        </p>
      </section>

      {shown && <RoyalPanels data={data} withNames={false} />}
      <div className="ro-end" />
    </MotionStage>
  );
}
