/**
 * Royal Parchment Scroll (royal-parchment-scroll): a royal wedding announcement on a physical parchment scroll, built on the supplied
 * picture cut into layers (two golden rollers, two tassels, the golden edges and a tiling of the paper).
 *
 * Opening: the closed scroll sits in the middle of a dark burgundy room. A tap on the button, or the guest's first scroll gestures
 * (the wheel, a drag, an arrow key: they move the opening, they do not move the page), unrolls it: the upper roller rises to the top and
 * stays, the parchment between the rollers grows (a clip, never a stretch) while the lower roller travels down with its edge, the
 * tassels swing damped, and the first words appear in ink. When it is open the page scrolls normally; the paper, the gold edges and the
 * room drift at their own speeds. "Close the invitation" at the end rolls it back up. Reduced motion: opened at once, nothing moves.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import type { WeddingData } from "@/data/weddingData";
import { useLang } from "@/lib/useLang";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { NepalControls } from "../nepal/Controls";
import { NepalRsvp, NepalVenueActions, NepalWishes, useNepalLang } from "../nepal/parts";
import { attachVirtualScroll, playClosing, playOpening, type OpeningProgress } from "../nepal/opening";
import { useScrollFx } from "../nepal/scrollFx";
import { buildNepalView } from "../nepal/view";
import { invitationUrl, shareInvitation } from "../nepal/actions";
import { AntiqueGoldDivider, CeremonyTimeline, GoldenScrollRoller, HangingTassel, InkTextReveal, ParchmentSurface, PhysicalScrollOpening, RoyalScrollClosing, WeddingCountdown } from "./parts";
import "../nepal/nepal.css";
import "./royalParchmentScroll.css";

type Prog = OpeningProgress;
const SLUG = "royal-parchment-scroll";

/** write the opening progress to the page: one CSS variable, and the words that wait for it */
function apply(el: HTMLElement, p: number) {
  el.style.setProperty("--p", p.toFixed(4));
  el.querySelectorAll<HTMLElement>("[data-op]").forEach((n) => {
    if (p >= parseFloat(n.dataset.op ?? "1")) n.setAttribute("data-in", "");
    else n.removeAttribute("data-in");
  });
}

/** size the opening to the screen: how tall the unrolled part is, and how far the closed scroll sits below the top */
function measure(el: HTMLElement) {
  const col = el.querySelector<HTMLElement>(".rps-col");
  if (!col) return;
  const u = col.clientWidth / 736;
  const top = 14;
  const vh = window.innerHeight;
  const closed = (92 + 94) * u;
  el.style.setProperty("--openh", `${Math.max(240, vh - top - closed - 6)}px`);
  el.style.setProperty("--shift", `${Math.max(0, (vh - closed) / 2 - top)}px`);
}

/** the lower roller arrives, the tassels swing, and the page becomes an ordinary scrolling page */
function settle(el: HTMLElement, setOpen: (v: boolean) => void) {
  gsap.fromTo(el.querySelectorAll("[data-tassel]"), { rotation: (i: number) => (i ? -8 : 8) }, { rotation: 0, duration: 2.6, ease: "elastic.out(1, 0.28)", transformOrigin: "50% 0%" });
  const travel = el.querySelector(".rps-travel");
  gsap.fromTo(travel, { y: 0 }, { y: 14, duration: 0.5, ease: "power2.out", yoyo: true, repeat: 1, onComplete: () => setOpen(true) });
}

export function RoyalParchmentScrollTemplate({ data }: { data: WeddingData }) {
  const reduced = useReducedMotion();
  const lang = useLang() ?? "en";
  const [nl, toggleLang] = useNepalLang(data);
  const view = useMemo(() => buildNepalView(data, nl), [data, nl]);
  const root = useRef<HTMLDivElement>(null);
  const prog = useRef<Prog>({ p: reduced ? 1 : 0, busy: false });
  const [open, setOpen] = useState(reduced);
  const [note, setNote] = useState("");

  useScrollFx(root, { reduced, ready: open });

  // size the opening to the screen, and write the starting progress
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    measure(el);
    apply(el, prog.current.p);
    const on = () => measure(el);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  // until it is open, the page does not scroll: the guest's scroll gestures move the opening instead
  useEffect(() => {
    if (open || reduced) return;
    const el = root.current;
    if (!el) return;
    return attachVirtualScroll({ prog: prog.current, onUpdate: () => apply(el, prog.current.p), onComplete: () => settle(el, setOpen), lockClass: "rps-lock" });
  }, [open, reduced]);

  useEffect(() => {
    const state = prog.current;
    return () => {
      gsap.killTweensOf(state);
      document.documentElement.classList.remove("rps-lock");
    };
  }, []);

  // the tap: the whole opening plays by itself in about two and a half seconds
  const begin = () => {
    const el = root.current;
    if (el) playOpening(prog.current, () => apply(el, prog.current.p), () => settle(el, setOpen));
  };

  // "close the invitation": back to the top, then the scroll rolls up
  const close = () => {
    const el = root.current;
    if (!el) return;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    window.setTimeout(
      () => {
        gsap.set(el.querySelector(".rps-travel"), { clearProps: "transform,opacity" });
        prog.current.busy = true;
        setOpen(false);
        playClosing(prog.current, () => apply(el, prog.current.p), reduced ? 0.01 : 2.2);
      },
      reduced ? 0 : 700,
    );
  };

  const share = async () => {
    const r = await shareInvitation(view, invitationUrl(data, lang, SLUG));
    setNote(r === "shared" ? view.t.shared : r === "copied" ? view.t.linkCopied : "");
    window.setTimeout(() => setNote(""), 3500);
  };

  return (
    <div className="rps" ref={root} data-open={open ? "true" : "false"} data-lang={nl} lang={nl === "ne" ? "ne" : "en"}>
      <div className="rps-env" data-fixed-par="0.1" aria-hidden="true" />
      <div className="rps-light" data-fixed-par="0.15" aria-hidden="true" />
      <div className="rps-prog" data-progress aria-hidden="true" />
      <NepalControls view={view} onToggleLang={toggleLang} className="rps-ctls" />
      <PhysicalScrollOpening view={view} onBegin={begin} hidden={open} />

      <div className="rps-col">
        <div className="rps-body">
          <div className="rps-top">
            <GoldenScrollRoller position="top" />
            <HangingTassel side="left" />
            <HangingTassel side="right" />
          </div>

          <div className="rps-wrap">
            <ParchmentSurface>
              <div className="rps-sweep" aria-hidden="true" />

              <section className="rps-scene rps-s-sacred" aria-label={view.heading}>
                <InkTextReveal as="p" className="rps-invocation" text={view.invocation} opening={0.5} delay={0} />
                <AntiqueGoldDivider opening={0.58} />
                <h1 className="rps-title" data-op="0.62">
                  <span>{view.heading}</span>
                </h1>
                <InkTextReveal as="p" className="rps-subtitle" text={view.introTitle} opening={0.72} delay={0.1} />
                <AntiqueGoldDivider opening={0.8} delay={0.1} />
              </section>

              <section className="rps-scene rps-s-message" aria-label={view.introTitle}>
                {view.salutation && <InkTextReveal as="p" className="rps-salutation" text={view.salutation} />}
                <InkTextReveal as="p" className="rps-body-text" text={view.introBody} delay={0.15} step={0.035} />
                <AntiqueGoldDivider delay={0.2} />
              </section>

              <section className="rps-scene rps-s-couple" aria-label={view.t.brideGroom}>
                <div className="rps-person">
                  <p className="rps-honor" data-rv="up">
                    {view.groom.honor}
                  </p>
                  <h2 className="rps-name" data-rv="gold" style={{ "--d": 0.08 } as CSSProperties}>
                    {view.groom.name}
                  </h2>
                  <p className="rps-parents" data-rv="up" style={{ "--d": 0.18 } as CSSProperties}>
                    {view.groom.parents}
                  </p>
                  <p className="rps-home" data-rv="up" style={{ "--d": 0.24 } as CSSProperties}>
                    {view.groom.home}
                  </p>
                </div>
                <div className="rps-with" data-rv="draw" style={{ "--d": 0.1 } as CSSProperties}>
                  <i />
                  <span>{view.lang === "ne" ? "सङ्ग" : "with"}</span>
                  <i />
                </div>
                <div className="rps-person">
                  <p className="rps-honor" data-rv="up">
                    {view.bride.honor}
                  </p>
                  <h2 className="rps-name" data-rv="gold" style={{ "--d": 0.08 } as CSSProperties}>
                    {view.bride.name}
                  </h2>
                  <p className="rps-parents" data-rv="up" style={{ "--d": 0.18 } as CSSProperties}>
                    {view.bride.parents}
                  </p>
                  <p className="rps-home" data-rv="up" style={{ "--d": 0.24 } as CSSProperties}>
                    {view.bride.home}
                  </p>
                </div>
              </section>

              <section className="rps-scene rps-s-date" aria-label={view.t.weddingDate}>
                <p className="rps-eyebrow" data-rv="up">
                  {view.heading}
                </p>
                <AntiqueGoldDivider />
                <p className="rps-bs" data-rv="gold" style={{ "--d": 0.1 } as CSSProperties}>
                  {view.dateBs}
                </p>
                <p className="rps-weekday" data-rv="up" style={{ "--d": 0.2 } as CSSProperties}>
                  {view.weekday}
                </p>
                <p className="rps-ad" data-rv="up" style={{ "--d": 0.28 } as CSSProperties}>
                  {view.dateAd}
                </p>
                <AntiqueGoldDivider delay={0.2} />
                <time className="np-sr" dateTime={view.startsAt}>
                  {view.startsAt}
                </time>
                <div data-rv="fade" style={{ "--d": 0.3 } as CSSProperties}>
                  <WeddingCountdown view={view} />
                </div>
                <p className="rps-note" data-rv="up" style={{ "--d": 0.4 } as CSSProperties}>
                  {view.copy.saveNote}
                </p>
              </section>

              <section className="rps-scene rps-s-program" aria-label={view.t.program}>
                <h2 className="rps-h2" data-rv="up">
                  {view.t.program}
                </h2>
                <AntiqueGoldDivider />
                <CeremonyTimeline view={view} />
              </section>

              <section className="rps-scene rps-s-venue" aria-label={view.t.venueHeading}>
                <h2 className="rps-h2" data-rv="up">
                  {view.t.venueHeading}
                </h2>
                <p className="rps-venue-name" data-rv="gold" style={{ "--d": 0.1 } as CSSProperties}>
                  {view.venue.name}
                </p>
                <p className="rps-venue-addr" data-rv="up" style={{ "--d": 0.16 } as CSSProperties}>
                  {view.venue.address}
                </p>
                <p className="rps-venue-when" data-rv="up" style={{ "--d": 0.22 } as CSSProperties}>
                  <span>
                    {view.t.date}: {view.venue.date}
                  </span>
                  <span>
                    {view.t.time}: {view.venue.time}
                  </span>
                </p>
                <div data-rv="fade" style={{ "--d": 0.3 } as CSSProperties}>
                  <NepalVenueActions view={view} data={data} slug={SLUG} />
                </div>
              </section>

              <section className="rps-scene rps-s-rsvp" aria-label={view.t.rsvp}>
                <h2 className="rps-h2" data-rv="up">
                  {view.copy.rsvpTitle}
                </h2>
                <p className="rps-note" data-rv="up" style={{ "--d": 0.1 } as CSSProperties}>
                  {view.copy.rsvpNote}
                </p>
                <NepalRsvp view={view} />
                <NepalWishes view={view} />
              </section>

              <RoyalScrollClosing view={view} onClose={close} onShare={share} shareNote={note} />
            </ParchmentSurface>
          </div>

          <div className="rps-travel" aria-hidden="true">
            <GoldenScrollRoller position="bottom" />
          </div>
          <div className="rps-end" aria-hidden="true">
            <GoldenScrollRoller position="bottom" />
          </div>
        </div>
      </div>
    </div>
  );
}
