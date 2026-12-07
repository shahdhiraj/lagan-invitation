import { useMemo, useState } from "react";
import { adToBs, bsMonthName, bsToAd, daysInBsMonth, formatAd, formatBs, weekday, weekdayNames } from "@/lib/bsdate";
import { num } from "@/lib/format";
import type { AvailabilityStatus, Locale } from "@/lib/types";

type Labels = { available: string; booked: string; tentative: string; blocked: string; lagan: string; prev: string; next: string; noData: string };

const STATUS_CLS: Record<AvailabilityStatus, string> = {
  available: "bg-blush",
  // the dimmed text keeps at least 4.5:1 on its background (ink/60 on booked was 4.3:1); the line-through still marks it without colour
  booked: "bg-booked text-ink/75 line-through decoration-vermilion/60",
  tentative: "bg-tentative",
  blocked: "bg-blocked text-ink/75",
};

type Month = { year: number; month: number };

function monthIndex(m: Month) {
  return m.year * 12 + (m.month - 1);
}
function fromIndex(i: number): Month {
  return { year: Math.floor(i / 12), month: (i % 12) + 1 };
}

/** Bikram Sambat month grid with AD dates under each day. */
export function AvailabilityCalendar({
  entries,
  laganDates,
  lang,
  labels,
}: {
  entries: { date: string; status: AvailabilityStatus }[];
  laganDates: string[];
  lang: Locale;
  labels: Labels;
}) {
  const byDate = useMemo(() => new Map(entries.map((e) => [e.date, e.status])), [entries]);
  const lagan = useMemo(() => new Set(laganDates), [laganDates]);

  const range = useMemo(() => {
    const dates = entries.map((e) => e.date).sort();
    if (!dates.length) return null;
    return { min: monthIndex(adToBs(dates[0])), max: monthIndex(adToBs(dates[dates.length - 1])) };
  }, [entries]);

  const [idx, setIdx] = useState(range?.min ?? 0);

  if (!range) return <p className="text-muted">{labels.noData}</p>;

  const { year, month } = fromIndex(idx);
  const first = bsToAd({ year, month, day: 1 });
  const lead = weekday(first);
  const len = daysInBsMonth(year, month);
  const lastAd = bsToAd({ year, month, day: len });
  const weekdays = weekdayNames(lang);
  const statusLabel = (s: AvailabilityStatus) => labels[s];

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIdx((i) => Math.max(range.min, i - 1))}
          disabled={idx <= range.min}
          aria-label={labels.prev}
          className="lg-btn lg-btn--ghost !min-h-11 !w-11 !px-0 disabled:opacity-40"
        >
          ‹
        </button>
        <div className="text-center" aria-live="polite">
          <p className="font-display text-xl">{bsMonthName(month, lang)} {num(year, lang)}</p>
          <p className="text-sm text-muted">{formatAd(first, lang)} – {formatAd(lastAd, lang)}</p>
        </div>
        <button
          type="button"
          onClick={() => setIdx((i) => Math.min(range.max, i + 1))}
          disabled={idx >= range.max}
          aria-label={labels.next}
          className="lg-btn lg-btn--ghost !min-h-11 !w-11 !px-0 disabled:opacity-40"
        >
          ›
        </button>
      </div>

      {/* a list of days (each day's label names its full date and status); the weekday row is visual only */}
      <div role="list" aria-label={`${bsMonthName(month, lang)} ${num(year, lang)}`} className="grid grid-cols-7 gap-1 text-center">
        {weekdays.map((w) => (
          <div key={w} aria-hidden="true" className="pb-1 text-xs font-medium text-muted">{w}</div>
        ))}
        {Array.from({ length: lead }, (_, i) => <div key={`e${i}`} aria-hidden="true" />)}
        {Array.from({ length: len }, (_, i) => {
          const iso = bsToAd({ year, month, day: i + 1 });
          const status = byDate.get(iso) ?? "available";
          const isLagan = lagan.has(iso);
          const adDay = +iso.slice(8, 10);
          return (
            <div
              key={iso}
              role="listitem"
              aria-label={`${formatBs(iso, lang)} (${formatAd(iso, lang)}): ${statusLabel(status)}${isLagan ? `, ${labels.lagan}` : ""}`}
              className={`relative flex min-h-12 flex-col items-center justify-center rounded-xl ${isLagan ? "ring-2 ring-inset ring-accent" : ""} ${STATUS_CLS[status]}`}
            >
              <span className="text-[15px] font-semibold leading-none">{num(i + 1, lang)}</span>
              <span className="mt-0.5 text-[11px] leading-none text-muted">{num(adDay, lang)}</span>
            </div>
          );
        })}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        <Legend cls="bg-blush border border-line-2" label={labels.available} />
        <Legend cls="bg-booked" label={labels.booked} />
        <Legend cls="bg-tentative" label={labels.tentative} />
        <Legend cls="bg-blocked" label={labels.blocked} />
        <Legend cls="bg-white ring-2 ring-inset ring-accent" label={labels.lagan} />
      </ul>
    </div>
  );
}

function Legend({ cls, label }: { cls: string; label: string }) {
  return (
    <li className="flex items-center gap-1.5">
      <span className={`inline-block h-4 w-4 rounded ${cls}`} aria-hidden="true" />
      {label}
    </li>
  );
}
