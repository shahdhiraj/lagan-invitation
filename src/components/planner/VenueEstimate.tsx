/**
 * The venue page's sidebar: date, guests and package give an estimate from the vendor's stated terms, and one tap puts
 * a quotation, availability or visit request into the enquiry form. Nothing is sent until the visitor sends that form.
 */
import { useState } from "react";
import { plannerText } from "@/i18n/planner";
import { num } from "@/lib/format";
import { useKeepVendor } from "@/lib/plannerShortlist";
import type { Locale, Package, Vendor } from "@/lib/types";
import { nepalTodayIso } from "@/planner/generate";
import { packageEstimate } from "@/planner/packages";
import type { EnquiryPrefill } from "../EnquiryForm";
import { DateField } from "./ui";
import { dateText, filled, money } from "./util";

export function VenueEstimate({
  lang, vendor, packages, blocked, onAsk,
}: {
  lang: Locale;
  vendor: Vendor;
  packages: Package[];
  blocked: string[];
  onAsk: (p: EnquiryPrefill) => void;
}) {
  const t = plannerText(lang);
  const keep = useKeepVendor(lang);
  const priced = packages.filter((p) => p.price > 0);
  const [today] = useState(() => nepalTodayIso());
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState(0);
  const [chosen, setChosen] = useState(0);
  const [extras, setExtras] = useState<number[]>([]);
  const [asked, setAsked] = useState(0);
  const [note, setNote] = useState("");

  const pkg = priced[chosen];
  const name = pkg ? (lang === "en" ? pkg.name_en : pkg.name_ne) : "";
  const per = pkg?.price_type === "per_plate" ? "plate" : "package";
  const estimate = pkg ? packageEstimate({ price: pkg.price, per, terms: pkg.terms }, { guests: guests || undefined, date: date || undefined, addOns: extras, today }) : null;
  const taken = date !== "" && blocked.includes(date);

  function ask(message: string) {
    const details = [name, guests ? filled("{n} " + t.guests, { n: guests }, lang) : "", date ? dateText(date, lang) : ""].filter(Boolean).join(", ");
    setAsked(asked + 1);
    onAsk({ n: asked + 1, eventDate: date, guests, message: message.replace("{details}", details ? ` (${details})` : "") });
  }

  async function add() {
    const r = await keep(vendor.slug, vendor.business_name_en);
    setNote(r === "saved" || r === "already" ? t.shortlisted : r === "no_plan" ? t.needPlan : r === "failed" ? t.failed : "");
  }

  const lines: [string, number][] = estimate
    ? [
        [t.bkBase, estimate.base],
        ...(estimate.rental ? ([[t.rental, estimate.rental]] as [string, number][]) : []),
        ...(estimate.addOns ? ([[t.bkExtras, estimate.addOns]] as [string, number][]) : []),
        ...(estimate.serviceCharge ? ([[t.scAmount, estimate.serviceCharge]] as [string, number][]) : []),
        ...(estimate.tax ? ([[t.taxAmount, estimate.tax]] as [string, number][]) : []),
      ]
    : [];

  return (
    <section aria-labelledby="estimate" className="lg-card lg-card--blush">
      <h2 id="estimate" className="lg-h3">{t.bkTitle}</h2>
      <div className="mt-3 grid gap-3">
        <DateField name="estimate-date" lang={lang} label={t.date} onChange={setDate} />
        <label className="lg-field">
          <span className="lg-label">{t.guests}</span>
          <input className="lg-input" type="number" min={0} max={20000} inputMode="numeric" value={guests || ""} onChange={(e) => setGuests(Math.min(20_000, Math.max(0, Math.trunc(Number(e.target.value) || 0))))} />
        </label>
        {priced.length > 0 && (
          <label className="lg-field">
            <span className="lg-label">{t.bkPackage}</span>
            <select className="lg-input" value={chosen} onChange={(e) => { setChosen(Number(e.target.value)); setExtras([]); }}>
              {priced.map((p, i) => <option key={p.id} value={i}>{lang === "en" ? p.name_en : p.name_ne}</option>)}
            </select>
          </label>
        )}
        {!!pkg?.terms?.addOns.length && (
          <fieldset>
            <legend className="lg-label">{t.pkAddOns}</legend>
            {pkg.terms.addOns.map((a, i) => (
              <label key={i} className="pl-check">
                <input type="checkbox" checked={extras.includes(i)} onChange={(e) => setExtras((x) => (e.target.checked ? [...x, i] : x.filter((j) => j !== i)))} />
                <span>{a.name}{a.price ? ` (${money(a.price, lang)})` : ""}</span>
              </label>
            ))}
          </fieldset>
        )}
      </div>

      <div className="mt-3" aria-live="polite">
        {estimate ? (
          <>
            <dl className="space-y-1 text-sm">
              {lines.map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3">
                  <dt className="text-muted">{k}</dt>
                  <dd className="tabular-nums">{money(v, lang)}</dd>
                </div>
              ))}
              <div className="flex justify-between gap-3 border-t border-line-2 pt-2 text-base font-semibold">
                <dt>{t.total}</dt>
                <dd className="tabular-nums text-accent">{money(estimate.total, lang)}</dd>
              </div>
              {estimate.deposit !== null && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">{t.bkDeposit}</dt>
                  <dd className="tabular-nums">{money(estimate.deposit, lang)}</dd>
                </div>
              )}
            </dl>
            {estimate.season && <p className="lg-hint mt-1">{t.bkSeason}</p>}
            {guests > 0 && estimate.guests > guests && <p className="lg-hint mt-1">{filled(t.bkMinimum, { n: num(estimate.guests, lang) }, lang)}</p>}
            {estimate.taxUnknown && <p className="lg-hint mt-1">{t.bkTaxUnknown}</p>}
            {estimate.expired && <p className="mt-1 text-sm text-err">{t.bkExpired}</p>}
            <p className="lg-hint mt-1">{t.bkNote}</p>
          </>
        ) : (
          <p className="lg-hint">{t.bkNeed}</p>
        )}
        {date && <p className={`mt-2 text-sm font-medium ${taken ? "text-err" : ""}`}>{taken ? t.bkTaken : t.notConfirmed}</p>}
      </div>

      <div className="mt-3 grid gap-2">
        <button type="button" className="lg-btn lg-btn--accent" onClick={() => ask(t.msgQuote)}>{t.bkQuote}</button>
        <button type="button" className="lg-btn lg-btn--ghost" onClick={() => ask(t.msgAvailability)}>{t.bkAvailability}</button>
        <button type="button" className="lg-btn lg-btn--ghost" onClick={() => ask(t.msgVisit)}>{t.bkVisit}</button>
        <button type="button" className="lg-btn lg-btn--text" onClick={() => void add()}>{t.bkAdd}</button>
      </div>
      {note && <p className="lg-status mt-3" role="status">{note}</p>}
    </section>
  );
}
