/**
 * Template 08: Bansuri Raag. A night under a full moon, a lotus mandala turning slowly behind a bamboo flute, a peacock feather
 * hanging on each side. Touch "बंसी बजाएँ" and the recorded bansuri begins: the finger holes glow in turn, notes drift up from
 * the flute, a shower of petals and feathers falls, and the invitation follows on aged royal paper. The music has its own
 * on/off control in the header; its credit is shown below the flute while it plays (the track is CC BY-SA).
 */
import { useCallback, useEffect, useState } from "react";
import type { WeddingData } from "@/data/weddingData";
import { RoyalPanels } from "@/components/invitation/RoyalPanels";
import { useShell } from "@/components/invitation/InvitationShell";
import { CinematicEntrance } from "@/components/motion/CinematicEntrance";
import { MotionStage } from "@/components/motion/ParallaxLayer";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { BansuriScene } from "@/components/ornaments/scenes";
import "@/styles/stationery-royal.css";

export function BansuriRaagTemplate({ data }: { data: WeddingData }) {
  const reduced = useReducedMotion();
  const { startSound, fx, music } = useShell();
  const [begun, setBegun] = useState(false);
  const shown = begun || reduced;

  // the page stays put until the flute is played
  useEffect(() => {
    document.documentElement.style.overflow = shown ? "" : "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [shown]);

  const begin = useCallback(() => {
    setBegun(true);
    startSound();
    fx.petalBurst();
  }, [startSound, fx]);

  return (
    <MotionStage className="ro ro-bs" tilt={false}>
      <div className="ro-ground" aria-hidden="true">
        <div className="ro-ground-stars" />
        <div className="ro-ground-glow" />
      </div>
      <CinematicEntrance duration={1.4} />

      <section className="ro-bs-hero" aria-label="बंसी राग">
        <BansuriScene playing={shown} />
        <div className="ro-bs-copy">
          <p className="ro-bs-inv st-deva-display">{data.invocation}</p>
          <h1 className="ro-bs-title st-deva-display">{data.heading}</h1>
          <p className="ro-bs-sub st-deva-display">
            {data.groom.shortName} संग {data.bride.shortName}
          </p>
          {!shown && (
            <button type="button" className="ro-bs-play" onClick={begin}>
              <span lang="hi" className="st-deva-display">बंसी बजाएँ</span>
              <span className="st-latin">Play the bansuri</span>
            </button>
          )}
          {shown && music.available && (
            <p className="ro-bs-credit st-latin" data-visible={music.playing ? "" : undefined}>
              Bansuri: “Indian Folk Classical Flute Music (1)” by MayankSingh33, CC BY-SA 4.0, Wikimedia Commons
            </p>
          )}
        </div>
      </section>

      {shown && <RoyalPanels data={data} />}
      <div className="ro-end" />
    </MotionStage>
  );
}
