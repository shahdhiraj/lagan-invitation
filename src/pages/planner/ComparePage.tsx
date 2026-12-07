/** /venues/compare?v=a,b&guests=&date=: up to four venues side by side. Rows that differ are marked; unknown stays unknown. */
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DateField, Loading, SampleTag } from "@/components/planner/ui";
import { cityName, dateText, downloadCsv, filled, money, plateText } from "@/components/planner/util";
import { getDict } from "@/i18n";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { num, rating } from "@/lib/format";
import { loadVenues } from "@/lib/plannerApi";
import { useKeepVendor } from "@/lib/plannerShortlist";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { compareNotes, pickPackage } from "@/planner/compare";
import { nepalTodayIso } from "@/planner/generate";
import { estimatedTotal, FACILITIES, scoreVenue } from "@/planner/venues";

type Saved = { v: string; guests: number; date: string; names: string };
const SAVED_KEY = "lagan.comparisons";
const readSaved = (): Saved[] => {
  try {
    const list = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]") as Saved[];
    return Array.isArray(list) ? list.filter((s) => typeof s?.v === "string") : [];
  } catch {
    return [];
  }
};
const savedLink = (lang: Locale, s: Saved) => `/${lang}/venues/compare?${new URLSearchParams({ v: s.v, ...(s.guests ? { guests: String(s.guests) } : {}), ...(s.date ? { date: s.date } : {}) })}`;

export function ComparePage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const [params, setParams] = useSearchParams();
  const [note, setNote] = useState("");
  const [today] = useState(() => nepalTodayIso());
  const data = useAsyncData(() => loadVenues(), []);
  const keep = useKeepVendor(lang);
  const slugs = (params.get("v") ?? "").split(",").filter(Boolean).slice(0, 4);
  const guests = Math.max(0, Math.trunc(Number(params.get("guests")) || 0));
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get("date") ?? "") ? params.get("date")! : "";
  const [saved, setSaved] = useState(readSaved);
  // bumped when a saved comparison is opened, so the date field starts again from that comparison's date
  const [opened, setOpened] = useState(0);
  useDocumentMeta({ title: `${t.compareTitle} · ${d.brand.name}`, lang });

  if (data.status === "loading") return <div className="lg-wrap lg-sec--tight"><Loading lang={lang} /></div>;
  const venues = data.status === "ready" ? slugs.flatMap((s) => data.data.venues.find((v) => v.facts.slug === s) ?? []) : [];

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  const nameOf = (v: (typeof venues)[number]) => (lang !== "en" && v.facts.nameNe ? v.facts.nameNe : v.facts.name);
  const blocked = data.status === "ready" ? data.data.blocked : new Set<string>();
  const items = venues.map((v) => ({
    name: nameOf(v),
    capacity: v.facts.capacity,
    floating: v.facts.floating,
    picked: pickPackage(v.packages, { guests: guests || undefined, date: date || undefined, today }),
    taken: date !== "" && blocked.has(`${v.facts.slug}|${date}`),
  }));
  const notes = compareNotes(items, guests || undefined);
  const yn = (b: boolean | null | undefined) => (b === null || b === undefined ? t.pkNotStated : b ? t.yes : t.no);
  const terms = items.map((i) => i.picked?.pkg.terms);

  // each row: a name and the plain text of each column, used for showing, comparing and exporting
  const rows: [string, string[]][] = [
    [t.city, venues.map((v) => cityName(v.facts.city, lang))],
    [t.address, venues.map((v) => (lang === "en" ? v.vendor.address_en : v.vendor.address_ne) || t.unknown)],
    [t.plateRange, venues.map((v) => plateText(v.facts, lang))],
    [t.capacity, venues.map((v) => (v.facts.capacity ? num(v.facts.capacity, lang) : t.unknown))],
    [t.vSpaces, venues.map((v) => v.vendor.venue_profile?.spaces.map((s) => [s.name, s.seated ? `${t.vSeated} ${num(s.seated, lang)}` : "", s.floating ? `${t.vStanding} ${num(s.floating, lang)}` : ""].filter(Boolean).join(" · ")).join("; ") || t.pkNotStated)],
    ...(date ? ([[t.cmpOnDate, items.map((i) => (i.taken ? t.cmpTakenShort : t.notConfirmed))]] as [string, string[]][]) : []),
    [t.rental, venues.map((v) => (v.facts.rental !== null ? money(v.facts.rental, lang) : t.unknown))],
    [t.startingPrice, venues.map((v) => (v.facts.startingPrice !== null ? money(v.facts.startingPrice, lang) : t.unknown))],
    ...(guests ? ([[filled(t.estTotal, { guests }, lang), venues.map((v) => money(estimatedTotal(v.facts, guests), lang))]] as [string, string[]][]) : []),
    [t.bkPackage, items.map((i) => (i.picked ? (lang === "en" ? i.picked.pkg.name_en : i.picked.pkg.name_ne) : t.unknown))],
    [t.cmpPkgTotal, items.map((i) => (i.picked?.estimate ? money(i.picked.estimate.total, lang) : t.unknown))],
    [t.bkDeposit, items.map((i) => (i.picked?.estimate && i.picked.estimate.deposit !== null ? money(i.picked.estimate.deposit, lang) : t.pkNotStated))],
    [t.includedLine, items.map((i) => (i.picked ? (lang === "en" ? i.picked.pkg.inclusions_en : i.picked.pkg.inclusions_ne).join(", ") : "") || t.pkNotStated)],
    [t.pkNotIncluded, terms.map((x) => x?.exclusions.join(", ") || t.pkNotStated)],
    [t.pkDecoration, terms.map((x) => yn(x?.decoration))],
    [t.pkStage, terms.map((x) => yn(x?.stage))],
    [t.taxStatus, terms.map((x) => (x?.taxStatus === "included" ? t.tax_included : x?.taxStatus === "excluded" ? t.tax_excluded : t.tax_unknown))],
    [t.cancellation, terms.map((x) => x?.cancellation || t.pkNotStated)],
    ...FACILITIES.map((f): [string, string[]] => [t[`f_${f}` as PlannerKey], venues.map((v) => (v.facts.facilities[f] === null ? t.unknown : v.facts.facilities[f] ? t.yes : t.no))]),
    [t.verified, venues.map((v) => (v.facts.verified ? t.yes : t.no))],
    [t.sort_rating, venues.map((v) => (v.facts.verified && v.facts.rating !== null ? `${rating(v.facts.rating, lang)} (${num(v.facts.ratingCount, lang)})` : t.unknown))],
    [t.updated, venues.map((v) => dateText(v.facts.priceUpdated, lang) || t.unknown)],
    [t.limits, venues.map((v) => scoreVenue(v.facts, { guests: guests || undefined, today }).missing.map((g) => t[`g_${g}` as PlannerKey]).join(", "))],
  ];

  function saveComparison() {
    const entry: Saved = { v: venues.map((v) => v.facts.slug).join(","), guests, date, names: venues.map(nameOf).join(", ") };
    const next = [entry, ...saved.filter((s) => s.v !== entry.v || s.guests !== guests || s.date !== date)].slice(0, 10);
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
      setNote(t.saved);
    } catch {
      setNote(t.failed);
    }
  }

  function forget(index: number) {
    const next = saved.filter((_, i) => i !== index);
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // the list still updates on screen
    }
  }

  async function save() {
    let message = t.shortlisted;
    for (const v of venues) {
      const r = await keep(v.facts.slug, v.facts.name);
      if (r === "signin") return;
      if (r === "no_plan") message = t.needPlan;
      if (r === "failed") message = t.failed;
    }
    setNote(message);
  }

  return (
    <div className="lg-wrap lg-sec--tight">
      <h1 className="lg-h1">{t.compareTitle}</h1>
      {!venues.length ? (
        <p className="lg-card lg-card--blush mt-5">{t.compareEmpty} <Link className="lg-link" to={`/${lang}/venues`}>{t.exploreVenues}</Link></p>
      ) : (
        <>
          <div className="no-print mt-4 flex flex-wrap items-end gap-3">
            <label className="lg-field max-w-[10rem]">
              <span className="lg-label">{t.guests}</span>
              <input className="lg-input" type="number" min={0} inputMode="numeric" value={guests || ""} onChange={(e) => set("guests", e.target.value)} />
            </label>
            <div key={opened} className="w-full max-w-[20rem]">
              <DateField name="compare-date" lang={lang} label={t.date} defaultValue={date} onChange={(iso) => set("date", iso)} />
            </div>
            <button type="button" className="lg-btn lg-btn--accent" onClick={() => void save()}>{t.shortlist}</button>
            <button type="button" className="lg-btn lg-btn--ghost" onClick={saveComparison}>{t.cmpSave}</button>
            <button type="button" className="lg-btn lg-btn--ghost" onClick={() => downloadCsv("venue-comparison.csv", [["", ...venues.map((v) => v.facts.name)], ...rows.map(([name, values]) => [name, ...values])])}>{t.export}</button>
            <button type="button" className="lg-btn lg-btn--ghost" onClick={() => window.print()}>{t.print}</button>
          </div>
          {note && <p className="lg-status mt-3" role="status">{note}</p>}
          <p className="lg-hint mt-3">{t.differs}: <span className="inline-block h-3 w-6 rounded-sm bg-[var(--blush-50)] align-middle ring-1 ring-line-2" /></p>
          <div className="pl-scroll mt-2" tabIndex={0} role="region" aria-label={t.compareTitle}>
            <table className="pl-compare" style={{ minWidth: `${130 + venues.length * 160}px` }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: 130 }}><span className="sr-only">{t.name}</span></th>
                  {venues.map((v) => (
                    <th key={v.facts.slug} scope="col">
                      <Link className="lg-link" to={`/${lang}/v/${v.facts.slug}`}>{lang !== "en" && v.facts.nameNe ? v.facts.nameNe : v.facts.name}</Link>
                      {v.facts.sample && <div className="mt-1"><SampleTag lang={lang} /></div>}
                      {v.facts.featured && <div className="mt-1"><span className="lg-tag lg-tag--ink">{t.sponsored}</span></div>}
                      <div className="no-print mt-1 flex flex-wrap gap-2 font-normal">
                        <Link className="lg-link" to={`/${lang}/v/${v.facts.slug}#enquiry`}>{t.quote}</Link>
                        <button type="button" className="lg-link" onClick={() => set("v", slugs.filter((s) => s !== v.facts.slug).join(","))}>{t.removeFrom}</button>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, values]) => (
                  <tr key={name} data-differs={new Set(values).size > 1 || undefined}>
                    <th scope="row">{name}</th>
                    {values.map((v, i) => <td key={i}>{v}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <section aria-labelledby="analysis" className="lg-card lg-card--blush mt-5">
            <h2 id="analysis" className="lg-h3">{t.cmpAnalysis}</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {notes.map((n) => <li key={n.key}>{filled(t[`cmp_${n.key}` as PlannerKey], { names: n.names.join(", ") }, lang)}</li>)}
            </ul>
            <p className="mt-3 font-medium">{t.cmpAsk}</p>
          </section>
          {venues.length < 4 && <p className="mt-3"><Link className="lg-link" to={`/${lang}/venues`}>+ {t.exploreVenues}</Link></p>}
          <p className="mt-3"><Link className="lg-link" to={`/${lang}/wedding-planner/ai?q=${encodeURIComponent(`${t.compareTitle}: ${venues.map((v) => v.facts.name).join(", ")}`)}`}>{t.aiTitle}</Link></p>
        </>
      )}
      {saved.length > 0 && (
        <section aria-labelledby="saved-comparisons" className="no-print mt-6">
          <h2 id="saved-comparisons" className="lg-h3">{t.cmpSavedList}</h2>
          <p className="lg-hint">{t.cmpSavedHint}</p>
          <ul className="mt-2 space-y-1">
            {saved.map((s, i) => (
              <li key={`${s.v}|${s.guests}|${s.date}`} className="flex flex-wrap items-center gap-x-3">
                <Link className="lg-link inline-flex min-h-11 items-center" to={savedLink(lang, s)} onClick={() => setOpened((n) => n + 1)}>
                  {[s.names, s.guests ? `${num(s.guests, lang)} ${t.guests}` : "", s.date ? dateText(s.date, lang) : ""].filter(Boolean).join(" · ")}
                </Link>
                <button type="button" className="lg-link min-h-11" onClick={() => forget(i)}>{t.remove}</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
