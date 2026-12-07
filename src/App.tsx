import { lazy, Suspense, useEffect, type ComponentType } from "react";
import { DashboardIndex, RequireAccount } from "@/components/RequireAccount";
import { ConsentBanner } from "@/components/ConsentBanner";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { LOCALES, hasLocale } from "@/i18n";
import type { Locale } from "@/lib/types";
import { MARKETPLACE_ENABLED, PLANNER_ENABLED } from "@/lib/features";
import { LangLayout } from "@/layouts/LangLayout";
import { SiteLayout } from "@/layouts/SiteLayout";
import { NotFoundPage } from "@/pages/NotFoundPage";

// Every page is its own chunk, so a visitor downloads the code for the page they open, not for all of them.
// The layouts (header, footer) stay in the main bundle; navigations run as transitions, so the current page
// stays on screen while the next one loads.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const page = <K extends string>(load: () => Promise<Record<K, ComponentType<any>>>, name: K) => lazy(() => load().then((m) => ({ default: m[name] })));
const HomePage = page(() => import("@/pages/HomePage"), "HomePage");
const SearchPage = page(() => import("@/pages/SearchPage"), "SearchPage");
const VendorPage = page(() => import("@/pages/VendorPage"), "VendorPage");
const LandingPage = page(() => import("@/pages/LandingPage"), "LandingPage");
const InvitationsPage = page(() => import("@/pages/InvitationsPage"), "InvitationsPage");
const RepliesPage = page(() => import("@/pages/RepliesPage"), "RepliesPage");
const DesignPreviewPage = page(() => import("@/pages/DesignPreviewPage"), "DesignPreviewPage");
const LuxePage = page(() => import("@/pages/LuxePage"), "LuxePage");
const InvitationPage = page(() => import("@/pages/InvitationPage"), "InvitationPage");
const SignInPage = page(() => import("@/pages/SignInPage"), "SignInPage");
const AuthCallbackPage = page(() => import("@/pages/AuthCallbackPage"), "AuthCallbackPage");
const ClientDashboardPage = page(() => import("@/pages/ClientDashboardPage"), "ClientDashboardPage");
const AdminDashboardPage = page(() => import("@/pages/AdminDashboardPage"), "AdminDashboardPage");
const VendorDashboardPage = page(() => import("@/pages/VendorDashboardPage"), "VendorDashboardPage");
const SignUpPage = page(() => import("@/pages/SignUpPage"), "SignUpPage");
const TemplatesPage = page(() => import("@/pages/TemplatesPage"), "TemplatesPage");
const InviteTemplatePage = page(() => import("@/pages/InviteTemplatePage"), "InviteTemplatePage");
const EditorPage = page(() => import("@/pages/EditorPage"), "EditorPage");
const LegalPage = page(() => import("@/pages/LegalPage"), "LegalPage");
const MyWeddingPage = page(() => import("@/pages/planner/MyWeddingPage"), "MyWeddingPage");
const PlannerLandingPage = page(() => import("@/pages/planner/PlannerLandingPage"), "PlannerLandingPage");
const PlannerStartPage = page(() => import("@/pages/planner/PlannerStartPage"), "PlannerStartPage");
const PlannerResultsPage = page(() => import("@/pages/planner/PlannerResultsPage"), "PlannerResultsPage");
const PlannerAiPage = page(() => import("@/pages/planner/PlannerAiPage"), "PlannerAiPage");
const PriceGuidePage = page(() => import("@/pages/planner/PriceGuidePage"), "PriceGuidePage");
const VenuesPage = page(() => import("@/pages/planner/VenuesPage"), "VenuesPage");
const ComparePage = page(() => import("@/pages/planner/ComparePage"), "ComparePage");
const PackagesPage = page(() => import("@/pages/planner/PackagesPage"), "PackagesPage");
const PackageDetailPage = page(() => import("@/pages/planner/PackagesPage"), "PackageDetailPage");
const DestinationsPage = page(() => import("@/pages/planner/DestinationsPage"), "DestinationsPage");
const DestinationCityPage = page(() => import("@/pages/planner/DestinationsPage"), "DestinationCityPage");
const RsvpPage = page(() => import("@/pages/planner/RsvpPage"), "RsvpPage");
const QuoteVerifyPage = page(() => import("@/pages/QuoteVerifyPage"), "QuoteVerifyPage");

// while the planner is off, its old addresses (bookmarks, shared links) lead home
const PLANNER_PATHS = ["wedding-planner/*", "my-wedding/*", "price-guide", "venues/compare", "wedding-packages/*", "destination-weddings/*"];

function preferredLocale(): Locale {
  const match = /(?:^|;\s*)lang=([^;]+)/.exec(document.cookie);
  const saved = match?.[1];
  if (saved && hasLocale(saved)) return saved;
  if (/\bhi\b|hi-IN/i.test(navigator.language)) return "hi";
  return /\bne\b|ne-NP/i.test(navigator.language) ? "ne" : "en";
}

function LocaleRedirect() {
  const { pathname, search, hash } = useLocation();
  const lang = preferredLocale();
  const target = `/${lang}${pathname === "/" ? "" : pathname}${search}${hash}`;
  return <Navigate to={target} replace />;
}

/** /templates, /editor and /invite/<slug> (the earlier addresses) go to /<lang>/invitations/templates..., keeping a shared link's data. */
function LegacyStationery({ to }: { to?: string }) {
  const { template } = useParams();
  const { search, hash } = useLocation();
  const rest = to ?? template ?? "";
  return <Navigate to={`/${preferredLocale()}/invitations/templates${rest ? `/${rest}` : ""}${search}${hash}`} replace />;
}

/** the home address while the marketplace is off: the invitations page, keeping any campaign query */
function HomeToInvitations({ lang }: { lang: Locale }) {
  const { search, hash } = useLocation();
  return <Navigate to={`/${lang}/invitations${search}${hash}`} replace />;
}

function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const timer = window.setTimeout(() => {
        document.getElementById(id)?.scrollIntoView();
      }, 0);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export function App() {
  return (
    <Suspense fallback={null}>
      <ScrollManager />
      <ConsentBanner />
      <Routes>
        {LOCALES.map((lang) => (
          <Route key={lang} path={`/${lang}`} element={<LangLayout lang={lang} />}>
            <Route element={<SiteLayout lang={lang} />}>
              <Route index element={MARKETPLACE_ENABLED ? <HomePage /> : <HomeToInvitations lang={lang} />} />
              <Route path="search" element={MARKETPLACE_ENABLED ? <SearchPage /> : <Navigate to={`/${lang}/invitations`} replace />} />
              <Route path="v/:slug" element={MARKETPLACE_ENABLED ? <VendorPage /> : <Navigate to={`/${lang}/invitations`} replace />} />
              <Route path="invitations" element={<InvitationsPage lang={lang} />} />
              <Route path="invitations/:slug/replies" element={<RepliesPage lang={lang} />} />
              <Route path="privacy-policy" element={<LegalPage lang={lang} slug="privacy-policy" />} />
              <Route path="terms-and-conditions" element={<LegalPage lang={lang} slug="terms-and-conditions" />} />
              {PLANNER_ENABLED ? (
                <>
                  <Route path="wedding-planner" element={<PlannerLandingPage lang={lang} />} />
                  <Route path="wedding-planner/results" element={<PlannerResultsPage lang={lang} />} />
                  <Route path="wedding-planner/ai" element={<PlannerAiPage lang={lang} />} />
                  <Route path="price-guide" element={<PriceGuidePage lang={lang} />} />
                  <Route path="venues" element={<VenuesPage lang={lang} />} />
                  <Route path="venues/compare" element={<ComparePage lang={lang} />} />
                  <Route path="wedding-packages" element={<PackagesPage lang={lang} />} />
                  <Route path="wedding-packages/:slug" element={<PackageDetailPage lang={lang} />} />
                  <Route path="destination-weddings" element={<DestinationsPage lang={lang} />} />
                  <Route path="destination-weddings/:city" element={<DestinationCityPage lang={lang} />} />
                </>
              ) : (
                <>
                  {PLANNER_PATHS.map((p) => <Route key={p} path={p} element={<Navigate to={`/${lang}`} replace />} />)}
                  <Route path="venues" element={<Navigate to={MARKETPLACE_ENABLED ? `/${lang}/search?category=venues` : `/${lang}`} replace />} />
                </>
              )}
              <Route path="rsvp/:token" element={<RsvpPage lang={lang} />} />
              <Route path="quotation/verify/:token" element={<QuoteVerifyPage lang={lang} />} />
              {MARKETPLACE_ENABLED && <Route path=":category/:city" element={<LandingPage />} />}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
            {/* the planning wizard, sign-in, sign-up and the dashboards are full-screen: no site header or footer */}
            {PLANNER_ENABLED && <Route path="wedding-planner/start" element={<PlannerStartPage lang={lang} />} />}
            <Route path="sign-in" element={<SignInPage lang={lang} />} />
            <Route path="for-vendors" element={MARKETPLACE_ENABLED ? <SignInPage lang={lang} who="vendor" /> : <Navigate to={`/${lang}/sign-in`} replace />} />
            <Route path="sign-up" element={<SignUpPage lang={lang} />} />
            <Route path="sign-up/:role" element={<SignUpPage lang={lang} />} />
            <Route path="dashboard" element={<DashboardIndex lang={lang} />} />
            <Route path="dashboard/client" element={<RequireAccount lang={lang} role="client"><ClientDashboardPage lang={lang} /></RequireAccount>} />
            <Route path="dashboard/vendor" element={MARKETPLACE_ENABLED ? <RequireAccount lang={lang} role="vendor"><VendorDashboardPage lang={lang} /></RequireAccount> : <Navigate to={`/${lang}/invitations`} replace />} />
            <Route path="dashboard/admin" element={<RequireAccount lang={lang} role="admin"><AdminDashboardPage lang={lang} /></RequireAccount>} />
            {PLANNER_ENABLED && <Route path="my-wedding/:section?" element={<RequireAccount lang={lang} role="client"><MyWeddingPage lang={lang} /></RequireAccount>} />}
            <Route path="auth/callback" element={<AuthCallbackPage lang={lang} />} />
            <Route path="designs/:design" element={<DesignPreviewPage lang={lang} />} />
            <Route path="luxe" element={<LuxePage lang={lang} />} />
            <Route path="luxe/:slug" element={<LuxePage lang={lang} />} />
            <Route path="i/:slug" element={<InvitationPage lang={lang} />} />
            {/* the stationery templates: part of the invitations section, with their own immersive pages (their text is Hindi on every route) */}
            <Route path="invitations/templates" element={<TemplatesPage />} />
            <Route path="invitations/templates/editor" element={<EditorPage />} />
            <Route path="invitations/templates/:template" element={<InviteTemplatePage />} />
          </Route>
        ))}
        {/* the first links to the stationery templates had no language prefix: send them to the section they now live in */}
        <Route path="/templates" element={<LegacyStationery />} />
        <Route path="/editor" element={<LegacyStationery to="editor" />} />
        <Route path="/invite/:template" element={<LegacyStationery />} />
        <Route path="*" element={<LocaleRedirect />} />
      </Routes>
    </Suspense>
  );
}
