/** /wedding-planner */
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card } from "@/components/planner/ui";
import { money } from "@/components/planner/util";
import { getDict } from "@/i18n";
import { plannerText } from "@/i18n/planner";
import { num } from "@/lib/format";
import { draftFromRequest, hasDraft, saveDraft } from "@/lib/plannerDraft";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { estimateCost } from "@/planner/finance";
import { label } from "@/planner/labels";

/** the sample's figures come from the same calculator as a real plan */
const SAMPLE = estimateCost({ guests: 300, level: "standard", mealEvents: 2, services: ["venue_catering", "decoration", "photo_video", "bridal_makeup", "ritual"] });

export function PlannerLandingPage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const navigate = useNavigate();
  const [text, setText] = useState("");
  useDocumentMeta({ title: `${t.navPlanner} · ${d.brand.name}`, description: t.heroBody, lang });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim()) return navigate(`/${lang}/wedding-planner/start`);
    const draft = draftFromRequest(text, lang);
    saveDraft(draft);
    // enough to plan with goes straight to the plan; otherwise the questions fill the gaps
    navigate(`/${lang}/wedding-planner/${draft.guests ? "results" : "start"}`);
  }

  const chips: [string, string][] = [
    [t.chipVenues, `/${lang}/venues?sort=plate`],
    [t.chipTraditional, `/${lang}/wedding-packages/traditional-nepali`],
    [t.chipEstimate, `/${lang}/price-guide#calculator`],
    [t.chipCompare, `/${lang}/venues`],
    [t.chipDestination, `/${lang}/destination-weddings`],
  ];

  return (
    <>
      <section className="lg-sec--tight">
        <div className="lg-wrap">
          <p className="lg-meta">{t.introTitle}</p>
          <h1 className="lg-display mt-2 max-w-4xl">{t.heroTitle}</h1>
          <p className="lg-lede mt-5">{t.heroBody}</p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link className="lg-btn lg-btn--accent lg-btn--lg" to={`/${lang}/wedding-planner/start`}>{t.startFree}</Link>
            <Link className="lg-btn lg-btn--ghost lg-btn--lg" to={`/${lang}/venues`}>{t.exploreVenues}</Link>
          </div>

          <form onSubmit={submit} className="lg-card lg-card--blush mt-8 flex max-w-3xl flex-wrap items-end gap-3">
            <label className="lg-field min-w-0 flex-1 basis-72">
              <span className="lg-label">{t.promptLabel}</span>
              <input className="lg-input" value={text} maxLength={400} placeholder={t.promptExample} onChange={(e) => setText(e.target.value)} />
            </label>
            <button type="submit" className="lg-btn lg-btn--accent !min-h-[50px]">{t.promptGo}</button>
          </form>
          <ul className="mt-4 flex flex-wrap gap-2">
            {chips.map(([name, to]) => <li key={name}><Link className="lg-chip !min-h-11" to={to}>{name}</Link></li>)}
          </ul>
          <p className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
            <Link className="lg-link" to={`/${lang}/wedding-planner/ai`}>{t.aiTitle}</Link>
            {hasDraft() && <Link className="lg-link" to={`/${lang}/wedding-planner/results`}>{t.resultsTitle}</Link>}
          </p>
        </div>
      </section>

      <section className="lg-sec--tight lg-sec--blush" aria-labelledby="pl-benefits">
        <div className="lg-wrap">
          <h2 id="pl-benefits" className="lg-h2">{t.benefits}</h2>
          <ul className="mt-5 grid gap-3 md:grid-cols-3">
            {[t.benefit1, t.benefit2, t.benefit3].map((x) => <li key={x} className="lg-card !bg-white font-display text-[21px] leading-snug">{x}</li>)}
          </ul>
        </div>
      </section>

      <section className="lg-sec--tight" aria-labelledby="pl-how">
        <div className="lg-wrap">
          <h2 id="pl-how" className="lg-h2">{t.howTitle}</h2>
          <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[t.how1, t.how2, t.how3, t.how4].map((x, i) => (
              <li key={x} className="lg-card lg-card--blush">
                <span aria-hidden="true" className="font-sans text-[44px] font-light leading-none text-rose-300">{num(i + 1, lang)}</span>
                <p className="mt-4 font-display text-xl leading-snug">{x}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="lg-sec--tight">
        <div className="lg-wrap max-w-3xl">
          <Card title={t.samplePlan}>
            <p className="text-sm text-muted">Aarav &amp; Anisha · {d.brand.name} · {t.guests}: {num(300, lang)}</p>
            <ul className="mt-3 space-y-1 text-sm">
              {SAMPLE.lines.map((l) => (
                <li key={l.service} className="flex flex-wrap justify-between gap-2"><span>{label("service", l.service, lang)}</span><span className="tabular-nums">{money(l.plan, lang)}</span></li>
              ))}
              <li className="flex flex-wrap justify-between gap-2"><span>{t.contingency}</span><span className="tabular-nums">{money(SAMPLE.contingency, lang)}</span></li>
              <li className="flex flex-wrap justify-between gap-2 border-t border-line-2 pt-2 font-semibold"><span>{t.total}</span><span className="tabular-nums">{money(SAMPLE.plan, lang)}</span></li>
            </ul>
            <p className="lg-hint mt-3">{t.allowanceNote}</p>
          </Card>
        </div>
      </section>
    </>
  );
}
