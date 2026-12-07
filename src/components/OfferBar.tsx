import { useState } from "react";
import { Link } from "react-router-dom";
import { getDict } from "@/i18n";
import type { Locale } from "@/lib/types";

const KEY = "lagan-offer-closed";

/** One true sentence above the nav: the invitation is free for couples. Dismissed for the rest of the tab's life. */
export function OfferBar({ lang }: { lang: Locale }) {
  const d = getDict(lang);
  const [closed, setClosed] = useState(() => {
    try {
      return sessionStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  });
  if (closed) return null;

  function close() {
    setClosed(true);
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {
      /* private mode: it simply comes back next visit */
    }
  }

  return (
    <div className="lg-offer lg-on-accent" role="region" aria-label={d.nav.offer}>
      <span>{d.nav.offer}</span>
      <Link to={`/${lang}/invitations#designs`}>{d.nav.offerCta}</Link>
      <button type="button" onClick={close} aria-label={d.nav.offerClose}>
        <svg className="lg-ico" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}
