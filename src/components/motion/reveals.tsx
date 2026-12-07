/* eslint-disable react-refresh/only-export-components -- exports a hook or helper next to its components on purpose */
/**
 * The text reveal system. Every effect ends with the exact final text, sharp and in place: no duplicated glyph layers,
 * no ghost text. Hindi is only ever split at whole words or grapheme clusters (see segment.ts), never at code points.
 *
 *   TextReveal        a block fades up and goes from soft to sharp
 *   WordReveal        words rise one after another (the spaces stay in the text, outside the moving words)
 *   MaskReveal        each line slides up from behind a mask
 *   InkReveal         text emerges from the paper like ink soaking in (opacity and focus only)
 *   TypewriterReveal  grapheme clusters appear one by one; the layout never moves because all the text is already there
 *   GoldFoilReveal    a band of light crosses gold lettering once
 */
import { createElement, useEffect, useMemo, useRef, useState, type CSSProperties, type ElementType, type ReactNode } from "react";
import { DURATION, EASE } from "./motionConfig";
import { graphemes, isSpace, wordsWithSpaces } from "./segment";
import { useReducedMotion } from "./useReducedMotion";

/** True once the element has entered the viewport (stays true). With reduced motion, true from the start. */
export function useInView<T extends Element>(options: IntersectionObserverInit = { threshold: 0.25 }) {
  const ref = useRef<T>(null);
  const reduced = useReducedMotion();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setSeen(true);
        io.disconnect();
      }
    }, options);
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);
  return [ref, seen || reduced] as const;
}

type Common = { as?: ElementType; className?: string; style?: CSSProperties; lang?: string; delay?: number };

export function TextReveal({ children, as = "div", className, style, delay = 0, blur = true, lang = "hi" }: Common & { children: ReactNode; blur?: boolean }) {
  const [ref, seen] = useInView<HTMLElement>();
  return createElement(
    as,
    {
      ref,
      lang,
      className,
      style: {
        ...style,
        opacity: seen ? 1 : 0,
        transform: seen ? "none" : "translateY(14px)",
        filter: blur && !seen ? "blur(5px)" : "none",
        transition: `opacity ${DURATION.textReveal}s ${EASE} ${delay}s, transform ${DURATION.textReveal}s ${EASE} ${delay}s, filter ${DURATION.textReveal}s ${EASE} ${delay}s`,
      },
    },
    children,
  );
}

export function WordReveal({ text, as = "p", className, style, delay = 0, step = 0.055, lang = "hi" }: Common & { text: string; step?: number }) {
  const [ref, seen] = useInView<HTMLElement>();
  let n = 0;
  return createElement(
    as,
    { ref, lang, className, style },
    wordsWithSpaces(text).map((w, i) => {
      if (isSpace(w)) return w;
      const d = delay + n++ * step;
      return (
        <span
          key={i}
          style={{
            display: "inline-block",
            opacity: seen ? 1 : 0,
            transform: seen ? "none" : "translateY(0.55em)",
            transition: `opacity ${DURATION.textReveal}s ${EASE} ${d}s, transform ${DURATION.textReveal}s ${EASE} ${d}s`,
          }}
        >
          {w}
        </span>
      );
    }),
  );
}

/** Lines are given explicitly so each one has its own mask; the padding keeps tall Devanagari signs from being cut. */
export function MaskReveal({ lines, as = "div", className, style, delay = 0, step = 0.12, lang = "hi", trigger }: Common & { lines: string[]; step?: number; trigger?: boolean }) {
  const [ref, inView] = useInView<HTMLElement>();
  const seen = trigger ?? inView;
  return createElement(
    as,
    { ref, lang, className, style },
    lines.map((line, i) => (
      <span key={i} style={{ display: "block", overflow: "hidden", paddingBlock: "0.22em", marginBlock: "-0.22em" }}>
        <span
          style={{
            display: "block",
            transform: seen ? "translateY(0)" : "translateY(110%)",
            transition: `transform ${DURATION.textReveal + 0.15}s ${EASE} ${delay + i * step}s`,
          }}
        >
          {line}
        </span>
      </span>
    )),
  );
}

export function InkReveal({ children, as = "p", className, style, delay = 0, lang = "hi", trigger }: Common & { children: ReactNode; trigger?: boolean }) {
  const [ref, inView] = useInView<HTMLElement>();
  const seen = trigger ?? inView;
  return createElement(
    as,
    {
      ref,
      lang,
      className,
      style: {
        ...style,
        opacity: seen ? 1 : 0,
        filter: seen ? "none" : "blur(3px)",
        transition: `opacity 1.1s ease ${delay}s, filter 1.1s ease ${delay}s`,
      },
    },
    children,
  );
}

/**
 * Types `text` cluster by cluster once `active` is true. Every cluster is already in the DOM (transparent until typed),
 * so the line breaks never change while it types. `onDone` fires once; `instant` shows it all.
 */
export function TypewriterReveal({
  text,
  active = true,
  instant = false,
  speed = 64,
  as = "span",
  className,
  style,
  lang = "hi",
  onDone,
  onTick,
}: Common & { text: string; active?: boolean; instant?: boolean; speed?: number; onDone?: () => void; onTick?: () => void }) {
  const parts = useMemo(() => graphemes(text), [text]);
  const [state, setState] = useState({ text, n: 0 });
  // progress belongs to one text: if the text changes, typing starts again from nothing
  const count = instant ? parts.length : state.text === text ? state.n : 0;
  const doneRef = useRef(onDone);
  const tickRef = useRef(onTick);
  useEffect(() => {
    doneRef.current = onDone;
    tickRef.current = onTick;
  });
  useEffect(() => {
    if (instant || !active) return;
    let i = 0;
    const id = window.setInterval(() => {
      i++;
      setState({ text, n: i });
      tickRef.current?.();
      if (i >= parts.length) {
        window.clearInterval(id);
        doneRef.current?.();
      }
    }, speed);
    return () => window.clearInterval(id);
  }, [active, instant, speed, text, parts]);
  return createElement(
    as,
    // aria-label is not allowed on a p or span with no role, so the full text is a visually hidden copy and the
    // characters that appear one by one stay aria-hidden: a screen reader reads the whole line at once
    { className, style, lang },
    <span key="text" className="sr-only">{text}</span>,
    <span key="type" aria-hidden="true">
      {parts.map((g, i) => (
        <span key={i} style={{ opacity: i < count ? 1 : 0, transition: i < count ? "opacity 0.06s linear" : undefined }}>
          {g}
        </span>
      ))}
    </span>,
  );
}

export function GoldFoilReveal({ children, as = "h2", className, style, delay = 0, lang = "hi" }: Common & { children: ReactNode }) {
  const [ref, seen] = useInView<HTMLElement>();
  return createElement(
    as,
    { ref, lang, className: `st-foil ${className ?? ""}`, "data-in": seen ? "" : undefined, style: { ...style, ["--foil-delay" as string]: `${delay}s` } },
    children,
  );
}

/**
 * A paragraph that comes up one visual line at a time. The words stay in the normal text flow (so shaping and wrapping are
 * exactly the browser's); after layout each word is told which line it is on and gets that line's delay, and the same pass
 * runs again when the width changes. Words are whole words, so Devanagari clusters are never cut.
 */
export function LineReveal({ text, as = "p", className, style, delay = 0, step = 0.14, lang = "hi" }: Common & { text: string; step?: number }) {
  const [ref, seen] = useInView<HTMLElement>({ threshold: 0.2 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const group = () => {
      let line = -1;
      let top = -1e9;
      el.querySelectorAll<HTMLElement>("[data-w]").forEach((s) => {
        if (Math.abs(s.offsetTop - top) > 4) {
          line++;
          top = s.offsetTop;
        }
        s.style.setProperty("--ld", `${delay + line * step}s`);
      });
    };
    group();
    const ro = new ResizeObserver(group);
    ro.observe(el);
    void document.fonts?.ready.then(group);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [delay, step, text]);
  const Tag = as;
  return (
    <Tag ref={ref} lang={lang} className={className} style={style}>
      {wordsWithSpaces(text).map((w, i) =>
      isSpace(w) ? (
        w
      ) : (
        <span
          key={i}
          data-w=""
          style={{
            display: "inline-block",
            opacity: seen ? 1 : 0,
            transform: seen ? "none" : "translateY(0.6em)",
            transition: `opacity ${DURATION.textReveal}s ${EASE} var(--ld, 0s), transform ${DURATION.textReveal}s ${EASE} var(--ld, 0s)`,
          }}
        >
          {w}
        </span>
      ),
      )}
    </Tag>
  );
}
