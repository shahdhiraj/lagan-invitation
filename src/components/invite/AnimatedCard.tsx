import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { useViewportReveal } from "./useRevealTrigger";

/** Traditional golden lotus ornament horizontal divider. */
export function LotusDivider({ className = "mx-auto w-36 text-trim" }: { className?: string }) {
  return (
    <svg viewBox="0 0 180 24" className={`inv-lotus ${className}`} fill="none" aria-hidden="true">
      <path d="M4 12 H70" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <path d="M110 12 H176" stroke="currentColor" strokeWidth="1" opacity="0.7" />
      <circle cx="70" cy="12" r="1.8" fill="currentColor" opacity="0.8" />
      <circle cx="110" cy="12" r="1.8" fill="currentColor" opacity="0.8" />
      <path d="M90 3 C93.5 8 93.5 14 90 19 C86.5 14 86.5 8 90 3 Z" fill="currentColor" />
      <path d="M90 18 C83 14 80 8 83 5 C86.5 7.5 88.5 12 90 18 Z" fill="currentColor" opacity="0.82" />
      <path d="M90 18 C97 14 100 8 97 5 C93.5 7.5 91.5 12 90 18 Z" fill="currentColor" opacity="0.82" />
      <path d="M90 18.5 C79 16.5 76 12 78.5 9.5 C82.5 11.5 86 15 90 18.5 Z" fill="currentColor" opacity="0.6" />
      <path d="M90 18.5 C101 16.5 104 12 101.5 9.5 C97.5 11.5 94 15 90 18.5 Z" fill="currentColor" opacity="0.6" />
    </svg>
  );
}

/** Corner filigree ornament for OrnateCard frames. */
function CornerFiligree({ pos }: { pos: "tl" | "tr" | "bl" | "br" }) {
  const flip: Record<typeof pos, string> = {
    tl: "",
    tr: "scale-x-[-1]",
    bl: "scale-y-[-1]",
    br: "scale-[-1]",
  };
  const posClass: Record<typeof pos, string> = {
    tl: "left-3 top-3",
    tr: "right-3 top-3",
    bl: "left-3 bottom-3",
    br: "right-3 bottom-3",
  };
  return (
    <svg
      viewBox="0 0 24 24"
      className={`inv-card-corner pointer-events-none absolute h-4 w-4 text-trim ${posClass[pos]} ${flip[pos]}`}
      fill="none"
      aria-hidden="true"
    >
      <path d="M2 16 V4 Q2 2 4 2 H16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M6 11 V6 H11" stroke="currentColor" strokeWidth="0.9" opacity="0.7" />
      <circle cx="4.5" cy="4.5" r="1.4" fill="currentColor" />
    </svg>
  );
}

/**
 * Animated section header: eyebrow + title rise cleanly on intersection while
 * the lotus divider expands horizontally from center.
 */
export function SectionHeading({
  id,
  kicker,
  title,
  subtitle,
  tone = "stage",
  className = "",
}: {
  id?: string;
  kicker?: string;
  title: string;
  subtitle?: string;
  tone?: "stage" | "surface";
  className?: string;
}) {
  const rootRef = useRef<HTMLElement>(null);

  useViewportReveal(rootRef, (el) => {
    const ctx = gsap.context(() => {
      const texts = el.querySelectorAll(".inv-hd-txt");
      const lotus = el.querySelector(".inv-lotus");
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          gsap.set([...texts, ...(lotus ? [lotus] : [])], { clearProps: "transform,opacity" });
        },
      });
      tl.fromTo(texts, { y: 20, opacity: 0.35 }, { y: 0, opacity: 1, duration: 0.65, stagger: 0.08 }, 0);
      if (lotus) {
        tl.fromTo(lotus, { scaleX: 0.25, opacity: 0.4 }, { scaleX: 1, opacity: 1, duration: 0.7, ease: "power2.out" }, 0.12);
      }
    }, el);
    return () => ctx.revert();
  });

  const titleColor = tone === "stage" ? "text-on-stage" : "text-brand";
  const subColor = tone === "stage" ? "text-on-stage/85" : "text-muted";
  const kickerColor = tone === "stage" ? "text-on-stage/90" : "text-trim-ink";

  return (
    <header ref={rootRef} className={`flex flex-col items-center gap-1.5 text-center ${className}`}>
      {kicker && (
        <p className={`inv-hd-txt text-xs font-medium uppercase tracking-[0.22em] ${kickerColor}`}>
          {kicker}
        </p>
      )}
      <h2 id={id} className={`inv-hd-txt font-display text-3xl sm:text-4xl lg:text-[44px] leading-tight ${titleColor}`}>
        {title}
      </h2>
      <LotusDivider className="mx-auto mt-1 w-36 text-trim" />
      {subtitle && (
        <p className={`inv-hd-txt mt-1.5 max-w-2xl text-[15px] sm:text-base leading-relaxed ${subColor}`}>
          {subtitle}
        </p>
      )}
    </header>
  );
}

/**
 * Ornate parchment card with 4 animated perimeter hairlines & filigree corners (Patra style).
 */
export function OrnateCard({
  children,
  paper = "",
  className = "",
  as = "div",
  ariaLabelledBy,
  id,
}: {
  children: ReactNode;
  paper?: string;
  className?: string;
  as?: "div" | "section" | "article";
  ariaLabelledBy?: string;
  id?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useViewportReveal(ref, (el) => {
    const ctx = gsap.context(() => {
      const hLines = el.querySelectorAll(".inv-ln-h");
      const vLines = el.querySelectorAll(".inv-ln-v");
      const corners = el.querySelectorAll(".inv-card-corner");

      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          gsap.set([el, ...hLines, ...vLines, ...corners], { clearProps: "transform,opacity" });
        },
      });

      tl.fromTo(el, { y: 26, opacity: 0.4 }, { y: 0, opacity: 1, duration: 0.7 }, 0)
        .fromTo(hLines, { scaleX: 0 }, { scaleX: 1, duration: 0.75, ease: "power2.inOut" }, 0.25)
        .fromTo(vLines, { scaleY: 0 }, { scaleY: 1, duration: 0.75, ease: "power2.inOut" }, 0.25)
        .fromTo(corners, { opacity: 0, scale: 0.7 }, { opacity: 1, scale: 1, duration: 0.4, ease: "power1.out" }, 0.8);
    }, el);
    return () => ctx.revert();
  });

  const Tag = as;

  return (
    <Tag
      ref={ref}
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={`inv-ornate-card relative overflow-hidden border border-trim/60 bg-surface shadow-[0_28px_55px_-30px_rgb(0_0_0/0.55)] ${paper} ${className}`}
    >
      <span className="inv-ln-h pointer-events-none absolute inset-x-2.5 top-2.5 h-px origin-left bg-trim/80" aria-hidden="true" />
      <span className="inv-ln-h pointer-events-none absolute inset-x-2.5 bottom-2.5 h-px origin-right bg-trim/80" aria-hidden="true" />
      <span className="inv-ln-v pointer-events-none absolute inset-y-2.5 left-2.5 w-px origin-bottom bg-trim/80" aria-hidden="true" />
      <span className="inv-ln-v pointer-events-none absolute inset-y-2.5 right-2.5 w-px origin-top bg-trim/80" aria-hidden="true" />

      <CornerFiligree pos="tl" />
      <CornerFiligree pos="tr" />
      <CornerFiligree pos="bl" />
      <CornerFiligree pos="br" />

      <div className="relative z-10">{children}</div>
    </Tag>
  );
}

/** Sunburst circular tick medallion enclosing the "तथा" / "&" connector in CouplePair. */
export function SunburstMedallion({ word }: { word: string }) {
  return (
    <div className="inv-medal relative grid h-24 w-24 shrink-0 place-items-center text-on-stage sm:h-28 sm:w-28" aria-hidden="true">
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full text-trim">
        <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.85" />
        <circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.85" />
        {Array.from({ length: 24 }, (_, i) => {
          const deg = i * 15;
          return (
            <line
              key={i}
              x1="50"
              y1="4"
              x2="50"
              y2="16"
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.75"
              transform={`rotate(${deg} 50 50)`}
            />
          );
        })}
      </svg>
      <span className="relative z-10 font-display text-lg font-semibold tracking-wider text-on-stage sm:text-xl">
        {word}
      </span>
    </div>
  );
}
