import { Link } from "react-router-dom";
import { getDict } from "@/i18n";
import { formatAd, formatBs } from "@/lib/bsdate";
import { isDeva, pick, pickTriplet } from "@/lib/format";
import { calendarUrl, formatTime, mapUrl, weekdayLong } from "@/lib/invite-format";
import type { Invitation, InviteCeremony, Locale } from "@/lib/types";
import { SectionHeading } from "./AnimatedCard";
import { CeremonyCard } from "./CeremonyCard";
import { DatePlaque, DayPlan, DaysAway, DressRow } from "./CeremonyDetails";
import type { DesignMeta } from "./designs/meta";

export type CeremonyView = InviteCeremony & { venue: string; address: string; href?: string };

type Labels = {
  title: string;
  subtitle: string;
  dayPlan: string;
  dress: string;
  inDays: string;
  inOneDay: string;
  today: string;
  map: string;
  viewMap: string;
  addToCalendar: string;
  venueOnLagan: string;
  ritualLabel: string;
  feastLabel: string;
  spotlightLabel: string;
  valetLabel: string;
  musicEnsembleLabel: string;
  seatingLabel: string;
};

type Dict = ReturnType<typeof getDict>;

/**
 * Renders wedding ceremonies across 5 genuinely distinct full-page card formats (`meta.layout.ceremony`):
 * - `editorial-zigzag`: Alternating left/right framed photo + double-bordered parchment details box (Nimtto Saubhagya style)
 * - `single-shrine`: Multi-column vertical architectural temple doorways
 * - `bento-grid`: Two-column compact horizontal-header stationery cards
 * - `chronicle-timeline`: Left chronological timeline rail + panoramic horizontal split cards
 * - `staggered-spotlight`: Full-width main Muhurat spotlight card + 2-column sub-ceremony deck
 */
export function CeremoniesSection({
  inv,
  ceremonies,
  lang,
  otherLang,
  meta,
  paper,
  labels,
}: {
  inv: Invitation;
  ceremonies: CeremonyView[];
  lang: Locale;
  otherLang: Locale;
  meta: DesignMeta;
  paper: string;
  labels: Labels;
}) {
  const format = meta.layout.ceremony;
  const cDictName = (key: string, l: Locale = lang) => getDict(l).ceremonies[key as keyof Dict["ceremonies"]] ?? key;
  const cTitle = (c: CeremonyView, l: Locale = lang) =>
    c.title_en ? pickTriplet(l, c.title_en, c.title_ne, c.title_hi) : cDictName(c.key, l);

  const calendarTitle = (name: string) =>
    `${name} · ${pick(inv, "partner_one", "en")} & ${pick(inv, "partner_two", "en")}`;

  const renderExtraArrangements = (c: CeremonyView, align: "left" | "center" = "left") => {
    const valet = pickTriplet(lang, c.valet_en, c.valet_ne, c.valet_hi);
    const music = pickTriplet(lang, c.music_en, c.music_ne, c.music_hi);
    const seating = pickTriplet(lang, c.seating_en, c.seating_ne, c.seating_hi);
    if (!valet && !music && !seating) return null;
    return (
      <div className={`mt-3 flex flex-wrap gap-1.5 ${align === "center" ? "justify-center" : "justify-start"}`}>
        {valet && (
          <span className="rounded-md border border-trim/45 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-ink">
            <strong className="text-trim-ink">{labels.valetLabel}:</strong> {valet}
          </span>
        )}
        {music && (
          <span className="rounded-md border border-trim/45 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-ink">
            <strong className="text-trim-ink">{labels.musicEnsembleLabel}:</strong> {music}
          </span>
        )}
        {seating && (
          <span className="rounded-md border border-trim/45 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-ink">
            <strong className="text-trim-ink">{labels.seatingLabel}:</strong> {seating}
          </span>
        )}
      </div>
    );
  };

  const renderActions = (c: CeremonyView, name: string, align: "center" | "left" = "center") => (
    <div className={`mt-5 flex flex-wrap gap-2.5 ${align === "center" ? "justify-center" : "justify-start"}`}>
      <a
        href={mapUrl(c.lat, c.lng)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-2 rounded bg-brand px-5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-dark hover:shadow-md active:scale-98"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2" aria-hidden="true">
          <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
          <circle cx="12" cy="10" r="2.2" />
        </svg>
        <span>{labels.viewMap}</span>
        <span aria-hidden="true">↗</span>
      </a>
      <a
        href={calendarUrl({
          title: calendarTitle(name),
          iso: c.date,
          time: c.time,
          location: `${c.venue}, ${c.address}`,
        })}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center gap-1.5 rounded border border-brand/60 bg-surface px-5 text-sm font-semibold text-brand shadow-sm transition-all hover:border-brand hover:bg-white active:scale-98"
      >
        <span>{labels.addToCalendar}</span>
      </a>
      {c.href && (
        <Link
          to={c.href}
          className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-trim-ink underline underline-offset-4 hover:text-brand"
        >
          {labels.venueOnLagan} →
        </Link>
      )}
    </div>
  );

  // Format 1: Nimtto Saubhagya-style Full-Page Paper Editorial Zigzag (Photo + Double-Bordered Facts Box)
  if (format === "editorial-zigzag") {
    return (
      <section
        id="ceremonies"
        aria-labelledby="ceremonies-h"
        className={`w-full border-y border-trim/35 bg-surface py-16 text-ink sm:py-24 ${paper}`}
      >
        <div className="mx-auto max-w-6xl px-4">
          <SectionHeading id="ceremonies-h" title={labels.title} subtitle={labels.subtitle} tone="surface" />

          <ol className="mt-14 space-y-20 sm:space-y-28">
            {ceremonies.map((c, idx) => {
              const flip = idx % 2 === 1;
              const name = cTitle(c);
              const note = pickTriplet(lang, c.note_en, c.note_ne, c.note_hi);
              const dress = pickTriplet(lang, c.dress_en, c.dress_ne, c.dress_hi);
              const ritual = pickTriplet(lang, c.ritual_en, c.ritual_ne, c.ritual_hi);
              const menu = pickTriplet(lang, c.menu_en, c.menu_ne, c.menu_hi);
              const photoSrc = c.photo || "/memories/marigold.webp";

              return (
                <li
                  key={`${c.key}-${c.date}-${c.time}`}
                  className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16"
                >
                  {/* Crimson & Gold Double-Matted Photograph Frame */}
                  <div className={flip ? "lg:order-2" : "lg:order-1"}>
                    <div className="relative overflow-hidden rounded-sm border-[5px] border-brand bg-brand p-1.5 shadow-[0_28px_50px_-20px_rgba(35,10,5,0.45)]">
                      <div className="relative aspect-[4/3] overflow-hidden border border-trim/85">
                        <img
                          src={photoSrc}
                          alt={name}
                          loading="lazy"
                          className="inv-parallax-img h-full w-full scale-[1.12] object-cover transition-transform duration-700 hover:scale-[1.16]"
                          style={{ objectPosition: c.photo_focus || "50% 50%" }}
                        />
                        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
                        <span className="absolute bottom-3 left-3 rounded-full border border-trim/70 bg-stage-deep/85 px-3 py-1 text-xs font-semibold text-on-stage backdrop-blur-sm">
                          {formatBs(c.date, lang)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Editorial Typography & Double-Bordered Facts Box */}
                  <div className={`text-left ${flip ? "lg:order-1" : "lg:order-2"}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-display text-4xl leading-tight text-brand sm:text-5xl">{name}</h3>
                      <DaysAway
                        iso={c.date}
                        lang={lang}
                        labels={{ inDays: labels.inDays, inOneDay: labels.inOneDay, today: labels.today }}
                      />
                    </div>
                    <p lang={otherLang} className="mt-0.5 text-base font-medium text-trim-ink">{cTitle(c, otherLang)}</p>
                    {note && (
                      <p className="mt-3 text-base leading-relaxed text-muted">{note}</p>
                    )}

                    {/* Double-Bordered Parchment Details Box (matching screenshot layout) */}
                    <div className="inv-facts mt-5 rounded-sm px-6 py-5 text-left">
                      <ul className="space-y-3.5 text-[15px]">
                        <li className="flex items-start gap-3">
                          <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 fill-none stroke-trim-ink stroke-[1.8]" aria-hidden="true">
                            <rect x="3" y="4" width="18" height="18" rx="2" />
                            <path d="M16 2v4M8 2v4M3 10h18" />
                          </svg>
                          <div>
                            <p className="font-semibold text-ink">
                              {formatBs(c.date, lang)}, {weekdayLong(c.date, lang)}
                            </p>
                            <p className="text-xs text-muted">
                              {weekdayLong(c.date, lang)}, {formatAd(c.date, lang)} ({isDeva(lang) ? "ई.सं." : "AD"})
                            </p>
                          </div>
                        </li>

                        <li className="flex items-start gap-3">
                          <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 fill-none stroke-trim-ink stroke-[1.8]" aria-hidden="true">
                            <circle cx="12" cy="12" r="9" />
                            <path d="M12 7v5l3 2" />
                          </svg>
                          <p className="font-semibold text-ink">
                            {formatTime(c.time, lang)}
                            {c.end_time ? ` – ${formatTime(c.end_time, lang)}` : ""}
                          </p>
                        </li>

                        <li className="flex items-start gap-3">
                          <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 fill-none stroke-trim-ink stroke-[1.8]" aria-hidden="true">
                            <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
                            <circle cx="12" cy="10" r="2.2" />
                          </svg>
                          <p className="font-semibold text-ink">
                            {c.venue}, <span className="font-normal text-muted">{c.address}</span>
                          </p>
                        </li>
                      </ul>

                      {(ritual || menu || dress) && (
                        <div className="mt-4 space-y-1.5 border-t border-trim/35 pt-3.5 text-xs">
                          {ritual && (
                            <p>
                              <strong className="text-brand">{labels.ritualLabel}:</strong> {ritual}
                            </p>
                          )}
                          {menu && (
                            <p className="text-muted">
                              <strong className="text-trim-ink">{labels.feastLabel}:</strong> {menu}
                            </p>
                          )}
                          {dress && (
                            <div className="pt-1 flex flex-wrap items-center gap-2">
                              <span className="font-bold text-ink">{labels.dress}:</span>
                              <span className="text-muted">{dress}</span>
                              {c.dress_colors && (
                                <span className="inline-flex -space-x-1" aria-hidden="true">
                                  {c.dress_colors.map((col, idxCol) => (
                                    <span key={col + idxCol} className="inline-block h-4 w-4 rounded-full border border-white" style={{ background: col }} />
                                  ))}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {renderExtraArrangements(c, "left")}
                    {renderActions(c, name, "left")}
                    {c.schedule && c.schedule.length > 0 && <DayPlan title={labels.dayPlan} items={c.schedule} lang={lang} />}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    );
  }

  if (format === "chronicle-timeline") {
    return (
      <div id="ceremonies" className="mx-auto max-w-6xl px-4">
        <section aria-labelledby="ceremonies-h">
          <SectionHeading id="ceremonies-h" title={labels.title} subtitle={labels.subtitle} tone="stage" />

          <ol className="mt-10 space-y-8 border-l-2 border-trim/45 pl-5 sm:pl-9">
            {ceremonies.map((c) => {
              const name = cTitle(c);
              const note = pickTriplet(lang, c.note_en, c.note_ne, c.note_hi);
              const dress = pickTriplet(lang, c.dress_en, c.dress_ne, c.dress_hi);
              const ritual = pickTriplet(lang, c.ritual_en, c.ritual_ne, c.ritual_hi);
              const menu = pickTriplet(lang, c.menu_en, c.menu_ne, c.menu_hi);
              return (
                <li key={`${c.key}-${c.date}-${c.time}`} className="relative">
                  <span
                    className="absolute -left-[29px] top-10 h-4 w-4 rounded-full border-2 border-on-stage bg-trim shadow sm:-left-[45px]"
                    aria-hidden="true"
                  />
                  <CeremonyCard label={name} reveal={meta.reveal} shape={meta.cardShape} paper={paper}>
                    <div className="inv-ce-stagger grid gap-6 px-5 pb-6 pt-7 md:grid-cols-[200px_minmax(0,1fr)] sm:px-8">
                      <div className="flex flex-col items-center border-b border-trim/35 pb-5 text-center md:border-b-0 md:border-r md:pb-0 md:pr-6">
                        <DatePlaque iso={c.date} lang={lang} />
                        <p className="mt-3 text-xs font-semibold text-muted">
                          {formatAd(c.date, lang)} {isDeva(lang) ? "ई.सं." : "AD"}
                        </p>
                        <p className="mt-0.5 text-base font-bold text-brand">
                          {formatTime(c.time, lang)}
                          {c.end_time ? ` – ${formatTime(c.end_time, lang)}` : ""}
                        </p>
                        <div className="mt-2.5">
                          <DaysAway iso={c.date} lang={lang} labels={{ inDays: labels.inDays, inOneDay: labels.inOneDay, today: labels.today }} />
                        </div>
                        {dress && <DressRow label={labels.dress} text={dress} colors={c.dress_colors} />}
                      </div>

                      <div className="text-left">
                        <div className="flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="font-display text-3xl text-brand">{name}</h3>
                          <span lang={otherLang} className="text-sm font-medium text-trim-ink">{cTitle(c, otherLang)}</span>
                        </div>
                        {note && <p className="mt-2 text-[15px] italic leading-relaxed text-muted">{note}</p>}

                        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                          <div className="rounded-lg border border-trim/40 bg-surface-soft/65 p-3">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-trim-ink">{c.venue}</p>
                            <p className="mt-0.5 text-xs text-muted">{c.address}</p>
                          </div>
                          {(ritual || menu) && (
                            <div className="rounded-lg border border-trim/40 bg-surface-soft/65 p-3 text-xs">
                              {ritual && (
                                <p>
                                  <span className="font-bold text-brand">{labels.ritualLabel}:</span> {ritual}
                                </p>
                              )}
                              {menu && (
                                <p className="mt-1 text-muted">
                                  <span className="font-bold text-trim-ink">{labels.feastLabel}:</span> {menu}
                                </p>
                              )}
                            </div>
                          )}
                        </div>

                        {renderExtraArrangements(c, "left")}
                        {renderActions(c, name, "left")}
                        {c.schedule && c.schedule.length > 0 && <DayPlan title={labels.dayPlan} items={c.schedule} lang={lang} />}
                      </div>
                    </div>
                  </CeremonyCard>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    );
  }

  if (format === "bento-grid") {
    return (
      <div id="ceremonies" className="mx-auto max-w-6xl px-4">
        <section aria-labelledby="ceremonies-h">
          <SectionHeading id="ceremonies-h" title={labels.title} subtitle={labels.subtitle} tone="stage" />

          <ol className="mt-10 grid grid-cols-1 gap-7 md:grid-cols-2">
            {ceremonies.map((c) => {
              const name = cTitle(c);
              const note = pickTriplet(lang, c.note_en, c.note_ne, c.note_hi);
              const dress = pickTriplet(lang, c.dress_en, c.dress_ne, c.dress_hi);
              const ritual = pickTriplet(lang, c.ritual_en, c.ritual_ne, c.ritual_hi);
              const menu = pickTriplet(lang, c.menu_en, c.menu_ne, c.menu_hi);
              return (
                <li key={`${c.key}-${c.date}-${c.time}`}>
                  <CeremonyCard label={name} reveal={meta.reveal} shape={meta.cardShape} paper={paper}>
                    <div className="inv-ce-stagger px-5 pb-6 pt-7 text-left sm:px-6">
                      <div className="flex items-start justify-between gap-4 border-b border-trim/35 pb-4">
                        <div className="min-w-0">
                          <span className="inline-block rounded-full border border-trim/50 bg-surface-soft px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-brand">
                            {formatTime(c.time, lang)}
                            {c.end_time ? ` – ${formatTime(c.end_time, lang)}` : ""}
                          </span>
                          <h3 className="mt-2 font-display text-2xl leading-tight text-brand sm:text-3xl">{name}</h3>
                          <p lang={otherLang} className="text-xs font-medium text-trim-ink">{cTitle(c, otherLang)}</p>
                        </div>
                        <div className="shrink-0 origin-top-right scale-90">
                          <DatePlaque iso={c.date} lang={lang} />
                        </div>
                      </div>

                      {note && <p className="mt-3 text-sm leading-relaxed text-muted">{note}</p>}

                      <div className="mt-4 space-y-2 rounded-xl border border-trim/40 bg-surface-soft/60 p-3.5 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-ink">{c.venue}</span>
                          <span className="text-muted">{formatBs(c.date, lang)} · {formatAd(c.date, lang)}</span>
                        </div>
                        <p className="text-muted">{c.address}</p>
                        {ritual && (
                          <p className="border-t border-trim/25 pt-2">
                            <span className="font-bold text-trim-ink">{labels.ritualLabel}:</span> {ritual}
                          </p>
                        )}
                        {menu && (
                          <p>
                            <span className="font-bold text-trim-ink">{labels.feastLabel}:</span> {menu}
                          </p>
                        )}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                        <DaysAway iso={c.date} lang={lang} labels={{ inDays: labels.inDays, inOneDay: labels.inOneDay, today: labels.today }} />
                        {c.dress_colors && (
                          <div className="flex -space-x-1.5" title={dress}>
                            {c.dress_colors.map((col, idx) => (
                              <span key={col + idx} className="inv-swatch" style={{ background: col, ["--i" as string]: idx }} />
                            ))}
                          </div>
                        )}
                      </div>
                      {dress && <p className="mt-1.5 text-xs text-muted"><strong className="text-ink">{labels.dress}:</strong> {dress}</p>}
                      {renderExtraArrangements(c, "left")}
                      {renderActions(c, name, "left")}
                      {c.schedule && c.schedule.length > 0 && <DayPlan title={labels.dayPlan} items={c.schedule} lang={lang} />}
                    </div>
                  </CeremonyCard>
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    );
  }

  if (format === "staggered-spotlight") {
    const spotlight = ceremonies.find((c) => c.key === inv.main_ceremony) ?? ceremonies[0];
    const others = ceremonies.filter((c) => c !== spotlight);
    const spotName = spotlight ? cTitle(spotlight) : "";
    const spotNote = spotlight ? pickTriplet(lang, spotlight.note_en, spotlight.note_ne, spotlight.note_hi) : "";
    const spotDress = spotlight ? pickTriplet(lang, spotlight.dress_en, spotlight.dress_ne, spotlight.dress_hi) : "";
    const spotRitual = spotlight ? pickTriplet(lang, spotlight.ritual_en, spotlight.ritual_ne, spotlight.ritual_hi) : "";
    const spotMenu = spotlight ? pickTriplet(lang, spotlight.menu_en, spotlight.menu_ne, spotlight.menu_hi) : "";

    return (
      <div id="ceremonies" className="mx-auto max-w-6xl px-4">
        <section aria-labelledby="ceremonies-h">
          <SectionHeading id="ceremonies-h" title={labels.title} subtitle={labels.subtitle} tone="stage" />

          {spotlight && (
            <div className="mt-10">
              <CeremonyCard label={spotName} reveal={meta.reveal} shape={meta.cardShape} paper={paper}>
                <div className="inv-ce-stagger grid items-center gap-6 px-6 pb-7 pt-8 md:grid-cols-[240px_minmax(0,1fr)] sm:px-9">
                  <div className="flex flex-col items-center rounded-2xl border border-trim/45 bg-surface-soft/75 p-5 text-center">
                    <span className="mb-3 rounded-full bg-brand px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-white">
                      {labels.spotlightLabel}
                    </span>
                    <DatePlaque iso={spotlight.date} lang={lang} />
                    <div className="mt-3">
                      <DaysAway iso={spotlight.date} lang={lang} labels={{ inDays: labels.inDays, inOneDay: labels.inOneDay, today: labels.today }} />
                    </div>
                  </div>
                  <div className="text-left">
                    <h3 className="font-display text-3xl text-brand sm:text-4xl">{spotName}</h3>
                    <p lang={otherLang} className="text-sm font-medium text-trim-ink">{cTitle(spotlight, otherLang)}</p>
                    {spotNote && <p className="mt-2 text-base italic text-muted">{spotNote}</p>}
                    <div className="mt-4 grid gap-3 rounded-xl border border-trim/40 bg-surface-soft/55 p-4 text-sm sm:grid-cols-2">
                      <div>
                        <p className="font-bold text-brand">
                          {formatTime(spotlight.time, lang)}
                          {spotlight.end_time ? ` – ${formatTime(spotlight.end_time, lang)}` : ""}
                        </p>
                        <p className="text-xs text-muted">{formatAd(spotlight.date, lang)} ({isDeva(lang) ? "ई.सं." : "AD"})</p>
                        <p className="mt-2 font-semibold text-ink">{spotlight.venue}</p>
                        <p className="text-xs text-muted">{spotlight.address}</p>
                      </div>
                      <div className="space-y-1.5 text-xs">
                        {spotRitual && <p><strong className="text-trim-ink">{labels.ritualLabel}:</strong> {spotRitual}</p>}
                        {spotMenu && <p><strong className="text-trim-ink">{labels.feastLabel}:</strong> {spotMenu}</p>}
                        {spotDress && <DressRow label={labels.dress} text={spotDress} colors={spotlight.dress_colors} />}
                      </div>
                    </div>
                    {renderExtraArrangements(spotlight, "left")}
                    {renderActions(spotlight, spotName, "left")}
                    {spotlight.schedule && spotlight.schedule.length > 0 && (
                      <DayPlan title={labels.dayPlan} items={spotlight.schedule} lang={lang} />
                    )}
                  </div>
                </div>
              </CeremonyCard>
            </div>
          )}

          {others.length > 0 && (
            <ol className="mt-7 grid grid-cols-1 gap-7 md:grid-cols-2">
              {others.map((c) => {
                const name = cTitle(c);
                const note = pickTriplet(lang, c.note_en, c.note_ne, c.note_hi);
                const dress = pickTriplet(lang, c.dress_en, c.dress_ne, c.dress_hi);
                const ritual = pickTriplet(lang, c.ritual_en, c.ritual_ne, c.ritual_hi);
                const menu = pickTriplet(lang, c.menu_en, c.menu_ne, c.menu_hi);
                return (
                  <li key={`${c.key}-${c.date}-${c.time}`}>
                    <CeremonyCard label={name} reveal={meta.reveal} shape={meta.cardShape} paper={paper}>
                      <div className="inv-ce-stagger px-5 pb-6 pt-7 text-center">
                        <DatePlaque iso={c.date} lang={lang} />
                        <h3 className="mt-3 font-display text-3xl text-brand">{name}</h3>
                        <p lang={otherLang} className="text-xs font-medium text-trim-ink">{cTitle(c, otherLang)}</p>
                        {note && <p className="mx-auto mt-2 max-w-xs text-sm italic text-muted">{note}</p>}
                        <div className="inv-facts mx-auto mt-3.5 rounded-sm px-4 py-3 text-center">
                          <span className="block text-xs text-muted">{formatAd(c.date, lang)}</span>
                          <span className="block text-lg font-semibold text-brand">
                            {formatTime(c.time, lang)}
                            {c.end_time ? ` – ${formatTime(c.end_time, lang)}` : ""}
                          </span>
                          <p className="mt-1 text-sm font-semibold text-ink">{c.venue}</p>
                          <p className="text-xs text-muted">{c.address}</p>
                        </div>
                        {(ritual || menu) && (
                          <div className="mt-3 space-y-1 text-xs text-muted">
                            {ritual && <p><strong className="text-ink">{labels.ritualLabel}:</strong> {ritual}</p>}
                            {menu && <p><strong className="text-trim-ink">{labels.feastLabel}:</strong> {menu}</p>}
                          </div>
                        )}
                        {dress && <DressRow label={labels.dress} text={dress} colors={c.dress_colors} />}
                        {renderExtraArrangements(c, "center")}
                        {renderActions(c, name, "center")}
                        {c.schedule && c.schedule.length > 0 && <DayPlan title={labels.dayPlan} items={c.schedule} lang={lang} />}
                      </div>
                    </CeremonyCard>
                  </li>
                );
              })}
            </ol>
          )}
        </section>
      </div>
    );
  }

  // Default: "single-shrine" — Full-page responsive grid of shaped doorways
  return (
    <div id="ceremonies" className="mx-auto max-w-6xl px-4">
      <section aria-labelledby="ceremonies-h">
        <SectionHeading id="ceremonies-h" title={labels.title} subtitle={labels.subtitle} tone="stage" />
        <ol
          className={`mx-auto mt-10 grid gap-8 ${
            ceremonies.length >= 3
              ? "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
              : ceremonies.length === 2
                ? "max-w-5xl grid-cols-1 md:grid-cols-2"
                : "max-w-lg"
          }`}
        >
          {ceremonies.map((c) => {
            const name = cTitle(c);
            const note = pickTriplet(lang, c.note_en, c.note_ne, c.note_hi);
            const dress = pickTriplet(lang, c.dress_en, c.dress_ne, c.dress_hi);
            const ritual = pickTriplet(lang, c.ritual_en, c.ritual_ne, c.ritual_hi);
            const menu = pickTriplet(lang, c.menu_en, c.menu_ne, c.menu_hi);
            return (
              <li key={`${c.key}-${c.date}-${c.time}`}>
                <CeremonyCard label={name} reveal={meta.reveal} shape={meta.cardShape} paper={paper}>
                  <div className="inv-ce-stagger px-5 pb-6 pt-7 text-center">
                    <DatePlaque iso={c.date} lang={lang} />
                    <h3 className="mt-3.5 font-display text-3xl tracking-tight text-brand sm:text-4xl">{name}</h3>
                    <p lang={otherLang} className="text-sm font-medium text-trim-ink">{cTitle(c, otherLang)}</p>
                    {note && (
                      <p className="mx-auto mt-2 max-w-[20rem] text-[15px] italic leading-relaxed text-muted">{note}</p>
                    )}

                    <div className="inv-facts mx-auto mt-4 max-w-[21rem] rounded-sm px-4 py-3 text-center">
                      <span className="block text-xs font-medium uppercase tracking-wider text-muted">
                        {formatAd(c.date, lang)} {isDeva(lang) ? "ई.सं." : "AD"}
                      </span>
                      <span className="mt-0.5 block text-lg font-semibold text-brand sm:text-xl">
                        {formatTime(c.time, lang)}
                        {c.end_time && <span className="text-sm font-normal text-muted"> – {formatTime(c.end_time, lang)}</span>}
                      </span>
                      <p className="mt-2 flex items-center justify-center gap-1.5 text-[15px] font-semibold text-ink">
                        <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 fill-none stroke-brand stroke-2" aria-hidden="true">
                          <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
                          <circle cx="12" cy="10" r="2.5" fill="currentColor" />
                        </svg>
                        <span>{c.venue}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-muted">{c.address}</p>
                    </div>

                    {(ritual || menu) && (
                      <div className="mx-auto mt-3 max-w-[21rem] space-y-1 text-xs text-muted">
                        {ritual && <p><strong className="text-brand">{labels.ritualLabel}:</strong> {ritual}</p>}
                        {menu && <p><strong className="text-trim-ink">{labels.feastLabel}:</strong> {menu}</p>}
                      </div>
                    )}

                    <div className="mt-3">
                      <DaysAway iso={c.date} lang={lang} labels={{ inDays: labels.inDays, inOneDay: labels.inOneDay, today: labels.today }} />
                    </div>

                    {dress && <DressRow label={labels.dress} text={dress} colors={c.dress_colors} />}
                    {renderExtraArrangements(c, "center")}
                    {renderActions(c, name, "center")}
                    {c.schedule && c.schedule.length > 0 && <DayPlan title={labels.dayPlan} items={c.schedule} lang={lang} />}
                  </div>
                </CeremonyCard>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
