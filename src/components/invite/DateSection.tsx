import { useState } from "react";
import type { DateFormat, DateRevealStyle } from "./designs/meta";
import type { Confetti } from "./Petals";
import type { Locale } from "@/lib/types";
import { CalendarCard } from "./CalendarCard";
import { Countdown } from "./Countdown";
import { DateReveal } from "./DateReveal";
import { SectionHeading } from "./AnimatedCard";

type DateSectionLabels = {
  sectionTitle: string;
  kicker: string;
  revealHint: string;
  revealLabel: string;
  countdownTitle: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  today: string;
  over: string;
  addToCalendar: string;
  share: string;
  copied: string;
  muhurtaLabel?: string;
};

/**
 * Auspicious Wedding Day section supporting 3 distinct card arrangements (`format`):
 * - `scratch-split`: Parchment surface with DateReveal left / staggered hairline countdown right
 * - `centered-altar`: Deep dramatic stage showcase with interactive reveal centerpiece + boxed countdown ribbon
 * - `dark-contrast-split`: Reversed 2-column layout with Muhurat & Countdown on left and framed DateReveal right
 */
export function DateSection({
  iso,
  time,
  targetEpoch,
  ceremonyName,
  venue,
  calendarHref,
  shareTitle,
  lang,
  paper = "",
  revealStyle,
  format = "scratch-split",
  muhurta,
  confetti,
  labels,
}: {
  iso: string;
  time: string;
  targetEpoch: number;
  ceremonyName: string;
  venue: string;
  calendarHref: string;
  shareTitle: string;
  lang: Locale;
  paper?: string;
  revealStyle: DateRevealStyle;
  format?: DateFormat;
  muhurta?: string;
  confetti?: Confetti;
  labels: DateSectionLabels;
}) {
  const [revealed, setRevealed] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, url });
        return;
      } catch {
        /* fallback to copy */
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  }

  const countdownProps = {
    target: targetEpoch,
    lang,
    labels: {
      title: labels.countdownTitle,
      days: labels.days,
      hours: labels.hours,
      minutes: labels.minutes,
      seconds: labels.seconds,
      today: labels.today,
      over: labels.over,
    },
  };

  const revealEl = (
    <DateReveal
      style={revealStyle}
      hint={labels.revealHint}
      label={labels.revealLabel}
      confetti={confetti}
      onReveal={() => setRevealed(true)}
    >
      <CalendarCard
        iso={iso}
        time={time}
        ceremonyName={ceremonyName}
        venue={venue}
        lang={lang}
        kicker={labels.kicker}
        revealed={revealed}
      />
    </DateReveal>
  );

  const actionsEl = (onDark = false) => (
    <div className="flex flex-wrap items-center justify-center gap-3">
      <a
        href={calendarHref}
        target="_blank"
        rel="noopener noreferrer"
        className={`inline-flex min-h-11 items-center gap-2 rounded px-6 py-2.5 text-sm font-semibold shadow-sm transition-all active:scale-97 ${
          onDark
            ? "bg-on-stage text-stage hover:opacity-90"
            : "bg-brand text-white hover:bg-brand-dark hover:shadow-md"
        }`}
      >
        <span>{labels.addToCalendar}</span>
      </a>
      <button
        type="button"
        onClick={handleShare}
        className={`inline-flex min-h-11 items-center gap-2 rounded border px-6 py-2.5 text-sm font-semibold transition-all active:scale-97 ${
          onDark
            ? "border-trim/70 bg-stage/75 text-on-stage hover:border-on-stage/60 hover:bg-stage"
            : "border-brand/50 bg-transparent text-brand hover:border-brand hover:bg-brand/5"
        }`}
      >
        <span aria-live="polite">{copied ? labels.copied : labels.share}</span>
      </button>
    </div>
  );

  if (format === "centered-altar") {
    return (
      <section
        id="date"
        aria-labelledby="date-sec-title"
        className="relative w-full border-y border-trim/45 bg-stage-deep px-4 py-16 text-on-stage sm:py-24"
        style={{ background: "radial-gradient(85% 75% at 50% 45%, var(--color-stage-glow), var(--color-stage-deep))" }}
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading id="date-sec-title" title={labels.sectionTitle} subtitle={muhurta} tone="stage" />

          <div className="mx-auto mt-10 flex max-w-lg flex-col items-center">
            <div className="w-full rounded-2xl border-2 border-trim/70 bg-surface p-2.5 text-ink shadow-[0_28px_60px_-20px_rgb(0_0_0/0.75)]">
              {revealEl}
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center gap-6">
            <Countdown {...countdownProps} variant="boxed" tone="stage" />
            {actionsEl(true)}
          </div>
        </div>
      </section>
    );
  }

  if (format === "dark-contrast-split") {
    return (
      <section
        id="date"
        aria-labelledby="date-sec-title"
        className={`inv-date-sec relative w-full border-y border-trim/35 bg-surface px-4 py-16 text-ink sm:py-24 ${paper}`}
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading id="date-sec-title" title={labels.sectionTitle} tone="surface" />

          <div className="mt-10 grid grid-cols-1 items-center gap-10 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] lg:gap-16">
            <div className="order-2 flex flex-col items-center gap-6 rounded-2xl border-2 border-trim bg-stage-deep p-6 text-on-stage shadow-xl sm:p-9 lg:order-1">
              {muhurta && (
                <div className="w-full rounded-xl border border-trim/50 bg-stage/80 px-4 py-3 text-center">
                  {labels.muhurtaLabel && (
                    <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-on-stage/85">{labels.muhurtaLabel}</p>
                  )}
                  <p className="mt-0.5 text-sm font-semibold text-on-stage">{muhurta}</p>
                </div>
              )}
              <Countdown {...countdownProps} variant="boxed" tone="stage" />
              {actionsEl(true)}
            </div>

            <div className="order-1 lg:order-2">{revealEl}</div>
          </div>
        </div>
      </section>
    );
  }

  // Default: "scratch-split"
  return (
    <section
      id="date"
      aria-labelledby="date-sec-title"
      className={`inv-date-sec relative w-full border-y border-trim/35 bg-surface px-4 py-16 text-ink sm:py-24 ${paper}`}
    >
      <div className="mx-auto max-w-6xl">
        <SectionHeading id="date-sec-title" title={labels.sectionTitle} tone="surface" />

        <div className="mt-10 grid grid-cols-1 items-center gap-12 lg:mt-14 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,1fr)] lg:gap-16">
          <div>{revealEl}</div>

          <div className="flex flex-col items-center gap-7 lg:border-l lg:border-trim/40 lg:pl-14">
            {muhurta && (
              <p className="rounded-full border border-trim/50 bg-surface-soft px-4 py-1.5 text-xs font-semibold text-brand">
                {labels.muhurtaLabel ? `${labels.muhurtaLabel}: ` : ""}
                {muhurta}
              </p>
            )}
            <Countdown {...countdownProps} />
            {actionsEl(false)}
          </div>
        </div>
      </div>
    </section>
  );
}
