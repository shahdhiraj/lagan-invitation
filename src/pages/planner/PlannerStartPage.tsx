/**
 * /wedding-planner/start: eleven short steps on the whole screen, each with its picture and the estimate in view.
 * Works signed out; the answers are kept on this device after every change. Nothing is inferred from a name.
 */
import { useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrandMark } from "@/components/BrandMark";
import { LangToggle } from "@/components/LangToggle";
import { DateField, Field } from "@/components/planner/ui";
import { cityName, dateText, filled, money, toPaisa, toRupees } from "@/components/planner/util";
import { DATE_ICON, EVENT_ICON, LEVEL_ICON, PRIORITY_ICON, SERVICE_ICON, STAGE_ICON, stepPhoto, TRADITION_ICON, VENUE_ICON } from "@/components/planner/wizard/art";
import { Icon, type IconName } from "@/components/planner/wizard/Icon";
import { getDict } from "@/i18n";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { num } from "@/lib/format";
import { clearDraft, loadDraft, saveDraft, withCity } from "@/lib/plannerDraft";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { BUDGET_PRESETS, GUEST_PRESETS, PACKAGE_SERVICES, type PackageService } from "@/planner/data";
import { estimateCost } from "@/planner/finance";
import { chosenServices, defaultEvents, mealCount, planEvents, servicesFor } from "@/planner/generate";
import { label } from "@/planner/labels";
import { DESTINATIONS, PLACES, PROVINCES } from "@/planner/places";
import { EMPTY_ANSWERS } from "@/planner/schema";
import { DATE_MODES, EVENT_KEYS, PRIORITIES, SERVICE_LEVELS, STAGES, TRADITIONS, VENUE_TYPES, type Answers, type PlannedEvent, type Priority } from "@/planner/types";
import "@/styles/wizard.css";

type Step = { key: PlannerKey; icon: IconName; question: PlannerKey; help: PlannerKey };
const STEPS: Step[] = [
  { key: "sCouple", icon: "couple", question: "q_couple", help: "q_couple_help" },
  { key: "sDate", icon: "calendar", question: "q_date", help: "q_date_help" },
  { key: "sPlace", icon: "pin", question: "q_place", help: "q_place_help" },
  { key: "sGuests", icon: "people", question: "q_guests", help: "q_guests_help" },
  { key: "sBudget", icon: "wallet", question: "q_budget", help: "q_budget_help" },
  { key: "sTradition", icon: "arch", question: "q_tradition", help: "traditionNote" },
  { key: "sEvents", icon: "diya", question: "q_events", help: "eventsNote" },
  { key: "sServices", icon: "list", question: "q_services", help: "q_services_help" },
  { key: "sVenue", icon: "building", question: "q_venue", help: "q_venue_help" },
  { key: "sPriority", icon: "star", question: "q_priority", help: "priorityNote" },
  { key: "sReview", icon: "review", question: "q_review", help: "q_review_help" },
];
const at = (key: PlannerKey) => STEPS.findIndex((s) => s.key === key);
/* one-tap cities, the usual wedding destinations first; every listed city is in the menu below */
const QUICK_CITIES = [...new Set([...DESTINATIONS, ...PLACES.map((p) => p.slug)])].filter((s) => PLACES.some((p) => p.slug === s)).slice(0, 8);
const SLIDER_MAX = 10_000_000_00; // Rs. 1 crore in paisa; larger figures are typed
const MAX_PEOPLE = 20_000;
const DATE_WORDS = { exact: "dateExact", month: "dateMonth", flexible: "dateFlexible" } as const;

/** "2027-02" as "February 2027" in the reader's language */
const monthText = (month: string, lang: Locale) =>
  /^\d{4}-\d{2}$/.test(month) ? new Date(`${month}-01T00:00:00`).toLocaleDateString({ en: "en-GB", ne: "ne-NP", hi: "hi-IN" }[lang], { month: "long", year: "numeric" }) : "";
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
const people = (n: number) => Math.min(MAX_PEOPLE, Math.max(0, Math.trunc(n || 0)));

/** large choices with a picture: real radios and checkboxes underneath, so the keyboard and screen readers work as usual */
function Tiles<T extends string>({ type = "checkbox", name, options, chosen, onChange, row }: { type?: "checkbox" | "radio"; name: string; options: [T, string, IconName][]; chosen: T[]; onChange: (v: T) => void; row?: boolean }) {
  return (
    <div className={row ? "wz-tiles wz-tiles--row" : "wz-tiles"}>
      {options.map(([v, text, icon]) => (
        <label key={v} className="wz-tile">
          <input type={type} name={name} value={v} checked={chosen.includes(v)} onChange={() => onChange(v)} />
          <span className="wz-ico"><Icon name={icon} size={row ? 22 : 30} /></span>
          <span className="wz-name">{text}</span>
          <span className="wz-tick"><Icon name="check" size={14} /></span>
        </label>
      ))}
    </div>
  );
}

const Pick = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" className="lg-chip pl-pick wz-chip !min-h-11" aria-pressed={on} onClick={onClick}>
    {children}
  </button>
);

const Group = ({ legend, children }: { legend: ReactNode; children: ReactNode }) => (
  <fieldset className="wz-group">
    <legend className="wz-legend">{legend}</legend>
    {children}
  </fieldset>
);

export function PlannerStartPage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const navigate = useNavigate();
  const [a, setAnswers] = useState<Answers>(() => loadDraft(lang));
  const [step, setStep] = useState(0);
  const [backward, setBackward] = useState(false);
  const [round, setRound] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const top = useRef<HTMLHeadingElement>(null);
  useDocumentMeta({ title: `${t.wizardTitle} · ${d.brand.name}`, lang });

  const set = (patch: Partial<Answers>) => {
    const next = { ...a, ...patch };
    setAnswers(next);
    saveDraft(next);
  };

  /** the date pickers keep their own value; it is read from the form when leaving a step */
  function withDates(): Answers {
    if (!form.current) return a;
    const data = new FormData(form.current);
    let next = a;
    if (data.has("date")) next = { ...next, date: String(data.get("date")) };
    if (STEPS[step].key === "sEvents") next = { ...next, events: next.events.map((e) => (data.has(`date_${e.key}`) ? { ...e, date: String(data.get(`date_${e.key}`)) } : e)) };
    return next;
  }

  function go(to: number) {
    let next = withDates();
    if (to === at("sEvents") && !next.events.length) next = { ...next, events: defaultEvents(next) };
    // the suggestion is pre-ticked, for the couple to change
    if (to === at("sServices") && !next.servicesPicked && !next.services.length && !next.arranged.length) next = { ...next, services: servicesFor(next) };
    setAnswers(next);
    saveDraft(next);
    if (to >= STEPS.length) return navigate(`/${lang}/wedding-planner/results`);
    setBackward(to < step);
    setStep(Math.max(0, to));
    window.scrollTo(0, 0);
    window.setTimeout(() => top.current?.focus({ preventScroll: true }), 0);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    go(step + 1);
  }

  function startOver() {
    if (!window.confirm(t.confirmRemove)) return;
    clearDraft();
    setAnswers({ ...EMPTY_ANSWERS, language: lang });
    setRound((n) => n + 1);
    setStep(0);
  }

  const text = (key: "brideName" | "groomName" | "municipality" | "neighborhood" | "customTradition", word: PlannerKey) => (
    <Field label={t[word]}>
      <input className="lg-input" value={a[key]} maxLength={80} onChange={(e) => set({ [key]: e.target.value })} />
    </Field>
  );
  const count = (key: "guests" | "brideSide" | "groomSide" | "children" | "needAccommodation" | "needTransport", word: PlannerKey) => (
    <Field label={t[word]}>
      <input className="lg-input" type="number" inputMode="numeric" min={0} max={MAX_PEOPLE} value={a[key] || ""} onChange={(e) => set({ [key]: people(Number(e.target.value)) })} />
    </Field>
  );
  const amount = (key: "budget" | "brideContribution" | "groomContribution", word: PlannerKey) => (
    <Field label={t[word]}>
      <input key={`${key}-${round}`} className="lg-input" inputMode="numeric" defaultValue={toRupees(a[key])} onChange={(e) => set({ [key]: Math.min(100_000_000_000, Math.max(0, toPaisa(e.target.value) || 0)) })} />
    </Field>
  );

  const event = (key: string) => a.events.find((e) => e.key === key);
  const setEvent = (key: string, patch: Partial<PlannedEvent>) => set({ events: a.events.map((e) => (e.key === key ? { ...e, ...patch } : e)) });
  const districts = PROVINCES.find((p) => p.slug === a.province)?.districts ?? PROVINCES.flatMap((p) => p.districts).sort();
  const budgetTo = (budget: number) => {
    set({ budget });
    setRound((n) => n + 1);
  };
  const serviceState = (s: PackageService) => (a.arranged.includes(s) ? "have" : a.services.includes(s) ? "need" : "skip");
  const setService = (s: PackageService, to: "need" | "have" | "skip") =>
    set({ servicesPicked: true, services: to === "need" ? [...new Set([...a.services, s])] : a.services.filter((x) => x !== s), arranged: to === "have" ? [...new Set([...a.arranged, s])] : a.arranged.filter((x) => x !== s) });

  const services = chosenServices(a);
  const estimate = a.guests ? estimateCost({ guests: a.guests, level: a.level, mealEvents: mealCount(planEvents(a, lang)), services }) : null;
  const left = a.budget && estimate ? a.budget - estimate.plan : null;
  const over = left !== null && left < 0;
  const used = a.budget && estimate ? Math.min(100, (estimate.plan / a.budget) * 100) : 0;
  const placeText = [a.neighborhood, a.municipality, a.city && cityName(a.city, lang), !a.city && a.district].filter(Boolean).join(", ");

  const body: Record<string, () => ReactNode> = {
    sCouple: () => (
      <>
        <div className="pl-form">
          {text("brideName", "brideName")}
          {text("groomName", "groomName")}
        </div>
        <Group legend={t.stage}>
          <Tiles type="radio" name="stage" options={STAGES.map((s) => [s, t[`stage_${s}`], STAGE_ICON[s]])} chosen={[a.stage]} onChange={(stage) => set({ stage })} />
        </Group>
        <Group legend={t.language}>
          <div className="flex flex-wrap gap-2">
            {([["en", "English"], ["ne", "नेपाली"], ["hi", "हिन्दी"]] as const).map(([v, word]) => <Pick key={v} on={a.language === v} onClick={() => set({ language: v })}>{word}</Pick>)}
          </div>
        </Group>
      </>
    ),
    sDate: () => (
      <>
        <Group legend={t.date}>
          <Tiles type="radio" name="dateMode" options={DATE_MODES.map((m) => [m, t[DATE_WORDS[m]], DATE_ICON[m]])} chosen={[a.dateMode]} onChange={(dateMode) => set({ dateMode })} />
        </Group>
        {a.dateMode === "exact" && (
          <div className="wz-reveal">
            <DateField name="date" defaultValue={a.date} lang={lang} label={t.dateExact} />
          </div>
        )}
        {a.dateMode === "month" && (
          <div className="wz-reveal max-w-xs">
            <Field label={t.month}>
              <input className="lg-input" type="month" value={a.month} onChange={(e) => set({ month: e.target.value })} />
            </Field>
          </div>
        )}
      </>
    ),
    sPlace: () => (
      <>
        <Group legend={t.quickCity}>
          <Tiles row type="checkbox" name="quickCity" options={QUICK_CITIES.map((slug) => [slug, cityName(slug, lang), "pin"])} chosen={[a.city]} onChange={(slug) => set(withCity(a, a.city === slug ? "" : slug))} />
        </Group>
        <Group legend={t.otherPlace}>
          <div className="pl-form">
            <Field label={t.city}>
              <select className="lg-input" name="city" value={a.city} onChange={(e) => set(withCity(a, e.target.value))}>
                <option value="">{t.notSet}</option>
                {PLACES.map((p) => <option key={p.slug} value={p.slug}>{cityName(p.slug, lang)}</option>)}
              </select>
            </Field>
            <Field label={t.province}>
              <select className="lg-input" name="province" value={a.province} onChange={(e) => set({ province: e.target.value, district: "" })}>
                <option value="">{t.notSet}</option>
                {PROVINCES.map((p) => <option key={p.slug} value={p.slug}>{lang === "en" ? p.en : p.ne}</option>)}
              </select>
            </Field>
            <Field label={t.district}>
              <select className="lg-input" name="district" value={a.district} onChange={(e) => set({ district: e.target.value })}>
                <option value="">{t.notSet}</option>
                {districts.map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </Field>
            {text("municipality", "municipality")}
            {text("neighborhood", "wardOrArea")}
          </div>
        </Group>
        <label className="pl-check">
          <input type="checkbox" checked={a.destination} onChange={(e) => set({ destination: e.target.checked })} />
          {t.isDestination}
        </label>
      </>
    ),
    sGuests: () => (
      <>
        <div className="wz-big">
          <button type="button" className="wz-step" aria-label={t.wzFewer} disabled={a.guests <= 0} onClick={() => set({ guests: people(a.guests - 10) })}><Icon name="minus" /></button>
          <label className="wz-big-field">
            <span className="lg-label">{t.totalGuests}</span>
            <input name="guests" className="wz-big-input" type="number" inputMode="numeric" min={0} max={MAX_PEOPLE} placeholder="0" value={a.guests || ""} onChange={(e) => set({ guests: people(Number(e.target.value)) })} />
          </label>
          <button type="button" className="wz-step" aria-label={t.wzMore} disabled={a.guests >= MAX_PEOPLE} onClick={() => set({ guests: people(a.guests + 10) })}><Icon name="plus" /></button>
        </div>
        {/* one figure for about every fifty guests: a sense of the crowd, not a count */}
        <div className="wz-crowd" aria-hidden="true">
          {Array.from({ length: Math.min(30, Math.ceil(a.guests / 50)) }, (_, i) => <span key={i}><Icon name="people" size={22} /></span>)}
        </div>
        <Group legend={t.guestQuick}>
          <div className="flex flex-wrap gap-2">{GUEST_PRESETS.map((n) => <Pick key={n} on={a.guests === n} onClick={() => set({ guests: n })}>{num(n, lang)}</Pick>)}</div>
        </Group>
        <details className="wz-fold" open={Boolean(a.brideSide || a.groomSide || a.children || a.needAccommodation || a.needTransport) || undefined}>
          <summary>{t.guestMore}</summary>
          <div className="pl-form">
            {count("brideSide", "brideSide")}
            {count("groomSide", "groomSide")}
            {count("children", "children")}
            {count("needAccommodation", "needStay")}
            {count("needTransport", "needRide")}
          </div>
        </details>
      </>
    ),
    sBudget: () => (
      <>
        <div className="wz-amount">
          <p key={a.budget} className="wz-amount-figure wz-pop">{a.budget ? money(a.budget, lang) : t.notSet}</p>
          <div className="wz-amount-set">
            <label className="block">
              <span className="lg-label">{t.budgetSlide}</span>
              <input type="range" className="wz-range" style={{ "--wz-fill": `${(Math.min(a.budget, SLIDER_MAX) / SLIDER_MAX) * 100}%` } as CSSProperties} min={0} max={SLIDER_MAX} step={50_000_00} value={Math.min(a.budget, SLIDER_MAX)} aria-valuetext={money(a.budget, lang)} onChange={(e) => budgetTo(Number(e.target.value))} />
            </label>
            {amount("budget", "exactBudget")}
          </div>
        </div>
        <Group legend={t.budgetQuick}>
          <div className="wz-presets">{BUDGET_PRESETS.map((v) => <Pick key={v} on={a.budget === v} onClick={() => budgetTo(v)}>{money(v, lang)}</Pick>)}</div>
        </Group>
        <label className="pl-check">
          <input type="checkbox" checked={a.strictBudget} onChange={(e) => set({ strictBudget: e.target.checked })} />
          {t.budgetStrict}
        </label>
        <Group legend={t.level}>
          <Tiles row type="radio" name="level" options={SERVICE_LEVELS.map((l) => [l, label("level", l, lang), LEVEL_ICON[l]])} chosen={[a.level]} onChange={(level) => set({ level })} />
        </Group>
        <details className="wz-fold" open={Boolean(a.brideContribution || a.groomContribution) || undefined}>
          <summary>{t.budgetFamilies}</summary>
          <div className="pl-form">
            {amount("brideContribution", "brideShare")}
            {amount("groomContribution", "groomShare")}
          </div>
        </details>
      </>
    ),
    sTradition: () => (
      <>
        <Tiles name="traditions" options={TRADITIONS.map((x) => [x, label("tradition", x, lang), TRADITION_ICON[x]])} chosen={a.traditions} onChange={(x) => set({ traditions: toggle(a.traditions, x) })} />
        {a.traditions.includes("custom") && <div className="wz-reveal">{text("customTradition", "customTradition")}</div>}
      </>
    ),
    sEvents: () => (
      <>
        <Tiles
          name="events"
          options={EVENT_KEYS.map((k) => [k, label("event", k, lang), EVENT_ICON[k]])}
          chosen={a.events.map((e) => e.key as (typeof EVENT_KEYS)[number])}
          onChange={(key) => {
            const next = withDates();
            set({ events: next.events.some((e) => e.key === key) ? next.events.filter((e) => e.key !== key) : [...next.events, { key, name: "", date: "", guests: 0 }] });
          }}
        />
        <div className="wz-cards">
          {EVENT_KEYS.filter((k) => event(k)).map((k) => (
            <fieldset key={k} className="wz-card wz-reveal">
              <legend><Icon name={EVENT_ICON[k]} size={20} />{label("event", k, lang)}</legend>
              <DateField name={`date_${k}`} defaultValue={event(k)!.date} lang={lang} label={t.date} />
              <Field label={t.guests}>
                <input className="lg-input" type="number" inputMode="numeric" min={0} max={MAX_PEOPLE} value={event(k)!.guests || ""} onChange={(e) => setEvent(k, { guests: people(Number(e.target.value)) })} />
              </Field>
            </fieldset>
          ))}
        </div>
      </>
    ),
    sServices: () => (
      <ul className="wz-services">
        {PACKAGE_SERVICES.map((s) => (
          <li key={s} className="wz-service" data-state={serviceState(s)}>
            <span className="wz-service-name">
              <span className="wz-ico"><Icon name={SERVICE_ICON[s]} size={24} /></span>
              {label("service", s, lang)}
            </span>
            <span className="wz-segment" role="group" aria-label={label("service", s, lang)}>
              {([["need", t.svcNeed, "plus"], ["have", t.svcHave, "check"], ["skip", t.svcSkip, "close"]] as const).map(([v, word, icon]) => (
                <button key={v} type="button" data-value={v} aria-pressed={serviceState(s) === v} onClick={() => setService(s, v)}>
                  <Icon name={icon} size={14} />
                  {word}
                </button>
              ))}
            </span>
          </li>
        ))}
      </ul>
    ),
    sVenue: () => <Tiles name="venueTypes" options={VENUE_TYPES.map((v) => [v, label("venueType", v, lang), VENUE_ICON[v]])} chosen={a.venueTypes} onChange={(v) => set({ venueTypes: toggle(a.venueTypes, v) })} />,
    sPriority: () => (
      <div className="wz-tiles">
        {PRIORITIES.map((p: Priority) => {
          const rank = a.priorities.indexOf(p);
          return (
            <button key={p} type="button" className="wz-tile" aria-pressed={rank >= 0} onClick={() => set({ priorities: toggle(a.priorities, p) })}>
              <span className="wz-ico"><Icon name={PRIORITY_ICON[p]} size={30} /></span>
              <span className="wz-name">{label("priority", p, lang)}</span>
              {rank >= 0 && <span className="wz-rank">{num(rank + 1, lang)}</span>}
            </button>
          );
        })}
      </div>
    ),
    sReview: () => (
      <ul className="wz-review">
        {(
          [
            ["sCouple", [a.brideName, a.groomName].filter(Boolean).join(" & ")],
            ["sDate", a.dateMode === "exact" ? dateText(a.date, lang) : a.dateMode === "month" ? monthText(a.month, lang) : t.dateFlexible],
            ["sPlace", placeText],
            ["sGuests", a.guests ? num(a.guests, lang) : ""],
            ["sBudget", a.budget ? `${money(a.budget, lang)} · ${label("level", a.level, lang)}` : ""],
            ["sTradition", a.traditions.map((x) => label("tradition", x, lang)).join(", ")],
            ["sEvents", a.events.map((e) => label("event", e.key, lang)).join(", ")],
            ["sServices", services.map((x) => label("service", x, lang)).join(", ")],
            ["sVenue", a.venueTypes.map((x) => label("venueType", x, lang)).join(", ")],
            ["sPriority", a.priorities.map((x) => label("priority", x, lang)).join(" › ")],
          ] as [PlannerKey, string][]
        ).map(([k, value]) => (
          <li key={k}>
            <button type="button" onClick={() => go(at(k))}>
              <span className="wz-ico"><Icon name={STEPS[at(k)].icon} size={24} /></span>
              <span className="min-w-0 flex-1">
                <span className="wz-review-label">{t[k]}</span>
                <span className="wz-review-value">{value || t.notSet}</span>
              </span>
              <span className="wz-review-edit"><Icon name="pencil" size={18} /><span className="sr-only">{t.change}</span></span>
            </button>
          </li>
        ))}
      </ul>
    ),
  };

  const here = STEPS[step];
  const photo = stepPhoto(step, a.city, a.traditions);
  const progress = filled(t.stepOf, { n: step + 1, total: STEPS.length }, lang);

  return (
    <div className="wz">
      <a href="#main" className="lg-btn lg-btn--accent sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50">{d.nav.skip}</a>

      <header className="wz-top">
        <Link to={`/${lang}`} className="wz-brand" aria-label={d.brand.name} onClick={() => saveDraft(withDates())}>
          <BrandMark size={30} />
          <span>{d.brand.name}</span>
        </Link>
        <nav className="wz-rail" aria-label={t.wzSteps}>
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.key}>
                <button type="button" aria-current={i === step ? "step" : undefined} data-done={i < step || undefined} aria-label={`${num(i + 1, lang)}. ${t[s.key]}`} title={t[s.key]} onClick={() => go(i)}>
                  <Icon name={s.icon} size={20} />
                </button>
              </li>
            ))}
          </ol>
        </nav>
        <div className="wz-top-end">
          <LangToggle lang={lang} />
          <Link to={`/${lang}/wedding-planner`} className="wz-exit" aria-label={t.saveExit} onClick={() => saveDraft(withDates())}>
            <Icon name="close" size={18} />
            <span>{t.wzExit}</span>
          </Link>
        </div>
        <div className="wz-progress" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} aria-label={t.wizardTitle}>
          <i style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} />
        </div>
      </header>

      <div className="wz-body">
        <aside className="wz-side">
          <figure className="wz-photo">
            <img key={photo.src} src={photo.src} alt={photo.alt[lang]} width={900} height={600} style={{ objectPosition: photo.focus }} />
            <figcaption>
              {t.wzPhoto}: <a href={photo.url} target="_blank" rel="noopener noreferrer">{photo.author}</a>, {photo.licence}. {t.wzPhotoNote}
            </figcaption>
          </figure>

          <section className="wz-live" aria-label={t.liveTitle} aria-live="polite">
            <p className="wz-live-head">{[t.liveTitle, a.city && cityName(a.city, lang), a.guests ? `${t.guests}: ${num(a.guests, lang)}` : ""].filter(Boolean).join(" · ")}</p>
            <dl>
              <div><dt>{t.budget}</dt><dd key={a.budget} className="wz-pop">{a.budget ? money(a.budget, lang) : t.notSet}</dd></div>
              <div><dt>{t.liveEstimate}</dt><dd key={estimate?.plan ?? "none"} className="wz-pop">{estimate ? money(estimate.plan, lang) : "—"}</dd></div>
              {left !== null && <div><dt>{over ? t.liveOver : t.liveRemaining}</dt><dd key={left} className={`wz-pop ${over ? "text-err" : "text-ok"}`}>{money(Math.abs(left), lang)}</dd></div>}
            </dl>
            {used > 0 && <div className="wz-meter" data-over={over || undefined} aria-hidden="true"><i style={{ width: `${used}%` }} /></div>}
            {over && a.strictBudget && <p className="lg-status mt-3" role="alert">{t.liveStrict}</p>}
            {over && (
              <p className="mt-2 flex flex-wrap gap-2">
                {(["sBudget", "sGuests", "sServices"] as const).map((k) => (
                  <button key={k} type="button" className="lg-btn lg-btn--ghost lg-btn--sm !min-h-11" onClick={() => go(at(k))}><Icon name={STEPS[at(k)].icon} size={16} />{t[k]}</button>
                ))}
              </p>
            )}
            <p className="lg-hint mt-2">
              {estimate ? t.liveNote : t.liveNeedGuests}
              {estimate && estimate.unpriced.length > 0 ? ` ${filled(t.liveUnpriced, { n: estimate.unpriced.length }, lang)}` : ""}
            </p>
          </section>
        </aside>

        <main id="main" tabIndex={-1} className="wz-main">
          <form ref={form} id="wz-form" onSubmit={submit}>
            <div key={`${here.key}-${round > 0 && here.key !== "sBudget" ? round : 0}`} className="wz-stage" data-back={backward || undefined}>
              <h1 ref={top} tabIndex={-1} className="wz-question">{t[here.question]}</h1>
              <p className="wz-help">{t[here.help]}</p>
              {body[here.key]()}
            </div>
          </form>
          <div className="wz-note">
            <p className="lg-hint">{t.draftSaved}</p>
            <button type="button" className="lg-btn lg-btn--text !px-3" onClick={startOver}><Icon name="restart" size={16} />{t.startOver}</button>
          </div>
        </main>
      </div>

      <footer className="wz-bottom">
        <button type="button" className="lg-btn lg-btn--ghost lg-btn--lg wz-back" disabled={step === 0} onClick={() => go(step - 1)}><Icon name="left" size={18} /><span>{t.back}</span></button>
        <p className="wz-where" aria-live="polite">
          <span>{progress}<span className="wz-where-name"> · {t[here.key]}</span></span>
          {estimate && <span className={`wz-where-money ${over ? "text-err" : ""}`}>{t.liveEstimate}: <span className="whitespace-nowrap">{money(estimate.plan, lang)}</span></span>}
        </p>
        <button type="submit" form="wz-form" className="lg-btn lg-btn--accent lg-btn--lg wz-next">{step === STEPS.length - 1 ? t.seePlan : t.next}<Icon name="right" size={18} /></button>
      </footer>
    </div>
  );
}
