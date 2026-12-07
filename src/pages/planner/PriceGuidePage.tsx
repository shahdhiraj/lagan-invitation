/** /price-guide: published price records, the planning allowances and a calculator. Nothing is averaged or trended. */
import { useState } from "react";
import { Link } from "react-router-dom";
import { CostCalculator } from "@/components/planner/CostCalculator";
import { Card, Loading } from "@/components/planner/ui";
import { cityName, dateText, filled, money, stampDate } from "@/components/planner/util";
import { getDict } from "@/i18n";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { priceRecords } from "@/lib/plannerApi";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { ALLOWANCES, CATERING_BANDS } from "@/planner/data";
import { label } from "@/planner/labels";
import { SERVICE_LEVELS } from "@/planner/types";

export function PriceGuidePage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const [service, setService] = useState("");
  const [city, setCity] = useState("");
  const records = useAsyncData(() => priceRecords(), []);
  useDocumentMeta({ title: `${t.navPrices} · ${d.brand.name}`, description: t.pricesBody, lang });

  const all = records.status === "ready" ? records.data : [];
  const services = [...new Set(all.map((r) => r.service))];
  const cities = [...new Set(all.map((r) => r.city))];
  const shown = all.filter((r) => (!service || r.service === service) && (!city || r.city === city));
  const range = (min: number, max: number, open?: boolean) => (max > min ? `${money(min, lang)} – ${money(max, lang)}${open ? "+" : ""}` : money(min, lang));

  return (
    <div className="lg-wrap lg-sec--tight space-y-6">
      <header>
        <h1 className="lg-h1">{t.pricesTitle}</h1>
        <p className="lg-lede mt-2">{t.pricesBody}</p>
        <p className="mt-3 flex flex-wrap gap-2">
          <a className="lg-chip !min-h-11" href="#calculator">{t.calcTitle}</a>
          <a className="lg-chip !min-h-11" href="#allowances">{t.allowances}</a>
          <Link className="lg-chip !min-h-11" to={`/${lang}/venues`}>{t.exploreVenues}</Link>
          <Link className="lg-chip !min-h-11" to={`/${lang}/wedding-packages`}>{t.packagesTitle}</Link>
        </p>
      </header>

      <Card title={t.recorded}>
        {records.status === "loading" ? (
          <Loading lang={lang} />
        ) : !all.length ? (
          <p className="lg-hint">{t.noRecords}</p>
        ) : (
          <>
            <div className="mb-3 grid gap-3 sm:grid-cols-2">
              <label className="lg-field">
                <span className="lg-label">{t.service}</span>
                <select className="lg-input" value={service} onChange={(e) => setService(e.target.value)}>
                  <option value="">{t.all}</option>
                  {services.map((s) => <option key={s} value={s}>{label("service", s, lang)}</option>)}
                </select>
              </label>
              <label className="lg-field">
                <span className="lg-label">{t.city}</span>
                <select className="lg-input" value={city} onChange={(e) => setCity(e.target.value)}>
                  <option value="">{t.all}</option>
                  {cities.map((c) => <option key={c} value={c}>{cityName(c, lang)}</option>)}
                </select>
              </label>
            </div>
            {!shown.length && <p className="lg-hint">{t.noRecords}</p>}
            <ul className="pl-rows">
              {shown.map((r) => (
                <li key={r.id} className="pl-row">
                  <div className="pl-row-main text-sm">
                    <p className="font-semibold">{r.title}</p>
                    <p className="text-muted">{[label("service", r.service, lang), cityName(r.city, lang), r.guests ? `${filled("{n}", { n: r.guests }, lang)} ${t.guests}` : "", r.level ? label("level", r.level, lang) : ""].filter(Boolean).join(" · ")}</p>
                    {r.inclusions && <p>{t.inclusions}: {r.inclusions}</p>}
                    {r.exclusions && <p>{t.exclusions}: {r.exclusions}</p>}
                    <p className="text-muted">
                      {r.status === "vendor_confirmed" ? t.byVendor : t.bySource} · {t[`tax_${r.taxStatus || "unknown"}` as PlannerKey] ?? t.tax_unknown} · {t.updated}: {stampDate(r.updatedAt, lang)}
                      {r.validUntil ? ` · ${t.validUntil}: ${dateText(r.validUntil, lang)}` : ""}
                    </p>
                    {r.sourceName && (
                      <p>
                        {t.source}: {/^https?:\/\//.test(r.sourceUrl) ? <a className="lg-link" href={r.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">{r.sourceName}</a> : r.sourceName}
                      </p>
                    )}
                    {r.vendorSlug && <p><Link className="lg-link" to={`/${lang}/v/${r.vendorSlug}`}>{t.view}</Link></p>}
                  </div>
                  <p className="text-right font-semibold tabular-nums">
                    {range(r.min, r.max)}
                    <span className="block text-sm font-normal text-muted">{label("unit", r.unit, lang)}</span>
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <Card title={t.allowances} id="allowances">
        <p className="lg-hint mb-3">{t.allowancesBody} {t.allowanceNote}</p>
        <ul className="pl-rows">
          {SERVICE_LEVELS.map((l) => (
            <li key={l} className="pl-row">
              <span className="pl-row-main">{label("category", "catering", lang)} · {label("level", l, lang)}</span>
              <span className="text-right tabular-nums">{range(CATERING_BANDS[l].min, CATERING_BANDS[l].max)} <span className="text-muted">{label("unit", "per_plate", lang)}</span></span>
            </li>
          ))}
          {ALLOWANCES.map((a) => (
            <li key={a.key} className="pl-row">
              <span className="pl-row-main">{label("allowance", a.key, lang)}</span>
              <span className="text-right tabular-nums">{range(a.min, a.max, a.open)} <span className="text-muted">{label("unit", a.unit, lang)}</span></span>
            </li>
          ))}
        </ul>
      </Card>

      <Card title={t.calcTitle} id="calculator">
        <CostCalculator lang={lang} />
      </Card>
    </div>
  );
}
