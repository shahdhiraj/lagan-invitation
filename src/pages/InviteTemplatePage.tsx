import { lazy, Suspense, useMemo, type ComponentType } from "react";
import { useLocation, useParams, useSearchParams } from "react-router-dom";
import { InvitationShell } from "@/components/invitation/InvitationShell";
import { readSharedFromHash, type WeddingData } from "@/data/weddingData";
import { useWeddingData } from "@/data/useWedding";
import { isTemplateSlug, templateBySlug, type TemplateSlug } from "@/data/templateRegistry";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { NotFoundPage } from "./NotFoundPage";

/** these templates draw their own controls, so the shell's header is left out */
const OWN_CONTROLS = new Set<string>(["love-letters", "royal-peacock-classic", "eternal-divine-love", "vrindavan-darshan", "melody-of-love", "sacred-manuscript", "seven-sacred-promises", "royal-parchment-scroll", "royal-narsingha", "royal-heritage-scroll", "royal-peacock-scroll"]);

type TemplateComponent = ComponentType<{ data: WeddingData }>;

// each template is its own chunk: a guest only downloads the one they open
const TEMPLATES: Record<TemplateSlug, React.LazyExoticComponent<TemplateComponent>> = {
  "love-letters": lazy(() => import("@/templates/LoveLettersTemplate").then((m) => ({ default: m.LoveLettersTemplate }))),
  "private-invitation": lazy(() => import("@/templates/PrivateInvitationTemplate").then((m) => ({ default: m.PrivateInvitationTemplate }))),
  "royal-typewriter": lazy(() => import("@/templates/RoyalTypewriterTemplate").then((m) => ({ default: m.RoyalTypewriterTemplate }))),
  "heritage-scroll": lazy(() => import("@/templates/HeritageScrollTemplate").then((m) => ({ default: m.HeritageScrollTemplate }))),
  "royal-parchment": lazy(() => import("@/templates/RoyalParchmentTemplate").then((m) => ({ default: m.RoyalParchmentTemplate }))),
  "royal-mandala": lazy(() => import("@/templates/RoyalMandalaTemplate").then((m) => ({ default: m.RoyalMandalaTemplate }))),
  "peacock-palace": lazy(() => import("@/templates/PeacockPalaceTemplate").then((m) => ({ default: m.PeacockPalaceTemplate }))),
  "royal-peacock-classic": lazy(() => import("@/templates/royalPeacock/RoyalPeacockClassicTemplate").then((m) => ({ default: m.RoyalPeacockClassicTemplate }))),
  "eternal-divine-love": lazy(() => import("@/templates/radhaKrishna/EternalDivineLoveTemplate").then((m) => ({ default: m.EternalDivineLoveTemplate }))),
  "vrindavan-darshan": lazy(() => import("@/templates/radhaKrishna/VrindavanDarshanTemplate").then((m) => ({ default: m.VrindavanDarshanTemplate }))),
  "melody-of-love": lazy(() => import("@/templates/radhaKrishna/MelodyOfLoveTemplate").then((m) => ({ default: m.MelodyOfLoveTemplate }))),
  "sacred-manuscript": lazy(() => import("@/templates/radhaKrishna/SacredManuscriptTemplate").then((m) => ({ default: m.SacredManuscriptTemplate }))),
  "seven-sacred-promises": lazy(() => import("@/templates/radhaKrishna/SevenSacredPromisesTemplate").then((m) => ({ default: m.SevenSacredPromisesTemplate }))),
  "royal-parchment-scroll": lazy(() => import("@/templates/royalParchmentScroll/RoyalParchmentScrollTemplate").then((m) => ({ default: m.RoyalParchmentScrollTemplate }))),
  "royal-narsingha": lazy(() => import("@/templates/royalNarsingha/RoyalNarsinghaTemplate").then((m) => ({ default: m.RoyalNarsinghaTemplate }))),
  "royal-heritage-scroll": lazy(() => import("@/templates/royalHeritage/RoyalHeritageScrollTemplate").then((m) => ({ default: m.RoyalHeritageScrollTemplate }))),
  "royal-peacock-scroll": lazy(() => import("@/templates/royalHeritage/RoyalPeacockScrollTemplate").then((m) => ({ default: m.RoyalPeacockScrollTemplate }))),
  "bansuri-raag": lazy(() => import("@/templates/BansuriRaagTemplate").then((m) => ({ default: m.BansuriRaagTemplate }))),
};

/**
 * /invite/<template>: one invitation, read from the stored wedding data (or from a shared link's `#d=` data). Visiting a
 * template never writes anything: the data is the same whichever template shows it.
 */
export function InviteTemplatePage() {
  const { template } = useParams();
  const { hash } = useLocation();
  const [params] = useSearchParams();
  const shared = useMemo(() => readSharedFromHash(hash), [hash]);
  // the host's saved details, else the demonstration wedding of the page language (the Nepali templates read their own Nepali preset)
  const wedding = useWeddingData(template);
  const data = shared ?? wedding;
  const valid = isTemplateSlug(template);
  const info = valid ? templateBySlug(template) : null;

  useDocumentMeta({
    title: info ? `${data.heading} · ${data.groom.shortName} ${data.nepal ? "र" : "एवं"} ${data.bride.shortName}` : undefined,
    description: info ? `${data.introTitle}: ${data.groom.shortName} ${data.nepal ? "र" : "एवं"} ${data.bride.shortName} ${data.nepal ? "को शुभ विवाहको निमन्त्रणा" : "के शुभ विवाह का निमंत्रण"}` : undefined,
  });

  if (!valid) return <NotFoundPage />;
  const Template = TEMPLATES[template];
  return (
    <InvitationShell key={template} slug={template} data={data} embed={params.get("embed") === "1"} chrome={!OWN_CONTROLS.has(template)}>
      <Suspense fallback={<div className="st-loading" role="status" aria-label="खुल रहा है" />}>
        <Template data={data} />
      </Suspense>
    </InvitationShell>
  );
}
