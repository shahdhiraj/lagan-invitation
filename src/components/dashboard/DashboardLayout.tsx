import { Fragment, Suspense, lazy, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { getDict } from "@/i18n";
import { num } from "@/lib/format";
import type { Locale } from "@/lib/types";
import { BrandMark } from "../BrandMark";
import { AccountMenu, Avatar } from "../AccountMenu";
import { NotificationsBell } from "./NotificationsBell";
import { ProfilePanel, SettingsPanel } from "./AccountPanels";
import { accountText } from "@/i18n/account";
import { signOut, useAccount } from "@/lib/account";
import { useNavigate } from "react-router-dom";
import "@/styles/account.css";

const TemplatesPanel = lazy(() => import("./TemplatesPanel"));

export type NavTabItem = {
  id: string;
  label: string;
  badge?: number;
  icon: ReactNode;
};

/**
 * Full-page responsive SaaS Dashboard App Shell for Client Studio and Admin Console:
 * - Full-bleed sticky application header spanning the full viewport width
 * - Edge-to-edge left sidebar rail on desktop with live section badges & portal status
 * - Fluid full-width right workspace canvas utilizing 100% of available screen space
 */
export function DashboardLayout({
  lang,
  portal,
  title,
  subtitle,
  tabs,
  activeTab,
  onSelectTab,
  actions,
  toast,
  accountTabs: withAccountTabs = true,
  children,
}: {
  lang: Locale;
  portal: "client" | "vendor" | "admin";
  title: string;
  subtitle: string;
  tabs: NavTabItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  actions?: ReactNode;
  toast?: string | null;
  /** false: only the given tabs (the My Wedding workspace has its own "settings") */
  accountTabs?: boolean;
  children: ReactNode;
}) {
  const d = getDict(lang);
  const t = d.dashboard;
  const [mobileOpen, setMobileOpen] = useState(false);
  const acc = useAccount();
  const at = accountText(lang);
  const navigate = useNavigate();
  const [ownToast, setOwnToast] = useState<string | null>(null);
  const say = (m: string) => {
    setOwnToast(m);
    window.setTimeout(() => setOwnToast(null), 2400);
  };
  const accountTabs: NavTabItem[] = [
    ...(portal !== "admin" ? [] : [{ id: "templates", label: at.tabTemplates, icon: <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2"><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M3 9h18M9 21V9" /></svg> }]),
    { id: "profile", label: at.tabProfile, icon: <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" /></svg> },
    { id: "settings", label: at.tabSettings, icon: <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1" /></svg> },
  ];
  const allTabs = withAccountTabs ? [...tabs, ...accountTabs] : tabs;
  const own = withAccountTabs ? activeTab : "";

  return (
    <div className="flex min-h-screen w-full flex-col bg-blush/45 text-ink supports-[height:100svh]:min-h-svh">
      {/* Full-Width Sticky Workspace Topbar */}
      <header className="sticky top-0 z-30 flex w-full flex-wrap items-center justify-between gap-3 border-b border-line-2 bg-white/95 px-4 py-3 backdrop-blur-md sm:px-6 lg:px-8">
        <div className="flex items-center gap-3.5">
          <Link
            to={`/${lang}`}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line-2 bg-blush text-accent transition-transform hover:scale-105"
            aria-label={d.brand.name}
          >
            <BrandMark size={26} />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-muted">{t.title}</span>
              <span
                className={`inline-flex h-2 w-2 rounded-full ${portal === "admin" ? "bg-night" : "bg-ok"}`}
                aria-hidden="true"
              />
            </div>
            <h1 className="font-display text-xl leading-tight text-ink sm:text-2xl">{title}</h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="hidden rounded-full border border-line-2 bg-blush/70 px-3 py-1.5 text-xs font-semibold text-ink-2 sm:inline-flex">{portal === "admin" ? at.roleAdmin : portal === "vendor" ? at.roleVendor : at.roleClient}</span>
          {actions}
          <NotificationsBell lang={lang} />
          <AccountMenu lang={lang} />

          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            className="lg-btn lg-btn--ghost !min-h-10 !px-3 lg:hidden"
            aria-expanded={mobileOpen}
            aria-label={d.nav.menu}
          >
            <svg className="lg-ico" viewBox="0 0 24 24" aria-hidden="true">
              {mobileOpen ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </header>

      {/* Full-Viewport Two-Pane App Grid */}
      <div className="grid w-full flex-1 grid-cols-1 lg:grid-cols-[276px_minmax(0,1fr)]">
        {/* Left Edge-to-Edge Sidebar Rail */}
        <aside className={`${mobileOpen ? "block" : "hidden"} border-b border-line-2 bg-white lg:block lg:border-b-0 lg:border-r`}>
          <div className="flex h-full flex-col justify-between px-4 py-5 lg:overflow-y-auto lg:sticky lg:top-[69px] lg:h-[calc(100vh-69px)] supports-[height:100svh]:lg:h-[calc(100svh-69px)]">
            <nav aria-label={title} className="space-y-1.5">
              {allTabs.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <Fragment key={tab.id}>
                  {withAccountTabs && tab.id === (portal === "admin" ? "templates" : "profile") && <div className="my-2 border-t border-line-2" role="separator" />}
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTab(tab.id);
                      setMobileOpen(false);
                    }}
                    className={`group flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-sm font-medium transition-all active:scale-[0.99] ${
                      active
                        ? portal === "admin"
                          ? "bg-night text-white shadow-sm"
                          : "bg-accent text-white shadow-sm"
                        : "text-ink-2 hover:bg-blush hover:text-accent"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span
                        className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                          active ? "opacity-100" : "opacity-80"
                        }`}
                        aria-hidden="true"
                      >
                        {tab.icon}
                      </span>
                      <span>{tab.label}</span>
                    </span>
                    {tab.badge !== undefined && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          active ? "bg-white/20 text-white" : "bg-blush-100 text-ink"
                        }`}
                      >
                        {num(tab.badge, lang)}
                      </span>
                    )}
                  </button>
                  </Fragment>
                );
              })}
            </nav>

            <div className="mt-6 grid gap-3">
              <p className="rounded-2xl border border-line-2 bg-blush/50 p-4 text-xs leading-relaxed text-muted">{subtitle}</p>
              {acc && (
                <div className="flex items-center gap-3 rounded-2xl border border-line-2 bg-white p-3 transition-shadow hover:shadow-md">
                  <Avatar name={acc.name} tone={acc.tone} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">{acc.name || at.guest}</p>
                    <p className="truncate text-xs text-muted">{acc.role === "admin" ? at.roleAdmin : acc.role === "vendor" ? at.roleVendor : at.roleClient}</p>
                  </div>
                  <button type="button" className="acc-link" onClick={() => { signOut(); navigate(`/${lang}`); }}>{at.signOut}</button>
                </div>
              )}
            </div>
          </div>
        </aside>

        {/* Full-Width Fluid Workspace Canvas */}
        <main className="min-w-0 w-full space-y-6 p-4 sm:p-6 lg:p-8 xl:px-10">
          {(toast || ownToast) && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center gap-2 rounded-xl border border-ok/30 bg-ok-wash px-4 py-3 text-sm font-medium text-ok shadow-sm"
            >
              <svg className="h-4 w-4 shrink-0 fill-none stroke-current stroke-2" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 13l4 4L19 7" />
              </svg>
              <span>{toast ?? ownToast}</span>
            </div>
          )}

          {/* Mobile quick tab pill strip */}
          <div className="no-print flex gap-2 overflow-x-auto pb-1 lg:hidden">
            {allTabs.map((tab) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectTab(tab.id)}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition-all ${withAccountTabs ? "" : "min-h-11"} ${
                    active
                      ? portal === "admin"
                        ? "bg-night text-white"
                        : "bg-accent text-white"
                      : "border border-line-2 bg-white text-ink-2"
                  }`}
                >
                  {tab.label}
                  {tab.badge !== undefined ? ` (${num(tab.badge, lang)})` : ""}
                </button>
              );
            })}
          </div>

          {own === "profile" ? (
            <ProfilePanel lang={lang} onToast={say} />
          ) : own === "settings" ? (
            <SettingsPanel lang={lang} onToast={say} />
          ) : own === "templates" && portal === "admin" ? (
            <Suspense fallback={<div className="acc-skel h-48" role="status" aria-label={at.skeleton} />}>
              <TemplatesPanel lang={lang} onToast={say} />
            </Suspense>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
