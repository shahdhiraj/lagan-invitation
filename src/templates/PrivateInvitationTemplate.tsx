/**
 * Template 02: Private Royal Invitation. A quiet editorial opening on dark burgundy: slow masked type, an ivory envelope that
 * moves toward you as you scroll, and a gold seal to break. The card slides out, the names take the whole screen, and the
 * details arrive on separate sheets of cream paper.
 */
import { useCallback, useEffect, useState } from "react";
import type { WeddingData } from "@/data/weddingData";
import {
  BaraatDetails,
  CeremonyTimeline,
  CoupleNames,
  FamilyDetails,
  GaneshMantra,
  IntroMessage,
  InvitationClosing,
  LocationAndContact,
} from "@/components/invitation/InvitationSections";
import { useShell } from "@/components/invitation/InvitationShell";
import { DateReveal } from "@/components/fx/DateReveal";
import { SevenVows } from "@/components/fx/SevenVows";
import { GoldEmboss } from "@/components/materials/GoldEmboss";
import { PhysicalEnvelope } from "@/components/materials/PhysicalEnvelope";
import { RealisticPaper } from "@/components/materials/RealisticPaper";
import { TexturedSurface } from "@/components/materials/TexturedSurface";
import { WaxSeal } from "@/components/materials/WaxSeal";
import { CinematicEntrance } from "@/components/motion/CinematicEntrance";
import { POINTER } from "@/components/motion/motionConfig";
import { MotionStage, ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { MaskReveal, TextReveal } from "@/components/motion/reveals";
import { ScrollScene } from "@/components/motion/ScrollScene";
import { useReducedMotion } from "@/components/motion/useReducedMotion";

export function PrivateInvitationTemplate({ data }: { data: WeddingData }) {
  const [open, setOpen] = useState(false);
  const [settled, setSettled] = useState(false);
  const [intro, setIntro] = useState(false);
  const reduced = useReducedMotion();
  const { startSound, fx } = useShell();
  const first = (n: string) => n.split(" ")[0];

  useEffect(() => {
    const t = window.setTimeout(() => setIntro(true), 350);
    return () => window.clearTimeout(t);
  }, []);

  // the page stays put while the envelope is being opened; before that the guest can scroll the opening scene
  useEffect(() => {
    const el = document.documentElement;
    el.style.overflow = open && !settled ? "hidden" : "";
    return () => {
      el.style.overflow = "";
    };
  }, [open, settled]);

  const openIt = useCallback(() => {
    setOpen(true);
    startSound();
    fx.petalBurst();
    if (reduced) setSettled(true);
  }, [reduced, startSound, fx]);

  // `true` marks a dark stage that carries its own ground (the date reveal and the vows) instead of a sheet of paper
  const panels: [string, React.ReactNode, boolean?][] = [
    ["intro", <><GaneshMantra data={data} /><IntroMessage data={data} /></>],
    ["date", <DateReveal data={data} />, true],
    ["families", <FamilyDetails data={data} />],
    ["events", <CeremonyTimeline data={data} />],
    ["vows", <SevenVows />, true],
    ["baraat", <BaraatDetails data={data} />],
    ["place", <LocationAndContact data={data} />],
    ["closing", <InvitationClosing data={data} />],
  ];

  return (
    <MotionStage className="st-pv" tilt={!open}>
      <div className="st-pv-bg" aria-hidden="true">
        <ParallaxLayer className="st-pv-ground" depth={0.12} pointer={POINTER.background} fixed>
          <TexturedSurface surface="wine" />
        </ParallaxLayer>
        <div className="st-pv-glow" />
      </div>
      <CinematicEntrance duration={1.6} />

      <ScrollScene
        className={`st-pv-hero ${settled ? "is-settled" : ""}`}
        build={({ gsap, q, root }) => {
          const copy = q("[data-pv-copy]")[0];
          const env = q("[data-pv-env]")[0];
          const common = { trigger: root, start: "top top", end: "bottom top", scrub: 0.8 };
          gsap.to(copy, { y: -110, ease: "none", scrollTrigger: common });
          gsap.fromTo(env, { scale: 1, y: 0 }, { scale: 1.2, y: -70, ease: "none", scrollTrigger: common });
          // the envelope leaves before the names arrive: they are never read over it
          gsap.to(env, { opacity: 0, ease: "none", scrollTrigger: { trigger: root, start: "10% top", end: "40% top", scrub: true } });
        }}
      >
        <div className="st-pv-copy" data-pv-copy data-faded={open ? "" : undefined}>
          <MaskReveal as="h1" className="st-pv-heading st-bodoni" lines={["A CELEBRATION", "WRITTEN IN", "DESTINY"]} trigger={intro} delay={0.15} lang="en" />
          <TextReveal as="p" className="st-pv-sub st-deva-display" delay={0.9}>
            {first(data.groom.shortName)} एवं {first(data.bride.shortName)} के शुभ विवाह में आपका सादर आमंत्रण
          </TextReveal>
        </div>
        <div className="st-pv-env" data-pv-env>
          <PhysicalEnvelope
            open={open}
            onToggle={openIt}
            variant="ivory"
            ariaLabel="निमंत्रण खोलें: सुनहरी मुहर को स्पर्श करें"
            sink={1.2}
            restHeight={0.8}
            seal={<WaxSeal initials={data.sealInitials} tone="gold" size="var(--seal)" seed={9} />}
            rise={(box) => Math.max(0, box.top + box.height * 0.06 - window.innerHeight * 0.1)}
            onOpened={() => setSettled(true)}
            letter={
              <RealisticPaper tone="ivory" rotate={0.3} className="st-pv-card">
                <GoldEmboss as="p" className="st-pv-card-inv st-deva-display">{data.invocation}</GoldEmboss>
                <p className="st-pv-card-title st-deva-display">{data.heading}</p>
                <p className="st-pv-card-line st-deva-text">आपका सादर आमंत्रण</p>
              </RealisticPaper>
            }
          />
          {!open && (
            <p className="st-pv-hint st-latin" aria-hidden="true">
              Break the seal
            </p>
          )}
        </div>
      </ScrollScene>

      {open && (
        <div className="st-pv-after">
          <section className="st-pv-names" aria-label="वर एवं वधू">
            <p className="st-pv-names-eyebrow st-deva-display">{data.heading}</p>
            <CoupleNames data={data} connector="संग" />
          </section>
          {panels.map(([key, node, stage], i) =>
            stage ? (
              <div key={key} className="st-pv-fx">
                {node}
              </div>
            ) : (
              <RealisticPaper key={key} tone="cream" rotate={i % 2 ? 0.22 : -0.22} className="st-pv-panel">
                {node}
              </RealisticPaper>
            ),
          )}
          <div className="st-pv-end" />
        </div>
      )}
    </MotionStage>
  );
}
