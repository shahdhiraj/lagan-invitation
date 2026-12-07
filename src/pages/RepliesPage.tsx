import { Link, useParams, useSearchParams } from "react-router-dom";
import { getDict } from "@/i18n";
import { formatAd, formatBs } from "@/lib/bsdate";
import { num, pick } from "@/lib/format";
import { getInvitation, listRsvps } from "@/lib/repo/invites";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { InviteLinkBuilder } from "@/components/invite/InviteLinkBuilder";
import { NotFoundPage } from "./NotFoundPage";

/**
 * The couple's view of guest replies, opened with the secret host link (?key=…).
 */
export function RepliesPage({ lang }: { lang: Locale }) {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const key = searchParams.get("key") ?? "";
  const d = getDict(lang);

  useDocumentMeta({ title: `${d.replies.metaTitle} · ${d.brand.name}` });

  const loaded = useAsyncData(async () => {
    if (!slug) return null;
    const [inv, rsvps] = await Promise.all([getInvitation(slug), listRsvps(slug, key)]);
    if (!inv || !rsvps) return null;
    return { inv, rsvps };
  }, [slug, key]);

  if (loaded.status === "loading") return <div className="lg-wrap lg-sec text-muted">…</div>;
  if (loaded.status === "error") return <div className="lg-wrap lg-sec text-err">{loaded.error.message}</div>;
  if (!loaded.data) return <NotFoundPage />;

  const { inv, rsvps } = loaded.data;
  const t = d.replies;
  const coming = rsvps.filter((r) => r.attending);
  const people = coming.reduce((s, r) => s + r.guests, 0);
  const cName = (k: string) => d.ceremonies[k as keyof typeof d.ceremonies] ?? k;
  const perCeremony = inv.ceremonies.map((c) => ({
    key: c.key,
    people: coming.filter((r) => r.ceremonies.includes(c.key)).reduce((s, r) => s + r.guests, 0),
  }));
  const max = Math.max(1, ...perCeremony.map((p) => p.people));
  const guestPath = `/${lang}/i/${inv.slug}`;
  const dateOf = (ts: string) => {
    const iso = new Date(Date.parse(ts) + (5 * 60 + 45) * 60_000).toISOString().slice(0, 10);
    return `${formatBs(iso, lang)} · ${formatAd(iso, lang)}`;
  };

  return (
    <div className="lg-wrap lg-sec--tight">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="lg-h1">{t.title}</h1>
          <p className="text-lg text-muted">
            {pick(inv, "partner_one", lang)} {d.invite.and} {pick(inv, "partner_two", lang)}
          </p>
        </div>
        <Link to={guestPath} className="lg-btn lg-btn--ghost">
          {t.viewCard} →
        </Link>
      </div>
      <p className="mt-4 flex items-start gap-2 rounded-[var(--r-md)] bg-blush-100 px-4 py-3 text-sm">
        <svg className="mt-1 shrink-0" width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M7 9V6a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
        {t.privateNote}
      </p>

      <dl className="mt-6 grid grid-cols-3 gap-3">
        {[
          [t.coming, coming.length],
          [t.declined, rsvps.length - coming.length],
          [t.people, people],
        ].map(([label, value]) => (
          <div key={String(label)} className="lg-card lg-card--blush !p-5">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="mt-1 font-sans text-[40px] font-semibold leading-none tracking-[-0.05em] text-accent">{num(value as number, lang)}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
        <section aria-labelledby="per-ceremony" className="lg-card lg-card--blush">
          <h2 id="per-ceremony" className="lg-h3">{t.perCeremony}</h2>
          <ul className="mt-3 space-y-3">
            {perCeremony.map((p) => (
              <li key={p.key}>
                <div className="flex justify-between text-[15px]">
                  <span>{cName(p.key)}</span>
                  <span className="font-semibold tabular-nums">{num(p.people, lang)}</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-blush-200" aria-hidden="true">
                  <div className="h-full rounded-full bg-accent" style={{ width: `${(p.people / max) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="share" className="lg-card lg-card--blush">
          <h2 id="share" className="lg-h3">{t.shareTitle}</h2>
          <p className="mb-3 text-[15px] text-muted">{t.shareBody}</p>
          <InviteLinkBuilder path={guestPath} label={t.personalLabel} placeholder={t.personalPlaceholder} copyLabel={t.copy} copiedLabel={t.copied} />
        </section>
      </div>

      <section aria-labelledby="list" className="mt-6">
        <h2 id="list" className="sr-only">{t.title}</h2>
        {rsvps.length === 0 ? (
          <p className="lg-card lg-card--blush text-center text-muted">{t.none}</p>
        ) : (
          <div className="overflow-x-auto rounded-[var(--r-xl)] bg-blush">
            <table className="w-full min-w-[720px] text-left text-[15px]">
              <thead className="border-b border-line-2 text-sm text-muted">
                <tr>
                  {[t.thName, t.thReply, t.thPeople, t.thCeremonies, t.thMessage, t.thWhen].map((h) => (
                    <th key={h} scope="col" className="px-3 py-2 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line-2">
                {rsvps.map((r) => (
                  <tr key={r.id} className="align-top">
                    <td className="px-3 py-2">
                      <span className="font-medium">{r.guest_name}</span>
                      {r.phone && <a href={`tel:${r.phone.replace(/[^\d+]/g, "")}`} className="block text-sm text-muted underline-offset-2 hover:underline">{r.phone}</a>}
                    </td>
                    <td className="px-3 py-2">
                      <span className={`lg-tag ${r.attending ? "lg-tag--ok" : "!bg-blocked !text-muted"}`}>
                        {r.attending ? t.yes : t.no}
                      </span>
                    </td>
                    <td className="px-3 py-2 tabular-nums">{num(r.guests, lang)}</td>
                    <td className="px-3 py-2">{r.ceremonies.map(cName).join(", ")}</td>
                    <td className="max-w-xs px-3 py-2 text-muted">{r.message}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-sm text-muted">{dateOf(r.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
