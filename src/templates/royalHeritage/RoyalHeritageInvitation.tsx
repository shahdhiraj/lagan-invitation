/**
 * The Royal Heritage Scroll and the Royal Peacock Scroll share this invitation; the peacock one adds the living peacock.
 *
 * It begins with a short film (about 4.5 s, with a skip): a dark leather room, a warm light from the middle, the mandala emerging through a circle
 * that grows from the centre, Ganesha and the invocation above the closed scroll, the scroll arriving in perspective, then the gold button. A tap, or
 * the first scroll gestures, then unrolls the scroll (the same reversible progress as the other Nepali templates: the clip grows, the lower roller
 * travels down, the rollers' highlights turn with it) and unlocks the page. Scrolling up from the top reverses the opening again.
 * Ambient motion (the mandala rings, the dust, the diyas, the peacock) is separate from the scroll-controlled timelines and stops for reduced motion.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { WeddingData } from "@/data/weddingData";
import { useLang } from "@/lib/useLang";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { NepalControls } from "../nepal/Controls";
import { NepalCountdown, NepalRsvp, NepalVenueActions, NepalWishes, useNepalLang } from "../nepal/parts";
import { attachVirtualScroll, playClosing, playOpening, type OpeningProgress } from "../nepal/opening";
import { useScrollFx } from "../nepal/scrollFx";
import { buildNepalView } from "../nepal/view";
import { invitationUrl, shareInvitation } from "../nepal/actions";
import { AnimatedDiya, AnimatedParchment, CinematicText, FloatingPetals, GoldDust, Kalash, LivingPeacock, Ribbon, RoyalFloralBorder, SacredGaneshIntro, ScrollRoller, ART } from "./art";
import { MandalaDefs, RoyalMandalaBackground } from "./Mandala";
import { MOTION } from "./motion";
import "../nepal/nepal.css";
import "./royalHeritage.css";

gsap.registerPlugin(ScrollTrigger);

const d = (n: number) => ({ "--d": n }) as CSSProperties;

function apply(el: HTMLElement, p: number) {
  el.style.setProperty("--p", p.toFixed(4));
  el.querySelectorAll<HTMLElement>("[data-op]").forEach((n) => {
    if (p >= parseFloat(n.dataset.op ?? "1")) n.setAttribute("data-in", "");
    else n.removeAttribute("data-in");
  });
}

/** size the opening to the screen: the height of the unrolled part, and how far the closed scroll sits below the top */
function measure(el: HTMLElement) {
  const col = el.querySelector<HTMLElement>(".rh-col");
  const crest = el.querySelector<HTMLElement>(".rh-crest");
  if (!col) return;
  const u = col.clientWidth / 941;
  const top = 14;
  const vh = window.innerHeight;
  const crestH = crest?.offsetHeight ?? 200 * u;
  const closed = crestH + 246 * u;
  el.style.setProperty("--openh", `${Math.max(240, vh - top - closed - 6)}px`);
  // centred, but lifted on a short screen so the "Open" button and its hint never sit on the lower roller
  const gate = Math.max(vh * 0.07, 56) + 110;
  el.style.setProperty("--shift", `${Math.max(0, Math.min((vh - closed) / 2, vh - gate - closed) - top)}px`);
}

function settle(el: HTMLElement, setOpen: (v: boolean) => void) {
  const travel = el.querySelector(".rh-travel");
  gsap.fromTo(travel, { y: 0 }, { y: 10, duration: 0.7, ease: "sine.inOut", yoyo: true, repeat: 1, onComplete: () => setOpen(true) });
}

export function RoyalHeritageInvitation({ data, slug, peacock }: { data: WeddingData; slug: string; peacock: boolean }) {
  const reduced = useReducedMotion();
  const lang = useLang() ?? "en";
  const [nl, toggleLang] = useNepalLang(data);
  const view = useMemo(() => buildNepalView(data, nl), [data, nl]);
  const root = useRef<HTMLDivElement>(null);
  const prog = useRef<OpeningProgress>({ p: reduced ? 1 : 0, busy: false });
  const [open, setOpen] = useState(reduced);
  const [intro, setIntro] = useState(reduced);
  const [note, setNote] = useState("");
  const introTl = useRef<gsap.core.Timeline | null>(null);

  useScrollFx(root, { reduced, ready: open });

  // the intro film: the room, the mandala, Ganesha, the scroll arriving, then the button
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    measure(el);
    apply(el, prog.current.p);
    const on = () => measure(el);
    window.addEventListener("resize", on);
    if (!reduced) {
      const t = MOTION.intro;
      gsap.set(el, { "--i-light": 0, "--i-mandala": 0, "--i-dust": 0, "--i-crest": 0, "--i-arrive": 0, "--i-btn": 0 });
      const tl = gsap.timeline({ onComplete: () => setIntro(true) });
      tl.to(el, { "--i-light": 1, duration: t.light, ease: "power2.out" }, 0)
        .to(el, { "--i-dust": 1, duration: 1.4, ease: "power1.out" }, 0.4)
        .to(el, { "--i-mandala": 1, duration: t.mandala, ease: "power2.out" }, 0.8)
        .to(el, { "--i-crest": 1, duration: t.ganesh * 1.6, ease: "power2.out" }, 2.0)
        .to(el, { "--i-arrive": 1, duration: t.arrive, ease: "power3.out" }, 2.9)
        .to(el, { "--i-btn": 1, duration: 0.6, ease: "power1.out" }, 4.0);
      introTl.current = tl;
    }
    return () => {
      window.removeEventListener("resize", on);
      introTl.current?.kill();
    };
  }, [reduced]);

  // until the scroll is open the page does not scroll: the guest's scroll gestures move the opening (once the intro is over)
  useEffect(() => {
    if (open || reduced || !intro) return;
    const el = root.current;
    if (!el) return;
    return attachVirtualScroll({ prog: prog.current, onUpdate: () => apply(el, prog.current.p), onComplete: () => settle(el, setOpen), lockClass: "rh-lock" });
  }, [open, reduced, intro]);
  useEffect(() => {
    if (open || reduced) document.documentElement.classList.remove("rh-lock");
    else document.documentElement.classList.add("rh-lock");
    const state = prog.current;
    return () => {
      gsap.killTweensOf(state);
      document.documentElement.classList.remove("rh-lock");
    };
  }, [open, reduced]);

  // scrolling up from the very top reverses the opening again, as far as the guest takes it
  useEffect(() => {
    if (!open || reduced) return;
    let up = 0;
    const onWheel = (e: WheelEvent) => {
      if (window.scrollY > 0 || e.deltaY >= 0) {
        up = 0;
        return;
      }
      up += -e.deltaY;
      if (up > 220) {
        up = 0;
        prog.current.busy = false;
        prog.current.p = 1;
        setOpen(false);
      }
    };
    window.addEventListener("wheel", onWheel, { passive: true });
    return () => window.removeEventListener("wheel", onWheel);
  }, [open, reduced]);

  // the rollers turn with the scroll and the opening: a highlight slides round each cylinder
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      el.style.setProperty("--rot", (window.scrollY * 0.32 + prog.current.p * 360).toFixed(1));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("scroll", on, { passive: true });
    const t = gsap.ticker;
    t.add(on);
    return () => {
      window.removeEventListener("scroll", on);
      t.remove(on);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  // the mandala's presence follows the scene; the peacock's pose follows the story
  useEffect(() => {
    const el = root.current;
    if (!el || !open) return;
    const triggers: ScrollTrigger[] = [];
    el.querySelectorAll<HTMLElement>("[data-mo]").forEach((s) => {
      triggers.push(
        ScrollTrigger.create({
          trigger: s,
          start: "top 62%",
          end: "bottom 62%",
          onToggle: (self) => self.isActive && gsap.to(el, { "--mo": Number(s.dataset.mo), duration: 1.4, ease: "power2.out", overwrite: "auto" }),
        }),
      );
    });
    const pk = el.querySelector<HTMLElement>(".rh-peacock");
    if (pk) {
      el.querySelectorAll<HTMLElement>("[data-pose]").forEach((s) => {
        triggers.push(
          ScrollTrigger.create({
            trigger: s,
            start: "top 70%",
            end: "bottom 40%",
            onToggle: (self) => {
              if (self.isActive) pk.dataset.pose = s.dataset.pose ?? "rest";
              else if (pk.dataset.pose === s.dataset.pose) pk.dataset.pose = "rest";
            },
          }),
        );
      });
    }
    return () => triggers.forEach((t) => t.kill());
  }, [open, nl]);

  const begin = () => {
    const el = root.current;
    if (el) playOpening(prog.current, () => apply(el, prog.current.p), () => settle(el, setOpen), MOTION.opening);
  };
  const skip = () => introTl.current?.progress(1);
  const replay = () => {
    const el = root.current;
    if (!el) return;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    window.setTimeout(
      () => {
        gsap.set(el.querySelector(".rh-travel"), { clearProps: "transform" });
        prog.current.busy = true;
        setOpen(false);
        playClosing(prog.current, () => apply(el, prog.current.p), reduced ? 0.01 : 2.2);
      },
      reduced ? 0 : 700,
    );
  };
  const share = async () => {
    const r = await shareInvitation(view, invitationUrl(data, lang, slug));
    setNote(r === "shared" ? view.t.shared : r === "copied" ? view.t.linkCopied : "");
    window.setTimeout(() => setNote(""), 3500);
  };

  const t = view.t;
  return (
    <div className="rh" ref={root} data-open={open ? "true" : "false"} data-intro={intro ? "done" : "run"} data-peacock={peacock ? "" : undefined} data-lang={nl} lang={nl === "ne" ? "ne" : "en"}>
      <MandalaDefs />
      <div className="rh-leather" data-fixed-par={MOTION.parallax.leather} aria-hidden="true" />
      <div className="rh-shadows" data-fixed-par={MOTION.parallax.shadows} aria-hidden="true" />
      <RoyalMandalaBackground reduced={reduced} />
      <div className="rh-light" aria-hidden="true" />
      <GoldDust count={reduced ? 0 : 22} />
      <div className="rh-prog" data-progress aria-hidden="true" />
      <NepalControls view={view} onToggleLang={toggleLang} className="rh-ctls" />
      {peacock && !reduced && <img className="rh-pk-silhouette" src={`${ART}/peacock.webp`} alt="" width={641} height={522} decoding="async" aria-hidden="true" draggable={false} />}

      {!intro && !reduced && (
        <button type="button" className="rh-skip" onClick={skip}>
          {nl === "ne" ? "परिचय छोड्नुहोस्" : "Skip intro"}
        </button>
      )}
      {!open && !reduced && (
        <div className="rh-gate" data-ready={intro ? "" : undefined}>
          <button type="button" className="rh-open-btn" onClick={begin} tabIndex={intro ? 0 : -1} disabled={!intro}>
            {t.openInvitation}
          </button>
          <p className="rh-gate-hint">{t.scrollToExplore}</p>
        </div>
      )}

      <div className="rh-col">
        <div className="rh-body">
          <SacredGaneshIntro invocation={view.invocation} />
          <div className="rh-top">
            <ScrollRoller position="top" />
          </div>

          <div className="rh-wrap">
            <AnimatedParchment>
              <section className="rh-scene rh-s-announce" aria-label={view.heading} data-mo="0.5">
                <h1 className="rh-title" data-op="0.55">
                  <span>{view.heading}</span>
                </h1>
                <p className="rh-ribbon rh-ribbon-lg" data-op="0.7">
                  <span>{view.introTitle}</span>
                </p>
                <RoyalFloralBorder />
              </section>

              <section className="rh-scene rh-s-couple" aria-label={t.brideGroom} data-pose="turn" data-mo="0.42">
                {[view.groom, view.bride].map((p, i) => (
                  <div key={i} className={`rh-person ${i ? "rh-person-r" : "rh-person-l"}`}>
                    <p className="rh-honor" data-rv="mask">
                      {p.honor}
                    </p>
                    <h2 className="rh-name" data-rv="mask" style={d(0.1)}>
                      {p.name}
                    </h2>
                    <RoyalFloralBorder delay={0.2} className="rh-flourish-sm" />
                    <div className="rh-parents">
                      {p.lines.map((l, j) => (
                        <p key={j} data-rv="up" style={d(0.25 + j * 0.1)} className={l === "एवं" ? "rh-and" : j === 0 && p.lines.length > 1 ? "rh-rel" : undefined}>
                          {l}
                        </p>
                      ))}
                    </div>
                    <p className="rh-home" data-rv="up" style={d(0.7)}>
                      {p.home}
                    </p>
                  </div>
                ))}
              </section>

              <section className="rh-scene rh-s-union" aria-label={view.copy.taglineEyebrow} data-mo="0.55">
                <RoyalFloralBorder />
                <Ribbon>{view.copy.taglineEyebrow}</Ribbon>
                <div className="rh-union-row">
                  <p className="rh-union-name" data-rv="mask" style={d(0.1)}>
                    {view.groom.name}
                  </p>
                  <Kalash />
                  <p className="rh-union-name" data-rv="mask" style={d(0.2)}>
                    {view.bride.name}
                  </p>
                </div>
                <RoyalFloralBorder delay={0.2} />
              </section>

              <section className="rh-scene rh-s-message" aria-label={view.copy.inviteHeading} data-mo="0.26">
                <Ribbon>{view.copy.inviteHeading}</Ribbon>
                <CinematicText className="rh-body-text" text={view.introBody} delay={0.15} />
                <RoyalFloralBorder delay={0.1} />
              </section>

              <section className="rh-scene rh-s-program" aria-label={t.program} data-mo="0.4">
                <Ribbon className="rh-ribbon-green">{t.program}</Ribbon>
                <ol className="rh-events" data-grow-host>
                  <span className="rh-events-line" aria-hidden="true">
                    <span data-grow />
                  </span>
                  {view.events.map((e) => (
                    <li key={e.id} className="rh-event" data-rv="up">
                      <span className="rh-mark" aria-hidden="true" />
                      <h3>{e.title}</h3>
                      <p>
                        <span>{e.date}</span>
                        {e.time && <span className="rh-dash"> — {e.time}</span>}
                      </p>
                      {e.place && <p className="rh-event-place">{e.place}</p>}
                    </li>
                  ))}
                </ol>
                <time className="np-sr" dateTime={view.startsAt}>
                  {view.startsAt}
                </time>
                <div className="rh-countdown" data-rv="fade" style={d(0.1)}>
                  <p className="rh-small">{view.copy.countdownTitle}</p>
                  <NepalCountdown view={view} />
                </div>
              </section>

              <section className="rh-scene rh-s-venue" aria-label={t.weddingVenue} data-mo="0.4">
                <Ribbon>{t.weddingVenue}</Ribbon>
                <p className="rh-venue-name" data-rv="mask" style={d(0.1)}>
                  {view.venue.name}
                </p>
                <p className="rh-venue-addr" data-rv="up" style={d(0.18)}>
                  {view.venue.address}
                </p>
                <div data-rv="fade" style={d(0.3)} className="rh-actions">
                  <NepalVenueActions view={view} data={data} slug={slug} />
                </div>
              </section>

              <section className="rh-scene rh-s-rsvp" aria-label={t.rsvp} data-mo="0.3">
                <Ribbon>{view.copy.rsvpTitle}</Ribbon>
                <p className="rh-note" data-rv="up">
                  {view.copy.rsvpNote}
                </p>
                <NepalRsvp view={view} />
                <NepalWishes view={view} />
              </section>

              <section className="rh-scene rh-s-family" aria-label={view.copy.closingHeading} data-mo="0.45">
                <RoyalFloralBorder />
                <Ribbon>{view.copy.closingHeading}</Ribbon>
                <p className="rh-closing-lines" data-rv="up" style={d(0.1)}>
                  {view.copy.closingLines.map((l, i) => (
                    <span key={i}>{l}</span>
                  ))}
                </p>
                <p className="rh-closing-note" data-rv="up" style={d(0.2)}>
                  {view.copy.closingNote}
                </p>
              </section>

              <section className="rh-scene rh-finale" aria-label={view.copy.closingBless} data-finale-zone data-pose="lift" data-mo="1">
                <div className="rh-finale-text">
                  <p className="rh-bless" data-rv="mask">
                    {view.copy.closingBless}
                  </p>
                  <p className="rh-monogram" data-rv="up" style={d(0.15)}>
                    {view.copy.closingMonogram}
                  </p>
                  <div className="np-actions rh-finale-actions" data-rv="fade" style={d(0.3)}>
                    <button type="button" className="np-btn" onClick={share}>
                      {t.share}
                    </button>
                    <button type="button" className="np-btn" onClick={replay}>
                      {t.replay}
                    </button>
                    <p className="np-note" role="status" aria-live="polite">
                      {note}
                    </p>
                  </div>
                </div>
                <AnimatedDiya />
                {!reduced && <FloatingPetals count={14} />}
              </section>
            </AnimatedParchment>
          </div>

          <div className="rh-travel" aria-hidden="true">
            <ScrollRoller position="bottom" />
          </div>
          <div className="rh-end">
            {peacock && <LivingPeacock reduced={reduced} />}
            <ScrollRoller position="bottom" />
          </div>
        </div>
      </div>
    </div>
  );
}
