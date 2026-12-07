/** The family's comments on one record. The server only sends a comment to someone who can see that record. */
import { useState } from "react";
import { plannerText } from "@/i18n/planner";
import { num } from "@/lib/format";
import { weddingApi } from "@/lib/plannerApi";
import { Sheet } from "./ui";
import { can, type SectionProps } from "./sections/shared";
import { errorText } from "./util";

export function CommentButton({ p, itemId, title }: { p: SectionProps; itemId: string; title: string }) {
  const { lang } = p.bench;
  const t = plannerText(lang);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const list = p.items.comment.filter((c) => c.itemId === itemId);

  async function add() {
    setBusy(true);
    try {
      await weddingApi.add(p.bench.wid, "comment", { itemId, text });
      setText("");
      await p.bench.reload();
    } catch (e) {
      p.bench.toast(errorText(e, lang));
    }
    setBusy(false);
  }

  return (
    <>
      <button type="button" className="lg-btn lg-btn--text no-print !px-2" onClick={() => setOpen(true)}>
        {t.comments}
        {list.length ? ` (${num(list.length, lang)})` : ""}
      </button>
      {open && (
        <Sheet title={`${t.comments}: ${title}`} lang={lang} onClose={() => setOpen(false)}>
          <ul className="mb-3 space-y-2">
            {list.map((c) => (
              <li key={c.id} className="rounded-[var(--r-md)] bg-blush px-3 py-2 text-left text-sm font-normal text-ink">
                <p className="font-semibold">{c.author}</p>
                <p className="whitespace-pre-wrap break-words">{c.text}</p>
              </li>
            ))}
          </ul>
          {can(p, "comment") && (
            <>
              <textarea className="lg-input" rows={2} maxLength={600} aria-label={t.addComment} value={text} onChange={(e) => setText(e.target.value)} />
              <button type="button" className="lg-btn lg-btn--accent mt-2" disabled={busy || !text.trim()} onClick={add}>{t.addComment}</button>
            </>
          )}
        </Sheet>
      )}
    </>
  );
}
