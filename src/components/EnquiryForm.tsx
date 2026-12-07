/** The enquiry form on a vendor's public page. Works signed out; when a couple is signed in the enquiry is also kept in their dashboard. */
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { LEGAL_META } from "@/content/legal";
import { vendorText } from "@/i18n/vendor";
import { ApiError } from "@/lib/api";
import { useAccount } from "@/lib/account";
import { track } from "@/lib/analytics";
import { publicApi } from "@/lib/vendorApi";
import type { Locale } from "@/lib/types";
import "@/styles/vendor.css";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+?[\d\s-]{7,16}$/;
const PHONE_MSG: Record<Locale, string> = { en: "That phone number does not look right.", ne: "फोन नम्बर मिलेन।", hi: "फ़ोन नंबर सही नहीं लगता।" };
const EMAIL_MSG: Record<Locale, string> = { en: "That email address does not look right.", ne: "इमेल ठेगाना मिलेन।", hi: "ईमेल पता सही नहीं लगता।" };
const REQUIRED_MSG: Record<Locale, string> = { en: "Please fill in your name and a short message.", ne: "कृपया नाम र छोटो सन्देश लेख्नुहोस्।", hi: "कृपया अपना नाम और छोटा संदेश लिखें।" };
const CONSENT_NOTE: Record<Locale, string> = { en: "Your details go to this vendor only. See our", ne: "तपाईँको विवरण यो विक्रेतालाई मात्र जान्छ। हेर्नुहोस्:", hi: "आपका विवरण केवल इस विक्रेता को जाता है। देखें:" };

/** words and figures another part of the page puts into the form; a new `n` replaces them again */
export type EnquiryPrefill = { n: number; message: string; eventDate: string; guests: number };

export function EnquiryForm({ lang, vendorSlug, vendorName, prefill }: { lang: Locale; vendorSlug: string; vendorName: string; prefill?: EnquiryPrefill }) {
  const t = vendorText(lang);
  const acc = useAccount();
  const [sent, setSent] = useState(false);
  // false when the listing has no owner account (the built-in sample businesses): the enquiry is kept but reaches nobody
  const [delivered, setDelivered] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isClient = acc?.role === "client" && acc.source === "api";

  const [invalid, setInvalid] = useState<Record<string, boolean>>({});

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return; // no double submission
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name") ?? "").trim();
    const phone = String(f.get("phone") ?? "").trim();
    const email = String(f.get("email") ?? "").trim();
    const message = String(f.get("message") ?? "").trim();
    // the same rules the server applies, checked here first so the visitor sees which field to fix
    const bad = { name: name.length < 2, phone: !!phone && !PHONE.test(phone), email: !!email && !EMAIL.test(email), message: message.length < 5, contact: !phone && !email };
    setInvalid(bad);
    if (bad.contact) return setError(t.enqNeedContact);
    if (bad.name || bad.phone || bad.email || bad.message) return setError(bad.phone ? PHONE_MSG[lang] : bad.email ? EMAIL_MSG[lang] : REQUIRED_MSG[lang]);
    const guests = Number(f.get("guests")) || undefined;
    setBusy(true);
    setError("");
    try {
      const r = await publicApi.sendEnquiry({
        vendorSlug,
        name,
        phone: phone || undefined,
        email: email || undefined,
        eventDate: String(f.get("eventDate") ?? "") || undefined,
        guests,
        message,
        website: String(f.get("website") ?? ""),
      });
      track("generate_lead", { form: "vendor_enquiry" });
      setDelivered(r.delivered !== false);
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError && !err.offline ? err.message : t.enqFailed);
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <div role="status" className="enq-done">
        <h3>{delivered ? t.enqSent : t.enqSampleTitle}</h3>
        <p>{delivered ? t.enqSentBody : t.enqSampleBody}</p>
        {isClient ? (
          <Link className="lg-btn lg-btn--white" to={`/${lang}/dashboard/client?tab=myEnquiries`}>
            {t.enqOpenDash}
          </Link>
        ) : (
          <p className="enq-hint">{t.enqAsGuest}</p>
        )}
        <button type="button" className="lg-btn lg-btn--ghost-light" onClick={() => setSent(false)}>
          {t.enqAnother}
        </button>
      </div>
    );

  return (
    <form className="enq-form" onSubmit={submit} noValidate aria-label={vendorName}>
      {/* honeypot: hidden from people and screen readers; a bot that fills it is silently ignored by the server */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label>
          Website
          <input name="website" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
        </label>
      </div>
      <label>
        <span>{t.enqName}</span>
        <input name="name" required minLength={2} maxLength={80} autoComplete="name" defaultValue={acc?.name ?? ""} aria-invalid={invalid.name || undefined} />
      </label>
      <div className="enq-two">
        <label>
          <span>{t.enqPhone}</span>
          <input name="phone" type="tel" maxLength={20} autoComplete="tel" defaultValue={acc?.phone ?? ""} aria-invalid={invalid.phone || invalid.contact || undefined} />
        </label>
        <label>
          <span>{t.enqEmail}</span>
          <input name="email" type="email" maxLength={120} autoComplete="email" defaultValue={acc?.email ?? ""} aria-invalid={invalid.email || invalid.contact || undefined} />
        </label>
      </div>
      <div className="enq-two">
        <label>
          <span>{t.enqDate}</span>
          <input key={prefill?.n} name="eventDate" type="date" defaultValue={prefill?.eventDate} />
        </label>
        <label>
          <span>{t.enqGuests}</span>
          <input key={prefill?.n} name="guests" type="number" min={1} max={19999} inputMode="numeric" defaultValue={prefill?.guests || ""} />
        </label>
      </div>
      <label>
        <span>{t.enqMessage}</span>
        <textarea key={prefill?.n} defaultValue={prefill?.message} name="message" required minLength={5} maxLength={1500} rows={4} placeholder={t.enqMessageHint} aria-invalid={invalid.message || undefined} />
      </label>
      <p className="enq-hint">
        {CONSENT_NOTE[lang]}{" "}
        <Link to={`/${lang}/privacy-policy`} className="underline underline-offset-2">
          {LEGAL_META["privacy-policy"][lang].title}
        </Link>
        .
      </p>
      {error && (
        <p role="alert" className="enq-error">
          {error}
        </p>
      )}
      <button type="submit" className="lg-btn lg-btn--white" disabled={busy}>
        {busy ? t.enqSending : t.enqSend}
      </button>
    </form>
  );
}
