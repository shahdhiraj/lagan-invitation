import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { fmt, getDict } from "@/i18n";
import { pick, pickTriplet } from "@/lib/format";
import { usingSupabase } from "@/lib/repo";
import { INVITE_DESIGNS, type InviteDesign, type Locale } from "@/lib/types";
import { invitationHostKeys, invitations } from "@/data/invitations";
import { getTemplateDemo } from "@/data/templateDemos";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { stationeryPath } from "@/lib/stationeryPaths";
import { TEMPLATE_SLUGS } from "@/data/templateSlugs";

// the previews carry the envelope, paper and typewriter code: fetched when the section is near
const StationeryCards = lazy(() => import("@/components/invitation/StationeryCards"));
import { PREVIEW_HAS_MP4, PREVIEW_VERSION, PREVIEW_VIDEOS } from "@/data/previews";
import { DesignCard } from "@/components/invite/DesignCard";
import { DesignThumb } from "@/components/invite/DesignThumb";
import { designsIn, PHOTOREAL, type DesignFilter } from "@/components/invite/designGroups";
import { ART } from "@/components/invite/designs";
import { DESIGNS, themeStyle } from "@/components/invite/designs/meta";

gsap.registerPlugin(ScrollTrigger);

const COUNT = { count: INVITE_DESIGNS.length };
const STATIONERY_COUNT = { count: TEMPLATE_SLUGS.length };
const SAMPLE = invitations[0].slug;

const SPOTLIGHTS: readonly InviteDesign[] = ["saubhagya", "sindoor", "diyo", "himal", "resham", "agni", "mandala", "dhoka"];

export function InvitationsPage({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const t = d.invitations;
  const otherLang: Locale = lang === "en" ? "ne" : "en";
  const otherDict = getDict(otherLang);

  const pageRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLUListElement>(null);
  const spotlightStageRef = useRef<HTMLDivElement>(null);

  const [spotlight, setSpotlight] = useState<InviteDesign>("saubhagya");
  const [replayTick, setReplayTick] = useState(0);
  const [filter, setFilter] = useState<DesignFilter>("all");
  const [liveMotion, setLiveMotion] = useState(true);

  useDocumentMeta({
    title: `${t.metaTitle} · ${d.brand.name}`,
    description: fmt(t.subtitle, COUNT, lang),
  });

  const filteredDesigns = useMemo(() => designsIn(filter), [filter]);

  // Lenis inertial wheel scroll + parallax stage synced with ScrollTrigger
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    ScrollTrigger.config({ ignoreMobileResize: true });
    const lenis = new Lenis({ lerp: 0.088, smoothWheel: true, wheelMultiplier: 0.92, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);

    const ticker = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(ticker);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      if (spotlightStageRef.current) {
        gsap.fromTo(
          spotlightStageRef.current,
          { y: 0 },
          {
            y: -28,
            ease: "none",
            scrollTrigger: {
              trigger: spotlightStageRef.current,
              start: "top 15%",
              end: "bottom top",
              scrub: 0.6,
            },
          },
        );
      }
    }, pageRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(ticker);
      lenis.destroy();
    };
  }, []);

  // Crisp staggered card entrance when category filter changes
  useEffect(() => {
    const list = galleryRef.current;
    if (!list || typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const cards = list.querySelectorAll(".inv-gallery-item");
      if (!cards.length) return;
      gsap.fromTo(
        cards,
        { y: 20, opacity: 0.45 },
        {
          y: 0,
          opacity: 1,
          duration: 0.5,
          stagger: 0.035,
          ease: "power3.out",
          onComplete: () => {
            gsap.set(cards, { clearProps: "transform,opacity" });
          },
        },
      );
    }, list);

    return () => ctx.revert();
  }, [filter]);

  const spotDemo = getTemplateDemo(spotlight);
  const spotMeta = DESIGNS[spotlight];
  const SpotGate = ART[spotlight].Gate;
  const spotNames = `${pick(spotDemo, "partner_one", lang)} ${d.invite.and} ${pick(spotDemo, "partner_two", lang)}`;
  const spotText = t.designs[spotlight];

  const sampleHref = `/${lang}/i/${SAMPLE}`;
  const demoReplies = usingSupabase() ? null : `/${lang}/invitations/${SAMPLE}/replies?key=${invitationHostKeys[SAMPLE]}`;

  return (
    <div ref={pageRef} className="w-full overflow-x-clip">
      {/* 1. Full-Page Live Theater Showcase Hero */}
      <section className="relative flex min-h-[calc(100svh-5rem)] w-full items-center bg-gradient-to-b from-blush/65 via-white to-white py-10 sm:py-14">
        <div className="mx-auto grid w-full max-w-[1480px] items-center gap-10 px-4 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:px-12">
          <div>
            <span className="lg-tag lg-tag--night mb-4">{fmt(t.filterAll, COUNT, lang)} · 60fps</span>
            <h1 className="lg-display max-w-3xl">{emphasiseLast(t.title)}</h1>
            <p className="lg-lede mt-5 max-w-2xl">{fmt(t.subtitle, COUNT, lang)}</p>

            {/* Quick Spotlight Template Selector Strip */}
            <div className="mt-7">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-[0.16em] text-muted">{t.designsTitle}</p>
              <div className="flex flex-wrap gap-2">
                {SPOTLIGHTS.map((id) => {
                  const active = spotlight === id;
                  const meta = DESIGNS[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setSpotlight(id);
                        setReplayTick((n) => n + 1);
                      }}
                      aria-pressed={active}
                      className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition-all duration-300 active:scale-95 ${
                        active
                          ? "border-ink bg-ink text-white shadow-sm"
                          : "border-line-2 bg-white text-ink hover:border-accent hover:text-accent"
                      }`}
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-white/60"
                        style={{ backgroundColor: meta.palette.brand }}
                        aria-hidden="true"
                      />
                      <span>{t.designs[id].name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#designs" className="lg-btn lg-btn--accent lg-btn--lg">
                {t.allDesigns}
                <Arrow />
              </a>
              <Link to={sampleHref} className="lg-btn lg-btn--ghost lg-btn--lg">
                {t.seeSample}
              </Link>
              <Link to={`/${lang}/dashboard/client?tab=templates`} className="lg-btn lg-btn--ghost lg-btn--lg">
                {t.makeYours}
              </Link>
            </div>

            <p className="mt-5 flex items-center gap-2 text-[15px] font-medium text-ok">
              <svg className="lg-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
              {t.free}
            </p>
          </div>

          {/* Interactive Video-Like Live Theater Stage (Names Only, Zero Dates) */}
          <div ref={spotlightStageRef} className="mx-auto w-full max-w-[440px]">
            <div
              data-invite={spotlight}
              style={themeStyle(spotlight)}
              className="rounded-[2.4rem] border border-trim/45 bg-stage p-5 shadow-[0_32px_70px_-24px_rgba(34,12,18,0.65)] transition-colors duration-500 sm:p-7"
            >
              <div className="mb-4 flex items-center justify-between gap-2 text-on-stage">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-on-stage/85">
                    {spotText.name} · {d.invite.heroFormats[spotMeta.layout.hero]}
                  </p>
                  <p className="font-display text-2xl leading-tight text-on-stage">{spotNames}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setReplayTick((n) => n + 1)}
                  className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-trim/65 bg-stage-deep/85 px-3 text-xs font-semibold text-on-stage transition hover:border-trim active:scale-95"
                >
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current stroke-2" aria-hidden="true">
                    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                    <path d="M3 3v5h5" />
                  </svg>
                  <span>{t.replaySpotlight}</span>
                </button>
              </div>

              <Link
                to={`/${lang}/designs/${spotlight}`}
                aria-label={`${spotText.name}: ${t.openFullPreview}`}
                className="group block overflow-hidden rounded-[1.8rem] border border-trim/60 bg-stage-deep shadow-inner"
              >
                <DesignThumb
                  key={`${spotlight}-${replayTick}`}
                  aspect={spotMeta.aspect}
                  autoPlayInView
                  compactAspect
                  playTrigger={replayTick}
                  video={
                    PREVIEW_VIDEOS.includes(spotlight)
                      ? { base: `/previews/${spotlight}`, version: PREVIEW_VERSION, hasMp4: PREVIEW_HAS_MP4 }
                      : undefined
                  }
                >
                  <SpotGate names={spotNames} />
                </DesignThumb>
              </Link>

              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {[spotMeta.palette.stage, spotMeta.palette.surface, spotMeta.palette.brand, spotMeta.palette.trim].map((hex, idx) => (
                    <span key={hex + idx} className="h-4 w-4 rounded-full border border-white/50" style={{ backgroundColor: hex }} />
                  ))}
                </div>
                <Link
                  to={`/${lang}/designs/${spotlight}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-on-stage px-4 text-xs font-bold uppercase tracking-wider text-stage-deep transition hover:opacity-90"
                >
                  <span>{t.openFullPreview}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. FEATURED: the stationery templates (royal, photographic, animated), the main show of this page. They share one set of wedding details. */}
      <section id="stationery" className="relative w-full scroll-mt-20 overflow-hidden bg-[#2a0610] py-16 text-white sm:py-24" aria-labelledby="stationery-h">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.14]" style={{ backgroundImage: "url(/stationery/velvet.webp)", backgroundSize: "cover", backgroundPosition: "50% 60%" }} />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 62% 52% at 50% 0%, rgb(214 169 74 / 0.24), transparent 70%), radial-gradient(ellipse 80% 50% at 50% 110%, rgb(120 20 40 / 0.5), transparent 70%)" }} />
        <div className="relative mx-auto w-full max-w-[1480px] px-4 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-white/15 pb-8">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.2em] text-[#e6c98d]">{t.stationeryKicker}</p>
              <h2 id="stationery-h" className="lg-h1 mt-3 !text-white">{t.stationeryTitle}</h2>
              <p className="lg-lede mt-3 max-w-[70ch] !text-white/80">{fmt(t.stationeryBody, STATIONERY_COUNT, lang)}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to={stationeryPath(lang)} className="lg-btn lg-btn--white">{fmt(t.stationeryGallery, STATIONERY_COUNT, lang)}</Link>
              <Link to={stationeryPath(lang, "editor")} className="lg-btn border border-white/40 bg-transparent text-white hover:bg-white/10">{t.stationeryEdit}</Link>
            </div>
          </div>
          <Suspense fallback={<div className="mt-8 h-[32rem]" aria-hidden="true" />}>
            <StationeryCards lang={lang} labels={{ preview: t.stationeryPreview, customize: t.stationeryCustomize }} />
          </Suspense>
        </div>
      </section>

      {/* 2. Features Band */}
      <section className="lg-sec lg-sec--blush w-full" aria-labelledby="features">
        <div className="mx-auto w-full max-w-[1480px] px-4 sm:px-8 lg:px-12">
          <div className="lg-head"><h2 id="features" className="lg-h2">{t.featuresTitle}</h2></div>
          <dl className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {t.features.map((f) => (
              <div key={f.t} className="lg-card lg-lift border border-line-2/60">
                <dt className="lg-h3">{f.t}</dt>
                <dd className="mt-2 text-ink-2 text-muted">{f.b}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 3. Full-Page 17-Design Lookbook Gallery */}
      <section id="designs" className="lg-sec w-full scroll-mt-20" aria-labelledby="designs-h">
        <div className="mx-auto w-full max-w-[1520px] px-4 sm:px-8 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-6 border-b border-line-2 pb-7">
            <div>
              <h2 id="designs-h" className="lg-h1">{t.designsTitle}</h2>
              <p className="lg-lede mt-3">{fmt(t.designsBody, COUNT, lang)}</p>
            </div>

            {/* Live Motion Preference Switch */}
            <button
              type="button"
              onClick={() => setLiveMotion((m) => !m)}
              aria-pressed={liveMotion}
              className={`inline-flex min-h-11 items-center gap-2.5 rounded-full border px-4 text-sm font-semibold transition-all ${
                liveMotion
                  ? "border-accent bg-blush-100 text-accent shadow-xs"
                  : "border-line-2 bg-white text-muted hover:border-ink hover:text-ink"
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-full transition-colors ${
                  liveMotion ? "animate-pulse bg-accent" : "bg-line-2"
                }`}
                aria-hidden="true"
              />
              <span>{liveMotion ? t.liveMotionOn : t.liveMotionOff}</span>
            </button>
          </div>

          {/* Interactive Style Filter Pills */}
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label={t.designsTitle}>
            {(
              [
                { id: "all", label: fmt(t.filterAll, COUNT, lang) },
                { id: "photoreal", label: t.filterPhotoreal },
                { id: "doors", label: t.filterDoors },
                { id: "floral", label: t.filterFloral },
                { id: "sacred", label: t.filterSacred },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  aria-pressed={active}
                  className={`min-h-10 rounded-full border px-4 text-sm font-semibold transition-all duration-300 active:scale-95 ${
                    active
                      ? "border-accent bg-accent text-white shadow-sm"
                      : "border-line-2 bg-white text-ink-2 hover:border-accent hover:text-accent"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <ul
            ref={galleryRef}
            className="mt-10 grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {filteredDesigns.map((id, i) => {
              const { Gate } = ART[id];
              const text = t.designs[id];
              const demo = getTemplateDemo(id);
              const meta = DESIGNS[id];
              const demoNames = `${pick(demo, "partner_one", lang)} ${d.invite.and} ${pick(demo, "partner_two", lang)}`;
              const formatLabel = d.invite.heroFormats[meta.layout.hero];
              const cityLabel = pickTriplet(lang, demo.partner_one_home_en, demo.partner_one_home_ne, demo.partner_one_home_hi);
              const tagText = PHOTOREAL.includes(id) ? `${t.photoreal} · ${formatLabel}` : formatLabel;
              return (
                <li key={id} className="inv-gallery-item h-full">
                  <DesignCard
                    to={`/${lang}/designs/${id}`}
                    ariaLabel={`${text.name}: ${t.seeSample}`}
                    theme={themeStyle(id)}
                    design={id}
                    badge={text.cta}
                    name={text.name}
                    otherName={otherDict.invitations.designs[id].name}
                    otherLang={otherLang}
                    tag={tagText}
                    paperLabel={meta.paper}
                    swatches={[meta.palette.stage, meta.palette.surface, meta.palette.brand, meta.palette.trim]}
                    couple={`${demoNames} · ${cityLabel.split(",")[0]}`}
                    blurb={text.blurb}
                    cta={t.seeSample}
                  >
                    <DesignThumb
                      aspect={meta.aspect}
                      delay={i * 180}
                      autoPlayInView={liveMotion}
                      compactAspect
                      video={
                        PREVIEW_VIDEOS.includes(id)
                          ? { base: `/previews/${id}`, version: PREVIEW_VERSION, hasMp4: PREVIEW_HAS_MP4 }
                          : undefined
                      }
                    >
                      <Gate names={demoNames} />
                    </DesignThumb>
                  </DesignCard>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* 4. How It Works */}
      <section className="lg-sec lg-sec--blush w-full" aria-labelledby="how">
        <div className="mx-auto w-full max-w-[1480px] px-4 sm:px-8 lg:px-12">
          <div className="lg-head"><h2 id="how" className="lg-h2">{t.howTitle}</h2></div>
          <ol className="grid gap-4 sm:grid-cols-3">
            {t.steps.map((step, i) => {
              const last = i === t.steps.length - 1;
              return (
                <li key={step} className={`lg-card flex min-h-[220px] flex-col ${last ? "lg-card--accent" : ""}`}>
                  <span aria-hidden="true" className={`font-sans text-[56px] font-light leading-none tracking-[-0.04em] ${last ? "text-white/60" : "text-rose-300"}`}>
                    {lang === "ne" || lang === "hi" ? ["१", "२", "३"][i] : i + 1}
                  </span>
                  <p className={`mt-auto pt-6 font-display text-[clamp(21px,1.8vw,26px)] leading-[1.2] ${last ? "text-white" : "text-ink"}`}>{step}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section className="lg-sec--tight w-full">
        <div className="mx-auto max-w-4xl px-4">
          <div className="lg-card lg-card--blush border border-line-2">
            <p className="max-w-[70ch] text-[15px] text-muted">{t.stubNote}</p>
            {demoReplies && (
              <Link to={demoReplies} className="lg-link mt-3">
                {d.replies.title} (demo) <Arrow />
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

/** One word in the accent italic, like a printed invitation: the last word of the headline. */
function emphasiseLast(text: string) {
  const i = text.lastIndexOf(" ");
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i + 1)}
      <em>{text.slice(i + 1)}</em>
    </>
  );
}

function Arrow() {
  return (
    <svg className="lg-ico" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
