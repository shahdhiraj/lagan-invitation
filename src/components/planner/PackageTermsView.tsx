/** What a vendor states about a package, on the public listing. Amounts are paisa. */
import { plannerText } from "@/i18n/planner";
import { num } from "@/lib/format";
import type { Locale } from "@/lib/types";
import type { PackageTerms } from "@/planner/packages";
import { dateText, filled, money } from "./util";

export function PackageTermsView({ terms, lang }: { terms: PackageTerms; lang: Locale }) {
  const t = plannerText(lang);
  const yn = (v: boolean | null) => (v === null ? t.pkNotStated : v ? t.yes : t.no);
  const tax = terms.taxStatus === "included" ? t.tax_included : terms.taxStatus === "excluded" ? `${t.tax_excluded}${terms.taxPct ? ` (${num(terms.taxPct, lang)}%)` : ""}` : t.tax_unknown;
  const rows: [string, string][] = [
    ...(terms.hallRental ? ([[t.rental, money(terms.hallRental, lang)]] as [string, string][]) : []),
    ...(terms.serviceChargePct ? ([[t.serviceCharge, `${num(terms.serviceChargePct, lang)}%`]] as [string, string][]) : []),
    [t.taxStatus, tax],
    [t.pkDecoration, yn(terms.decoration)],
    [t.pkStage, yn(terms.stage)],
    ...(terms.validUntil ? ([[t.validUntil, dateText(terms.validUntil, lang)]] as [string, string][]) : []),
  ];
  return (
    <div className="mt-3 border-t border-line-2 pt-3 text-sm">
      <dl className="space-y-1">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-muted">{k}</dt>
            <dd className="text-right font-medium">{v}</dd>
          </div>
        ))}
      </dl>
      {terms.seasons.map((s, i) => (
        <p key={i} className="mt-1">{dateText(s.from, lang)} – {dateText(s.to, lang)}: <strong>{money(s.price, lang)}</strong></p>
      ))}
      {terms.addOns.length > 0 && <p className="mt-2"><span className="font-medium">{t.pkAddOns}:</span> {terms.addOns.map((a) => (a.price ? `${a.name} (${money(a.price, lang)})` : a.name)).join(", ")}</p>}
      {terms.exclusions.length > 0 && <p className="mt-2"><span className="font-medium">{t.pkNotIncluded}:</span> {terms.exclusions.join(", ")}</p>}
      {terms.cancellation && <p className="mt-2 whitespace-pre-wrap break-words"><span className="font-medium">{t.cancellation}:</span> {terms.cancellation}</p>}
      {terms.priceDate && <p className="mt-2 text-muted">{filled(t.pkPriceDate, { date: dateText(terms.priceDate, lang) }, lang)}</p>}
    </div>
  );
}
