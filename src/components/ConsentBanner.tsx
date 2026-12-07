import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LEGAL_META } from "@/content/legal";
import { OPEN_CONSENT_EVENT, analyticsConfigured, getConsent, initAnalytics, pageView, setConsent } from "@/lib/analytics";
import type { Locale } from "@/lib/types";

const T = {
  en: {
    title: "Cookies on Lagan",
    body: "We use strictly necessary cookies to keep you signed in and remember your language. With your permission we would also like to use Google Analytics to understand how the site is used.",
    accept: "Accept all",
    reject: "Reject non-essential",
    manage: "Manage preferences",
    save: "Save preferences",
    necessary: "Strictly necessary",
    necessaryBody: "Sign-in session and language. Always on, because the site cannot work without them.",
    analytics: "Analytics",
    analyticsBody: "Google Analytics 4: which pages are visited and actions such as sending an enquiry. No names, emails, phone numbers or messages.",
    alwaysOn: "Always on",
    more: "Privacy policy",
  },
  ne: {
    title: "लगनमा कुकीहरू",
    body: "साइन इन र भाषा सम्झन आवश्यक कुकीहरू मात्र प्रयोग हुन्छन्। तपाईँको अनुमति भए साइट कसरी प्रयोग हुन्छ बुझ्न गुगल एनालिटिक्स पनि प्रयोग गर्न चाहन्छौँ।",
    accept: "सबै स्वीकार गर्नुहोस्",
    reject: "अनावश्यक अस्वीकार गर्नुहोस्",
    manage: "प्राथमिकता मिलाउनुहोस्",
    save: "प्राथमिकता सुरक्षित गर्नुहोस्",
    necessary: "अत्यावश्यक",
    necessaryBody: "साइन इन सत्र र भाषा। सधैँ सक्रिय, किनकि यिनबिना साइट चल्दैन।",
    analytics: "एनालिटिक्स",
    analyticsBody: "गुगल एनालिटिक्स ४: कुन पृष्ठ हेरिए र सोधपुछ पठाउने जस्ता कार्य। नाम, इमेल, फोन वा सन्देश होइन।",
    alwaysOn: "सधैँ सक्रिय",
    more: "गोपनीयता नीति",
  },
  hi: {
    title: "लगन पर कुकीज़",
    body: "साइन इन और भाषा याद रखने के लिए केवल आवश्यक कुकीज़ उपयोग होती हैं। आपकी अनुमति से हम साइट के उपयोग को समझने के लिए गूगल एनालिटिक्स भी उपयोग करना चाहेंगे।",
    accept: "सभी स्वीकार करें",
    reject: "गैर-ज़रूरी अस्वीकार करें",
    manage: "प्राथमिकताएँ चुनें",
    save: "प्राथमिकताएँ सहेजें",
    necessary: "अत्यावश्यक",
    necessaryBody: "साइन-इन सत्र और भाषा। हमेशा चालू, क्योंकि इनके बिना साइट नहीं चलती।",
    analytics: "एनालिटिक्स",
    analyticsBody: "गूगल एनालिटिक्स 4: कौन-से पेज देखे गए और पूछताछ भेजने जैसे काम। नाम, ईमेल, फ़ोन या संदेश नहीं।",
    alwaysOn: "हमेशा चालू",
    more: "गोपनीयता नीति",
  },
} satisfies Record<Locale, Record<string, string>>;

const langOf = (pathname: string): Locale => (/^\/(ne|hi)(\/|$)/.exec(pathname)?.[1] as Locale | undefined) ?? "en";

/**
 * The consent banner and the page-view tracker. Rendered only when Google Analytics is configured; until then the site
 * sets strictly necessary cookies only, so there is nothing to ask. Accept and reject are equally prominent; the footer's
 * "Cookie settings" reopens it so a choice can be changed or withdrawn. Not a modal: the page stays usable behind it.
 */
export function ConsentBanner() {
  const { pathname } = useLocation();
  const lang = langOf(pathname);
  const t = T[lang];
  const [open, setOpen] = useState(() => analyticsConfigured && getConsent() === null);
  const [manage, setManage] = useState(false);
  const [analytics, setAnalytics] = useState(() => getConsent()?.analytics ?? false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    initAnalytics();
    const reopen = () => {
      setAnalytics(getConsent()?.analytics ?? false);
      setManage(true);
      setOpen(true);
      window.setTimeout(() => headingRef.current?.focus(), 0);
    };
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  // a page view per route change (after the page has set its title)
  useEffect(() => {
    const id = window.setTimeout(pageView, 300);
    return () => window.clearTimeout(id);
  }, [pathname]);

  if (!analyticsConfigured || !open) return null;
  const decide = (allow: boolean) => {
    setConsent(allow);
    setOpen(false);
    setManage(false);
  };

  return (
    <section className="consent" role="region" aria-labelledby="consent-title">
      <h2 id="consent-title" ref={headingRef} tabIndex={-1} className="consent-title">
        {t.title}
      </h2>
      <p className="consent-body">
        {t.body}{" "}
        <Link to={`/${lang}/privacy-policy`} className="lg-link">
          {LEGAL_META["privacy-policy"][lang].title ?? t.more}
        </Link>
      </p>
      {manage && (
        <fieldset className="consent-prefs">
          <legend className="sr-only">{t.manage}</legend>
          <div className="consent-row">
            <div>
              <strong>{t.necessary}</strong>
              <p>{t.necessaryBody}</p>
            </div>
            <span className="consent-always">{t.alwaysOn}</span>
          </div>
          <label className="consent-row">
            <div>
              <strong>{t.analytics}</strong>
              <p>{t.analyticsBody}</p>
            </div>
            <input type="checkbox" role="switch" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} />
          </label>
        </fieldset>
      )}
      <div className="consent-actions">
        <button type="button" className="lg-btn lg-btn--accent" onClick={() => decide(true)}>
          {t.accept}
        </button>
        <button type="button" className="lg-btn lg-btn--accent" onClick={() => decide(false)}>
          {t.reject}
        </button>
        {manage ? (
          <button type="button" className="lg-btn lg-btn--ghost" onClick={() => decide(analytics)}>
            {t.save}
          </button>
        ) : (
          <button type="button" className="lg-btn lg-btn--ghost" onClick={() => setManage(true)}>
            {t.manage}
          </button>
        )}
      </div>
    </section>
  );
}
