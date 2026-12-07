/**
 * Live previews of the five stationery templates, built from the same components as the invitations themselves (the
 * envelope, the wax, the paper, the typewriter photograph), so nothing is a screenshot. Each one animates on hover or focus,
 * or when `active` is passed (a card that owns the pointer state, like the ones on the invitations page).
 */
import { useEffect, useState, type ReactNode } from "react";
import { ParchmentScroll } from "../materials/ParchmentScroll";
import { PhysicalEnvelope } from "../materials/PhysicalEnvelope";
import { RealisticPaper } from "../materials/RealisticPaper";
import { WaxSeal } from "../materials/WaxSeal";
import { SOURCES } from "../motion/motionConfig";
import { TypewriterReveal } from "../motion/reveals";
import { BansuriScene, MandalaArch, PeacockPair } from "../ornaments/scenes";
import { ScarletEnvelope } from "@/templates/scarlet/ScarletEnvelope";
import { InvitationCardFace } from "@/templates/scarlet/ScarletSections";
import type { TemplateSlug } from "@/data/templateRegistry";
import type { WeddingData } from "@/data/weddingData";
import "@/templates/scarlet/scarlet.css";
import "@/styles/stationery.css";
import "@/styles/stationery-royal.css";
import "@/templates/royalPeacock/royalPeacock.css";
import { RP_IMAGES, firstNames } from "@/templates/royalPeacock/config";
import { ARTWORK, SPECS } from "@/templates/radhaKrishna/config";
import "@/templates/radhaKrishna/radhaKrishna.css";
import { nepalPresetFor } from "@/data/nepal/presets";
import { RoyalHeritagePreview, RoyalNarsinghaPreview, RoyalParchmentScrollPreview } from "./NepalPreviews";

/** Hover/focus state of a preview, unless a parent drives it with `active`. */
function usePreviewState(active?: boolean, interactive = true) {
  const [hover, setHover] = useState(false);
  if (active !== undefined) return { on: active, bind: {}, focusable: false };
  return {
    on: hover,
    bind: { onPointerEnter: () => setHover(true), onPointerLeave: () => setHover(false), onFocus: () => setHover(true), onBlur: () => setHover(false) },
    focusable: interactive,
  };
}
type P = { data: WeddingData; active?: boolean };

/** Scarlet Love Letters: the real envelope (flap, lace, folds, seal) opening on its card. */
function ScarletPreview({ data, active }: P) {
  const { on, bind, focusable } = usePreviewState(active);
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="sc-pre" {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to open the envelope" : undefined}>
      <ScarletEnvelope
        phase={on ? "opening" : "closing"}
        onOpened={() => {}}
        onClosed={() => {}}
        onReveal={setRevealed}
        onActivate={() => {}}
        ariaLabel="preview"
        seal={<WaxSeal initials={data.sealInitials} monogram="gold" size="var(--seal)" reactive={false} />}
        card={<InvitationCardFace data={data} revealed={revealed} />}
      />
    </div>
  );
}

function IvoryEnvelopePreview({ data, active }: P) {
  const { on, bind, focusable } = usePreviewState(active);
  return (
    <div className="st-pre-env" data-variant="ivory" {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to open the envelope" : undefined}>
      <PhysicalEnvelope
        open={on}
        onToggle={() => {}}
        variant="ivory"
        ariaLabel="preview"
        sink={0.08}
        restHeight={0.8}
        seal={<WaxSeal initials={data.sealInitials} tone="gold" size="var(--seal)" reactive={false} seed={9} />}
        rise={(b) => b.height * 0.5}
        letter={
          <RealisticPaper tone="ivory" className="st-pre-letter">
            <p className="st-deva-display st-pre-letter-1">{data.invocation}</p>
            <p className="st-deva-display st-pre-letter-2">{data.heading}</p>
            <p className="st-deva-text st-pre-letter-3">
              {data.groom.shortName} संग {data.bride.shortName}
            </p>
          </RealisticPaper>
        }
      />
    </div>
  );
}

function TypewriterPreview({ data, active }: P) {
  const { on, bind, focusable } = usePreviewState(active);
  return (
    <div className="st-pre-tw" {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to type" : undefined}>
      <div className="st-pre-tw-machine">
        <img src={SOURCES.typewriter} alt="" width={1700} height={1220} loading="lazy" decoding="async" />
        <div className="st-pre-tw-window">
          <RealisticPaper tone="cream" className="st-pre-tw-paper" shadow={0.3}>
            <TypewriterReveal key={on ? "t" : "s"} as="p" className="st-deva-text" text={`${data.invocation} ${data.introTitle}`} instant={!on} speed={46} />
          </RealisticPaper>
        </div>
      </div>
    </div>
  );
}

function ScrollPreview({ data, active }: P) {
  const { on, bind, focusable } = usePreviewState(active);
  return (
    <div className="st-pre-scroll" {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to unseal the scroll" : undefined}>
      <div className="st-pre-scroll-inner">
        <ParchmentScroll open={on} onToggle={() => {}} ariaLabel="preview" restHeight={0.46} seal={<WaxSeal initials={data.sealInitials} tone="gold" size="var(--hs-seal)" reactive={false} seed={5} />}>
          <div className="st-doc st-hs-doc">
            <p className="st-invocation st-deva-display">{data.invocation}</p>
            <p className="st-title st-deva-display">{data.heading}</p>
            <p className="st-intro-line st-deva-text">
              {data.groom.shortName} संग {data.bride.shortName}
            </p>
          </div>
        </ParchmentScroll>
      </div>
    </div>
  );
}

function PaperStackPreview({ data, active }: P) {
  const { on, bind, focusable } = usePreviewState(active);
  return (
    <div className="st-pre-stack" data-on={on ? "" : undefined} {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to shift the papers" : undefined}>
      <RealisticPaper tone="cream" torn rotate={-2.2} className="st-pre-sheet st-pre-sheet-3" shadow={1}>
        <p className="st-deva-text">{data.introTitle}</p>
      </RealisticPaper>
      <RealisticPaper tone="parchment" torn rotate={1.6} className="st-pre-sheet st-pre-sheet-2" shadow={1}>
        <p className="st-deva-display">{data.groom.shortName} संग {data.bride.shortName}</p>
      </RealisticPaper>
      <RealisticPaper tone="parchment" torn rotate={-0.8} className="st-pre-sheet st-pre-sheet-1" shadow={1.1}>
        <p className="st-deva-display st-pre-sheet-kicker">एक पावन बंधन</p>
        <p className="st-deva-display st-pre-sheet-title">{data.heading}</p>
      </RealisticPaper>
    </div>
  );
}

/**
 * Royal Peacock Wedding: the thumbnail is the parchment picture itself; on hover it dissolves to the Ganesh opening picture and
 * a very slow push-in runs, the same two pictures the invitation uses. Nothing else is drawn.
 */
function RoyalPeacockPreview({ active }: P) {
  const { on, bind, focusable } = usePreviewState(active);
  return (
    <div className="rp-prev" data-on={on ? "" : undefined} {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to see the Ganesh Ji opening" : undefined}>
      <img className="rp-img rp-img-bg" src={RP_IMAGES.background.webp} alt="" width={1672} height={941} loading="lazy" decoding="async" />
      <img className="rp-img rp-img-ganesh" data-on={on ? "" : undefined} src={RP_IMAGES.ganesh.webp} alt="" width={1672} height={941} loading="lazy" decoding="async" />
    </div>
  );
}

/**
 * The five Radha-Krishna templates: the same artwork, each with its own opening line and its own way of moving when hovered or
 * selected. Only the active preview runs anything (the seven-dot counter is an interval that exists only while it is on).
 */
type RkId = "eternal-divine-love" | "vrindavan-darshan" | "melody-of-love" | "sacred-manuscript" | "seven-sacred-promises";
function RadhaKrishnaPreview({ id, data, active }: P & { id: RkId }) {
  const { on, bind, focusable } = usePreviewState(active);
  const [dot, setDot] = useState(0);
  useEffect(() => {
    if (!on || id !== "seven-sacred-promises") return;
    const t = window.setInterval(() => setDot((d) => (d + 1) % 7), 800);
    return () => window.clearInterval(t);
  }, [on, id]);
  const names = firstNames(data);
  const copy: Record<RkId, [string[], string[]]> = {
    "eternal-divine-love": [["प्रेम और विश्वास का पावन बंधन", names], [data.introTitle, data.salutation]],
    "vrindavan-darshan": [["राधे राधे", "प्रेम और समर्पण का पावन उत्सव"], [data.invocation, ""]],
    "melody-of-love": [["प्रेम की बाँसुरी", "दो हृदय, एक पावन बंधन"], [names, ""]],
    "sacred-manuscript": [["पावन विवाह पत्रिका", data.introTitle], ["01", "वर एवं वधू"]],
    "seven-sacred-promises": [["मंगल आरंभ", data.invocation], ["पावन बंधन", names]],
  };
  const [a, b] = copy[id];
  return (
    <div className="rk-prev" data-id={id} data-art={SPECS[id].art} data-on={on ? "" : undefined} {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to preview" : undefined}>
      <img src={ARTWORK[SPECS[id].art].webp} alt="" width={1672} height={941} loading="lazy" decoding="async" />
      <div className="rk-prev-text" lang="hi">
        <div className="rk-prev-a">
          <span className="t1">{a[0]}</span>
          <span className="t2">{a[1]}</span>
        </div>
        <div className="rk-prev-b">
          <span className="t1">{b[0]}</span>
          <span className="t2">{b[1]}</span>
        </div>
      </div>
      {id === "seven-sacred-promises" && (
        <div className="rk-prev-dots" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => (
            <i key={i} data-on={on ? (i <= dot ? "" : undefined) : i === 0 ? "" : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}

/** Royal Mandala Durbar: the palace gate; its doors swing open on hover. */
function MandalaPreview({ data, active }: P) {
  const { on, bind, focusable } = usePreviewState(active);
  return (
    <div className="ro-pre" {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to open the gate" : undefined}>
      <MandalaArch data={data} open={on} />
    </div>
  );
}

/** Peacock Palace: two peacocks across a royal sheet; their tails fan open on hover (and a little at rest). */
function PeacockPreview({ data, active }: P) {
  const { on, bind, focusable } = usePreviewState(active);
  return (
    <div className="ro-pre" {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to fan the tails" : undefined}>
      <PeacockPair data={data} open={on} />
    </div>
  );
}

/** Bansuri Raag: the flute under the moon; the notes rise on hover. (A preview never plays sound.) */
function BansuriPreview({ active }: P) {
  const { on, bind, focusable } = usePreviewState(active);
  return (
    <div className="ro-pre" {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to hear the notes rise" : undefined}>
      <BansuriScene playing={on} />
    </div>
  );
}

export function TemplatePreview({ slug, data, active }: { slug: TemplateSlug; data: WeddingData; active?: boolean }): ReactNode {
  switch (slug) {
    case "eternal-divine-love":
    case "vrindavan-darshan":
    case "melody-of-love":
    case "sacred-manuscript":
    case "seven-sacred-promises":
      return <RadhaKrishnaPreview id={slug} data={data} active={active} />;
    case "royal-parchment-scroll":
      return <RoyalParchmentScrollPreview data={data.nepal ? data : nepalPresetFor(slug)!} active={active} />;
    case "royal-narsingha":
      return <RoyalNarsinghaPreview data={data.nepal ? data : nepalPresetFor(slug)!} active={active} />;
    case "royal-heritage-scroll":
    case "royal-peacock-scroll":
      return <RoyalHeritagePreview slug={slug} data={data.nepal ? data : nepalPresetFor(slug)!} active={active} />;
    case "royal-peacock-classic":
      return <RoyalPeacockPreview data={data} active={active} />;
    case "royal-mandala":
      return <MandalaPreview data={data} active={active} />;
    case "peacock-palace":
      return <PeacockPreview data={data} active={active} />;
    case "bansuri-raag":
      return <BansuriPreview data={data} active={active} />;
    case "love-letters":
      return <ScarletPreview data={data} active={active} />;
    case "private-invitation":
      return <IvoryEnvelopePreview data={data} active={active} />;
    case "royal-typewriter":
      return <TypewriterPreview data={data} active={active} />;
    case "heritage-scroll":
      return <ScrollPreview data={data} active={active} />;
    case "royal-parchment":
      return <PaperStackPreview data={data} active={active} />;
  }
}
