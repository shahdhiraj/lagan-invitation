import { useParams, useSearchParams } from "react-router-dom";
import type { Locale } from "@/lib/types";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { LuxeInvitation } from "@/components/luxe/LuxeInvitation";
import type { LuxeInvitation as Invitation } from "@/components/luxe/types";
import { NotFoundPage } from "./NotFoundPage";

// Every invitation is one JSON file in src/data/luxe/, found by its `slug`. (A hosted version would fetch it by slug.)
const FILES = import.meta.glob<Invitation>("/src/data/luxe/*.json", { eager: true, import: "default" });
const BY_SLUG = new Map(Object.values(FILES).map((inv) => [inv.slug, inv]));
const DEFAULT_SLUG = "mandir-sample";

/** The luxe renderer playing the invitation named in the URL (/:lang/luxe/:slug), or the sample. */
export function LuxePage({ lang }: { lang: Locale }) {
  const { slug = DEFAULT_SLUG } = useParams();
  const [params] = useSearchParams();
  const inv = BY_SLUG.get(slug);
  const luxeLang = lang === "ne" ? "ne" : "en";

  useDocumentMeta({
    title: inv ? `${inv.copy.title[luxeLang]} · ${inv.couple.partner1.name[luxeLang]} & ${inv.couple.partner2.name[luxeLang]}` : undefined,
    description: inv?.copy.invitationLine[luxeLang],
  });

  if (!inv) return <NotFoundPage />;
  return <LuxeInvitation key={inv.slug} inv={inv} initialLang={luxeLang} backHref={`/${lang}/invitations#designs`} cinematic={params.get("cinematic") === "1"} />;
}
