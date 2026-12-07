/** A Bikram Sambat month of the plan: ceremonies, open tasks and, for those who handle money, payments due. */
import { useState } from "react";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { adToBs, bsMonthName, bsToAd, daysInBsMonth, formatAd, weekday, weekdayNames } from "@/lib/bsdate";
import { num } from "@/lib/format";
import type { Locale } from "@/lib/types";
import type { CalendarEntry } from "@/planner/calendar";
import { dateText } from "./util";

// the months the date converter can work out
const FIRST = 2080 * 12;
const LAST = 2095 * 12 + 11;
const monthOf = (iso: string) => {
  const b = adToBs(iso);
  return Math.min(LAST, Math.max(FIRST, b.year * 12 + b.month - 1));
};
const DOT = { event: "bg-accent", payment: "bg-ink", task: "border border-ink bg-white" } as const;

export function PlanCalendar({ entries, today, lang }: { entries: CalendarEntry[]; today: string; lang: Locale }) {
  const t = plannerText(lang);
  // opens on the next ceremony, so the wedding is what is seen first
  const [month, setMonth] = useState(() => monthOf(entries.find((e) => e.kind === "event" && e.date >= today)?.date ?? today));
  const year = Math.floor(month / 12);
  const m = (month % 12) + 1;
  const first = bsToAd({ year, month: m, day: 1 });
  const length = daysInBsMonth(year, m);
  const days = Array.from({ length }, (_, i) => bsToAd({ year, month: m, day: i + 1 }));
  const inMonth = entries.filter((e) => e.date >= days[0] && e.date <= days[length - 1]);
  const kindName = (k: CalendarEntry["kind"]) => t[`cal_${k}` as PlannerKey];
  const title = `${bsMonthName(m, lang)} ${num(year, lang)}`;

  return (
    <div className="pl-card">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button type="button" className="lg-btn lg-btn--ghost !min-h-11 !w-11 !px-0 no-print" aria-label={t.calPrev} disabled={month <= FIRST} onClick={() => setMonth(month - 1)}>‹</button>
        <div className="text-center" aria-live="polite">
          <p className="font-display text-xl">{title}</p>
          <p className="text-sm text-muted">{formatAd(first, lang)} – {formatAd(days[length - 1], lang)}</p>
        </div>
        <button type="button" className="lg-btn lg-btn--ghost !min-h-11 !w-11 !px-0 no-print" aria-label={t.calNext} disabled={month >= LAST} onClick={() => setMonth(month + 1)}>›</button>
      </div>

      {/* the grid is a visual overview; the list under it carries the same entries in words */}
      <div aria-hidden="true" className="grid grid-cols-7 gap-1 text-center">
        {weekdayNames(lang).map((w) => <div key={w} className="pb-1 text-xs font-medium text-muted">{w}</div>)}
        {Array.from({ length: weekday(first) }, (_, i) => <div key={`e${i}`} />)}
        {days.map((iso, i) => {
          const here = inMonth.filter((e) => e.date === iso);
          return (
            <div key={iso} className={`flex min-h-12 min-w-0 flex-col items-center justify-center rounded-xl ${here.some((e) => e.kind === "event") ? "bg-blush-100" : "bg-blush"} ${iso === today ? "ring-2 ring-inset ring-accent" : ""}`}>
              <span className="text-[15px] font-semibold leading-none">{num(i + 1, lang)}</span>
              <span className="mt-0.5 text-[11px] leading-none text-muted">{num(+iso.slice(8, 10), lang)}</span>
              <span className="mt-1 flex h-2 gap-0.5">
                {[...new Set(here.map((e) => e.kind))].map((k) => <i key={k} className={`h-2 w-2 rounded-full ${DOT[k]}`} />)}
              </span>
            </div>
          );
        })}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {(["event", "payment", "task"] as const).map((k) => (
          <li key={k} className="flex items-center gap-1.5"><i aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${DOT[k]}`} />{kindName(k)}</li>
        ))}
      </ul>

      {inMonth.length ? (
        <ul className="mt-4 space-y-2 border-t border-line-2 pt-3 text-sm">
          {inMonth.map((e) => (
            <li key={`${e.kind}-${e.id}`}>
              <span className="block text-muted">{dateText(e.date, lang)}{e.time ? ` · ${e.time}` : ""}</span>
              <span className="font-medium">{kindName(e.kind)}: {e.title}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="lg-hint mt-4">{t.calEmpty}</p>
      )}
    </div>
  );
}
