import { Link } from "react-router-dom";
import { getDict } from "@/i18n";
import type { Locale } from "@/lib/types";

export function StubPage({ lang, body }: { lang: Locale; body: string }) {
  const d = getDict(lang);
  return (
    <div className="lg-wrap lg-sec mx-auto max-w-xl text-center">
      <h1 className="lg-h1">{d.stub.title}</h1>
      <p className="lg-lede mx-auto mt-4">{body}</p>
      <Link to={`/${lang}/search`} className="lg-btn lg-btn--accent mt-8">
        {d.stub.back}
      </Link>
    </div>
  );
}
