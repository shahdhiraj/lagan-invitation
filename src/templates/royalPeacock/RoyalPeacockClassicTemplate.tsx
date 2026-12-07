/**
 * Royal Peacock Wedding (royal-peacock-classic): a full-screen scroll invitation built on exactly two supplied pictures.
 *
 * There is no play button and no timeline: the invitation moves as the guest scrolls. The stage fills the page; scrolling changes
 * the scene (the Ganesh Ji opening dissolves into the parchment, then each part of the invitation reveals its words), scrubs a
 * barely-there camera on the picture (parallax) and fills a thin gold progress line. It can always be scrolled back.
 *
 *   Scroll     (default) a pinned full-screen stage, driven by ScrollTrigger; on a phone a natural flowing page
 *   Reading    everything at once in printed-card order (Read Full Invitation; also the default for reduced motion)
 */
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { DEFAULT_WEDDING, encodeShared, type WeddingData } from "@/data/weddingData";
import { useShell } from "@/components/invitation/InvitationShell";
import { OpeningGate } from "@/components/fx/OpeningGate";
import { useAutoScroll, useFlowAutoScroll } from "@/components/fx/autoScroll";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { useLang } from "@/lib/useLang";
import { stationeryPath } from "@/lib/stationeryPaths";
import { useRoyalPeacockAssets } from "./assets";
import { computeDurations, derivePhase, firstNames, IMAGE_RATIO, RP_IMAGES } from "./config";
import { Preloader } from "./Preloader";
import { ReadingMode } from "./ReadingMode";
import { ActionsProvider } from "./scenes";
import { ScrollInvitation } from "./ScrollInvitation";
import "./royalPeacock.css";

/** below this width the landscape artwork is too small to hold the words, so the invitation flows down the page instead */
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

export function RoyalPeacockClassicTemplate({ data }: { data: WeddingData }) {
  const reduced = useReducedMotion();
  const narrow = useNarrow();
  const lang = useLang() ?? "en";
  const { music, startSound } = useShell();
  const assets = useRoyalPeacockAssets();
  const durations = useMemo(() => computeDurations(data, narrow), [data, narrow]);
  const [view, setView] = useState<"scroll" | "reading">(reduced ? "reading" : "scroll");
  const [scene, setScene] = useState(0);
  const [step, setStep] = useState(0);
  const [started, setStarted] = useState(false);
  const auto = useAutoScroll();
  const [status, setStatus] = useState("");
  const phase = derivePhase({ loaded: assets.ready, view: view === "reading" ? "reading" : "scroll", playing: true, transitioning: false, done: false });

  // the second picture is requested early, and the first before anything else
  useEffect(() => {
    const links = [RP_IMAGES.ganesh.webp, RP_IMAGES.background.webp].map((href) => {
      const l = document.createElement("link");
      l.rel = "preload";
      l.as = "image";
      l.href = href;
      document.head.appendChild(l);
      return l;
    });
    return () => links.forEach((l) => l.remove());
  }, []);

  const share = useCallback(async () => {
    const text = `${data.heading}: ${data.groom.shortName} एवं ${data.bride.shortName}`;
    const same = JSON.stringify(data) === JSON.stringify(DEFAULT_WEDDING);
    const url = `${location.origin}${stationeryPath(lang, "royal-peacock-classic")}${same ? "" : `#d=${encodeShared(data)}`}`;
    let msg = "";
    try {
      if (navigator.share) {
        await navigator.share({ title: text, text, url });
        msg = "Shared";
      } else {
        await navigator.clipboard.writeText(url);
        msg = "Link copied";
      }
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        msg = "Link copied";
      } catch {
        msg = url;
      }
    }
    setStatus(msg);
    window.setTimeout(() => setStatus(""), 5000);
  }, [data, lang]);

  const gateOpen = assets.ready && !reduced && !started;
  useEffect(() => {
    document.documentElement.style.overflow = gateOpen ? "hidden" : "";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [gateOpen]);
  const begin = useCallback(
    (withSound: boolean) => {
      setStarted(true);
      if (withSound) startSound();
      window.scrollTo(0, 0);
      auto.start();
    },
    [startSound, auto],
  );
  // a flowing page (Read Full Invitation) turns itself the same way when asked
  useFlowAutoScroll({ running: auto.running && view === "reading" && !narrow, pxPerSecond: 50, stop: auto.stop });

  const toScroll = useCallback(() => {
    auto.stop();
    setScene(0);
    setStep(0);
    setView("scroll");
    window.scrollTo(0, 0);
  }, [auto]);
  const toReading = useCallback(() => {
    auto.stop();
    setView("reading");
  }, [auto]);
  const actions = useMemo(() => ({ replay: toScroll, read: toReading, share, status }), [toScroll, toReading, share, status]);

  return (
    <ActionsProvider value={actions}>
      <div className="rp-root" data-phase={phase} data-view={view} data-narrow={narrow ? "" : undefined} data-reduced={reduced ? "" : undefined} style={{ ["--ratio" as string]: IMAGE_RATIO }}>
        <Preloader data={data} progress={assets.progress} done={assets.ready} />
        {gateOpen && <OpeningGate names={firstNames(data)} subtitle={data.introTitle} soundAvailable={music.available} onStart={begin} />}
        {/* a phone already shows the flowing page: there is nothing to skip, and the button would sit on the words */}
        {view === "scroll" && !narrow && scene === 0 && started && (
          <button type="button" className="rp-skip" onClick={toReading}>
            Skip Animation
          </button>
        )}
        {assets.ready && view === "scroll" && <ScrollInvitation data={data} durations={durations} scene={scene} step={step} onPos={(i, s) => { setScene(i); setStep(s); }} narrow={narrow} onRead={toReading} music={music} status={status} onShare={share} templatesHref={stationeryPath(lang)} auto={auto} />}
        {assets.ready && view === "reading" && <ReadingMode data={data} focusScene={scene} onCinematic={toScroll} />}
      </div>
    </ActionsProvider>
  );
}
