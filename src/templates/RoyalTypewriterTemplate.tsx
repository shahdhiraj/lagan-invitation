/**
 * Template 03: Royal Typewriter Story. A photographed machine types the invitation onto ageing paper in six chapters. The
 * stage is pinned for a limited stretch of scroll (about four screens); scrolling lets the next chapter be typed, and the
 * paper advances one block at a time as the roller turns. Text appears cluster by cluster (never code point by code point),
 * so Devanagari conjuncts always form correctly. "Read Full Letter" leads to the whole invitation as a plain page.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { WeddingData } from "@/data/weddingData";
import { telHref } from "@/data/weddingData";
import { InvitationDocument } from "@/components/invitation/InvitationSections";
import { DateReveal } from "@/components/fx/DateReveal";
import { SevenVows } from "@/components/fx/SevenVows";
import { RealisticPaper } from "@/components/materials/RealisticPaper";
import { TexturedSurface } from "@/components/materials/TexturedSurface";
import { CinematicEntrance } from "@/components/motion/CinematicEntrance";
import { MotionStage, ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { TypewriterReveal } from "@/components/motion/reveals";
import { ScrollScene } from "@/components/motion/ScrollScene";
import { SOURCES } from "@/components/motion/motionConfig";
import { useReducedMotion } from "@/components/motion/useReducedMotion";

type Block = { text: string; kind: "head" | "line" | "para"; chapter: number };

const CHAPTER_NAMES = ["निमंत्रण", "वर", "वधू", "कार्यक्रम", "यात्रा", "आशीर्वाद"];

function buildBlocks(d: WeddingData): Block[] {
  const b: Block[] = [];
  const add = (chapter: number, kind: Block["kind"], text: string) => b.push({ chapter, kind, text });
  add(0, "head", d.invocation);
  add(0, "head", d.introTitle);
  add(0, "head", `${d.groom.shortName} एवं ${d.bride.shortName}`);
  add(0, "line", d.salutation);
  add(0, "para", d.introBody);
  add(1, "head", "वर पक्ष");
  add(1, "para", d.groom.name);
  add(1, "line", `पिता: ${d.groom.father}`);
  add(1, "line", `माता: ${d.groom.mother}`);
  add(1, "para", d.groom.address.join(", "));
  add(2, "head", "वधू पक्ष");
  add(2, "para", d.bride.name);
  add(2, "line", `पिता: ${d.bride.father}`);
  add(2, "line", `माता: ${d.bride.mother}`);
  add(2, "para", d.bride.address.join(", "));
  // the dates are not typed here: they are revealed on the stage that follows the story
  add(3, "head", "मांगलिक कार्यक्रम");
  d.events.forEach((e) => add(3, "para", e.title));
  add(4, "head", "बारात प्रस्थान");
  add(4, "para", d.baraat.departure);
  add(4, "para", `से: ${d.baraat.from}`);
  add(4, "para", `गंतव्य: ${d.baraat.destination}`);
  add(5, "para", d.closingMessage);
  add(5, "head", d.closingBlessing);
  add(5, "line", `संपर्क: ${d.contact.name}`);
  add(5, "line", d.contact.mobile);
  return b;
}

export function RoyalTypewriterTemplate({ data }: { data: WeddingData }) {
  const reduced = useReducedMotion();
  const blocks = useMemo(() => buildBlocks(data), [data]);
  const lastOf = useMemo(() => CHAPTER_NAMES.map((_, c) => blocks.reduce((m, b, i) => (b.chapter === c ? i : m), 0)), [blocks]);
  const [chapter, setChapter] = useState(0);
  const [current, setCurrent] = useState(reduced ? lastOf[0] + 1 : 0);
  const [run, setRun] = useState(0);
  const [y, setY] = useState(0);
  const win = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLElement | null)[]>([]);
  const vibe = useRef<HTMLDivElement>(null);
  const limit = reduced ? lastOf[0] : lastOf[chapter];
  const done = current > lastOf[5];

  // the roller: advance the paper so the block being typed sits just above the platen line
  useEffect(() => {
    const w = win.current;
    const el = items.current[Math.min(current, blocks.length - 1)];
    if (!w || !el) return;
    const bottom = el.offsetTop + el.offsetHeight;
    setY(w.clientHeight - 14 - bottom);
  }, [current, blocks.length, run]);

  const tick = useCallback(() => {
    vibe.current?.animate?.([{ transform: "translate(0,0)" }, { transform: "translate(0.5px,-0.3px)" }, { transform: "translate(0,0)" }], { duration: 70 });
  }, []);

  const replay = () => {
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    setChapter(0);
    setCurrent(0);
    setRun((r) => r + 1);
  };
  const readFull = () => document.getElementById("st-tw-letter")?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });

  return (
    <MotionStage className="st-tw" tilt={false}>
      <div className="st-tw-bg" aria-hidden="true">
        <TexturedSurface surface="wine" />
      </div>
      <CinematicEntrance duration={1.5} />
      <ScrollScene
        className="st-tw-scene"
        deps={[run]}
        build={({ ScrollTrigger, root }) => {
          ScrollTrigger.create({
            trigger: root,
            start: "top top",
            end: `+=${CHAPTER_NAMES.length * 62}%`,
            pin: true,
            anticipatePin: 1,
            onUpdate: (self) => setChapter(Math.min(CHAPTER_NAMES.length - 1, Math.floor(self.progress * CHAPTER_NAMES.length))),
          });
        }}
      >
        <div className="st-tw-stage">
          <p className="st-tw-chapter st-deva-text" aria-live="polite">
            <span>अध्याय {chapter + 1} / {CHAPTER_NAMES.length}</span> · {CHAPTER_NAMES[chapter]}
          </p>
          <ParallaxLayer className="st-tw-machine" pointer={7} depth={1}>
            {/* the photo and its burgundy tint are faded together, as one picture */}
            <div className="st-tw-cut">
              <img className="st-tw-photo" src={SOURCES.typewriter} alt="बरगंडी रंग की पुरानी टाइपराइटर मशीन" width={1700} height={1220} decoding="async" fetchPriority="high" />
            </div>
            <div ref={win} className="st-tw-window">
              <div ref={vibe} className="st-tw-vibe">
                <div className="st-tw-advance" style={{ transform: `translateY(${y}px)` }}>
                  <RealisticPaper tone="cream" className="st-tw-paper" shadow={0.4}>
                    <div className="st-tw-text">
                      {blocks.map((b, i) => (
                        <p
                          key={`${run}-${i}`}
                          ref={(el) => {
                            items.current[i] = el;
                          }}
                          className="st-tw-block st-deva-text"
                          data-kind={b.kind}
                          data-gap={i > 0 && blocks[i - 1].chapter !== b.chapter ? "" : undefined}
                        >
                          <TypewriterReveal
                            text={b.text}
                            speed={b.kind === "para" ? 34 : 52}
                            instant={i < current}
                            active={i === current && i <= limit}
                            onTick={tick}
                            onDone={() => window.setTimeout(() => setCurrent((c) => (c === i ? i + 1 : c)), 320)}
                          />
                        </p>
                      ))}
                    </div>
                  </RealisticPaper>
                </div>
              </div>
            </div>
          </ParallaxLayer>
          <div className="st-tw-tools">
            <button type="button" className="st-tw-btn" onClick={readFull}>
              Read Full Letter
            </button>
            <button type="button" className="st-tw-btn" onClick={replay}>
              Replay Story
            </button>
            {done && (
              <a className="st-tw-btn st-deva-text" href={telHref(data.contact.mobile)}>
                ☎ {data.contact.mobile}
              </a>
            )}
          </div>
        </div>
      </ScrollScene>

      <section className="st-tw-fx" aria-label="शुभ तिथि और सात वचन">
        <DateReveal data={data} />
        <SevenVows />
      </section>

      <section id="st-tw-letter" className="st-tw-letter" aria-label="पूरा निमंत्रण पत्र">
        <RealisticPaper tone="ivory" rotate={-0.2} className="st-tw-letter-paper">
          <InvitationDocument data={data} />
        </RealisticPaper>
      </section>
    </MotionStage>
  );
}
