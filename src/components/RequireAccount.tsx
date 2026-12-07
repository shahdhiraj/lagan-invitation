import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { dashboardPath, useAccount, useAuthReady, type Role } from "@/lib/account";
import type { Locale } from "@/lib/types";

/**
 * A dashboard is for one kind of account. Anyone signed out is sent to sign in (and brought straight back); anyone signed in as another kind
 * goes to their own dashboard. Nothing is decided until the server has been asked who the visitor is, so a refresh never bounces a signed-in person.
 */
export function RequireAccount({ lang, role, children }: { lang: Locale; role?: Role; children: ReactNode }) {
  const acc = useAccount();
  const ready = useAuthReady();
  const { pathname, search } = useLocation();
  if (!acc && !ready) return <div className="grid min-h-svh place-items-center bg-blush/45 text-muted" role="status">…</div>;
  if (!acc) return <Navigate to={`/${lang}/sign-in?next=${encodeURIComponent(pathname + search)}`} replace />;
  if (role && acc.role !== role) return <Navigate to={dashboardPath(lang, acc.role)} replace />;
  return <>{children}</>;
}

/** /dashboard: straight to the dashboard of whoever is signed in */
export function DashboardIndex({ lang }: { lang: Locale }) {
  const acc = useAccount();
  const ready = useAuthReady();
  if (!acc && !ready) return null;
  return <Navigate to={acc ? dashboardPath(lang, acc.role) : `/${lang}/sign-in?next=${encodeURIComponent(`/${lang}/dashboard`)}`} replace />;
}
