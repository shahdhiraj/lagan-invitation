/**
 * The scroll experience of Royal Peacock Wedding (there is no play button). On a wide screen the stage fills the page and is
 * pinned (CSS sticky, so the page still scrolls normally and can be scrolled back); GSAP ScrollTrigger maps the scroll position
 * to the scene (each scene gets a share of the page, more for a long paragraph) and, smoothed with a 0.8s scrub, to a barely-there
 * camera on the flattened picture: at most 1.5% of zoom and 4px of travel. A faint pointer parallax (desktop mouse only) adds up to
 * 4px more. Each scene's words reveal as it is entered, and are lifted away as it is left. On a phone the pinned stage is skipped:
 * the invitation flows down the page as Reading Mode, each section revealing as it scrolls into view.
 */
import { useCallback, useEffect, useMemo, useRef } from "react";
import type { WeddingData } from "@/data/weddingData";
import { useStageAutoScroll } from "@/components/fx/autoScroll";
import { DateOverlay, VowOverlay } from "@/components/fx/StageOverlays";
import { gsap, ScrollTrigger } from "@/components/motion/ScrollScene";
import { useFinePointer, useReducedMotion } from "@/components/motion/useReducedMotion";
import { SCENES, sceneLabel, scrollWeights, stepOf } from "./config";
import { ScrollControls } from "./Controls";
import { ReadingMode } from "./ReadingMode";
import { RevealProvider } from "./reveal";
import { SceneContent } from "./scenes";
import { SceneTextTransition } from "./SceneTextTransition";
import { InvitationStage } from "./Stage";

type Music = { available: boolean; playing: boolean; toggle: () => void };

export function ScrollInvitation({ data, durations, scene, step, onPos, narrow, onRead, music, status, onShare, templatesHref, auto }: { data: WeddingData; durations: number[]; scene: number; step: number; onPos: (i: number, step: number) => void; narrow: boolean; onRead: () => void; music: Music; status: string; onShare: () => void; templatesHref: string; auto: { running: boolean; toggle: () => void; stop: () => void } }) {
  const reduced = useReducedMotion();
  const fine = useFinePointer();
  const wrap = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const weights = useMemo(() => scrollWeights(durations), [durations]);
  const total = weights.reduce((a, b) => a + b, 0);
  const cum = useMemo(() => weights.reduce<number[]>((a, w, i) => [...a, i === 0 ? 0 : a[i - 1] + weights[i - 1]], []), [weights]);
  const sceneRef = useRef(`${scene}:${step}`);
  const onPosRef = useRef(onPos);
  useEffect(() => {
    onPosRef.current = onPos;
  });
  // seconds for each scene when the page turns itself
  const seconds = useMemo(() => durations.map((d) => Math.max(5, d)), [durations]);
  useStageAutoScroll({ running: auto.running && !narrow, wrap, weights, seconds, stop: auto.stop });

  // pointer parallax: desktop mouse only, a few pixels, written to the camera element and nothing else
  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!fine || reduced || e.pointerType !== "mouse") return;
      const cam = stage.current?.querySelector<HTMLElement>(".rp-cam");
      if (!cam) return;
      const r = e.currentTarget.getBoundingClientRect();
      cam.style.setProperty("--px", (((e.clientX - r.left) / r.width - 0.5) * -4).toFixed(2));
      cam.style.setProperty("--py", (((e.clientY - r.top) / r.height - 0.5) * -3).toFixed(2));
    },
    [fine, reduced],
  );

  useEffect(() => {
    const el = wrap.current;
    if (!el || narrow) return;
    const proxy = { p: 0 };
    const range = () => el.offsetHeight - window.innerHeight;
    // open where the guest was: put the page where this scene begins
    const startScene = Number(sceneRef.current.split(":")[0]);
    if (startScene > 0) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + (cum[startScene] / total) * range() + 2);
    const ctx = gsap.context(() => {
      gsap.to(proxy, {
        p: 1,
        ease: "none",
        onUpdate: () => {
          fill.current?.style.setProperty("--p", proxy.p.toFixed(4));
          if (reduced) return;
          const cam = stage.current?.querySelector<HTMLElement>(".rp-cam");
          if (!cam) return;
          cam.style.setProperty("--cs", (1 + 0.015 * Math.sin(proxy.p * Math.PI * 0.5 + 0.0001)).toFixed(4));
          cam.style.setProperty("--cx", (-4 * proxy.p).toFixed(2));
          cam.style.setProperty("--cy", (-3 * proxy.p).toFixed(2));
        },
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: 0.8,
          onUpdate: (self) => {
            const at = self.progress * total;
            let idx = 0;
            for (let i = 0; i < cum.length; i++) if (at >= cum[i]) idx = i;
            const st = stepOf(idx, (at - cum[idx]) / weights[idx]);
            const key = `${idx}:${st}`;
            if (key !== sceneRef.current) {
              sceneRef.current = key;
              onPosRef.current(idx, st);
            }
          },
        },
      });
    }, el);
    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    return () => {
      window.clearTimeout(refresh);
      ctx.revert();
    };
  }, [cum, total, narrow, reduced, weights]);

  const go = useCallback(
    (i: number) => {
      const el = wrap.current;
      if (!el) return;
      const k = Math.max(0, Math.min(SCENES.length - 1, i));
      const top = el.getBoundingClientRect().top + window.scrollY + (k === 0 ? 0 : ((cum[k] + 0.02) / total) * (el.offsetHeight - window.innerHeight));
      auto.stop();
      sceneRef.current = `${k}:0`;
      onPosRef.current(k, 0);
      window.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    },
    [cum, total, reduced, auto],
  );

  if (narrow) return <ReadingMode data={data} animate focusScene={scene} auto={auto} music={music} onShare={onShare} />;
  return (
    <div ref={wrap} className="rp-scrollwrap" style={{ height: `${total * 100}svh` }}>
      <div className="rp-sticky">
        <div className="rp-stage-wrap">
          <InvitationStage scene={scene} paused={false} stageRef={stage} scrollCam onPointerMove={onPointerMove}>
            <div className="rp-safe">
              <SceneTextTransition
                scene={scene}
                render={(i) => (
                  <RevealProvider play>
                    <SceneContent id={SCENES[i].id} data={data} />
                  </RevealProvider>
                )}
              />
            </div>
            <DateOverlay data={data} active={SCENES[scene]?.id === "date"} />
            <VowOverlay step={step} active={SCENES[scene]?.id === "vows"} />
          </InvitationStage>
        </div>
        <ScrollControls scene={scene} label={sceneLabel(scene, data)} music={music} status={status} templatesHref={templatesHref} progressRef={fill} onGo={go} onRead={onRead} onShare={onShare} auto={auto} />
      </div>
    </div>
  );
}
