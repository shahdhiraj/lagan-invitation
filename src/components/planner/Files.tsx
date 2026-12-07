/** The wedding's files: a list with upload, download and delete, and a button for the files on one record. */
import { useState, type FormEvent, type ReactNode } from "react";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { num } from "@/lib/format";
import { weddingApi } from "@/lib/plannerApi";
import { DOCUMENT_ACCEPT, DOCUMENT_CATEGORIES, DOCUMENT_LIMITS, MONEY_DOCUMENTS, type DocumentCategory, type WeddingDocument } from "@/planner/documents";
import { canSeeFinance, canWrite } from "@/planner/permissions";
import type { Kind } from "@/planner/types";
import { Empty, Sheet } from "./ui";
import type { SectionProps } from "./sections/shared";
import { errorText } from "./util";

/** what this role may add; the server decides again */
function categoriesFor(p: SectionProps, kind?: Kind): DocumentCategory[] {
  return DOCUMENT_CATEGORIES.filter((c) => {
    const money = MONEY_DOCUMENTS.includes(c);
    if (money && !canSeeFinance(p.role)) return false;
    if (kind) return canWrite(p.role, kind);
    return money ? canWrite(p.role, "quotation") : ["owner", "bride", "groom", "planner"].includes(p.role);
  });
}

const size = (bytes: number) => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`);

export function FileList({
  p, docs, kind, itemId, only, extra,
}: {
  p: SectionProps;
  docs: WeddingDocument[];
  /** the record the files hang on, when there is one */
  kind?: Kind;
  itemId?: string;
  /** uploads here are always of this category */
  only?: DocumentCategory;
  extra?: (d: WeddingDocument) => ReactNode;
}) {
  const { lang, wid } = p.bench;
  const t = plannerText(lang);
  const [busy, setBusy] = useState(false);
  const allowed = categoriesFor(p, kind).filter((c) => !only || c === only);

  async function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    if (!(file instanceof File) || !file.size) return;
    if (file.size > DOCUMENT_LIMITS.fileBytes) return p.bench.toast(t.fileTooBig);
    setBusy(true);
    try {
      await weddingApi.upload(wid, file, String(data.get("category")), itemId);
      form.reset();
      await p.bench.reload();
      p.bench.toast(t.saved);
    } catch (err) {
      p.bench.toast(errorText(err, lang));
    }
    setBusy(false);
  }

  async function remove(id: string) {
    if (!window.confirm(t.confirmRemove)) return;
    try {
      await weddingApi.removeDocument(wid, id);
      await p.bench.reload();
    } catch (err) {
      p.bench.toast(errorText(err, lang));
    }
  }

  return (
    <div className="space-y-3 text-left text-sm font-normal text-ink">
      {docs.length ? (
        <ul className="pl-rows">
          {docs.map((d) => (
            <li key={d.id} className="pl-row">
              <div className="pl-row-main">
                <p className="break-words font-medium">{d.filename}</p>
                <p className="text-muted">{t[`doc_${d.category}` as PlannerKey]} · {size(d.size)}</p>
              </div>
              <div className="no-print flex flex-wrap items-center gap-1">
                {extra?.(d)}
                <a className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" href={weddingApi.documentUrl(wid, d.id)} download={d.filename}>{t.fileDownload}</a>
                {d.canDelete && <button type="button" className="lg-btn lg-btn--text !px-2" onClick={() => void remove(d.id)}>{t.remove}</button>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{t.empty}</Empty>
      )}
      {allowed.length > 0 && (
        <form onSubmit={upload} className="no-print grid gap-2 sm:flex sm:flex-wrap sm:items-end">
          {allowed.length > 1 ? (
            <label className="lg-field">
              <span className="lg-label">{t.fileKind}</span>
              <select className="lg-input" name="category">{allowed.map((c) => <option key={c} value={c}>{t[`doc_${c}` as PlannerKey]}</option>)}</select>
            </label>
          ) : (
            <input type="hidden" name="category" value={allowed[0]} />
          )}
          <label className="lg-field min-w-0 flex-1">
            <span className="lg-label">{t.fileChoose}</span>
            <input className="lg-input min-w-0 !py-2.5" type="file" name="file" accept={DOCUMENT_ACCEPT} required />
          </label>
          <button type="submit" className="lg-btn lg-btn--accent" aria-busy={busy} disabled={busy}>{busy ? t.saving : t.fileAdd}</button>
        </form>
      )}
      <p className="lg-hint">{t.fileHint}</p>
    </div>
  );
}

export function FilesButton({ p, kind, itemId, title }: { p: SectionProps; kind: Kind; itemId: string; title: string }) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const [open, setOpen] = useState(false);
  const docs = p.documents.filter((d) => d.itemId === itemId);
  // nothing to show and nothing this role could add
  if (!docs.length && !categoriesFor(p, kind).length) return null;
  return (
    <>
      <button type="button" className="lg-btn lg-btn--text no-print !px-2" onClick={() => setOpen(true)}>
        {t.filesTitle}
        {docs.length ? ` (${num(docs.length, lang)})` : ""}
      </button>
      {open && (
        <Sheet title={`${t.filesTitle}: ${title}`} lang={lang} onClose={() => setOpen(false)}>
          <FileList p={p} docs={docs} kind={kind} itemId={itemId} />
        </Sheet>
      )}
    </>
  );
}
