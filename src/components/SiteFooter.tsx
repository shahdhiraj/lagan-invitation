import { Link, useLocation } from "react-router-dom";
import { getDict } from "@/i18n";
import { authText } from "@/i18n/auth";
import { MARKETPLACE_ENABLED, PLANNER_ENABLED } from "@/lib/features";
import { num, pick } from "@/lib/format";
import { listCategories, listCities, usingSupabase } from "@/lib/repo";
import type { Locale } from "@/lib/types";
import { useAsyncData } from "@/lib/useAsyncData";
import { LEGAL_META } from "@/content/legal";
import { analyticsConfigured, openConsentSettings } from "@/lib/analytics";

const COOKIE_SETTINGS: Record<Locale, string> = { en: "Cookie settings", ne: "कुकी सेटिङ", hi: "कुकी सेटिंग्स" };
import { BackToTop } from "./BackToTop";
import { BrandMark } from "./BrandMark";
import { LangToggle } from "./LangToggle";

const SHOWN = 6;

function Column({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <nav aria-label={title}>
      <h2 className="font-display text-[22px] leading-tight text-ink">{title}</h2>
      <ul className="mt-3 grid gap-0.5 text-[15px]">{children}</ul>
    </nav>
  );
}
const item = "lg-link !min-h-10 !font-normal !text-muted hover:!text-accent";

/**
 * The site footer: a call to action (skipped on pages that already make the offer), the brand, four columns of links
 * (the category and city lists come from the same data as search, so they are always real), and a bottom bar with the
 * data note, back to top and the language switch.
 */
export function SiteFooter({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const f = d.footer;
  const au = authText(lang);
  const { pathname } = useLocation();
  const loaded = useAsyncData(() => Promise.all([listCategories(), listCities()]), []);
  const [categories, cities] = loaded.status === "ready" ? loaded.data : [[], []];
  const makeCardHref = `/${lang}/invitations`;
  // the invitations, sign-in and dashboard pages already focus on workflows
  const showCta = !/\/(invitations|sign-in|sign-up|dashboard)/.test(pathname);

  return (
    <footer className="bg-blush">
      {showCta && (
        <div className="lg-wrap pt-[clamp(40px,5vw,72px)]">
          <div className="lg-card lg-card--accent lg-on-accent flex flex-col items-start gap-6 !p-[clamp(28px,4vw,56px)] md:flex-row md:items-center md:justify-between">
            <div className="max-w-xl">
              <p className="lg-h2 text-white">{f.ctaTitle}</p>
              <p className="mt-3 text-lg text-white/90">{f.ctaBody}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to={makeCardHref} className="lg-btn lg-btn--white lg-btn--lg">{d.nav.makeCard}</Link>
              <Link to={`/${lang}/invitations#designs`} className="lg-btn lg-btn--lg border-white/55 text-white hover:bg-white/12">{d.nav.offerCta}</Link>
            </div>
          </div>
        </div>
      )}

      <div className={`lg-wrap grid gap-x-6 gap-y-9 py-[clamp(40px,5vw,64px)] grid-cols-2 lg:gap-x-8 ${MARKETPLACE_ENABLED ? "lg:grid-cols-[1.5fr_repeat(4,1fr)]" : "lg:grid-cols-[1.5fr_1fr]"}`}>
        <div className="col-span-2 lg:col-span-1">
          <Link to={`/${lang}`} className="inline-flex min-h-11 items-center gap-2 rounded-full pr-2" aria-label={d.brand.name}>
            <BrandMark size={38} />
            <span className="font-display text-[34px] leading-none text-ink">{d.brand.name}</span>
          </Link>
          <p className="mt-3 max-w-xs text-muted">{d.brand.tagline}</p>
        </div>

        <Column title={f.couples}>
          {MARKETPLACE_ENABLED && <li><Link to={`/${lang}/search`} className={item}>{d.nav.search}</Link></li>}
          {PLANNER_ENABLED && (
            <>
              <li><Link to={`/${lang}/venues`} className={item}>{d.nav.venues}</Link></li>
              <li><Link to={`/${lang}/wedding-planner`} className={item}>{d.nav.planner}</Link></li>
              <li><Link to={`/${lang}/price-guide`} className={item}>{d.nav.prices}</Link></li>
            </>
          )}
          <li><Link to={`/${lang}/invitations`} className={item}>{d.nav.invitations}</Link></li>
          <li><Link to={`/${lang}/invitations#designs`} className={item}>{d.invitations.designsTitle}</Link></li>
          <li><Link to={`/${lang}/sign-up/client`} className={item}>{au.createAccount}</Link></li>
        </Column>

        {MARKETPLACE_ENABLED && (
          <>
        <Column title={d.nav.forVendors}>
          <li><Link to={`/${lang}/for-vendors`} className={item}>{d.home.vendorCta}</Link></li>
          <li><Link to={`/${lang}/sign-up/vendor`} className={item}>{au.createAccount}</Link></li>
        </Column>

        <Column title={d.home.categoriesTitle}>
          {categories.slice(0, SHOWN).map((c) => (
            <li key={c.slug}><Link to={`/${lang}/search?category=${c.slug}`} className={item}>{pick(c, "plural", lang)}</Link></li>
          ))}
        </Column>

        <Column title={d.home.citiesTitle}>
          {cities.slice(0, SHOWN).map((c) => (
            <li key={c.slug}><Link to={`/${lang}/search?city=${c.slug}`} className={item}>{pick(c, "name", lang)}</Link></li>
          ))}
        </Column>
          </>
        )}
      </div>

      <div className="border-t border-line-2">
        <div className="lg-wrap flex flex-col gap-4 py-6 md:flex-row md:items-center md:justify-between">
          <div className="text-sm text-muted">
            <p>© {num(new Date().getFullYear(), lang)} {d.brand.name}</p>
            <p className="mt-1">{f.note}</p>
            {MARKETPLACE_ENABLED && <p>{f.dataSource.replace("{source}", usingSupabase() ? "Supabase" : "local seed")}</p>}
            <ul className="mt-2 flex flex-wrap gap-x-4">
              <li><Link to={`/${lang}/privacy-policy`} className="lg-link !min-h-10 !font-normal !text-muted hover:!text-accent">{LEGAL_META["privacy-policy"][lang].title}</Link></li>
              <li><Link to={`/${lang}/terms-and-conditions`} className="lg-link !min-h-10 !font-normal !text-muted hover:!text-accent">{LEGAL_META["terms-and-conditions"][lang].title}</Link></li>
              {analyticsConfigured && (
                <li>
                  <button type="button" onClick={openConsentSettings} className="lg-link !min-h-10 !font-normal !text-muted hover:!text-accent">
                    {COOKIE_SETTINGS[lang]}
                  </button>
                </li>
              )}
            </ul>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">{f.language}</span>
            <LangToggle lang={lang} label={d.nav.language} ariaLabel={d.nav.languageLabel} />
            <BackToTop label={f.backToTop} />
          </div>
        </div>
      </div>
    </footer>
  );
}
