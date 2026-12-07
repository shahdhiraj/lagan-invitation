import { Outlet } from "react-router-dom";
import { getDict } from "@/i18n";
import { OfferBar } from "@/components/OfferBar";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import type { Locale } from "@/lib/types";

/** Marketplace chrome (header, footer). Guest invitations under /:lang/i/ render without it. */
export function SiteLayout({ lang }: { lang: Locale }) {
  const d = getDict(lang);

  return (
    <>
      <a
        href="#main"
        className="lg-btn lg-btn--accent sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50"
      >
        {d.nav.skip}
      </a>
      <OfferBar lang={lang} />
      <SiteHeader lang={lang} />
      {/* at least one screen tall: the marketplace pages wait for the vendor list from the API, and without this the footer
          painted first and then jumped down (CLS 0.66). Now it starts below the fold, where its move is not a visible shift. */}
      <main id="main" tabIndex={-1} className="min-h-[100svh] flex-1 outline-none">
        <Outlet />
      </main>
      <SiteFooter lang={lang} />
    </>
  );
}
