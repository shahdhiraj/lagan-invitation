/** The pieces of the Royal Parchment Scroll. The artwork is the supplied picture, cut into layers (see public/assets/royal-parchment-scroll/README.md). */
import { Fragment, type CSSProperties, type ElementType, type ReactNode } from "react";
import { NepalCountdown } from "../nepal/parts";
import type { NepalView } from "../nepal/view";

export const ART = "/assets/royal-parchment-scroll";

/** the golden roller with its two ends (the upper one carries the hanging tassels; the lower one is the same artwork, the picture's own) */
export function GoldenScrollRoller({ position }: { position: "top" | "bottom" }) {
  return <img className={`rps-roller rps-roller-${position}`} src={`${ART}/roller-${position}.webp`} alt="" width={736} height={position === "top" ? 110 : 106} decoding="async" draggable={false} />;
}

/** a tassel hanging from the end of the upper roller: it swings, damped, when the scroll opens or closes */
export function HangingTassel({ side }: { side: "left" | "right" }) {
  return <img className={`rps-tassel rps-tassel-${side}`} data-tassel={side} src={`${ART}/tassel-${side}.webp`} alt="" width={48} height={198} decoding="async" draggable={false} />;
}

/** the paper itself and the golden edges, as separate layers that drift at their own speed */
export function ParchmentSurface({ children }: { children: ReactNode }) {
  return (
    <div className="rps-sheet">
      <div className="rps-paper" data-par="0.28" data-par-amp="70" aria-hidden="true" />
      <div className="rps-edge rps-edge-l" data-par="0.55" data-par-amp="46" aria-hidden="true" />
      <div className="rps-edge rps-edge-r" data-par="0.55" data-par-amp="46" aria-hidden="true" />
      <div className="rps-shade" aria-hidden="true" />
      {children}
    </div>
  );
}

/** text revealed whole words at a time through a soft ink mask (a word is never split, so a conjunct or a matra is never broken) */
export function InkTextReveal({ as: Tag = "p", text, className, delay = 0, step = 0.045, opening }: { as?: ElementType; text: string; className?: string; delay?: number; step?: number; opening?: number }) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <Tag className={className} aria-label={text} data-rv={opening === undefined ? "ink" : undefined} data-op={opening} style={{ "--d": delay } as CSSProperties}>
      {words.map((w, i) => (
        <Fragment key={i}>
          <span className="rps-w" aria-hidden="true" style={{ "--wd": `${(delay + i * step).toFixed(3)}s` } as CSSProperties}>
            {w}
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}

/** a thin antique-gold rule with a small lozenge in the middle, drawn outward from the centre */
export function AntiqueGoldDivider({ delay = 0, opening, className = "" }: { delay?: number; opening?: number; className?: string }) {
  return (
    <div className={`rps-div ${className}`} data-rv={opening === undefined ? "draw" : undefined} data-op={opening} style={{ "--d": delay } as CSSProperties} aria-hidden="true">
      <i />
      <b />
      <i />
    </div>
  );
}

export function WeddingCountdown({ view }: { view: NepalView }) {
  return (
    <div className="rps-countdown">
      <p className="rps-small">{view.copy.countdownTitle}</p>
      <NepalCountdown view={view} />
    </div>
  );
}

/** the ceremonial timeline: one fine gold line that draws as the page scrolls, and a marker that lights as it reaches each ceremony */
export function CeremonyTimeline({ view }: { view: NepalView }) {
  return (
    <ol className="rps-timeline" data-grow-host aria-label={view.t.program}>
      <span className="rps-line" aria-hidden="true">
        <span data-grow />
      </span>
      {view.events.map((e, i) => (
        <li key={e.id} className="rps-event" data-rv="up" style={{ "--d": 0.05 } as CSSProperties}>
          <span className="rps-mark" aria-hidden="true" />
          <h3>{e.title}</h3>
          <p className="rps-event-date">{[e.date, e.weekday].filter(Boolean).join(" · ")}</p>
          {(e.time || e.place) && <p className="rps-event-time">{[e.time, e.place].filter(Boolean).join(" · ")}</p>}
          <span className="rps-event-no np-sr">{i + 1}</span>
        </li>
      ))}
    </ol>
  );
}

/** the end of the scroll: the closing words, then the actions (share, and closing the scroll again) */
export function RoyalScrollClosing({ view, onClose, onShare, shareNote }: { view: NepalView; onClose: () => void; onShare: () => void; shareNote: string }) {
  const c = view.copy;
  return (
    <section className="rps-scene rps-closing" aria-label={c.closingHeading}>
      <AntiqueGoldDivider />
      <p className="rps-eyebrow" data-rv="up">
        {c.closingHeading}
      </p>
      <p className="rps-closing-lines" data-rv="up" style={{ "--d": 0.12 } as CSSProperties}>
        {c.closingLines.map((l, i) => (
          <span key={i}>{l}</span>
        ))}
      </p>
      <p className="rps-closing-names" data-rv="gold" style={{ "--d": 0.2 } as CSSProperties}>
        {c.closingMonogram}
      </p>
      <p className="rps-closing-note" data-rv="up" style={{ "--d": 0.3 } as CSSProperties}>
        {c.closingNote}
      </p>
      <p className="rps-bless" data-rv="up" style={{ "--d": 0.4 } as CSSProperties}>
        {c.closingBless}
      </p>
      <div className="np-actions rps-closing-actions" data-rv="fade" style={{ "--d": 0.5 } as CSSProperties}>
        <button type="button" className="np-btn" onClick={onShare}>
          {view.t.share}
        </button>
        <button type="button" className="np-btn" onClick={onClose}>
          {view.t.closeInvitation}
        </button>
        <p className="np-note" role="status" aria-live="polite">
          {shareNote}
        </p>
      </div>
    </section>
  );
}

/** the closed scroll's invitation: the button and a hint, over the dark room. It disappears as the scroll opens. */
export function PhysicalScrollOpening({ view, onBegin, hidden }: { view: NepalView; onBegin: () => void; hidden: boolean }) {
  return (
    <div className="rps-gate" data-hidden={hidden ? "" : undefined} aria-hidden={hidden || undefined}>
      <button type="button" className="rps-open-btn" onClick={onBegin} tabIndex={hidden ? -1 : 0}>
        {view.t.openInvitation}
      </button>
      <p className="rps-gate-hint">{view.t.scrollToExplore}</p>
    </div>
  );
}
