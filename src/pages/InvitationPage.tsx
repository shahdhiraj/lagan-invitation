import { useParams } from "react-router-dom";
import { fmt, getDict } from "@/i18n";
import { pick } from "@/lib/format";
import { getInvitation } from "@/lib/repo/invites";
import { resolveDesign, type Locale } from "@/lib/types";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { InvitationView } from "@/components/invite/InvitationView";
import { NotFoundPage } from "./NotFoundPage";

export function InvitationPage({ lang }: { lang: Locale }) {
  const { slug } = useParams();
  const d = getDict(lang);

  const loaded = useAsyncData(() => (slug ? getInvitation(slug) : Promise.resolve(null)), [slug]);
  const inv = loaded.status === "ready" ? loaded.data : null;
  const vars = inv ? { one: pick(inv, "partner_one", lang), two: pick(inv, "partner_two", lang) } : null;

  useDocumentMeta({
    title: vars ? fmt(d.invite.metaTitle, vars, lang) : undefined,
    description: vars ? fmt(d.invite.metaDescription, vars, lang) : undefined,
  });

  if (loaded.status === "loading") return <div className="p-8 text-center text-muted">…</div>;
  if (loaded.status === "error") return <div className="p-8 text-center text-vermilion">{loaded.error.message}</div>;
  if (!inv) return <NotFoundPage />;

  return <InvitationView key={inv.slug} inv={inv} lang={lang} design={resolveDesign(inv.design)} />;
}
