/** The platform's letterhead and footer, and the vendor registration details waiting to be checked. Nothing here is pre-filled with invented contacts. */
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Card, Empty, Field, Loading } from "@/components/planner/ui";
import { errorText, filled, stampDate } from "@/components/planner/util";
import { quoteText, type QuoteKey } from "@/i18n/quotes";
import { quoteApi, type PlatformAdmin, type PlatformSettings } from "@/lib/quoteApi";
import type { Locale } from "@/lib/types";

const FIELDS: [keyof PlatformSettings, QuoteKey, number][] = [
  ["brandName", "brandName", 40], ["tagline", "tagline", 80], ["motto", "motto", 60], ["legalName", "legalName", 100], ["phone", "phone", 30], ["phone2", "phone2", 30],
  ["email", "email", 120], ["website", "website", 120], ["address", "address", 160], ["pan", "pan", 30], ["vat", "vat", 30], ["footerNote", "footerNote", 120],
];

export function DocumentSettingsPanel({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const t = quoteText(lang);
  const [data, setData] = useState<PlatformAdmin | { error: string } | null>(null);
  const [n, setN] = useState(0);
  const reload = useCallback(() => setN((x) => x + 1), []);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    quoteApi.platform().then((d) => live && setData(d)).catch((e) => live && setData({ error: errorText(e, lang) }));
    return () => {
      live = false;
    };
  }, [n, lang]);

  if (data === null) return <Loading lang={lang} />;
  if ("error" in data) return <p className="lg-status" role="alert">{data.error}</p>;

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError("");
    try {
      await quoteApi.savePlatform(Object.fromEntries([...form.entries()].map(([k, v]) => [k, String(v)])) as Partial<PlatformSettings>);
      onToast(t.saved);
      reload();
    } catch (err) {
      setError(errorText(err, lang));
    }
  }

  async function review(userId: number, approve: boolean) {
    try {
      await quoteApi.reviewIdentity(userId, approve);
      reload();
    } catch (e) {
      onToast(errorText(e, lang));
    }
  }

  return (
    <div className="grid gap-4">
      <Card title={t.platformTitle}>
        {data.missing.length > 0 && <p className="lg-status mb-3" role="status">{filled(t.platformMissing, { fields: data.missing.map((f) => t[f as QuoteKey]).join(", ") }, lang)}</p>}
        <form key={n} className="pl-form" onSubmit={submit}>
          {FIELDS.map(([name, word, max]) => (
            <Field key={name} label={t[word]}>
              <input className="lg-input" name={name} maxLength={max} defaultValue={data.settings[name] ?? ""} />
            </Field>
          ))}
          <Field label={t.disclaimer} wide>
            <textarea className="lg-input" name="disclaimer" rows={3} maxLength={600} defaultValue={data.settings.disclaimer ?? ""} />
          </Field>
          {error && <p className="lg-status sm:col-span-2" role="alert">{error}</p>}
          <div className="sm:col-span-2">
            <button type="submit" className="lg-btn lg-btn--accent">{t.save}</button>
          </div>
        </form>
        {data.history.length > 0 && (
          <details className="qt-fold mt-3">
            <summary>{t.history}</summary>
            <ul className="text-sm text-muted">
              {data.history.map((h) => <li key={h.id}>{stampDate(h.at, lang)}{h.by ? ` · ${h.by}` : ""}</li>)}
            </ul>
          </details>
        )}
      </Card>
      <Card title={t.identityQueue}>
        {data.pending.length === 0 ? (
          <Empty>{t.nothingWaiting}</Empty>
        ) : (
          <ul className="pl-rows">
            {data.pending.map((p) => (
              <li key={p.userId} className="pl-row">
                <div className="pl-row-main">
                  <strong>{p.business}</strong>
                  {(["legalName", "pan", "vat"] as const).map((f) => (
                    <p key={f} className="text-sm">
                      {t[f]}: {p.current[f] || "—"} → <strong>{p.wanted[f] || "—"}</strong>
                    </p>
                  ))}
                </div>
                <button type="button" className="lg-btn lg-btn--accent lg-btn--sm !min-h-11" onClick={() => void review(p.userId, true)}>{t.approve}</button>
                <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => void review(p.userId, false)}>{t.reject}</button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
