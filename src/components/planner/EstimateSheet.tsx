/**
 * The document a couple saves as a PDF: their estimate, or the same list with the prices left blank for a provider to
 * fill in. This is the only part of the package page that prints.
 */
import { dateText, money } from "@/components/planner/util";
import { lineName, packageText } from "@/i18n/packages";
import { plannerText } from "@/i18n/planner";
import { num } from "@/lib/format";
import type { Locale } from "@/lib/types";
import type { Bill, EstimateDraft } from "@/planner/estimateBill";
import { ceremonyCount, guestCount } from "@/planner/estimateBill";
import { label } from "@/planner/labels";

export type SheetKind = "estimate" | "request";

export function EstimateSheet({ lang, kind, draft, bill, today }: { lang: Locale; kind: SheetKind; draft: EstimateDraft; bill: Bill; today: string }) {
  const t = packageText(lang);
  const request = kind === "request";
  // a provider is not shown the couple's own money-keeping
  const lines = request ? bill.lines.filter((l) => l.kind !== "contingency") : bill.lines;
  const { totals, charges } = bill;
  const facts: [string, string][] = [
    [t.client, draft.client],
    [t.phone, draft.phone],
    [t.date, draft.date ? dateText(draft.date, lang) : ""],
    [t.place, draft.place],
    [t.package, label("package", draft.slug, lang)],
    [plannerText(lang).guests, guestCount(draft) ? num(guestCount(draft), lang) : ""],
    [plannerText(lang).ceremonies, draft.rows.venue_catering.on ? num(ceremonyCount(draft), lang) : ""],
    [t.madeOn, dateText(today, lang)],
  ];
  const sums: [string, number][] = [
    [t.subtotal, totals.subtotal],
    ...(totals.discount ? ([[t.discountLine, -totals.discount]] as [string, number][]) : []),
    ...(totals.serviceCharge ? ([[`${t.serviceCharge} (${charges.serviceChargePct}%)`, totals.serviceCharge]] as [string, number][]) : []),
    ...(totals.tax ? ([[`${t.tax} (${charges.taxPct}%)`, totals.tax]] as [string, number][]) : []),
  ];
  return (
    <article className="pk-sheet" aria-label={request ? t.kindRequest : t.kindEstimate}>
      <div className="pk-sheet-head">
        <p className="pk-brand">Lagan</p>
        <h2>{request ? t.kindRequest : t.kindEstimate}</h2>
      </div>
      <dl className="pk-facts">
        {facts.map(([k, v]) => v && (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {request && <p className="pk-lede">{t.requestBody}</p>}
      {lines.length === 0 ? (
        <p className="pk-lede">{t.empty}</p>
      ) : (
        <table className="pk-table">
          <thead>
            <tr>
              <th scope="col">{t.colItem}</th>
              <th scope="col">{t.colQty}</th>
              <th scope="col">{t.colRate}</th>
              <th scope="col">{t.colAmount}</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.key}>
                <th scope="row">
                  {lineName(l, lang)}
                  {l.note && <span className="pk-small">{l.note}</span>}
                  {!request && l.kind === "service" && l.source !== "none" && <span className="pk-small">{l.source === "own" ? t.ownFigure : t.allowance}</span>}
                </th>
                <td data-label={t.colQty}>{num(l.qty, lang)}</td>
                <td data-label={t.colRate} className={request ? "pk-blank" : undefined}>{request ? "" : l.source === "none" ? "—" : money(l.unitPrice, lang)}</td>
                <td data-label={t.colAmount} className={request ? "pk-blank" : undefined}>{request ? "" : l.source === "none" ? t.toQuote : money(l.amount, lang)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {request ? (
        <dl className="pk-sums">
          {[t.subtotal, t.serviceCharge, t.tax, t.total, t.advanceLine].map((k) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd className="pk-blank" />
            </div>
          ))}
        </dl>
      ) : (
        lines.length > 0 && (
          <dl className="pk-sums">
            {sums.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{money(v, lang)}</dd>
              </div>
            ))}
            <div className="pk-total">
              <dt>{t.total}</dt>
              <dd>{money(totals.total, lang)}</dd>
            </div>
            {charges.deposit > 0 && (
              <>
                <div>
                  <dt>{t.advanceLine}</dt>
                  <dd>{money(charges.deposit, lang)}</dd>
                </div>
                <div>
                  <dt>{t.balance}</dt>
                  <dd>{money(totals.balance, lang)}</dd>
                </div>
              </>
            )}
            {bill.low !== bill.high && (
              <div className="pk-range">
                <dt>{t.range}</dt>
                <dd>{money(bill.low, lang)} – {money(bill.high, lang)}</dd>
              </div>
            )}
          </dl>
        )
      )}
      {draft.notes.trim() && <p className="pk-notes"><strong>{t.notes}:</strong> {draft.notes.trim()}</p>}
      {!request && <p className="pk-disclaimer">{t.disclaimer}</p>}
    </article>
  );
}
