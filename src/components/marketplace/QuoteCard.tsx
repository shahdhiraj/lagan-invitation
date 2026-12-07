/**
 * One quotation as a card, for either side: its number, total and state, the document and its PDF, and what this person
 * can do next. The vendor edits, issues and withdraws; the customer accepts, declines or asks for changes.
 */
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Field, Loading, Sheet } from "@/components/planner/ui";
import { dateText, errorText, money, stampDate } from "@/components/planner/util";
import { quoteText } from "@/i18n/quotes";
import { num } from "@/lib/format";
import { OPEN_STATUSES, quoteApi, type QuoteDetail, type VendorQuote } from "@/lib/quoteApi";
import type { Locale } from "@/lib/types";
import { DocumentFrame, LangPick, PdfButton } from "./DocumentView";

const small = "lg-btn lg-btn--ghost lg-btn--sm !min-h-11";
const quiet = "lg-btn lg-btn--text !px-2";

export function StatusPill({ lang, status }: { lang: Locale; status: VendorQuote["status"] }) {
  return <span className="qt-pill" data-s={status}>{quoteText(lang)[`st_${status}`]}</span>;
}

const verifyUrl = (lang: Locale, token: string) => `${window.location.origin}/${lang}/quotation/verify/${token}`;

/** the document, its versions and what happened to it */
function Viewer({ lang, quote, vendor, onClose, onToast }: { lang: Locale; quote: VendorQuote; vendor: boolean; onClose: () => void; onToast?: (m: string) => void }) {
  const t = quoteText(lang);
  const [docLang, setDocLang] = useState<Locale>(lang);
  // a vendor with unissued changes looks at those first
  const [version, setVersion] = useState(vendor && quote.draft ? 0 : quote.version);
  // the page last received, and which request it answers
  const [page, setPage] = useState<{ key: string; html?: string; error?: string }>({ key: "" });
  const [detail, setDetail] = useState<QuoteDetail | null>(null);

  useEffect(() => {
    let live = true;
    quoteApi.detail(quote.id).then((d) => live && setDetail(d)).catch(() => {});
    return () => {
      live = false;
    };
  }, [quote.id]);
  const wanted = `${quote.id}/${docLang}/${version}`;
  useEffect(() => {
    let live = true;
    quoteApi
      .html(quote.id, docLang, version)
      .then((html) => live && setPage({ key: wanted, html }))
      .catch((e) => live && setPage({ key: wanted, error: errorText(e, lang) }));
    return () => {
      live = false;
    };
  }, [quote.id, docLang, version, lang, wanted]);
  const shown = page.key === wanted ? page : null;

  const link = quote.verifyToken ? verifyUrl(docLang, quote.verifyToken) : "";
  return (
    <Sheet title={quote.ref || t.st_draft} lang={lang} onClose={onClose}>
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <LangPick lang={lang} value={docLang} onChange={setDocLang} />
          {detail && (detail.versions.length > 1 || (vendor && quote.draft && quote.version > 0)) && (
            <label className="qt-lang">
              <span className="lg-label">{t.versions}</span>
              <select className="lg-input" value={version} onChange={(e) => setVersion(Number(e.target.value))}>
                {vendor && quote.draft && <option value={0}>{t.unissued}</option>}
                {detail.versions.map((v) => <option key={v.version} value={v.version}>V{v.version} · {money(v.total, lang)}</option>)}
              </select>
            </label>
          )}
        </div>
        {shown?.error ? <p className="lg-status" role="alert">{shown.error}</p> : shown?.html === undefined ? <Loading lang={lang} /> : <DocumentFrame lang={lang} html={shown.html} />}
        <div className="qt-actions">
          <PdfButton lang={lang} path={quoteApi.pdfPath(quote.id, docLang, version)} />
          {link && version > 0 && (
            <>
              <button type="button" className={small} onClick={() => void navigator.clipboard?.writeText(link).then(() => onToast?.(t.copied))}>{t.copyLink}</button>
              {typeof navigator.share === "function" && <button type="button" className={small} onClick={() => void navigator.share({ title: quote.ref, url: link }).catch(() => {})}>{t.share}</button>}
            </>
          )}
        </div>
        {detail && detail.events.length > 0 && (
          <details className="qt-fold">
            <summary>{t.history}</summary>
            <ul className="space-y-1 text-sm">
              {detail.events.map((e, i) => (
                <li key={i}>
                  {stampDate(e.at, lang)} · {t[`ev_${e.action}` as "ev_issued"] ?? e.action}
                  {e.version ? ` · V${num(e.version, lang)}` : ""}
                  {e.note ? ` — ${e.note}` : ""}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </Sheet>
  );
}

function Head({ lang, quote, who, children }: { lang: Locale; quote: VendorQuote; who: string; children?: ReactNode }) {
  const t = quoteText(lang);
  const q = quote.quotation;
  return (
    <>
      <div className="qt-card-head">
        <p className="font-semibold">{who}</p>
        <p className="text-lg font-bold tabular-nums">{money(quote.total, lang)}</p>
      </div>
      <p className="text-sm text-muted">
        {[quote.ref || t.st_draft, quote.version > 0 ? `V${quote.version}` : "", q.eventName || q.service, stampDate(quote.updatedAt, lang), quote.validUntil ? `${t.validUntil}: ${dateText(quote.validUntil, lang)}` : ""].filter(Boolean).join(" · ")}
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-2">
        <StatusPill lang={lang} status={quote.status} />
        {children}
      </p>
      {quote.note && (quote.status === "revision_requested" || quote.status === "declined") && (
        <p className="mt-2 rounded-[var(--r-md)] bg-blush px-3 py-2 text-sm">
          <strong>{t.customerSaid}:</strong> {quote.note}
        </p>
      )}
    </>
  );
}

type VendorProps = { lang: Locale; quote: VendorQuote; onEdit: () => void; onChanged: () => void; onToast: (m: string) => void };

export function VendorQuoteCard({ lang, quote, onEdit, onChanged, onToast }: VendorProps) {
  const t = quoteText(lang);
  const [view, setView] = useState(false);
  const closed = quote.status === "accepted" || quote.status === "withdrawn";

  async function act(run: () => Promise<unknown>, ask?: string, done?: string) {
    if (ask && !window.confirm(ask)) return;
    try {
      await run();
      if (done) onToast(done);
      onChanged();
    } catch (e) {
      onToast(errorText(e, lang));
    }
  }

  return (
    <article className="qt-card">
      <Head lang={lang} quote={quote} who={quote.customer?.name ?? ""}>
        {quote.draft && quote.version > 0 && <span className="qt-pill">{t.unissued}</span>}
      </Head>
      <div className="qt-actions">
        <button type="button" className={small} onClick={() => setView(true)}>{t.viewDoc}</button>
        <PdfButton lang={lang} path={quoteApi.pdfPath(quote.id, lang)} />
        {!closed && <button type="button" className={small} onClick={onEdit}>{quote.version ? t.revise : t.edit}</button>}
        {!closed && quote.draft && (
          <button
            type="button"
            className={small}
            onClick={() =>
              void act(async () => {
                const r = await quoteApi.issue(quote.id);
                onToast(r.visibleToClient ? t.issued : t.issuedUnseen);
              }, t.confirmIssue)
            }
          >
            {t.issue}
          </button>
        )}
        <button type="button" className={quiet} onClick={() => void act(() => quoteApi.duplicate(quote.id), undefined, t.draftSaved)}>{t.duplicate}</button>
        {quote.version > 0 && <button type="button" className={quiet} onClick={() => void act(() => quoteApi.renewLink(quote.id), t.confirmRenew)}>{t.renewLink}</button>}
        {quote.version > 0 && quote.draft && !closed && <button type="button" className={quiet} onClick={() => void act(() => quoteApi.discardDraft(quote.id), t.confirmDelete)}>{t.discardChanges}</button>}
        {!closed && (
          <button type="button" className="vd-link-danger" onClick={() => void act(() => quoteApi.withdraw(quote.id), quote.version ? t.confirmWithdraw : t.confirmDelete)}>
            {quote.version ? t.withdraw : t.deleteDraft}
          </button>
        )}
      </div>
      {view && <Viewer lang={lang} quote={quote} vendor onClose={() => setView(false)} onToast={onToast} />}
    </article>
  );
}

type ClientProps = { lang: Locale; quote: VendorQuote; onChanged: () => void; extra?: ReactNode };

export function ClientQuoteCard({ lang, quote, onChanged, extra }: ClientProps) {
  const t = quoteText(lang);
  const [view, setView] = useState(false);
  const [answer, setAnswer] = useState<"accept" | "decline" | "changes" | null>(null);
  const [note, setNote] = useState("");
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const open = OPEN_STATUSES.includes(quote.status);

  function show() {
    setView(true);
    // opening it is what "viewed" means
    if (quote.status === "sent") void quoteApi.viewed(quote.id).then(onChanged).catch(() => {});
  }

  async function send(e: FormEvent) {
    e.preventDefault();
    if (!answer) return;
    setBusy(true);
    setMessage("");
    try {
      await quoteApi.respond(quote.id, { action: answer, version: quote.version, note, confirm: sure });
      setAnswer(null);
      setNote("");
      setSure(false);
      setMessage(t.answered);
      onChanged();
    } catch (err) {
      setMessage(errorText(err, lang));
      onChanged();
    }
    setBusy(false);
  }

  const titles = { accept: t.acceptTitle, decline: t.decline, changes: t.askChanges };
  return (
    <article className="qt-card">
      <Head lang={lang} quote={quote} who={quote.quotation.vendor} />
      <div className="qt-actions">
        <button type="button" className={small} onClick={show}>{t.viewDoc}</button>
        <PdfButton lang={lang} path={quoteApi.pdfPath(quote.id, lang)} />
        {open && (
          <>
            <button type="button" className={small} onClick={() => setAnswer("accept")}>{t.accept}</button>
            <button type="button" className={small} onClick={() => setAnswer("changes")}>{t.askChanges}</button>
            <button type="button" className={quiet} onClick={() => setAnswer("decline")}>{t.decline}</button>
          </>
        )}
        {extra}
      </div>
      {message && <p className="lg-status mt-2" role="status">{message}</p>}
      {view && <Viewer lang={lang} quote={quote} vendor={false} onClose={() => setView(false)} />}
      {answer && (
        <Sheet title={titles[answer]} lang={lang} onClose={() => setAnswer(null)}>
          <form className="grid gap-3" onSubmit={send}>
            <p className="font-semibold">
              {quote.ref} · V{quote.version} · {money(quote.total, lang)}
            </p>
            {answer === "accept" ? (
              <>
                <p>{t.acceptNote}</p>
                <label className="pl-check">
                  <input type="checkbox" required checked={sure} onChange={(e) => setSure(e.target.checked)} />
                  {t.acceptConfirm}
                </label>
              </>
            ) : (
              <Field label={answer === "changes" ? t.changesWhat : t.declineWhy}>
                <textarea className="lg-input" rows={3} maxLength={500} required={answer === "changes"} minLength={answer === "changes" ? 3 : undefined} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            )}
            {message && <p className="lg-status" role="alert">{message}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="lg-btn lg-btn--ghost" onClick={() => setAnswer(null)}>{t.back}</button>
              <button type="submit" className="lg-btn lg-btn--accent" disabled={busy} aria-busy={busy}>{t.sendAnswer}</button>
            </div>
          </form>
        </Sheet>
      )}
    </article>
  );
}
