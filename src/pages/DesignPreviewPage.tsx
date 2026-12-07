import { useParams } from "react-router-dom";
import { fmt, getDict } from "@/i18n";
import { getTemplateDemo } from "@/data/templateDemos";
import { getInvitation } from "@/lib/repo/invites";
import { isInviteDesign, type Locale } from "@/lib/types";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { InvitationView } from "@/components/invite/InvitationView";
import { NotFoundPage } from "./NotFoundPage";

/** Plays each design's bespoke demo wedding dataset (merged with any saved Client Studio edits). */
export function DesignPreviewPage({ lang }: { lang: Locale }) {
  const { design } = useParams();
  const validDesign = design !== undefined && isInviteDesign(design);
  const d = getDict(lang);

  useDocumentMeta({
    title: validDesign ? fmt(d.invitations.previewing, { name: d.invitations.designs[design].name }, lang) : undefined,
    description: validDesign ? d.invitations.designs[design].blurb : undefined,
  });

  const targetSlug = validDesign ? getTemplateDemo(design).slug : "";
  const loaded = useAsyncData(
    () => (validDesign ? getInvitation(targetSlug) : Promise.resolve(null)),
    [design, targetSlug],
  );

  if (!validDesign) return <NotFoundPage />;
  if (loaded.status === "loading") return <div className="p-8 text-center text-muted">…</div>;
  if (loaded.status === "error") return <div className="p-8 text-center text-vermilion">{loaded.error.message}</div>;
  if (!loaded.data) return <NotFoundPage />;

  return <InvitationView key={`${design}-${loaded.data.slug}`} inv={loaded.data} lang={lang} design={design} preview />;
}
