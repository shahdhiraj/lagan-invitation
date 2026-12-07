/**
 * Royal Narsingha (royal-narsingha): a royal wedding banner that unfolds to the sound of the Narsingha, built on the supplied picture cut
 * into layers (the golden rod with the banner's head, the Ganesha emblem and the invocation that are already printed on it, a tile of
 * the burgundy cloth, the golden side borders, the pointed lower border, and the two musicians).
 *
 * Opening: a dark burgundy room with the golden rod, dim, high up and the two musicians faint at the lower edges. A tap on the button, or
 * the guest's first scroll gestures, brings the rod up out of the darkness and unfolds the cloth downward from it (a clip that grows,
 * tilted back on the rod's line and settling with a small damped swing, never a stretch). The page then scrolls normally: the cloth, the
 * borders, the room and the musicians drift at their own speeds, the gold borders draw down as the page is read, and the pointed golden
 * end appears once, at the very end. Reduced motion: opened at once, nothing moves.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import gsap from "gsap";
import type { WeddingData } from "@/data/weddingData";
import { useLang } from "@/lib/useLang";
import { useReducedMotion } from "@/components/motion/useReducedMotion";
import { NepalControls } from "../nepal/Controls";
import { NepalCountdown, useNepalLang } from "../nepal/parts";
import { attachVirtualScroll, playClosing, playOpening, type OpeningProgress } from "../nepal/opening";
import { useScrollFx } from "../nepal/scrollFx";
import { buildNepalView } from "../nepal/view";
import { invitationUrl, shareInvitation } from "../nepal/actions";
import { ART, CeremonialHangingRod, CeremonyTimeline, ClosingWords, ExtendableBannerFabric, GoldRule, GoldTypographyReveal, NarsinghaParallax, NepaliRSVP, RoyalBannerClosing, RoyalBannerOpening, SacredGaneshReveal, VenueScene, Words } from "./parts";
import "../nepal/nepal.css";
import "./royalNarsingha.css";

const SLUG = "royal-narsingha";
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const d = (n: number) => ({ "--d": n }) as CSSProperties;

/** write the opening progress to the page: --p (raw) and --q (how far the cloth has unfolded), and the words that wait for it */
function apply(el: HTMLElement, p: number) {
  const q = clamp((p - 0.1) / 0.9);
  el.style.setProperty("--p", p.toFixed(4));
  el.style.setProperty("--q", (q * q * (3 - 2 * q)).toFixed(4));
  el.querySelectorAll<HTMLElement>("[data-op]").forEach((n) => {
    if (p >= parseFloat(n.dataset.op ?? "1")) n.setAttribute("data-in", "");
    else n.removeAttribute("data-in");
  });
}

/** how tall the unfolded part is: what is left of the screen under the rod */
function measure(el: HTMLElement) {
  const col = el.querySelector<HTMLElement>(".rn-col");
  if (!col) return;
  const u = col.clientWidth / 736;
  el.style.setProperty("--openh", `${Math.max(240, window.innerHeight - 14 - 52 * u - 4)}px`);
}

/** the cloth settles with a small damped swing and the page becomes an ordinary scrolling page */
function settle(el: HTMLElement, setOpen: (v: boolean) => void) {
  setOpen(true);
  const cloth = el.querySelector(".rn-unfold");
  gsap.fromTo(cloth, { rotationX: -3.5, transformPerspective: 1100, transformOrigin: "50% 0%" }, { rotationX: 0, duration: 1.9, ease: "elastic.out(1, 0.3)", clearProps: "transform" });
}

export function RoyalNarsinghaTemplate({ data }: { data: WeddingData }) {
  const reduced = useReducedMotion();
  const lang = useLang() ?? "en";
  const [nl, toggleLang] = useNepalLang(data);
  const view = useMemo(() => buildNepalView(data, nl), [data, nl]);
  const root = useRef<HTMLDivElement>(null);
  const prog = useRef<OpeningProgress>({ p: reduced ? 1 : 0, busy: false });
  const [open, setOpen] = useState(reduced);
  const [note, setNote] = useState("");

  useScrollFx(root, { reduced, ready: open });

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
    return attachVirtualScroll({ prog: prog.current, onUpdate: () => apply(el, prog.current.p), onComplete: () => settle(el, setOpen), lockClass: "rn-lock" });
  }, [open, reduced]);

  useEffect(() => {
    const state = prog.current;
    return () => {
      gsap.killTweensOf(state);
      document.documentElement.classList.remove("rn-lock");
    };
  }, []);

  // the golden borders draw down the sides as the page is read (to a little below the middle of the screen), and the opening musicians fade as the page leaves the top
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const borders = [...el.querySelectorAll<HTMLElement>("[data-border]")];
    let raf = 0;
    const tick = () => {
      raf = 0;
      const vh = window.innerHeight;
      for (const b of borders) {
        const r = b.getBoundingClientRect();
        const shown = reduced ? r.height : clamp((vh * 1.1 - r.top) / Math.max(1, r.height)) * r.height;
        b.style.clipPath = `inset(0 0 ${Math.max(0, r.height - shown).toFixed(1)}px 0)`;
      }
      el.style.setProperty("--sc", clamp(window.scrollY / (vh * 0.5)).toFixed(3));
    };
    const on = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [open, reduced, nl]);

  const begin = () => {
    const el = root.current;
    if (el) playOpening(prog.current, () => apply(el, prog.current.p), () => settle(el, setOpen));
  };

  // "watch again": back to the top, then the banner folds up and the invitation can be opened once more
  const replay = () => {
    const el = root.current;
    if (!el) return;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
    window.setTimeout(
      () => {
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
    <div className="rn" ref={root} data-open={open ? "true" : "false"} data-lang={nl} lang={nl === "ne" ? "ne" : "en"}>
      <div className="rn-env" data-fixed-par="0.1" aria-hidden="true" />
      <div className="rn-light" data-fixed-par="0.15" aria-hidden="true" />
      <div className="rn-prog" data-progress aria-hidden="true" />
      <NepalControls view={view} onToggleLang={toggleLang} className="rn-ctls" />
      <img className="rn-mus-open rn-mus-open-l" src={`${ART}/musician-left.webp`} alt="" width={122} height={304} decoding="async" draggable={false} />
      <img className="rn-mus-open rn-mus-open-r" src={`${ART}/musician-right.webp`} alt="" width={132} height={304} decoding="async" draggable={false} />
      <RoyalBannerOpening view={view} onBegin={begin} hidden={open} />

      <div className="rn-col">
        <div className="rn-body">
          <div className="rn-rodrow">
            <CeremonialHangingRod />
          </div>
          <div className="rn-unfold">
            <SacredGaneshReveal />
            <ExtendableBannerFabric>
              <section className="rn-scene rn-s-sacred" aria-label={view.heading}>
                <GoldTypographyReveal as="h1" className="rn-title" opening={0.62}>
                  {view.heading}
                </GoldTypographyReveal>
                <GoldTypographyReveal as="p" className="rn-subtitle" opening={0.74} delay={0.1}>
                  {view.introTitle}
                </GoldTypographyReveal>
                <GoldRule delay={0.2} />
              </section>

              <section className="rn-scene rn-s-message" aria-label={view.introTitle}>
                {view.salutation && <Words className="rn-salutation" text={view.salutation} />}
                <Words className="rn-body-text" text={view.introBody} delay={0.15} step={0.03} />
                <GoldRule delay={0.2} />
              </section>

              <section className="rn-scene rn-s-couple" aria-label={view.t.brideGroom}>
                <div className="rn-person">
                  <p className="rn-honor" data-rv="up">
                    {view.groom.honor}
                  </p>
                  <GoldTypographyReveal className="rn-name" delay={0.08}>
                    {view.groom.name}
                  </GoldTypographyReveal>
                  <p className="rn-parents" data-rv="up" style={d(0.18)}>
                    {view.groom.parents}
                  </p>
                  <p className="rn-home" data-rv="up" style={d(0.24)}>
                    {view.groom.home}
                  </p>
                </div>
                <GoldRule delay={0.1} />
                <p className="rn-with" data-rv="up">
                  {view.lang === "ne" ? "सङ्ग" : "with"}
                </p>
                <div className="rn-person">
                  <p className="rn-honor" data-rv="up">
                    {view.bride.honor}
                  </p>
                  <GoldTypographyReveal className="rn-name" delay={0.08}>
                    {view.bride.name}
                  </GoldTypographyReveal>
                  <p className="rn-parents" data-rv="up" style={d(0.18)}>
                    {view.bride.parents}
                  </p>
                  <p className="rn-home" data-rv="up" style={d(0.24)}>
                    {view.bride.home}
                  </p>
                </div>
              </section>

              <section className="rn-scene rn-s-families" aria-label={`${view.t.groomSide} · ${view.t.brideSide}`}>
                <div className="rn-families" data-grow-host>
                  <div className="rn-fam" data-rv="up">
                    <h3>{view.t.groomSide}</h3>
                    {view.copy.groomSide.map((l, i) => (
                      <p key={i}>{l}</p>
                    ))}
                    <p className="rn-home">{view.groom.home}</p>
                  </div>
                  <div className="rn-vline" aria-hidden="true">
                    <span data-grow />
                  </div>
                  <div className="rn-fam" data-rv="up" style={d(0.15)}>
                    <h3>{view.t.brideSide}</h3>
                    {view.copy.brideSide.map((l, i) => (
                      <p key={i}>{l}</p>
                    ))}
                    <p className="rn-home">{view.bride.home}</p>
                  </div>
                </div>
              </section>

              <section className="rn-scene rn-s-date" aria-label={view.t.weddingDate}>
                <p className="rn-eyebrow" data-rv="up">
                  {view.heading}
                </p>
                <GoldRule />
                <GoldTypographyReveal as="p" className="rn-bs" delay={0.1}>
                  {view.dateBs}
                </GoldTypographyReveal>
                <p className="rn-weekday" data-rv="up" style={d(0.2)}>
                  {view.weekday}
                </p>
                <p className="rn-ad" data-rv="up" style={d(0.28)}>
                  {view.dateAd}
                </p>
                <GoldRule delay={0.2} />
                <time className="np-sr" dateTime={view.startsAt}>
                  {view.startsAt}
                </time>
                <div className="rn-countdown" data-rv="fade" style={d(0.3)}>
                  <p className="rn-small">{view.copy.countdownTitle}</p>
                  <NepalCountdown view={view} />
                </div>
                <p className="rn-note" data-rv="up" style={d(0.4)}>
                  {view.copy.saveNote}
                </p>
              </section>

              <section className="rn-scene rn-s-program" aria-label={view.t.program}>
                <GoldTypographyReveal className="rn-h2">{view.t.program}</GoldTypographyReveal>
                <GoldRule />
                <CeremonyTimeline view={view} />
              </section>

              <NarsinghaParallax view={view} />
              <VenueScene view={view} data={data} slug={SLUG} />
              <NepaliRSVP view={view} />
              <ClosingWords view={view} />
            </ExtendableBannerFabric>
            <RoyalBannerClosing view={view} onShare={share} onReplay={replay} shareNote={note} />
          </div>
        </div>
      </div>
    </div>
  );
}
