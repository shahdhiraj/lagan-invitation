import { VenueDetailsForm } from "@/components/planner/VenueDetailsForm";
import { VendorQuotes } from "@/components/marketplace/VendorQuotes";
import { quoteText } from "@/i18n/quotes";
import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DashboardLayout, type NavTabItem } from "@/components/dashboard/DashboardLayout";
import { CalendarPanel, EnquiriesPanel, ListingPanel, OverviewPanel } from "@/components/vendor/VendorPanels";
import { vendorText } from "@/i18n/vendor";
import { useAccount } from "@/lib/account";
import { PLANNER_ENABLED } from "@/lib/features";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";

const ico = (d: string) => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2">
    <path d={d} />
  </svg>
);

/** The vendor's own dashboard: listing, packages, enquiries and calendar, all from the account's database rows. */
export function VendorDashboardPage({ lang }: { lang: Locale }) {
  const t = vendorText(lang);
  const acc = useAccount();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState(params.get("tab") || "vendorOverview");
  const [toast, setToast] = useState<string | null>(null);
  useDocumentMeta({ title: `${t.title} · Lagan` });

  const notify = useCallback((m: string) => {
    setToast(m);
    window.setTimeout(() => setToast(null), 2400);
  }, []);
  const go = (next: string) => {
    setTab(next);
    setParams({ tab: next }, { replace: true });
  };

  const tabs: NavTabItem[] = [
    { id: "vendorOverview", label: t.tabOverview, icon: ico("M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z") },
    { id: "vendorEnquiries", label: t.tabEnquiries, icon: ico("M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z") },
    { id: "vendorQuotes", label: quoteText(lang).tab, icon: ico("M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5") },
    { id: "vendorCalendar", label: t.tabCalendar, icon: ico("M3 4h18v18H3zM16 2v4M8 2v4M3 10h18") },
    { id: "vendorListing", label: t.tabListing, icon: ico("M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z") },
    { id: "vendorPackages", label: t.tabPackages, icon: ico("M21 8l-9-5-9 5 9 5zM3 8v8l9 5 9-5V8M12 13v8") },
  ];

  return (
    <DashboardLayout
      lang={lang}
      portal="vendor"
      title={acc?.vendor?.businessName || t.title}
      subtitle={t.subtitle}
      tabs={tabs}
      activeTab={tab}
      onSelectTab={go}
      toast={toast}
      actions={
        acc?.vendor?.status === "verified" && acc.vendor.slug ? (
          <Link to={`/${lang}/v/${acc.vendor.slug}`} target="_blank" rel="noreferrer" className="lg-btn lg-btn--accent lg-btn--sm">
            {t.viewPublic} ↗
          </Link>
        ) : (
          <span className="vd-pill" data-s={acc?.vendor?.status === "rejected" ? "new" : undefined}>
            {acc?.vendor?.status === "rejected" ? t.statusRejected : t.statusPending}
          </span>
        )
      }
    >
      {tab === "vendorOverview" && <OverviewPanel lang={lang} go={go} />}
      {tab === "vendorEnquiries" && <EnquiriesPanel lang={lang} onToast={notify} />}
      {tab === "vendorQuotes" && <VendorQuotes lang={lang} onToast={notify} />}
      {tab === "vendorCalendar" && <CalendarPanel lang={lang} onToast={notify} />}
      {tab === "vendorListing" && <ListingPanel lang={lang} onToast={notify} part="listing" />}
      {PLANNER_ENABLED && tab === "vendorListing" && acc?.vendor?.category === "venues" && <VenueDetailsForm lang={lang} />}
      {tab === "vendorPackages" && <ListingPanel lang={lang} onToast={notify} part="packages" />}
    </DashboardLayout>
  );
}
