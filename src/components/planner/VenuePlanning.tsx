/** The planning facts of a venue listing, on the vendor's own page. What a listing does not state is shown as unknown. */
import { useState } from "react";
import { Link } from "react-router-dom";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { vendors as seedVendors } from "@/data/seed";
import { num } from "@/lib/format";
import { useKeepVendor } from "@/lib/plannerShortlist";
import type { Locale, Vendor } from "@/lib/types";
import { label } from "@/planner/labels";
import { FACILITIES, venueFacts } from "@/planner/venues";
import { SampleTag } from "./ui";
import { dateText, filled, money, plateText } from "./util";

export function VenuePlanning({ vendor, lang }: { vendor: Vendor; lang: Locale }) {
  const t = plannerText(lang);
  const keep = useKeepVendor(lang);
  const [note, setNote] = useState("");
  const sample = seedVendors.some((s) => s.slug === vendor.slug);
  const f = venueFacts(vendor, sample);
  const known = FACILITIES.filter((x) => f.facilities[x] !== null);
  const unknown = FACILITIES.filter((x) => f.facilities[x] === null);

  async function save() {
    const r = await keep(f.slug, f.name);
    setNote(r === "saved" || r === "already" ? t.shortlisted : r === "no_plan" ? t.needPlan : r === "failed" ? t.failed : "");
  }

  return (
    <section aria-labelledby="planning">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="planning" className="lg-h3">{t.venueFactsTitle}</h2>
        {sample && <SampleTag lang={lang} />}
      </div>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        <Fact term={t.plateRange} value={plateText(f, lang)} />
        <Fact term={t.capacity} value={f.capacity ? num(f.capacity, lang) : t.unknown} />
        {f.floating ? <Fact term={t.floating} value={num(f.floating, lang)} /> : null}
        <Fact term={t.rental} value={f.rental !== null ? money(f.rental, lang) : t.unknown} />
        {f.types.length > 0 && <Fact term={t.venueTypesLabel} value={f.types.map((x) => label("venueType", x, lang)).join(", ")} />}
      </dl>
      <p className="lg-hint mt-2">{f.priceUpdated ? filled(t.priceUpdated, { date: dateText(f.priceUpdated, lang) }, lang) : t.priceUndated} · {t.notConfirmed}</p>

      {known.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={t.facilities}>
          {known.map((x) => (
            <li key={x} className="lg-chip">
              {t[`f_${x}` as PlannerKey]}: {f.facilities[x] ? t.yes : t.no}
            </li>
          ))}
        </ul>
      )}
      {unknown.length > 0 && <p className="lg-hint mt-2">{t.unknown}: {unknown.map((x) => t[`f_${x}` as PlannerKey]).join(", ")}</p>}

      {!!vendor.venue_profile?.spaces.length && (
        <div className="mt-5">
          <h3 className="font-semibold">{t.vSpaces}</h3>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {vendor.venue_profile.spaces.map((x, i) => (
              <li key={i} className="rounded-[var(--r-md)] border border-line-2 px-4 py-3">
                <p className="font-medium">{x.name}</p>
                <p className="text-sm text-muted">
                  {[t[`set_${x.setting}` as PlannerKey], x.seated ? `${t.vSeated}: ${num(x.seated, lang)}` : "", x.floating ? `${t.vStanding}: ${num(x.floating, lang)}` : ""].filter(Boolean).join(" · ")}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {!!vendor.venue_profile?.menus.length && (
        <div className="mt-5">
          <h3 className="font-semibold">{t.vMenus}</h3>
          <ul className="mt-2 space-y-2">
            {vendor.venue_profile.menus.map((x, i) => (
              <li key={i} className="rounded-[var(--r-md)] bg-blush px-4 py-3">
                <p className="font-medium">{x.name} <span className="text-sm font-normal text-muted">· {t[x.diet]}</span></p>
                <p className="whitespace-pre-wrap break-words text-sm">{x.dishes}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {vendor.venue_profile?.landmark && <p className="mt-4 text-sm"><span className="font-semibold">{t.vLandmark}:</span> {vendor.venue_profile.landmark}</p>}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="lg-btn lg-btn--accent" onClick={() => void save()}>{t.shortlist}</button>
        <Link className="lg-btn lg-btn--ghost" to={`/${lang}/venues/compare?v=${f.slug}`}>{t.compare}</Link>
        <Link className="lg-btn lg-btn--ghost" to={`/${lang}/venues?city=${f.city}`}>{t.exploreVenues}</Link>
      </div>
      {note && <p className="lg-status mt-3" role="status">{note}</p>}
    </section>
  );
}

const Fact = ({ term, value }: { term: string; value: string }) => (
  <div className="rounded-[var(--r-md)] bg-blush px-4 py-3">
    <dt className="text-sm text-muted">{term}</dt>
    <dd className="font-semibold">{value}</dd>
  </div>
);
