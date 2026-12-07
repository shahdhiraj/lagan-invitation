/**
 * Under one inquiry on the vendor dashboard: the quotations sent for it, and the vendor's own note of payments.
 * A quotation is checked on its printed page before it is issued. Lagan moves no money.
 */
import { useCallback, useEffect, useState } from "react";
import { RecordForm, type FieldDef } from "@/components/planner/RecordManager";
import { coded } from "@/components/planner/sections/shared";
import { Loading, Sheet } from "@/components/planner/ui";
import { dateText, errorText, filled, money } from "@/components/planner/util";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { marketApi, type VendorPayment } from "@/lib/marketApi";
import { quoteApi, type VendorQuote } from "@/lib/quoteApi";
import { quoteText } from "@/i18n/quotes";
import type { Locale } from "@/lib/types";
import type { Enquiry } from "@/lib/vendorApi";
import { nepalTodayIso } from "@/planner/generate";
import { PAYMENT_METHODS } from "@/planner/schema";
import { VendorQuoteCard } from "./QuoteCard";
import { QuoteEditor } from "./QuoteEditor";
import { editorEnquiry } from "./VendorQuotes";

type Props = { lang: Locale; enquiry: Enquiry; onToast: (m: string) => void; onSent: () => void };

export function EnquiryMoney({ lang, enquiry, onToast, onSent }: Props) {
  const t = plannerText(lang);
  const [loaded, setLoaded] = useState<{ quotes: VendorQuote[]; payments: VendorPayment[] } | "error" | null>(null);
  const [editing, setEditing] = useState<{ quote: VendorQuote | null } | null>(null);
  const [paying, setPaying] = useState(false);
  const [n, setN] = useState(0);
  const reload = useCallback(() => setN((x) => x + 1), []);

  useEffect(() => {
    let live = true;
    Promise.all([quoteApi.vendorList(), marketApi.vendorPayments()])
      .then(([quotes, payments]) => live && setLoaded({ quotes, payments }))
      .catch(() => live && setLoaded("error"));
    return () => {
      live = false;
    };
  }, [n]);

  const paymentFields: FieldDef[] = [
    { name: "amount", label: t.amount, type: "money", required: true },
    { name: "method", label: t.method, type: "select", options: coded(lang, "pm_", PAYMENT_METHODS) },
    { name: "date", label: t.date, type: "date" },
    { name: "note", label: t.notes, type: "textarea" },
  ];

  async function change(run: () => Promise<unknown>) {
    try {
      await run();
      reload();
    } catch (e) {
      onToast(errorText(e, lang));
    }
  }

  if (loaded === null) return <Loading lang={lang} />;
  if (loaded === "error") return <p className="lg-status" role="alert">{t.failed}</p>;
  const quotes = loaded.quotes.filter((q) => q.enquiryId === enquiry.id);
  const payments = loaded.payments.filter((p) => p.enquiryId === enquiry.id);
  const paid = payments.reduce((sum, p) => sum + p.amount, 0);

  return (
    <>
      <section className="mt-5 border-t border-line-2 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="vd-h3">{t.mk_quotes}</h3>
          <button type="button" className="lg-btn lg-btn--accent lg-btn--sm !min-h-11" onClick={() => setEditing({ quote: null })}>
            + {quoteText(lang).newQuote}
          </button>
        </div>
        {quotes.length === 0 && <p className="vd-sub">{t.mk_noQuotes}</p>}
        <div className="mt-2 grid gap-2">
          {quotes.map((q) => (
            <VendorQuoteCard
              key={`${q.id}-${q.updatedAt}-${q.status}`}
              lang={lang}
              quote={q}
              onEdit={() => setEditing({ quote: q })}
              onChanged={() => {
                reload();
                onSent();
              }}
              onToast={onToast}
            />
          ))}
        </div>
      </section>

      <section className="mt-5 border-t border-line-2 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="vd-h3">{t.mk_vpayments}</h3>
          <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => setPaying(true)}>
            + {t.mk_recordPayment}
          </button>
        </div>
        <p className="vd-sub">{t.mk_vpaymentsNote}</p>
        {payments.length === 0 ? (
          <p className="vd-sub">{t.mk_noPayments}</p>
        ) : (
          <>
            <ul className="pl-rows mt-2">
              {payments.map((p) => (
                <li key={p.id} className="pl-row">
                  <div className="pl-row-main text-sm">
                    <p className="font-semibold tabular-nums">{money(p.amount, lang)}</p>
                    <p className="text-muted">{[dateText(p.date, lang), t[`pm_${p.method}` as PlannerKey], p.note].filter(Boolean).join(" · ")}</p>
                  </div>
                  <button type="button" className="lg-btn lg-btn--text !px-3" onClick={() => window.confirm(t.confirmRemove) && void change(() => marketApi.removePayment(p.id))}>
                    {t.remove}
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 font-semibold">{filled(t.mk_paidTotal, { amount: money(paid, lang) }, lang)}</p>
          </>
        )}
      </section>

      {editing && (
        <QuoteEditor
          lang={lang}
          enquiry={editorEnquiry(enquiry)}
          quote={editing.quote}
          onToast={onToast}
          onClose={(changed) => {
            setEditing(null);
            if (changed) {
              reload();
              onSent();
            }
          }}
        />
      )}
      {paying && (
        <Sheet title={t.mk_recordPayment} lang={lang} onClose={() => setPaying(false)}>
          <RecordForm
            lang={lang}
            fields={paymentFields}
            initial={{ method: "cash", date: nepalTodayIso() }}
            onCancel={() => setPaying(false)}
            onSubmit={async (d) => {
              await marketApi.addPayment({ enquiryId: enquiry.id, amount: d.amount as number, method: d.method as string, date: d.date as string, note: d.note as string });
              setPaying(false);
              onToast(t.saved);
              reload();
            }}
          />
        </Sheet>
      )}
    </>
  );
}
