/** /destination-weddings and /destination-weddings/:city. A place with nothing listed says so. */
import { Link, useNavigate, useParams } from "react-router-dom";
import { VenueTile } from "@/components/planner/VenueTile";
import { Card, Loading } from "@/components/planner/ui";
import { cityName, filled } from "@/components/planner/util";
import { getDict } from "@/i18n";
import { plannerText } from "@/i18n/planner";
import { loadVenues, type VenueEntry } from "@/lib/plannerApi";
import { loadDraft, saveDraft, withCity } from "@/lib/plannerDraft";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { DESTINATIONS, placeBySlug } from "@/planner/places";

const inCity = (city: string) => (v: VenueEntry) => v.facts.city === city || v.facts.serviceCities.includes(city);

export function DestinationsPage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const data = useAsyncData(() => loadVenues(), []);
  useDocumentMeta({ title: `${t.destTitle} · ${d.brand.name}`, description: t.destBody, lang });
  return (
    <div className="lg-wrap lg-sec--tight">
      <h1 className="lg-h1">{t.destTitle}</h1>
      <p className="lg-lede mt-2">{t.destBody}</p>
      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DESTINATIONS.map((slug) => {
          const place = placeBySlug(slug);
          const count = data.status === "ready" ? data.data.venues.filter(inCity(slug)).length : null;
          return (
            <li key={slug}>
              <Link to={`/${lang}/destination-weddings/${slug}`} className="lg-card lg-card--blush lg-lift block h-full">
                <span className="lg-card-title block">{cityName(slug, lang)}</span>
                <span className="mt-1 block text-sm text-muted">{place?.district}</span>
                <span className="mt-3 block text-sm font-medium">{count === null ? " " : count ? filled(t.listedHere, { n: count }, lang) : t.noneListed}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function City({ lang, slug }: { lang: Locale; slug: string }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const navigate = useNavigate();
  const data = useAsyncData(() => loadVenues(), []);
  const name = cityName(slug, lang);
  useDocumentMeta({ title: `${t.destTitle}: ${name} · ${d.brand.name}`, description: t.destBody, lang });
  const venues = data.status === "ready" ? data.data.venues.filter(inCity(slug)) : [];

  function plan() {
    saveDraft({ ...withCity(loadDraft(lang), slug), destination: true });
    navigate(`/${lang}/wedding-planner/start`);
  }

  return (
    <div className="lg-wrap lg-sec--tight space-y-5">
      <header>
        <p><Link className="lg-link" to={`/${lang}/destination-weddings`}>{t.destinations}</Link></p>
        <h1 className="lg-h1 mt-1">{name}</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="lg-btn lg-btn--accent" onClick={plan}>{t.planHere}</button>
          <Link className="lg-btn lg-btn--ghost" to={`/${lang}/venues?city=${slug}`}>{t.exploreVenues}</Link>
        </div>
      </header>

      {data.status === "loading" ? (
        <Loading lang={lang} />
      ) : !venues.length ? (
        <p className="lg-card lg-card--blush">{t.noneListed}</p>
      ) : (
        <section>
          <p className="lg-hint mb-3">{filled(t.listedHere, { n: venues.length }, lang)}{venues.some((v) => v.facts.sample) ? ` · ${t.sampleNote}` : ""}</p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {venues.slice(0, 12).map((v) => <VenueTile key={v.facts.slug} lang={lang} entry={v} />)}
          </div>
        </section>
      )}

      <Card title={t.destChecklist}>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t.destTip1}</li>
          <li>{t.destTip2}</li>
          <li>{t.destTip3}</li>
        </ul>
      </Card>
    </div>
  );
}

export function DestinationCityPage({ lang }: { lang: Locale }) {
  const { city = "" } = useParams();
  return placeBySlug(city) ? <City key={city} lang={lang} slug={city} /> : <NotFoundPage />;
}
