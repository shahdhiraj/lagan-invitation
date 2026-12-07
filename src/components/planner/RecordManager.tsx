/**
 * One list-and-form for every kind of wedding record. A section says which fields it edits and how a row reads;
 * saving goes through the same server validation for all of them.
 */
import { useState, type FormEvent, type ReactNode } from "react";
import { plannerText } from "@/i18n/planner";
import { ApiError } from "@/lib/api";
import { weddingApi } from "@/lib/plannerApi";
import type { Kind, QuoteLine } from "@/planner/types";
import type { Locale } from "@/lib/types";
import { DateField, Empty, Field, Sheet } from "./ui";
import { toPaisa, toRupees, errorText } from "./util";

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "money" | "money?" | "int" | "pct" | "select" | "date" | "time" | "datetime" | "check" | "multi" | "lines";
  options?: [string, string][];
  required?: boolean;
  hint?: string;
  wide?: boolean;
};

type Row = { id: string } & Record<string, unknown>;

export type Workbench = { wid: number; lang: Locale; reload: () => Promise<void>; toast: (message: string) => void };

function readForm(form: HTMLFormElement, fields: FieldDef[], lines: QuoteLine[]) {
  const data = new FormData(form);
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    const v = String(data.get(f.name) ?? "");
    switch (f.type) {
      case "money":
        out[f.name] = toPaisa(v);
        break;
      case "money?":
        out[f.name] = v.trim() === "" ? null : toPaisa(v);
        break;
      case "int":
      case "pct":
        out[f.name] = v.trim() === "" ? "" : Number(v);
        break;
      case "check":
        out[f.name] = data.has(f.name);
        break;
      case "multi":
        out[f.name] = data.getAll(f.name).map(String);
        break;
      case "lines":
        out[f.name] = lines.filter((l) => l.name.trim());
        break;
      default:
        out[f.name] = v;
    }
  }
  return out;
}

export function RecordForm({
  fields, initial, lang, onSubmit, onCancel, submitLabel,
}: {
  fields: FieldDef[];
  initial: Record<string, unknown>;
  lang: Locale;
  onSubmit: (data: Record<string, unknown>) => Promise<void>;
  onCancel: () => void;
  submitLabel?: string;
}) {
  const t = plannerText(lang);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [badField, setBadField] = useState("");
  const [lines, setLines] = useState<QuoteLine[]>(() => (Array.isArray(initial.items) ? (initial.items as QuoteLine[]) : [{ name: "", qty: 1, unitPrice: 0, included: false }]));
  const line = (i: number, patch: Partial<QuoteLine>) => setLines((l) => l.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setBadField("");
    try {
      await onSubmit(readForm(e.currentTarget, fields, lines));
    } catch (err) {
      setError(errorText(err, lang));
      const field = fields.find((f) => err instanceof ApiError && err.message.startsWith(`${f.name} `));
      setBadField(field?.name ?? "");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="pl-form">
      {fields.map((f) => {
        const value = initial[f.name];
        const wide = f.wide || f.type === "textarea" || f.type === "multi" || f.type === "lines";
        const err = badField === f.name ? error : undefined;
        if (f.type === "check")
          return (
            <label key={f.name} className="pl-check self-end">
              <input type="checkbox" name={f.name} defaultChecked={value === true} />
              {f.label}
            </label>
          );
        if (f.type === "date")
          return (
            <div key={f.name} className="sm:col-span-2">
              <DateField name={f.name} defaultValue={String(value ?? "")} lang={lang} label={f.label} />
            </div>
          );
        if (f.type === "multi")
          return (
            <fieldset key={f.name} className="sm:col-span-2">
              <legend className="lg-label mb-2">{f.label}</legend>
              <div className="flex flex-wrap gap-2">
                {f.options?.map(([v, label]) => (
                  <label key={v} className="lg-chip pl-pick">
                    <input type="checkbox" name={f.name} value={v} defaultChecked={Array.isArray(value) && value.includes(v)} />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
          );
        if (f.type === "lines")
          return (
            <fieldset key={f.name} className="sm:col-span-2">
              <legend className="lg-label mb-2">{f.label}</legend>
              <div className="space-y-3">
                {lines.map((l, i) => (
                  <div key={i} className="grid gap-2 rounded-[var(--r-md)] border border-line-2 p-3 sm:grid-cols-[2fr_1fr_1.3fr_auto_auto] sm:items-end">
                    <Field label={t.name}>
                      <input className="lg-input" value={l.name} maxLength={120} onChange={(e) => line(i, { name: e.target.value })} />
                    </Field>
                    <Field label={t.qty}>
                      <input className="lg-input" type="number" min={0} inputMode="numeric" value={l.qty} onChange={(e) => line(i, { qty: Math.max(0, Math.trunc(Number(e.target.value) || 0)) })} />
                    </Field>
                    <Field label={t.unitPrice}>
                      <input className="lg-input" inputMode="decimal" defaultValue={toRupees(l.unitPrice)} onChange={(e) => line(i, { unitPrice: toPaisa(e.target.value) || 0 })} />
                    </Field>
                    <label className="pl-check">
                      <input type="checkbox" checked={l.included} onChange={(e) => line(i, { included: e.target.checked })} />
                      {t.includedLine}
                    </label>
                    <button type="button" className="lg-btn lg-btn--text !px-2" onClick={() => setLines((x) => x.filter((_, j) => j !== i))}>
                      {t.remove}
                    </button>
                  </div>
                ))}
              </div>
              <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm mt-2" onClick={() => setLines((x) => [...x, { name: "", qty: 1, unitPrice: 0, included: false }])}>
                {t.addLine}
              </button>
            </fieldset>
          );

        const common = { name: f.name, className: "lg-input", required: f.required, "aria-invalid": err ? true : undefined };
        return (
          <Field key={f.name} label={f.label} hint={f.hint} error={err} wide={wide}>
            {f.type === "select" ? (
              <select {...common} defaultValue={String(value ?? f.options?.[0]?.[0] ?? "")}>
                {f.options?.map(([v, label]) => (
                  <option key={v} value={v}>{label}</option>
                ))}
              </select>
            ) : f.type === "textarea" ? (
              <textarea {...common} rows={3} defaultValue={String(value ?? "")} />
            ) : f.type === "money" || f.type === "money?" ? (
              <input {...common} inputMode="decimal" pattern="[0-9,]*(\.[0-9]{1,2})?" defaultValue={f.type === "money?" && value === 0 ? "0" : toRupees(value)} />
            ) : f.type === "int" || f.type === "pct" ? (
              <input {...common} type="number" min={0} step={f.type === "pct" ? "0.01" : "1"} inputMode="decimal" defaultValue={String(value ?? "")} />
            ) : (
              <input {...common} type={f.type === "time" ? "time" : f.type === "datetime" ? "datetime-local" : "text"} defaultValue={String(value ?? "")} />
            )}
          </Field>
        );
      })}
      {error && !badField && <p className="lg-status sm:col-span-2" role="alert">{error}</p>}
      <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
        <button type="button" className="lg-btn lg-btn--ghost" onClick={onCancel}>{t.cancel}</button>
        <button type="submit" className="lg-btn lg-btn--accent" aria-busy={busy} disabled={busy}>{busy ? t.saving : submitLabel ?? t.save}</button>
      </div>
    </form>
  );
}

export function RecordManager<T extends { id: string }>({
  bench, kind, items, fields, canWrite, row, addLabel, defaults = {}, actions, empty,
}: {
  bench: Workbench;
  kind: Kind;
  items: T[];
  fields: FieldDef[];
  canWrite: boolean;
  /** how one record reads in the list */
  row: (item: T) => { title: ReactNode; meta?: ReactNode; aside?: ReactNode };
  addLabel: string;
  defaults?: Record<string, unknown>;
  /** extra controls on a row */
  actions?: (item: T) => ReactNode;
  empty?: ReactNode;
}) {
  const { lang, wid } = bench;
  const t = plannerText(lang);
  const [editing, setEditing] = useState<Row | "new" | null>(null);

  async function save(data: Record<string, unknown>) {
    if (editing === "new") await weddingApi.add(wid, kind, { ...defaults, ...data });
    else if (editing) await weddingApi.change(wid, kind, editing.id, data);
    await bench.reload();
    setEditing(null);
    bench.toast(t.saved);
  }

  async function remove(id: string) {
    if (!window.confirm(t.confirmRemove)) return;
    try {
      await weddingApi.drop(wid, kind, id);
      await bench.reload();
    } catch (e) {
      bench.toast(errorText(e, lang));
    }
  }

  return (
    <div className="space-y-3">
      {canWrite && (
        <button type="button" className="lg-btn lg-btn--accent lg-btn--sm no-print" onClick={() => setEditing("new")}>
          + {addLabel}
        </button>
      )}
      {!canWrite && <p className="lg-hint">{t.readOnly}</p>}
      {items.length === 0 ? (
        <Empty>{empty ?? t.empty}</Empty>
      ) : (
        <ul className="pl-rows">
          {items.map((it) => {
            const r = row(it);
            return (
              <li key={it.id} className="pl-row">
                <div className="pl-row-main">
                  <p className="font-medium">{r.title}</p>
                  {r.meta && <div className="text-sm text-muted">{r.meta}</div>}
                </div>
                {r.aside && <div className="text-right font-semibold tabular-nums">{r.aside}</div>}
                <div className="no-print flex flex-wrap items-center gap-1">
                  {actions?.(it)}
                  {canWrite && (
                    <>
                      <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => setEditing(it as unknown as Row)}>{t.edit}</button>
                      <button type="button" className="lg-btn lg-btn--text !px-2" onClick={() => remove(it.id)}>{t.remove}</button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && (
        <Sheet title={editing === "new" ? addLabel : t.edit} lang={lang} onClose={() => setEditing(null)}>
          <RecordForm fields={fields} initial={editing === "new" ? defaults : editing} lang={lang} onSubmit={save} onCancel={() => setEditing(null)} />
        </Sheet>
      )}
    </div>
  );
}
