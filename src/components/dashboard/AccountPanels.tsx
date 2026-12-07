/** The Profile and Settings pages of the dashboard (shared by the couple's and the admin's). Everything saves to this device; see lib/account.ts. */
import { useId, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar } from "../AccountMenu";
import { accountText, fill } from "@/i18n/account";
import { TONES, deleteAllData, exportAllData, profileCompleteness, updateAccount, updatePrefs, useAccount, type Account, type Prefs } from "@/lib/account";
import { resetAllDemoData } from "@/lib/repo/dashboard";
import type { Locale } from "@/lib/types";
import { PLANNER_ENABLED } from "@/lib/features";
import "@/styles/account.css";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[\d\s-]{7,16}$/;
const FIELD_LABEL = { name: "name", email: "email", phone: "phone", city: "city", weddingDate: "weddingDate" } as const;

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="acc-field">
      <span>{label}</span>
      {children}
      {error && (
        <small role="alert" className="acc-err">
          {error}
        </small>
      )}
    </label>
  );
}

function daysUntil(iso: string): number | null {
  if (!iso) return null;
  const t = Date.parse(`${iso}T00:00:00`);
  if (Number.isNaN(t)) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((t - today.getTime()) / 86_400_000);
}

export function ProfilePanel({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const acc = useAccount();
  const t = accountText(lang);
  const uid = useId();
  // the form edits a draft; Save writes it
  const [draft, setDraft] = useState<Pick<Account, "name" | "email" | "phone" | "city" | "weddingDate" | "tone"> | null>(null);
  const [errors, setErrors] = useState<Partial<Record<"name" | "email" | "phone", string>>>({});
  const view = useMemo(() => (acc ? { name: acc.name, email: acc.email, phone: acc.phone, city: acc.city, weddingDate: acc.weddingDate, tone: acc.tone } : null), [acc]);
  if (!acc || !view) return null;
  const cur = draft ?? view;
  const dirty = JSON.stringify(cur) !== JSON.stringify(view);
  const set = (patch: Partial<typeof cur>) => setDraft({ ...cur, ...patch });
  const comp = profileCompleteness({ ...acc, ...cur });
  const days = daysUntil(cur.weddingDate);

  const save = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!cur.name.trim()) next.name = t.errName;
    if (cur.email.trim() && !EMAIL.test(cur.email.trim())) next.email = t.errEmail;
    if (cur.phone.trim() && !PHONE.test(cur.phone.trim())) next.phone = t.errPhone;
    setErrors(next);
    if (Object.keys(next).length) return;
    updateAccount({ ...cur, name: cur.name.trim(), email: cur.email.trim(), phone: cur.phone.trim(), city: cur.city.trim() });
    setDraft(null);
    onToast(t.saved);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <form className="acc-card acc-grid" onSubmit={save} noValidate aria-labelledby={`${uid}-h`}>
        <div>
          <h2 id={`${uid}-h`} className="font-display text-2xl text-ink">
            {t.profileTitle}
          </h2>
          <p className="mt-1 text-sm text-muted">{t.profileLede}</p>
        </div>
        <div className="flex items-center gap-4">
          <Avatar name={cur.name} tone={cur.tone} size={64} />
          <div>
            <p className="mb-2 text-[13px] font-semibold text-ink-2">{t.avatarColour}</p>
            <div className="acc-tones" role="radiogroup" aria-label={t.avatarColour}>
              {TONES.map((c, i) => (
                <button key={c} type="button" role="radio" aria-checked={cur.tone === i} aria-label={`${t.avatarColour} ${i + 1}`} className="acc-tone" style={{ background: c, color: c }} onClick={() => set({ tone: i })} />
              ))}
            </div>
          </div>
        </div>
        <div className="acc-grid acc-grid-2">
          <Field label={t.name} error={errors.name}>
            <input className="acc-input" value={cur.name} autoComplete="name" onChange={(e) => set({ name: e.target.value })} aria-invalid={!!errors.name} />
          </Field>
          <Field label={t.email} error={errors.email}>
            <input className="acc-input" type="email" value={cur.email} autoComplete="email" onChange={(e) => set({ email: e.target.value })} aria-invalid={!!errors.email} />
          </Field>
          <Field label={t.phone} error={errors.phone}>
            <input className="acc-input" type="tel" inputMode="tel" value={cur.phone} autoComplete="tel" onChange={(e) => set({ phone: e.target.value })} aria-invalid={!!errors.phone} />
          </Field>
          <Field label={t.city}>
            <input className="acc-input" value={cur.city} autoComplete="address-level2" onChange={(e) => set({ city: e.target.value })} />
          </Field>
          <Field label={t.weddingDate}>
            <input className="acc-input" type="date" value={cur.weddingDate} onChange={(e) => set({ weddingDate: e.target.value })} />
          </Field>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="lg-btn lg-btn--accent" disabled={!dirty}>
            {t.save}
          </button>
          {dirty && (
            <button
              type="button"
              className="lg-btn lg-btn--ghost"
              onClick={() => {
                setDraft(null);
                setErrors({});
              }}
            >
              {t.discard}
            </button>
          )}
        </div>
      </form>

      <aside className="grid content-start gap-4">
        <div className="acc-card">
          <p className="text-sm font-semibold text-ink">{fill(t.completeness, { p: comp.percent })}</p>
          <div className="acc-progress mt-3" role="progressbar" aria-valuenow={comp.percent} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${comp.percent}%` }} />
          </div>
          <p className="mt-3 text-sm text-muted">{comp.missing.length ? fill(t.completeBody, { fields: comp.missing.map((f) => t[FIELD_LABEL[f]].toLowerCase()).join(", ") }) : t.completeDone}</p>
        </div>
        {days !== null && (
          <div className="acc-card text-center">
            <p className="font-display text-5xl tabular-nums text-accent">{days > 0 ? days : "♥"}</p>
            <p className="mt-1 text-sm text-muted">{days > 0 ? fill(t.daysTo, { n: days }) : days === 0 ? t.weddingToday : t.weddingPast}</p>
          </div>
        )}
        <p className="px-1 text-xs text-muted">{fill(t.memberSince, { date: new Date(acc.since).toLocaleDateString(lang === "en" ? "en-GB" : "hi-IN", { year: "numeric", month: "long", day: "numeric" }) })}</p>
      </aside>
    </div>
  );
}

function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button type="button" role="switch" aria-checked={checked} aria-label={label} className="acc-switch" onClick={() => onChange(!checked)} />;
}

function Row({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div className="acc-row">
      <div>
        <h3>{title}</h3>
        {hint && <p>{hint}</p>}
      </div>
      {children}
    </div>
  );
}

export function SettingsPanel({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const acc = useAccount();
  const t = accountText(lang);
  const navigate = useNavigate();
  if (!acc) return null;
  const p = acc.prefs;
  const toggle = (k: keyof Prefs) => (v: boolean) => {
    updatePrefs({ [k]: v } as Partial<Prefs>);
    onToast(t.saved);
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([exportAllData()], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "lagan-my-data.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    onToast(t.exported);
  };
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <div>
        <h2 className="font-display text-2xl text-ink">{t.settingsTitle}</h2>
        <p className="mt-1 text-sm text-muted">{t.settingsLede}</p>
      </div>

      <section className="acc-card" aria-labelledby="set-notify">
        <h3 id="set-notify" className="mb-1 text-[13px] font-bold uppercase tracking-[0.14em] text-muted">
          {t.secNotify}
        </h3>
        <Row title={t.notifyReplies} hint={t.notifyRepliesHint}>
          <Switch checked={p.notifyReplies} onChange={toggle("notifyReplies")} label={t.notifyReplies} />
        </Row>
        {PLANNER_ENABLED && (
          <Row title={t.notifyTasks} hint={t.notifyTasksHint}>
            <Switch checked={p.notifyTasks} onChange={toggle("notifyTasks")} label={t.notifyTasks} />
          </Row>
        )}
        <Row title={t.notifyProduct} hint={t.notifyProductHint}>
          <Switch checked={p.notifyProduct} onChange={toggle("notifyProduct")} label={t.notifyProduct} />
        </Row>
      </section>

      <section className="acc-card" aria-labelledby="set-privacy">
        <h3 id="set-privacy" className="mb-1 text-[13px] font-bold uppercase tracking-[0.14em] text-muted">
          {t.secPrivacy}
        </h3>
        <Row title={t.showRsvpCount} hint={t.showRsvpCountHint}>
          <Switch checked={p.showRsvpCount} onChange={toggle("showRsvpCount")} label={t.showRsvpCount} />
        </Row>
      </section>

      <section className="acc-card" aria-labelledby="set-look">
        <h3 id="set-look" className="mb-1 text-[13px] font-bold uppercase tracking-[0.14em] text-muted">
          {t.secAppearance}
        </h3>
        <Row title={t.compact} hint={t.compactHint}>
          <Switch checked={p.compact} onChange={toggle("compact")} label={t.compact} />
        </Row>
        <Row title={t.language}>
          <select
            className="acc-input !w-auto"
            value={p.language}
            aria-label={t.language}
            onChange={(e) => {
              updatePrefs({ language: e.target.value as Prefs["language"] });
              onToast(t.saved);
            }}
          >
            <option value="en">English</option>
            <option value="ne">नेपाली</option>
            <option value="hi">हिन्दी</option>
          </select>
        </Row>
      </section>

      <section className="acc-card" aria-labelledby="set-data">
        <h3 id="set-data" className="mb-1 text-[13px] font-bold uppercase tracking-[0.14em] text-muted">
          {t.secData}
        </h3>
        <p className="mb-3 text-sm text-muted">{t.dataBody}</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="lg-btn lg-btn--ghost" onClick={download}>
            {t.export}
          </button>
          <button
            type="button"
            className="lg-btn lg-btn--ghost"
            onClick={() => {
              resetAllDemoData();
              onToast(t.resetDone);
            }}
          >
            {t.resetDemo}
          </button>
        </div>
      </section>

      <section className="acc-card acc-danger-zone" aria-labelledby="set-danger">
        <h3 id="set-danger" className="mb-3 text-[13px] font-bold uppercase tracking-[0.14em] text-[#b42318]">
          {t.danger}
        </h3>
        <button
          type="button"
          className="acc-btn-danger"
          onClick={() => {
            if (!window.confirm(t.deleteConfirm)) return;
            deleteAllData();
            navigate(`/${lang}`);
          }}
        >
          {t.deleteData}
        </button>
      </section>
    </div>
  );
}
