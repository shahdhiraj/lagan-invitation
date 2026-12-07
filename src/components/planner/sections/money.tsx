/** Budget, expenses and payments, quotations, bookings. Every total comes from planner/finance. */
import { useEffect, useState, type FormEvent } from "react";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { num } from "@/lib/format";
import { aiApi, weddingApi, type QuotationReading } from "@/lib/plannerApi";
import { budgetFindings, budgetSummary, lineAmount, netPaid, quotationTotals } from "@/planner/finance";
import { ClientQuotes } from "@/components/client/ClientQuotes";
import { quoteText } from "@/i18n/quotes";
import { quoteApi, type VendorQuote } from "@/lib/quoteApi";
import { label } from "@/planner/labels";
import { canEditWedding } from "@/planner/permissions";
import type { WeddingDocument } from "@/planner/documents";
import { BOOKING_STATUSES, CONTRIBUTORS, PAYMENT_METHODS, PAYMENT_STATUSES, QUOTE_STATUSES } from "@/planner/schema";
import { BUDGET_CATEGORIES, type Booking, type Expense, type Payment, type Quotation } from "@/planner/types";
import { CommentButton } from "../Comments";
import { FileList, FilesButton } from "../Files";
import { RecordForm, RecordManager, type FieldDef } from "../RecordManager";
import { Bars, Card, Empty, Sheet, Stat } from "../ui";
import { can, coded, labelled, type SectionProps } from "./shared";
import { money, dateText, filled, toPaisa, toRupees, errorText, findingText } from "../util";

const summaryOf = (p: SectionProps) => budgetSummary(p.wedding.answers.budget, p.items.expense, p.items.payment, p.wedding.allocation);

export function Budget(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const s = summaryOf(p);
  const [cut, setCut] = useState(0);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const findings = budgetFindings(s, cut);
  const allocated = Object.values(p.wedding.allocation).reduce((a, b) => a + b, 0);
  const eventName = (id: string) => p.items.event.find((e) => e.id === id)?.name ?? t.noEvent;

  async function saveSplit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const allocation: Record<string, number> = {};
    for (const c of BUDGET_CATEGORIES) {
      const v = String(data.get(c) ?? "").trim();
      if (v) allocation[c] = toPaisa(v);
    }
    try {
      await weddingApi.update(p.bench.wid, { answers: { budget: toPaisa(String(data.get("budget") ?? "")) }, allocation });
      await p.bench.reload();
      setEditing(false);
      p.bench.toast(t.saved);
    } catch (err) {
      setError(errorText(err, lang));
    }
  }

  return (
    <div className="space-y-4">
      <div className="pl-grid">
        <Stat label={t.budget} value={money(s.budget, lang)} />
        <Stat label={t.projected} value={money(s.projected, lang)} tone="accent" />
        <Stat label={t.confirmed} value={money(s.confirmed, lang)} />
        <Stat label={t.paid} value={money(s.paid, lang)} />
        <Stat label={t.outstanding} value={money(s.outstanding, lang)} />
        <Stat label={s.remaining < 0 ? t.overBy : t.remaining} value={money(Math.abs(s.remaining), lang)} tone={s.remaining < 0 ? "err" : undefined} />
      </div>

      <div className="pl-two">
        <Card
          title={t.allocation}
          aside={canEditWedding(p.role) && <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm no-print !min-h-11" onClick={() => setEditing(true)}>{t.editSplit}</button>}
        >
          <p className="lg-hint mb-3">{t.actual} / {t.planned} · {t.unallocated}: {money(s.budget - allocated, lang)}</p>
          {s.byCategory.length ? (
            <Bars lang={lang} rows={s.byCategory.map((c) => ({ label: label("category", c.category, lang), value: c.projected, against: c.planned || undefined }))} />
          ) : (
            <Empty>{t.empty}</Empty>
          )}
        </Card>

        <Card title={t.review}>
          <label className="lg-field mb-3 max-w-[16rem]">
            <span className="lg-label">{t.cutBy}</span>
            <input className="lg-input" type="number" min={0} max={50} inputMode="numeric" value={cut || ""} onChange={(e) => setCut(Math.min(50, Math.max(0, Number(e.target.value) || 0)))} />
          </label>
          {findings.length ? <ul className="list-disc space-y-1.5 pl-5 text-sm">{findings.map((f, i) => <li key={i}>{findingText(f, lang)}</li>)}</ul> : <p className="text-sm">{t.looksFine}</p>}
        </Card>

        <Card title={t.byEvent}>
          {s.byEvent.length ? <Bars lang={lang} rows={s.byEvent.map((x) => ({ label: eventName(x.eventId), value: x.projected }))} /> : <Empty>{t.empty}</Empty>}
        </Card>

        <Card title={t.byContributor}>
          {s.byContributor.length ? <Bars lang={lang} rows={s.byContributor.map((x) => ({ label: t[`co_${x.contributor}` as PlannerKey] ?? x.contributor, value: x.projected }))} /> : <Empty>{t.empty}</Empty>}
        </Card>

        <Card title={t.upcomingPay}>
          {s.upcoming.length ? (
            <ul className="space-y-1.5 text-sm">
              {s.upcoming.map((u) => (
                <li key={u.expense.id} className="flex flex-wrap justify-between gap-2">
                  <span>{u.expense.title} <span className="text-muted">{dateText(u.expense.deadline, lang)}</span></span>
                  <span className="font-semibold tabular-nums">{money(u.outstanding, lang)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>{t.nothingDue}</Empty>
          )}
        </Card>
      </div>

      {editing && (
        <Sheet title={t.editSplit} lang={lang} onClose={() => setEditing(false)}>
          <form onSubmit={saveSplit} className="pl-form">
            <label className="lg-field sm:col-span-2">
              <span className="lg-label">{t.budgetFinal}</span>
              <input className="lg-input" name="budget" inputMode="decimal" defaultValue={toRupees(s.budget)} />
            </label>
            {BUDGET_CATEGORIES.map((c) => (
              <label key={c} className="lg-field">
                <span className="lg-label">{label("category", c, lang)}</span>
                <input className="lg-input" name={c} inputMode="decimal" defaultValue={toRupees(p.wedding.allocation[c])} />
              </label>
            ))}
            {error && <p className="lg-status sm:col-span-2" role="alert">{error}</p>}
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button type="button" className="lg-btn lg-btn--ghost" onClick={() => setEditing(false)}>{t.cancel}</button>
              <button type="submit" className="lg-btn lg-btn--accent">{t.save}</button>
            </div>
          </form>
        </Sheet>
      )}
    </div>
  );
}

export function Expenses(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const s = summaryOf(p);
  const [paying, setPaying] = useState<Expense | null>(null);
  const [category, setCategory] = useState("");
  const lines = new Map(s.lines.map((l) => [l.expense.id, l]));
  const titleOf = (id: string) => p.items.expense.find((e) => e.id === id)?.title ?? "";
  const eventOptions: [string, string][] = [["", t.noEvent], ...p.items.event.map((e): [string, string] => [e.id, e.name])];

  const fields: FieldDef[] = [
    { name: "title", label: t.title, required: true, wide: true },
    { name: "category", label: t.category, type: "select", options: labelled(lang, "category", BUDGET_CATEGORIES) },
    { name: "eventId", label: t.event, type: "select", options: eventOptions },
    { name: "vendor", label: t.vendor },
    { name: "contributor", label: t.contributor, type: "select", options: coded(lang, "co_", CONTRIBUTORS) },
    { name: "estimated", label: t.estimated, type: "money" },
    { name: "quoted", label: t.quoted, type: "money" },
    { name: "confirmed", label: t.agreed, type: "money?", hint: t.agreedHint },
    { name: "method", label: t.method, type: "select", options: [["", t.notSet], ...coded(lang, "pm_", PAYMENT_METHODS)] },
    { name: "deadline", label: t.deadline, type: "date" },
    { name: "includedIn", label: t.includedIn, type: "select", options: [["", t.none], ...p.items.expense.map((e): [string, string] => [e.id, e.title])] },
    { name: "receipt", label: t.receipt },
    { name: "cancelled", label: t.cancelled, type: "check" },
    { name: "notes", label: t.notes, type: "textarea" },
  ];
  const payFields: FieldDef[] = [
    { name: "amount", label: t.amount, type: "money", required: true },
    { name: "method", label: t.method, type: "select", options: coded(lang, "pm_", PAYMENT_METHODS) },
    { name: "status", label: t.paymentStatus, type: "select", options: coded(lang, "ps_", PAYMENT_STATUSES) },
    { name: "refunded", label: t.refunded, type: "money" },
    { name: "date", label: t.date, type: "date" },
    { name: "reference", label: t.reference },
    { name: "notes", label: t.notes },
  ];

  const shown = category ? p.items.expense.filter((e) => e.category === category) : p.items.expense;

  return (
    <div className="space-y-4">
      <div className="pl-grid">
        <Stat label={t.projected} value={money(s.projected, lang)} tone="accent" />
        <Stat label={t.paid} value={money(s.paid, lang)} />
        <Stat label={t.outstanding} value={money(s.outstanding, lang)} />
      </div>
      <label className="no-print block max-w-[18rem]">
        <span className="sr-only">{t.category}</span>
        <select className="lg-input" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">{t.category}: {t.all}</option>
          {BUDGET_CATEGORIES.map((c) => <option key={c} value={c}>{label("category", c, lang)}</option>)}
        </select>
      </label>
      <RecordManager<Expense>
        bench={p.bench}
        kind="expense"
        items={shown}
        fields={fields}
        canWrite={can(p, "expense")}
        addLabel={t.addExpense}
        row={(e) => {
          const l = lines.get(e.id);
          return {
            title: (
              <>
                {e.title} {e.cancelled && <span className="lg-tag lg-tag--ink">{t.cancelled}</span>}
                {l && !l.counted && !e.cancelled && <span className="lg-tag lg-tag--ink">{t.includedIn}: {titleOf(e.includedIn)}</span>}
              </>
            ),
            meta: [label("category", e.category, lang), e.vendor, e.deadline && `${t.deadline}: ${dateText(e.deadline, lang)}`, l?.paid ? `${t.paid}: ${money(l.paid, lang)}` : "", l?.outstanding ? `${t.outstanding}: ${money(l.outstanding, lang)}` : ""].filter(Boolean).join(" · "),
            aside: <>{money(e.confirmed ?? (e.estimated || e.quoted), lang)}<br /><span className="text-xs font-normal text-muted">{e.confirmed !== null ? t.confirmed : t.estimate}</span></>,
          };
        }}
        actions={(e) => (
          <>
            {can(p, "payment") && <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => setPaying(e)}>{t.addPayment}</button>}
            <FilesButton p={p} kind="expense" itemId={e.id} title={e.title} />
            <CommentButton p={p} itemId={e.id} title={e.title} />
          </>
        )}
      />

      <Card title={t.payments}>
        <p className="lg-hint mb-3">{t.payNote}</p>
        <RecordManager<Payment>
          bench={p.bench}
          kind="payment"
          items={p.items.payment}
          fields={[{ name: "expenseId", label: t.title, type: "select", options: p.items.expense.map((e): [string, string] => [e.id, e.title]), required: true }, ...payFields]}
          canWrite={can(p, "payment") && p.items.expense.length > 0}
          addLabel={t.addPayment}
          defaults={{ status: "successful" }}
          row={(x) => ({
            title: titleOf(x.expenseId) || t.unknown,
            meta: [t[`ps_${x.status}` as PlannerKey], t[`pm_${x.method}` as PlannerKey], dateText(x.date, lang), x.reference].filter(Boolean).join(" · "),
            aside: <>{money(x.amount, lang)}{netPaid(x) !== x.amount && <><br /><span className="text-xs font-normal text-muted">{t.paid}: {money(netPaid(x), lang)}</span></>}</>,
          })}
        />
      </Card>

      {paying && (
        <Sheet title={`${t.addPayment}: ${paying.title}`} lang={lang} onClose={() => setPaying(null)}>
          <RecordForm
            fields={payFields}
            initial={{ status: "successful", amount: lines.get(paying.id)?.outstanding || 0 }}
            lang={lang}
            onCancel={() => setPaying(null)}
            onSubmit={async (data) => {
              await weddingApi.add(p.bench.wid, "payment", { ...data, expenseId: paying.id });
              await p.bench.reload();
              setPaying(null);
              p.bench.toast(t.saved);
            }}
          />
        </Sheet>
      )}
    </div>
  );
}

export function Quotations(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const fields: FieldDef[] = [
    { name: "vendor", label: t.vendor, required: true },
    { name: "service", label: t.service },
    { name: "status", label: t.status, type: "select", options: coded(lang, "qs_", QUOTE_STATUSES) },
    { name: "guests", label: t.guests, type: "int" },
    { name: "items", label: t.lines, type: "lines", hint: t.quoteHint },
    { name: "discount", label: t.discount, type: "money" },
    { name: "deposit", label: t.deposit, type: "money" },
    { name: "serviceChargePct", label: t.serviceCharge, type: "pct" },
    { name: "taxPct", label: t.taxPct, type: "pct" },
    { name: "date", label: t.date, type: "date" },
    { name: "validUntil", label: t.validUntil, type: "date" },
    { name: "terms", label: t.terms, type: "textarea" },
    { name: "cancellation", label: t.cancellation, type: "textarea" },
    { name: "notes", label: t.notes, type: "textarea" },
  ];
  const withLines = p.items.quotation.filter((q) => q.items.length);
  const [aiOn, setAiOn] = useState<boolean | null>(null);
  const [reading, setReading] = useState("");
  const [draft, setDraft] = useState<(QuotationReading & { doc: WeddingDocument }) | null>(null);
  // issued to this account by vendors: kept apart from the ones typed in by hand
  const [issued, setIssued] = useState<VendorQuote[]>([]);

  useEffect(() => {
    let live = true;
    quoteApi.clientList().then((q) => live && setIssued(q), () => {});
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    void aiApi.status().then((s) => setAiOn(s.configured), () => setAiOn(false));
  }, []);

  async function read(doc: WeddingDocument) {
    if (!window.confirm(t.docConsent)) return;
    setReading(doc.id);
    try {
      setDraft({ ...(await weddingApi.readQuotation(p.bench.wid, doc.id)), doc });
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
    setReading("");
  }

  const computed = draft ? quotationTotals(draft.quotation).total : 0;

  return (
    <div className="space-y-4">
      {issued.length > 0 && (
        <Card title={quoteText(lang).yours}>
          <ClientQuotes lang={lang} quotes={issued} />
        </Card>
      )}
      <p className="lg-hint">{t.quoteHint}</p>
      <RecordManager<Quotation>
        bench={p.bench}
        kind="quotation"
        items={p.items.quotation}
        fields={fields}
        canWrite={can(p, "quotation")}
        addLabel={t.addQuote}
        actions={(q) => (
          <>
            <FilesButton p={p} kind="quotation" itemId={q.id} title={q.vendor} />
            <CommentButton p={p} itemId={q.id} title={q.vendor} />
          </>
        )}
        row={(q) => {
          const x = quotationTotals(q);
          return {
            title: <>{q.vendor} <span className="lg-tag lg-tag--ink">{t[`qs_${q.status}` as PlannerKey]}</span></>,
            meta: [q.service, q.guests ? `${num(q.guests, lang)} ${t.guests}` : "", q.deposit ? `${t.balance}: ${money(x.balance, lang)}` : "", q.validUntil && `${t.validUntil}: ${dateText(q.validUntil, lang)}`].filter(Boolean).join(" · "),
            aside: money(x.total, lang),
          };
        }}
      />
      {draft && (
        <Sheet title={t.docReview} lang={lang} onClose={() => setDraft(null)}>
          <p className="lg-status">{t.docReviewHint}</p>
          {draft.statedTotal > 0 && (
            <p className="mt-2 text-sm">
              {filled(t.docStated, { amount: money(draft.statedTotal, lang), computed: money(computed, lang) }, lang)}
              {Math.abs(draft.statedTotal - computed) >= 100 && <strong className="mt-1 block text-err">{t.docMismatch}</strong>}
            </p>
          )}
          {draft.unread && <p className="mt-2 text-sm">{filled(t.docUnread, { text: draft.unread }, lang)}</p>}
          <div className="mt-3">
            <RecordForm
              fields={fields}
              initial={draft.quotation}
              lang={lang}
              onCancel={() => setDraft(null)}
              onSubmit={async (data) => {
                const { item } = await weddingApi.add(p.bench.wid, "quotation", data);
                // the quotation is saved even if the file cannot be attached to it
                if (!draft.doc.itemId) await weddingApi.attachDocument(p.bench.wid, draft.doc.id, item.id).catch(() => p.bench.toast(t.failed));
                await p.bench.reload();
                setDraft(null);
                p.bench.toast(t.saved);
              }}
            />
          </div>
        </Sheet>
      )}
      <Card title={t.quoteFiles}>
        {aiOn === false && <p className="lg-hint mb-3">{t.docAiOff}</p>}
        <FileList
          p={p}
          docs={p.documents.filter((d) => d.category === "quotation")}
          only="quotation"
          extra={(d) => aiOn && can(p, "quotation") && (
            <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" disabled={!!reading} aria-busy={reading === d.id} onClick={() => void read(d)}>{reading === d.id ? t.docReading : t.docRead}</button>
          )}
        />
      </Card>
      {withLines.length > 1 && (
        <Card title={t.compareQuotes}>
          <div className="pl-scroll">
            <table className="pl-compare" style={{ minWidth: `${140 + withLines.length * 140}px` }}>
              <thead>
                <tr>
                  <th scope="col"><span className="sr-only">{t.service}</span></th>
                  {withLines.map((q) => <th key={q.id} scope="col">{q.vendor}</th>)}
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    [t.service, (q: Quotation) => q.service || "—"],
                    [t.guests, (q: Quotation) => (q.guests ? num(q.guests, lang) : "—")],
                    [t.lines, (q: Quotation) => <ul>{q.items.map((l, i) => <li key={i}>{l.name} × {num(l.qty, lang)}{l.included ? ` (${t.includedLine})` : `: ${money(lineAmount(l), lang)}`}{l.optional ? ` (${quoteText(lang).optionalTotal})` : ""}</li>)}</ul>],
                    [t.discount, (q: Quotation) => money(quotationTotals(q).discount + quotationTotals(q).lineDiscounts, lang)],
                    [t.scAmount, (q: Quotation) => money(quotationTotals(q).serviceCharge, lang)],
                    [t.taxAmount, (q: Quotation) => (quotationTotals(q).taxPending ? quoteText(lang).taxPending : money(quotationTotals(q).tax, lang))],
                    [t.total, (q: Quotation) => <strong>{money(quotationTotals(q).total, lang)}</strong>],
                    [t.deposit, (q: Quotation) => money(q.deposit, lang)],
                    [t.terms, (q: Quotation) => q.terms || "—"],
                    [t.cancellation, (q: Quotation) => q.cancellation || "—"],
                  ] as const
                ).map(([name, get]) => (
                  <tr key={name}>
                    <th scope="row">{name}</th>
                    {withLines.map((q) => <td key={q.id}>{get(q)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

export function Bookings(p: SectionProps) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const fields: FieldDef[] = [
    { name: "vendor", label: t.vendor, required: true },
    { name: "service", label: t.service },
    { name: "status", label: t.status, type: "select", options: coded(lang, "bs_", BOOKING_STATUSES) },
    { name: "guests", label: t.guests, type: "int" },
    { name: "amount", label: t.amount, type: "money" },
    { name: "deposit", label: t.deposit, type: "money" },
    { name: "date", label: t.date, type: "date" },
    { name: "notes", label: t.notes, type: "textarea" },
  ];
  const confirmed = p.items.booking.filter((b) => b.status === "confirmed" || b.status === "in_progress" || b.status === "completed").length;
  return (
    <div className="space-y-4">
      <p className="lg-hint">{t.bookingNote}</p>
      <p className="text-sm font-medium">{filled("{n}", { n: confirmed }, lang)} {t.vendorsConfirmed}</p>
      <RecordManager<Booking>
        bench={p.bench}
        kind="booking"
        items={p.items.booking}
        fields={fields}
        canWrite={can(p, "booking")}
        addLabel={t.addBooking}
        actions={(b) => (
          <>
            <FilesButton p={p} kind="booking" itemId={b.id} title={b.vendor} />
            <CommentButton p={p} itemId={b.id} title={b.vendor} />
          </>
        )}
        row={(b) => ({
          title: <>{b.vendor} <span className={`lg-tag ${b.status === "confirmed" || b.status === "completed" ? "lg-tag--ok" : "lg-tag--ink"}`}>{t[`bs_${b.status}` as PlannerKey]}</span></>,
          meta: [b.service, dateText(b.date, lang), b.guests ? `${num(b.guests, lang)} ${t.guests}` : "", b.deposit ? `${t.deposit}: ${money(b.deposit, lang)}` : ""].filter(Boolean).join(" · "),
          aside: money(b.amount, lang),
        })}
      />
    </div>
  );
}
