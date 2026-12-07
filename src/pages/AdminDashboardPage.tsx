import { AdminPlanner } from "@/components/planner/AdminPlanner";
import { DocumentSettingsPanel } from "@/components/admin/DocumentSettingsPanel";
import { quoteText } from "@/i18n/quotes";
import "@/styles/quotes.css";
import { plannerText } from "@/i18n/planner";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getDict } from "@/i18n";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { DashboardLayout, type NavTabItem } from "@/components/dashboard/DashboardLayout";
import { AllVendorsPanel, ApplicationsPanel, InvitationsRegistryPanel, PlatformOverviewPanel, SystemPanel, UsersPanel } from "@/components/admin/AdminPanels";
import { useLoad } from "@/components/vendor/VendorPanels";
import { adminApi } from "@/lib/vendorApi";
import { vendorText } from "@/i18n/vendor";
import { MARKETPLACE_ENABLED, PLANNER_ENABLED } from "@/lib/features";

// the planner tab also holds listing moderation, so it stays while either feature is on
const HIDDEN_TABS = [
  ...(MARKETPLACE_ENABLED ? [] : ["adminApplications", "adminVendors", "adminDocuments"]),
  ...(MARKETPLACE_ENABLED || PLANNER_ENABLED ? [] : ["adminPlanner"]),
];

/** The admin portal. Every tab reads the Lagan database through the API; there is no sample or browser-only data here. */
export function AdminDashboardPage({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const t = d.dashboard;
  const vt = vendorText(lang);
  const [searchParams, setSearchParams] = useSearchParams();
  // any tab id is accepted: the layout adds its own account tabs (my invitation, profile, settings); an old link to the removed reviews tab opens users
  const asked = searchParams.get("tab");
  const [tab, setTab] = useState<string>(asked && asked !== "adminReviews" && !HIDDEN_TABS.includes(asked) ? asked : "adminUsers");
  const [toast, setToast] = useState<string | null>(null);

  useDocumentMeta({ title: `${t.adminPortal} · ${d.brand.name}` });

  // the badges: pending applications and saved invitations, counted again whenever the tab changes (an approval elsewhere updates them)
  const [overview] = useLoad(adminApi.overview, [tab]);
  const o = overview.status === "ready" ? overview.data : null;

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }

  function changeTab(next: string) {
    setTab(next);
    setSearchParams({ tab: next });
  }

  const ico = (path: string) => (
    <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2" aria-hidden="true">
      <path d={path} />
    </svg>
  );
  const tabs: NavTabItem[] = [
    { id: "adminUsers", label: vt.users, icon: ico("M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75") },
    { id: "adminApplications", label: vt.applications, badge: o?.vendors.pending || undefined, icon: ico("M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M9 15l2 2 4-4") },
    { id: "adminAnalytics", label: t.tabs.adminAnalytics, icon: ico("M3 3v18h18M19 9l-5 5-4-4-3 3") },
    { id: "adminVendors", label: vt.allVendors, badge: o?.vendors.total || undefined, icon: ico("M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4") },
    { id: "adminInvites", label: t.tabs.adminInvites, badge: o?.invitations.saved || undefined, icon: ico("M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zM22 7l-9 5.7a2 2 0 0 1-2 0L2 7") },
    { id: "adminPlanner", label: plannerText(lang).adminTab, icon: ico("M3 4h18v18H3zM16 2v4M8 2v4M3 10h18M9 16l2 2 4-4") },
    { id: "adminDocuments", label: quoteText(lang).tab, icon: ico("M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5") },
    { id: "adminSystem", label: t.tabs.adminSystem, icon: ico("M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-2.82 1.18V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-2.82-1.18l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 3 15H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.18-2.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 2.82 1.18l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 21 9h.09a2 2 0 1 1 0 4H21a1.65 1.65 0 0 0-1.6 2z") },
  ];

  return (
    <DashboardLayout
      lang={lang}
      portal="admin"
      title={t.adminPortal}
      subtitle={t.admin.subtitle}
      tabs={tabs.filter((x) => !HIDDEN_TABS.includes(x.id))}
      activeTab={tab}
      onSelectTab={changeTab}
      toast={toast}
      actions={
        <Link to={`/${lang}/${MARKETPLACE_ENABLED ? "search" : "invitations"}`} className="lg-btn lg-btn--ghost lg-btn--sm">
          {MARKETPLACE_ENABLED ? d.nav.search : d.nav.invitations} ↗
        </Link>
      }
    >
      {tab === "adminUsers" && <UsersPanel lang={lang} onToast={notify} />}
      {tab === "adminApplications" && <ApplicationsPanel lang={lang} onToast={notify} />}
      {tab === "adminAnalytics" && <PlatformOverviewPanel lang={lang} go={changeTab} />}
      {tab === "adminVendors" && <AllVendorsPanel lang={lang} onToast={notify} />}
      {tab === "adminInvites" && <InvitationsRegistryPanel lang={lang} onToast={notify} />}
      {tab === "adminPlanner" && <AdminPlanner lang={lang} onToast={notify} />}
      {tab === "adminDocuments" && <DocumentSettingsPanel lang={lang} onToast={notify} />}
      {tab === "adminSystem" && <SystemPanel lang={lang} />}
    </DashboardLayout>
  );
}
