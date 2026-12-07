/**
 * The three hero scenes of the royal templates, built as components so the template and its gallery preview are the same
 * thing at different sizes (everything scales with container units, not the viewport): the palace doors, the pair of peacocks
 * and the bansuri night.
 */
import type { CSSProperties } from "react";
import type { WeddingData } from "@/data/weddingData";
import { Bansuri, BansuriMusic } from "./Bansuri";
import { Mandala } from "./Mandala";
import { Peacock, PeacockFeather } from "./Peacock";
import "@/styles/stationery-royal.css";

/** The arched palace gate. Closed: two carved doors that together show one mandala. Open: they swing inward and the light behind shows the invitation. */
export function MandalaArch({ data, open, onOpen, label = "दरबार के द्वार खोलें" }: { data: WeddingData; open: boolean; onOpen?: () => void; label?: string }) {
  return (
    <div className="ro-arch" data-open={open ? "" : undefined}>
      <div className="ro-arch-frame">
        <div className="ro-arch-light" />
        <div className="ro-arch-inner">
          <Mandala className="ro-arch-mandala ro-spin-cw" part="outer" fillAlpha={0.08} />
          <Mandala className="ro-arch-mandala ro-spin-ccw" part="inner" fillAlpha={0.08} />
          <div className="ro-arch-copy">
            <p className="ro-arch-inv st-deva-display">{data.invocation}</p>
            <p className="ro-arch-title st-deva-display">{data.heading}</p>
            <p className="ro-arch-name st-deva-display">{data.groom.shortName}</p>
            <p className="ro-arch-conn st-deva-text">संग</p>
            <p className="ro-arch-name st-deva-display">{data.bride.shortName}</p>
          </div>
        </div>
        <div className="ro-door ro-door-l">
          <Mandala className="ro-door-mandala" fillAlpha={0.14} />
          <i className="ro-door-studs" />
        </div>
        <div className="ro-door ro-door-r">
          <Mandala className="ro-door-mandala" fillAlpha={0.14} />
          <i className="ro-door-studs" />
        </div>
        {onOpen && <button type="button" className="ro-arch-hit" onClick={onOpen} disabled={open} aria-label={label} />}
      </div>
    </div>
  );
}

/** Two peacocks facing each other across a royal sheet; their tails fan open when `open` is set. */
export function PeacockPair({ data, open }: { data: WeddingData; open: boolean }) {
  return (
    <div className="ro-pkp" data-open={open ? "" : undefined}>
      <Peacock className="ro-pkp-bird" open={open} />
      <div className="ro-pkp-card">
        <p className="st-deva-display ro-pkp-inv">{data.invocation}</p>
        <p className="st-deva-display ro-pkp-title">{data.heading}</p>
        <p className="st-deva-display ro-pkp-names">
          {data.groom.shortName} संग {data.bride.shortName}
        </p>
      </div>
      <Peacock className="ro-pkp-bird" open={open} flip />
    </div>
  );
}

/** A night with a moon, a slowly turning lotus mandala, two hanging peacock feathers and the flute with its notes. */
export function BansuriScene({ playing, size }: { playing: boolean; /** the flute's width in px in a small preview; omit to fill its container */ size?: number }) {
  return (
    <div className="bs-scene" data-playing={playing ? "" : undefined} style={size ? ({ ["--bw" as string]: `${size}px` } as CSSProperties) : undefined}>
      <div className="bs-mandala" aria-hidden="true">
        <Mandala className="ro-spin-cw" part="outer" fillAlpha={0.07} />
        <Mandala className="ro-spin-ccw" part="inner" fillAlpha={0.07} />
      </div>
      <span className="bs-moon" aria-hidden="true" />
      <PeacockFeather className="bs-feather bs-feather-l" />
      <PeacockFeather className="bs-feather bs-feather-r" />
      <div className="bs-flute-wrap">
        <Bansuri />
        <BansuriMusic />
      </div>
    </div>
  );
}
