/** The homepage's planner sections. They add to the page; the marketplace sections around them are unchanged. */
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getDict } from "@/i18n";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import type { Locale } from "@/lib/types";
import { PLATE_BANDS } from "@/planner/data";
import { CostCalculator } from "./CostCalculator";
import { cityName } from "./util";

export function PlannerIntro({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  return (
    <section className="lg-sec--tight" aria-labelledby="ai-intro">
      <div className="lg-wrap grid items-center gap-8 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="lg-meta">{t.introTitle}</p>
          <h2 id="ai-intro" className="lg-h2 mt-2">{t.introHead}</h2>
          <p className="lg-lede mt-4">{t.introBody}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link className="lg-btn lg-btn--accent lg-btn--lg" to={`/${lang}/wedding-planner`}>{t.introCta}</Link>
            <Link className="lg-btn lg-btn--ghost lg-btn--lg" to={`/${lang}/price-guide`}>{t.exploreCosts}</Link>
          </div>
        </div>
        {/* an example, labelled as one: it is not a live answer */}
        <figure className="lg-card lg-card--blush m-0">
          <figcaption className="lg-meta mb-3">{t.previewLabel}</figcaption>
          <div className="pl-chat">
            <p className="pl-bubble pl-bubble-user">{t.promptExample}</p>
            <p className="pl-bubble pl-bubble-ai">{t.previewAnswer}</p>
          </div>
        </figure>
      </div>
    </section>
  );
}

export function VenueBudgets({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const navigate = useNavigate();
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = new URLSearchParams();
    if (min) q.set("min", min);
    if (max) q.set("max", max);
    navigate(`/${lang}/venues?${q}`);
  }

  return (
    <section className="lg-sec--tight" aria-labelledby="by-budget">
      <div className="lg-wrap">
        <h2 id="by-budget" className="lg-h3">{t.byBudget}</h2>
        <ul className="mt-5 flex flex-wrap gap-2">
          {PLATE_BANDS.map(([id]) => (
            <li key={id}><Link className="lg-chip !min-h-11" to={`/${lang}/venues?plate=${id}`}>{t[`plate_${id}` as PlannerKey]}</Link></li>
          ))}
          <li><Link className="lg-chip !min-h-11" to={`/${lang}/venues?plate=request`}>{t.priceOnRequest}</Link></li>
        </ul>
        <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
          <p className="w-full font-semibold">{t.customRange}</p>
          <label className="lg-field w-40">
            <span className="lg-label">{t.from}</span>
            <input className="lg-input" type="number" inputMode="numeric" min={0} value={min} onChange={(e) => setMin(e.target.value)} />
          </label>
          <label className="lg-field w-40">
            <span className="lg-label">{t.to}</span>
            <input className="lg-input" type="number" inputMode="numeric" min={0} value={max} onChange={(e) => setMax(e.target.value)} />
          </label>
          <button type="submit" className="lg-btn lg-btn--ghost !min-h-[50px]">{t.showVenues}</button>
        </form>
      </div>
    </section>
  );
}

export function PlannerTools({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const base = `/${lang}`;
  const cards: [PlannerKey, PlannerKey, string][] = [
    ["cardVenues", "cardVenuesBody", `${base}/venues`],
    ["cardPrices", "cardPricesBody", `${base}/price-guide`],
    ["cardBudget", "cardBudgetBody", `${base}/my-wedding/budget`],
    ["cardGuests", "cardGuestsBody", `${base}/my-wedding/guests`],
    ["cardTimeline", "cardTimelineBody", `${base}/my-wedding/timeline`],
    ["cardInvites", "cardInvitesBody", `${base}/invitations`],
  ];
  return (
    <>
      <section className="lg-sec--tight lg-sec--blush" aria-labelledby="calc">
        <div className="lg-wrap">
          <h2 id="calc" className="lg-h2 mb-6">{t.calcTitle}</h2>
          <div className="lg-card !bg-white"><CostCalculator lang={lang} /></div>
        </div>
      </section>
      <section className="lg-sec--tight" aria-labelledby="every">
        <div className="lg-wrap">
          <h2 id="every" className="lg-h2 mb-6">{t.everyDetail}</h2>
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(([title, body, to]) => (
              <li key={title}>
                <Link to={to} className="lg-card lg-card--blush lg-lift block h-full">
                  <span className="lg-card-title block">{t[title]}</span>
                  <span className="mt-2 block text-muted">{t[body]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

export function Destinations({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const places: [string, string][] = [
    ["kathmandu", t.valley],
    ...["pokhara", "nagarkot", "dhulikhel", "chitwan", "janakpur", "butwal"].map((c): [string, string] => [c, cityName(c, lang)]),
  ];
  return (
    <section className="lg-sec--tight" aria-labelledby="dest">
      <div className="lg-wrap">
        <h2 id="dest" className="lg-h3">{t.destinations}</h2>
        <ul className="mt-5 flex flex-wrap gap-2" aria-label={d.search.city}>
          {places.map(([slug, name]) => (
            <li key={slug}><Link className="lg-chip !min-h-11" to={`/${lang}/destination-weddings/${slug}`}>{name}</Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
