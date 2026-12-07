/** Administration of the marketplace: listing reports, package moderation, inquiry figures and data quality. */
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useLoad, type State } from "@/components/vendor/VendorPanels";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { vendorText } from "@/i18n/vendor";
import { num, toNeDigits } from "@/lib/format";
import { marketApi, type ListingReport, type ModeratedPackage } from "@/lib/marketApi";
import type { Locale } from "@/lib/types";
import { Card, Empty, Loading } from "./ui";
import { useAction } from "./useAction";
import { categoryName, dateText, filled, money, stampDate } from "./util";

type Props = { lang: Locale; onToast: (m: string) => void };

function Loaded<T>({ lang, state, children }: { lang: Locale; state: State<T>; children: (d: T) => ReactNode }) {
  if (state.status === "loading") return <Loading lang={lang} />;
  if (state.status === "error") return <p className="lg-status" role="alert">{plannerText(lang).failed}</p>;
  return <>{children(state.data)}</>;
}

function ReportRow({ lang, r, act }: { lang: Locale; r: ListingReport; act: (run: () => Promise<unknown>) => void }) {
  const t = plannerText(lang);
  const [resolution, setResolution] = useState(r.resolution);
  const review = (status: ListingReport["status"]) => act(() => marketApi.reviewReport(r.id, status, resolution));
  return (
    <li className="pl-row">
      <div className="pl-row-main text-sm">
        <p className="font-semibold">{t[`mk_r_${r.reason}` as PlannerKey] ?? r.reason}</p>
        <p className="text-muted">{[r.slug, stampDate(r.createdAt, lang), t[`mk_${r.status}` as PlannerKey]].join(" · ")}</p>
        {r.detail && <p className="break-words">{r.detail}</p>}
        {r.contact && <p className="break-words">{t.phone} / {t.email}: {r.contact}</p>}
        <p><Link className="lg-link" to={`/${lang}/v/${r.slug}`}>{t.mk_viewListing}</Link></p>
        <input className="lg-input mt-1" aria-label={`${t.mk_resolution}: ${r.slug}`} placeholder={t.mk_resolution} value={resolution} maxLength={300} onChange={(e) => setResolution(e.target.value)} />
      </div>
      {r.status === "open" ? (
        <>
          <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => review("resolved")}>{t.mk_resolve}</button>
          <button type="button" className="lg-btn lg-btn--text !px-3" onClick={() => review("dismissed")}>{t.mk_dismiss}</button>
        </>
      ) : (
        <button type="button" className="lg-btn lg-btn--text !px-3" onClick={() => review("open")}>{t.mk_reopen}</button>
      )}
    </li>
  );
}

export function Reports({ lang, onToast }: Props) {
  const t = plannerText(lang);
  const [state, , reload] = useLoad(marketApi.reports);
  const act = useAction(lang, onToast, reload);
  return (
    <Card title={t.mk_reports}>
      <Loaded lang={lang} state={state}>
        {(list) => (list.length ? <ul className="pl-rows">{list.map((r) => <ReportRow key={r.id} lang={lang} r={r} act={act} />)}</ul> : <Empty>{t.none}</Empty>)}
      </Loaded>
    </Card>
  );
}

function PackageRow({ lang, k, act }: { lang: Locale; k: ModeratedPackage; act: (run: () => Promise<unknown>) => void }) {
  const t = plannerText(lang);
  const [holding, setHolding] = useState(false);
  const [note, setNote] = useState("");
  return (
    <li className="pl-row">
      <div className="pl-row-main text-sm">
        <p className="font-semibold">
          {k.business}: {k.name} {k.held && <span className="lg-tag">{t.mk_heldTag}</span>}
        </p>
        <p className="text-muted">{[categoryName(k.category, lang), k.price ? money(k.price, lang) : "", k.priceDate ? filled(t.mk_priceDated, { date: dateText(k.priceDate, lang) }, lang) : t.mk_noPriceDate].filter(Boolean).join(" · ")}</p>
        {k.inclusions.length > 0 && <p className="break-words">{k.inclusions.join(", ")}</p>}
        {k.held && <p className="text-err">{k.note}</p>}
        {holding && (
          <form
            className="mt-2 flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              act(() => marketApi.holdPackage(k.userId, k.name, true, note));
            }}
          >
            <input className="lg-input min-w-0 flex-1" aria-label={t.mk_holdReason} placeholder={t.mk_holdReason} value={note} required minLength={3} maxLength={300} autoFocus onChange={(e) => setNote(e.target.value)} />
            <button type="submit" className="lg-btn lg-btn--accent lg-btn--sm !min-h-11">{t.mk_hold}</button>
            <button type="button" className="lg-btn lg-btn--text !px-3" onClick={() => setHolding(false)}>{t.cancel}</button>
          </form>
        )}
      </div>
      {k.held ? (
        <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => act(() => marketApi.holdPackage(k.userId, k.name, false))}>{t.mk_release}</button>
      ) : (
        !holding && <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => setHolding(true)}>{t.mk_hold}</button>
      )}
    </li>
  );
}

export function PackageModeration({ lang, onToast }: Props) {
  const t = plannerText(lang);
  const [state, , reload] = useLoad(marketApi.packages);
  const act = useAction(lang, onToast, reload);
  return (
    <Card title={t.mk_packages}>
      <p className="lg-hint mb-3">{t.mk_packagesNote}</p>
      <Loaded lang={lang} state={state}>
        {(list) => (list.length ? <ul className="pl-rows">{list.map((k) => <PackageRow key={`${k.userId}|${k.name}`} lang={lang} k={k} act={act} />)}</ul> : <Empty>{t.none}</Empty>)}
      </Loaded>
    </Card>
  );
}

function Counts({ title, rows, lang }: { title: string; rows: [string, number][]; lang: Locale }) {
  return (
    <div>
      <h3 className="mb-1 font-semibold">{title}</h3>
      {rows.length ? (
        <dl className="space-y-1 text-sm">
          {rows.map(([k, n]) => (
            <div key={k} className="flex justify-between gap-3">
              <dt className="text-muted">{k}</dt>
              <dd className="tabular-nums">{num(n, lang)}</dd>
            </div>
          ))}
        </dl>
      ) : <p className="text-sm text-muted">{plannerText(lang).none}</p>}
    </div>
  );
}

export function InquiryFigures({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const v = vendorText(lang);
  const [state] = useLoad(marketApi.inquiryStats);
  const month = (m: string) => (lang === "en" ? m : toNeDigits(m));
  return (
    <Card title={t.mk_inquiries}>
      <Loaded lang={lang} state={state}>
        {(s) => (
          <div className="grid gap-4 sm:grid-cols-2">
            <Counts lang={lang} title={t.mk_byStatus} rows={s.byStatus.map((x) => [v[x.status as "new"] ?? x.status, x.n])} />
            <Counts lang={lang} title={t.mk_byCategory} rows={s.byCategory.map((x) => [x.category ? categoryName(x.category, lang) : t.mk_noAccount, x.n])} />
            <div>
              <h3 className="mb-1 font-semibold">{t.mk_byMonth}</h3>
              {s.byMonth.length ? (
                <ul className="space-y-1 text-sm">{s.byMonth.map((x) => <li key={x.month}>{filled(t.mk_monthRow, { month: month(x.month), n: x.n, booked: x.booked }, lang)}</li>)}</ul>
              ) : <p className="text-sm text-muted">{t.none}</p>}
            </div>
            <div>
              <h3 className="mb-1 font-semibold">{t.mk_waiting}</h3>
              {s.waiting.length ? (
                <ul className="space-y-1 text-sm">{s.waiting.map((x) => <li key={x.business}>{filled(t.mk_waitingRow, { business: x.business, n: x.n, date: stampDate(x.oldest, lang) }, lang)}</li>)}</ul>
              ) : <p className="text-sm text-muted">{t.none}</p>}
              {s.undelivered > 0 && <p className="mt-2 text-sm">{filled(t.mk_undelivered, { n: s.undelivered }, lang)}</p>}
            </div>
          </div>
        )}
      </Loaded>
    </Card>
  );
}

export function DataQualityCard({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const [state] = useLoad(marketApi.dataQuality);
  return (
    <Card title={t.mk_quality}>
      <Loaded lang={lang} state={state}>
        {(d) => (
          <div className="space-y-3">
            <p className="text-sm">{filled(t.mk_qualityCount, { n: d.listings.length, total: d.total }, lang)}</p>
            {d.listings.length > 0 && (
              <ul className="pl-rows">
                {d.listings.slice(0, 100).map((l) => (
                  <li key={l.id} className="pl-row">
                    <div className="pl-row-main text-sm">
                      <p className="font-semibold">{l.name}</p>
                      <p className="text-muted">{categoryName(l.category, lang)}</p>
                      <p>{t.missingFields}: {l.problems.map((p) => t[`mk_p_${p}` as PlannerKey]).join(", ")}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div>
              <h3 className="mb-1 font-semibold">{t.mk_duplicates}</h3>
              {d.duplicates.length ? (
                <ul className="space-y-1 text-sm">{d.duplicates.map((x, i) => <li key={i} className="break-words">{x.by === "name" ? t.mk_sameName : t.mk_samePhone}: {x.names.join(", ")}</li>)}</ul>
              ) : <p className="text-sm text-muted">{t.none}</p>}
            </div>
            <div>
              <h3 className="mb-1 font-semibold">{t.mk_expiredPrices}</h3>
              {d.expiredPrices.length ? (
                <ul className="space-y-1 text-sm">{d.expiredPrices.map((x) => <li key={x.id}>{x.title}: {dateText(x.validUntil, lang)}</li>)}</ul>
              ) : <p className="text-sm text-muted">{t.none}</p>}
            </div>
          </div>
        )}
      </Loaded>
    </Card>
  );
}
