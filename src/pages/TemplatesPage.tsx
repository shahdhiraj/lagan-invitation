/**
 * /<lang>/invitations/templates: the stationery showroom. Each preview is built from the real material components (the same envelope, wax,
 * paper and typewriter photograph as the invitations) and responds to hover or focus; nothing here is a screenshot.
 */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SvgDefs } from "@/components/materials/SvgDefs";
import { MotionStage } from "@/components/motion/ParallaxLayer";
import { TemplatePreview } from "@/components/invitation/TemplatePreviews";
import type { Locale } from "@/lib/types";
import { getSelectedTemplate, setSelectedTemplate } from "@/data/weddingData";
import { useWeddingData } from "@/data/useWedding";
import { TEMPLATES, type TemplateInfo, type TemplateSlug } from "@/data/templateRegistry";
import { useDocumentMeta } from "@/lib/useDocumentMeta";

const NUMBER_WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
/** the gallery says how many templates there are in words, counted from the registry so it never goes stale */
const countWord = (n: number) => NUMBER_WORDS[n] ?? String(n);
import { useLang } from "@/lib/useLang";
import { stationeryPath } from "@/lib/stationeryPaths";
import "@/styles/stationery.css";

function Row({ t, i, selected, onUse, lang }: { lang: Locale; t: TemplateInfo; i: number; selected: boolean; onUse: (s: TemplateSlug) => void }) {
  const data = useWeddingData(t.slug);
  return (
    <article className="st-gal-row" data-flip={i % 2 ? "" : undefined} data-slug={t.slug} style={{ ["--accent" as string]: t.accent }}>
      <div className="st-gal-stage">
        <MotionStage>
          <TemplatePreview slug={t.slug} data={data} />
        </MotionStage>
      </div>
      <div className="st-gal-copy">
        <p className="st-gal-index st-bodoni" aria-hidden="true">
          {String(i + 1).padStart(2, "0")}
        </p>
        <h2 className="st-gal-name st-bodoni">{t.name}</h2>
        <p className="st-gal-hindi st-deva-display" lang="hi">
          {t.hindi}
        </p>
        <p className="st-gal-tag st-cormorant">{t.tagline}</p>
        <p className="st-gal-desc">{t.experience}</p>
        <ul className="st-gal-mats" aria-label="Materials">
          {t.materials.map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        <div className="st-gal-actions">
          <Link className="st-btn st-btn-ghost" to={stationeryPath(lang, t.slug)}>
            Preview
          </Link>
          <button type="button" className="st-btn st-btn-solid" onClick={() => onUse(t.slug)}>
            {selected ? "Selected · Edit" : "Use Template"}
          </button>
        </div>
      </div>
    </article>
  );
}

export function TemplatesPage() {
  useDocumentMeta({ title: "Stationery templates · Lagan", description: `${countWord(TEMPLATES.length)} royal, animated wedding invitation experiences sharing one set of wedding details.` });
  const navigate = useNavigate();
  const lang = useLang() ?? "en";
  const [selected, setSelected] = useState<string | null>(() => getSelectedTemplate());
  const use = (slug: TemplateSlug) => {
    setSelectedTemplate(slug);
    setSelected(slug);
    navigate(stationeryPath(lang, "editor"));
  };
  return (
    <div className="st-root st-gallery" lang="en">
      <SvgDefs />
      <header className="st-gal-head">
        <Link to={`/${lang}/invitations#stationery`} className="st-nav-btn">
          <span aria-hidden="true">←</span> Invitations
        </Link>
        <Link to={stationeryPath(lang, "editor")} className="st-nav-btn">
          Edit the invitation
        </Link>
      </header>
      <main style={{ display: "contents" }}>
      <section className="st-gal-hero">
        <p className="st-gal-eyebrow st-cormorant">The stationery showroom</p>
        <h1 className="st-bodoni">{countWord(TEMPLATES.length)} invitations you can hold</h1>
        <p className="st-gal-lede">
          Paper, wax, velvet and brass, opened the way they open in a room. Every template reads the same wedding details, so choosing one never changes what your guests are told.
        </p>
      </section>
      {TEMPLATES.map((t, i) => (
        <Row key={t.slug} t={t} i={i} selected={selected === t.slug} onUse={use} lang={lang} />
      ))}
      </main>
      <footer className="st-gal-foot">
        <p className="st-cormorant">Material photographs: Wikimedia Commons (credits in /public/stationery/README.md).</p>
      </footer>
      <div className="st-grain" aria-hidden="true" />
    </div>
  );
}
