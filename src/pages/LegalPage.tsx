import { Fragment } from "react";
import { DRAFT_NOTE, ENGLISH_ONLY, LEGAL, LEGAL_META, type LegalSlug } from "@/content/legal";
import { getDict } from "@/i18n";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";

/** text with its {{unconfirmed}} parts highlighted, so none of them can be published unnoticed */
function Text({ s }: { s: string }) {
  return (
    <>
      {s.split(/(\{\{[^}]+\}\})/).map((part, i) =>
        part.startsWith("{{") ? (
          <mark key={i} className="rounded bg-[#fbe9c2] px-1 text-ink">
            [{part.slice(2, -2)}]
          </mark>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}

/** /<lang>/privacy-policy and /<lang>/terms-and-conditions */
export function LegalPage({ lang, slug }: { lang: Locale; slug: LegalSlug }) {
  const d = getDict(lang);
  const meta = LEGAL_META[slug][lang];
  const doc = LEGAL[slug];
  useDocumentMeta({ title: `${meta.title} · ${d.brand.name}`, description: meta.description });
  const hasDraft = JSON.stringify(doc).includes("{{");

  return (
    <article className="lg-wrap lg-sec mx-auto max-w-3xl">
      <h1 className="lg-h1">{meta.title}</h1>
      {ENGLISH_ONLY[lang] && <p className="lg-lede mt-4">{ENGLISH_ONLY[lang]}</p>}
      <div lang="en" className="mt-6 space-y-8 text-[17px] leading-relaxed text-ink">
        <p className="text-sm text-muted">Last updated: {doc.updated}</p>
        {hasDraft && (
          <p role="note" className="rounded-[var(--r-md)] border border-line-2 bg-blush p-4 text-sm text-muted">
            {DRAFT_NOTE}
          </p>
        )}
        {doc.intro.map((p, i) => (
          <p key={i}>
            <Text s={p} />
          </p>
        ))}
        {doc.sections.map((s) => (
          <section key={s.h}>
            <h2 className="lg-h3">{s.h}</h2>
            {s.p?.map((p, i) => (
              <p key={i} className="mt-3">
                <Text s={p} />
              </p>
            ))}
            {s.list && (
              <ul className="mt-3 list-disc space-y-2 pl-6">
                {s.list.map((li, i) => (
                  <li key={i}>
                    <Text s={li} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </article>
  );
}
