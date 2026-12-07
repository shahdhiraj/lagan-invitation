/**
 * Google Analytics 4, behind the visitor's consent.
 *
 * - Nothing happens unless VITE_GA_MEASUREMENT_ID (G-XXXXXXX) is set at build time: no banner, no script, no cookies.
 * - With an ID, the GA script is fetched only after the visitor accepts analytics in the consent banner. Consent Mode
 *   starts as "denied" for everything; ads storage is never granted (the site runs no advertising).
 * - Withdrawing consent (Cookie settings in the footer) switches GA off for the rest of the visit and deletes its cookies.
 * - Only page paths (never the query string or the #fragment, which can hold a replies key or invitation details) and
 *   a few event names with non-personal parameters are sent. Never names, emails, phone numbers or message text.
 * Event names: docs/launch/ANALYTICS_EVENTS.md.
 */
const RAW_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID as string | undefined) ?? "";
export const GA_ID = /^G-[A-Z0-9]{4,}$/.test(RAW_ID) ? RAW_ID : "";
export const analyticsConfigured = GA_ID !== "";

const KEY = "lagan_consent";
export type Consent = { v: 1; analytics: boolean; at: string };

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

export function getConsent(): Consent | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEY) ?? "null") as Consent | null;
    return c && c.v === 1 && typeof c.analytics === "boolean" ? c : null;
  } catch {
    return null;
  }
}

const listeners = new Set<() => void>();
export function onConsentChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

let loaded = false;
// gtag.js expects the arguments object itself on the data layer, exactly as Google's own snippet pushes it
const gtag: Gtag = function () {
  // eslint-disable-next-line prefer-rest-params
  (window.dataLayer ??= []).push(arguments);
};

function load() {
  if (loaded || !analyticsConfigured) return;
  loaded = true;
  window.gtag = gtag;
  gtag("consent", "default", { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
  gtag("consent", "update", { analytics_storage: "granted" });
  gtag("js", new Date());
  gtag("config", GA_ID, { send_page_view: false });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(s);
}

function deleteGaCookies() {
  const host = location.hostname;
  const domains = ["", host, `.${host}`, `.${host.split(".").slice(-2).join(".")}`];
  for (const name of document.cookie.split(";").map((c) => c.split("=")[0].trim())) {
    if (name !== "_ga" && !name.startsWith("_ga_") && name !== "_gid") continue;
    for (const d of domains) document.cookie = `${name}=; Max-Age=0; Path=/${d ? `; Domain=${d}` : ""}`;
  }
}

/** record the visitor's choice (true = analytics allowed) and apply it at once */
export function setConsent(analytics: boolean) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, analytics, at: new Date().toISOString() } satisfies Consent));
  } catch {
    /* storage blocked: the choice lasts for this visit */
  }
  if (analyticsConfigured) {
    (window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = !analytics;
    if (analytics) {
      load();
      pageView();
    } else {
      if (loaded) gtag("consent", "update", { analytics_storage: "denied" });
      deleteGaCookies();
    }
  }
  listeners.forEach((l) => l());
}

const allowed = () => analyticsConfigured && getConsent()?.analytics === true;

/** call once at start: picks up a choice made on an earlier visit */
export function initAnalytics() {
  if (allowed()) load();
}

/** a page view: the path only (no query string, no #fragment) */
export function pageView() {
  if (!allowed() || !loaded) return;
  gtag("event", "page_view", { page_path: location.pathname, page_location: `${location.origin}${location.pathname}`, page_title: document.title });
}

/** a named event with non-personal parameters only */
export function track(event: "sign_up" | "login" | "generate_lead" | "search" | "share", params: Record<string, string | number> = {}) {
  if (!allowed() || !loaded) return;
  gtag("event", event, params);
}

/** the footer's "Cookie settings" opens the banner again */
export const OPEN_CONSENT_EVENT = "lagan:open-consent";
export const openConsentSettings = () => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT));
