import { fmt } from "@/i18n";
import { adToBs, bsMonthName } from "@/lib/bsdate";
import { num, pickTriplet } from "@/lib/format";
import { formatTime, mapUrl, nepalToday, weekdayLong } from "@/lib/invite-format";
import type { InviteContact, InviteScheduleItem, InviteStay, Locale } from "@/lib/types";
import type { TravelFormat } from "./designs/meta";
import { SectionHeading } from "./AnimatedCard";

/** The day of a ceremony as a plaque: weekday, the Bikram Sambat day in large numerals, and the month and year. */
export function DatePlaque({ iso, lang }: { iso: string; lang: Locale }) {
  const bs = adToBs(iso);
  return (
    <div className="inv-plaque" aria-label={`${weekdayLong(iso, lang)}, ${num(bs.day, lang)} ${bsMonthName(bs.month, lang)} ${num(bs.year, lang)}`}>
      <p className="text-[12px] font-medium tracking-wide opacity-90">{weekdayLong(iso, lang)}</p>
      <p className="font-display text-[46px] leading-[1.05]">{num(bs.day, lang)}</p>
      <p className="text-[12px] opacity-90">{bsMonthName(bs.month, lang)} {num(bs.year, lang)}</p>
    </div>
  );
}

/** Whole days from today (in Nepal) to an ISO date. */
function daysUntil(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  const [ty, tm, td] = nepalToday().split("-").map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
}

/** "in 82 days", "Tomorrow" or "Today"; nothing once the day has passed. */
export function DaysAway({ iso, lang, labels }: { iso: string; lang: Locale; labels: { inDays: string; inOneDay: string; today: string } }) {
  const n = daysUntil(iso);
  if (n < 0) return null;
  const text = n === 0 ? labels.today : n === 1 ? labels.inOneDay : fmt(labels.inDays, { n: num(n, lang) }, lang);
  return <p className="inv-chip" lang={lang}>{text}</p>;
}

/** What to wear, with swatches that pop in one by one when the card appears. */
export function DressRow({ label, text, colors }: { label: string; text: string; colors?: string[] }) {
  return (
    <div className="mt-3 flex flex-col items-center gap-2">
      {colors && colors.length > 0 && (
        <div className="flex -space-x-1.5" aria-hidden="true">
          {colors.map((c, i) => (
            <span key={c + i} className="inv-swatch" style={{ background: c, ["--i" as string]: i }} />
          ))}
        </div>
      )}
      <p className="text-[15px]"><span className="font-medium">{label}:</span> {text}</p>
    </div>
  );
}

/** The run of the day: a native disclosure with a timeline inside. */
export function DayPlan({ title, items, lang }: { title: string; items: InviteScheduleItem[]; lang: Locale }) {
  return (
    <details className="inv-plan group">
      <summary>
        <span>{title}</span>
        <svg className="inv-plan-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </summary>
      <ol className="inv-plan-list">
        {items.map((it) => (
          <li key={it.time + it.en}>
            <span className="inv-plan-time">{formatTime(it.time, lang)}</span>
            <span lang={lang}>{pickTriplet(lang, it.en, it.ne, it.hi)}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}

type TravelLabels = { title: string; how: string; stay: string; questions: string; call: string; whatsapp: string; map: string };

/**
 * Getting there, where to stay, and family concierge — rendered across 3 full-page formats:
 * - `concierge-cards`: Always-open 3-column parchment concierge board
 * - `split-hospitality`: Wide dark ceremonial hospitality band with stays + contact cards
 * - `accordion`: Expanded open full-width disclosure grid
 */
export function TravelSection({
  howText,
  stays,
  contacts,
  lang,
  labels,
  format = "accordion",
  paper = "",
}: {
  howText: string;
  stays: InviteStay[];
  contacts: InviteContact[];
  lang: Locale;
  labels: TravelLabels;
  format?: TravelFormat;
  paper?: string;
}) {
  const digits = (p: string) => p.replace(/[^\d+]/g, "");

  if (format === "concierge-cards") {
    return (
      <section aria-labelledby="travel-h" className={`w-full border-y border-trim/35 bg-surface px-4 py-16 text-ink sm:py-24 ${paper}`}>
        <div className="mx-auto max-w-6xl">
          <SectionHeading id="travel-h" title={labels.title} tone="surface" />
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-2xl border border-trim/50 bg-surface-soft/55 p-6 text-left shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-trim-ink">{labels.how}</p>
              <p className="mt-3 text-[15px] leading-relaxed text-ink" lang={lang}>{howText}</p>
            </div>

            <div className="rounded-2xl border border-trim/50 bg-surface-soft/55 p-6 text-left shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-trim-ink">{labels.stay}</p>
              <ul className="mt-3 space-y-4">
                {stays.map((s) => (
                  <li key={s.name_en} className="border-b border-trim/25 pb-3 last:border-b-0 last:pb-0">
                    <p className="font-semibold text-brand" lang={lang}>{pickTriplet(lang, s.name_en, s.name_ne, s.name_hi)}</p>
                    <p className="mt-0.5 text-sm text-muted" lang={lang}>{pickTriplet(lang, s.note_en, s.note_ne, s.note_hi)}</p>
                    {s.lat !== undefined && s.lng !== undefined && (
                      <a href={mapUrl(s.lat, s.lng)} target="_blank" rel="noopener noreferrer" className="-mb-1 mt-0.5 inline-flex items-center py-1 text-xs font-semibold text-trim-ink underline underline-offset-4 hover:text-brand">
                        {labels.map} ↗
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-trim/50 bg-surface-soft/55 p-6 text-left shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-trim-ink">{labels.questions}</p>
              <ul className="mt-3 space-y-4">
                {contacts.map((c) => (
                  <li key={c.name_en} className="border-b border-trim/25 pb-3 last:border-b-0 last:pb-0">
                    <p className="font-semibold text-ink" lang={lang}>{pickTriplet(lang, c.name_en, c.name_ne, c.name_hi)}</p>
                    <p className="text-xs text-muted" lang={lang}>{pickTriplet(lang, c.role_en, c.role_ne, c.role_hi)}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <a href={`tel:${digits(c.phone)}`} className="rounded-full bg-brand px-3 py-1 text-xs font-semibold text-white hover:bg-brand-dark">
                        {labels.call}
                      </a>
                      <a href={`https://wa.me/${digits(c.phone).replace("+", "")}`} target="_blank" rel="noopener noreferrer" className="rounded-full border border-trim/60 bg-white px-3 py-1 text-xs font-semibold text-brand hover:bg-surface">
                        {labels.whatsapp}
                      </a>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (format === "split-hospitality") {
    return (
      <section aria-labelledby="travel-h" className="mx-auto max-w-6xl px-4">
        <div className="rounded-3xl border-2 border-trim/60 bg-stage-deep/75 p-7 text-on-stage shadow-2xl backdrop-blur-sm sm:p-10">
          <SectionHeading id="travel-h" title={labels.title} tone="stage" />
          <div className="mt-8 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-5 text-left">
              <div className="rounded-2xl border border-trim/50 bg-stage/85 p-5">
                <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-on-stage/90">{labels.how}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-on-stage/95" lang={lang}>{howText}</p>
              </div>
              {stays.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2">
                  {stays.map((s) => (
                    <div key={s.name_en} className="rounded-2xl border border-trim/50 bg-stage/85 p-4">
                      <p className="font-semibold text-on-stage" lang={lang}>{pickTriplet(lang, s.name_en, s.name_ne, s.name_hi)}</p>
                      <p className="mt-1 text-xs text-on-stage/80" lang={lang}>{pickTriplet(lang, s.note_en, s.note_ne, s.note_hi)}</p>
                      {s.lat !== undefined && s.lng !== undefined && (
                        <a href={mapUrl(s.lat, s.lng)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-semibold text-on-stage underline underline-offset-4">
                          {labels.map} ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-trim/45 bg-surface p-6 text-left text-ink">
              <h3 className="text-xs font-bold uppercase tracking-[0.18em] text-trim-ink">{labels.questions}</h3>
              <ul className="mt-4 space-y-4">
                {contacts.map((c) => (
                  <li key={c.name_en} className="flex flex-wrap items-center justify-between gap-3 border-b border-trim/30 pb-3 last:border-b-0 last:pb-0">
                    <div>
                      <p className="font-semibold text-brand" lang={lang}>{pickTriplet(lang, c.name_en, c.name_ne, c.name_hi)}</p>
                      <p className="text-xs text-muted" lang={lang}>{pickTriplet(lang, c.role_en, c.role_ne, c.role_hi)}</p>
                    </div>
                    <div className="flex gap-2">
                      <a href={`tel:${digits(c.phone)}`} className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white">{labels.call}</a>
                      <a href={`https://wa.me/${digits(c.phone).replace("+", "")}`} target="_blank" rel="noopener noreferrer" className="rounded-lg border border-trim px-3 py-1.5 text-xs font-semibold text-brand">{labels.whatsapp}</a>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Default: expanded full-page open concierge panel (`accordion` upgraded to full-width max-w-6xl)
  return (
    <div className="mx-auto max-w-6xl px-4">
      <details open className="inv-travel">
        <summary>
          <span>{labels.title}</span>
          <svg className="inv-plan-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </summary>
        <div className="inv-travel-grid md:!grid-cols-3">
          <div>
            <h3>{labels.how}</h3>
            <p className="mt-2 text-[15px]" lang={lang}>{howText}</p>
          </div>
          {stays.length > 0 && (
            <div>
              <h3>{labels.stay}</h3>
              <ul className="mt-2 space-y-3">
                {stays.map((s) => (
                  <li key={s.name_en}>
                    <p className="font-medium" lang={lang}>{pickTriplet(lang, s.name_en, s.name_ne, s.name_hi)}</p>
                    <p className="text-[15px] text-muted" lang={lang}>{pickTriplet(lang, s.note_en, s.note_ne, s.note_hi)}</p>
                    {s.lat !== undefined && s.lng !== undefined && (
                      <a href={mapUrl(s.lat, s.lng)} target="_blank" rel="noopener noreferrer" className="inv-travel-link">{labels.map} ↗</a>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {contacts.length > 0 && (
            <div>
              <h3>{labels.questions}</h3>
              <ul className="mt-2 space-y-3">
                {contacts.map((c) => (
                  <li key={c.name_en}>
                    <p className="font-medium" lang={lang}>{pickTriplet(lang, c.name_en, c.name_ne, c.name_hi)}</p>
                    <p className="text-[15px] text-muted" lang={lang}>{pickTriplet(lang, c.role_en, c.role_ne, c.role_hi)}</p>
                    <div className="flex flex-wrap gap-x-4">
                      <a href={`tel:${digits(c.phone)}`} className="inv-travel-link">{labels.call}</a>
                      <a href={`https://wa.me/${digits(c.phone).replace("+", "")}`} target="_blank" rel="noopener noreferrer" className="inv-travel-link">{labels.whatsapp}</a>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}
