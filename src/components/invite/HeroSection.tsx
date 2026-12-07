import { useEffect, useRef, type ComponentType, type PointerEvent } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { isDeva, pick, pickTriplet } from "@/lib/format";
import type { Invitation, Locale } from "@/lib/types";
import type { DesignMeta, HeroFormat } from "./designs/meta";

gsap.registerPlugin(ScrollTrigger);

type HeroLabels = {
  shubhaVivah: string;
  blessings: string;
  requestPresence: string;
  scrollHint: string;
  and: string;
  wardrobeLabel: string;
  hospitalityLabel: string;
  ceremoniesCta: string;
  rsvpCta: string;
};

type Props = {
  inv: Invitation;
  lang: Locale;
  otherLang: Locale;
  meta: DesignMeta;
  paper: string;
  Emblem: ComponentType<{ className?: string }>;
  Divider: ComponentType<{ className?: string }>;
  otherNames: string;
  labels: HeroLabels;
};

function WingCorners() {
  return (
    <>
      <span className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 border-l border-t border-trim/65" aria-hidden="true" />
      <span className="pointer-events-none absolute right-2.5 top-2.5 h-3.5 w-3.5 border-r border-t border-trim/65" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-2.5 left-2.5 h-3.5 w-3.5 border-b border-l border-trim/65" aria-hidden="true" />
      <span className="pointer-events-none absolute bottom-2.5 right-2.5 h-3.5 w-3.5 border-b border-r border-trim/65" aria-hidden="true" />
    </>
  );
}

/**
 * Full-page responsive Hero compositions across 5 architectural formats with:
 * - Strict date secrecy on screen 1 so Date Reveal retains its element of surprise
 * - Interactive symmetric 3D parallax driven by Framer Motion springs (`useMotionValue` -> `useSpring`)
 * - Symmetrical counter-gliding side wings, rotating gold geometric halo, and GSAP scroll depth
 * - Compact vertical rhythm fitting comfortably above the preview control bar on laptops
 */
export function HeroSection({
  inv,
  lang,
  otherLang,
  meta,
  paper,
  Emblem,
  Divider,
  otherNames,
  labels,
}: Props) {
  const heroRef = useRef<HTMLDivElement>(null);
  const format: HeroFormat = meta.layout.hero;
  const one = pick(inv, "partner_one", lang);
  const two = pick(inv, "partner_two", lang);
  const hosts = pick(inv, "hosts", lang);
  const wardrobe = pickTriplet(lang, inv.dress_theme_en, inv.dress_theme_ne, inv.dress_theme_hi);
  const hospitality = pickTriplet(lang, inv.hospitality_en, inv.hospitality_ne, inv.hospitality_hi);
  const heroPhoto = inv.hero_photo || inv.memories?.[0]?.src || "/memories/lights.webp";
  const sep = lang === "en" ? "&" : labels.and;

  // Interactive symmetric pointer parallax via Framer Motion spring (zero re-renders)
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 120, damping: 24, mass: 0.35 });
  const sy = useSpring(py, { stiffness: 120, damping: 24, mass: 0.35 });

  // Symmetric mirror offsets: Left and Right wings counterbalance symmetrically
  const leftX = useTransform(sx, [-1, 1], [-14, 14]);
  const rightX = useTransform(sx, [-1, 1], [14, -14]);
  const wingY = useTransform(sy, [-1, 1], [-10, 10]);
  const leftRotY = useTransform(sx, [-1, 1], [4, -4]);
  const rightRotY = useTransform(sx, [-1, 1], [-4, 4]);
  const cardRx = useTransform(sy, [-1, 1], [2.4, -2.4]);
  const cardRy = useTransform(sx, [-1, 1], [-2.8, 2.8]);
  const haloRotate = useTransform(sx, [-1, 1], [-8, 8]);

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse") return;
    if (typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    px.set(Math.max(-1, Math.min(1, nx)));
    py.set(Math.max(-1, Math.min(1, ny)));
  };

  const handlePointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  useEffect(() => {
    const el = heroRef.current;
    if (!el || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const items = el.querySelectorAll(".inv-hero-stagger");
      if (items.length) {
        gsap.fromTo(
          items,
          { y: 18, opacity: 0.38 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.06,
            ease: "power3.out",
            onComplete: () => {
              gsap.set(items, { clearProps: "transform,opacity" });
            },
          },
        );
      }

      const photo = el.querySelector<HTMLElement>(".inv-hero-photo");
      if (photo) {
        gsap.fromTo(
          photo,
          { scale: 1.07, yPercent: 0 },
          {
            scale: 1,
            yPercent: -6,
            ease: "none",
            scrollTrigger: {
              trigger: el,
              start: "top top",
              end: "bottom top",
              scrub: 0.65,
            },
          },
        );
      }

      const wings = el.querySelectorAll<HTMLElement>(".inv-hero-wing");
      if (wings.length) {
        gsap.to(wings, {
          y: -24,
          ease: "none",
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: "bottom top",
            scrub: 0.65,
          },
        });
      }
    }, el);

    return () => ctx.revert();
  }, [format]);

  const symmetricBackdrop = (
    <motion.div
      aria-hidden="true"
      style={{ rotate: haloRotate }}
      className="pointer-events-none absolute left-1/2 top-1/2 -z-0 h-[min(78vw,680px)] w-[min(78vw,680px)] -translate-x-1/2 -translate-y-1/2 opacity-20"
    >
      <svg viewBox="0 0 400 400" className="h-full w-full fill-none stroke-trim">
        <circle cx="200" cy="200" r="192" strokeWidth="0.7" strokeDasharray="4 6" />
        <circle cx="200" cy="200" r="168" strokeWidth="0.9" />
        <rect x="65" y="65" width="270" height="270" strokeWidth="0.6" transform="rotate(45 200 200)" />
        <rect x="65" y="65" width="270" height="270" strokeWidth="0.6" />
      </svg>
    </motion.div>
  );

  if (format === "editorial-split") {
    return (
      <div
        ref={heroRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ perspective: 1400 }}
        className="relative mx-auto flex min-h-[calc(100dvh-7.5rem)] w-full max-w-[1400px] items-center px-3 pt-1 sm:px-6 lg:px-10"
      >
        {symmetricBackdrop}
        <motion.section
          aria-labelledby="invite-top"
          style={{ rotateX: cardRx, rotateY: cardRy }}
          className={`relative z-10 w-full overflow-hidden border-2 border-trim bg-surface shadow-[0_32px_70px_-20px_rgb(0_0_0/0.6)] ${paper} ${meta.hero}`}
        >
          <div className={`pointer-events-none absolute inset-2.5 border border-trim/55 ${meta.heroInner}`} aria-hidden="true" />
          <div className="relative z-10 grid min-h-[min(72dvh,660px)] items-stretch lg:grid-cols-[1.05fr_1fr]">
            <div className="relative flex flex-col justify-between bg-surface-soft/80 p-5 sm:p-7 lg:p-9">
              <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-trim/65 shadow-inner lg:aspect-auto lg:min-h-[360px] lg:flex-1">
                <img
                  src={heroPhoto}
                  alt={`${one} & ${two}`}
                  className="inv-hero-photo absolute inset-0 h-full w-full object-cover will-change-transform"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-black/10" />
                {inv.hashtag && (
                  <span className="absolute left-3.5 top-3.5 rounded-full border border-trim/70 bg-stage-deep/85 px-3.5 py-1 text-xs font-semibold tracking-wider text-on-stage backdrop-blur-sm">
                    {inv.hashtag}
                  </span>
                )}
              </div>
              {wardrobe && (
                <div className="inv-hero-stagger mt-3.5 rounded-xl border border-trim/45 bg-surface px-4 py-2.5 text-left">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-trim-ink">{labels.wardrobeLabel}</p>
                  <p className="mt-0.5 text-sm font-medium text-ink">{wardrobe}</p>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-center px-6 py-8 text-left sm:px-11 lg:px-12 lg:py-10">
              <div className="inv-hero-stagger flex items-center gap-3.5">
                <Emblem className="h-12 w-12 shrink-0" />
                <div>
                  {inv.shloka && <p className="text-xs font-semibold text-trim-ink">{inv.shloka}</p>}
                  <p lang={isDeva(lang) ? lang : "ne"} className="font-display text-2xl text-brand sm:text-3xl">
                    {labels.shubhaVivah}
                  </p>
                </div>
              </div>

              <p className={`inv-hero-stagger inv-eyebrow mt-5 text-trim-ink ${lang === "en" ? "inv-eyebrow-caps" : ""}`}>
                {labels.blessings}
              </p>
              <p className="inv-hero-stagger mt-1 text-lg font-semibold text-ink sm:text-xl">{hosts}</p>
              <p className="inv-hero-stagger mt-0.5 text-[15px] text-muted">{labels.requestPresence}</p>

              <h1 id="invite-top" tabIndex={-1} className="inv-hero-stagger mt-5 font-display leading-[1.02] text-brand outline-none">
                <span className="block text-5xl sm:text-6xl lg:text-[68px]">{one}</span>
                <span className="my-1.5 block text-2xl text-trim-ink sm:text-3xl" aria-hidden="true">{sep}</span>
                <span className="sr-only">{labels.and}</span>
                <span className="block text-5xl sm:text-6xl lg:text-[68px]">{two}</span>
              </h1>
              <p lang={otherLang} className="inv-hero-stagger mt-2.5 text-xl font-medium text-trim-ink">{otherNames}</p>

              <Divider className="inv-hero-stagger my-5 h-4 w-44" />

              <div className="inv-hero-stagger flex flex-wrap gap-3">
                <a
                  href="#ceremonies"
                  className="inline-flex min-h-11 items-center rounded-full bg-brand px-6 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-brand-dark"
                >
                  {labels.ceremoniesCta}
                </a>
                <a
                  href="#rsvp"
                  className="inline-flex min-h-11 items-center rounded-full border border-trim bg-white/85 px-6 text-xs font-semibold uppercase tracking-wider text-brand transition hover:bg-surface"
                >
                  {labels.rsvpCta}
                </a>
              </div>
            </div>
          </div>
        </motion.section>
      </div>
    );
  }

  if (format === "letter-seal") {
    return (
      <div
        ref={heroRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ perspective: 1400 }}
        className="relative mx-auto flex min-h-[calc(100dvh-7.5rem)] w-full max-w-[1360px] items-center px-3 pt-1 sm:px-6 lg:px-10"
      >
        {symmetricBackdrop}
        <motion.section
          aria-labelledby="invite-top"
          style={{ rotateX: cardRx, rotateY: cardRy }}
          className={`relative z-10 flex min-h-[min(72dvh,640px)] w-full flex-col justify-between overflow-hidden border-2 border-trim bg-surface px-6 pb-8 pt-8 shadow-[0_28px_65px_-18px_rgb(0_0_0/0.58)] sm:px-12 sm:py-11 lg:px-14 ${paper} ${meta.hero}`}
        >
          <div className={`pointer-events-none absolute inset-3 border border-trim/65 ${meta.heroInner}`} aria-hidden="true" />

          <div className="inv-hero-stagger relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-trim/40 pb-4">
            <div className="text-left">
              {inv.shloka && <p className="text-xs font-semibold text-trim-ink">{inv.shloka}</p>}
              <p lang={isDeva(lang) ? lang : "ne"} className="font-display text-2xl text-brand sm:text-3xl">{labels.shubhaVivah}</p>
            </div>
            <div className="flex items-center gap-3 rounded-full border border-trim/65 bg-surface-soft/85 px-4 py-1.5 shadow-sm">
              <Emblem className="h-9 w-9" />
              {inv.hashtag && (
                <span className="font-mono text-xs font-semibold text-brand">{inv.hashtag}</span>
              )}
            </div>
          </div>

          <div className="relative z-10 grid items-center gap-8 py-7 lg:grid-cols-[1.35fr_0.65fr]">
            <div className="text-center lg:text-left">
              <p className={`inv-hero-stagger inv-eyebrow text-trim-ink ${lang === "en" ? "inv-eyebrow-caps" : ""}`}>{labels.blessings}</p>
              <p className="inv-hero-stagger mt-1 text-lg font-medium text-ink">{hosts}</p>
              <p className="inv-hero-stagger mt-0.5 text-base text-muted">{labels.requestPresence}</p>
              <h1
                id="invite-top"
                tabIndex={-1}
                className="inv-hero-stagger mt-4 flex flex-wrap items-baseline justify-center gap-x-5 gap-y-1 font-display leading-[1.03] text-brand outline-none lg:justify-start"
              >
                <span className="text-5xl sm:text-6xl lg:text-[72px]">{one}</span>
                <span className="text-3xl text-trim-ink sm:text-4xl" aria-hidden="true">{sep}</span>
                <span className="sr-only">{labels.and}</span>
                <span className="text-5xl sm:text-6xl lg:text-[72px]">{two}</span>
              </h1>
              <p lang={otherLang} className="inv-hero-stagger mt-2.5 text-xl font-medium text-trim-ink">{otherNames}</p>
              <Divider className="inv-hero-stagger mx-auto my-5 h-4 w-44 lg:mx-0" />
            </div>

            <motion.div
              style={{ x: rightX, y: wingY, rotateY: rightRotY }}
              className="inv-hero-stagger inv-hero-wing relative space-y-4 rounded-2xl border border-trim/55 bg-surface-soft/70 p-6 text-left shadow-sm"
            >
              <WingCorners />
              {wardrobe && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-trim-ink">{labels.wardrobeLabel}</p>
                  <p className="mt-1 text-sm font-medium text-ink">{wardrobe}</p>
                </div>
              )}
              {hospitality && (
                <div className={wardrobe ? "border-t border-trim/30 pt-3" : ""}>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-trim-ink">{labels.hospitalityLabel}</p>
                  <p className="mt-1 text-sm text-muted">{hospitality}</p>
                </div>
              )}
              <div className="flex flex-wrap gap-2.5 pt-1">
                <a href="#ceremonies" className="inline-flex min-h-10 items-center rounded-full bg-brand px-4 text-xs font-semibold uppercase tracking-wider text-white hover:bg-brand-dark">
                  {labels.ceremoniesCta}
                </a>
                <a href="#rsvp" className="inline-flex min-h-10 items-center rounded-full border border-trim bg-surface px-4 text-xs font-semibold uppercase tracking-wider text-brand hover:bg-surface-soft">
                  {labels.rsvpCta}
                </a>
              </div>
            </motion.div>
          </div>

          <div className="inv-hero-stagger relative z-10 flex justify-center border-t border-trim/35 pt-4">
            <a
              href="#patra"
              className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-trim-ink opacity-85 hover:opacity-100"
            >
              <span>{labels.scrollHint}</span>
              <span aria-hidden="true" className="animate-bounce">↓</span>
            </a>
          </div>
        </motion.section>
      </div>
    );
  }

  if (format === "sacred-mandala") {
    return (
      <div
        ref={heroRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ perspective: 1400 }}
        className="relative mx-auto flex min-h-[calc(100dvh-7.5rem)] w-full max-w-[1400px] items-center px-3 pt-1 sm:px-6 lg:px-10"
      >
        {symmetricBackdrop}
        <div className="relative z-10 grid w-full items-center gap-6 lg:grid-cols-[0.78fr_minmax(0,580px)_0.78fr]">
          <motion.aside
            style={{ x: leftX, y: wingY, rotateY: leftRotY }}
            className="inv-hero-wing inv-hero-stagger relative hidden rounded-2xl border border-trim/45 bg-stage-deep/65 p-7 text-left text-on-stage shadow-xl backdrop-blur-md transition-colors hover:border-trim lg:block"
          >
            <WingCorners />
            {inv.shloka && <p className="text-sm font-semibold leading-relaxed text-on-stage">{inv.shloka}</p>}
            {wardrobe && (
              <div className="mt-4 border-t border-trim/30 pt-4">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-stage/85">{labels.wardrobeLabel}</p>
                <p className="mt-1 text-sm text-on-stage/95">{wardrobe}</p>
              </div>
            )}
          </motion.aside>

          <motion.section
            aria-labelledby="invite-top"
            style={{ rotateX: cardRx, rotateY: cardRy }}
            className={`relative overflow-hidden border-2 border-trim bg-surface px-6 pb-8 pt-9 text-center shadow-[0_0_90px_-14px_color-mix(in_srgb,var(--color-trim)_55%,transparent)] sm:px-10 ${paper} ${meta.hero}`}
          >
            <div className={`pointer-events-none absolute inset-2.5 border border-trim/65 ${meta.heroInner}`} aria-hidden="true" />
            <div className="relative z-10">
              <div className="inv-hero-stagger flex justify-center">
                <div className="rounded-full border border-trim/70 bg-stage-deep/5 p-2.5 shadow-inner">
                  <Emblem className="h-14 w-14" />
                </div>
              </div>
              <p lang={isDeva(lang) ? lang : "ne"} className="inv-hero-stagger mt-2.5 font-display text-2xl text-brand sm:text-3xl">{labels.shubhaVivah}</p>
              <p className={`inv-hero-stagger inv-eyebrow mt-3 text-trim-ink ${lang === "en" ? "inv-eyebrow-caps" : ""}`}>{labels.blessings}</p>
              <p className="inv-hero-stagger mt-1 text-base font-medium text-ink sm:text-lg">{hosts}</p>
              <p className="inv-hero-stagger mx-auto mt-0.5 max-w-sm text-sm text-muted">{labels.requestPresence}</p>

              <div className="inv-hero-stagger my-5 rounded-2xl border border-trim/55 bg-surface-soft/60 px-5 py-5">
                <h1 id="invite-top" tabIndex={-1} className="font-display leading-[1.03] text-brand outline-none">
                  <span className="block text-5xl sm:text-6xl">{one}</span>
                  <span className="my-1.5 inline-block rounded-full border border-trim/60 bg-surface px-3.5 py-0.5 text-lg text-trim-ink" aria-hidden="true">{sep}</span>
                  <span className="sr-only">{labels.and}</span>
                  <span className="block text-5xl sm:text-6xl">{two}</span>
                </h1>
                <p lang={otherLang} className="mt-2.5 text-lg font-medium text-trim-ink">{otherNames}</p>
              </div>

              <Divider className="inv-hero-stagger mx-auto my-4 h-4 w-40" />

              <a
                href="#patra"
                className="inv-hero-stagger mt-1 inline-flex flex-col items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-trim-ink opacity-80 hover:opacity-100"
              >
                <span>{labels.scrollHint}</span>
                <span className="h-4 w-px animate-bounce bg-gradient-to-b from-trim-ink to-transparent" aria-hidden="true" />
              </a>
            </div>
          </motion.section>

          <motion.aside
            style={{ x: rightX, y: wingY, rotateY: rightRotY }}
            className="inv-hero-wing inv-hero-stagger relative hidden rounded-2xl border border-trim/45 bg-stage-deep/65 p-7 text-left text-on-stage shadow-xl backdrop-blur-md transition-colors hover:border-trim lg:block"
          >
            <WingCorners />
            {inv.hashtag && (
              <span className="inline-block rounded-full border border-trim/60 bg-stage/70 px-3 py-1 font-mono text-xs text-on-stage">{inv.hashtag}</span>
            )}
            {hospitality && <p className="mt-4 text-sm leading-relaxed text-on-stage/95">{hospitality}</p>}
            <div className="mt-5 flex flex-col gap-2">
              <a href="#ceremonies" className="rounded-lg border border-trim/50 bg-stage/60 px-3.5 py-2 text-center text-xs font-semibold uppercase tracking-wider text-on-stage hover:bg-stage">
                {labels.ceremoniesCta} →
              </a>
              <a href="#rsvp" className="rounded-lg bg-on-stage px-3.5 py-2 text-center text-xs font-semibold uppercase tracking-wider text-stage hover:opacity-90">
                {labels.rsvpCta}
              </a>
            </div>
          </motion.aside>
        </div>
      </div>
    );
  }

  if (format === "botanical-folio") {
    return (
      <div
        ref={heroRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={{ perspective: 1400 }}
        className="relative mx-auto flex min-h-[calc(100dvh-7.5rem)] w-full max-w-[1360px] items-center px-3 pt-1 sm:px-6 lg:px-10"
      >
        {symmetricBackdrop}
        <motion.section
          aria-labelledby="invite-top"
          style={{ rotateX: cardRx, rotateY: cardRy }}
          className={`relative z-10 flex min-h-[min(72dvh,640px)] w-full flex-col justify-between overflow-hidden border-2 border-trim bg-surface px-6 pb-8 pt-8 text-center shadow-[0_28px_60px_-18px_rgb(0_0_0/0.56)] sm:px-12 lg:px-14 lg:py-11 ${paper} ${meta.hero}`}
        >
          <div className={`pointer-events-none absolute inset-3 border border-trim/60 ${meta.heroInner}`} aria-hidden="true" />
          <div className="inv-hero-stagger relative z-10 flex flex-col items-center">
            <Emblem className="h-12 w-12" />
            {inv.shloka && <p className="mt-2 text-xs font-semibold text-trim-ink">{inv.shloka}</p>}
            <p lang={isDeva(lang) ? lang : "ne"} className="mt-1 font-display text-2xl text-brand sm:text-3xl">{labels.shubhaVivah}</p>
            <p className={`inv-eyebrow mt-1.5 text-trim-ink ${lang === "en" ? "inv-eyebrow-caps" : ""}`}>{labels.blessings}</p>
          </div>

          <div className="inv-hero-stagger relative z-10 my-6 grid items-center gap-6 border-y border-trim/40 py-8 sm:grid-cols-[1fr_auto_1fr]">
            <motion.div style={{ x: leftX }} className="text-center sm:text-right">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-trim-ink">{hosts}</p>
              <p className="mt-1.5 font-display text-5xl text-brand sm:text-6xl">{one}</p>
            </motion.div>
            <div className="flex flex-col items-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-trim bg-surface-soft font-display text-2xl text-brand shadow-sm">
                {sep}
              </span>
            </div>
            <motion.div style={{ x: rightX }} className="text-center sm:text-left">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-muted">{inv.hashtag ?? labels.shubhaVivah}</p>
              <p className="mt-1.5 font-display text-5xl text-brand sm:text-6xl">{two}</p>
            </motion.div>
          </div>

          <h1 id="invite-top" tabIndex={-1} className="sr-only">{one} {labels.and} {two}</h1>

          <div className="inv-hero-stagger relative z-10 flex flex-col items-center gap-3">
            <p lang={otherLang} className="text-xl font-medium text-trim-ink">{otherNames}</p>
            <p className="mx-auto max-w-xl text-sm text-muted sm:text-base">{labels.requestPresence}</p>
            <div className="mt-1 flex flex-wrap justify-center gap-3">
              <a href="#ceremonies" className="inline-flex min-h-10 items-center rounded-full bg-brand px-6 text-xs font-semibold uppercase tracking-wider text-white hover:bg-brand-dark">
                {labels.ceremoniesCta}
              </a>
              <a href="#rsvp" className="inline-flex min-h-10 items-center rounded-full border border-trim bg-white/85 px-6 text-xs font-semibold uppercase tracking-wider text-brand hover:bg-surface">
                {labels.rsvpCta}
              </a>
            </div>
            <a
              href="#patra"
              className="mt-2 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.24em] text-trim-ink opacity-85 hover:opacity-100"
            >
              <span>{labels.scrollHint}</span>
              <span aria-hidden="true" className="animate-bounce">↓</span>
            </a>
          </div>
        </motion.section>
      </div>
    );
  }

  // Default: "arch-shrine" — Full-Page Three-Panel Symmetric Sanctuary Composition
  return (
    <div
      ref={heroRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{ perspective: 1400 }}
      className="relative mx-auto flex min-h-[calc(100dvh-7.5rem)] w-full max-w-[1400px] items-center px-3 pt-1 sm:px-6 lg:px-10"
    >
      {symmetricBackdrop}
      <div className="relative z-10 grid w-full items-center gap-6 lg:grid-cols-[0.76fr_minmax(0,560px)_0.76fr]">
        <motion.aside
          style={{ x: leftX, y: wingY, rotateY: leftRotY }}
          className="inv-hero-wing inv-hero-stagger relative hidden space-y-4 rounded-2xl border border-trim/45 bg-stage-deep/65 p-7 text-left text-on-stage shadow-xl backdrop-blur-md transition-colors hover:border-trim lg:block"
        >
          <WingCorners />
          {inv.shloka && <p className="font-display text-lg text-on-stage">{inv.shloka}</p>}
          {wardrobe && (
            <div className="border-t border-trim/30 pt-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-stage/85">{labels.wardrobeLabel}</p>
              <p className="mt-1 text-sm text-on-stage/95">{wardrobe}</p>
            </div>
          )}
        </motion.aside>

        <motion.section
          aria-labelledby="invite-top"
          style={{ rotateX: cardRx, rotateY: cardRy }}
          className={`relative overflow-hidden border-2 border-trim bg-surface px-6 pb-8 pt-10 text-center shadow-[0_28px_65px_-18px_rgb(0_0_0/0.6)] sm:px-10 ${paper} ${meta.hero}`}
        >
          <div className={`pointer-events-none absolute inset-2.5 border border-trim/60 ${meta.heroInner}`} aria-hidden="true" />
          <Emblem className="inv-hero-stagger mx-auto h-14 w-14" />
          {inv.shloka && <p className="inv-hero-stagger mt-2 text-xs font-semibold text-trim-ink lg:hidden">{inv.shloka}</p>}
          <p lang={isDeva(lang) ? lang : "ne"} className="inv-hero-stagger mt-1.5 font-display text-2xl text-brand sm:text-3xl">{labels.shubhaVivah}</p>
          <p className={`inv-hero-stagger inv-eyebrow mt-3 text-trim-ink ${lang === "en" ? "inv-eyebrow-caps" : ""}`}>{labels.blessings}</p>
          <p className="inv-hero-stagger mt-1 text-lg font-medium">{hosts}</p>
          <p className="inv-hero-stagger mx-auto mt-0.5 max-w-[20rem] text-sm leading-snug text-muted">{labels.requestPresence}</p>
          <span className="inv-hero-stagger inv-hairline mx-auto mt-4 block" aria-hidden="true" />

          <h1 id="invite-top" tabIndex={-1} className="inv-hero-stagger mt-4 font-display leading-[1.03] text-brand outline-none">
            <span className="block text-5xl sm:text-6xl lg:text-[66px]">{one}</span>
            <span className="my-1.5 block text-3xl text-trim-ink" aria-hidden="true">{sep}</span>
            <span className="sr-only">{labels.and}</span>
            <span className="block text-5xl sm:text-6xl lg:text-[66px]">{two}</span>
          </h1>
          <p lang={otherLang} className="inv-hero-stagger mt-2 text-xl font-medium text-trim-ink">{otherNames}</p>

          <Divider className="inv-hero-stagger mx-auto my-5 h-4 w-44" />

          <a
            href="#patra"
            className="inv-hero-stagger mt-1 inline-flex flex-col items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.25em] text-trim-ink opacity-80 transition-opacity hover:opacity-100"
          >
            <span>{labels.scrollHint}</span>
            <span className="h-4 w-px animate-bounce bg-gradient-to-b from-trim-ink to-transparent" aria-hidden="true" />
          </a>
        </motion.section>

        <motion.aside
          style={{ x: rightX, y: wingY, rotateY: rightRotY }}
          className="inv-hero-wing inv-hero-stagger relative hidden space-y-4 rounded-2xl border border-trim/45 bg-stage-deep/65 p-7 text-left text-on-stage shadow-xl backdrop-blur-md transition-colors hover:border-trim lg:block"
        >
          <WingCorners />
          {inv.hashtag && (
            <span className="inline-block rounded-full border border-trim/60 bg-stage/70 px-3 py-1 font-mono text-xs text-on-stage">{inv.hashtag}</span>
          )}
          {hospitality && <p className="text-sm leading-relaxed text-on-stage/95">{hospitality}</p>}
          <div className="flex flex-col gap-2 pt-2">
            <a href="#ceremonies" className="rounded-lg border border-trim/50 bg-stage/60 px-3.5 py-2 text-center text-xs font-semibold uppercase tracking-wider text-on-stage hover:bg-stage">
              {labels.ceremoniesCta} →
            </a>
            <a href="#rsvp" className="rounded-lg bg-on-stage px-3.5 py-2 text-center text-xs font-semibold uppercase tracking-wider text-stage hover:opacity-90">
              {labels.rsvpCta}
            </a>
          </div>
        </motion.aside>
      </div>
    </div>
  );
}
