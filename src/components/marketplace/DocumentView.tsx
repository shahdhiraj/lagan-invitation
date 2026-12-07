/** The printed page on screen, and the buttons that save it. The page comes from the server, the same one the PDF is made from. */
import { useRef, useState } from "react";
import { errorText } from "@/components/planner/util";
import { quoteText } from "@/i18n/quotes";
import { ApiError } from "@/lib/api";
import type { Locale } from "@/lib/types";
import "@/styles/quotes.css";

export const LANG_NAMES: [Locale, string][] = [["en", "English"], ["ne", "नेपाली"], ["hi", "हिन्दी"]];

export function LangPick({ lang, value, onChange }: { lang: Locale; value: Locale; onChange: (v: Locale) => void }) {
  const t = quoteText(lang);
  return (
    <label className="qt-lang">
      <span className="lg-label">{t.docLang}</span>
      <select className="lg-input" value={value} onChange={(e) => onChange(e.target.value as Locale)}>
        {LANG_NAMES.map(([v, name]) => <option key={v} value={v}>{name}</option>)}
      </select>
    </label>
  );
}

/** fetches the file with the signed-in cookie and saves it, so that a failure is said in words rather than opened as a page */
export async function savePdf(path: string) {
  let res: Response;
  try {
    res = await fetch(path, { credentials: "same-origin" });
  } catch {
    throw new ApiError(0, "offline", "The Lagan server could not be reached.");
  }
  if (!res.ok) {
    const e = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
    throw new ApiError(res.status, e.error ?? "error", e.message ?? "The PDF could not be made.");
  }
  const url = URL.createObjectURL(await res.blob());
  const a = document.createElement("a");
  a.href = url;
  a.download = /filename="([^"]+)"/.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? "Lagan_document.pdf";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function PdfButton({ lang, path, className = "lg-btn lg-btn--accent lg-btn--sm !min-h-11" }: { lang: Locale; path: string; className?: string }) {
  const t = quoteText(lang);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <button
        type="button"
        className={className}
        disabled={busy}
        aria-busy={busy}
        onClick={async () => {
          setBusy(true);
          setError("");
          try {
            await savePdf(path);
          } catch (e) {
            setError(errorText(e, lang));
          }
          setBusy(false);
        }}
      >
        {busy ? t.preparing : t.download}
      </button>
      {error && <p className="lg-status w-full" role="alert">{error}</p>}
    </>
  );
}

/** sandboxed with nothing allowed but printing from here: the page runs no script of its own */
export function DocumentFrame({ lang, html }: { lang: Locale; html: string }) {
  const t = quoteText(lang);
  const ref = useRef<HTMLIFrameElement>(null);
  return (
    <div className="grid gap-2">
      <iframe ref={ref} className="qt-frame" title={t.preview} sandbox="allow-same-origin allow-modals" srcDoc={html} />
      <button type="button" className="lg-btn lg-btn--text justify-self-end !px-3" onClick={() => ref.current?.contentWindow?.print()}>{t.print}</button>
    </div>
  );
}
