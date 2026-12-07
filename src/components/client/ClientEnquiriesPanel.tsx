/** The couple's own enquiries: what they sent to which vendor, and where each one stands. */
import { Link } from "react-router-dom";
import { Gate, fmtDate, useLoad } from "../vendor/VendorPanels";
import { ClientQuotes } from "./ClientQuotes";
import { vendors } from "@/data/seed";
import { plannerText } from "@/i18n/planner";
import { quoteApi } from "@/lib/quoteApi";
import { vendorText } from "@/i18n/vendor";
import { clientApi } from "@/lib/vendorApi";
import type { Locale } from "@/lib/types";
import "@/styles/vendor.css";

export function ClientEnquiriesPanel({ lang }: { lang: Locale }) {
  const t = vendorText(lang);
  const [state, , reload] = useLoad(clientApi.enquiries);
  // loaded apart from the inquiries, so a failure here does not hide them
  const [quotes] = useLoad(quoteApi.clientList);
  const statusLabel: Record<string, string> = { new: t.new, replied: t.replied, booked: t.booked, closed: t.closed };
  return (
    <div className="vd">
      <p className="vd-sub">{t.myEnquiriesLede}</p>
      {quotes.status === "error" && !quotes.offline && <p className="lg-status" role="alert">{plannerText(lang).failed}</p>}
      <Gate state={state} t={t} retry={reload}>
        {(list) =>
          list.length === 0 ? (
            <div className="vd-empty vd-card">
              <p>{t.noMyEnquiries}</p>
              <Link className="lg-btn lg-btn--accent lg-btn--sm" to={`/${lang}/search`}>
                {t.findVendors}
              </Link>
            </div>
          ) : (
            <ul className="vd-list" style={{ maxHeight: "none" }}>
              {list.map((e) => {
                const known = vendors.find((v) => v.slug === e.vendor_slug);
                return (
                  <li key={e.id} className="vd-card vd-app">
                    <div className="vd-row-top">
                      <h3>
                        {t.sentTo}{" "}
                        <Link to={`/${lang}/v/${e.vendor_slug}`}>{known ? known.business_name_en : e.vendor_slug}</Link>
                      </h3>
                      <span className="vd-pill" data-s={e.status}>
                        {statusLabel[e.status] ?? e.status}
                      </span>
                    </div>
                    <p className="vd-sub">
                      {t.received} {fmtDate(e.created_at, lang)}
                      {e.event_date ? ` · ${t.event} ${fmtDate(e.event_date, lang)}` : ""}
                      {e.guests ? ` · ${t.guests} ${e.guests}` : ""}
                    </p>
                    <p className="vd-msg">{e.message}</p>
                    {quotes.status === "ready" && <ClientQuotes lang={lang} quotes={quotes.data.filter((q) => q.enquiryId === e.id)} />}
                  </li>
                );
              })}
            </ul>
          )
        }
      </Gate>
    </div>
  );
}
