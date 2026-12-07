/** The panels of the vendor dashboard. All data comes from the Lagan API (the account's own listing, enquiries and calendar); each panel has a loading, an error and an empty state. */
import { useCallback, useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { categories } from "@/data/seed";
import { ALL_CITIES } from "@/lib/cities";
import { vendorText, fillText, type VendorText } from "@/i18n/vendor";
import { ApiError } from "@/lib/api";
import { adToBs, BS_MONTHS_EN } from "@/lib/bsdate";
import { pick } from "@/lib/format";
import type { Locale } from "@/lib/types";
import { listingCompleteness, vendorApi, type Block, type Enquiry, type Pkg, type VendorProfile } from "@/lib/vendorApi";
import { PackageTermsFields } from "./PackageTermsFields";
import { EnquiryMoney } from "@/components/marketplace/EnquiryMoney";
import { plannerText } from "@/i18n/planner";
import "@/styles/vendor.css";

/* ---------- a tiny data hook with the three states ---------- */

export type State<T> = { status: "loading" } | { status: "error"; offline: boolean } | { status: "ready"; data: T };

export function useLoad<T>(load: () => Promise<T>, deps: readonly unknown[] = []): [State<T>, (v: T) => void, () => void] {
  const [state, setState] = useState<State<T>>({ status: "loading" });
  const [n, setN] = useState(0);
  useEffect(() => {
    let live = true;
    load()
      .then((data) => live && setState({ status: "ready", data }))
      .catch((e) => live && setState({ status: "error", offline: e instanceof ApiError && e.offline }));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, ...deps]);
  const reload = useCallback(() => {
    setState({ status: "loading" });
    setN((x) => x + 1);
  }, []);
  return [state, (data) => setState({ status: "ready", data }), reload];
}

export function Gate<T>({ state, t, retry, children }: { state: State<T>; t: VendorText; retry: () => void; children: (d: T) => ReactNode }) {
  if (state.status === "loading")
    return (
      <div className="vd-skel" role="status" aria-label={t.loading}>
        <i />
        <i />
        <i />
      </div>
    );
  if (state.status === "error")
    return (
      <div className="vd-state" role="alert">
        <p>{state.offline ? t.needServer : t.loadFailed}</p>
        <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm" onClick={retry}>
          {t.retry}
        </button>
      </div>
    );
  return <>{children(state.data)}</>;
}

export const fmtDate = (iso: string, lang: Locale) => (iso ? new Date(iso).toLocaleDateString(lang === "en" ? "en-GB" : "hi-IN", { day: "numeric", month: "short", year: "numeric" }) : "");
const digits = (p: string) => p.replace(/\D/g, "");
const waLink = (phone: string, text: string) => {
  const d = digits(phone);
  const full = d.startsWith("977") ? d : d.startsWith("0") ? `977${d.slice(1)}` : d.length === 10 ? `977${d}` : d;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
};

/* ---------- overview ---------- */

export function OverviewPanel({ lang, go }: { lang: Locale; go: (tab: string) => void }) {
  const t = vendorText(lang);
  const [prof, , reloadP] = useLoadPair();
  const [enq, , reloadE] = useLoad(vendorApi.enquiries);
  const [blocks, , reloadB] = useLoad(vendorApi.blocks);
  const retry = () => (reloadP(), reloadE(), reloadB());
  const loading = prof.status === "loading" || enq.status === "loading" || blocks.status === "loading";
  const failed = prof.status === "error" ? prof : enq.status === "error" ? enq : blocks.status === "error" ? blocks : null;
  if (loading || failed) return <Gate state={failed ?? ({ status: "loading" } as State<null>)} t={t} retry={retry}>{() => null}</Gate>;
  const p = (prof as { data: VendorProfile }).data;
  const e = (enq as { data: Enquiry[] }).data;
  const b = (blocks as { data: Block[] }).data;
  const c = listingCompleteness(p);
  const count = (s: Enquiry["status"]) => e.filter((x) => x.status === s).length;
  const banner = p.status === "verified" ? { k: t.statusVerified, body: t.verifiedBody, tone: "ok" } : p.status === "rejected" ? { k: t.statusRejected, body: t.rejectedBody, tone: "bad" } : { k: t.statusPending, body: t.pendingBody, tone: "wait" };

  return (
    <div className="vd">
      <section className="vd-banner" data-tone={banner.tone}>
        <div>
          <p className="vd-k">{banner.k}</p>
          <p className="vd-body">{banner.body}</p>
          {p.status === "rejected" && p.reviewNote && (
            <p className="vd-note">
              <strong>{t.reviewNote}:</strong> {p.reviewNote}
            </p>
          )}
        </div>
        {p.status === "verified" && (
          <Link to={`/${lang}/v/${p.slug}`} className="lg-btn lg-btn--ghost lg-btn--sm" target="_blank" rel="noreferrer">
            {t.viewPublic}
          </Link>
        )}
      </section>

      <dl className="vd-stats">
        {(
          [
            [t.statNew, count("new"), "new"],
            [t.statAll, e.length, "all"],
            [t.statReplied, count("replied"), "replied"],
            [t.statBooked, count("booked"), "booked"],
            [t.statDates, b.length, "calendar"],
          ] as const
        ).map(([label, n, tab]) => (
          <div key={label} className="vd-stat">
            <dt>{label}</dt>
            <dd>
              <button type="button" onClick={() => go(tab === "calendar" ? "vendorCalendar" : "vendorEnquiries")} className="vd-stat-n">
                {n}
              </button>
            </dd>
          </div>
        ))}
      </dl>

      <div className="vd-two">
        <section className="vd-card">
          <h2>{fillText(t.completeness, { p: c.percent })}</h2>
          <div className="acc-progress" role="progressbar" aria-valuenow={c.percent} aria-valuemin={0} aria-valuemax={100}>
            <i style={{ width: `${c.percent}%` }} />
          </div>
          {c.missing.length > 0 && (
            <>
              <h3 className="vd-h3">{t.nextSteps}</h3>
              <ul className="vd-todo">
                {c.missing.map((m) => (
                  <li key={m}>
                    <button type="button" onClick={() => go(m === "packages" ? "vendorPackages" : "vendorListing")}>
                      {t[`missing_${m}` as keyof VendorText]}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
        <section className="vd-card">
          <h2>{t.latest}</h2>
          {e.length === 0 ? (
            <p className="vd-empty">{t.noEnquiries}</p>
          ) : (
            <ul className="vd-mini">
              {e.slice(0, 4).map((x) => (
                <li key={x.id}>
                  <button type="button" onClick={() => go("vendorEnquiries")}>
                    <strong>{x.name}</strong>
                    <span className="vd-pill" data-s={x.status}>
                      {t[x.status]}
                    </span>
                    <small>{fmtDate(x.created_at, lang)}</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

function useLoadPair() {
  return useLoad(vendorApi.profile);
}

/* ---------- enquiries ---------- */

export function EnquiriesPanel({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const t = vendorText(lang);
  const [state, set, retry] = useLoad(vendorApi.enquiries);
  const [filter, setFilter] = useState<"all" | Enquiry["status"]>("all");
  const [openId, setOpenId] = useState<number | null>(null);
  const [draft, setDraft] = useState<Record<number, string>>({});

  return (
    <Gate state={state} t={t} retry={retry}>
      {(list) => {
        const shown = list.filter((x) => filter === "all" || x.status === filter);
        const cur = list.find((x) => x.id === openId) ?? null;
        const update = async (id: number, patch: Partial<Pick<Enquiry, "status" | "note">>) => {
          try {
            const u = await vendorApi.updateEnquiry(id, patch);
            set(list.map((x) => (x.id === id ? u : x)));
            if ("note" in patch) onToast(t.noteSaved);
          } catch (e) {
            onToast(e instanceof ApiError ? e.message : t.loadFailed);
          }
        };
        const counts = (s: "all" | Enquiry["status"]) => (s === "all" ? list.length : list.filter((x) => x.status === s).length);
        return (
          <div className="vd-inbox">
            <div className="vd-chips" role="tablist" aria-label={t.tabEnquiries}>
              {(["all", "new", "replied", "booked", "closed"] as const).map((s) => (
                <button key={s} type="button" role="tab" aria-selected={filter === s} className="vd-chip" onClick={() => setFilter(s)}>
                  {t[s]} <span>{counts(s)}</span>
                </button>
              ))}
            </div>
            {list.length === 0 ? (
              <p className="vd-empty vd-card">{t.noEnquiries}</p>
            ) : (
              <div className="vd-split">
                <ul className="vd-list" aria-label={t.tabEnquiries}>
                  {shown.map((x) => (
                    <li key={x.id}>
                      <button type="button" className="vd-row" aria-current={x.id === openId} onClick={() => setOpenId(x.id)}>
                        <span className="vd-row-top">
                          <strong>{x.name}</strong>
                          <span className="vd-pill" data-s={x.status}>
                            {t[x.status]}
                          </span>
                        </span>
                        <span className="vd-row-msg">{x.message}</span>
                        <small>
                          {fmtDate(x.created_at, lang)}
                          {x.event_date ? ` · ${t.event}: ${fmtDate(x.event_date, lang)}` : ""}
                        </small>
                      </button>
                    </li>
                  ))}
                </ul>
                <article className="vd-detail vd-card" aria-live="polite">
                  {!cur ? (
                    <p className="vd-empty">{t.pick}</p>
                  ) : (
                    <>
                      <header>
                        <h2>{cur.name}</h2>
                        <p className="vd-sub">
                          {t.received}: {fmtDate(cur.created_at, lang)}
                        </p>
                      </header>
                      <dl className="vd-facts">
                        <div>
                          <dt>{t.event}</dt>
                          <dd>{cur.event_date ? fmtDate(cur.event_date, lang) : "—"}</dd>
                        </div>
                        <div>
                          <dt>{t.guests}</dt>
                          <dd>{cur.guests || "—"}</dd>
                        </div>
                      </dl>
                      <p className="vd-msg">{cur.message}</p>
                      <div className="vd-contact">
                        {cur.phone && (
                          <>
                            <a className="lg-btn lg-btn--ghost lg-btn--sm" href={`tel:${cur.phone.replace(/[^\d+]/g, "")}`}>
                              {t.call}
                            </a>
                            <a className="lg-btn lg-btn--ghost lg-btn--sm" href={waLink(cur.phone, `Namaste ${cur.name},`)} target="_blank" rel="noreferrer" onClick={() => cur.status === "new" && update(cur.id, { status: "replied" })}>
                              {t.whatsapp}
                            </a>
                          </>
                        )}
                        {cur.email && (
                          <a className="lg-btn lg-btn--ghost lg-btn--sm" href={`mailto:${cur.email}`} onClick={() => cur.status === "new" && update(cur.id, { status: "replied" })}>
                            {t.email}
                          </a>
                        )}
                      </div>
                      <div className="vd-status" role="group" aria-label={t.setStatus}>
                        <span>{t.setStatus}</span>
                        {(["new", "replied", "booked", "closed"] as const).map((s) => (
                          <button key={s} type="button" className="vd-chip" aria-pressed={cur.status === s} onClick={() => update(cur.id, { status: s })}>
                            {t[s]}
                          </button>
                        ))}
                      </div>
                      <label className="acc-field">
                        <span>{t.notes}</span>
                        <textarea className="acc-input vd-ta" rows={3} value={draft[cur.id] ?? cur.note} maxLength={600} onChange={(e) => setDraft({ ...draft, [cur.id]: e.target.value })} onBlur={() => draft[cur.id] !== undefined && draft[cur.id] !== cur.note && update(cur.id, { note: draft[cur.id] })} />
                        <small className="auth-hint">{t.notesHint}</small>
                      </label>
                      <EnquiryMoney key={cur.id} lang={lang} enquiry={cur} onToast={onToast} onSent={() => set(list.map((x) => (x.id === cur.id && x.status === "new" ? { ...x, status: "replied" } : x)))} />
                    </>
                  )}
                </article>
              </div>
            )}
          </div>
        );
      }}
    </Gate>
  );
}

/* ---------- calendar ---------- */

const pad = (n: number) => String(n).padStart(2, "0");
const isoOf = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

export function CalendarPanel({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const t = vendorText(lang);
  const [state, set, retry] = useLoad(vendorApi.blocks);
  const today = new Date();
  const [ym, setYm] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const todayIso = isoOf(today.getFullYear(), today.getMonth(), today.getDate());

  return (
    <Gate state={state} t={t} retry={retry}>
      {(blocks) => {
        const by = new Map(blocks.map((b) => [b.date, b]));
        const first = new Date(ym.y, ym.m, 1).getDay();
        const days = new Date(ym.y, ym.m + 1, 0).getDate();
        const cycle = async (iso: string) => {
          const cur = by.get(iso)?.status ?? "free";
          const next = cur === "free" ? "booked" : cur === "booked" ? "blocked" : "free";
          try {
            set(await vendorApi.setBlock(iso, next));
          } catch (e) {
            onToast(e instanceof ApiError ? e.message : t.loadFailed);
          }
        };
        const move = (d: number) => setYm((x) => ({ y: x.y + Math.floor((x.m + d) / 12), m: (((x.m + d) % 12) + 12) % 12 }));
        const onKey = (e: KeyboardEvent<HTMLButtonElement>, iso: string) => {
          const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : e.key === "ArrowDown" ? 7 : e.key === "ArrowUp" ? -7 : 0;
          if (!step) return;
          e.preventDefault();
          const d = new Date(`${iso}T00:00:00`);
          d.setDate(d.getDate() + step);
          const next = isoOf(d.getFullYear(), d.getMonth(), d.getDate());
          if (d.getMonth() !== ym.m) setYm({ y: d.getFullYear(), m: d.getMonth() });
          window.setTimeout(() => document.querySelector<HTMLButtonElement>(`[data-iso="${next}"]`)?.focus(), 0);
        };
        const monthName = new Date(ym.y, ym.m, 1).toLocaleDateString(lang === "en" ? "en-GB" : "hi-IN", { month: "long", year: "numeric" });
        return (
          <section className="vd-card vd-cal">
            <p className="vd-sub">{t.calendarLede}</p>
            <div className="vd-cal-head">
              <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm" onClick={() => move(-1)} aria-label={t.prev}>
                ←
              </button>
              <h2 aria-live="polite">{monthName}</h2>
              <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm" onClick={() => move(1)} aria-label={t.next}>
                →
              </button>
              <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm" onClick={() => setYm({ y: today.getFullYear(), m: today.getMonth() })}>
                {t.today}
              </button>
            </div>
            {/* a group of day buttons (each names its full date and status); the weekday row is visual only */}
            <div className="vd-cal-grid" role="group" aria-label={monthName}>
              {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
                <span key={i} className="vd-cal-dow" aria-hidden="true">
                  {d}
                </span>
              ))}
              {Array.from({ length: first }, (_, i) => (
                <span key={`e${i}`} aria-hidden="true" />
              ))}
              {Array.from({ length: days }, (_, i) => {
                const d = i + 1;
                const iso = isoOf(ym.y, ym.m, d);
                const s = by.get(iso)?.status ?? "free";
                const bs = adToBs(iso);
                return (
                  <button key={iso} type="button" data-iso={iso} className="vd-day" data-s={s} data-today={iso === todayIso ? "" : undefined} onClick={() => cycle(iso)} onKeyDown={(e) => onKey(e, iso)} aria-label={`${iso}, BS ${bs.day} ${BS_MONTHS_EN[bs.month - 1]}, ${s === "free" ? t.free : s === "booked" ? t.booked : t.blocked}`}>
                    <b>{d}</b>
                    <small>{bs.day}</small>
                  </button>
                );
              })}
            </div>
            <ul className="vd-legend">
              <li data-s="free">{t.free}</li>
              <li data-s="booked">{t.booked}</li>
              <li data-s="blocked">{t.blocked}</li>
            </ul>
          </section>
        );
      }}
    </Gate>
  );
}

/* ---------- listing and packages (one profile, two views, one Save) ---------- */

const LANGS = ["Nepali", "English", "Hindi", "Maithili", "Bhojpuri", "Newari"];

export function ListingPanel({ lang, onToast, part, onSaved }: { lang: Locale; onToast: (m: string) => void; part: "listing" | "packages"; onSaved?: (p: VendorProfile) => void }) {
  const t = vendorText(lang);
  const [state, , retry] = useLoad(vendorApi.profile);
  return (
    <Gate state={state} t={t} retry={retry}>
      {(p) => <ListingForm key={p.updatedAt} lang={lang} t={t} initial={p} onToast={onToast} part={part} onSaved={onSaved} />}
    </Gate>
  );
}

function ListingForm({ lang, t, initial, onToast, part, onSaved }: { lang: Locale; t: VendorText; initial: VendorProfile; onToast: (m: string) => void; part: "listing" | "packages"; onSaved?: (p: VendorProfile) => void }) {
  const [p, setP] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [tag, setTag] = useState("");
  const dirty = useMemo(() => JSON.stringify(p) !== JSON.stringify(initial), [p, initial]);
  const set = (patch: Partial<VendorProfile>) => setP((x) => ({ ...x, ...patch }));
  const setPkg = (i: number, patch: Partial<Pkg>) => set({ packages: p.packages.map((k, j) => (j === i ? { ...k, ...patch } : k)) });
  const save = useCallback(async () => {
    setSaving(true);
    try {
      const saved = await vendorApi.saveProfile(p);
      onSaved?.(saved);
      setP(saved);
      onToast(t.saved);
    } catch (e) {
      onToast(e instanceof ApiError ? e.message : t.loadFailed);
    } finally {
      setSaving(false);
    }
  }, [p, onToast, onSaved, t]);

  const bar = (
    <div className="vd-savebar" data-dirty={dirty ? "" : undefined}>
      <span aria-live="polite">{dirty ? t.unsaved : ""}</span>
      <button type="button" className="lg-btn lg-btn--accent" disabled={!dirty || saving} onClick={save}>
        {saving ? t.saving : t.save}
      </button>
    </div>
  );

  if (part === "packages")
    return (
      <div className="vd-form">
        <section className="vd-card">
          <h2>{t.tabPackages}</h2>
          {p.packages.length === 0 && <p className="vd-empty">{t.noPackages}</p>}
          {!!p.held?.length && <p className="vd-sub">{plannerText(lang).mk_heldRule}</p>}
          <div className="vd-pkgs">
            {p.packages.map((k, i) => (
              <fieldset key={i} className="vd-pkg">
                <legend>{k.name || `${t.tabPackages} ${i + 1}`}</legend>
                {p.held?.filter((h) => h.name === k.name).map((h) => (
                  <p key={h.name} className="lg-status" role="status">{fillText(plannerText(lang).mk_heldNotice, { note: h.note })}</p>
                ))}
                <div className="auth-row auth-row-2">
                  <label className="acc-field">
                    <span>{t.packageName}</span>
                    <input className="acc-input" value={k.name} maxLength={60} onChange={(e) => setPkg(i, { name: e.target.value })} />
                  </label>
                  <label className="acc-field">
                    <span>{t.packagePrice}</span>
                    <input className="acc-input" type="number" min={0} inputMode="numeric" value={k.price || ""} onChange={(e) => setPkg(i, { price: Number(e.target.value) || 0 })} />
                  </label>
                </div>
                <label className="acc-field">
                  <span>{t.inclusions}</span>
                  <textarea className="acc-input vd-ta" rows={4} value={k.inclusions.join("\n")} onChange={(e) => setPkg(i, { inclusions: e.target.value.split("\n").slice(0, 12) })} />
                </label>
                <PackageTermsFields lang={lang} terms={k.terms} onChange={(terms) => setPkg(i, { terms })} />
                <button type="button" className="vd-link-danger" onClick={() => set({ packages: p.packages.filter((_, j) => j !== i) })}>
                  {t.removePackage}
                </button>
              </fieldset>
            ))}
          </div>
          {p.packages.length < 8 ? (
            <button type="button" className="lg-btn lg-btn--ghost" onClick={() => set({ packages: [...p.packages, { name: "", price: 0, inclusions: [] }] })}>
              + {t.addPackage}
            </button>
          ) : (
            <p className="vd-sub">{t.maxPackages}</p>
          )}
        </section>
        {bar}
      </div>
    );

  return (
    <div className="vd-form">
      <section className="vd-card">
        <h2>{t.tabListing}</h2>
        <div className="auth-row auth-row-2">
          <label className="acc-field">
            <span>{t.businessName}</span>
            <input className="acc-input" value={p.businessName} maxLength={80} onChange={(e) => set({ businessName: e.target.value })} />
          </label>
          <label className="acc-field">
            <span>{t.category}</span>
            <select className="acc-input" value={p.category} onChange={(e) => set({ category: e.target.value })}>
              {categories.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {pick(c, "name", lang)}
                </option>
              ))}
            </select>
          </label>
          <label className="acc-field">
            <span>{t.city}</span>
            <select className="acc-input" value={p.city} onChange={(e) => set({ city: e.target.value })}>
              {ALL_CITIES.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {pick(c, "name", lang)}
                </option>
              ))}
            </select>
          </label>
          <label className="acc-field">
            <span>{t.address}</span>
            <input className="acc-input" value={p.address} maxLength={160} onChange={(e) => set({ address: e.target.value })} />
          </label>
          <label className="acc-field">
            <span>{t.phone}</span>
            <input className="acc-input" type="tel" value={p.phone} onChange={(e) => set({ phone: e.target.value })} />
          </label>
          <label className="acc-field">
            <span>{t.whatsappNo}</span>
            <input className="acc-input" type="tel" value={p.whatsapp} onChange={(e) => set({ whatsapp: e.target.value })} />
          </label>
        </div>
        <label className="acc-field">
          <span>{t.website}</span>
          <input className="acc-input" type="url" inputMode="url" placeholder="https://" value={p.website} onChange={(e) => set({ website: e.target.value })} />
        </label>
      </section>

      <section className="vd-card">
        <label className="acc-field">
          <span>{t.descEn}</span>
          <textarea className="acc-input vd-ta" rows={5} value={p.descriptionEn} maxLength={1200} onChange={(e) => set({ descriptionEn: e.target.value })} />
          <small className="auth-hint">{p.descriptionEn.length}/1200</small>
        </label>
        <label className="acc-field">
          <span>{t.descNe}</span>
          <textarea className="acc-input vd-ta" rows={4} lang="ne" value={p.descriptionNe} maxLength={1200} onChange={(e) => set({ descriptionNe: e.target.value })} />
        </label>
      </section>

      <section className="vd-card">
        <div className="auth-row auth-row-2">
          <label className="acc-field">
            <span>{t.priceFrom}</span>
            <input className="acc-input" type="number" min={0} inputMode="numeric" value={p.priceFrom || ""} onChange={(e) => set({ priceFrom: Number(e.target.value) || 0 })} />
          </label>
          <label className="acc-field">
            <span>{t.priceTo}</span>
            <input className="acc-input" type="number" min={0} inputMode="numeric" value={p.priceTo || ""} onChange={(e) => set({ priceTo: Number(e.target.value) || 0 })} />
          </label>
        </div>
        <label className="acc-field">
          <span>{t.priceType}</span>
          <select className="acc-input" value={p.priceType} onChange={(e) => set({ priceType: e.target.value as VendorProfile["priceType"] })}>
            <option value="from">{t.priceFromT}</option>
            <option value="fixed">{t.priceFixed}</option>
            <option value="per_plate">{t.pricePlate}</option>
            <option value="per_hour">{t.priceHour}</option>
          </select>
        </label>
        <div className="acc-field">
          <span id="svc">{t.services}</span>
          <ul className="vd-tags" aria-labelledby="svc">
            {p.services.map((s) => (
              <li key={s}>
                {s}
                <button type="button" aria-label={`${t.removePackage} ${s}`} onClick={() => set({ services: p.services.filter((x) => x !== s) })}>
                  ×
                </button>
              </li>
            ))}
          </ul>
          <input
            className="acc-input"
            value={tag}
            maxLength={60}
            aria-labelledby="svc"
            onChange={(e) => setTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                const v = tag.trim();
                if (v && !p.services.includes(v) && p.services.length < 20) set({ services: [...p.services, v] });
                setTag("");
              }
            }}
          />
          <small className="auth-hint">{t.servicesHint}</small>
        </div>
        <fieldset className="vd-langs">
          <legend>{t.languages}</legend>
          {LANGS.map((l) => (
            <label key={l} className="auth-check">
              <input type="checkbox" checked={p.languages.includes(l)} onChange={(e) => set({ languages: e.target.checked ? [...p.languages, l] : p.languages.filter((x) => x !== l) })} />
              <span>{l}</span>
            </label>
          ))}
        </fieldset>
      </section>
      {bar}
    </div>
  );
}
