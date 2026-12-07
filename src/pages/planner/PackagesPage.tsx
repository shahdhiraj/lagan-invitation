/**
 * /wedding-packages and /wedding-packages/:slug: planning templates as photo cards, and a builder where each service
 * can be chosen and priced, ending in an estimate or a quotation request to save, or save as a PDF.
 */
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { EstimateSheet, type SheetKind } from "@/components/planner/EstimateSheet";
import { Card, DateField, Field } from "@/components/planner/ui";
import { errorText, filled, money } from "@/components/planner/util";
import { getDict } from "@/i18n";
import { lineName, packageText } from "@/i18n/packages";
import { plannerText } from "@/i18n/planner";
import { useAccount } from "@/lib/account";
import { keepWork, loadWork, removeEstimate, savedEstimates, saveEstimate } from "@/lib/estimateStore";
import { num } from "@/lib/format";
import { loadDraft, saveDraft } from "@/lib/plannerDraft";
import { weddingApi } from "@/lib/plannerApi";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { PACKAGE_SERVICES, packageBySlug, PACKAGES, type PackageService, type PackageTemplate } from "@/planner/data";
import { allowanceRate, autoQty, billItems, buildBill, ceremonyCount, guestCount, MAX_EXTRAS, newDraft, readDraft, type EstimateDraft, type ExtraItem, type ServiceChoice } from "@/planner/estimateBill";
import { defaultEvents, eventName, nepalTodayIso } from "@/planner/generate";
import { label, tri } from "@/planner/labels";
import { PACKAGE_ABOUT, PACKAGE_PHOTOS, providerPath, SERVICE_ABOUT } from "@/planner/packageContent";
import { EMPTY_ANSWERS } from "@/planner/schema";
import { SERVICE_LEVELS, type ServiceLevel, type Tradition } from "@/planner/types";
import "@/styles/packages.css";

const traditionsOf = (slug: string): Tradition[] => (slug === "mithila" || slug === "newari" ? [slug] : []);
const ceremoniesOf = (slug: string, lang: Locale) => defaultEvents({ ...EMPTY_ANSWERS, traditions: traditionsOf(slug) }).map((e) => eventName(e, lang));

export function PackagesPage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const w = packageText(lang);
  const d = getDict(lang);
  const [saved, setSaved] = useState(savedEstimates);
  useDocumentMeta({ title: `${t.packagesTitle} · ${d.brand.name}`, description: t.packagesNote, lang });
  return (
    <div className="lg-wrap lg-sec--tight">
      <h1 className="lg-h1">{t.packagesTitle}</h1>
      <p className="lg-lede mt-2">{t.packagesNote}</p>
      <p className="lg-hint mt-1">{w.listNote}</p>

      {saved.length > 0 && (
        <section className="mt-6" aria-labelledby="pk-saved">
          <h2 id="pk-saved" className="lg-h3">{w.savedTitle}</h2>
          <p className="lg-hint mt-1">{w.savedHere}</p>
          <ul className="pl-rows mt-3">
            {saved.map((s) => (
              <li key={s.id} className="pl-row">
                <div className="pl-row-main">
                  <p className="font-semibold">{label("package", s.draft.slug, lang)}{s.draft.client && ` · ${s.draft.client}`}</p>
                  <p className="text-sm text-muted tabular-nums">{money(buildBill(s.draft).totals.total, lang)} · {s.savedAt}</p>
                </div>
                <Link className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" to={`/${lang}/wedding-packages/${s.draft.slug}?saved=${s.id}`}>{w.open}</Link>
                <button
                  type="button"
                  className="lg-btn lg-btn--text !min-h-11"
                  onClick={() => {
                    if (!window.confirm(w.confirmDelete)) return;
                    removeEstimate(s.id);
                    setSaved(savedEstimates());
                  }}
                >
                  {t.remove}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ul className="pk-grid mt-6">
        {PACKAGES.map((p) => (
          <PackageCard key={p.slug} lang={lang} p={p} />
        ))}
      </ul>
    </div>
  );
}

function PackageCard({ lang, p }: { lang: Locale; p: PackageTemplate }) {
  const t = plannerText(lang);
  const w = packageText(lang);
  const photo = PACKAGE_PHOTOS[p.slug];
  const own = p.slug === "custom";
  const bill = buildBill(newDraft(p));
  return (
    <li className="pk-card">
      <img className="pk-photo" src={photo.src} alt={tri(photo.alt, lang)} loading="lazy" decoding="async" width={900} height={600} />
      <div className="pk-card-body">
        <h2 className="lg-card-title">{label("package", p.slug, lang)}</h2>
        <p className="text-sm">{tri(PACKAGE_ABOUT[p.slug], lang)}</p>
        {!own && (
          <>
            <p className="text-sm text-muted">{num(p.guests, lang)} {t.guests} · {label("level", p.level, lang)} · {filled(w.serviceCount, { n: p.services.length }, lang)}</p>
            <p className="pk-price">
              <span>{w.estimated}</span>
              {money(bill.low, lang)} – {money(bill.high, lang)}
            </p>
            <details className="pk-more">
              <summary>{w.included}</summary>
              <ul className="pk-tags">
                {p.services.map((s) => (
                  <li key={s}>{label("service", s, lang)}</li>
                ))}
              </ul>
              <p className="lg-hint mt-3">{w.ceremonies}: {ceremoniesOf(p.slug, lang).join(", ")}</p>
            </details>
          </>
        )}
        <Link className="lg-btn lg-btn--accent self-start" to={`/${lang}/wedding-packages/${p.slug}`}>{own ? w.startOwn : w.customise}</Link>
      </div>
    </li>
  );
}

const newId = () => Math.random().toString(36).slice(2, 10);

/** the saved estimate asked for, else the unsaved work from this visit, else the template as it comes */
function opening(template: PackageTemplate, savedId: string): { draft: EstimateDraft; id: string } {
  const saved = savedId ? savedEstimates().find((x) => x.id === savedId && x.draft.slug === template.slug) : undefined;
  const work = loadWork(template.slug);
  if (saved && work?.id !== saved.id) return { draft: saved.draft, id: saved.id };
  if (work) return { draft: readDraft(work.draft, template), id: typeof work.id === "string" ? work.id : "" };
  return { draft: newDraft(template), id: "" };
}

function Builder({ lang, template, savedId }: { lang: Locale; template: PackageTemplate; savedId: string }) {
  const t = plannerText(lang);
  const w = packageText(lang);
  const d = getDict(lang);
  const navigate = useNavigate();
  const account = useAccount();
  const [start] = useState(() => opening(template, savedId));
  const [draft, setDraft] = useState(start.draft);
  const [id, setId] = useState(start.id);
  const [kind, setKind] = useState<SheetKind>("estimate");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  /** remounts the fields that keep their own state (the date picker) after a reset */
  const [round, setRound] = useState(0);
  const name = label("package", template.slug, lang);
  const photo = PACKAGE_PHOTOS[template.slug];
  const today = nepalTodayIso();
  const bill = buildBill(draft);
  useDocumentMeta({ title: `${name} · ${d.brand.name}`, description: t.packagesNote, lang });
  useEffect(() => keepWork(draft, id), [draft, id]);

  const set = (patch: Partial<EstimateDraft>) => {
    setNote("");
    setDraft((x) => ({ ...x, ...patch }));
  };
  const setRow = (s: PackageService, patch: Partial<ServiceChoice>) => {
    setNote("");
    setDraft((x) => ({ ...x, rows: { ...x.rows, [s]: { ...x.rows[s], ...patch } } }));
  };
  const setExtra = (i: number, patch: Partial<ExtraItem>) => set({ extras: draft.extras.map((e, at) => (at === i ? { ...e, ...patch } : e)) });
  const input = (key: "guests" | "ceremonies" | "client" | "phone" | "place" | "discount" | "servicePct" | "taxPct" | "advance", word: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field label={word}>
      <input className="lg-input" value={draft[key]} onChange={(e) => set({ [key]: e.target.value })} {...extra} />
    </Field>
  );
  const numeric = { inputMode: "decimal" as const, maxLength: 12 };

  function save() {
    const next = id || newId();
    const ok = saveEstimate({ id: next, savedAt: today, draft });
    if (ok) setId(next);
    setNote(ok ? w.savedOk : w.saveFailed);
  }

  /** into the couple's own workspace as a draft quotation, so it is never mistaken for a provider's */
  async function toWedding() {
    setBusy(true);
    try {
      const ws = await weddingApi.load();
      if (!ws.wedding || !ws.items) setNote(t.needPlan);
      else {
        const data = {
          vendor: w.myEstimate,
          service: name,
          status: "draft",
          date: today,
          guests: guestCount(draft),
          items: billItems(bill, (l) => [lineName(l, lang), l.note, l.source === "none" ? `(${w.toQuote})` : ""].filter(Boolean).join(" · ")),
          ...bill.charges,
          notes: [draft.client, draft.phone, draft.date, draft.place, draft.notes].map((x) => x.trim()).filter(Boolean).join(" · ").slice(0, 800),
        };
        const same = (q: { service: string; items: unknown; discount: number; serviceChargePct: number; taxPct: number; deposit: number; notes: string }) =>
          JSON.stringify([q.service, q.items, q.discount, q.serviceChargePct, q.taxPct, q.deposit, q.notes]);
        if (ws.items.quotation.some((q) => same(q) === same(data))) setNote(w.toWeddingHave);
        else {
          await weddingApi.add(ws.wedding.id, "quotation", data);
          setNote(w.toWeddingOk);
        }
      }
    } catch (e) {
      setNote(errorText(e, lang));
    }
    setBusy(false);
  }

  function pdf() {
    const title = document.title;
    // browsers offer the page title as the file name
    document.title = [kind === "request" ? w.kindRequest : w.kindEstimate, name, draft.client.trim(), today].filter(Boolean).join(" - ").replace(/[\\/:*?"<>|]/g, " ");
    window.addEventListener("afterprint", () => (document.title = title), { once: true });
    window.print();
  }

  function plan() {
    const wizard = loadDraft(lang);
    saveDraft({
      ...wizard,
      guests: guestCount(draft),
      level: draft.level,
      date: draft.date || wizard.date,
      dateMode: draft.date ? "exact" : wizard.dateMode,
      // only a template the couple chose by that tradition's name sets a tradition
      traditions: traditionsOf(template.slug).length ? traditionsOf(template.slug) : wizard.traditions,
      destination: template.slug === "destination" || wizard.destination,
    });
    navigate(`/${lang}/wedding-planner/start`);
  }

  const totalAt = (level: ServiceLevel) => buildBill({ ...draft, level }).totals.total;

  return (
    <div className="lg-wrap lg-sec--tight pk-page space-y-6">
      <header className="no-print space-y-3">
        <p><Link className="lg-link" to={`/${lang}/wedding-packages`}>← {t.packagesTitle}</Link></p>
        <figure className="pk-hero">
          <img src={photo.src} alt={tri(photo.alt, lang)} width={900} height={600} />
          <figcaption className="pk-credit">
            {w.photoBy}: <a href={photo.page} target="_blank" rel="noreferrer">{photo.author}, {photo.licence}, Wikimedia Commons</a>
          </figcaption>
        </figure>
        <h1 className="lg-h1">{name}</h1>
        <p className="lg-lede">{tri(PACKAGE_ABOUT[template.slug], lang)}</p>
        {template.slug !== "custom" && <p className="text-sm">{w.ceremonies}: {ceremoniesOf(template.slug, lang).join(", ")}</p>}
        <p className="lg-hint">{t.packagesNote} {t.allowanceNote}</p>
      </header>

      <div className="no-print">
        <Card title={w.basics}>
          <div className="pl-form">
            {input("guests", t.guests, numeric)}
            {input("ceremonies", t.ceremonies, numeric)}
          </div>
          <div className="pk-levels mt-4">
            {SERVICE_LEVELS.map((level) => (
              <button key={level} type="button" aria-pressed={draft.level === level} onClick={() => set({ level })}>
                {label("level", level, lang)}
                <strong>{money(totalAt(level), lang)}</strong>
              </button>
            ))}
          </div>
        </Card>
      </div>

      <section className="no-print" aria-labelledby="pk-services">
        <h2 id="pk-services" className="lg-h3">{w.services}</h2>
        <ul className="pk-services mt-3">
          {PACKAGE_SERVICES.map((s) => {
            const c = draft.rows[s];
            const line = bill.lines.find((l) => l.service === s);
            const rate = allowanceRate(s, c.level || draft.level);
            const path = providerPath(s);
            return (
              <li key={s} className="pk-service" data-on={c.on || undefined}>
                <div className="pk-service-top">
                  <label className="pl-check">
                    <input type="checkbox" checked={c.on} onChange={() => setRow(s, { on: !c.on })} />
                    {label("service", s, lang)}
                  </label>
                  {line && <span className="pk-amount">{line.source === "none" ? w.toQuote : money(line.amount, lang)}</span>}
                </div>
                <details>
                  <summary>{w.options}</summary>
                  <div className="space-y-3 pb-3 text-sm">
                    <p>{tri(SERVICE_ABOUT[s].covers, lang)}</p>
                    <p><strong>{w.ask}:</strong> {tri(SERVICE_ABOUT[s].ask, lang)}</p>
                    {path && <p><Link className="lg-link" to={`/${lang}/${path}`}>{w.find}</Link></p>}
                    {c.on && (
                      <div className="pl-form">
                        {rate && (
                          <Field label={w.levelRow} wide>
                            <select className="lg-input" value={c.level} onChange={(e) => setRow(s, { level: e.target.value as ServiceChoice["level"] })}>
                              <option value="">{w.sameLevel}</option>
                              {SERVICE_LEVELS.map((level) => (
                                <option key={level} value={level}>{label("level", level, lang)}</option>
                              ))}
                            </select>
                          </Field>
                        )}
                        <Field label={w.qty}>
                          <input className="lg-input" {...numeric} value={c.qty} placeholder={String(autoQty(s, draft))} onChange={(e) => setRow(s, { qty: e.target.value })} />
                        </Field>
                        <Field label={w.rate} hint={rate ? w.rateHint : w.rateNone}>
                          <input className="lg-input" {...numeric} value={c.rate} placeholder={rate ? String(rate.plan / 100) : ""} onChange={(e) => setRow(s, { rate: e.target.value })} />
                        </Field>
                        <Field label={w.note} wide>
                          <input className="lg-input" maxLength={160} value={c.note} placeholder={w.notePh} onChange={(e) => setRow(s, { note: e.target.value })} />
                        </Field>
                      </div>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ul>
      </section>

      <div className="no-print">
        <Card title={w.ownItems}>
          <p className="lg-hint">{w.ownHint}</p>
          <ul className="mt-3 space-y-3">
            {draft.extras.map((e, i) => (
              <li key={i} className="pk-extra">
                <Field label={w.itemName}>
                  <input className="lg-input" maxLength={100} value={e.name} onChange={(ev) => setExtra(i, { name: ev.target.value })} />
                </Field>
                <Field label={w.qty}>
                  <input className="lg-input" {...numeric} value={e.qty} placeholder="1" onChange={(ev) => setExtra(i, { qty: ev.target.value })} />
                </Field>
                <Field label={w.rate}>
                  <input className="lg-input" {...numeric} value={e.rate} onChange={(ev) => setExtra(i, { rate: ev.target.value })} />
                </Field>
                <button type="button" className="lg-btn lg-btn--text !min-h-11" aria-label={`${w.removeItem} ${num(i + 1, lang)}`} onClick={() => set({ extras: draft.extras.filter((_, at) => at !== i) })}>✕</button>
              </li>
            ))}
          </ul>
          <button type="button" className="lg-btn lg-btn--ghost mt-3" disabled={draft.extras.length >= MAX_EXTRAS} onClick={() => set({ extras: [...draft.extras, { name: "", qty: "", rate: "" }] })}>+ {w.addItem}</button>
        </Card>
      </div>

      <div className="no-print pl-two" key={round}>
        <Card title={w.details}>
          <div className="pl-form">
            {input("client", w.client, { maxLength: 100, autoComplete: "name" })}
            {input("phone", w.phone, { maxLength: 30, inputMode: "tel", autoComplete: "tel" })}
            <div className="sm:col-span-2">
              <DateField name="date" lang={lang} label={w.date} defaultValue={draft.date} onChange={(date) => set({ date })} />
            </div>
            {input("place", w.place, { maxLength: 160 })}
            <Field label={w.notes} wide>
              <textarea className="lg-input" maxLength={600} value={draft.notes} onChange={(e) => set({ notes: e.target.value })} />
            </Field>
          </div>
        </Card>
        <Card title={w.adjust}>
          <label className="pl-check">
            <input type="checkbox" checked={draft.contingency} onChange={() => set({ contingency: !draft.contingency })} />
            {w.contingency}
          </label>
          <div className="pl-form mt-2">
            {input("discount", w.discount, numeric)}
            {input("advance", w.advance, numeric)}
            {input("servicePct", w.servicePct, numeric)}
            {input("taxPct", w.taxPct, numeric)}
          </div>
        </Card>
      </div>

      <div className="no-print pk-sticky" aria-live="polite">
        <p className="font-semibold tabular-nums">{w.total}: {money(bill.totals.total, lang)}{ceremonyCount(draft) > 1 && draft.rows.venue_catering.on ? ` · ${t.ceremonies}: ${num(ceremonyCount(draft), lang)}` : ""}</p>
        <a className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" href="#pk-doc">{w.seeDoc}</a>
      </div>

      <section id="pk-doc" className="space-y-4" aria-labelledby="pk-doc-title">
        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <h2 id="pk-doc-title" className="lg-h3">{w.docTitle}</h2>
          <div className="flex flex-wrap gap-2">
            {(["estimate", "request"] as const).map((k) => (
              <label key={k} className="lg-chip pl-pick">
                <input type="radio" name="pk-kind" checked={kind === k} onChange={() => setKind(k)} />
                {k === "estimate" ? w.kindEstimate : w.kindRequest}
              </label>
            ))}
          </div>
        </div>
        <EstimateSheet lang={lang} kind={kind} draft={draft} bill={bill} today={today} />
        <div className="no-print pk-actions flex flex-wrap justify-center gap-3">
          <button type="button" className="lg-btn lg-btn--accent" disabled={bill.lines.length === 0} onClick={pdf}>{w.pdf}</button>
          <button type="button" className="lg-btn lg-btn--ghost" disabled={bill.lines.length === 0} onClick={save}>{w.save}</button>
          {account?.role === "client" && (
            <button type="button" className="lg-btn lg-btn--ghost" disabled={busy || bill.lines.length === 0} onClick={() => void toWedding()}>{w.toWedding}</button>
          )}
          <button type="button" className="lg-btn lg-btn--ghost" onClick={plan}>{t.usePackage}</button>
          <button
            type="button"
            className="lg-btn lg-btn--text"
            onClick={() => {
              if (!window.confirm(w.confirmReset)) return;
              setDraft(newDraft(template));
              setId("");
              setNote("");
              setRound((n) => n + 1);
            }}
          >
            {w.reset}
          </button>
        </div>
        <p className="no-print lg-hint text-center">{w.pdfHint}</p>
        {note && <p className="no-print lg-status lg-status--ok text-center" role="status">{note}</p>}
        {!account && (
          <p className="no-print lg-hint text-center">
            {w.needSignIn} <Link className="lg-link" to={`/${lang}/sign-in?next=${encodeURIComponent(`/${lang}/wedding-packages/${template.slug}`)}`}>{w.signIn}</Link>
          </p>
        )}
      </section>
    </div>
  );
}

export function PackageDetailPage({ lang }: { lang: Locale }) {
  const { slug = "" } = useParams();
  const [params] = useSearchParams();
  const savedId = params.get("saved") ?? "";
  const template = packageBySlug(slug);
  return template ? <Builder key={`${slug}:${savedId}`} lang={lang} template={template} savedId={savedId} /> : <NotFoundPage />;
}
