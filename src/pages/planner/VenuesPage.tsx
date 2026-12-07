/** /venues: the marketplace's venue listings with the planner's filters, ranking, map and comparison. */
import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DatePicker } from "@/components/DatePicker";
import { MapView } from "@/components/MapView";
import { VenueTile } from "@/components/planner/VenueTile";
import { Loading } from "@/components/planner/ui";
import { cityName, filled, plateText, toPaisa } from "@/components/planner/util";
import { getDict } from "@/i18n";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { loadVenues } from "@/lib/plannerApi";
import { useKeepVendor } from "@/lib/plannerShortlist";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { PLATE_BANDS } from "@/planner/data";
import { nepalTodayIso } from "@/planner/generate";
import { label } from "@/planner/labels";
import { placeBySlug, PLACES } from "@/planner/places";
import { VENUE_TYPES } from "@/planner/types";
import { readQuery } from "@/planner/venueQuery";
import { FACILITIES, rankVenues, VENUE_SORTS } from "@/planner/venues";

const PAGE = 12;

export function VenuesPage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [compare, setCompare] = useState<string[]>([]);
  const [shown, setShown] = useState(PAGE);
  const [note, setNote] = useState("");
  const [today] = useState(() => nepalTodayIso());
  const data = useAsyncData(() => loadVenues(), []);
  const keep = useKeepVendor(lang);
  const query = readQuery(params);
  const map = params.get("view") === "map";
  const city = query.city ? cityName(query.city, lang) : "";
  useDocumentMeta({ title: `${t.venuesTitle}${city ? ` · ${city}` : ""} · ${d.brand.name}`, description: t.cardVenuesBody, lang });

  function apply(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = new URLSearchParams();
    for (const [k, v] of new FormData(e.currentTarget).entries()) if (String(v).trim()) next.append(k, String(v).trim());
    const budget = next.get("budget");
    if (budget) next.set("budget", String(toPaisa(budget) / 100 || ""));
    if (map) next.set("view", "map");
    setShown(PAGE);
    setOpen(false);
    setParams(next);
  }

  const set = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  const results =
    data.status === "ready"
      ? rankVenues(data.data.venues.map((v) => v.facts), { ...query, today, origin: query.city ? placeBySlug(query.city) : undefined }, data.data.blocked)
      : [];
  const entry = (slug: string) => (data.status === "ready" ? data.data.venues.find((v) => v.facts.slug === slug)! : undefined);

  function toggleCompare(slug: string) {
    if (compare.includes(slug)) setCompare(compare.filter((x) => x !== slug));
    else if (compare.length >= 4) setNote(t.compareFull);
    else setCompare([...compare, slug]);
  }

  async function shortlist(slug: string, name: string) {
    const r = await keep(slug, name);
    setNote(r === "saved" || r === "already" ? t.shortlisted : r === "no_plan" ? t.needPlan : r === "failed" ? t.failed : "");
  }

  const num = (name: string, word: PlannerKey, value: number | undefined) => (
    <label className="lg-field">
      <span className="lg-label">{t[word]}</span>
      <input className="lg-input" name={name} type="number" inputMode="numeric" min={0} defaultValue={value ?? ""} />
    </label>
  );

  return (
    <div className="lg-wrap lg-sec--tight">
      <h1 className="lg-h1">{t.venuesTitle}</h1>
      <p className="lg-hint mt-2">{t.sampleNote}</p>

      <div className="mt-5 grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)]">
        <div>
          <button type="button" className="lg-btn lg-btn--ghost lg-btn--block lg:hidden" aria-expanded={open} aria-controls="pl-filters" onClick={() => setOpen((o) => !o)}>{t.filters}</button>
          {/* keyed by the address so the fields follow back and forward */}
          <form id="pl-filters" key={params.toString()} onSubmit={apply} className={`lg-card lg-card--blush mt-3 space-y-3 !p-4 lg:mt-0 lg:block ${open ? "block" : "hidden"}`}>
            <label className="lg-field">
              <span className="lg-label">{t.search}</span>
              <input className="lg-input" type="search" name="q" defaultValue={query.q ?? ""} maxLength={60} />
            </label>
            <label className="lg-field">
              <span className="lg-label">{t.city}</span>
              <select className="lg-input" name="city" defaultValue={query.city ?? ""}>
                <option value="">{t.all}</option>
                {PLACES.map((p) => <option key={p.slug} value={p.slug}>{cityName(p.slug, lang)}</option>)}
              </select>
            </label>
            <DatePicker name="date" defaultValue={query.date} lang={lang} labels={d.date} label={t.date} compact />
            {num("guests", "guests", query.guests)}
            <label className="lg-field">
              <span className="lg-label">{t.plateRange}</span>
              <select className="lg-input" name="plate" defaultValue={params.get("plate") ?? ""}>
                <option value="">{t.any}</option>
                {PLATE_BANDS.map(([id]) => <option key={id} value={id}>{t[`plate_${id}` as PlannerKey]}</option>)}
                <option value="request">{t.priceOnRequest}</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {num("min", "from", params.get("plate") ? undefined : query.plateMin)}
              {num("max", "to", params.get("plate") ? undefined : query.plateMax)}
            </div>
            {num("budget", "maxTotal", query.budget ? query.budget / 100 : undefined)}
            <label className="lg-field">
              <span className="lg-label">{t.venueType}</span>
              <select className="lg-input" name="type" defaultValue={query.type ?? ""}>
                <option value="">{t.any}</option>
                {VENUE_TYPES.map((v) => <option key={v} value={v}>{label("venueType", v, lang)}</option>)}
              </select>
            </label>
            <fieldset>
              <legend className="lg-label">{t.facilities}</legend>
              {FACILITIES.map((f) => (
                <label key={f} className="pl-check">
                  <input type="checkbox" name="f" value={f} defaultChecked={query.facilities.includes(f)} />
                  {t[`f_${f}` as PlannerKey]}
                </label>
              ))}
            </fieldset>
            <label className="pl-check">
              <input type="checkbox" name="verified" value="1" defaultChecked={query.verified} />
              {t.verifiedOnly}
            </label>
            <button type="submit" className="lg-btn lg-btn--accent lg-btn--block">{t.search}</button>
            <Link className="lg-link" to={`/${lang}/venues`}>{t.clearAll}</Link>
          </form>
        </div>

        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="font-medium" aria-live="polite">{filled(t.results, { n: results.length }, lang)}</p>
            <div className="flex flex-wrap items-center gap-2">
              <label>
                <span className="sr-only">{t.sort}</span>
                <select className="lg-input !w-auto" value={query.sort} onChange={(e) => set("sort", e.target.value)}>
                  {VENUE_SORTS.filter((s) => s !== "distance" || query.city).map((s) => <option key={s} value={s}>{t[`sort_${s}` as PlannerKey]}</option>)}
                </select>
              </label>
              <div className="flex rounded-full bg-blush-100 p-0.5" role="group" aria-label={`${d.search.list} / ${d.search.map}`}>
                {(["list", "map"] as const).map((v) => (
                  <button key={v} type="button" aria-pressed={map === (v === "map")} onClick={() => set("view", v === "map" ? "map" : "")} className={`min-h-11 rounded-full px-4 text-sm font-semibold ${map === (v === "map") ? "bg-white text-accent shadow-sm" : "text-ink-2"}`}>
                    {v === "list" ? d.search.list : d.search.map}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {note && <p className="lg-status mb-3" role="status">{note}</p>}
          {data.status === "loading" && <Loading lang={lang} />}
          {data.status === "error" && <p className="lg-status" role="alert">{t.failed}</p>}
          {data.status === "ready" && !results.length && <p className="lg-card lg-card--blush">{t.noVenues}</p>}

          {map && results.length > 0 ? (
            <MapView lang={lang} pins={results.map((r) => ({ slug: r.venue.slug, name: r.venue.name, sub: `${cityName(r.venue.city, lang)}${r.venue.sample ? ` · ${t.sample}` : ""}`, price: plateText(r.venue, lang), lat: r.venue.lat, lng: r.venue.lng }))} />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {results.slice(0, shown).map((r) => (
                <VenueTile
                  key={r.venue.slug}
                  lang={lang}
                  entry={entry(r.venue.slug)!}
                  rec={r}
                  guests={query.guests}
                  comparing={compare.includes(r.venue.slug)}
                  onCompare={() => toggleCompare(r.venue.slug)}
                  onShortlist={() => void shortlist(r.venue.slug, r.venue.name)}
                />
              ))}
            </div>
          )}
          {!map && results.length > shown && <button type="button" className="lg-btn lg-btn--ghost mt-4" onClick={() => setShown((n) => n + PAGE)}>{t.next}</button>}
        </div>
      </div>

      {compare.length > 0 && (
        <div className="no-print sticky bottom-3 z-20 mt-4 flex justify-center">
          <Link className="lg-btn lg-btn--accent lg-btn--lg shadow-lg" to={`/${lang}/venues/compare?v=${compare.join(",")}${query.guests ? `&guests=${query.guests}` : ""}`}>{filled(t.compareN, { n: compare.length }, lang)}</Link>
        </div>
      )}
    </div>
  );
}
