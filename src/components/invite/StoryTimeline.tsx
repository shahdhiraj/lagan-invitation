import { useRef } from "react";
import { gsap } from "gsap";
import { isDeva, pickTriplet, toNeDigits } from "@/lib/format";
import type { InviteStoryChapter, Locale } from "@/lib/types";
import type { StoryFormat } from "./designs/meta";
import { LotusDivider, SectionHeading } from "./AnimatedCard";
import { useViewportReveal } from "./useRevealTrigger";

/**
 * Couple Story showcase supporting 3 distinct full-page layouts (`format`):
 * - `vertical-spine`: Wide `max-w-6xl` alternating vertical milestone timeline
 * - `horizontal-cards`: Crisp 3-column horizontal chapter cards with top photography
 * - `photo-mosaic`: Sticky overview left column + stacked horizontal photo story cards right
 */
export function StoryTimeline({
  chapters,
  lang,
  paper = "",
  format = "vertical-spine",
  labels,
}: {
  chapters: InviteStoryChapter[];
  lang: Locale;
  paper?: string;
  format?: StoryFormat;
  labels: { title: string; subtitle: string };
}) {
  const rootRef = useRef<HTMLElement>(null);

  useViewportReveal(
    rootRef,
    (el) => {
      const ctx = gsap.context(() => {
        const cards = el.querySelectorAll(".inv-tl-ch");
        if (!cards.length) return;
        gsap.fromTo(
          cards,
          { y: 24, opacity: 0.35 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.1,
            ease: "power3.out",
            onComplete: () => {
              gsap.set(cards, { clearProps: "transform,opacity" });
            },
          },
        );
      }, el);
      return () => ctx.revert();
    },
    [chapters.length, format],
  );

  if (!chapters.length) return null;

  if (format === "horizontal-cards") {
    return (
      <section
        ref={rootRef}
        id="story"
        aria-labelledby="story-h"
        className={`relative w-full border-y border-trim/35 bg-surface px-4 py-16 text-ink sm:py-24 ${paper}`}
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading id="story-h" title={labels.title} subtitle={labels.subtitle} tone="surface" />
          <ol className="mt-12 grid gap-7 md:grid-cols-3">
            {chapters.map((ch, i) => {
              const title = pickTriplet(lang, ch.title_en, ch.title_ne, ch.title_hi);
              const story = pickTriplet(lang, ch.story_en, ch.story_ne, ch.story_hi);
              const yearDisp = isDeva(lang) ? toNeDigits(ch.year) : ch.year;
              return (
                <li
                  key={`${ch.year}-${i}`}
                  className="inv-tl-ch flex flex-col overflow-hidden rounded-2xl border border-trim/50 bg-[#fffdf7] shadow-[0_20px_38px_-20px_rgba(60,20,10,0.35)]"
                >
                  {ch.src && (
                    <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-trim/35">
                      <img
                        src={ch.src}
                        alt={title || ch.year}
                        loading="lazy"
                        className="inv-parallax-img h-full w-full scale-[1.12] object-cover transition-transform duration-500 hover:scale-[1.16]"
                        style={{ objectPosition: ch.focus || "50% 50%" }}
                      />
                      <span className="absolute left-3 top-3 rounded-full border border-trim/60 bg-stage-deep/85 px-3 py-0.5 font-display text-sm text-on-stage backdrop-blur-sm">
                        {yearDisp}
                      </span>
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-6 text-left">
                    {!ch.src && <p className="font-display text-2xl text-brand">{yearDisp}</p>}
                    {title && <h3 className="font-display text-2xl text-brand">{title}</h3>}
                    <p className="mt-2 text-sm leading-relaxed text-muted">{story}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    );
  }

  if (format === "photo-mosaic") {
    return (
      <section
        ref={rootRef}
        id="story"
        aria-labelledby="story-h"
        className={`relative w-full border-y border-trim/35 bg-surface px-4 py-16 text-ink sm:py-24 ${paper}`}
      >
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
          <div className="text-center lg:sticky lg:top-24 lg:text-left">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-trim-ink">{labels.title}</p>
            <h2 id="story-h" className="mt-2 font-display text-4xl leading-tight text-brand sm:text-5xl">
              {labels.title}
            </h2>
            <LotusDivider className="mx-auto my-4 w-32 text-trim lg:mx-0" />
            <p className="text-base leading-relaxed text-muted">{labels.subtitle}</p>
          </div>

          <ol className="space-y-6">
            {chapters.map((ch, i) => {
              const title = pickTriplet(lang, ch.title_en, ch.title_ne, ch.title_hi);
              const story = pickTriplet(lang, ch.story_en, ch.story_ne, ch.story_hi);
              const yearDisp = isDeva(lang) ? toNeDigits(ch.year) : ch.year;
              return (
                <li
                  key={`${ch.year}-${i}`}
                  className="inv-tl-ch grid items-center gap-5 overflow-hidden rounded-2xl border border-trim/50 bg-[#fffdf7] p-4 shadow-md sm:grid-cols-[240px_1fr] sm:p-5"
                >
                  {ch.src && (
                    <div className="aspect-[4/3] w-full overflow-hidden rounded-xl border border-trim/40">
                      <img
                        src={ch.src}
                        alt={title || ch.year}
                        loading="lazy"
                        className="inv-parallax-img h-full w-full scale-[1.12] object-cover"
                        style={{ objectPosition: ch.focus || "50% 50%" }}
                      />
                    </div>
                  )}
                  <div className="text-left">
                    <span className="inline-block rounded-full bg-surface-soft px-3 py-0.5 font-display text-base text-brand">
                      {yearDisp}
                    </span>
                    {title && <h3 className="mt-2 font-display text-2xl text-brand sm:text-3xl">{title}</h3>}
                    <p className="mt-1.5 text-[15px] leading-relaxed text-muted">{story}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    );
  }

  // Default: "vertical-spine" (full-page max-w-6xl alternating timeline)
  return (
    <section
      ref={rootRef}
      id="story"
      aria-labelledby="story-h"
      className={`relative w-full border-y border-trim/35 bg-surface px-4 py-16 text-ink sm:py-24 ${paper}`}
    >
      <div className="mx-auto max-w-6xl">
        <SectionHeading id="story-h" title={labels.title} subtitle={labels.subtitle} tone="surface" />

        <ol className="inv-tl-list relative mx-auto mt-12 grid max-w-5xl gap-14 pl-10 md:mt-16 md:gap-20 md:pl-0">
          <li className="pointer-events-none absolute bottom-0 left-3 top-0 w-0.5 bg-trim/35 md:left-1/2 md:-ml-px" aria-hidden="true">
            <span className="block h-full w-full bg-gradient-to-b from-trim via-brand to-trim" />
          </li>

          {chapters.map((ch, i) => {
            const flip = i % 2 === 1;
            const title = pickTriplet(lang, ch.title_en, ch.title_ne, ch.title_hi);
            const story = pickTriplet(lang, ch.story_en, ch.story_ne, ch.story_hi);
            const yearDisp = isDeva(lang) ? toNeDigits(ch.year) : ch.year;

            return (
              <li
                key={`${ch.year}-${i}`}
                className={`inv-tl-ch relative grid gap-6 md:grid-cols-2 md:items-center md:gap-20 ${flip ? "is-flip" : ""}`}
              >
                <span
                  className="inv-tl-node absolute -left-[34px] top-2 h-5 w-5 rounded-full border-2 border-white bg-gradient-to-br from-amber-200 via-trim to-amber-700 shadow-md md:left-1/2 md:top-1/2 md:-ml-2.5 md:-mt-2.5"
                  aria-hidden="true"
                />

                {ch.src && (
                  <div className={`inv-tl-ph relative mx-auto w-full max-w-[380px] ${flip ? "md:order-2 md:justify-self-start" : "md:justify-self-end"}`}>
                    <div className="relative border border-trim/50 bg-[#fffdf7] p-3 pb-10 shadow-[0_22px_36px_-18px_rgba(60,20,10,0.4)]">
                      <span
                        className="absolute -top-2.5 left-1/2 h-5 w-5 -translate-x-1/2 rounded-full border-2 border-trim bg-gradient-to-br from-rose-500 to-brand shadow"
                        aria-hidden="true"
                      />
                      <img
                        src={ch.src}
                        alt=""
                        loading="lazy"
                        className="aspect-[4/3] w-full object-cover shadow-inner"
                        style={{ objectPosition: ch.focus || "50% 50%" }}
                      />
                      <span className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center">
                        <LotusDivider className="w-24 text-trim" />
                      </span>
                    </div>
                  </div>
                )}

                <div
                  className={`inv-tl-txt max-w-lg ${
                    flip
                      ? ch.src
                        ? "md:order-1 md:justify-self-end md:text-right"
                        : "md:col-start-2 md:justify-self-start md:text-left"
                      : ch.src
                        ? "md:justify-self-start md:text-left"
                        : "md:col-start-1 md:justify-self-end md:text-right"
                  }`}
                >
                  <p className="font-display text-3xl font-semibold text-brand sm:text-4xl">{yearDisp}</p>
                  {title && <h3 className="mt-1 text-xl font-semibold text-ink">{title}</h3>}
                  <p className="mt-2 text-base leading-relaxed text-muted">{story}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
