/**
 * "My invitation": every invitation design as a live preview, with Use (choose it for this account) and Edit (open the editor on it).
 * The chosen design and the wedding details are the account's own (stored under it and kept on the server), for couples and admins alike.
 */
import { useMemo, useState, useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { SvgDefs } from "../materials/SvgDefs";
import { TemplatePreview } from "../invitation/TemplatePreviews";
import { useInView } from "../motion/reveals";
import { useFinePointer } from "../motion/useReducedMotion";
import { TEMPLATES, isTemplateSlug, type TemplateInfo } from "@/data/templateRegistry";
import { getSelectedTemplate, setSelectedTemplate } from "@/data/weddingData";
import { useWeddingData } from "@/data/useWedding";
import { accountText } from "@/i18n/account";
import { subscribeAccount } from "@/lib/account";
import { stationeryPath } from "@/lib/stationeryPaths";
import type { Locale } from "@/lib/types";
import { invitationUrl } from "@/templates/nepal/actions";
import "@/styles/stationery.css";
import "@/styles/dashboard-templates.css";

/** the chosen design of the signed-in account (live) */
function useChosen(): string {
  return useSyncExternalStore(
    (cb) => {
      const off = subscribeAccount(cb);
      window.addEventListener("lagan-template", cb);
      return () => {
        off();
        window.removeEventListener("lagan-template", cb);
      };
    },
    () => getSelectedTemplate() ?? "",
    () => "",
  );
}

function Card({ t, lang, chosen, onUse }: { t: TemplateInfo; lang: Locale; chosen: boolean; onUse: (slug: string) => void }) {
  const x = accountText(lang);
  const data = useWeddingData(t.slug);
  const fine = useFinePointer();
  const [hover, setHover] = useState(false);
  const [ref, seen] = useInView<HTMLElement>({ threshold: 0.5 });
  const active = fine ? hover : seen;
  return (
    <li>
      <article ref={ref} className="dt-card" data-chosen={chosen ? "" : undefined} onPointerEnter={() => setHover(true)} onPointerLeave={() => setHover(false)} onFocus={() => setHover(true)} onBlur={() => setHover(false)}>
        <Link to={stationeryPath(lang, t.slug)} target="_blank" rel="noreferrer" tabIndex={-1} aria-hidden="true" className="dt-stage">
          <span className="st-root st-card-stage" data-slug={t.slug}>
            <TemplatePreview slug={t.slug} data={data} active={active} />
          </span>
          {chosen && <span className="dt-flag">{x.tplInUse}</span>}
        </Link>
        <div className="dt-body">
          <h3>{t.name}</h3>
          <p className="dt-hi" lang="hi">
            {t.hindi}
            {t.category ? <span> · {t.category}</span> : null}
          </p>
          <p className="dt-tag">{t.tagline}</p>
          <div className="dt-actions">
            <button type="button" className={chosen ? "lg-btn lg-btn--ghost lg-btn--sm" : "lg-btn lg-btn--accent lg-btn--sm"} onClick={() => onUse(t.slug)} aria-pressed={chosen} disabled={chosen}>
              {chosen ? x.tplInUse : x.tplUse}
            </button>
            <Link to={stationeryPath(lang, t.slug)} target="_blank" rel="noreferrer" className="lg-btn lg-btn--ghost lg-btn--sm">
              {x.tplPreview}
            </Link>
            <Link to={stationeryPath(lang, "editor")} onClick={() => onUse(t.slug)} className="lg-btn lg-btn--ghost lg-btn--sm">
              {x.tplEdit}
            </Link>
          </div>
        </div>
      </article>
    </li>
  );
}

export default function TemplatesPanel({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const x = accountText(lang);
  const chosen = useChosen();
  const [q, setQ] = useState("");
  const wedding = useWeddingData(chosen || undefined);
  // until the account picks a design, the card shows the first one (the same one the share link opens)
  const current = (isTemplateSlug(chosen) ? TEMPLATES.find((t) => t.slug === chosen) : undefined) ?? TEMPLATES.find((t) => t.slug === "love-letters") ?? TEMPLATES[0];
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return TEMPLATES.filter((t) => !n || `${t.name} ${t.hindi} ${t.category ?? ""} ${t.tagline}`.toLowerCase().includes(n));
  }, [q]);

  const use = (slug: string) => {
    if (slug === chosen) return;
    setSelectedTemplate(slug);
    window.dispatchEvent(new Event("lagan-template"));
    onToast(x.tplChosen);
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invitationUrl(wedding, lang, current.slug));
      onToast(x.templatesCopied);
    } catch {
      onToast("Copy is blocked in this browser.");
    }
  };

  return (
    <div className="dt">
      <SvgDefs />
      <header className="dt-head">
        <div>
          <h2 className="font-display text-2xl text-ink">{x.templatesTitle}</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">{x.templatesLede}</p>
        </div>
        <label className="dt-search">
          <span className="sr-only">{x.tplSearch}</span>
          <input className="acc-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.tplSearch} />
        </label>
      </header>

      <section className="dt-now" aria-label={x.templatesNow}>
        <div>
          <p className="dt-now-k">{x.templatesNow}</p>
          <p className="dt-now-v">{current.name}</p>
          <p className="dt-now-s">
            {wedding.groom.shortName} · {wedding.bride.shortName}
          </p>
        </div>
        <div className="dt-now-actions">
          <Link to={stationeryPath(lang, "editor")} className="lg-btn lg-btn--accent lg-btn--sm">
            {x.templatesEdit}
          </Link>
          <Link to={stationeryPath(lang, current.slug)} target="_blank" rel="noreferrer" className="lg-btn lg-btn--ghost lg-btn--sm">
            {x.tplPreview}
          </Link>
          <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm" onClick={copy}>
            {x.templatesShare}
          </button>
        </div>
      </section>

      <h3 className="dt-h3">{x.templatesAll}</h3>
      {list.length === 0 ? (
        <p className="acc-empty">{x.tplNone}</p>
      ) : (
        <ul className="dt-grid">
          {list.map((t) => (
            <Card key={t.slug} t={t} lang={lang} chosen={t.slug === chosen} onUse={use} />
          ))}
        </ul>
      )}
    </div>
  );
}
