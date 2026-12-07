/** The quotations a vendor sent for one of the couple's inquiries. Answering one, or copying it into the planner, is the couple's own tap. */
import { useState } from "react";
import { ClientQuoteCard } from "@/components/marketplace/QuoteCard";
import { errorText } from "@/components/planner/util";
import { plannerText } from "@/i18n/planner";
import { quoteText } from "@/i18n/quotes";
import { weddingApi } from "@/lib/plannerApi";
import { PLANNER_ENABLED } from "@/lib/features";
import { quoteApi, type VendorQuote } from "@/lib/quoteApi";
import type { Locale } from "@/lib/types";
import "@/styles/planner.css";
import "@/styles/quotes.css";

export function ClientQuotes({ lang, quotes, onChanged }: { lang: Locale; quotes: VendorQuote[]; onChanged?: () => void }) {
  const t = plannerText(lang);
  const [held, setHeld] = useState({ from: quotes, list: quotes });
  if (held.from !== quotes) setHeld({ from: quotes, list: quotes });
  const list = held.list;
  const [note, setNote] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);

  // an answer changes a quotation's state: read this inquiry's again
  const refresh = () => {
    onChanged?.();
    quoteApi
      .clientList()
      .then((all) => setHeld((h) => ({ ...h, list: all.filter((q) => h.list.some((m) => m.id === q.id)) })))
      .catch(() => {});
  };

  async function add(q: VendorQuote) {
    const say = (m: string) => setNote((x) => ({ ...x, [q.id]: m }));
    setBusy(true);
    try {
      const ws = await weddingApi.load();
      if (!ws.wedding || !ws.items) say(t.needPlan);
      else {
        const same = (x: typeof q.quotation) => JSON.stringify([x.vendorSlug, x.items.map((l) => [l.name, l.qty, l.unitPrice]), x.discount, x.serviceChargePct, x.taxPct, x.validUntil]);
        if (ws.items.quotation.some((x) => same(x) === same(q.quotation))) say(t.mk_alreadyAdded);
        else {
          await weddingApi.add(ws.wedding.id, "quotation", { ...q.quotation, status: "received" });
          say(t.mk_added);
        }
      }
    } catch (e) {
      say(errorText(e, lang));
    }
    setBusy(false);
  }

  if (!list.length) return null;
  return (
    <ul className="mt-3 space-y-2">
      {list.map((q) => (
        <li key={q.id}>
          <ClientQuoteCard
            lang={lang}
            quote={q}
            onChanged={refresh}
            extra={
              PLANNER_ENABLED && q.status !== "withdrawn" && (
                <button type="button" className="lg-btn lg-btn--text !px-2" disabled={busy} onClick={() => void add(q)}>{quoteText(lang).addToPlan}</button>
              )
            }
          />
          {note[q.id] && <p className="lg-status mt-2" role="status">{note[q.id]}</p>}
        </li>
      ))}
    </ul>
  );
}
