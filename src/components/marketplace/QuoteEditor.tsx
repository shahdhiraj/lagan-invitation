/**
 * A vendor writes a quotation in four steps: the event, the services and prices, the terms, then the page exactly as it
 * will print. The total stays in view throughout. Nothing reaches the customer until "Issue".
 */
import { useEffect, useRef, useState } from "react";
import { DateField, Field, Loading, Sheet } from "@/components/planner/ui";
import { errorText, filled, money, toPaisa, toRupees } from "@/components/planner/util";
import { quoteText } from "@/i18n/quotes";
import { quoteApi, type DocSettings, type QuoteData, type VendorQuote } from "@/lib/quoteApi";
import type { Locale } from "@/lib/types";
import { vendorApi, type Pkg } from "@/lib/vendorApi";
import { lineAmount, quotationTotals } from "@/planner/finance";
import { addDays } from "@/lib/bsdate";
import { nepalTodayIso } from "@/planner/generate";
import { MAX_LINES, UNITS } from "@/planner/schema";
import type { PaymentStep, QuoteLine } from "@/planner/types";
import { DocumentFrame, LangPick, PdfButton } from "./DocumentView";

export type EditorEnquiry = { id: number; name: string; eventDate: string; guests: number };
type Line = QuoteLine & { _k: number };
type Step = PaymentStep & { _k: number };

let serial = 1;
const key = () => serial++;
const blank = (): Line => ({ _k: key(), name: "", detail: "", unit: "item", qty: 1, unitPrice: 0, discount: 0, included: false, optional: false });

function start(enquiry: EditorEnquiry, quote: VendorQuote | null, d: DocSettings): QuoteData {
  const saved = quote ? (quote.draft ?? quote.quotation) : null;
  const base: QuoteData = {
    vendor: "-", vendorSlug: "", service: "", status: "received", date: enquiry.eventDate, guests: enquiry.guests, items: [], discount: 0, serviceChargePct: 0,
    taxPct: d.taxPct ?? 0, deposit: 0, terms: d.terms ?? "", cancellation: d.cancellation ?? "", notes: "",
    validUntil: d.validityDays ? addDays(nepalTodayIso(), d.validityDays) : "",
    subject: "", intro: "", eventName: "", eventTime: "", location: "", taxMode: d.taxMode || "pending", taxLabel: d.taxLabel ?? "",
    inclusions: d.inclusions ?? "", exclusions: d.exclusions ?? "", paymentSteps: d.paymentSteps ?? [], representative: d.representative ?? "", representativeRole: d.representativeRole ?? "",
  };
  if (!saved) return base;
  // an older quotation said nothing about tax treatment: a rate means a rate, none means not confirmed
  return { ...base, ...saved, taxMode: saved.taxMode || (saved.taxPct > 0 ? "rate" : "pending") };
}

/** what goes to the server: no screen keys and no empty lines */
const toData = (q: QuoteData, lines: Line[], steps: Step[]): QuoteData => ({
  ...q,
  items: lines.filter((l) => l.name.trim()).map((l) => ({ ...l, _k: undefined })),
  paymentSteps: steps.filter((s) => s.label.trim()).map((s) => ({ ...s, _k: undefined })),
  taxPct: q.taxMode === "rate" ? q.taxPct : 0,
});

function Money({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  const [text, setText] = useState(() => toRupees(value));
  return (
    <Field label={label}>
      <input
        className="lg-input"
        inputMode="decimal"
        value={text}
        onChange={(e) => {
          const next = e.target.value.replace(/[^\d.,]/g, "");
          setText(next);
          onChange(Math.min(100_000_000_000, Math.max(0, toPaisa(next) || 0)));
        }}
      />
    </Field>
  );
}

type Props = { lang: Locale; enquiry: EditorEnquiry; quote: VendorQuote | null; onClose: (changed: boolean) => void; onToast: (m: string) => void };

export function QuoteEditor(props: Props) {
  const { lang, onClose } = props;
  const t = quoteText(lang);
  const [ready, setReady] = useState<{ settings: DocSettings; packages: Pkg[] } | null>(null);
  useEffect(() => {
    let live = true;
    // both only pre-fill: the editor still opens if either cannot be read
    Promise.all([quoteApi.vendorSettings().catch(() => null), vendorApi.profile().catch(() => null)]).then(([s, p]) => live && setReady({ settings: s?.settings ?? {}, packages: p?.packages ?? [] }));
    return () => {
      live = false;
    };
  }, []);
  if (!ready) {
    return (
      <Sheet title={t.newQuote} lang={lang} onClose={() => onClose(false)}>
        <Loading lang={lang} />
      </Sheet>
    );
  }
  return <Form {...props} {...ready} />;
}

function Form({ lang, enquiry, quote, onClose, onToast, settings, packages }: Props & { settings: DocSettings; packages: Pkg[] }) {
  const t = quoteText(lang);
  const [q, setQ] = useState<QuoteData>(() => start(enquiry, quote, settings));
  const [lines, setLines] = useState<Line[]>(() => {
    const had = start(enquiry, quote, settings).items.map((l) => ({ ...blank(), ...l, _k: key() }));
    return had.length ? had : [blank()];
  });
  const [steps, setSteps] = useState<Step[]>(() => (start(enquiry, quote, settings).paymentSteps ?? []).map((s) => ({ ...s, _k: key() })));
  const [step, setStep] = useState(0);
  const [docLang, setDocLang] = useState<Locale>(lang);
  const [preview, setPreview] = useState<{ html: string } | { error: string } | null>(null);
  const [id, setId] = useState(quote?.id ?? 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [changed, setChanged] = useState(false);
  const [dirty, setDirty] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const set = (patch: Partial<QuoteData>) => {
    setQ((x) => ({ ...x, ...patch }));
    setDirty(true);
  };
  const edit = (next: (l: Line[]) => Line[]) => {
    setLines(next);
    setDirty(true);
  };
  const line = (k: number, patch: Partial<Line>) => edit((all) => all.map((l) => (l._k === k ? { ...l, ...patch } : l)));
  const move = (i: number, by: number) =>
    edit((all) => {
      const next = [...all];
      const [x] = next.splice(i, 1);
      next.splice(i + by, 0, x);
      return next;
    });
  const pay = (k: number, patch: Partial<Step>) => {
    setSteps((all) => all.map((s) => (s._k === k ? { ...s, ...patch } : s)));
    setDirty(true);
  };

  const data = toData(q, lines, steps);
  const sums = quotationTotals(data);

  useEffect(() => {
    if (step !== 3) return;
    let live = true;
    quoteApi
      .previewDraft(enquiry.id, data, docLang)
      .then((html) => live && setPreview({ html }))
      .catch((e) => live && setPreview({ error: errorText(e, lang) }));
    return () => {
      live = false;
    };
    // the page is asked for again on arriving at the step or changing its language, not on every keystroke
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, docLang]);

  function go(to: number) {
    setError("");
    setPreview(null);
    setStep(Math.max(0, Math.min(3, to)));
    top.current?.scrollIntoView({ block: "start" });
  }

  async function save(): Promise<number> {
    const saved = id ? await quoteApi.save(id, data) : await quoteApi.create(enquiry.id, data);
    setId(saved.id);
    setChanged(true);
    setDirty(false);
    return saved.id;
  }

  async function run(what: "draft" | "exit" | "issue") {
    if (what === "issue" && !window.confirm(t.confirmIssue)) return;
    setBusy(true);
    setError("");
    try {
      const saved = await save();
      if (what === "issue") {
        const r = await quoteApi.issue(saved);
        onToast(r.visibleToClient ? t.issued : t.issuedUnseen);
        onClose(true);
        return;
      }
      onToast(t.draftSaved);
      if (what === "exit") return onClose(true);
    } catch (e) {
      setError(errorText(e, lang));
    }
    setBusy(false);
  }

  const text = (name: "subject" | "eventName" | "location" | "representative" | "representativeRole" | "taxLabel", label: string, max: number) => (
    <Field label={label}>
      <input className="lg-input" value={q[name] ?? ""} maxLength={max} onChange={(e) => set({ [name]: e.target.value })} />
    </Field>
  );
  const area = (name: "intro" | "inclusions" | "exclusions" | "terms" | "cancellation" | "notes", label: string, max: number, hint?: string) => (
    <Field label={label} wide hint={hint}>
      <textarea className="lg-input" rows={3} value={q[name] ?? ""} maxLength={max} onChange={(e) => set({ [name]: e.target.value })} />
    </Field>
  );
  const names = [t.sEvent, t.sItems, t.sTerms, t.sCheck];

  return (
    <Sheet title={quote?.version ? `${t.reviseQuote} · ${quote.ref}` : quote ? t.editQuote : t.newQuote} lang={lang} onClose={() => (!dirty || window.confirm(t.leaveUnsaved)) && onClose(changed)}>
      <div className="qt-editor" ref={top}>
        <p className="lg-meta">
          {enquiry.name} · {filled(t.stepOf, { n: step + 1, total: 4 }, lang)}
        </p>
        <ol className="qt-steps">
          {names.map((n, i) => (
            <li key={n}>
              <button type="button" aria-current={i === step ? "step" : undefined} data-done={i < step || undefined} onClick={() => go(i)}>
                {i + 1}.<span> {n}</span>
              </button>
            </li>
          ))}
        </ol>

        {step === 0 && (
          <div className="pl-form">
            {text("eventName", t.eventName, 100)}
            <Field label={t.guests}>
              <input className="lg-input" type="number" inputMode="numeric" min={0} max={20000} value={q.guests || ""} onChange={(e) => set({ guests: Math.min(20_000, Math.max(0, Math.trunc(Number(e.target.value) || 0))) })} />
            </Field>
            <DateField name="date" label={t.eventDate} lang={lang} defaultValue={q.date} onChange={(date) => set({ date })} />
            <Field label={t.eventTime}>
              <input className="lg-input" type="time" value={q.eventTime ?? ""} onChange={(e) => set({ eventTime: e.target.value })} />
            </Field>
            {text("location", t.location, 160)}
            <DateField name="validUntil" label={t.validUntil} lang={lang} defaultValue={q.validUntil} onChange={(validUntil) => set({ validUntil })} />
            {text("subject", t.subject, 160)}
            {area("intro", t.intro, 600, t.introHint)}
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-3">
            {packages.length > 0 && (
              <Field label={t.fromPackage}>
                <select
                  className="lg-input"
                  value=""
                  onChange={(e) => {
                    const p = packages[Number(e.target.value)];
                    if (!p) return;
                    const made = { ...blank(), name: p.name, detail: p.inclusions.join("\n").slice(0, 400), unit: "package", unitPrice: Math.round(p.price * 100) };
                    edit((all) => [...all.filter((l) => l.name.trim()), made]);
                  }}
                >
                  <option value="">—</option>
                  {packages.map((p, i) => <option key={p.name} value={i}>{p.name} · {money(p.price * 100, lang)}</option>)}
                </select>
              </Field>
            )}
            {lines.map((l, i) => (
              <div key={l._k} className="qt-line">
                <div className="qt-line-main">
                  <Field label={`${i + 1}. ${t.itemName}`}>
                    <input className="lg-input" value={l.name} maxLength={120} onChange={(e) => line(l._k, { name: e.target.value })} />
                  </Field>
                  <Field label={t.qty}>
                    <input className="lg-input" type="number" inputMode="numeric" min={0} max={100000} value={l.qty || ""} onChange={(e) => line(l._k, { qty: Math.min(100_000, Math.max(0, Math.trunc(Number(e.target.value) || 0))) })} />
                  </Field>
                  <Field label={t.unit}>
                    <select className="lg-input" value={l.unit || "item"} onChange={(e) => line(l._k, { unit: e.target.value })}>
                      {UNITS.map((u) => <option key={u} value={u}>{t[`u_${u}`]}</option>)}
                    </select>
                  </Field>
                  <Money label={t.rate} value={l.unitPrice} onChange={(unitPrice) => line(l._k, { unitPrice })} />
                </div>
                <details open={Boolean(l.detail || l.discount || l.included || l.optional) || undefined}>
                  <summary>{t.moreLine}</summary>
                  <div className="pl-form">
                    <Field label={t.itemDetail} wide>
                      <textarea className="lg-input" rows={2} value={l.detail ?? ""} maxLength={400} onChange={(e) => line(l._k, { detail: e.target.value })} />
                    </Field>
                    <Money label={t.lineDiscount} value={l.discount ?? 0} onChange={(discount) => line(l._k, { discount })} />
                    <div>
                      <label className="pl-check">
                        <input type="checkbox" checked={l.included} onChange={(e) => line(l._k, { included: e.target.checked })} />
                        {t.isIncluded}
                      </label>
                      <label className="pl-check">
                        <input type="checkbox" checked={Boolean(l.optional)} onChange={(e) => line(l._k, { optional: e.target.checked })} />
                        {t.isOptional}
                      </label>
                    </div>
                  </div>
                </details>
                <div className="qt-line-foot">
                  <strong>{l.included ? t.isIncluded : money(lineAmount(l), lang)}</strong>
                  <span>
                    <button type="button" className="lg-btn lg-btn--text !px-2" disabled={i === 0} aria-label={`${t.up} ${i + 1}`} onClick={() => move(i, -1)}>↑</button>
                    <button type="button" className="lg-btn lg-btn--text !px-2" disabled={i === lines.length - 1} aria-label={`${t.down} ${i + 1}`} onClick={() => move(i, 1)}>↓</button>
                    <button type="button" className="lg-btn lg-btn--text !px-2" disabled={lines.length >= MAX_LINES} onClick={() => edit((all) => all.flatMap((x) => (x._k === l._k ? [x, { ...x, _k: key() }] : [x])))}>{t.duplicate}</button>
                    <button type="button" className="lg-btn lg-btn--text !px-2" onClick={() => edit((all) => (all.length > 1 ? all.filter((x) => x._k !== l._k) : [blank()]))}>{t.remove}</button>
                  </span>
                </div>
              </div>
            ))}
            <button type="button" className="lg-btn lg-btn--ghost justify-self-start" disabled={lines.length >= MAX_LINES} onClick={() => edit((all) => [...all, blank()])}>+ {t.addLine}</button>
          </div>
        )}

        {step === 2 && (
          <div className="pl-form">
            <Money label={t.discount} value={q.discount} onChange={(discount) => set({ discount })} />
            <Field label={t.serviceCharge}>
              <input className="lg-input" type="number" inputMode="decimal" min={0} max={100} step="0.01" value={q.serviceChargePct || ""} onChange={(e) => set({ serviceChargePct: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
            </Field>
            <Field label={t.taxMode} hint={q.taxMode === "pending" ? t.taxPendingNote : undefined}>
              <select className="lg-input" value={q.taxMode} onChange={(e) => set({ taxMode: e.target.value })}>
                <option value="pending">{t.taxPending}</option>
                <option value="none">{t.taxNone}</option>
                <option value="rate">{t.taxRate}</option>
              </select>
            </Field>
            <Money label={t.deposit} value={q.deposit} onChange={(deposit) => set({ deposit })} />
            {q.taxMode === "rate" && (
              <>
                {text("taxLabel", t.taxLabel, 30)}
                <Field label={t.taxPct}>
                  <input className="lg-input" type="number" inputMode="decimal" min={0} max={100} step="0.01" value={q.taxPct || ""} onChange={(e) => set({ taxPct: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
                </Field>
              </>
            )}
            {area("inclusions", t.inclusions, 1500)}
            {area("exclusions", t.exclusions, 1500)}
            <fieldset className="sm:col-span-2">
              <legend className="lg-label">{t.steps}</legend>
              <p className="lg-hint mb-2">{t.stepsNote}</p>
              <div className="grid gap-2">
                {steps.map((s) => (
                  <div key={s._k} className="qt-line">
                    <div className="pl-form">
                      <Field label={t.stepLabel}>
                        <input className="lg-input" value={s.label} maxLength={80} onChange={(e) => pay(s._k, { label: e.target.value })} />
                      </Field>
                      <Field label={t.stepDue}>
                        <input className="lg-input" value={s.due} maxLength={80} onChange={(e) => pay(s._k, { due: e.target.value })} />
                      </Field>
                      <Field label={t.stepPct}>
                        <input className="lg-input" type="number" min={0} max={100} value={s.pct || ""} onChange={(e) => pay(s._k, { pct: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
                      </Field>
                      <Money label={t.stepAmount} value={s.amount} onChange={(amount) => pay(s._k, { amount })} />
                    </div>
                    <button type="button" className="lg-btn lg-btn--text justify-self-end !px-2" onClick={() => { setSteps((all) => all.filter((x) => x._k !== s._k)); setDirty(true); }}>{t.remove}</button>
                  </div>
                ))}
              </div>
              <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm mt-2 !min-h-11" disabled={steps.length >= 10} onClick={() => setSteps((all) => [...all, { _k: key(), label: "", pct: 0, amount: 0, due: "" }])}>+ {t.addStep}</button>
            </fieldset>
            {area("terms", t.terms, 2000)}
            {area("cancellation", t.cancellation, 1500)}
            {area("notes", t.notes, 800)}
            {text("representative", t.representative, 80)}
            {text("representativeRole", t.representativeRole, 60)}
          </div>
        )}

        {step === 3 && (
          <div className="grid gap-2">
            <LangPick lang={lang} value={docLang} onChange={(l) => { setPreview(null); setDocLang(l); }} />
            {preview === null ? <Loading lang={lang} /> : "error" in preview ? <p className="lg-status" role="alert">{preview.error}</p> : <DocumentFrame lang={lang} html={preview.html} />}
            {id > 0 && !dirty && (
              <div className="qt-actions">
                <PdfButton lang={lang} path={quoteApi.pdfPath(id, docLang, 0)} className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" />
              </div>
            )}
          </div>
        )}

        {error && <p className="lg-status" role="alert">{error}</p>}

        <div className="qt-bar">
          <p className="qt-total" aria-live="polite">
            <span>
              {sums.taxPending ? t.totalPending : t.total}
              {sums.optional ? ` · ${t.optionalTotal} ${money(sums.optional, lang)}` : ""}
            </span>
            {money(sums.total, lang)}
          </p>
          <div className="flex flex-wrap gap-2">
            {step > 0 && <button type="button" className="lg-btn lg-btn--ghost" onClick={() => go(step - 1)}>{t.back}</button>}
            <button type="button" className="lg-btn lg-btn--ghost" disabled={busy} onClick={() => void run(step === 3 ? "draft" : "exit")}>{step === 3 ? t.saveDraft : t.saveExit}</button>
            {step < 3 ? (
              <button type="button" className="lg-btn lg-btn--accent" onClick={() => go(step + 1)}>{t.next}</button>
            ) : (
              <button type="button" className="lg-btn lg-btn--accent" disabled={busy || !data.items.length} aria-busy={busy} onClick={() => void run("issue")}>{t.issue}</button>
            )}
          </div>
        </div>
      </div>
    </Sheet>
  );
}
