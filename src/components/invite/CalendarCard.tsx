import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { adToBs, addDays, bsMonthName, formatAd, formatBs, weekday, weekdayNames } from "@/lib/bsdate";
import { isDeva, num, toNeDigits } from "@/lib/format";
import { formatTime } from "@/lib/invite-format";
import type { Locale } from "@/lib/types";

const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Animated week-strip Save-The-Date card revealed beneath ScratchDate / DateReveal.
 * Shows the calendar month header, all 7 days of the wedding week with a hand-drawn red
 * heart encircling the auspicious wedding date and a vertical hairline leading down to the full details.
 */
export function CalendarCard({
  iso,
  time,
  ceremonyName,
  venue,
  lang,
  kicker,
  revealed,
}: {
  iso: string;
  time: string;
  ceremonyName: string;
  venue: string;
  lang: Locale;
  kicker: string;
  revealed: boolean;
}) {
  const rootRef = useRef<HTMLDivElement>(null);

  const bs = adToBs(iso);
  const wdIdx = weekday(iso); // 0 = Sun
  const weekDays = weekdayNames(lang);
  const monthYear =
    lang === "en"
      ? `${bsMonthName(bs.month, "en").toUpperCase()} ${bs.year}`
      : `${bsMonthName(bs.month, lang)} ${toNeDigits(bs.year)}`;

  const weekCells = weekDays.map((label, idx) => {
    const offset = idx - wdIdx;
    const cellIso = addDays(iso, offset);
    const cellBs = adToBs(cellIso);
    const numStr = num(cellBs.day, lang);
    return { label, numStr, isDay: offset === 0 };
  });

  useEffect(() => {
    const el = rootRef.current;
    if (!el || !revealed || prefersReduced()) return;

    const ctx = gsap.context(() => {
      const headers = el.querySelectorAll(".inv-cal-hd");
      const cells = el.querySelectorAll(".inv-cal-cell small, .inv-cal-cell b");
      const heart = el.querySelector(".inv-cal-heart");
      const line = el.querySelector(".inv-cal-line");
      const info = el.querySelectorAll(".inv-cal-info > *");

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          gsap.set(
            [...headers, ...cells, ...(heart ? [heart] : []), ...(line ? [line] : []), ...info],
            { clearProps: "transform,opacity" },
          );
        },
      });

      tl.from(headers, { y: 18, opacity: 0, duration: 0.55, stagger: 0.08 }, 0.08)
        .from(cells, { y: 16, opacity: 0, duration: 0.45, stagger: 0.03 }, 0.25);

      if (heart) {
        tl.from(heart, { scale: 0, opacity: 0, duration: 0.65, ease: "back.out(2.2)" }, 0.72);
      }
      if (line) {
        tl.from(line, { scaleY: 0, duration: 0.55, ease: "power2.inOut" }, 1.1);
      }
      if (info.length) {
        tl.from(info, { y: 18, opacity: 0, duration: 0.55, stagger: 0.09 }, 1.35);
      }
    }, el);

    return () => ctx.revert();
  }, [revealed]);

  return (
    <div
      ref={rootRef}
      role="group"
      aria-label={`${ceremonyName}, ${formatBs(iso, lang)}, ${formatAd(iso, lang)}`}
      className="inv-cal-card flex min-h-[330px] flex-col items-center justify-center px-4 py-8 text-center sm:min-h-[370px] sm:px-7 sm:py-10"
    >
      <p className="inv-cal-hd text-xs font-semibold uppercase tracking-[0.22em] text-trim-ink">
        {kicker}
      </p>
      <p className="inv-cal-hd mt-2 font-display text-2xl font-semibold tracking-[0.24em] text-brand sm:text-3xl">
        {monthYear}
      </p>

      {/* 7-column week strip */}
      <div className="mt-6 grid w-full grid-cols-7 pb-16" aria-hidden="true">
        {weekCells.map((c) => (
          <span
            key={c.label}
            className={`inv-cal-cell relative flex flex-col items-center gap-3 ${c.isDay ? "is-day" : ""}`}
          >
            <small className="text-[11px] font-semibold uppercase tracking-wider text-muted sm:text-xs">
              {c.label}
            </small>
            <b
              className={`relative z-10 font-display text-xl tabular-nums sm:text-2xl ${
                c.isDay ? "font-bold text-brand" : "font-medium text-ink"
              }`}
            >
              {c.numStr}
            </b>
            {c.isDay && (
              <>
                <span className="inv-cal-heart pointer-events-none absolute -bottom-3.5 left-1/2 w-12 -translate-x-1/2 text-brand sm:w-14">
                  <svg viewBox="0 0 64 56" fill="none" className="w-full h-auto">
                    <path
                      d="M32 50 C14 38 4 25 8 14 C12 4 25 5 32 16 C39 5 52 4 56 14 C60 25 50 38 32 50 Z"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
                <span
                  className="inv-cal-line pointer-events-none absolute left-1/2 top-[calc(100%+16px)] h-11 w-px -translate-x-1/2 origin-top bg-brand"
                />
              </>
            )}
          </span>
        ))}
      </div>

      {/* Revealed full details */}
      <div className="inv-cal-info flex flex-col items-center gap-1">
        <p className="font-display text-2xl font-semibold text-brand sm:text-[28px] leading-snug">
          {formatBs(iso, lang)}
        </p>
        <p className="text-sm text-muted">
          {formatAd(iso, lang)} ({isDeva(lang) ? "ई.सं." : "AD"})
        </p>
        <p className="mt-2 text-base font-semibold text-ink tracking-wide">
          {ceremonyName} · {formatTime(time, lang)}
        </p>
        <p className="max-w-xs text-sm text-muted">{venue}</p>
      </div>
    </div>
  );
}
