/**
 * The common body of the five Radha-Krishna templates. A template is a TemplateSpec (its chapters, tempo, camera, how the picture
 * opens, how chapters give way to each other, whether chapters are numbered) plus this component, so the five share one engine and
 * one set of reveal primitives but each keeps its own rhythm.
 *
 *   start screen       one tap: begin with the bansuri, or without; then the page turns itself
 *   wide screen        a pinned full-screen stage: the picture stays put while the chapters change on the parchment, and the
 *                      date reveal and the sacred fire with the seven vows come over it as night scenes
 *   phone, reduced     a natural scrolling page (ResponsiveReadingSurface): the picture as a header, the chapters below it
 *   Read Full          the same page on any screen, with the whole invitation shown in order
 * Auto scroll runs on either; scrolling by hand (wheel, touch, keys) always takes over.
 */
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { OpeningGate } from "@/components/fx/OpeningGate";
import { useAutoScroll, useFlowAutoScroll, useStageAutoScroll } from "@/components/fx/autoScroll";
import { DateOverlay, VowOverlay } from "@/components/fx/StageOverlays";
import { useShell } from "@/components/invitation/InvitationShell";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import type { WeddingData } from "@/data/weddingData";
import { useLang } from "@/lib/useLang";
import { stationeryPath } from "@/lib/stationeryPaths";
import { ActionsProvider } from "@/templates/royalPeacock/scenes";
import { firstNames } from "@/templates/royalPeacock/config";
import { chapterNumber, chapterStep, Tempo } from "./content";
import { ARTWORK, chapterSeconds, poseAt, totalWeight, type Pose, type TemplateSpec } from "./config";
import { ChapterControls } from "./Controls";
import { ResponsiveReadingSurface } from "./Reading";
import { ChapterSwap, RadhaKrishnaStage, useImageReady } from "./Stage";
import { useChapterScroll } from "./useChapterScroll";
import { useShare } from "./useShare";
import "@/templates/royalPeacock/royalPeacock.css";
import "./radhaKrishna.css";

const NARROW = "(max-width: 999px)";
const useNarrow = () =>
  useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(NARROW);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    () => window.matchMedia(NARROW).matches,
    () => false,
  );

export function ChapterExperience({ spec, data }: { spec: TemplateSpec; data: WeddingData }) {
  const reduced = useReducedMotion();
  const narrow = useNarrow();
  const lang = useLang() ?? "en";
  const { music, startSound } = useShell();
  const { share, status } = useShare(data, lang, spec.id);
  const ready = useImageReady(ARTWORK[spec.art].webp);
  const [full, setFull] = useState(false);
  const [started, setStarted] = useState(false);
  const auto = useAutoScroll();

  const wrap = useRef<HTMLDivElement>(null);
  const applyRef = useRef<(p: Pose) => void>(() => {});
  const fill = useRef<HTMLSpanElement>(null);

  const onProgress = useCallback(
    (p: number) => {
      applyRef.current(poseAt(spec.camera, p));
      fill.current?.style.setProperty("--p", p.toFixed(4));
    },
    [spec.camera],
  );

  const stagePinned = !narrow && !reduced && !full;
  const gateOpen = ready && !reduced && !started;
  const { pos, goTo } = useChapterScroll({ wrap, chapters: spec.chapters, enabled: stagePinned && ready, onProgress, smooth: spec.camera === "journey" });

  // the page does not move until the visitor has chosen how to begin
  useEffect(() => {
    document.documentElement.style.overflow = gateOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [gateOpen]);

  const weights = useMemo(() => spec.chapters.map((c) => c.weight), [spec]);
  const seconds = useMemo(() => spec.chapters.map((c) => chapterSeconds(c, spec.tempo)), [spec]);
  useStageAutoScroll({ running: auto.running && stagePinned, wrap, weights, seconds, stop: auto.stop });
  useFlowAutoScroll({ running: auto.running && !stagePinned, pxPerSecond: narrow ? 44 : 52, stop: auto.stop });

  const begin = useCallback(
    (withSound: boolean) => {
      setStarted(true);
      if (withSound) startSound();
      window.scrollTo(0, 0);
      auto.start();
    },
    [startSound, auto],
  );

  const read = useCallback(() => {
    auto.stop();
    setFull(true);
    window.scrollTo(0, 0);
  }, [auto]);
  const toExperience = useCallback(() => {
    auto.stop();
    setFull(false);
    window.scrollTo(0, 0);
  }, [auto]);
  const go = useCallback(
    (i: number) => {
      auto.stop();
      goTo(i);
    },
    [auto, goTo],
  );
  const top = useCallback(() => go(0), [go]);
  const actions = useMemo(() => ({ replay: top, read, share, status }), [top, read, share, status]);

  const rootProps = { "data-template": spec.id, "data-view": stagePinned ? "stage" : "reading", "data-reduced": reduced ? "" : undefined };
  const gate = gateOpen && <OpeningGate names={firstNames(data)} subtitle={data.introTitle} soundAvailable={music.available} onStart={begin} />;

  if (!stagePinned) {
    return (
      <ActionsProvider value={{ replay: toExperience, read, share, status }}>
        <div className="rp-root rk-root" {...rootProps}>
          {gate}
          <ResponsiveReadingSurface spec={spec} data={data} animate={!reduced} music={music} onShare={share} status={status} onExperience={toExperience} canReturn={!narrow && !reduced} auto={auto} />
        </div>
      </ActionsProvider>
    );
  }

  const def = spec.chapters[pos.i];
  const dateOn = def.id === "date" || (def.id === "coupledate" && pos.step === 1);
  const vowsOn = def.id === "vows" || (def.id === "programvows" && pos.step >= 1);
  const vowStep = Math.max(0, def.id === "vows" ? pos.step : pos.step - 1);
  return (
    <ActionsProvider value={actions}>
      <div className="rp-root rk-root" {...rootProps}>
        {gate}
        {pos.i === 0 && ready && started && (
          <button type="button" className="rk-skip" onClick={read}>
            Skip Animation
          </button>
        )}
        <div ref={wrap} className="rk-wrap" style={{ height: `${totalWeight(spec) * 100}svh` }}>
          <div className="rk-sticky">
            <div className="rk-stage-wrap">
              <RadhaKrishnaStage spec={spec} ready={ready} sweepKey={pos.i} applyRef={applyRef}>
                <div className="rk-safe">
                  <ChapterSwap
                    k={`${pos.i}:${pos.step}`}
                    variant={spec.swap}
                    render={(key) => {
                      const [i, s] = key.split(":").map(Number);
                      const d = spec.chapters[i] ?? def;
                      const n = chapterNumber(spec, i);
                      return (
                        <Tempo spec={spec}>
                          {n && (
                            <p className="rk-chno" lang="en">
                              {n}
                            </p>
                          )}
                          {chapterStep(spec, d, data, s)}
                        </Tempo>
                      );
                    }}
                  />
                </div>
                <DateOverlay data={data} active={dateOn} />
                <VowOverlay step={vowStep} active={vowsOn} />
              </RadhaKrishnaStage>
            </div>
            <ChapterControls chapters={spec.chapters} active={pos.i} named={spec.namedMarkers} fillRef={fill} music={music} status={status} templatesHref={stationeryPath(lang)} onGo={go} onTop={top} onRead={read} onShare={share} auto={auto} />
          </div>
        </div>
      </div>
    </ActionsProvider>
  );
}
