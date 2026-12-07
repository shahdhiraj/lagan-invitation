import en from "./en.json";
import ne from "./ne.json";
import hi from "./hi.json";
import type { Locale } from "@/lib/types";
import { isDeva, toNeDigits } from "@/lib/format";
import { MARKETPLACE_ENABLED } from "@/lib/features";
import { INVITE_ONLY } from "./invitationOnly";

export const LOCALES: Locale[] = ["en", "ne", "hi"];
export const DEFAULT_LOCALE: Locale = "en";

export type Dict = typeof en;

// ne.json and hi.json must have exactly the same keys as en.json; TypeScript enforces 100% parity.
const full: Record<Locale, Dict> = {
  en,
  ne: ne satisfies Dict,
  hi: hi satisfies Dict,
};

/** the same dictionary with the vendor wording replaced */
function invitationOnly(d: Dict, lang: Locale): Dict {
  const w = INVITE_ONLY[lang];
  return {
    ...d,
    brand: { ...d.brand, tagline: w.tagline },
    notFound: { ...d.notFound, body: w.notFound },
    footer: { ...d.footer, note: w.footerNote },
    // the last card is about linking to vendors; the grid keeps its six
    invitations: { ...d.invitations, features: [...d.invitations.features.slice(0, -1), w.feature] },
    dashboard: { ...d.dashboard, client: { ...d.dashboard.client, subtitle: w.clientSubtitle }, admin: { ...d.dashboard.admin, subtitle: w.adminSubtitle } },
  };
}

const dictionaries: Record<Locale, Dict> = MARKETPLACE_ENABLED
  ? full
  : { en: invitationOnly(full.en, "en"), ne: invitationOnly(full.ne, "ne"), hi: invitationOnly(full.hi, "hi") };

export function hasLocale(s: string): s is Locale {
  return (LOCALES as string[]).includes(s);
}

export function getDict(lang: Locale): Dict {
  return dictionaries[lang];
}

/** "{count} vendors" -> "12 vendors" (with Devanagari digits in Nepali & Hindi) */
export function fmt(template: string, vars: Record<string, string | number>, lang: Locale): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => {
    const v = vars[k];
    if (v === undefined) return `{${k}}`;
    return typeof v === "number" && isDeva(lang) ? toNeDigits(v) : String(v);
  });
}
