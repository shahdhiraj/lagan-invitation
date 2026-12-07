/**
 * Template 05: Royal Torn Parchment. A wide sheet of handmade paper is unfurled sideways by scrolling (a rolled edge travels
 * along its leading side), the title, the heading and the names come up in turn, and then six torn papers lie one over another,
 * each carrying a chapter. The paper underneath settles and dims as the next one covers it.
 */
import { useState } from "react";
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
  ContactAction,
} from "@/components/invitation/InvitationSections";
import { DateReveal } from "@/components/fx/DateReveal";
import { SevenVows } from "@/components/fx/SevenVows";
import { RealisticPaper } from "@/components/materials/RealisticPaper";
import { TexturedSurface } from "@/components/materials/TexturedSurface";
import { CinematicEntrance } from "@/components/motion/CinematicEntrance";
import { MotionStage, ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { MaskReveal, TextReveal } from "@/components/motion/reveals";
import { ScrollScene } from "@/components/motion/ScrollScene";
import { useReducedMotion } from "@/components/motion/useReducedMotion";

export function RoyalParchmentTemplate({ data }: { data: WeddingData }) {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState(0);
  const p = reduced ? 3 : phase;

  // `stage` marks a dark stage with its own ground (date reveal, vows) laid among the papers
  const chapters: { key: string; label: string; node: React.ReactNode; stage?: boolean }[] = [
    {
      key: "opening",
      label: "I · पावन आरंभ",
      node: (
        <>
          <GaneshMantra data={data} />
          <IntroMessage data={data} />
        </>
      ),
    },
    { key: "couple", label: "II · वर एवं वधू", node: <CoupleNames data={data} connector="संग" /> },
    { key: "date", label: "", node: <DateReveal data={data} />, stage: true },
    { key: "families", label: "III · परिवार", node: <FamilyDetails data={data} /> },
    { key: "events", label: "IV · मांगलिक कार्यक्रम", node: <CeremonyTimeline data={data} /> },
    { key: "vows", label: "", node: <SevenVows />, stage: true },
    {
      key: "baraat",
      label: "V · बारात एवं स्थान",
      node: (
        <>
          <BaraatDetails data={data} />
          <LocationAndContact data={data} />
        </>
      ),
    },
    {
      key: "closing",
      label: "VI · आशीर्वाद",
      node: (
        <>
          <InvitationClosing data={data} />
          <ContactAction data={data} />
        </>
      ),
    },
  ];

  return (
    <MotionStage className="st-tp" tilt={false}>
      <div className="st-tp-bg" aria-hidden="true">
        <ParallaxLayer className="st-tp-ground" depth={0.14} fixed>
          <TexturedSurface surface="wine" />
        </ParallaxLayer>
      </div>
      <CinematicEntrance duration={1.5} />

      <ScrollScene
        className="st-tp-hero"
        build={({ ScrollTrigger, root, q }) => {
          const wrap = q("[data-tp-sheet]")[0];
          const set = (u: number) => wrap.style.setProperty("--u", u.toFixed(4));
          set(0.1);
          ScrollTrigger.create({
            trigger: root,
            start: "top top",
            end: "+=135%",
            pin: true,
            scrub: 0.7,
            anticipatePin: 1,
            onUpdate: (self) => {
              const pr = self.progress;
              // the sheet is fully open before the wide title arrives, so the rolled edge never covers a word
              set(0.1 + 0.9 * Math.min(1, pr / 0.45));
              setPhase(pr < 0.36 ? 0 : pr < 0.47 ? 1 : pr < 0.64 ? 2 : 3);
            },
          });
        }}
      >
        <div className="st-tp-stage">
          <div className="st-tp-sheetwrap" data-tp-sheet style={reduced ? { ["--u" as string]: 1 } : undefined}>
            <RealisticPaper tone="parchment" torn rotate={-0.5} className="st-tp-sheet" shadow={1.2}>
              <div className="st-tp-hero-copy">
                <MaskReveal as="p" lines={["एक पावन बंधन"]} className="st-tp-kicker st-deva-display" trigger={p >= 1} />
                <MaskReveal as="h1" lines={[data.heading]} className="st-tp-title st-deva-display" trigger={p >= 2} />
                <MaskReveal as="p" lines={[`${data.groom.shortName}  एवं  ${data.bride.shortName}`]} className="st-tp-names st-deva-display" trigger={p >= 3} delay={0.1} />
              </div>
            </RealisticPaper>
            <span className="st-tp-roll" aria-hidden="true" />
          </div>
          <TextReveal as="p" className="st-tp-scrollcue st-latin" blur={false}>
            Scroll to unfurl
          </TextReveal>
        </div>
      </ScrollScene>

      <ScrollScene
        className="st-tp-stack"
        build={({ gsap, q }) => {
          const papers = q("[data-tp-paper]");
          papers.forEach((paper, i) => {
            if (i > 0) {
              const prev = papers[i - 1];
              gsap.fromTo(prev, { scale: 1, }, { scale: 0.962, ease: "none", scrollTrigger: { trigger: paper, start: "top 88%", end: "top 12%", scrub: true } });
            }
            const label = paper.querySelector(".st-tp-label");
            if (label) gsap.fromTo(label, { y: 26 }, { y: -8, ease: "none", scrollTrigger: { trigger: paper, start: "top bottom", end: "top 30%", scrub: true } });
          });
        }}
      >
        {chapters.map((c, i) => (
          <div key={c.key} className={`st-tp-paperwrap ${c.stage ? "st-tp-stagewrap" : ""}`} data-tp-paper style={{ zIndex: i + 1, ["--lean" as string]: c.stage ? "0px" : i % 2 ? "2.2vw" : "-2.2vw" }}>
            {c.stage ? (
              c.node
            ) : (
              <RealisticPaper tone={i % 3 === 1 ? "cream" : "parchment"} torn rotate={i % 2 ? 0.45 : -0.45} className="st-tp-paper" shadow={1.1}>
                <p className="st-tp-label st-latin">{c.label}</p>
                {c.node}
              </RealisticPaper>
            )}
          </div>
        ))}
        <div className="st-tp-end" />
      </ScrollScene>
    </MotionStage>
  );
}
