import { Suspense, lazy, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getDict } from "@/i18n";
import { formatBs, formatAd } from "@/lib/bsdate";
import { formatNPR, isDeva, num, pick, pickTriplet } from "@/lib/format";
import { nepalToday } from "@/lib/invite-format";
import { listCategories, listCities } from "@/lib/repo";
import {
  addDashboardRsvp,
  deleteDashboardRsvp,
  listAdminVendors,
  listChecklist,
  listDashboardInvitations,
  listDashboardRsvps,
  listShortlist,
  saveChecklist,
  saveCustomInvitation,
  toggleShortlist,
  type ChecklistTask,
} from "@/lib/repo/dashboard";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { INVITE_DESIGNS, type InviteCeremony, type InviteDesign, type InviteSectionsConfig, type Locale, type Rsvp } from "@/lib/types";
import { DESIGNS } from "@/components/invite/designs/meta";
import { InviteLinkBuilder } from "@/components/invite/InviteLinkBuilder";
import { DashboardLayout, type NavTabItem } from "@/components/dashboard/DashboardLayout";
import { ClientEnquiriesPanel } from "@/components/client/ClientEnquiriesPanel";
import { vendorText } from "@/i18n/vendor";
import { accountText, fill } from "@/i18n/account";
import { MARKETPLACE_ENABLED, PLANNER_ENABLED } from "@/lib/features";

const SECTION_KEYS: (keyof InviteSectionsConfig)[] = [
  "showPatra",
  "showCouplePair",
  "showStory",
  "showDateSection",
  "showSaptapadi",
  "showCeremonies",
  "showMemories",
  "showVideo",
  "showTravel",
  "showRsvp",
  "showPhotoWall",
  "showGiftNote",
  "showMusic",
];

const TemplatesPanel = lazy(() => import("@/components/dashboard/TemplatesPanel"));
const DesignGallery = lazy(() => import("@/components/dashboard/DesignGallery"));

/** the parts of "My invitation" */
const VIEWS = ["templates", "designs", "sections", "details"] as const;
type View = (typeof VIEWS)[number];

const HIDDEN_TABS = [...(MARKETPLACE_ENABLED ? [] : ["myEnquiries"]), ...(PLANNER_ENABLED ? [] : ["planner"])];

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function ClientDashboardPage({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const t = d.dashboard;
  const tc = t.client;
  const x = accountText(lang);
  const [searchParams, setSearchParams] = useSearchParams();
  const asked = searchParams.get("tab") || "overview";
  // "designer" was the separate Card & Sections tab: old links open the card designs
  const initialTab = HIDDEN_TABS.includes(asked) ? "overview" : asked === "designer" ? "templates" : asked;
  const askedView = VIEWS.find((v) => v === searchParams.get("view")) ?? (asked === "designer" ? "designs" : "templates");
  // read on every render, so the header dropdown shows a saved design or name at once
  const allInvitations = listDashboardInvitations();

  useDocumentMeta({ title: `${t.clientPortal} · ${d.brand.name}` });

  const [tab, setTab] = useState(initialTab);
  const [view, setView] = useState<View>(askedView);
  const [toast, setToast] = useState<string | null>(null);

  const [inv, setInv] = useState(() => {
    const reqSlug = searchParams.get("slug");
    return allInvitations.find((x) => x.slug === reqSlug) ?? allInvitations[0];
  });
  const [rsvps, setRsvps] = useState<Rsvp[]>(() => listDashboardRsvps(inv.slug));
  const [tasks, setTasks] = useState<ChecklistTask[]>(() => listChecklist());
  const [shortlist, setShortlist] = useState<string[]>(() => listShortlist());

  // Form states for Card & Sections
  const [brideFull, setBrideFull] = useState(() => pickTriplet(lang, inv.partner_one_full_en, inv.partner_one_full_ne, inv.partner_one_full_hi));
  const [brideParents, setBrideParents] = useState(() => pickTriplet(lang, inv.partner_one_parents_en, inv.partner_one_parents_ne, inv.partner_one_parents_hi));
  const [brideHome, setBrideHome] = useState(() => pickTriplet(lang, inv.partner_one_home_en, inv.partner_one_home_ne, inv.partner_one_home_hi));
  const [groomFull, setGroomFull] = useState(() => pickTriplet(lang, inv.partner_two_full_en, inv.partner_two_full_ne, inv.partner_two_full_hi));
  const [groomParents, setGroomParents] = useState(() => pickTriplet(lang, inv.partner_two_parents_en, inv.partner_two_parents_ne, inv.partner_two_parents_hi));
  const [groomHome, setGroomHome] = useState(() => pickTriplet(lang, inv.partner_two_home_en, inv.partner_two_home_ne, inv.partner_two_home_hi));
  const [hostsText, setHostsText] = useState(() => pick(inv, "hosts", lang));
  const [messageText, setMessageText] = useState(() => pick(inv, "message", lang));
  const [hashtag, setHashtag] = useState(() => inv.hashtag ?? "#AaratiWedsSujan");
  const [closingNote, setClosingNote] = useState(() => pickTriplet(lang, inv.closing_note_en, inv.closing_note_ne, inv.closing_note_hi));

  // Ceremonies quick add state
  const [newCerKey, setNewCerKey] = useState("engagement");
  const [newCerDate, setNewCerDate] = useState("2027-02-16");
  const [newCerTime, setNewCerTime] = useState("16:00");
  const [newCerVenue, setNewCerVenue] = useState("Hotel Yak & Yeti");
  const [newCerAddr, setNewCerAddr] = useState("Durbar Marg, Kathmandu");

  // Guest list filtering & manual add
  const [guestSearch, setGuestSearch] = useState("");
  const [guestFilter, setGuestFilter] = useState<"all" | "yes" | "no">("all");
  const [manualName, setManualName] = useState("");
  const [manualPhone, setManualPhone] = useState("");
  const [manualCount, setManualCount] = useState(2);

  // Checklist add task
  const [taskInput, setTaskInput] = useState("");

  const vendorsMeta = useAsyncData(() => Promise.all([listCategories(), listCities()]), []);
  const [categories, cities] = vendorsMeta.status === "ready" ? vendorsMeta.data : [[], []];
  const allVendors = useMemo(() => listAdminVendors(), []);

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }

  function changeTab(next: string, nextView: View = "templates") {
    setTab(next);
    setView(nextView);
    setSearchParams({ tab: next, slug: inv.slug, ...(next === "templates" && { view: nextView }) });
  }

  function handleSwitchInvitation(nextSlug: string) {
    const nextInv = listDashboardInvitations().find((x) => x.slug === nextSlug);
    if (!nextInv) return;
    setInv(nextInv);
    setRsvps(listDashboardRsvps(nextInv.slug));
    setBrideFull(pickTriplet(lang, nextInv.partner_one_full_en, nextInv.partner_one_full_ne, nextInv.partner_one_full_hi));
    setBrideParents(pickTriplet(lang, nextInv.partner_one_parents_en, nextInv.partner_one_parents_ne, nextInv.partner_one_parents_hi));
    setBrideHome(pickTriplet(lang, nextInv.partner_one_home_en, nextInv.partner_one_home_ne, nextInv.partner_one_home_hi));
    setGroomFull(pickTriplet(lang, nextInv.partner_two_full_en, nextInv.partner_two_full_ne, nextInv.partner_two_full_hi));
    setGroomParents(pickTriplet(lang, nextInv.partner_two_parents_en, nextInv.partner_two_parents_ne, nextInv.partner_two_parents_hi));
    setGroomHome(pickTriplet(lang, nextInv.partner_two_home_en, nextInv.partner_two_home_ne, nextInv.partner_two_home_hi));
    setHostsText(pick(nextInv, "hosts", lang));
    setMessageText(pick(nextInv, "message", lang));
    setHashtag(nextInv.hashtag ?? "");
    setClosingNote(pickTriplet(lang, nextInv.closing_note_en, nextInv.closing_note_ne, nextInv.closing_note_hi));
    setSearchParams({ tab, slug: nextInv.slug, ...(tab === "templates" && { view }) });
  }

  function handleSaveDetails(e: React.FormEvent) {
    e.preventDefault();
    const fieldSuffix = lang;
    const updated = saveCustomInvitation(inv.slug, {
      [`partner_one_full_${fieldSuffix}`]: brideFull,
      [`partner_one_parents_${fieldSuffix}`]: brideParents,
      [`partner_one_home_${fieldSuffix}`]: brideHome,
      [`partner_two_full_${fieldSuffix}`]: groomFull,
      [`partner_two_parents_${fieldSuffix}`]: groomParents,
      [`partner_two_home_${fieldSuffix}`]: groomHome,
      [`hosts_${fieldSuffix}`]: hostsText,
      [`message_${fieldSuffix}`]: messageText,
      [`closing_note_${fieldSuffix}`]: closingNote,
      hashtag,
    });
    if (updated) setInv(updated);
    notify(t.savedToast);
  }

  function handleDesignSelect(designId: InviteDesign) {
    const updated = saveCustomInvitation(inv.slug, { design: designId });
    if (updated) setInv(updated);
    notify(t.savedToast);
  }

  function handleToggleSection(key: keyof InviteSectionsConfig) {
    const cur = inv.sections?.[key] !== false;
    const updated = saveCustomInvitation(inv.slug, {
      sections: { ...(inv.sections ?? {}), [key]: !cur },
    });
    if (updated) setInv(updated);
    notify(t.savedToast);
  }

  function handleAddCeremony(e: React.FormEvent) {
    e.preventDefault();
    if (!newCerVenue.trim()) return;
    const nextCer: InviteCeremony = {
      key: newCerKey,
      date: newCerDate,
      time: newCerTime,
      venue_en: newCerVenue.trim(),
      venue_ne: newCerVenue.trim(),
      address_en: newCerAddr.trim(),
      address_ne: newCerAddr.trim(),
      lat: 27.711,
      lng: 85.318,
    };
    const updated = saveCustomInvitation(inv.slug, { ceremonies: [...inv.ceremonies, nextCer] });
    if (updated) setInv(updated);
    setNewCerVenue("");
    notify(t.savedToast);
  }

  function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    if (!manualName.trim()) return;
    const next = addDashboardRsvp(inv.slug, {
      guest_name: manualName.trim(),
      phone: manualPhone.trim(),
      attending: true,
      guests: manualCount,
      ceremonies: inv.ceremonies.map((c) => c.key),
      message: "Added via host studio",
    });
    setRsvps(next);
    setManualName("");
    setManualPhone("");
    notify(t.savedToast);
  }

  function handleExportCsv() {
    const rows = [
      ["Name", "Phone", "Status", "Guests", "Ceremonies", "Message", "Submitted"],
      ...rsvps.map((r) => [
        r.guest_name,
        r.phone,
        r.attending ? "Confirmed" : "Declined",
        String(r.guests),
        r.ceremonies.join(" | "),
        r.message,
        r.created_at,
      ]),
    ];
    downloadCsv(`${inv.slug}-guest-list.csv`, rows);
  }

  function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    if (!taskInput.trim()) return;
    const next = saveChecklist([
      { id: `chk-${Date.now()}`, title: taskInput.trim(), category: "Custom", done: false, dueLabel: "Upcoming" },
      ...tasks,
    ]);
    setTasks(next);
    setTaskInput("");
  }

  const confirmed = rsvps.filter((r) => r.attending);
  const headcount = confirmed.reduce((s, r) => s + r.guests, 0);
  const declinedCount = rsvps.length - confirmed.length;

  const mainCeremony = inv.ceremonies.find((c) => c.key === inv.main_ceremony) ?? inv.ceremonies[0];
  const daysLeft = mainCeremony
    ? Math.max(0, Math.round((Date.parse(mainCeremony.date) - Date.parse(nepalToday())) / 86400000))
    : 0;

  const cLabel = (k: string) => d.ceremonies[k as keyof typeof d.ceremonies] ?? k;
  const perCeremony = inv.ceremonies.map((c) => ({
    key: c.key,
    label: cLabel(c.key),
    count: confirmed.filter((r) => r.ceremonies.includes(c.key)).reduce((s, r) => s + r.guests, 0),
  }));
  const maxPerCer = Math.max(1, ...perCeremony.map((p) => p.count));

  const filteredRsvps = rsvps.filter((r) => {
    if (guestFilter === "yes" && !r.attending) return false;
    if (guestFilter === "no" && r.attending) return false;
    if (guestSearch.trim()) {
      const q = guestSearch.toLowerCase();
      return r.guest_name.toLowerCase().includes(q) || r.phone.toLowerCase().includes(q);
    }
    return true;
  });

  const tabs: NavTabItem[] = [
    {
      id: "overview",
      label: t.tabs.overview,
      icon: <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2"><rect x="3" y="3" width="7" height="9" rx="1.5" /><rect x="14" y="3" width="7" height="5" rx="1.5" /><rect x="14" y="12" width="7" height="9" rx="1.5" /><rect x="3" y="16" width="7" height="5" rx="1.5" /></svg>,
    },
    {
      id: "templates",
      label: x.tabTemplates,
      icon: <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></svg>,
    },
    {
      id: "ceremonies",
      label: t.tabs.ceremonies,
      badge: inv.ceremonies.length,
      icon: <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>,
    },
    {
      id: "guests",
      label: t.tabs.guests,
      badge: rsvps.length,
      icon: <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>,
    },
    {
      id: "myEnquiries",
      label: vendorText(lang).myEnquiries,
      icon: <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>,
    },
    {
      id: "planner",
      label: t.tabs.planner,
      badge: tasks.filter((x) => !x.done).length,
      icon: <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2"><path d="M9 11l3 3L22 4" /><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" /></svg>,
    },
  ];

  const viewLabels: Record<View, string> = {
    templates: x.viewTemplates,
    designs: `${x.viewDesigns} (${num(INVITE_DESIGNS.length, lang)})`,
    sections: x.viewSections,
    details: x.viewDetails,
  };

  const guestPath = `/${lang}/i/${inv.slug}`;
  const coupleDisplay = `${pick(inv, "partner_one", lang)} ${d.invite.and} ${pick(inv, "partner_two", lang)}`;

  return (
    <DashboardLayout
      lang={lang}
      portal="client"
      title={coupleDisplay}
      subtitle={tc.subtitle}
      tabs={tabs.filter((x) => !HIDDEN_TABS.includes(x.id))}
      activeTab={tab}
      onSelectTab={changeTab}
      toast={toast}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t.tabs.designer}
            value={inv.slug}
            onChange={(e) => handleSwitchInvitation(e.target.value)}
            className="min-h-10 rounded-xl border border-line-2 bg-white px-3 text-xs font-semibold text-ink shadow-xs"
          >
            {allInvitations.map((item) => (
              <option key={item.slug} value={item.slug}>
                {pick(item, "partner_one", lang)} & {pick(item, "partner_two", lang)} · {d.invitations.designs[item.design].name}
              </option>
            ))}
          </select>
          {PLANNER_ENABLED && (
            <Link to={`/${lang}/my-wedding`} className="lg-btn lg-btn--ghost lg-btn--sm">
              {d.nav.myWedding}
            </Link>
          )}
          <Link to={guestPath} className="lg-btn lg-btn--accent lg-btn--sm">
            {t.previewCard} →
          </Link>
        </div>
      }
    >
      {tab === "myEnquiries" && <ClientEnquiriesPanel lang={lang} />}

      {/* OVERVIEW TAB */}
      {tab === "overview" && (
        <div className="space-y-6">
          {/* Active Invitation Summary Banner */}
          <div className="lg-card lg-card--night flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="lg-tag lg-tag--night">{d.invitations.designs[inv.design].name}</span>
                <span className="rounded-full border border-white/25 px-2.5 py-0.5 text-[11px] font-medium text-white/85">
                  {d.invite.heroFormats[DESIGNS[inv.design].layout.hero]}
                </span>
              </div>
              <h2 className="mt-2 font-display text-3xl text-white sm:text-4xl">{coupleDisplay}</h2>
              {mainCeremony && (
                <p className="mt-1 text-sm text-white/80">
                  {formatBs(mainCeremony.date, lang)} · {formatAd(mainCeremony.date, lang)}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button type="button" onClick={() => changeTab("templates", "designs")} className="lg-btn lg-btn--white lg-btn--sm">
                {x.tabTemplates}
              </button>
              <Link to={guestPath} className="lg-btn lg-btn--sm border-white/40 text-white hover:bg-white/10">
                {t.previewCard} ↗
              </Link>
            </div>
          </div>

          {/* 4 KPI Metrics */}
          <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {[
              { label: t.stats.confirmedFamilies, value: confirmed.length, accent: true },
              { label: t.stats.totalGuests, value: headcount },
              { label: t.stats.declined, value: declinedCount },
              { label: t.stats.daysRemaining, value: daysLeft },
            ].map((stat) => (
              <div key={stat.label} className="lg-card border border-line-2 !p-5">
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted">{stat.label}</dt>
                <dd className={`mt-2 font-sans text-4xl font-semibold tracking-tight tabular-nums ${stat.accent ? "text-accent" : "text-ink"}`}>
                  {num(stat.value, lang)}
                </dd>
              </div>
            ))}
          </dl>

          {/* Headcount Chart & Personal Link Builder */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="lg-card border border-line-2">
              <h3 className="lg-h3">{d.replies.perCeremony}</h3>
              <ul className="mt-4 space-y-3.5">
                {perCeremony.map((row) => (
                  <li key={row.key}>
                    <div className="flex justify-between text-sm font-medium">
                      <span>{row.label}</span>
                      <span className="tabular-nums text-accent">{num(row.count, lang)}</span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-blush-100">
                      <div
                        className="h-full rounded-full bg-accent transition-all duration-500"
                        style={{ width: `${(row.count / maxPerCer) * 100}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>

            <section className="lg-card border border-line-2">
              <h3 className="lg-h3">{d.replies.shareTitle}</h3>
              <p className="mt-1 mb-4 text-sm text-muted">{d.replies.shareBody}</p>
              <InviteLinkBuilder
                path={guestPath}
                label={d.replies.personalLabel}
                placeholder={d.replies.personalPlaceholder}
                copyLabel={d.replies.copy}
                copiedLabel={d.replies.copied}
              />
            </section>
          </div>
        </div>
      )}

      {/* MY INVITATION TAB: animated templates, card designs, sections and wording */}
      {tab === "templates" && (
        <div className="space-y-6">
          <nav aria-label={x.tabTemplates} className="flex gap-1 overflow-x-auto border-b border-line-2">
            {VIEWS.map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => changeTab("templates", id)}
                aria-current={view === id ? "page" : undefined}
                className={`-mb-px min-h-11 shrink-0 border-b-2 px-4 text-sm font-semibold transition-colors ${view === id ? "border-accent text-accent" : "border-transparent text-muted hover:text-ink"}`}
              >
                {viewLabels[id]}
              </button>
            ))}
          </nav>

          {view !== "templates" && <p className="text-sm text-muted">{fill(x.viewFor, { couple: coupleDisplay })}</p>}

          <Suspense fallback={<div className="acc-skel h-48" role="status" aria-label={x.skeleton} />}>
            {view === "templates" && <TemplatesPanel lang={lang} onToast={notify} />}
            {view === "designs" && <DesignGallery lang={lang} current={inv.design} names={coupleDisplay} onUse={handleDesignSelect} />}
          </Suspense>

          {view === "sections" && (
          <section className="lg-card border border-line-2">
            <h2 className="lg-h3">{tc.sectionsTitle}</h2>
            <p className="mt-1 text-sm text-muted">{tc.sectionsHint}</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {SECTION_KEYS.map((key) => {
                const enabled = inv.sections?.[key] !== false;
                return (
                  <button
                    key={key}
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    onClick={() => handleToggleSection(key)}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${enabled ? "border-ok/40 bg-ok-wash/50" : "border-line-2 bg-white opacity-75"
                      }`}
                  >
                    <span className="text-sm font-medium text-ink">{t.sectionNames[key]}</span>
                    <span
                      className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors ${enabled ? "bg-ok" : "bg-line-2"
                        }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${enabled ? "translate-x-5" : "translate-x-0"
                          }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
          )}

          {view === "details" && (
          <form onSubmit={handleSaveDetails} className="lg-card border border-line-2 space-y-5">
            <h2 className="lg-h3">{tc.coupleInfo}</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="lg-field">
                <span className="lg-label">{tc.brideName}</span>
                <input value={brideFull} onChange={(e) => setBrideFull(e.target.value)} className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">{tc.groomName}</span>
                <input value={groomFull} onChange={(e) => setGroomFull(e.target.value)} className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">{tc.brideParents}</span>
                <input value={brideParents} onChange={(e) => setBrideParents(e.target.value)} className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">{tc.groomParents}</span>
                <input value={groomParents} onChange={(e) => setGroomParents(e.target.value)} className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">{tc.brideHome}</span>
                <input value={brideHome} onChange={(e) => setBrideHome(e.target.value)} className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">{tc.groomHome}</span>
                <input value={groomHome} onChange={(e) => setGroomHome(e.target.value)} className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">{tc.hostsLabel}</span>
                <input value={hostsText} onChange={(e) => setHostsText(e.target.value)} className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">{tc.hashtagLabel}</span>
                <input value={hashtag} onChange={(e) => setHashtag(e.target.value)} className="lg-input" />
              </label>
            </div>

            <label className="lg-field">
              <span className="lg-label">{tc.patraLabel}</span>
              <textarea value={messageText} onChange={(e) => setMessageText(e.target.value)} rows={3} className="lg-input" />
            </label>

            <label className="lg-field">
              <span className="lg-label">{tc.closingNoteLabel}</span>
              <input value={closingNote} onChange={(e) => setClosingNote(e.target.value)} className="lg-input" />
            </label>

            <div className="flex flex-wrap gap-3">
              <button type="submit" className="lg-btn lg-btn--accent">{t.saveChanges}</button>
              <Link to={guestPath} className="lg-btn lg-btn--ghost">{t.previewCard} ↗</Link>
            </div>
          </form>
          )}
        </div>
      )}

      {/* CEREMONIES TAB */}
      {tab === "ceremonies" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            {inv.ceremonies.map((c, idx) => (
              <div key={`${c.key}-${idx}`} className="lg-card border border-line-2 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="lg-h3 text-accent">{cLabel(c.key)}</h3>
                    <span className="lg-tag">{formatBs(c.date, lang)}</span>
                  </div>
                  <p className="mt-1 text-sm font-medium text-ink">
                    {formatAd(c.date, lang)} · {c.time}{c.end_time ? ` – ${c.end_time}` : ""}
                  </p>
                  <p className="mt-2 text-sm text-muted">
                    {pick(c, "venue", lang)} — {pick(c, "address", lang)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddCeremony} className="lg-card border border-line-2 space-y-4">
            <h3 className="lg-h3">{tc.addCeremony}</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="lg-field">
                <span className="lg-label">Ceremony</span>
                <select value={newCerKey} onChange={(e) => setNewCerKey(e.target.value)} className="lg-input">
                  {Object.keys(d.ceremonies).map((k) => (
                    <option key={k} value={k}>{cLabel(k)}</option>
                  ))}
                </select>
              </label>
              <label className="lg-field">
                <span className="lg-label">Date (AD)</span>
                <input type="date" value={newCerDate} onChange={(e) => setNewCerDate(e.target.value)} className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">Time</span>
                <input type="time" value={newCerTime} onChange={(e) => setNewCerTime(e.target.value)} className="lg-input" />
              </label>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="lg-field">
                <span className="lg-label">Venue Name</span>
                <input value={newCerVenue} onChange={(e) => setNewCerVenue(e.target.value)} className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">Address</span>
                <input value={newCerAddr} onChange={(e) => setNewCerAddr(e.target.value)} className="lg-input" />
              </label>
            </div>
            <button type="submit" className="lg-btn lg-btn--accent">{tc.addCeremony}</button>
          </form>
        </div>
      )}

      {/* GUESTS & RSVPS TAB */}
      {tab === "guests" && (
        <div className="space-y-6">
          {/* Manual Add Guest */}
          <form onSubmit={handleAddGuest} className="lg-card border border-line-2">
            <h3 className="lg-h3">{tc.addGuest}</h3>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1.4fr_1fr_110px_auto] sm:items-end">
              <label className="lg-field">
                <span className="lg-label">{d.replies.thName}</span>
                <input value={manualName} onChange={(e) => setManualName(e.target.value)} placeholder={d.invite.name} className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">{d.invite.phone}</span>
                <input value={manualPhone} onChange={(e) => setManualPhone(e.target.value)} placeholder="+977 98..." className="lg-input" />
              </label>
              <label className="lg-field">
                <span className="lg-label">{d.replies.thPeople}</span>
                <input type="number" min={1} max={25} value={manualCount} onChange={(e) => setManualCount(Number(e.target.value) || 1)} className="lg-input" />
              </label>
              <button type="submit" className="lg-btn lg-btn--accent !min-h-[50px]">+</button>
            </div>
          </form>

          {/* Search & Filter Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              <input
                type="search"
                value={guestSearch}
                onChange={(e) => setGuestSearch(e.target.value)}
                placeholder={tc.searchGuests}
                className="lg-input !min-h-11 max-w-xs"
              />
              <div className="inline-flex rounded-full border border-line-2 bg-white p-1">
                {([
                  ["all", tc.filterAll],
                  ["yes", tc.filterAttending],
                  ["no", tc.filterDeclined],
                ] as const).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setGuestFilter(key)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${guestFilter === key ? "bg-accent text-white" : "text-ink-2 hover:text-accent"
                      }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <button type="button" onClick={handleExportCsv} className="lg-btn lg-btn--ghost lg-btn--sm">
              ↓ {t.exportCsv}
            </button>
          </div>

          {/* Guest Table */}
          <div className="overflow-x-auto rounded-[var(--r-xl)] border border-line-2 bg-white shadow-sm">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-line-2 bg-blush/50 text-xs uppercase tracking-wider text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">{d.replies.thName}</th>
                  <th className="px-4 py-3 font-semibold">{d.replies.thReply}</th>
                  <th className="px-4 py-3 font-semibold">{d.replies.thPeople}</th>
                  <th className="px-4 py-3 font-semibold">{d.replies.thCeremonies}</th>
                  <th className="px-4 py-3 font-semibold">{d.replies.thMessage}</th>
                  <th className="px-4 py-3 text-right font-semibold">{t.admin.vendorActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-2">
                {filteredRsvps.map((r) => (
                  <tr key={r.id} className="hover:bg-blush/25">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-ink">{r.guest_name}</p>
                      {r.phone && <p className="text-xs text-muted">{r.phone}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`lg-tag ${r.attending ? "lg-tag--ok" : "!bg-blocked !text-muted"}`}>
                        {r.attending ? d.replies.yes : d.replies.no}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold tabular-nums">{num(r.guests, lang)}</td>
                    <td className="px-4 py-3 text-muted">{r.ceremonies.map(cLabel).join(", ") || "—"}</td>
                    <td className="max-w-xs px-4 py-3 text-muted">{r.message || "—"}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setRsvps(deleteDashboardRsvp(r.id, inv.slug))}
                        aria-label={`${vendorText(lang).delete}: ${r.guest_name}`}
                        className="-my-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-xs font-semibold text-err hover:underline"
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PLANNER & CHECKLIST TAB */}
      {tab === "planner" && (
        <div className="space-y-6">
          {/* Checklist */}
          <section className="lg-card border border-line-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="lg-h3">{tc.checklistTitle}</h2>
              <span className="lg-tag lg-tag--ok">
                {num(tasks.filter((x) => x.done).length, lang)} / {num(tasks.length, lang)}
              </span>
            </div>

            <form onSubmit={handleAddTask} className="flex gap-2">
              <input
                value={taskInput}
                onChange={(e) => setTaskInput(e.target.value)}
                placeholder={tc.addTaskPlaceholder}
                className="lg-input !min-h-11 flex-1"
              />
              <button type="submit" className="lg-btn lg-btn--accent lg-btn--sm">{tc.addTask}</button>
            </form>

            <ul className="divide-y divide-line-2">
              {tasks.map((task) => (
                <li key={task.id} className="flex items-center justify-between gap-3 py-3">
                  <label className="flex flex-1 cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={task.done}
                      onChange={() => {
                        setTasks(saveChecklist(tasks.map((x) => (x.id === task.id ? { ...x, done: !x.done } : x))));
                      }}
                      className="h-5 w-5 accent-accent"
                    />
                    <span className={`text-sm font-medium ${task.done ? "line-through text-muted" : "text-ink"}`}>
                      {task.title}
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="lg-tag">{task.category}</span>
                    <button
                      type="button"
                      onClick={() => setTasks(saveChecklist(tasks.filter((x) => x.id !== task.id)))}
                      aria-label={`${vendorText(lang).delete}: ${task.title}`}
                      className="-my-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-xs text-muted hover:text-err"
                    >
                      ✕
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {/* Vendor Shortlist */}
          <section className="lg-card border border-line-2 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="lg-h3">{tc.shortlistTitle}</h2>
              <Link to={`/${lang}/search`} className="lg-link text-sm">{tc.browseDirectory} →</Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {allVendors.slice(0, 6).map((v) => {
                const saved = shortlist.includes(v.slug);
                const cat = categories.find((c) => c.slug === v.category_slugs[0]);
                const city = cities.find((c) => c.slug === v.city_slug);
                return (
                  <div key={v.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line-2 p-4">
                    <div>
                      <Link to={`/${lang}/v/${v.slug}`} className="font-semibold text-ink hover:text-accent">
                        {pick(v, "business_name", lang)}
                      </Link>
                      <p className="text-xs text-muted">
                        {cat ? pick(cat, "name", lang) : v.category_slugs[0]} · {city ? pick(city, "name", lang) : v.city_slug} · {formatNPR(v.price_from, lang)}{isDeva(lang) ? "+" : "+"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShortlist(toggleShortlist(v.slug))}
                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all ${saved ? "border-accent bg-accent text-white" : "border-line-2 text-ink-2 hover:border-accent"
                        }`}
                    >
                      {saved ? "★" : "☆"}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </DashboardLayout>
  );
}
