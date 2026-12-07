import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { createClient, isAuthConfigured } from "@/lib/supabase/client";
import { getDict } from "@/i18n";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { signIn } from "@/lib/account";
import type { Locale } from "@/lib/types";

export function AuthCallbackPage({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const [searchParams] = useSearchParams();
  const nextUrl = searchParams.get("next") || `/${lang}`;
  const navigate = useNavigate();

  useDocumentMeta({ title: `${d.login.title} · ${d.brand.name}` });

  // Without a Supabase project there is nothing to wait for: show the message straight away.
  const [done, setDone] = useState(!isAuthConfigured);
  const [error, setError] = useState(isAuthConfigured ? "" : d.login.notConfigured);

  useEffect(() => {
    if (!isAuthConfigured) return;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data, error }) => {
      if (error || !data?.session) {
        setError(d.login.errGeneric);
        setDone(true);
        return;
      }
      const u = data.session.user;
      signIn({ name: String(u.user_metadata?.full_name ?? u.user_metadata?.name ?? ""), email: u.email ?? "", phone: u.phone ?? "" });
      navigate(nextUrl, { replace: true });
    });
  }, [navigate, nextUrl, d.login.errGeneric]);

  if (done) {
    return (
      <div className="lg-wrap lg-sec--tight mx-auto max-w-xl">
        <div className="lg-card lg-card--blush text-center">
          {error ? (
            <>
              <h1 className="lg-h2 text-err">{d.login.title}</h1>
              <p className="lg-lede mx-auto mt-3">{error}</p>
              <button
                type="button"
                onClick={() => navigate(`/${lang}/sign-in`)}
                className="lg-btn lg-btn--accent mt-6"
              >
                Try again
              </button>
            </>
          ) : (
            <>
              <h1 className="lg-h2 text-err">Signed in</h1>
              <p className="lg-lede mx-auto mt-3">Redirecting…</p>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="lg-wrap lg-sec--tight mx-auto max-w-xl">
      <div className="lg-card lg-card--blush text-center">
        <h1 className="lg-h2">{d.login.title}</h1>
        <p className="lg-lede mx-auto mt-3">Signing in…</p>
      </div>
    </div>
  );
}
