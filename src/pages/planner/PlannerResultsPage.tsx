/** /wedding-planner/results: the plan built from the draft answers by fixed rules, and saving it. */
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { VenueTile } from "@/components/planner/VenueTile";
import { Bars, Card, SampleTag, Stat } from "@/components/planner/ui";
import { cityName, dateText, errorText, filled, money } from "@/components/planner/util";
import { getDict } from "@/i18n";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { useAccount } from "@/lib/account";
import { ApiError } from "@/lib/api";
import { num } from "@/lib/format";
import { loadVenues, weddingApi } from "@/lib/plannerApi";
import { clearDraft, loadDraft } from "@/lib/plannerDraft";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { generatePlan, nepalTodayIso } from "@/planner/generate";
import { label } from "@/planner/labels";
import { TASK_STAGES } from "@/planner/schema";
import { rankVenues } from "@/planner/venues";

export function PlannerResultsPage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const acc = useAccount();
  const navigate = useNavigate();
  const [a] = useState(() => loadDraft(lang));
  const [today] = useState(() => nepalTodayIso());
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<{ text: string; exists?: boolean } | null>(null);
  const plan = generatePlan(a, lang, today);
  const venues = useAsyncData(() => loadVenues(), []);
  useDocumentMeta({ title: `${t.resultsTitle} · ${d.brand.name}`, lang });

  const matches =
    venues.status === "ready"
      ? rankVenues(venues.data.venues.map((v) => v.facts), { city: a.city || undefined, guests: a.guests || undefined, date: plan.date && a.dateMode === "exact" ? plan.date : undefined, priorities: a.priorities, today }, venues.data.blocked).slice(0, 3)
      : [];
  const estimate = plan.estimate;
  const client = acc?.source === "api" && acc.role === "client";

  async function save() {
    setBusy(true);
    setProblem(null);
    try {
      await weddingApi.create(a, lang);
      clearDraft();
      navigate(`/${lang}/my-wedding/overview`);
    } catch (e) {
      setProblem(e instanceof ApiError && e.status === 409 ? { text: t.haveWedding, exists: true } : { text: errorText(e, lang) });
      setBusy(false);
    }
  }

  const risk = (r: (typeof plan.risks)[number]) => filled(t[`risk_${r.code}` as PlannerKey], { days: r.days ?? 0, amount: money(r.amount ?? 0, lang) }, lang);

  return (
    <div className="lg-wrap lg-sec--tight space-y-5">
      <header>
        <h1 className="lg-h1">{t.resultsTitle}</h1>
        <p className="lg-lede mt-2">{t.resultsNote}</p>
        <p className="mt-2 font-medium">
          {[[a.brideName, a.groomName].filter(Boolean).join(" & "), plan.date ? dateText(plan.date, lang) : t.dateOpen, a.city && cityName(a.city, lang), a.guests ? `${num(a.guests, lang)} ${t.guests}` : "", a.budget ? money(a.budget, lang) : ""].filter(Boolean).join(" · ")}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {client ? (
            <button type="button" className="lg-btn lg-btn--accent" disabled={busy} onClick={() => void save()}>{busy ? t.saving : t.saveToMine}</button>
          ) : !acc ? (
            <Link className="lg-btn lg-btn--accent" to={`/${lang}/sign-in?next=${encodeURIComponent(`/${lang}/wedding-planner/results`)}`}>{t.saveToMine}</Link>
          ) : null}
          <Link className="lg-btn lg-btn--ghost" to={`/${lang}/wedding-planner/start`}>{t.editAnswers}</Link>
          <button type="button" className="lg-btn lg-btn--ghost no-print" onClick={() => window.print()}>{t.print}</button>
        </div>
        {!client && <p className="lg-hint mt-2">{t.signInToSave}</p>}
        {problem && (
          <p className="lg-status mt-3" role="alert">
            {problem.text} {problem.exists && <Link className="lg-link" to={`/${lang}/my-wedding/overview`}>{t.openMine}</Link>}
          </p>
        )}
      </header>

      {plan.risks.length > 0 && (
        <Card title={t.watch}>
          <ul className="list-disc space-y-1 pl-5">{plan.risks.map((r) => <li key={r.code}>{risk(r)}</li>)}</ul>
        </Card>
      )}

      <div className="pl-two">
        {estimate && (
          <Card title={t.estimate}>
            <div className="pl-grid mb-3">
              <Stat label={t.low} value={money(estimate.low, lang)} />
              <Stat label={t.planning} value={money(estimate.plan, lang)} tone="accent" />
              <Stat label={t.high} value={money(estimate.high, lang)} />
            </div>
            <ul className="space-y-1 text-sm">
              {estimate.lines.map((l) => (
                <li key={l.service} className="flex flex-wrap justify-between gap-2">
                  <span>{label("service", l.service, lang)}</span>
                  <span className="tabular-nums">{money(l.low, lang)} – {money(l.high, lang)}</span>
                </li>
              ))}
              <li className="flex flex-wrap justify-between gap-2"><span>{t.contingency}</span><span className="tabular-nums">{money(estimate.contingency, lang)}</span></li>
            </ul>
            {estimate.unpriced.length > 0 && <p className="lg-hint mt-2">{t.notEstimated}: {estimate.unpriced.map((s) => label("service", s, lang)).join(", ")}</p>}
            <p className="lg-hint mt-2">{t.allowanceNote}</p>
          </Card>
        )}
        {a.budget > 0 && (
          <Card title={t.suggestedSplit}>
            <Bars lang={lang} rows={Object.entries(plan.allocation).map(([c, v]) => ({ label: label("category", c, lang), value: v }))} />
            <p className="lg-hint mt-3">{t.unallocated}: {money(a.budget - Object.values(plan.allocation).reduce((s, v) => s + v, 0), lang)}</p>
          </Card>
        )}
        <Card title={t.sEvents}>
          <ol className="space-y-1.5 text-sm">
            {plan.events.map((e) => (
              <li key={e.key + e.name} className="flex flex-wrap justify-between gap-2">
                <span className="font-medium">{e.name}</span>
                <span className="text-muted">{dateText(e.date, lang) || t.dateOpen}{e.guests ? ` · ${num(e.guests, lang)} ${t.guests}` : ""}</span>
              </li>
            ))}
          </ol>
          <p className="lg-hint mt-3">{t.noTimes}</p>
        </Card>
        <Card title={t.services}>
          <ul className="flex flex-wrap gap-2">{plan.services.map((s) => <li key={s} className="lg-chip">{label("service", s, lang)}</li>)}</ul>
        </Card>
      </div>

      <Card title={t.checklist}>
        <div className="pl-two">
          {TASK_STAGES.map((stage) => {
            const tasks = plan.checklist.filter((x) => x.stage === stage);
            return tasks.length ? (
              <section key={stage}>
                <h3 className="font-semibold">{label("stage", stage, lang)}</h3>
                <ul className="mt-1 list-disc pl-5 text-sm">
                  {tasks.map((x) => <li key={x.title}>{x.title}{x.due ? <span className="text-muted"> · {dateText(x.due, lang)}</span> : null}</li>)}
                </ul>
              </section>
            ) : null;
          })}
        </div>
      </Card>

      <section aria-labelledby="pl-venues">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="pl-venues" className="lg-h3">{t.venuesTitle}</h2>
          <Link className="lg-link" to={`/${lang}/venues?${new URLSearchParams({ ...(a.city ? { city: a.city } : {}), ...(a.guests ? { guests: String(a.guests) } : {}) })}`}>{t.exploreVenues}</Link>
        </div>
        {venues.status === "ready" && !matches.length && <p className="lg-hint mt-2">{t.noVenues}</p>}
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {venues.status === "ready" &&
            matches.map((r) => <VenueTile key={r.venue.slug} lang={lang} guests={a.guests} rec={r} entry={venues.data.venues.find((v) => v.facts.slug === r.venue.slug)!} />)}
        </div>
        {matches.some((r) => r.venue.sample) && <p className="lg-hint mt-2 flex flex-wrap items-center gap-2"><SampleTag lang={lang} /> {t.sampleNote}</p>}
      </section>
    </div>
  );
}
