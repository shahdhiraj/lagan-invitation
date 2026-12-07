import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { AuthShell, Field } from "@/components/auth/AuthShell";
import { categories } from "@/data/seed";
import { ALL_CITIES } from "@/lib/cities";
import { authText, type AuthText } from "@/i18n/auth";
import { ApiError, apiHealth } from "@/lib/api";
import { apiSignUp, dashboardPath, useAccount, type Role, type SignUpInput } from "@/lib/account";
import { pick } from "@/lib/format";
import { getDict } from "@/i18n";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";
import { safeNext } from "./SignInPage";
import { LEGAL_META } from "@/content/legal";
import { track } from "@/lib/analytics";
import { MARKETPLACE_ENABLED } from "@/lib/features";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[\d\s-]{7,16}$/;

/** 0-4: length first, then a mix of kinds of character */
export function passwordLevel(p: string): number {
  if (p.length < 8) return 0;
  let s = 1;
  if (p.length >= 12) s++;
  if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s++;
  if (/\d/.test(p) && /[^A-Za-z0-9]/.test(p)) s++;
  else if (/\d/.test(p) || /[^A-Za-z0-9]/.test(p) || p.split(/\s+/).length >= 3) s = Math.min(4, s + (p.length >= 12 ? 1 : 0));
  return Math.min(4, s);
}

/** the sign-up hub: pick the kind of account */
function Hub({ lang }: { lang: Locale }) {
  const t = authText(lang);
  const d = getDict(lang);
  useDocumentMeta({ title: `${t.signUpTitle} · ${d.brand.name}` });
  const roles: [Role, string, string][] = [
    ["client", t.roleClient, t.roleClientBody],
    ["vendor", t.roleVendor, t.roleVendorBody],
    ["admin", t.roleAdmin, t.roleAdminBody],
  ];
  return (
    <AuthShell lang={lang} side={{ tone: "plain", title: t.sideSignInTitle, body: t.sideSignInBody }}>
      <h1>{t.signUpTitle}</h1>
      <p className="auth-lede">{t.signUpLede}</p>
      <nav className="auth-roles" aria-label={t.signUpTitle}>
        {roles.filter(([r]) => MARKETPLACE_ENABLED || r !== "vendor").map(([r, title, body]) => (
          <Link key={r} to={`/${lang}/sign-up/${r}`} className="auth-role" data-role={r}>
            <h2>{title}</h2>
            <p>{body}</p>
            <span className="auth-go" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </Link>
        ))}
      </nav>
      <p className="auth-alt">
        {t.haveAccount} <Link to={`/${lang}/sign-in`}>{t.signInTitle}</Link>
      </p>
    </AuthShell>
  );
}

type Errors = Partial<Record<"name" | "email" | "phone" | "password" | "businessName" | "category" | "city" | "adminCode" | "accept", string>>;

function Form({ lang, role }: { lang: Locale; role: Role }) {
  const t: AuthText = authText(lang);
  const d = getDict(lang);
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [v, setV] = useState({ name: "", email: "", phone: "", weddingDate: "", password: "", businessName: "", category: "", city: "", companyType: "individual", adminCode: "", accept: false });
  const [show, setShow] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const set = (patch: Partial<typeof v>) => setV((x) => ({ ...x, ...patch }));
  const level = passwordLevel(v.password);

  useDocumentMeta({ title: `${role === "client" ? t.createClient : role === "vendor" ? t.createVendor : t.createAdmin} · ${d.brand.name}` });
  useEffect(() => {
    let live = true;
    apiHealth().then((h) => live && setOffline(!h));
    return () => {
      live = false;
    };
  }, []);
  const cats = useMemo(() => [...categories].sort((a, b) => a.sort_order - b.sort_order), []);

  const validate = (): Errors => {
    const e: Errors = {};
    if (v.name.trim().length < 2) e.name = t.errRequired;
    if (!EMAIL.test(v.email.trim())) e.email = t.errEmail;
    if (v.password.length < 8) e.password = t.errPassword;
    if (v.phone.trim() ? !PHONE.test(v.phone.trim()) : role === "vendor") e.phone = v.phone.trim() ? t.errPhone : t.errRequired;
    if (role === "vendor") {
      if (v.businessName.trim().length < 2) e.businessName = t.errRequired;
      if (!v.category) e.category = t.errRequired;
      if (!v.city) e.city = t.errRequired;
      if (!v.accept) e.accept = t.errAccept;
    }
    if (role === "admin" && !v.adminCode.trim()) e.adminCode = t.errRequired;
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    setError("");
    if (Object.keys(e).length) return;
    setBusy(true);
    const base = { name: v.name.trim(), email: v.email.trim(), password: v.password };
    const input: SignUpInput =
      role === "client"
        ? { role, ...base, phone: v.phone.trim(), weddingDate: v.weddingDate }
        : role === "vendor"
          ? { role, ...base, phone: v.phone.trim(), businessName: v.businessName.trim(), category: v.category, city: v.city, companyType: v.companyType, accept: v.accept }
          : { role, ...base, phone: v.phone.trim(), adminCode: v.adminCode.trim() };
    try {
      const acc = await apiSignUp(input);
      track("sign_up", { method: role });
      navigate(safeNext(params.get("next"), lang, acc.role), { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? (err.offline ? t.offline : err.message) : "Something went wrong.");
      setBusy(false);
    }
  };

  const side = role === "client" ? { tone: "couple" as const, title: t.sideClientTitle, body: t.sideClientBody } : role === "vendor" ? { tone: "vendor" as const, title: t.sideVendorTitle, body: t.sideVendorBody } : { tone: "admin" as const, title: t.sideAdminTitle, body: t.sideAdminBody };
  const title = role === "client" ? t.roleClient : role === "vendor" ? t.roleVendor : t.roleAdmin;

  const passwordField = (
    <Field label={t.newPassword} hint={t.passwordHint} error={errors.password}>
      <span>
        <span className="auth-pw">
          <input className="acc-input" type={show ? "text" : "password"} autoComplete="new-password" value={v.password} onChange={(e) => set({ password: e.target.value })} aria-invalid={!!errors.password} />
          <button type="button" onClick={() => setShow((s) => !s)} aria-pressed={show}>
            {show ? t.hide : t.show}
          </button>
        </span>
        <span className="auth-meter" data-level={v.password ? level : 0} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        {v.password && <small className="auth-hint" aria-live="polite">{t.strength[level]}</small>}
      </span>
    </Field>
  );

  return (
    <AuthShell lang={lang} side={side}>
      <p>
        <Link to={`/${lang}/sign-up`} className="lg-link text-sm">
          ← {t.back}
        </Link>
      </p>
      <h1 className="mt-3">{title}</h1>
      <p className="auth-lede">{role === "vendor" ? t.vendorNote : role === "admin" ? t.adminCodeHint : t.sideClientBody}</p>
      {offline && (
        <p className="auth-banner" role="status">
          {t.offline}
        </p>
      )}
      <form className="auth-form" onSubmit={submit} noValidate>
        {role === "vendor" && (
          <>
            <Field label={t.businessName} error={errors.businessName}>
              <input className="acc-input" value={v.businessName} onChange={(e) => set({ businessName: e.target.value })} autoComplete="organization" aria-invalid={!!errors.businessName} />
            </Field>
            <div className="auth-row auth-row-2">
              <Field label={t.category} error={errors.category}>
                <select className="acc-input" value={v.category} onChange={(e) => set({ category: e.target.value })} aria-invalid={!!errors.category}>
                  <option value="" />
                  {cats.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {pick(c, "name", lang)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t.city} error={errors.city}>
                <select className="acc-input" value={v.city} onChange={(e) => set({ city: e.target.value })} aria-invalid={!!errors.city}>
                  <option value="" />
                  {ALL_CITIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {pick(c, "name", lang)}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label={t.companyType}>
              <select className="acc-input" value={v.companyType} onChange={(e) => set({ companyType: e.target.value })}>
                <option value="individual">{t.companyIndividual}</option>
                <option value="freelance">{t.companyFreelance}</option>
                <option value="vat_company">{t.companyVat}</option>
                <option value="pan_company">{t.companyPan}</option>
                <option value="partnership">{t.companyPartnership}</option>
              </select>
            </Field>
          </>
        )}
        <div className="auth-row auth-row-2">
          <Field label={role === "vendor" ? t.contactName : t.name} error={errors.name}>
            <input className="acc-input" value={v.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" aria-invalid={!!errors.name} />
          </Field>
          <Field label={role === "vendor" ? t.phone : t.phoneOptional} error={errors.phone}>
            <input className="acc-input" type="tel" inputMode="tel" value={v.phone} onChange={(e) => set({ phone: e.target.value })} autoComplete="tel" aria-invalid={!!errors.phone} />
          </Field>
        </div>
        <Field label={t.email} error={errors.email}>
          <input className="acc-input" type="email" inputMode="email" value={v.email} onChange={(e) => set({ email: e.target.value })} autoComplete="email" aria-invalid={!!errors.email} />
        </Field>
        {role === "client" && (
          <Field label={t.weddingDate}>
            <input className="acc-input" type="date" value={v.weddingDate} onChange={(e) => set({ weddingDate: e.target.value })} />
          </Field>
        )}
        {role === "admin" && (
          <Field label={t.adminCode} hint={t.adminCodeHint} error={errors.adminCode}>
            <input className="acc-input" value={v.adminCode} onChange={(e) => set({ adminCode: e.target.value })} autoComplete="off" aria-invalid={!!errors.adminCode} />
          </Field>
        )}
        {passwordField}
        {role === "vendor" && (
          <div>
            <label className="auth-check">
              <input type="checkbox" checked={v.accept} onChange={(e) => set({ accept: e.target.checked })} />
              <span>{t.accept}</span>
            </label>
            {errors.accept && (
              <small role="alert" className="acc-err">
                {errors.accept}
              </small>
            )}
          </div>
        )}
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="lg-btn lg-btn--accent lg-btn--lg lg-btn--block auth-submit" disabled={busy}>
          {busy ? t.creating : role === "client" ? t.createClient : role === "vendor" ? t.createVendor : t.createAdmin}
        </button>
      </form>
      <p className="auth-alt">
        {AGREE[lang][0]} <Link to={`/${lang}/terms-and-conditions`}>{LEGAL_META["terms-and-conditions"][lang].title}</Link> {AGREE[lang][1]}{" "}
        <Link to={`/${lang}/privacy-policy`}>{LEGAL_META["privacy-policy"][lang].title}</Link>
        {AGREE[lang][2]}
      </p>
      <p className="auth-alt">
        {t.haveAccount} <Link to={`/${lang}/sign-in`}>{t.signInTitle}</Link>
      </p>
    </AuthShell>
  );
}

const AGREE: Record<Locale, [string, string, string]> = {
  en: ["By creating an account you agree to the", "and the", "."],
  ne: ["खाता बनाएर तपाईँ", "र", "मा सहमत हुनुहुन्छ।"],
  hi: ["खाता बनाकर आप", "और", "से सहमत होते हैं।"],
};

export function SignUpPage({ lang }: { lang: Locale }) {
  const { role } = useParams();
  const acc = useAccount();
  if (acc) return <Navigate to={dashboardPath(lang, acc.role)} replace />;
  if (!role) return <Hub lang={lang} />;
  if (role !== "client" && !(role === "vendor" && MARKETPLACE_ENABLED) && role !== "admin") return <Navigate to={`/${lang}/sign-up`} replace />;
  return <Form lang={lang} role={role} />;
}
