import { useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import { getDict } from "@/i18n";
import type { Locale } from "@/lib/types";
import { LangContext } from "@/lib/useLang";
import { useDocumentMeta } from "@/lib/useDocumentMeta";

export function LangLayout({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const { pathname } = useLocation();
  const siteTitle = `${d.brand.name} — ${d.brand.tagline}`;

  // The site title is only the default for a page. A layout effect runs before every page's own (passive) title effect,
  // so a page that sets its title wins on first load and refresh, and a page that sets none does not keep the last page's title.
  useLayoutEffect(() => {
    document.title = siteTitle;
  }, [pathname, siteTitle]);

  useDocumentMeta({ lang, description: d.home.subtitle });

  return (
    <LangContext value={lang}>
      <Outlet />
    </LangContext>
  );
}
