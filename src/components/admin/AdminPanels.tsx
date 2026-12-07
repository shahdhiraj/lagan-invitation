/** Admin pages backed by the database: accounts, vendor applications, the platform overview, all vendors, saved invitations and system status. */
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Gate, fmtDate, useLoad } from "../vendor/VendorPanels";
import { categories, cities, vendors as sampleVendors } from "@/data/seed";
import { isTemplateSlug, templateBySlug, TEMPLATES } from "@/data/templateRegistry";
import { encodeShared, normalizeWedding } from "@/data/weddingData";
import { LOCALES } from "@/i18n";
import { fillText, vendorText } from "@/i18n/vendor";
import { api, ApiError } from "@/lib/api";
import { useAccount } from "@/lib/account";
import { bsYearRange } from "@/lib/bsdate";
import { formatNPR, num, pick } from "@/lib/format";
import { stationeryPath } from "@/lib/stationeryPaths";
import { adminApi, type AdminInvitation, type AdminUser, type AdminVendor } from "@/lib/vendorApi";
import { INVITE_DESIGNS, type Locale } from "@/lib/types";
import { MARKETPLACE_ENABLED } from "@/lib/features";
import "@/styles/vendor.css";

const catName = (slug: string, lang: Locale) => {
  const c = categories.find((x) => x.slug === slug);
  return c ? pick(c, "name", lang) : slug;
};
const cityName = (slug: string, lang: Locale) => {
  const c = cities.find((x) => x.slug === slug);
  return c ? pick(c, "name", lang) : slug;
};

export function UsersPanel({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const t = vendorText(lang);
  const me = useAccount();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [debounced, setDebounced] = useState("");
  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(q), 250);
    return () => window.clearTimeout(id);
  }, [q]);
  const [overview, , reloadO] = useLoad(adminApi.overview);
  // the list loads again when the search or the role changes
  const [state, , reload] = useLoad(() => adminApi.users(debounced, role), [debounced, role]);

  const act = async (fn: () => Promise<unknown>, done?: string) => {
    try {
      await fn();
      if (done) onToast(done);
      reload();
      reloadO();
    } catch (e) {
      onToast(e instanceof ApiError ? e.message : t.loadFailed);
    }
  };

  return (
    <div className="vd">
      <Gate state={overview} t={t} retry={reloadO}>
        {(o) => (
          <dl className="vd-stats">
            {(
              [
                [t.accounts, o.users.total],
                [t.couples, o.users.client],
                ...(MARKETPLACE_ENABLED ? [[t.vendors, o.users.vendor] as const] : []),
                [t.admins, o.users.admin],
                [t.suspended, o.users.suspended],
                [t.sessions, o.sessions],
              ] as const
            ).map(([l, n]) => (
              <div key={l} className="vd-stat">
                <dt>{l}</dt>
                <dd>
                  <span className="vd-stat-n">{n}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Gate>
      <div className="vd-toolbar">
        <input className="acc-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchUsers} aria-label={t.searchUsers} />
        <select className="acc-input" style={{ width: "auto" }} value={role} onChange={(e) => setRole(e.target.value)} aria-label={t.allRoles}>
          <option value="">{t.allRoles}</option>
          <option value="client">{t.couples}</option>
          {MARKETPLACE_ENABLED && <option value="vendor">{t.vendors}</option>}
          <option value="admin">{t.admins}</option>
        </select>
      </div>
      <Gate state={state} t={t} retry={reload}>
        {(users: AdminUser[]) =>
          users.length === 0 ? (
            <p className="vd-empty vd-card">{t.noUsers}</p>
          ) : (
            <div className="vd-table-wrap">
              <table className="vd-table">
                <thead>
                  <tr>
                    <th>{t.users}</th>
                    <th>Role</th>
                    <th>{t.joined}</th>
                    <th>{t.lastSeen}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => {
                    const self = u.id === me?.id;
                    const locked = self || u.isDemo;
                    return (
                      <tr key={u.id}>
                        <td>
                          <strong>{u.name || "—"}</strong> {u.isDemo && <span className="vd-pill">{t.demoAccount}</span>}
                          <br />
                          <small>{u.email}</small>
                        </td>
                        <td>{u.role === "client" ? t.couples : u.role === "vendor" ? t.vendors : t.admins}</td>
                        <td>{fmtDate(u.createdAt, lang)}</td>
                        <td>{u.lastLoginAt ? fmtDate(u.lastLoginAt, lang) : t.never}</td>
                        <td>
                          <div className="vd-actions">
                            {u.status === "active" ? (
                              <button type="button" className="vd-btn-sm" disabled={locked} onClick={() => act(() => adminApi.setUserStatus(u.id, "suspended"))}>
                                {t.suspend}
                              </button>
                            ) : (
                              <button type="button" className="vd-btn-sm" data-tone="ok" disabled={locked} onClick={() => act(() => adminApi.setUserStatus(u.id, "active"))}>
                                {t.reactivate}
                              </button>
                            )}
                            <button
                              type="button"
                              className="vd-btn-sm"
                              data-tone="danger"
                              disabled={locked}
                              onClick={() => {
                                if (window.confirm(t.deleteConfirm)) void act(() => adminApi.deleteUser(u.id));
                              }}
                            >
                              {t.delete}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        }
      </Gate>
    </div>
  );
}

export function ApplicationsPanel({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const t = vendorText(lang);
  const [state, , reload] = useLoad(adminApi.vendors);
  const [notes, setNotes] = useState<Record<number, string>>({});
  const review = async (v: AdminVendor, patch: Parameters<typeof adminApi.reviewVendor>[1]) => {
    try {
      await adminApi.reviewVendor(v.userId, { ...patch, reviewNote: notes[v.userId] ?? v.reviewNote });
      reload();
    } catch (e) {
      onToast(e instanceof ApiError ? e.message : t.loadFailed);
    }
  };
  return (
    <Gate state={state} t={t} retry={reload}>
      {(list) =>
        list.length === 0 ? (
          <p className="vd-empty vd-card">{t.noApplications}</p>
        ) : (
          <div className="vd-apps">
            {list.map((v) => (
              <article key={v.userId} className="vd-card vd-app">
                <header className="vd-row-top">
                  <h3>{v.businessName}</h3>
                  <span className="vd-pill" data-s={v.status === "pending" ? "new" : v.status === "verified" ? "booked" : undefined}>
                    {v.status === "pending" ? t.pending : v.status === "verified" ? t.verified : t.rejected}
                  </span>
                </header>
                <p className="vd-sub">
                  {catName(v.category, lang)} · {cityName(v.city, lang)} · {v.ownerName} ({v.ownerEmail}){v.phone ? ` · ${v.phone}` : ""}
                </p>
                {v.description && <p className="vd-msg">{v.description}</p>}
                <label className="acc-field">
                  <span>{t.noteToVendor}</span>
                  <input className="acc-input" value={notes[v.userId] ?? v.reviewNote} maxLength={400} onChange={(e) => setNotes({ ...notes, [v.userId]: e.target.value })} />
                </label>
                <div className="vd-actions">
                  {v.status !== "verified" && (
                    <button type="button" className="vd-btn-sm" data-tone="ok" onClick={() => review(v, { status: "verified", tier: v.tier === "free" ? "verified" : v.tier })}>
                      {t.approve}
                    </button>
                  )}
                  {v.status !== "rejected" && (
                    <button type="button" className="vd-btn-sm" data-tone="danger" onClick={() => review(v, { status: "rejected" })}>
                      {t.reject}
                    </button>
                  )}
                  {v.status !== "pending" && (
                    <button type="button" className="vd-btn-sm" onClick={() => review(v, { status: "pending" })}>
                      {t.backToPending}
                    </button>
                  )}
                  {v.status === "verified" && (
                    <>
                      <button type="button" className="vd-btn-sm" onClick={() => review(v, { tier: v.tier === "featured" ? "verified" : "featured" })}>
                        {v.tier === "featured" ? t.unfeature : t.feature}
                      </button>
                      <Link className="vd-btn-sm" to={`/${lang}/v/${v.slug}`} target="_blank" rel="noreferrer">
                        {t.viewPublic}
                      </Link>
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )
      }
    </Gate>
  );
}

/* ---------- platform overview: counts from the database, nothing invented ---------- */

const sortedCategories = [...categories].sort((a, b) => a.sort_order - b.sort_order);

function Bars({ rows, lang, empty }: { rows: { key: string; label: string; n: number }[]; lang: Locale; empty: string }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  if (rows.every((r) => r.n === 0)) return <p className="vd-empty">{empty}</p>;
  return (
    <ul className="mt-4 space-y-3">
      {rows.map((r) => (
        <li key={r.key}>
          <div className="flex justify-between text-sm font-medium">
            <span>{r.label}</span>
            <span className="tabular-nums text-muted">{num(r.n, lang)}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-blush-100" aria-hidden="true">
            <div className="h-full rounded-full bg-night transition-all" style={{ width: `${(r.n / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function PlatformOverviewPanel({ lang, go }: { lang: Locale; go: (tab: string) => void }) {
  const t = vendorText(lang);
  const [state, , reload] = useLoad(adminApi.overview);
  return (
    <Gate state={state} t={t} retry={reload}>
      {(o) => {
        const all: { label: string; n: number; tab?: string }[] = [
          { label: t.vendorListings, n: o.vendors.total, tab: "adminVendors" },
          { label: t.verified, n: o.vendors.verified, tab: "adminVendors" },
          { label: t.pending, n: o.vendors.pending, tab: "adminApplications" },
          { label: t.featured, n: o.vendors.featured, tab: "adminVendors" },
          { label: t.enquiriesTotal, n: o.enquiries.total },
          { label: t.last7, n: o.enquiries.last7 },
          { label: t.savedInvitations, n: o.invitations.saved, tab: "adminInvites" },
          { label: t.newAccounts7, n: o.users.last7, tab: "adminUsers" },
        ];
        const stats = MARKETPLACE_ENABLED
          ? all
          : [{ label: t.accounts, n: o.users.total, tab: "adminUsers" }, ...all.filter((s) => s.tab === "adminInvites" || s.tab === "adminUsers")];
        return (
          <div className="vd">
            <dl className="vd-stats">
              {stats.map((s) => (
                <div key={s.label} className="vd-stat">
                  <dt>{s.label}</dt>
                  <dd>
                    {s.tab ? (
                      <button type="button" className="vd-stat-n" onClick={() => go(s.tab!)}>
                        {num(s.n, lang)}
                      </button>
                    ) : (
                      <span className="vd-stat-n">{num(s.n, lang)}</span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            {MARKETPLACE_ENABLED && (
              <>
            <div className="vd-two">
              <section className="vd-card">
                <h2 className="vd-h3">{t.byCategory}</h2>
                <Bars lang={lang} empty={t.noneYet} rows={sortedCategories.map((c) => ({ key: c.slug, label: pick(c, "plural", lang), n: o.vendors.byCategory[c.slug] ?? 0 }))} />
              </section>
              <section className="vd-card">
                <h2 className="vd-h3">{t.byCity}</h2>
                <Bars lang={lang} empty={t.noneYet} rows={cities.map((c) => ({ key: c.slug, label: pick(c, "name", lang), n: o.vendors.byCity[c.slug] ?? 0 }))} />
              </section>
            </div>
            <p className="vd-note">{fillText(t.seedNote, { n: num(sampleVendors.length, lang) })}</p>
              </>
            )}
          </div>
        );
      }}
    </Gate>
  );
}

/* ---------- all vendors: every vendor account, searchable, with the same review actions ---------- */

const tierLabel = (tier: AdminVendor["tier"], t: ReturnType<typeof vendorText>) => (tier === "featured" ? t.tierFeatured : tier === "verified" ? t.tierVerified : t.tierFree);
const statusLabel = (s: AdminVendor["status"], t: ReturnType<typeof vendorText>) => (s === "pending" ? t.pending : s === "verified" ? t.verified : t.rejected);

export function AllVendorsPanel({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const t = vendorText(lang);
  const [state, , reload] = useLoad(adminApi.vendors);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const review = async (v: AdminVendor, patch: Parameters<typeof adminApi.reviewVendor>[1]) => {
    try {
      await adminApi.reviewVendor(v.userId, patch);
      onToast(t.saved);
      reload();
    } catch (e) {
      onToast(e instanceof ApiError ? e.message : t.loadFailed);
    }
  };
  return (
    <div className="vd">
      <div className="vd-toolbar">
        <input className="acc-input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.searchVendors} aria-label={t.searchVendors} />
        <select className="acc-input" style={{ width: "auto" }} value={status} onChange={(e) => setStatus(e.target.value)} aria-label={t.allStatuses}>
          <option value="">{t.allStatuses}</option>
          <option value="pending">{t.pending}</option>
          <option value="verified">{t.verified}</option>
          <option value="rejected">{t.rejected}</option>
        </select>
      </div>
      <Gate state={state} t={t} retry={reload}>
        {(list) => {
          if (list.length === 0) return <p className="vd-empty vd-card">{t.noVendorsYet}</p>;
          const needle = q.trim().toLowerCase();
          const rows = list.filter((v) => (!status || v.status === status) && (!needle || `${v.businessName} ${v.ownerName} ${v.ownerEmail} ${v.slug}`.toLowerCase().includes(needle)));
          if (rows.length === 0) return <p className="vd-empty vd-card">{t.noVendors}</p>;
          return (
            <div className="vd-table-wrap">
              <table className="vd-table">
                <thead>
                  <tr>
                    <th>{t.businessName}</th>
                    <th>{t.owner}</th>
                    <th>{t.priceFromCol}</th>
                    <th>{t.enquiriesCol}</th>
                    <th>{t.status}</th>
                    <th>{t.tier}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((v) => (
                    <tr key={v.userId}>
                      <td>
                        {v.status === "verified" ? (
                          <Link to={`/${lang}/v/${v.slug}`} target="_blank" rel="noreferrer">
                            <strong>{v.businessName}</strong>
                          </Link>
                        ) : (
                          <strong>{v.businessName}</strong>
                        )}
                        <br />
                        <small>
                          {catName(v.category, lang)} · {cityName(v.city, lang)}
                        </small>
                      </td>
                      <td>
                        {v.ownerName}
                        <br />
                        <small>{v.ownerEmail}</small>
                      </td>
                      <td className="tabular-nums">{v.priceFrom > 0 ? formatNPR(v.priceFrom * 100, lang) : "—"}</td>
                      <td className="tabular-nums">{num(v.enquiries, lang)}</td>
                      <td>
                        <span className="vd-pill" data-s={v.status === "pending" ? "new" : v.status === "verified" ? "booked" : undefined}>
                          {statusLabel(v.status, t)}
                        </span>
                      </td>
                      <td>{tierLabel(v.tier, t)}</td>
                      <td>
                        <div className="vd-actions">
                          {v.status !== "verified" && (
                            <button type="button" className="vd-btn-sm" data-tone="ok" onClick={() => review(v, { status: "verified", tier: v.tier === "free" ? "verified" : v.tier })}>
                              {t.approve}
                            </button>
                          )}
                          {v.status !== "rejected" && (
                            <button type="button" className="vd-btn-sm" data-tone="danger" onClick={() => review(v, { status: "rejected" })}>
                              {t.reject}
                            </button>
                          )}
                          {v.status === "verified" && (
                            <button type="button" className="vd-btn-sm" onClick={() => review(v, { tier: v.tier === "featured" ? "verified" : "featured" })}>
                              {v.tier === "featured" ? t.unfeature : t.feature}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          );
        }}
      </Gate>
    </div>
  );
}

/* ---------- invitations registry: the invitations accounts have saved ---------- */

export function InvitationsRegistryPanel({ lang, onToast }: { lang: Locale; onToast: (m: string) => void }) {
  const t = vendorText(lang);
  const [state, , reload] = useLoad(adminApi.invitations);

  // the window opens straight away (inside the click, so it is not blocked), then goes to the invitation once it has loaded
  const preview = async (row: AdminInvitation) => {
    const win = window.open("about:blank", "_blank");
    try {
      const inv = await adminApi.invitation(row.userId);
      if (!isTemplateSlug(inv.template)) throw new Error("no template");
      const url = `${stationeryPath(lang, inv.template)}${inv.wedding ? `#d=${encodeShared(normalizeWedding(inv.wedding))}` : ""}`;
      if (win) win.location.href = url;
      else window.location.assign(url);
    } catch {
      win?.close();
      onToast(t.previewFailed);
    }
  };

  return (
    <div className="vd">
      <p className="vd-sub">{t.invitationsLede}</p>
      <Gate state={state} t={t} retry={reload}>
        {(list) =>
          list.length === 0 ? (
            <p className="vd-empty vd-card">{t.noInvitations}</p>
          ) : (
            <div className="vd-table-wrap">
              <table className="vd-table">
                <thead>
                  <tr>
                    <th>{t.couple}</th>
                    <th>{t.owner}</th>
                    <th>{t.template}</th>
                    <th>{t.weddingDate}</th>
                    <th>{t.ceremonies}</th>
                    <th>{t.lastEdited}</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {list.map((r) => {
                    const couple = [r.groom, r.bride].filter(Boolean).join(" & ");
                    const valid = isTemplateSlug(r.template);
                    return (
                      <tr key={r.userId}>
                        <td>{r.hasDetails && couple ? <strong>{couple}</strong> : <small>{t.detailsMissing}</small>}</td>
                        <td>
                          {r.ownerName} {r.isDemo && <span className="vd-pill">{t.demoAccount}</span>}
                          <br />
                          <small>{r.ownerEmail}</small>
                        </td>
                        <td>{isTemplateSlug(r.template) ? templateBySlug(r.template).name : r.template || <small>{t.noTemplate}</small>}</td>
                        <td>{r.hasDetails ? r.dateLabel || (r.date ? fmtDate(r.date, lang) : "—") : "—"}</td>
                        <td className="tabular-nums">{r.hasDetails ? num(r.events, lang) : "—"}</td>
                        <td>{r.updatedAt ? fmtDate(r.updatedAt, lang) : "—"}</td>
                        <td>
                          <button type="button" className="vd-btn-sm" disabled={!valid} onClick={() => void preview(r)}>
                            {t.preview} ↗
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        }
      </Gate>
    </div>
  );
}

/* ---------- system status: read from the server, plus what this build contains ---------- */

type Health = { ok: boolean; demo: boolean; adminSignup: boolean; db: "file" | "memory" };

export function SystemPanel({ lang }: { lang: Locale }) {
  const t = vendorText(lang);
  const [state, , reload] = useLoad(() => api<Health>("/api/health"));
  const range = useMemo(() => bsYearRange(), []);
  const h = state.status === "ready" ? state.data : null;
  const rows: { label: string; value: string; tone: "ok" | "warn" | "neutral" }[] = [
    { label: t.server, value: state.status === "loading" ? t.loading : h ? t.online : t.unreachable, tone: state.status === "loading" ? "neutral" : h ? "ok" : "warn" },
    ...(h
      ? [
          { label: t.database, value: h.db === "memory" ? t.dbMemory : t.dbFile, tone: h.db === "memory" ? ("warn" as const) : ("ok" as const) },
          { label: t.demoAccounts, value: h.demo ? t.on : t.off, tone: "neutral" as const },
          { label: t.adminSignup, value: h.adminSignup ? t.adminSignupOn : t.adminSignupOff, tone: "neutral" as const },
        ]
      : []),
    { label: t.locales, value: LOCALES.map((l) => l.toUpperCase()).join(" · "), tone: "neutral" },
    { label: t.inviteDesigns, value: num(INVITE_DESIGNS.length, lang), tone: "neutral" },
    { label: t.stationery, value: num(TEMPLATES.length, lang), tone: "neutral" },
    ...(MARKETPLACE_ENABLED ? [{ label: t.sampleListings, value: num(sampleVendors.length, lang), tone: "neutral" as const }] : []),
    { label: t.bsRange, value: `${num(range.min, lang)}–${num(range.max, lang)} BS`, tone: "neutral" },
  ];
  return (
    <section className="vd-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="lg-h3">{t.systemTitle}</h2>
          <p className="vd-sub">{t.systemLede}</p>
        </div>
        <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm" onClick={reload}>
          {t.refresh}
        </button>
      </div>
      <dl className="mt-5 grid gap-4 sm:grid-cols-2">
        {rows.map((r) => (
          <div key={r.label} className="rounded-2xl border border-line-2 bg-blush/35 p-4">
            <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{r.label}</dt>
            <dd className="mt-1.5 flex items-center gap-2 font-semibold text-ink">
              {r.tone !== "neutral" && <span className={`h-2.5 w-2.5 rounded-full ${r.tone === "ok" ? "bg-ok" : "bg-err"}`} aria-hidden="true" />}
              <span>{r.value}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
