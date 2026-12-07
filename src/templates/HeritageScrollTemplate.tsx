/**
 * Template 04: Heritage Royal Scroll. A parchment proclamation, rolled and sealed in gold wax on a burgundy ground. Tap the seal:
 * it lifts from the paper, the parchment is let out downward with its rolled lower edge travelling with it, the ink comes up,
 * and the opened scroll is simply the page.
 */
import { useCallback, useEffect, useState } from "react";
import type { WeddingData } from "@/data/weddingData";
import { InvitationDocument } from "@/components/invitation/InvitationSections";
import { SevenVows } from "@/components/fx/SevenVows";
import { useShell } from "@/components/invitation/InvitationShell";
import { ParchmentScroll } from "@/components/materials/ParchmentScroll";
import { TexturedSurface } from "@/components/materials/TexturedSurface";
import { WaxSeal } from "@/components/materials/WaxSeal";
import { CinematicEntrance } from "@/components/motion/CinematicEntrance";
import { POINTER } from "@/components/motion/motionConfig";
import { MotionStage, ParallaxLayer } from "@/components/motion/ParallaxLayer";

export function HeritageScrollTemplate({ data }: { data: WeddingData }) {
  const [open, setOpen] = useState(false);
  const { startSound, fx } = useShell();

  useEffect(() => {
    // a rolled scroll fits the screen: nothing to scroll until it is open
    document.documentElement.style.overflow = open ? "" : "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  const unseal = useCallback(() => {
    setOpen(true);
    startSound();
    fx.petalBurst();
  }, [startSound, fx]);

  return (
    <MotionStage className="st-hs" tilt={false}>
      <div className="st-hs-bg" aria-hidden="true">
        <ParallaxLayer className="st-hs-ground" depth={0.1} pointer={POINTER.background} fixed>
          <TexturedSurface />
        </ParallaxLayer>
        <div className="st-hs-light" />
      </div>
      <CinematicEntrance duration={1.5} />
      <div className="st-hs-main">
        <ParchmentScroll
          open={open}
          onToggle={unseal}
          ariaLabel="निमंत्रण पत्र खोलें: मुहर तोड़ें"
          seal={<WaxSeal initials={data.sealInitials} tone="gold" size="var(--hs-seal)" seed={5} />}
        >
          <InvitationDocument data={data} className="st-hs-doc" reveal />
        </ParchmentScroll>
        {open && (
          <div className="st-hs-vows">
            <SevenVows />
          </div>
        )}
        <div className="st-hs-foot" aria-hidden="true" />
      </div>
    </MotionStage>
  );
}
