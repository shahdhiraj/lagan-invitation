/** Small pieces every planner screen uses: money and date text, fields, figures, bars, dialogs, CSV download. */
import { useEffect, useId, useRef, type ReactNode } from "react";
import { getDict } from "@/i18n";
import { plannerText } from "@/i18n/planner";
import type { Locale } from "@/lib/types";
import { DatePicker } from "@/components/DatePicker";
import "@/styles/planner.css";
import { money } from "./util";

export function Field({ label, hint, error, wide, children }: { label: ReactNode; hint?: ReactNode; error?: string; wide?: boolean; children: ReactNode }) {
  return (
    <label className={`lg-field ${wide ? "sm:col-span-2" : ""}`}>
      <span className="lg-label">{label}</span>
      {children}
      {hint && <span className="lg-hint">{hint}</span>}
      {error && <span className="lg-error">{error}</span>}
    </label>
  );
}

/** a date field in both calendars; submits an ISO AD value under `name` */
export function DateField({ name, defaultValue, lang, label, onChange }: { name: string; defaultValue?: string; lang: Locale; label: string; onChange?: (iso: string) => void }) {
  return <DatePicker name={name} defaultValue={defaultValue} lang={lang} labels={getDict(lang).date} label={label} onChange={onChange} />;
}

export function Stat({ label, value, note, tone }: { label: string; value: ReactNode; note?: ReactNode; tone?: "accent" | "err" }) {
  return (
    <div className={`rounded-[var(--r-lg)] border border-line-2 p-4 ${tone === "accent" ? "bg-blush" : "bg-white"}`}>
      <p className="lg-meta !text-[13px]">{label}</p>
      <p className={`mt-1 break-words font-sans text-[22px] font-semibold leading-tight tracking-[-0.025em] tabular-nums ${tone === "err" ? "text-err" : "text-ink"}`}>{value}</p>
      {note && <p className="mt-1 text-xs text-muted">{note}</p>}
    </div>
  );
}

export function Card({ title, aside, children, id }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <section id={id} className="pl-card">
      {(title || aside) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="font-display text-[22px] leading-tight">{title}</h2>}
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** labelled horizontal bars; the figures are written out, so the chart is not the only way to read them */
export function Bars({ rows, lang }: { rows: { label: string; value: number; against?: number }[]; lang: Locale }) {
  const max = Math.max(1, ...rows.map((r) => Math.max(r.value, r.against ?? 0)));
  return (
    <ul className="space-y-3">
      {rows.map((r) => (
        <li key={r.label}>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
            <span className="font-medium">{r.label}</span>
            <span className="tabular-nums text-muted">
              {money(r.value, lang)}
              {r.against ? ` / ${money(r.against, lang)}` : ""}
            </span>
          </div>
          <div className="pl-bar" aria-hidden="true">
            {r.against ? <i className="pl-bar-against" style={{ width: `${(r.against / max) * 100}%` }} /> : null}
            <i className={r.against && r.value > r.against ? "pl-bar-over" : ""} style={{ width: `${(r.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="rounded-[var(--r-md)] bg-blush px-4 py-5 text-center text-sm text-muted">{children}</p>;

/** a modal dialog: the browser's own, so focus is kept inside and Escape closes it */
export function Sheet({ title, onClose, lang, children }: { title: string; onClose: () => void; lang: Locale; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal?.();
    return () => d?.close?.();
  }, []);
  return (
    <dialog
      ref={ref}
      className="pl-sheet"
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={id} className="font-display text-2xl leading-tight">{title}</h2>
        <button type="button" className="lg-btn lg-btn--text !px-3" onClick={onClose}>
          {plannerText(lang).close}
        </button>
      </div>
      <div className="mt-4">{children}</div>
    </dialog>
  );
}

export function Loading({ lang }: { lang: Locale }) {
  return <div className="acc-skel h-40" role="status" aria-label={plannerText(lang).loading} />;
}

export function SampleTag({ lang }: { lang: Locale }) {
  return <span className="lg-tag !bg-tentative !text-ink">{plannerText(lang).sample}</span>;
}
