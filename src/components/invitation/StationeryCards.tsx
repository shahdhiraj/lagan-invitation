/**
 * The five template cards on the invitations page: a framed live preview, the name and one line, then a Preview button (and
 * a quiet pencil that opens the editor with this template chosen). The preview opens when the card is hovered or focused; on
 * a touch screen (no hover) it opens once the card scrolls into view. Loaded lazily (it carries the envelope, paper and
 * typewriter code), so the invitations page stays light until it is near.
 */
import { useState } from "react";
import { Link } from "react-router-dom";
import { SvgDefs } from "./../materials/SvgDefs";
import { TemplatePreview } from "./TemplatePreviews";
import { useInView } from "../motion/reveals";
import { useFinePointer } from "../motion/useReducedMotion";
import { TEMPLATES, type TemplateInfo } from "@/data/templateRegistry";
import { setSelectedTemplate } from "@/data/weddingData";
import { useWeddingData } from "@/data/useWedding";
import { stationeryPath } from "@/lib/stationeryPaths";
import type { Locale } from "@/lib/types";

export type CardLabels = { preview: string; customize: string };

const Arrow = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 8h10M9 4l4 4-4 4" />
  </svg>
);
const Pencil = () => (
  <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3.5 16.5l.8-3.6L13.6 3.6a1.6 1.6 0 0 1 2.3 0l.5.5a1.6 1.6 0 0 1 0 2.3L7.1 15.7l-3.6.8z" />
    <path d="M12 5.2l2.8 2.8" />
  </svg>
);

function Card({ t, index, lang, labels }: { t: TemplateInfo; index: number; lang: Locale; labels: CardLabels }) {
  const data = useWeddingData(t.slug);
  const fine = useFinePointer();
  const [hover, setHover] = useState(false);
  const [ref, seen] = useInView<HTMLElement>({ threshold: 0.6 });
  const active = fine ? hover : seen;
  const to = stationeryPath(lang, t.slug);
  return (
    <li>
      <article
        ref={ref}
        onPointerEnter={() => setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
        className="group flex h-full flex-col rounded-[28px] bg-white p-2 shadow-[0_1px_2px_rgb(40_8_20/0.06),0_14px_34px_-18px_rgb(60_10_25/0.28)] ring-1 ring-black/[0.05] transition duration-300 hover:-translate-y-1 hover:shadow-[0_2px_4px_rgb(40_8_20/0.06),0_26px_48px_-20px_rgb(60_10_25/0.38)]"
      >
        {/* the picture is a mouse target only: the Preview button below is the one link a keyboard or screen reader meets */}
        <Link to={to} tabIndex={-1} aria-hidden="true" className="block overflow-hidden rounded-[22px]">
          {/* inert: nothing inside the live preview can take focus (it sits in an aria-hidden link); clicks still land on the link */}
          <span className="st-root st-card-stage" data-slug={t.slug} inert>

            <TemplatePreview slug={t.slug} data={data} active={active} />
          </span>
        </Link>
        <div className="flex flex-1 flex-col px-3.5 pb-3 pt-4">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full" style={{ background: t.accent }} />
            No. {String(index + 1).padStart(2, "0")}
          </p>
          <h3 className="mt-1.5 font-display text-[22px] leading-[1.15] text-ink">{t.name}</h3>
          <p className="mt-1.5 text-[14px] leading-snug text-muted">{t.tagline}</p>
          <div className="mt-auto flex items-center gap-2 pt-5">
            <Link to={to} className="lg-btn lg-btn--accent lg-btn--sm flex-1 gap-1.5" aria-label={`${labels.preview}: ${t.name}`}>
              {labels.preview}
              <span className="transition-transform duration-300 group-hover:translate-x-0.5">
                <Arrow />
              </span>
            </Link>
            <Link
              to={stationeryPath(lang, "editor")}
              onClick={() => setSelectedTemplate(t.slug)}
              className="lg-btn lg-btn--ghost lg-btn--sm !px-0 w-10 shrink-0"
              aria-label={`${labels.customize}: ${t.name}`}
              title={labels.customize}
            >
              <Pencil />
            </Link>
          </div>
        </div>
      </article>
    </li>
  );
}

export default function StationeryCards({ lang, labels }: { lang: Locale; labels: CardLabels }) {
  return (
    <>
      <SvgDefs />
      <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {TEMPLATES.map((t, i) => (
          <Card key={t.slug} t={t} index={i} lang={lang} labels={labels} />
        ))}
      </ul>
    </>
  );
}
