/** /wedding-planner/ai: Lagan AI for a signed-in couple. */
import { Link, useSearchParams } from "react-router-dom";
import { Assistant } from "@/components/planner/Assistant";
import { Loading } from "@/components/planner/ui";
import { getDict } from "@/i18n";
import { plannerText } from "@/i18n/planner";
import { useAccount, useAuthReady } from "@/lib/account";
import { weddingApi } from "@/lib/plannerApi";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";

function Signed({ lang, first }: { lang: Locale; first: string }) {
  const ws = useAsyncData(() => weddingApi.load().catch(() => null), []);
  if (ws.status === "loading") return <Loading lang={lang} />;
  return <Assistant lang={lang} first={first} wid={ws.status === "ready" ? ws.data?.wedding?.id : undefined} />;
}

export function PlannerAiPage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const acc = useAccount();
  const ready = useAuthReady();
  const [params] = useSearchParams();
  const first = (params.get("q") ?? "").slice(0, 500);
  useDocumentMeta({ title: `${t.aiTitle} · ${d.brand.name}`, description: t.aiLede, lang });

  return (
    <div className="lg-wrap lg-sec--tight max-w-4xl">
      <h1 className="lg-h1">{t.aiTitle}</h1>
      <p className="lg-lede mt-2 mb-5">{t.aiLede}</p>
      {acc?.source === "api" && acc.role === "client" ? (
        <Signed lang={lang} first={first} />
      ) : !acc && !ready ? (
        <Loading lang={lang} />
      ) : (
        <div className="lg-card lg-card--blush">
          <p>{t.aiSignIn}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {!acc && <Link className="lg-btn lg-btn--accent" to={`/${lang}/sign-in?next=${encodeURIComponent(`/${lang}/wedding-planner/ai${first ? `?q=${encodeURIComponent(first)}` : ""}`)}`}>{d.nav.signIn}</Link>}
            <Link className="lg-btn lg-btn--ghost" to={`/${lang}/wedding-planner/start`}>{t.startFree}</Link>
          </div>
        </div>
      )}
    </div>
  );
}
