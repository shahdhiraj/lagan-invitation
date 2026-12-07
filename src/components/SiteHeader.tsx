import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { getDict } from "@/i18n";
import type { Locale } from "@/lib/types";
import { BrandMark } from "./BrandMark";
import { LangToggle } from "./LangToggle";
import { AccountMenu } from "./AccountMenu";
import { useAccount } from "@/lib/account";
import { authText } from "@/i18n/auth";
import { MARKETPLACE_ENABLED, PLANNER_ENABLED } from "@/lib/features";

export function SiteHeader({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const acc = useAccount();
  const au = authText(lang);
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(false);
  // The menu is "open" only on the page it was opened on, so navigating closes it without an effect.
  const [openAt, setOpenAt] = useState<string | null>(null);
  const open = openAt === pathname;
  const toggle = useRef<HTMLButtonElement>(null);

  // Escape closes the open menu and puts focus back on the button that opened it
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenAt(null);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links: { to: string; label: string; icon?: boolean }[] = [
    ...(MARKETPLACE_ENABLED ? [{ to: `/${lang}/search`, label: d.nav.search }] : []),
    { to: `/${lang}/invitations`, label: d.nav.invitations },
    ...(PLANNER_ENABLED
      ? [
          { to: `/${lang}/wedding-planner`, label: d.nav.planner, icon: true },
          { to: `/${lang}/price-guide`, label: d.nav.prices },
        ]
      : []),
    ...(MARKETPLACE_ENABLED ? [{ to: `/${lang}/for-vendors`, label: d.nav.forVendors }] : []),
  ];
  // a couple's own plan; vendors and administrators have no wedding workspace
  if (PLANNER_ENABLED && acc?.role === "client") links.push({ to: `/${lang}/my-wedding`, label: d.nav.myWedding });
  // the phone menu also offers the way home, which the bar leaves to the logo
  const menuLinks = [{ to: `/${lang}`, label: d.nav.home, icon: false }, ...links];
  const spark = (
    <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" className="mr-1.5 flex-none text-accent">
      <path fill="currentColor" d="M8 0l1.8 6.2L16 8l-6.2 1.8L8 16 6.2 9.8 0 8l6.2-1.8z" />
    </svg>
  );
  // the card maker opens in the public gallery; dashboards are reached only from the account menu
  const makeCardHref = `/${lang}/invitations`;

  return (
    <header className="lg-nav" data-scrolled={scrolled}>
      <div className="lg-wrap flex h-16 items-center gap-2">
        <Link to={`/${lang}`} className="flex min-h-11 items-center gap-2 rounded-full pr-2" aria-label={d.brand.name}>
          <BrandMark />
          <span className="font-display text-[28px] leading-none tracking-[-0.012em] text-ink">{d.brand.name}</span>
        </Link>

        {/* the full bar (links, languages, account buttons, call to action) needs about 1280px, so below xl the menu button carries the links */}
        <nav className="ml-2 hidden items-center gap-1 xl:flex" aria-label={d.nav.main}>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className="lg-pillnav">
              {l.icon && spark}
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {/* signed in, a phone has no room for the languages beside the account button: they move into the menu */}
          <div className={acc ? "hidden sm:block" : ""}>
            <LangToggle lang={lang} label={d.nav.language} ariaLabel={d.nav.languageLabel} />
          </div>
          {acc ? (
            <AccountMenu lang={lang} />
          ) : (
            <>
              <Link to={`/${lang}/sign-in`} className="lg-btn lg-btn--text hidden xl:inline-flex">
                {d.nav.signIn}
              </Link>
              <Link to={`/${lang}/sign-up`} className="lg-btn lg-btn--ghost lg-btn--sm hidden min-[1360px]:inline-flex">
                {au.createAccount}
              </Link>
            </>
          )}
          <Link to={makeCardHref} className="lg-btn lg-btn--accent lg-btn--sm hidden sm:inline-flex">
            {d.nav.makeCard}
          </Link>
          <button
            ref={toggle}
            type="button"
            onClick={() => setOpenAt(open ? null : pathname)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={d.nav.menu}
            className="lg-btn lg-btn--ghost !min-h-11 !w-11 !px-0 xl:hidden"
          >
            <svg className="lg-ico" viewBox="0 0 24 24" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 8h16M4 16h16" />}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-menu" className="lg-wrap max-h-[calc(100vh-64px)] overflow-y-auto pb-5 xl:hidden" aria-label={d.nav.main}>
          <ul className="grid gap-1 border-t border-line pt-3">
            {menuLinks.map((l) => (
              <li key={l.to}>
                <NavLink to={l.to} end={l.to === `/${lang}`} className="lg-pillnav !flex w-full !text-lg">
                  {l.icon && spark}
                  {l.label}
                </NavLink>
              </li>
            ))}
            {!acc && (
              <>
                <li>
                  <Link to={`/${lang}/sign-in`} className="lg-pillnav !flex w-full !text-lg">
                    {d.nav.signIn}
                  </Link>
                </li>
                <li>
                  <Link to={`/${lang}/sign-up`} className="lg-pillnav !flex w-full !text-lg">
                    {au.createAccount}
                  </Link>
                </li>
              </>
            )}
            {acc && (
              <li className="pt-2 sm:hidden">
                <LangToggle lang={lang} label={d.nav.language} ariaLabel={d.nav.languageLabel} />
              </li>
            )}
            <li className="pt-2">
              <Link to={makeCardHref} className="lg-btn lg-btn--accent lg-btn--block">
                {d.nav.makeCard}
              </Link>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
