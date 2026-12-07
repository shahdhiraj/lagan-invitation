/** "Report this listing" on a vendor's public page. Only the Lagan team sees what is sent. */
import { useState, type FormEvent } from "react";
import { Field, Sheet } from "@/components/planner/ui";
import { errorText } from "@/components/planner/util";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { marketApi, REPORT_REASONS } from "@/lib/marketApi";
import type { Locale } from "@/lib/types";

export function ReportListing({ lang, slug }: { lang: Locale; slug: string }) {
  const t = plannerText(lang);
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [reason, setReason] = useState<string>(REPORT_REASONS[0]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (k: string) => String(data.get(k) ?? "").trim();
    setBusy(true);
    setError("");
    try {
      await marketApi.report({ slug, reason, detail: text("detail"), contact: text("contact"), website: text("website") });
      setSent(true);
      setOpen(false);
    } catch (err) {
      setError(errorText(err, lang));
    }
    setBusy(false);
  }

  if (sent) return <p className="lg-status lg-status--ok" role="status">{t.mk_reportSent}</p>;

  return (
    <>
      <button type="button" className="lg-btn lg-btn--text self-start" onClick={() => setOpen(true)}>{t.mk_report}</button>
      {open && (
        <Sheet title={t.mk_report} lang={lang} onClose={() => setOpen(false)}>
          <form onSubmit={submit} className="grid gap-3">
            <p className="lg-hint">{t.mk_reportIntro}</p>
            <Field label={t.mk_reason}>
              <select className="lg-input" value={reason} onChange={(e) => setReason(e.target.value)}>
                {REPORT_REASONS.map((r) => <option key={r} value={r}>{t[`mk_r_${r}` as PlannerKey]}</option>)}
              </select>
            </Field>
            <Field label={t.mk_detail}>
              <textarea className="lg-input" name="detail" rows={4} maxLength={600} required={reason === "other"} minLength={reason === "other" ? 5 : undefined} />
            </Field>
            <Field label={t.mk_contact}>
              <input className="lg-input" name="contact" maxLength={120} />
            </Field>
            {/* people never see this; a form-filling bot does */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px" />
            {error && <p className="lg-status" role="alert">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className="lg-btn lg-btn--ghost" onClick={() => setOpen(false)}>{t.cancel}</button>
              <button type="submit" className="lg-btn lg-btn--accent" disabled={busy} aria-busy={busy}>{t.mk_sendReport}</button>
            </div>
          </form>
        </Sheet>
      )}
    </>
  );
}
