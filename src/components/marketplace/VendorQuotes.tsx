/** The vendor's quotations tab: what needs doing, a list to search and sort, and the letterhead details. All figures are counted from their own rows. */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Empty, Field, Loading, Sheet, Stat } from "@/components/planner/ui";
import { errorText, money, toPaisa, toRupees } from "@/components/planner/util";
import { quoteText } from "@/i18n/quotes";
import { OPEN_STATUSES, quoteApi, type QuoteStatus, type VendorDocSettings, type VendorQuote } from "@/lib/quoteApi";
import type { Locale } from "@/lib/types";
import { vendorApi, type Enquiry } from "@/lib/vendorApi";
import { VendorQuoteCard } from "./QuoteCard";
import { QuoteEditor, type EditorEnquiry } from "./QuoteEditor";
import "@/styles/quotes.css";

export const editorEnquiry = (e: Enquiry): EditorEnquiry => ({ id: e.id, name: e.name, eventDate: e.event_date, guests: e.guests });

const FILTERS: QuoteStatus[] = ["draft", "sent", "viewed", "revision_requested", "accepted", "declined", "expired", "withdrawn"];
const PAGE = 10;

export function VendorQuotes({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const t = quoteText(lang);
  const [data, setData] = useState<{ quotes: VendorQuote[]; enquiries: Enquiry[] } | { error: string } | null>(null);
  const [n, setN] = useState(0);
  const reload = useCallback(() => setN((x) => x + 1), []);
  const [filter, setFilter] = useState<QuoteStatus | "">("");
  const [find, setFind] = useState("");
  const [sort, setSort] = useState<"newest" | "highest" | "expiring">("newest");
  const [shown, setShown] = useState(PAGE);
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState<{ enquiry: EditorEnquiry; quote: VendorQuote | null } | null>(null);
  const [settings, setSettings] = useState(false);

  useEffect(() => {
    let live = true;
    Promise.all([quoteApi.vendorList(), vendorApi.enquiries()])
      .then(([quotes, enquiries]) => live && setData({ quotes, enquiries }))
      .catch((e) => live && setData({ error: errorText(e, lang) }));
    return () => {
      live = false;
    };
  }, [n, lang]);

  const list = useMemo(() => {
    if (!data || "error" in data) return [];
    const words = find.trim().toLowerCase();
    return data.quotes
      .filter((q) => !filter || q.status === filter)
      .filter((q) => !words || [q.ref, q.customer?.name, q.quotation.service, q.quotation.eventName, q.quotation.subject].join(" ").toLowerCase().includes(words))
      .sort((a, b) => (sort === "highest" ? b.total - a.total : sort === "expiring" ? (a.validUntil || "9999").localeCompare(b.validUntil || "9999") : b.updatedAt.localeCompare(a.updatedAt)));
  }, [data, filter, find, sort]);

  if (data === null) return <Loading lang={lang} />;
  if ("error" in data) return <p className="lg-status" role="alert">{data.error}</p>;
  const { quotes, enquiries } = data;
  const count = (...s: QuoteStatus[]) => quotes.filter((q) => s.includes(q.status)).length;

  function open(quote: VendorQuote) {
    const e = enquiries.find((x) => x.id === quote.enquiryId);
    setEditing({ quote, enquiry: e ? editorEnquiry(e) : { id: quote.enquiryId, name: quote.customer?.name ?? "", eventDate: quote.customer?.eventDate ?? "", guests: quote.customer?.guests ?? 0 } });
  }

  return (
    <div className="grid gap-4">
      <dl className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(150px,1fr))]">
        <Stat label={t.statDrafts} value={count("draft")} />
        <Stat label={t.statWaiting} value={count(...OPEN_STATUSES.filter((s) => s !== "revision_requested"))} />
        <Stat label={t.statChanges} value={count("revision_requested")} tone={count("revision_requested") ? "accent" : undefined} />
        <Stat label={t.statAccepted} value={money(quotes.filter((q) => q.status === "accepted").reduce((a, q) => a + q.total, 0), lang)} />
      </dl>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="lg-btn lg-btn--accent" onClick={() => setPicking(true)}>+ {t.newQuote}</button>
        <button type="button" className="lg-btn lg-btn--ghost" onClick={() => setSettings(true)}>{t.docTitle}</button>
      </div>

      {quotes.length === 0 ? (
        <Empty>{t.none}</Empty>
      ) : (
        <>
          <div className="pl-form">
            <Field label={t.search}>
              <input className="lg-input" type="search" value={find} onChange={(e) => { setFind(e.target.value); setShown(PAGE); }} />
            </Field>
            <Field label={t.sort}>
              <select className="lg-input" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
                <option value="newest">{t.newest}</option>
                <option value="highest">{t.highest}</option>
                <option value="expiring">{t.expiring}</option>
              </select>
            </Field>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="vd-chip" aria-pressed={!filter} onClick={() => setFilter("")}>{t.all} <span>{quotes.length}</span></button>
            {FILTERS.filter((s) => count(s)).map((s) => (
              <button key={s} type="button" className="vd-chip" aria-pressed={filter === s} onClick={() => { setFilter(s); setShown(PAGE); }}>
                {t[`st_${s}`]} <span>{count(s)}</span>
              </button>
            ))}
          </div>
          {list.length === 0 && <Empty>{t.noMatch}</Empty>}
          <div className="grid gap-3">
            {list.slice(0, shown).map((q) => <VendorQuoteCard key={`${q.id}-${q.updatedAt}-${q.status}`} lang={lang} quote={q} onEdit={() => open(q)} onChanged={reload} onToast={onToast} />)}
          </div>
          {list.length > shown && <button type="button" className="lg-btn lg-btn--ghost justify-self-center" onClick={() => setShown((x) => x + PAGE)}>{t.more}</button>}
        </>
      )}

      {picking && (
        <Sheet title={t.forWhom} lang={lang} onClose={() => setPicking(false)}>
          {enquiries.length === 0 ? (
            <Empty>{t.noEnquiries}</Empty>
          ) : (
            <ul className="pl-rows">
              {enquiries.map((e) => (
                <li key={e.id}>
                  <button type="button" className="pl-row w-full cursor-pointer text-left" onClick={() => { setPicking(false); setEditing({ enquiry: editorEnquiry(e), quote: null }); }}>
                    <span className="pl-row-main">
                      <strong>{e.name}</strong>
                      <span className="block text-sm text-muted">{[e.event_date, e.guests || "", e.message.slice(0, 80)].filter(Boolean).join(" · ")}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Sheet>
      )}
      {editing && (
        <QuoteEditor
          lang={lang}
          enquiry={editing.enquiry}
          quote={editing.quote}
          onToast={onToast}
          onClose={(changed) => {
            setEditing(null);
            if (changed) reload();
          }}
        />
      )}
      {settings && <Letterhead lang={lang} onClose={() => setSettings(false)} onToast={onToast} />}
    </div>
  );
}

/** what fills a new quotation and prints on it */
function Letterhead({ lang, onClose, onToast }: { lang: Locale; onClose: () => void; onToast: (m: string) => void }) {
  const t = quoteText(lang);
  const [loaded, setLoaded] = useState<VendorDocSettings | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    quoteApi.vendorSettings().then((s) => live && setLoaded(s)).catch((e) => live && setError(errorText(e, lang)));
    return () => {
      live = false;
    };
  }, [lang]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const v = (k: string) => String(f.get(k) ?? "");
    setError("");
    try {
      const rows = (loaded?.settings.paymentSteps ?? []).length;
      const steps = Array.from({ length: Math.max(rows + 1, 3) }, (_, i) => ({ label: v(`s_label_${i}`), pct: Number(v(`s_pct_${i}`)) || 0, amount: toPaisa(v(`s_amount_${i}`)) || 0, due: v(`s_due_${i}`) })).filter((s) => s.label.trim());
      await quoteApi.saveVendorSettings({
        intro: v("intro"), phone: v("phone"), email: v("email"), address: v("address"), validityDays: Number(v("validityDays")) || 0, terms: v("terms"), cancellation: v("cancellation"),
        inclusions: v("inclusions"), exclusions: v("exclusions"), paymentSteps: steps, taxMode: v("taxMode"), taxPct: Number(v("taxPct")) || 0, taxLabel: v("taxLabel"),
        representative: v("representative"), representativeRole: v("representativeRole"), legalName: v("legalName"), pan: v("pan"), vat: v("vat"),
      });
      onToast(t.saved);
      onClose();
    } catch (err) {
      setError(errorText(err, lang));
    }
  }

  const s = loaded?.settings ?? {};
  const id = loaded?.pending ?? loaded?.identity ?? {};
  const input = (name: string, label: string, value: string | number | undefined, max = 160) => (
    <Field label={label}>
      <input className="lg-input" name={name} defaultValue={value || ""} maxLength={max} />
    </Field>
  );
  const area = (name: string, label: string, value: string | undefined, max: number) => (
    <Field label={label} wide>
      <textarea className="lg-input" name={name} rows={3} defaultValue={value ?? ""} maxLength={max} />
    </Field>
  );
  const steps = s.paymentSteps ?? [];

  return (
    <Sheet title={t.docTitle} lang={lang} onClose={onClose}>
      {!loaded ? (
        error ? <p className="lg-status" role="alert">{error}</p> : <Loading lang={lang} />
      ) : (
        <form className="pl-form" onSubmit={submit}>
          <p className="lg-hint sm:col-span-2">{t.docIntro}</p>
          <h3 className="vd-h3 sm:col-span-2">{t.docContact}</h3>
          {input("phone", t.phone, s.phone, 30)}
          {input("email", t.email, s.email, 120)}
          {input("address", t.address, s.address)}
          {input("validityDays", t.validityDays, s.validityDays, 3)}
          {input("representative", t.representative, s.representative, 80)}
          {input("representativeRole", t.representativeRole, s.representativeRole, 60)}
          {area("intro", t.intro, s.intro, 600)}

          <h3 className="vd-h3 sm:col-span-2">{t.docIdentity}</h3>
          <p className="lg-hint sm:col-span-2">{loaded.pending ? t.identityPending : t.identityNote}</p>
          {input("legalName", t.legalName, id.legalName, 100)}
          {input("pan", t.pan, id.pan, 30)}
          {input("vat", t.vat, id.vat, 30)}

          <h3 className="vd-h3 sm:col-span-2">{t.sTerms}</h3>
          <Field label={t.taxMode}>
            <select className="lg-input" name="taxMode" defaultValue={s.taxMode || "pending"}>
              <option value="pending">{t.taxPending}</option>
              <option value="none">{t.taxNone}</option>
              <option value="rate">{t.taxRate}</option>
            </select>
          </Field>
          {input("taxLabel", t.taxLabel, s.taxLabel, 30)}
          {input("taxPct", t.taxPct, s.taxPct, 6)}
          {area("inclusions", t.inclusions, s.inclusions, 1500)}
          {area("exclusions", t.exclusions, s.exclusions, 1500)}
          <fieldset className="sm:col-span-2">
            <legend className="lg-label">{t.steps}</legend>
            <p className="lg-hint mb-2">{t.stepsNote}</p>
            {Array.from({ length: Math.max(steps.length + 1, 3) }, (_, i) => (
              <div key={i} className="pl-form mb-3 border-b border-line-2 pb-3">
                {input(`s_label_${i}`, t.stepLabel, steps[i]?.label, 80)}
                {input(`s_due_${i}`, t.stepDue, steps[i]?.due, 80)}
                {input(`s_pct_${i}`, t.stepPct, steps[i]?.pct, 6)}
                {input(`s_amount_${i}`, t.stepAmount, toRupees(steps[i]?.amount), 14)}
              </div>
            ))}
          </fieldset>
          {area("terms", t.terms, s.terms, 2000)}
          {area("cancellation", t.cancellation, s.cancellation, 1500)}
          {error && <p className="lg-status sm:col-span-2" role="alert">{error}</p>}
          <div className="flex justify-end gap-2 sm:col-span-2">
            <button type="submit" className="lg-btn lg-btn--accent">{t.save}</button>
          </div>
        </form>
      )}
    </Sheet>
  );
}
