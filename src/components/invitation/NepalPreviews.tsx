/**
 * Live previews of the two Nepali templates for the gallery: built from the same cut layers as the invitations (rollers, tassels,
 * paper, banner, musicians), never a screenshot. They show the Nepali demo preset unless the host has saved their own details.
 */
import { useState } from "react";
import type { WeddingData } from "@/data/weddingData";
import { buildNepalView } from "@/templates/nepal/view";
import "@/templates/nepal/previews.css";

function usePreviewOn(active?: boolean) {
  const [hover, setHover] = useState(false);
  if (active !== undefined) return { on: active, bind: {}, focusable: false };
  return { on: hover, bind: { onPointerEnter: () => setHover(true), onPointerLeave: () => setHover(false), onFocus: () => setHover(true), onBlur: () => setHover(false) }, focusable: true };
}

const S = "/assets/royal-parchment-scroll";
const N = "/assets/royal-narsingha";

export function RoyalParchmentScrollPreview({ data, active }: { data: WeddingData; active?: boolean }) {
  const { on, bind, focusable } = usePreviewOn(active);
  const v = buildNepalView(data, "ne");
  return (
    <div className="nps-scroll" data-on={on ? "" : undefined} {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to unroll the scroll" : undefined}>
      <div className="nps-s-top">
        <img src={`${S}/roller-top.webp`} alt="" width={736} height={110} loading="lazy" decoding="async" />
        <img className="nps-tas nps-tas-l" src={`${S}/tassel-left.webp`} alt="" width={48} height={198} loading="lazy" decoding="async" />
        <img className="nps-tas nps-tas-r" src={`${S}/tassel-right.webp`} alt="" width={48} height={198} loading="lazy" decoding="async" />
      </div>
      <div className="nps-s-sheet" lang="ne">
        <span className="nps-s-paper" aria-hidden="true" />
        <p className="a">{v.invocation}</p>
        <p className="b">{v.heading}</p>
        <p className="c">{v.groom.name}</p>
        <p className="d">{v.lang === "ne" ? "सङ्ग" : "with"}</p>
        <p className="c">{v.bride.name}</p>
        <p className="e">{v.dateBs}</p>
      </div>
      <img className="nps-s-bottom" src={`${S}/roller-bottom.webp`} alt="" width={736} height={106} loading="lazy" decoding="async" />
    </div>
  );
}

export function RoyalNarsinghaPreview({ data, active }: { data: WeddingData; active?: boolean }) {
  const { on, bind, focusable } = usePreviewOn(active);
  const v = buildNepalView(data, "ne");
  return (
    <div className="nps-ban" data-on={on ? "" : undefined} {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to hear the Narsingha" : undefined}>
      <img className="nps-b-top" src={`${N}/banner-top.webp`} alt="" width={568} height={236} loading="lazy" decoding="async" />
      <span className="nps-b-mid" aria-hidden="true" />
      <img className="nps-b-bot" src={`${N}/banner-bottom.webp`} alt="" width={540} height={372} loading="lazy" decoding="async" />
      <div className="nps-b-text" lang="ne">
        <p className="a">{v.introTitle}</p>
        <p className="b">{v.groom.name}</p>
        <p className="d">{v.lang === "ne" ? "र" : "&"}</p>
        <p className="b">{v.bride.name}</p>
        <p className="c">{v.heading}</p>
        <p className="e">{v.dateBs}</p>
      </div>
      <img className="nps-b-mus nps-b-mus-l" src={`${N}/musician-left.webp`} alt="" width={122} height={304} loading="lazy" decoding="async" />
      <img className="nps-b-mus nps-b-mus-r" src={`${N}/musician-right.webp`} alt="" width={132} height={304} loading="lazy" decoding="async" />
    </div>
  );
}

const H = "/assets/royal-heritage";

/** Royal Heritage Scroll and Royal Peacock Scroll: the leather room with a turning mandala, Ganesha, the engraved roller and the parchment (the peacock one adds the peacock) */
export function RoyalHeritagePreview({ slug, data, active }: { slug: "royal-heritage-scroll" | "royal-peacock-scroll"; data: WeddingData; active?: boolean }) {
  const { on, bind, focusable } = usePreviewOn(active);
  const v = buildNepalView(data, "ne");
  return (
    <div className="nps-rh" data-on={on ? "" : undefined} data-peacock={slug === "royal-peacock-scroll" ? "" : undefined} {...bind} tabIndex={focusable ? 0 : undefined} role={focusable ? "group" : undefined} aria-label={focusable ? "Hover to wake the mandala" : undefined}>
      <span className="nps-rh-mandala" aria-hidden="true" />
      <span className="nps-rh-mandala nps-rh-mandala-2" aria-hidden="true" />
      <img className="nps-rh-ganesh" src={`${H}/ganesh.webp`} alt="" width={186} height={134} loading="lazy" decoding="async" />
      <img className="nps-rh-roller" src={`${H}/roller-top.webp`} alt="" width={941} height={170} loading="lazy" decoding="async" />
      <div className="nps-rh-sheet" lang="ne">
        <p className="a">{v.heading}</p>
        <p className="b">{v.introTitle}</p>
        <p className="c">{v.groom.name}</p>
        <p className="c">{v.bride.name}</p>
        <p className="d">{v.dateBs}</p>
      </div>
      <img className="nps-rh-roller nps-rh-roller-b" src={`${H}/roller-top.webp`} alt="" width={941} height={170} loading="lazy" decoding="async" />
      {slug === "royal-peacock-scroll" && <img className="nps-rh-peacock" src={`${H}/peacock.webp`} alt="" width={641} height={522} loading="lazy" decoding="async" />}
    </div>
  );
}
