/** The pieces of Royal Narsingha. The artwork is the supplied picture, cut into layers (see public/assets/royal-narsingha/README.md). */
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { NepalRsvp, NepalVenueActions, NepalWishes } from "../nepal/parts";
import type { WeddingData } from "@/data/weddingData";
import type { NepalView } from "../nepal/view";

export const ART = "/assets/royal-narsingha";
const d = (n: number) => ({ "--d": n }) as CSSProperties;

/** the golden rod from the picture: dim in the dark room at first, then it comes up out of the darkness */
export function CeremonialHangingRod() {
  return (
    <div className="rn-rod" aria-hidden="true">
      <img src={`${ART}/banner-top.webp`} alt="" width={604} height={236} decoding="async" draggable={false} />
    </div>
  );
}

/** the top of the cloth below the rod: the Ganesha emblem and the Sanskrit invocation that are already in the picture (never drawn twice) */
export function SacredGaneshReveal() {
  return (
    <div className="rn-ganesh" aria-hidden="true">
      <img src={`${ART}/banner-top.webp`} alt="" width={604} height={236} decoding="async" draggable={false} />
      <span className="rn-ganesh-light" />
    </div>
  );
}

/** a golden side border of the banner: a tile of the picture's own border, revealed downward as the page is read */
export function GoldenBannerBorder({ side }: { side: "left" | "right" }) {
  return <div className={`rn-border rn-border-${side}`} data-border data-par="0.5" data-par-amp="40" aria-hidden="true" />;
}

/** the cloth between the head and the pointed end: it grows to hold all the content (a tile of the picture's fabric, never stretched) */
export function ExtendableBannerFabric({ children }: { children: ReactNode }) {
  return (
    <div className="rn-cloth">
      <div className="rn-fab" data-par="0.3" data-par-amp="60" aria-hidden="true" />
      <GoldenBannerBorder side="left" />
      <GoldenBannerBorder side="right" />
      <div className="rn-grain" aria-hidden="true" />
      <div className="rn-content">{children}</div>
    </div>
  );
}

/** a heading in metallic gold: it rises through a mask that opens from the top, and one highlight crosses it */
export function GoldTypographyReveal({ as: Tag = "h2", children, className = "", delay = 0, opening }: { as?: "h1" | "h2" | "h3" | "p"; children: ReactNode; className?: string; delay?: number; opening?: number }) {
  return (
    <Tag className={`rn-gold ${className}`} data-rv={opening === undefined ? "gold" : undefined} data-op={opening} style={d(delay)}>
      <span>{children}</span>
    </Tag>
  );
}

/** warm ivory text, a whole word at a time (a word is never split, so no conjunct or matra breaks) */
export function Words({ text, className, delay = 0, step = 0.04 }: { text: string; className?: string; delay?: number; step?: number }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <p className={className} aria-label={text} data-rv="words">
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="rn-w" aria-hidden="true" style={{ "--wd": `${(delay + i * step).toFixed(3)}s` } as CSSProperties}>
            {w}
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </p>
  );
}

export function GoldRule({ delay = 0, className = "" }: { delay?: number; className?: string }) {
  return (
    <div className={`rn-rule ${className}`} data-rv="draw" style={d(delay)} aria-hidden="true">
      <i />
      <b />
      <i />
    </div>
  );
}

export function CeremonyTimeline({ view }: { view: NepalView }) {
  return (
    <ol className="rn-timeline" data-grow-host aria-label={view.t.program}>
      <span className="rn-tl-line" aria-hidden="true">
        <span data-grow />
      </span>
      {view.events.map((e) => (
        <li key={e.id} className="rn-event" data-rv="up">
          <span className="rn-mark" aria-hidden="true" />
          <h3>{e.title}</h3>
          <p className="rn-event-date">{[e.date, e.weekday].filter(Boolean).join(" · ")}</p>
          {(e.time || e.place) && <p className="rn-event-time">{[e.time, e.place].filter(Boolean).join(" · ")}</p>}
        </li>
      ))}
    </ol>
  );
}

/** the two ceremonial musicians of the picture, one on each side, drifting at their own speed; the pictures are never altered */
export function NarsinghaParallax({ view }: { view: NepalView }) {
  return (
    <section className="rn-scene rn-s-music" aria-label={view.copy.musicLines.join(" ")}>
      <img className="rn-mus rn-mus-l" data-rv="side" data-par="0.75" data-par-amp="60" src={`${ART}/musician-left.webp`} alt="" width={122} height={304} loading="lazy" decoding="async" draggable={false} />
      <img className="rn-mus rn-mus-r" data-rv="side" data-par="0.75" data-par-amp="60" src={`${ART}/musician-right.webp`} alt="" width={132} height={304} loading="lazy" decoding="async" draggable={false} />
      <GoldTypographyReveal as="p" className="rn-music-line">
        {view.copy.musicLines[0]}
      </GoldTypographyReveal>
      <GoldRule delay={0.1} />
      <GoldTypographyReveal as="p" className="rn-music-line rn-music-line-2" delay={0.15}>
        {view.copy.musicLines[1]}
      </GoldTypographyReveal>
    </section>
  );
}

export function NepaliRSVP({ view }: { view: NepalView }) {
  return (
    <section className="rn-scene rn-s-rsvp" aria-label={view.t.rsvp}>
      <GoldTypographyReveal className="rn-h2">{view.copy.rsvpTitle}</GoldTypographyReveal>
      <Words className="rn-note" text={view.copy.rsvpNote} delay={0.1} />
      <NepalRsvp view={view} />
      <NepalWishes view={view} />
    </section>
  );
}

export function VenueScene({ view, data, slug }: { view: NepalView; data: WeddingData; slug: string }) {
  return (
    <section className="rn-scene rn-s-venue" aria-label={view.t.venueHeading}>
      <GoldTypographyReveal className="rn-h2">{view.t.venueHeading}</GoldTypographyReveal>
      <GoldTypographyReveal as="p" className="rn-venue-name" delay={0.1}>
        {view.venue.name}
      </GoldTypographyReveal>
      <p className="rn-venue-addr" data-rv="up" style={d(0.15)}>
        {view.venue.address}
      </p>
      <p className="rn-venue-when" data-rv="up" style={d(0.22)}>
        <span>
          {view.t.date}: {view.venue.date}
        </span>
        <span>
          {view.t.time}: {view.venue.time}
        </span>
      </p>
      <div className="rn-actions" data-rv="fade" style={d(0.3)}>
        <NepalVenueActions view={view} data={data} slug={slug} />
      </div>
    </section>
  );
}

/** the pointed golden end of the banner (the picture's own, shown once, at the very end) with the closing words on it, and the two musicians in their final places */
export function RoyalBannerClosing({ view, onShare, onReplay, shareNote }: { view: NepalView; onShare: () => void; onReplay: () => void; shareNote: string }) {
  const c = view.copy;
  return (
    <div className="rn-foot">
      <img className="rn-foot-img" src={`${ART}/banner-bottom.webp`} alt="" width={560} height={372} loading="lazy" decoding="async" draggable={false} />
      <img className="rn-mus rn-mus-l rn-mus-final" data-rv="side" data-par="0.5" data-par-amp="24" src={`${ART}/musician-left.webp`} alt="" width={122} height={304} loading="lazy" decoding="async" draggable={false} />
      <img className="rn-mus rn-mus-r rn-mus-final" data-rv="side" data-par="0.5" data-par-amp="24" src={`${ART}/musician-right.webp`} alt="" width={132} height={304} loading="lazy" decoding="async" draggable={false} />
      <div className="rn-foot-text" data-rv="fade">
        <p className="rn-bless">{c.closingBless}</p>
        <div className="rn-foot-actions">
          <button type="button" className="np-btn" onClick={onShare}>
            {view.t.share}
          </button>
          <button type="button" className="np-btn" onClick={onReplay}>
            {view.t.replay}
          </button>
          <p className="np-note" role="status" aria-live="polite">
            {shareNote}
          </p>
        </div>
      </div>
    </div>
  );
}

export function ClosingWords({ view }: { view: NepalView }) {
  const c = view.copy;
  return (
    <section className="rn-scene rn-closing" aria-label={c.closingHeading}>
      <GoldRule />
      <p className="rn-eyebrow" data-rv="up">
        {c.closingHeading}
      </p>
      <p className="rn-closing-lines" data-rv="up" style={d(0.1)}>
        {c.closingLines.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </p>
      <GoldTypographyReveal as="p" className="rn-closing-names" delay={0.2}>
        {c.closingMonogram}
      </GoldTypographyReveal>
      <p className="rn-closing-note" data-rv="up" style={d(0.3)}>
        {c.closingNote}
      </p>
    </section>
  );
}

/** the closed banner's invitation: the button, over the dark room */
export function RoyalBannerOpening({ view, onBegin, hidden }: { view: NepalView; onBegin: () => void; hidden: boolean }) {
  return (
    <div className="rn-gate" data-hidden={hidden ? "" : undefined} aria-hidden={hidden || undefined}>
      <button type="button" className="rn-open-btn" onClick={onBegin} tabIndex={hidden ? -1 : 0}>
        {view.t.openInvitation}
      </button>
      <p className="rn-gate-hint">{view.t.scrollToExplore}</p>
    </div>
  );
}
