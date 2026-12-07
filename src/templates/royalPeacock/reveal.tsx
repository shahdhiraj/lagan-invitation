/**
 * The text reveals of Royal Peacock Wedding. All motion is a CSS keyframe animation with a delay (`--d`), not a transition,
 * so pausing the invitation can pause every reveal in place (animation-play-state). Delays are plain seconds (the CSS multiplies them by `--tempo`, 1 unless a template wants a slower rhythm). Each effect ends on the exact final text,
 * sharp and in place. Hindi is only ever split into whole words (see motion/segment.ts), never into code points.
 *
 *   MaskReveal   a line slides up from behind a mask            (850 ms)
 *   InkReveal    opacity and a 2px blur resolve, like ink        (900 ms)
 *   WordReveal   words rise one by one                           (step 100 ms)
 *   LineReveal   each visual line of a paragraph comes up in turn (step 180 ms); the words keep the browser's own wrapping
 *   GoldSeparator a CSS line grows from the centre               (650 ms)
 *
 * `RevealProvider` decides whether the reveals play now (`play`) or the content is simply shown (`instant`, used by Reading Mode).
 */
import { createContext, createElement, useContext, useLayoutEffect, useRef, type CSSProperties, type ElementType, type ReactNode } from "react";
import { isSpace, wordsWithSpaces } from "@/components/motion/segment";

type Ctx = { play: boolean; instant: boolean };
const RevealCtx = createContext<Ctx>({ play: true, instant: false });
export const RevealProvider = ({ play = true, instant = false, children }: Partial<Ctx> & { children: ReactNode }) => <RevealCtx value={{ play, instant }}>{children}</RevealCtx>;

type Effect = "mask" | "ink" | "word" | "line" | "sep";
function useCls() {
  const { play, instant } = useContext(RevealCtx);
  return (effect: Effect) => (instant ? "" : play ? `rp-in rp-e-${effect}` : "rp-pre");
}
const delayStyle = (s: number): CSSProperties => ({ ["--d" as string]: s });

type Base = { as?: ElementType; className?: string; delay?: number; lang?: string };

/** lines are given explicitly so each has its own mask; the padding keeps tall Devanagari signs from being cut */
export function MaskReveal({ lines, as = "p", className, delay = 0, step = 0.12, lang = "hi" }: Base & { lines: string[]; step?: number }) {
  const cls = useCls();
  return createElement(
    as,
    { className, lang },
    lines.map((l, i) => (
      <span key={i} className="rp-mask">
        <span className={`rp-mask-in ${cls("mask")}`} style={delayStyle(delay + i * step)}>
          {l}
        </span>
      </span>
    )),
  );
}

export function InkReveal({ children, as = "p", className, delay = 0, lang = "hi" }: Base & { children: ReactNode }) {
  const cls = useCls();
  return createElement(as, { className: `${className ?? ""} ${cls("ink")}`, lang, style: delayStyle(delay) }, children);
}

export function WordReveal({ text, as = "p", className, delay = 0, step = 0.1, lang = "hi" }: Base & { text: string; step?: number }) {
  const cls = useCls();
  let n = 0;
  return createElement(
    as,
    { className, lang },
    wordsWithSpaces(text).map((w, i) =>
      isSpace(w) ? (
        w
      ) : (
        <span key={i} className={`rp-word ${cls("word")}`} style={delayStyle(delay + n++ * step)}>
          {w}
        </span>
      ),
    ),
  );
}

/**
 * A paragraph that comes up one visual line at a time. The words stay in normal text flow (so shaping and wrapping are the
 * browser's); after layout each word is told which line it is on, and the same pass runs again when the width changes or the
 * fonts arrive. The layout never moves, because every word is already there.
 */
export function LineReveal({ text, as = "p", className, delay = 0, step = 0.18, lang = "hi" }: Base & { text: string; step?: number }) {
  const cls = useCls();
  const ref = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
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
        s.style.setProperty("--ld", String(line * step));
      });
    };
    group();
    const ro = new ResizeObserver(group);
    ro.observe(el);
    void document.fonts?.ready.then(group);
    return () => ro.disconnect();
  }, [text, step]);
  const Tag = as;
  return (
    <Tag ref={ref} className={className} lang={lang}>
      {wordsWithSpaces(text).map((w, i) =>
        isSpace(w) ? (
          w
        ) : (
          <span key={i} data-w="" className={`rp-word ${cls("line")}`} style={delayStyle(delay)}>
            {w}
          </span>
        ),
      )}
    </Tag>
  );
}

/** One entry point for the four text effects (the name the spec asks for). */
export function HindiTextReveal({ text, effect = "ink", ...rest }: Base & { text: string; effect?: "ink" | "mask" | "word" | "line"; step?: number }) {
  if (effect === "mask") return <MaskReveal lines={[text]} {...rest} />;
  if (effect === "word") return <WordReveal text={text} {...rest} />;
  if (effect === "line") return <LineReveal text={text} {...rest} />;
  return (
    <InkReveal as={rest.as} className={rest.className} delay={rest.delay} lang={rest.lang}>
      {text}
    </InkReveal>
  );
}

/** A thin gold rule drawn with CSS only: it grows from the centre. */
export function GoldSeparator({ delay = 0, className }: { delay?: number; className?: string }) {
  const cls = useCls();
  return <span aria-hidden="true" className={`rp-sep ${className ?? ""} ${cls("sep")}`} style={delayStyle(delay)} />;
}
