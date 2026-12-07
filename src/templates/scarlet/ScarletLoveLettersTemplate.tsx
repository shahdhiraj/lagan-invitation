/**
 * Scarlet Love Letters: a handcrafted wedding letter that arrives in a scarlet velvet-paper envelope on burgundy velvet,
 * opens like a real one, and then continues as a run of stationery down the page.
 *
 * Explicit states: closed -> opening -> opened -> closing -> closed. A click while a transition is running is ignored, and the
 * page cannot scroll until the envelope is open. "Skip Animation" completes the opening at once; reduced motion starts opened.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import type { WeddingData } from "@/data/weddingData";
import { DEFAULT_WEDDING, encodeShared } from "@/data/weddingData";
import { useShell } from "@/components/invitation/InvitationShell";
import { WaxSeal } from "@/components/materials/WaxSeal";
import { CinematicEntrance } from "@/components/motion/CinematicEntrance";
import { MotionStage } from "@/components/motion/ParallaxLayer";
import { ScrollScene } from "@/components/motion/ScrollScene";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { useLang } from "@/lib/useLang";
import { stationeryPath } from "@/lib/stationeryPaths";
import { ScarletEnvelope, type EnvelopeHandle, type Phase } from "./ScarletEnvelope";
import { ScarletNav } from "./ScarletNav";
import { BaraatLetter, CeremonySchedule, ClosingBlessing, ContactDetails, DateScene, FamilyCards, FormalInvitation, InvitationCardFace, SacredOpening, VelvetBackground, VowsScene } from "./ScarletSections";
import "./scarlet.css";

const HERO_ASSETS = ["/assets/scarlet-love-letters/burgundy-velvet-background.webp", "/assets/scarlet-love-letters/envelope-velvet.webp", "/assets/scarlet-love-letters/lace-lining.webp", "/assets/scarlet-love-letters/ivory-paper-texture.webp"];

export function ScarletLoveLettersTemplate({ data }: { data: WeddingData }) {
  const reduced = useReducedMotion();
  const { startSound, fx } = useShell();
  const lang = useLang() ?? "en";
  const [phase, setPhase] = useState<Phase>(reduced ? "opened" : "closed");
  const [revealed, setRevealed] = useState(reduced);
  const [status, setStatus] = useState("");
  const env = useRef<EnvelopeHandle>(null);
  const pending = useRef<{ scroll?: string; replay?: boolean }>({});
  const phaseRef = useRef(phase);
  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  // the hero pictures are fetched before they are needed
  useEffect(() => {
    const links = HERO_ASSETS.map((href) => {
      const l = document.createElement("link");
      l.rel = "preload";
      l.as = "image";
      l.href = href;
      document.head.appendChild(l);
      return l;
    });
    return () => links.forEach((l) => l.remove());
  }, []);

  // the page cannot scroll until the letter is open
  useEffect(() => {
    document.documentElement.style.overflow = phase === "opened" ? "" : "hidden";
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [phase]);

  const scrollTo = useCallback(
    (id: string) => {
      if (id === "top") return window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
      document.getElementById(id)?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    },
    [reduced],
  );

  const requestOpen = useCallback(() => {
    if (phaseRef.current !== "closed") return; // a transition is running, or it is already open
    setPhase("opening");
    startSound();
  }, [startSound]);

  const requestClose = useCallback(() => {
    if (phaseRef.current !== "opened") return;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    window.setTimeout(() => setPhase("closing"), reduced ? 0 : 450);
  }, [reduced]);

  const onOpened = useCallback(() => {
    setPhase("opened");
    fx.petalBurst(); // a shower of petals as the letter comes out
    const id = pending.current.scroll;
    pending.current.scroll = undefined;
    if (id) window.setTimeout(() => scrollTo(id), 80);
  }, [scrollTo, fx]);

  const onClosed = useCallback(() => {
    setPhase("closed");
    setRevealed(false);
    if (pending.current.replay) {
      pending.current.replay = false;
      window.setTimeout(() => {
        if (phaseRef.current === "closed") requestOpen();
      }, 500);
    }
  }, [requestOpen]);

  const go = useCallback(
    (id: string) => {
      if (phaseRef.current === "opened") return scrollTo(id);
      pending.current.scroll = id;
      if (phaseRef.current === "closed") {
        // complete the opening at once; the page scrolls to the section when it is open
        setPhase("opening");
        window.setTimeout(() => env.current?.skip(), 0);
      }
    },
    [scrollTo],
  );

  const skip = useCallback(() => {
    if (phaseRef.current === "closed") setPhase("opening");
    window.setTimeout(() => env.current?.skip(), 0);
  }, []);

  const replay = useCallback(() => {
    if (phaseRef.current !== "opened") return;
    pending.current.replay = true;
    requestClose();
  }, [requestClose]);

  const url = useMemo(() => {
    const same = JSON.stringify(data) === JSON.stringify(DEFAULT_WEDDING);
    return `${location.origin}${stationeryPath(lang, "love-letters")}${same ? "" : `#d=${encodeShared(data)}`}`;
  }, [data, lang]);

  const share = useCallback(async () => {
    const text = `${data.heading}: ${data.groom.shortName} एवं ${data.bride.shortName}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: text, text, url });
        setStatus("Shared");
      } else {
        await navigator.clipboard.writeText(url);
        setStatus("Link copied");
      }
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url);
        setStatus("Link copied");
      } catch {
        setStatus(url);
      }
    }
    window.setTimeout(() => setStatus(""), 5000);
  }, [data, url]);

  const busy = phase === "opening" || phase === "closing";

  return (
    <MotionStage className="sc-root" tilt={phase !== "opened"}>
      <VelvetBackground />
      <CinematicEntrance duration={1} />
      <ScarletNav initials={data.sealInitials} phase={phase} onOpen={requestOpen} onGo={go} />

      <ScrollScene
        id="top"
        className="sc-hero"
        build={({ gsap, root, q }) => {
          // a very slow push-in while the first screen is scrolled past
          gsap.to(q("[data-camera]")[0], { scale: 1.035, ease: "none", scrollTrigger: { trigger: root, start: "top top", end: "bottom top", scrub: 0.6 } });
        }}
      >
        <div className="sc-hero-stage" data-camera>
          <div className="sc-env-wrap">
            <ScarletEnvelope
              ref={env}
              phase={phase}
              onOpened={onOpened}
              onClosed={onClosed}
              onReveal={setRevealed}
              onActivate={requestOpen}
              ariaLabel="निमंत्रण खोलें: मुहर को स्पर्श करें"
              seal={<WaxSeal initials={data.sealInitials} monogram="gold" size="var(--seal)" />}
              card={<InvitationCardFace data={data} revealed={revealed} />}
            />
          </div>
          <p className="sc-hint" data-visible={phase === "closed" ? "" : undefined} aria-hidden={phase !== "closed"}>
            <span lang="hi" className="st-deva-display">आपके लिए एक विशेष निमंत्रण</span>
            <span className="st-latin">Tap to Open</span>
          </p>
        </div>
      </ScrollScene>

      {/* outside the hero: inside it the later sections would be painted over these fixed buttons */}
      {(phase === "closed" || phase === "opening") && (
        <button type="button" className="sc-skip" onClick={skip}>
          Skip Animation
        </button>
      )}
      {phase === "opened" && (
        <button type="button" className="sc-side-close" onClick={requestClose}>
          Close Letter
        </button>
      )}

      <div className="sc-main" inert={phase !== "opened" ? true : undefined}>
        <SacredOpening data={data} />
        <FormalInvitation data={data} />
        <FamilyCards data={data} />
        <DateScene data={data} />
        <CeremonySchedule data={data} />
        <VowsScene />
        <BaraatLetter data={data} />
        <ContactDetails data={data} />
        <ClosingBlessing data={data} onReplay={replay} onClose={requestClose} onShare={share} status={status} canClose={phase === "opened" && !busy} />
        <p className="sc-foot">
          <Link to={stationeryPath(lang)}>All stationery templates</Link>
        </p>
      </div>
    </MotionStage>
  );
}
