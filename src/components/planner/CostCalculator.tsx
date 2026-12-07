/** A quick estimate from the planning allowances; used on the homepage and the price guide. */
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { plannerText } from "@/i18n/planner";
import { loadDraft, saveDraft, withCity } from "@/lib/plannerDraft";
import type { Locale } from "@/lib/types";
import { estimateCost } from "@/planner/finance";
import { label } from "@/planner/labels";
import { PLACES } from "@/planner/places";
import { SERVICE_LEVELS, VENUE_TYPES, type ServiceLevel, type VenueType } from "@/planner/types";
import { Stat } from "./ui";
import { cityName, filled, money, toPaisa } from "./util";

const SERVICES = ["venue_catering", "decoration", "photo_video", "bridal_makeup", "ritual"] as const;

export function CostCalculator({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const navigate = useNavigate();
  const [city, setCity] = useState("kathmandu");
  const [guests, setGuests] = useState("300");
  const [ceremonies, setCeremonies] = useState("2");
  const [budget, setBudget] = useState("");
  const [venueType, setVenueType] = useState<VenueType | "">("");
  const [perPlate, setPerPlate] = useState("");
  const [level, setLevel] = useState<ServiceLevel>("standard");

  const n = Math.min(20_000, Math.max(0, Math.trunc(Number(guests) || 0)));
  const plate = Math.max(0, toPaisa(perPlate) || 0);
  const total = Math.max(0, toPaisa(budget) || 0);
  const estimate = n ? estimateCost({ guests: n, level, perPlate: plate || undefined, mealEvents: Math.min(10, Math.max(1, Math.trunc(Number(ceremonies) || 1))), services: [...SERVICES] }) : null;

  function plan() {
    let draft = loadDraft(lang);
    if (city) draft = withCity(draft, city);
    draft = { ...draft, guests: n, level, budget: total || draft.budget, venueTypes: venueType ? [venueType] : draft.venueTypes };
    saveDraft(draft);
    navigate(`/${lang}/wedding-planner/start`);
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="lg-field">
          <span className="lg-label">{t.city}</span>
          <select className="lg-input" value={city} onChange={(e) => setCity(e.target.value)}>
            {PLACES.map((p) => <option key={p.slug} value={p.slug}>{cityName(p.slug, lang)}</option>)}
          </select>
        </label>
        <label className="lg-field">
          <span className="lg-label">{t.guests}</span>
          <input className="lg-input" type="number" inputMode="numeric" min={0} max={20000} value={guests} onChange={(e) => setGuests(e.target.value)} />
        </label>
        <label className="lg-field">
          <span className="lg-label">{t.ceremonies}</span>
          <input className="lg-input" type="number" inputMode="numeric" min={1} max={10} value={ceremonies} onChange={(e) => setCeremonies(e.target.value)} />
        </label>
        <label className="lg-field">
          <span className="lg-label">{t.budget} ({lang === "en" ? "Rs." : "रु."})</span>
          <input className="lg-input" inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} />
        </label>
        <label className="lg-field">
          <span className="lg-label">{t.venueType}</span>
          <select className="lg-input" value={venueType} onChange={(e) => setVenueType(e.target.value as VenueType | "")}>
            <option value="">{t.any}</option>
            {VENUE_TYPES.map((v) => <option key={v} value={v}>{label("venueType", v, lang)}</option>)}
          </select>
        </label>
        <label className="lg-field">
          <span className="lg-label">{t.perPlate}</span>
          <input className="lg-input" inputMode="numeric" value={perPlate} onChange={(e) => setPerPlate(e.target.value)} />
          <span className="lg-hint">{t.perPlateHint}</span>
        </label>
        <label className="lg-field">
          <span className="lg-label">{t.level}</span>
          <select className="lg-input" value={level} onChange={(e) => setLevel(e.target.value as ServiceLevel)}>
            {SERVICE_LEVELS.map((l) => <option key={l} value={l}>{label("level", l, lang)}</option>)}
          </select>
        </label>
      </div>

      {estimate && (
        <div aria-live="polite" className="space-y-2">
          <div className="pl-grid">
            <Stat label={t.low} value={money(estimate.low, lang)} />
            <Stat label={t.planning} value={money(estimate.plan, lang)} tone="accent" />
            <Stat label={t.high} value={money(estimate.high, lang)} />
          </div>
          <ul className="space-y-1 text-sm">
            {estimate.lines.map((l) => (
              <li key={l.service} className="flex flex-wrap justify-between gap-2"><span>{label("service", l.service, lang)}</span><span className="tabular-nums">{money(l.plan, lang)}</span></li>
            ))}
            <li className="flex flex-wrap justify-between gap-2"><span>{t.contingency}</span><span className="tabular-nums">{money(estimate.contingency, lang)}</span></li>
          </ul>
          {total > 0 && estimate.plan > total && <p className="lg-status">{filled(t.find_over_budget, { amount: money(estimate.plan - total, lang), name: "" }, lang)}</p>}
          <p className="lg-hint">{t.allowanceNote}</p>
        </div>
      )}

      <button type="button" className="lg-btn lg-btn--accent max-w-full !whitespace-normal !py-3 !leading-snug" onClick={plan}>{t.calcCta}</button>
    </div>
  );
}
