import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AuthShell, Field } from "@/components/auth/AuthShell";
import { authText } from "@/i18n/auth";
import { ApiError, apiHealth } from "@/lib/api";
import { apiSignIn, dashboardPath, demoSignIn, useAccount, type Role } from "@/lib/account";
import { getDict } from "@/i18n";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { track } from "@/lib/analytics";
import { MARKETPLACE_ENABLED } from "@/lib/features";

/** only a path inside this site, and only where the signed-in role may go, is followed after sign-in */
export function safeNext(next: string | null, lang: Locale, role: Role): string {
  const home = dashboardPath(lang, role);
  if (!next || !next.startsWith(`/${lang}/`) || next.startsWith("//")) return home;
  if (next.startsWith(`/${lang}/dashboard`) && !next.startsWith(home)) return home;
  return next;
}

/**
 * One sign-in for couples and vendors: /sign-in opens on the couple's side, /for-vendors on the vendor's.
 * The switch only changes what is explained and which account would be created; the account itself decides the dashboard.
 */
export function SignInPage({ lang, who = "client" }: { lang: Locale; who?: "client" | "vendor" }) {
  const t = authText(lang);
  const vendor = who === "vendor";
  const { search } = useLocation();
  const d = getDict(lang);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const acc = useAccount();
  useDocumentMeta({ title: `${vendor ? d.nav.forVendors : t.signInTitle} · ${d.brand.name}` });

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<"in" | Role | null>(null);
  const [error, setError] = useState("");
  const [offline, setOffline] = useState(false);
  const [demo, setDemo] = useState(true);

  useEffect(() => {
    let live = true;
    apiHealth().then((h) => {
      if (!live) return;
      setOffline(!h);
      setDemo(h ? h.demo : true);
    });
    return () => {
      live = false;
    };
  }, []);

  // already signed in: go to your own dashboard
  useEffect(() => {
    if (acc) navigate(safeNext(params.get("next"), lang, acc.role), { replace: true });
  }, [acc, lang, navigate, params]);

  const done = (role: Role) => navigate(safeNext(params.get("next"), lang, role), { replace: true });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy("in");
    try {
      const acc = await apiSignIn(email.trim(), password);
      track("login", { method: "password" });
      done(acc.role);
    } catch (err) {
      setError(err instanceof ApiError ? (err.offline ? t.offline : err.message) : "Something went wrong.");
      setBusy(null);
    }
  };
  const tryDemo = async (role: Role) => {
    setError("");
    setBusy(role);
    try {
      const acc = await demoSignIn(role);
      track("login", { method: "demo" });
      done(acc.role);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong.");
      setBusy(null);
    }
  };

  return (
    <AuthShell lang={lang} side={vendor ? { tone: "vendor", title: t.sideVendorTitle, body: t.sideVendorBody } : { tone: "couple", title: t.sideClientTitle, body: t.sideClientBody }}>
      {MARKETPLACE_ENABLED && (
      <nav className="auth-who" aria-label={t.signInTitle}>
        {(
          [
            ["client", t.roleClient, "sign-in"],
            ["vendor", t.roleVendor, "for-vendors"],
          ] as const
        ).map(([role, label, path]) => (
          // the query is carried across, so the page to return to is not lost by switching
          <Link key={role} to={`/${lang}/${path}${search}`} replace aria-current={role === who ? "page" : undefined}>
            {label}
          </Link>
        ))}
      </nav>
      )}
      <h1>{t.signInTitle}</h1>
      <p className="auth-lede">{t.signInLede}</p>
      {offline && (
        <p className="auth-banner" role="status">
          {t.offline}
        </p>
      )}
      <form className="auth-form" onSubmit={submit} noValidate>
        <Field label={t.email}>
          <input className="acc-input" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label={t.password}>
          <span className="auth-pw">
            <input className="acc-input" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
            <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}>
              {show ? t.hide : t.show}
            </button>
          </span>
        </Field>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="lg-btn lg-btn--accent lg-btn--lg lg-btn--block auth-submit" disabled={busy !== null || !email.trim() || !password}>
          {busy === "in" ? t.signingIn : t.signInGo}
        </button>
      </form>
      <section className="auth-new">
        <p>{t.noAccount}</p>
        {/* the side panel says this on wide screens; a phone has no side panel */}
        <p className="auth-narrow">{vendor ? t.sideVendorBody : t.sideClientBody}</p>
        {vendor && <p>{t.vendorNote}</p>}
        <Link className="lg-btn lg-btn--ghost lg-btn--lg lg-btn--block" to={`/${lang}/sign-up/${who}`}>
          {vendor ? t.createVendor : t.createClient}
        </Link>
      </section>

      {demo && (
        <section className="auth-demo" aria-labelledby="demo-h">
          <h2 id="demo-h">{t.demoTitle}</h2>
          <p>{t.demoLede}</p>
          <div className={`auth-demo-grid ${MARKETPLACE_ENABLED ? "" : "min-[560px]:!grid-cols-2"}`}>
            {(
              [
                ["client", t.demoClient, t.demoClientBody],
                ["vendor", t.demoVendor, t.demoVendorBody],
                ["admin", t.demoAdmin, t.demoAdminBody],
              ] as const
            ).filter(([role]) => MARKETPLACE_ENABLED || role !== "vendor").map(([role, title, body]) => (
              <button key={role} type="button" className="auth-demo-btn" disabled={busy !== null} onClick={() => tryDemo(role)}>
                <strong>{busy === role ? t.signingIn : title}</strong>
                <span>{body}</span>
              </button>
            ))}
          </div>
        </section>
      )}
    </AuthShell>
  );
}
