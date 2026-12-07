/**
 * ResponsiveReadingSurface and Full Invitation mode: the same invitation as one natural, scrolling page. The original artwork,
 * whole and at its true proportions, is the ceremonial header (it already carries the heading, so none is typed again), and every
 * chapter follows on a plain warm parchment colour in the same Hindi type with the same gold rules. This is what a phone gets
 * (no pinned stage, no tiny text squeezed beside the figures), what Read Full Invitation shows on any screen, and what a visitor
 * who asked for reduced motion opens with. Each section's reveal plays as it scrolls into view, or is simply shown (`instant`).
 */
import { useEffect, useRef, useState } from "react";
import { AutoScrollToggle } from "@/components/fx/OpeningGate";
import { useInView } from "@/components/motion/reveals";
import type { WeddingData } from "@/data/weddingData";
import { RevealProvider } from "@/templates/royalPeacock/reveal";
import { chapterFull, chapterNumber, Tempo } from "./content";
import type { TemplateSpec } from "./config";
import { ChapterProgress, ShareButton, SoundToggle, type Music } from "./Controls";
import { ARTWORK } from "./config";

function Section({ i, spec, data, animate }: { i: number; spec: TemplateSpec; data: WeddingData; animate: boolean }) {
  const [ref, seen] = useInView<HTMLElement>({ threshold: 0.2 });
  const def = spec.chapters[i];
  const num = chapterNumber(spec, i);
  return (
    <section ref={ref} id={`rk-sec-${i}`} className="rk-read-sec" aria-label={def.label} data-sec={i}>
      {num && (
        <p className="rk-chno" lang="en">
          {num}
        </p>
      )}
      {animate ? (
        <Tempo spec={spec}>
          <RevealProvider play={seen}>{chapterFull(spec, def, data)}</RevealProvider>
        </Tempo>
      ) : (
        <RevealProvider instant>{chapterFull(spec, def, data)}</RevealProvider>
      )}
    </section>
  );
}

export function ResponsiveReadingSurface({ spec, data, animate, music, onShare, status, onExperience, canReturn, auto }: { spec: TemplateSpec; data: WeddingData; animate: boolean; music: Music; onShare: () => void; status: string; onExperience?: () => void; canReturn: boolean; auto: { running: boolean; toggle: () => void } }) {
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);

  // which section is being read, for the markers
  useEffect(() => {
    const els = root.current?.querySelectorAll<HTMLElement>("[data-sec]");
    if (!els?.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.sec));
        });
      },
      { rootMargin: "-35% 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const go = (i: number) => document.getElementById(`rk-sec-${Math.max(0, Math.min(spec.chapters.length - 1, i))}`)?.scrollIntoView({ behavior: animate ? "smooth" : "auto", block: "start" });

  return (
    <div ref={root} className="rk-read">
      <div className="rk-read-bar">
        <ChapterProgress chapters={spec.chapters} active={active} named={spec.namedMarkers} onGo={go} />
        <div className="rk-tools">
          {canReturn && onExperience && (
            <button type="button" className="rk-ctl rk-ctl-text" onClick={onExperience}>
              Cinematic Mode
            </button>
          )}
          <AutoScrollToggle className="rk-ctl rk-ctl-text" running={auto.running} onToggle={auto.toggle} />
          <SoundToggle music={music} />
          <ShareButton onShare={onShare} />
        </div>
      </div>
      <header className="rk-read-head">
        <img src={ARTWORK[spec.art].webp} alt={ARTWORK[spec.art].alt} lang="hi" width={1672} height={941} decoding="async" fetchPriority="high" />
      </header>
      <div className="rk-read-body" data-panel>
        {spec.chapters.map((_, i) => (
          <Section key={i} i={i} spec={spec} data={data} animate={animate} />
        ))}
        {status && (
          <p className="rk-status rk-status-read" role="status">
            {status}
          </p>
        )}
      </div>
    </div>
  );
}
