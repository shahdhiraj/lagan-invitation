/** The vendor's own package terms, edited with the rest of the listing. Amounts here are rupees, as the package price is. */
import { plannerText, type PlannerKey } from "@/i18n/planner";
import type { Locale } from "@/lib/types";
import type { AddOn, PackageTerms, Season } from "@/planner/packages";
import { dateText, filled } from "@/components/planner/util";

const EMPTY: PackageTerms = {
  per: "package", minGuests: 0, hallRental: 0, serviceChargePct: 0, taxStatus: "unknown", taxPct: 0, advancePct: null,
  decoration: null, stage: null, exclusions: [], cancellation: "", validUntil: "", seasons: [], addOns: [], priceDate: "",
};

const yesNo = (v: string) => (v === "" ? null : v === "yes");

export function PackageTermsFields({ lang, terms, onChange }: { lang: Locale; terms?: PackageTerms; onChange: (t: PackageTerms | undefined) => void }) {
  const t = plannerText(lang);
  if (!terms)
    return (
      <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm" onClick={() => onChange(EMPTY)}>
        {t.pkAddTerms}
      </button>
    );

  const set = (patch: Partial<PackageTerms>) => onChange({ ...terms, ...patch });
  const season = (i: number, patch: Partial<Season>) => set({ seasons: terms.seasons.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const extra = (i: number, patch: Partial<AddOn>) => set({ addOns: terms.addOns.map((s, j) => (j === i ? { ...s, ...patch } : s)) });

  const num = (label: string, value: number, apply: (n: number) => void, step = "1") => (
    <label className="acc-field">
      <span>{label}</span>
      <input className="acc-input" type="number" min={0} step={step} inputMode="decimal" value={value || ""} onChange={(e) => apply(Math.max(0, Number(e.target.value) || 0))} />
    </label>
  );
  const date = (label: string, value: string, apply: (s: string) => void) => (
    <label className="acc-field">
      <span>{label}</span>
      <input className="acc-input" type="date" value={value} onChange={(e) => apply(e.target.value)} />
      {value && <small className="auth-hint">{dateText(value, lang)}</small>}
    </label>
  );
  const tri = (label: string, value: boolean | null, apply: (v: boolean | null) => void) => (
    <label className="acc-field">
      <span>{label}</span>
      <select className="acc-input" value={value === null ? "" : value ? "yes" : "no"} onChange={(e) => apply(yesNo(e.target.value))}>
        <option value="">{t.unanswered}</option>
        <option value="yes">{t.yes}</option>
        <option value="no">{t.no}</option>
      </select>
    </label>
  );

  return (
    <details open className="vd-terms">
      <summary className="flex min-h-11 cursor-pointer items-center font-semibold">{t.pkTerms}</summary>
      <p className="auth-hint mb-2">
        {t.pkTermsHint} {terms.priceDate && filled(t.pkPriceDate, { date: dateText(terms.priceDate, lang) }, lang)}
      </p>
      <div className="auth-row auth-row-2">
        <label className="acc-field">
          <span>{t.pkPer}</span>
          <select className="acc-input" value={terms.per} onChange={(e) => set({ per: e.target.value as PackageTerms["per"] })}>
            <option value="package">{t.pkPerPackage}</option>
            <option value="plate">{t.pkPerPlate}</option>
          </select>
        </label>
        {num(t.pkMinGuests, terms.minGuests, (n) => set({ minGuests: Math.trunc(n) }))}
        {num(t.rental, terms.hallRental, (n) => set({ hallRental: Math.trunc(n) }))}
        {num(t.serviceCharge, terms.serviceChargePct, (n) => set({ serviceChargePct: Math.min(100, n) }), "0.01")}
        <label className="acc-field">
          <span>{t.taxStatus}</span>
          <select className="acc-input" value={terms.taxStatus} onChange={(e) => set({ taxStatus: e.target.value as PackageTerms["taxStatus"] })}>
            {(["unknown", "included", "excluded"] as const).map((s) => (
              <option key={s} value={s}>{t[`tax_${s}` as PlannerKey]}</option>
            ))}
          </select>
        </label>
        {terms.taxStatus === "excluded" && num(t.taxPct, terms.taxPct, (n) => set({ taxPct: Math.min(100, n) }), "0.01")}
        <label className="acc-field">
          <span>{t.pkAdvance}</span>
          <input className="acc-input" type="number" min={0} max={100} inputMode="numeric" value={terms.advancePct ?? ""} onChange={(e) => set({ advancePct: e.target.value === "" ? null : Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
        </label>
        {date(t.validUntil, terms.validUntil, (v) => set({ validUntil: v }))}
        {tri(t.pkDecoration, terms.decoration, (v) => set({ decoration: v }))}
        {tri(t.pkStage, terms.stage, (v) => set({ stage: v }))}
      </div>
      <label className="acc-field">
        <span>{t.pkExclusions}</span>
        <textarea className="acc-input vd-ta" rows={3} value={terms.exclusions.join("\n")} onChange={(e) => set({ exclusions: e.target.value.split("\n").slice(0, 12) })} />
      </label>
      <label className="acc-field">
        <span>{t.cancellation}</span>
        <textarea className="acc-input vd-ta" rows={2} maxLength={500} value={terms.cancellation} onChange={(e) => set({ cancellation: e.target.value })} />
      </label>

      <fieldset className="mt-3">
        <legend className="font-semibold">{t.pkSeasons}</legend>
        {terms.seasons.map((s, i) => (
          <div key={i} className="auth-row auth-row-2">
            {date(t.pkFrom, s.from, (v) => season(i, { from: v }))}
            {date(t.pkTo, s.to, (v) => season(i, { to: v }))}
            {num(t.pkSeasonPrice, s.price, (n) => season(i, { price: Math.trunc(n) }))}
            <button type="button" className="vd-link-danger self-end" onClick={() => set({ seasons: terms.seasons.filter((_, j) => j !== i) })}>{t.remove}</button>
          </div>
        ))}
        {terms.seasons.length < 8 && (
          <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm mt-1" onClick={() => set({ seasons: [...terms.seasons, { from: "", to: "", price: 0 }] })}>+ {t.pkAddSeason}</button>
        )}
      </fieldset>

      <fieldset className="mt-3">
        <legend className="font-semibold">{t.pkAddOns}</legend>
        {terms.addOns.map((a, i) => (
          <div key={i} className="auth-row auth-row-2">
            <label className="acc-field">
              <span>{t.pkAddOnName}</span>
              <input className="acc-input" maxLength={60} value={a.name} onChange={(e) => extra(i, { name: e.target.value })} />
            </label>
            {num(t.pkExtraPrice, a.price, (n) => extra(i, { price: Math.trunc(n) }))}
            <button type="button" className="vd-link-danger self-end" onClick={() => set({ addOns: terms.addOns.filter((_, j) => j !== i) })}>{t.remove}</button>
          </div>
        ))}
        {terms.addOns.length < 20 && (
          <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm mt-1" onClick={() => set({ addOns: [...terms.addOns, { name: "", price: 0 }] })}>+ {t.pkAddAddOn}</button>
        )}
      </fieldset>

      <button type="button" className="vd-link-danger mt-3" onClick={() => onChange(undefined)}>{t.pkClearTerms}</button>
    </details>
  );
}
