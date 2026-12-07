import { Link } from "react-router-dom";
import { INVITE_ONLY } from "@/i18n/invitationOnly";
import { MARKETPLACE_ENABLED } from "@/lib/features";

// Kept trilingual because a 404 may happen outside a valid /:lang prefix.
export function NotFoundPage() {
  return (
    <div className="lg-wrap lg-sec mx-auto max-w-xl text-center">
      <h1 className="lg-h1">Page not found · पृष्ठ भेटिएन · पृष्ठ नहीं मिला</h1>
      <p className="lg-lede mx-auto mt-4">{MARKETPLACE_ENABLED ? "That page doesn't exist or the vendor is no longer listed." : INVITE_ONLY.en.notFound}</p>
      <p className="lg-lede mx-auto mt-1" lang="ne">{MARKETPLACE_ENABLED ? "यो पृष्ठ छैन वा सेवा प्रदायक अब सूचीमा छैन।" : INVITE_ONLY.ne.notFound}</p>
      <p className="lg-lede mx-auto mt-1" lang="hi">{MARKETPLACE_ENABLED ? "यह पृष्ठ मौजूद नहीं है या विक्रेता अब सूची में नहीं है।" : INVITE_ONLY.hi.notFound}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to="/en" className="lg-btn lg-btn--accent">Home</Link>
        <Link to="/ne" className="lg-btn lg-btn--ghost" lang="ne">गृहपृष्ठ</Link>
        <Link to="/hi" className="lg-btn lg-btn--ghost" lang="hi">होम</Link>
      </div>
    </div>
  );
}
