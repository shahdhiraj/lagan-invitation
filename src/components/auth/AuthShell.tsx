import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { getDict } from "@/i18n";
import { authText } from "@/i18n/auth";
import type { Locale } from "@/lib/types";
import { BrandMark } from "../BrandMark";
import { LangToggle } from "../LangToggle";
import "@/styles/auth.css";

/** a full-screen sign-in or sign-up: a calm panel on the left that says what this kind of account is for, the form on the right */
export function AuthShell({ lang, side, children }: { lang: Locale; side: { title: string; body: string; tone: "couple" | "vendor" | "admin" | "plain" }; children: ReactNode }) {
  const d = getDict(lang);
  const t = authText(lang);
  return (
    <div className="auth">
      <aside className="auth-side" data-tone={side.tone}>
        <Link to={`/${lang}`} className="auth-brand" aria-label={d.brand.name}>
          <BrandMark size={34} />
          <span>{d.brand.name}</span>
        </Link>
        <div className="auth-pitch">
          <h2>{side.title}</h2>
          <p>{side.body}</p>
        </div>
        <p className="auth-foot">{d.brand.tagline}</p>
      </aside>
      <main className="auth-main" id="main" tabIndex={-1}>
        <div className="auth-bar">
          <Link to={`/${lang}`} className="lg-link text-sm">
            ← {t.home}
          </Link>
          <LangToggle lang={lang} label={d.nav.language} ariaLabel={d.nav.languageLabel} />
        </div>
        <div className="auth-card">{children}</div>
      </main>
    </div>
  );
}

/** a labelled field with its error underneath */
export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="acc-field">
      <span>{label}</span>
      {children}
      {hint && !error && <small className="auth-hint">{hint}</small>}
      {error && (
        <small role="alert" className="acc-err">
          {error}
        </small>
      )}
    </label>
  );
}
