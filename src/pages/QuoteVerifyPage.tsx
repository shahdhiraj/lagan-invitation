/** /quotation/verify/:token, the link behind the code printed on a quotation. It says whether the document is real and current, and nothing about the customer. */
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { StatusPill } from "@/components/marketplace/QuoteCard";
import { Loading } from "@/components/planner/ui";
import { errorText, stampDate, dateText } from "@/components/planner/util";
import { quoteText } from "@/i18n/quotes";
import { ApiError } from "@/lib/api";
import { quoteApi, type Verification } from "@/lib/quoteApi";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import "@/styles/quotes.css";

export function QuoteVerifyPage({ lang }: { lang: Locale }) {
  const t = quoteText(lang);
  const { token = "" } = useParams();
  const [state, setState] = useState<Verification | "none" | { error: string } | null>(null);
  useDocumentMeta({ title: `${t.verifyTitle} · Lagan`, lang });

  useEffect(() => {
    let live = true;
    quoteApi
      .verify(token)
      .then((v) => live && setState(v))
      .catch((e) => live && setState(e instanceof ApiError && e.status === 404 ? "none" : { error: errorText(e, lang) }));
    return () => {
      live = false;
    };
  }, [token, lang]);

  return (
    <div className="lg-wrap lg-sec--tight max-w-2xl">
      <h1 className="lg-h2">{t.verifyTitle}</h1>
      <div className="mt-5" aria-live="polite">
        {state === null ? (
          <Loading lang={lang} />
        ) : state === "none" ? (
          <p className="lg-status">{t.verifyNo}</p>
        ) : "error" in state ? (
          <p className="lg-status" role="alert">{state.error}</p>
        ) : (
          <div className="qt-card">
            <p className="font-semibold">{t.verifyOk}</p>
            <dl className="mt-3 divide-y divide-line-2">
              {(
                [
                  [t.reference, state.reference],
                  [t.vendor, state.vendor],
                  [t.type, t.typeVendor],
                  [t.issuedOn, stampDate(state.issuedAt, lang)],
                  [t.version, `V${state.version}`],
                  [t.validUntil, dateText(state.validUntil, lang) || "—"],
                  [t.status, <StatusPill key="s" lang={lang} status={state.status} />],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex flex-wrap justify-between gap-2 py-2">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="lg-hint mt-3">{t.verifyPrivacy}</p>
          </div>
        )}
      </div>
    </div>
  );
}
