/**
 * Reading Mode: the whole invitation, shown at once in the order of a printed card. The Ganesh picture is the ceremonial header at
 * its true proportions (it already carries the heading and the mantra), and every other piece of information follows on a plain
 * warm parchment surface (flat colour, no texture), in the same Hindi typography with the same gold rules. The same component
 * serves Scroll Mode on a phone, where each section's reveal plays as it scrolls into view instead of being shown at once.
 */
import { useEffect } from "react";
import { useInView } from "@/components/motion/reveals";
import type { WeddingData } from "@/data/weddingData";
import { DateReveal } from "@/components/fx/DateReveal";
import { SevenVows } from "@/components/fx/SevenVows";
import { AutoScrollToggle } from "@/components/fx/OpeningGate";
import { useFlowAutoScroll } from "@/components/fx/autoScroll";
import { RP_IMAGES, SCENES, sceneLabel } from "./config";
import { RevealProvider } from "./reveal";
import { SceneContent } from "./scenes";

function Section({ i, data, animate }: { i: number; data: WeddingData; animate: boolean }) {
  const [ref, seen] = useInView<HTMLElement>({ threshold: 0.2 });
  return (
    <section ref={ref} id={`rp-sec-${i}`} className="rp-read-sec" aria-label={sceneLabel(i, data)}>
      <RevealProvider play={seen} instant={!animate}>
        {SCENES[i].id === "date" ? <DateReveal data={data} /> : SCENES[i].id === "vows" ? <SevenVows /> : <SceneContent id={SCENES[i].id} data={data} />}
      </RevealProvider>
    </section>
  );
}

export function ReadingMode({ data, animate = false, focusScene = 0, onCinematic, auto, music, onShare }: { data: WeddingData; animate?: boolean; focusScene?: number; /** back to the scroll experience (not offered where the page already is that) */ onCinematic?: () => void; auto?: { running: boolean; toggle: () => void; stop: () => void }; music?: { available: boolean; playing: boolean; toggle: () => void }; onShare?: () => void }) {
  useFlowAutoScroll({ running: Boolean(auto?.running), pxPerSecond: 44, stop: auto?.stop ?? (() => {}) });
  useEffect(() => {
    if (focusScene > 0) document.getElementById(`rp-sec-${focusScene}`)?.scrollIntoView({ block: "start" });
    else window.scrollTo(0, 0);
    // only when the mode opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="rp-read" data-panel>
      {(onCinematic || auto) && (
        <div className="rp-read-bar">
          {onCinematic && (
            <button type="button" className="rp-ctl rp-ctl-text" onClick={onCinematic}>
              Scroll Experience
            </button>
          )}
          {auto && <AutoScrollToggle className="rp-ctl rp-ctl-text" running={auto.running} onToggle={auto.toggle} />}
          {music?.available && (
            <button type="button" className="rp-ctl" onClick={music.toggle} aria-pressed={music.playing} aria-label={music.playing ? "संगीत बंद · Sound off" : "संगीत चालू · Sound on"}>
              {music.playing ? "♪" : "♪̸"}
            </button>
          )}
          {onShare && (
            <button type="button" className="rp-ctl rp-ctl-text" onClick={onShare}>
              Share
            </button>
          )}
        </div>
      )}
      <header className="rp-read-head">
        <img src={RP_IMAGES.ganesh.webp} alt="" width={1672} height={941} decoding="async" fetchPriority="high" />
        <SceneContent id="ganesh" data={data} />
      </header>
      <div className="rp-read-body">
        {SCENES.map((s, i) => (i === 0 ? null : <Section key={s.id} i={i} data={data} animate={animate} />))}
      </div>
    </div>
  );
}
