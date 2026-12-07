import { useRef, useState } from "react";
import { gsap } from "gsap";
import type { Invitation, InviteElder, Locale } from "@/lib/types";
import { pick, pickTriplet } from "@/lib/format";
import type { CoupleFormat } from "./designs/meta";
import { SectionHeading, SunburstMedallion } from "./AnimatedCard";
import { useViewportReveal } from "./useRevealTrigger";

type CoupleLabels = {
  title: string;
  brideLabel: string;
  groomLabel: string;
  daughterOf: string;
  sonOf: string;
  connector: string;
  eldersTitle?: string;
};

function PinBadge({ label, dark = false }: { label: string; dark?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-transform duration-300 hover:scale-[1.03] ${
        dark
          ? "border-trim/55 bg-stage/75 text-on-stage hover:border-on-stage/60 hover:bg-stage"
          : "border-trim/45 bg-surface-soft/80 text-trim-ink hover:border-brand/50 hover:text-brand"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0 fill-none stroke-current stroke-[1.8]" aria-hidden="true">
        <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
        <circle cx="12" cy="10" r="2.1" />
      </svg>
      <span>{label}</span>
    </span>
  );
}

function ElderPills({
  elders,
  lang,
  title,
  dark = false,
}: {
  elders: InviteElder[];
  lang: Locale;
  title?: string;
  dark?: boolean;
}) {
  if (!elders.length) return null;
  return (
    <div className="mt-5 w-full border-t border-trim/30 pt-4">
      {title && (
        <p className={`text-[11px] font-bold uppercase tracking-[0.2em] ${dark ? "text-on-stage/90" : "text-trim-ink"}`}>
          {title}
        </p>
      )}
      <div className="mt-2.5 flex flex-wrap justify-center gap-2">
        {elders.map((k) => (
          <span
            key={k.name_en}
            className={`group/elder inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs transition-all duration-300 hover:-translate-y-0.5 ${
              dark
                ? "border-trim/45 bg-stage/75 text-on-stage hover:border-on-stage/60 hover:bg-stage"
                : "border-trim/40 bg-white/85 text-ink hover:border-brand/60 hover:bg-white shadow-xs"
            }`}
          >
            <span className={dark ? "text-on-stage/80" : "text-muted"}>
              {pickTriplet(lang, k.role_en, k.role_ne, k.role_hi)}:
            </span>
            <strong className="font-semibold">{pickTriplet(lang, k.name_en, k.name_ne, k.name_hi)}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * Renders Bride & Groom and family kinship with interactive micro-UI cards across
 * 4 full-page responsive visual formats (`symmetrical-foil`, `twin-cards`,
 * `editorial-banner`, and `medallion-ring`):
 * - Sculpted crest cards with hover depth lift, interactive focus ring, and initial seal
 * - Hometown pin pills & hover-reactive elders blessings chips
 * - Interactive union medallion center crest
 */
export function CouplePair({
  inv,
  lang,
  labels,
  format = "symmetrical-foil",
  paper = "",
}: {
  inv: Invitation;
  lang: Locale;
  labels: CoupleLabels;
  format?: CoupleFormat;
  paper?: string;
}) {
  const rootRef = useRef<HTMLElement>(null);
  const [focusedSide, setFocusedSide] = useState<"bride" | "groom" | null>(null);
  const [unionSpin, setUnionSpin] = useState(0);

  const brideName =
    pickTriplet(lang, inv.partner_one_full_en, inv.partner_one_full_ne, inv.partner_one_full_hi) ||
    pick(inv, "partner_one", lang);
  const brideParents = pickTriplet(lang, inv.partner_one_parents_en, inv.partner_one_parents_ne, inv.partner_one_parents_hi);
  const brideHome = pickTriplet(lang, inv.partner_one_home_en, inv.partner_one_home_ne, inv.partner_one_home_hi);

  const groomName =
    pickTriplet(lang, inv.partner_two_full_en, inv.partner_two_full_ne, inv.partner_two_full_hi) ||
    pick(inv, "partner_two", lang);
  const groomParents = pickTriplet(lang, inv.partner_two_parents_en, inv.partner_two_parents_ne, inv.partner_two_parents_hi);
  const groomHome = pickTriplet(lang, inv.partner_two_home_en, inv.partner_two_home_ne, inv.partner_two_home_hi);

  const brideElders = inv.bride_elders ?? [];
  const groomElders = inv.groom_elders ?? [];

  useViewportReveal(
    rootRef,
    (el) => {
      const ctx = gsap.context(() => {
        const brideItems = el.querySelectorAll(".inv-per-bride");
        const groomItems = el.querySelectorAll(".inv-per-groom");
        const medal = el.querySelector(".inv-medal");
        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          onComplete: () => {
            gsap.set([...brideItems, ...groomItems, ...(medal ? [medal] : [])], {
              clearProps: "transform,opacity",
            });
          },
        });
        if (brideItems.length) tl.fromTo(brideItems, { y: 20, opacity: 0.35 }, { y: 0, opacity: 1, duration: 0.6 }, 0);
        if (groomItems.length) tl.fromTo(groomItems, { y: 20, opacity: 0.35 }, { y: 0, opacity: 1, duration: 0.6 }, 0.08);
        if (medal) tl.fromTo(medal, { scale: 0.78 }, { scale: 1, duration: 0.55, ease: "back.out(1.4)" }, 0.14);
      }, el);
      return () => ctx.revert();
    },
    [format],
  );

  const brideInitial = pick(inv, "partner_one", lang).charAt(0);
  const groomInitial = pick(inv, "partner_two", lang).charAt(0);

  if (format === "twin-cards") {
    return (
      <section ref={rootRef} id="families" aria-labelledby="couple-pair-h" className="relative w-full overflow-hidden px-4 py-14 sm:py-20">
        <SectionHeading id="couple-pair-h" title={labels.title} tone="stage" />
        <div className="mx-auto mt-10 grid max-w-[1320px] gap-7 md:grid-cols-2">
          {[
            {
              key: "bride" as const,
              cls: "inv-per-bride",
              role: labels.brideLabel,
              relation: labels.daughterOf,
              name: brideName,
              parents: brideParents,
              home: brideHome,
              elders: brideElders,
              initial: brideInitial,
            },
            {
              key: "groom" as const,
              cls: "inv-per-groom",
              role: labels.groomLabel,
              relation: labels.sonOf,
              name: groomName,
              parents: groomParents,
              home: groomHome,
              elders: groomElders,
              initial: groomInitial,
            },
          ].map((p) => {
            const active = focusedSide === p.key;
            return (
              <article
                key={p.role}
                onPointerEnter={() => setFocusedSide(p.key)}
                onPointerLeave={() => setFocusedSide(null)}
                onClick={() => setFocusedSide(active ? null : p.key)}
                className={`${p.cls} group relative overflow-hidden rounded-3xl border-2 bg-surface p-7 text-center text-ink transition-all duration-500 hover:-translate-y-1.5 sm:p-9 ${
                  active ? "border-brand shadow-[0_28px_60px_-20px_rgb(0_0_0/0.6)]" : "border-trim shadow-[0_22px_50px_-20px_rgb(0_0_0/0.45)]"
                } ${paper}`}
              >
                <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-trim bg-surface-soft font-display text-3xl text-brand shadow-inner transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">
                  {p.initial}
                </span>
                <p className="mt-3 text-xs font-bold uppercase tracking-[0.22em] text-trim-ink">{p.role}</p>
                <h3 className="mt-1 font-display text-3xl text-brand sm:text-4xl lg:text-[42px]">{p.name}</h3>
                {p.home && (
                  <div className="mt-3 flex justify-center">
                    <PinBadge label={p.home} />
                  </div>
                )}
                {p.parents && (
                  <div className="mt-5 rounded-2xl border border-trim/35 bg-surface-soft/75 px-5 py-3.5 transition-colors group-hover:border-trim/65">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-muted">{p.relation}</p>
                    <p className="mt-1 text-base font-semibold text-ink">{p.parents}</p>
                  </div>
                )}
                <ElderPills elders={p.elders} lang={lang} title={labels.eldersTitle} />
              </article>
            );
          })}
        </div>
      </section>
    );
  }

  if (format === "editorial-banner") {
    return (
      <section ref={rootRef} id="families" aria-labelledby="couple-pair-h" className="relative w-full overflow-hidden px-4 py-14 sm:py-20">
        <SectionHeading id="couple-pair-h" title={labels.title} tone="stage" />
        <div className="mx-auto mt-10 max-w-[1320px] space-y-6">
          {[
            {
              cls: "inv-per-bride",
              role: labels.brideLabel,
              relation: labels.daughterOf,
              name: brideName,
              parents: brideParents,
              home: brideHome,
              elders: brideElders,
              initial: brideInitial,
              flip: false,
            },
            {
              cls: "inv-per-groom",
              role: labels.groomLabel,
              relation: labels.sonOf,
              name: groomName,
              parents: groomParents,
              home: groomHome,
              elders: groomElders,
              initial: groomInitial,
              flip: true,
            },
          ].map((p) => (
            <article
              key={p.role}
              className={`${p.cls} group grid items-center gap-6 rounded-3xl border-2 border-trim bg-surface p-6 text-ink shadow-xl transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl md:grid-cols-[auto_1fr] sm:p-9 ${paper}`}
            >
              <div
                className={`flex h-24 w-24 shrink-0 items-center justify-center rounded-2xl border-2 border-trim bg-surface-soft font-display text-5xl text-brand shadow-inner transition-transform duration-500 group-hover:scale-105 ${
                  p.flip ? "md:order-2" : ""
                }`}
              >
                {p.initial}
              </div>
              <div className={`text-left ${p.flip ? "md:order-1 md:text-right" : ""}`}>
                <div className={`flex flex-wrap items-center gap-2.5 ${p.flip ? "md:justify-end" : ""}`}>
                  <span className="rounded-full bg-brand px-3.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
                    {p.role}
                  </span>
                  {p.home && <PinBadge label={p.home} />}
                </div>
                <h3 className="mt-2 font-display text-3xl text-brand sm:text-4xl lg:text-[42px]">{p.name}</h3>
                {p.parents && (
                  <p className="mt-1.5 text-[15px] text-ink">
                    <span className="text-muted">{p.relation}:</span> <span className="font-semibold">{p.parents}</span>
                  </p>
                )}
                {p.elders.length > 0 && (
                  <div className={`mt-3 flex flex-wrap gap-2 ${p.flip ? "md:justify-end" : ""}`}>
                    {p.elders.map((k) => (
                      <span
                        key={k.name_en}
                        className="rounded-xl border border-trim/35 bg-surface-soft/80 px-3 py-1 text-xs text-ink transition-transform duration-300 hover:-translate-y-0.5"
                      >
                        <span className="text-muted">{pickTriplet(lang, k.role_en, k.role_ne, k.role_hi)}:</span>{" "}
                        <strong className="font-semibold">{pickTriplet(lang, k.name_en, k.name_ne, k.name_hi)}</strong>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    );
  }

  if (format === "medallion-ring") {
    return (
      <section ref={rootRef} id="families" aria-labelledby="couple-pair-h" className="relative w-full overflow-hidden px-4 py-14 sm:py-20">
        <SectionHeading id="couple-pair-h" title={labels.title} tone="stage" />
        <div className={`mx-auto mt-10 max-w-[1320px] rounded-3xl border-2 border-trim bg-surface px-6 py-10 text-ink shadow-2xl sm:px-12 ${paper}`}>
          <div className="grid items-center gap-8 md:grid-cols-[1fr_auto_1fr]">
            <article className="inv-per-bride group rounded-2xl border border-trim/30 bg-surface-soft/35 p-6 text-center transition-all duration-300 hover:border-trim hover:bg-surface-soft/75">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-trim-ink">{labels.brideLabel}</p>
              <h3 className="mt-1 font-display text-3xl text-brand sm:text-4xl">{brideName}</h3>
              {brideHome && (
                <div className="mt-2 flex justify-center">
                  <PinBadge label={brideHome} />
                </div>
              )}
              {brideParents && (
                <p className="mt-3 text-sm text-ink">
                  <span className="text-muted">{labels.daughterOf}</span>{" "}
                  <strong className="block font-semibold">{brideParents}</strong>
                </p>
              )}
              <ElderPills elders={brideElders} lang={lang} title={labels.eldersTitle} />
            </article>

            <div className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => setUnionSpin((s) => s + 180)}
                aria-label={labels.connector}
                style={{ transform: `rotate(${unionSpin}deg)` }}
                className="flex h-16 w-16 cursor-pointer items-center justify-center rounded-full border-2 border-trim bg-surface-soft font-display text-2xl text-brand shadow-md transition-transform duration-700 hover:scale-110"
              >
                {labels.connector}
              </button>
            </div>

            <article className="inv-per-groom group rounded-2xl border border-trim/30 bg-surface-soft/35 p-6 text-center transition-all duration-300 hover:border-trim hover:bg-surface-soft/75">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-trim-ink">{labels.groomLabel}</p>
              <h3 className="mt-1 font-display text-3xl text-brand sm:text-4xl">{groomName}</h3>
              {groomHome && (
                <div className="mt-2 flex justify-center">
                  <PinBadge label={groomHome} />
                </div>
              )}
              {groomParents && (
                <p className="mt-3 text-sm text-ink">
                  <span className="text-muted">{labels.sonOf}</span>{" "}
                  <strong className="block font-semibold">{groomParents}</strong>
                </p>
              )}
              <ElderPills elders={groomElders} lang={lang} title={labels.eldersTitle} />
            </article>
          </div>
        </div>
      </section>
    );
  }

  // Default: "symmetrical-foil" — Luminous Translucent Sanctuary Cards with Interactive Union Crest
  return (
    <section
      ref={rootRef}
      id="families"
      aria-labelledby="couple-pair-h"
      className="relative w-full overflow-hidden px-4 py-16 sm:py-24"
    >
      <SectionHeading id="couple-pair-h" title={labels.title} tone="stage" />

      <div className="mx-auto mt-12 grid max-w-[1340px] grid-cols-1 items-stretch justify-items-stretch gap-7 md:mt-14 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:gap-8">
        {/* Bride Lineage Interactive Card */}
        <article
          onPointerEnter={() => setFocusedSide("bride")}
          onPointerLeave={() => setFocusedSide(null)}
          className={`inv-per-bride group relative flex flex-col items-center justify-between rounded-3xl border px-7 py-8 text-center backdrop-blur-md transition-all duration-500 hover:-translate-y-1.5 sm:px-10 sm:py-10 ${
            focusedSide === "bride"
              ? "border-trim bg-stage-deep/70 shadow-[0_28px_60px_-20px_rgba(0,0,0,0.65)]"
              : "border-trim/35 bg-stage-deep/45 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.5)]"
          }`}
        >
          <span className="pointer-events-none absolute inset-2.5 rounded-2xl border border-trim/20 transition-colors group-hover:border-trim/45" aria-hidden="true" />
          <div className="relative z-10 flex w-full flex-col items-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-trim/70 bg-stage/85 font-display text-2xl text-on-stage shadow-inner transition-transform duration-500 group-hover:scale-110 group-hover:rotate-6">
              {brideInitial}
            </span>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.22em] text-on-stage/85">{labels.brideLabel}</p>
            <h3 className="inv-gold-foil mt-1 font-display text-3xl leading-snug text-on-stage sm:text-4xl lg:text-[44px]">
              {brideName}
            </h3>
            {brideHome && (
              <div className="mt-3">
                <PinBadge label={brideHome} dark />
              </div>
            )}
            {brideParents && (
              <div className="mt-5 w-full rounded-2xl border border-trim/45 bg-stage/75 px-4 py-3.5 transition-colors group-hover:border-trim">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-on-stage/85">{labels.daughterOf}</p>
                <p className="mt-1 text-[15px] font-medium leading-relaxed text-on-stage">{brideParents}</p>
              </div>
            )}
          </div>
          <div className="relative z-10 w-full">
            <ElderPills elders={brideElders} lang={lang} title={labels.eldersTitle} dark />
          </div>
        </article>

        {/* Central Interactive Union Medallion */}
        <div className="flex w-full items-center justify-center gap-4 md:w-auto md:flex-col">
          <span
            className="inv-pair-line h-px flex-1 bg-gradient-to-r from-transparent to-trim md:h-20 md:w-px md:flex-none md:bg-gradient-to-b"
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => setUnionSpin((s) => s + 180)}
            aria-label={labels.connector}
            style={{ transform: `rotate(${unionSpin}deg)` }}
            className="cursor-pointer rounded-full p-1 transition-transform duration-700 hover:scale-110 focus-visible:outline-2 focus-visible:outline-trim"
          >
            <SunburstMedallion word={labels.connector} />
          </button>
          <span
            className="inv-pair-line h-px flex-1 bg-gradient-to-l from-transparent to-trim md:h-20 md:w-px md:flex-none md:bg-gradient-to-t"
            aria-hidden="true"
          />
        </div>

        {/* Groom Lineage Interactive Card */}
        <article
          onPointerEnter={() => setFocusedSide("groom")}
          onPointerLeave={() => setFocusedSide(null)}
          className={`inv-per-groom group relative flex flex-col items-center justify-between rounded-3xl border px-7 py-8 text-center backdrop-blur-md transition-all duration-500 hover:-translate-y-1.5 sm:px-10 sm:py-10 ${
            focusedSide === "groom"
              ? "border-trim bg-stage-deep/70 shadow-[0_28px_60px_-20px_rgba(0,0,0,0.65)]"
              : "border-trim/35 bg-stage-deep/45 shadow-[0_18px_40px_-20px_rgba(0,0,0,0.5)]"
          }`}
        >
          <span className="pointer-events-none absolute inset-2.5 rounded-2xl border border-trim/20 transition-colors group-hover:border-trim/45" aria-hidden="true" />
          <div className="relative z-10 flex w-full flex-col items-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full border border-trim/70 bg-stage/85 font-display text-2xl text-on-stage shadow-inner transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6">
              {groomInitial}
            </span>
            <p className="mt-3 text-xs font-semibold uppercase tracking-[0.22em] text-on-stage/85">{labels.groomLabel}</p>
            <h3 className="inv-gold-foil mt-1 font-display text-3xl leading-snug text-on-stage sm:text-4xl lg:text-[44px]">
              {groomName}
            </h3>
            {groomHome && (
              <div className="mt-3">
                <PinBadge label={groomHome} dark />
              </div>
            )}
            {groomParents && (
              <div className="mt-5 w-full rounded-2xl border border-trim/45 bg-stage/75 px-4 py-3.5 transition-colors group-hover:border-trim">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-on-stage/85">{labels.sonOf}</p>
                <p className="mt-1 text-[15px] font-medium leading-relaxed text-on-stage">{groomParents}</p>
              </div>
            )}
          </div>
          <div className="relative z-10 w-full">
            <ElderPills elders={groomElders} lang={lang} title={labels.eldersTitle} dark />
          </div>
        </article>
      </div>
    </section>
  );
}
