/**
 * Heirloom parchment that unrolls. It is not a rectangle growing: a curled roll sits at the top, a second roll is the
 * lower edge of the visible sheet and travels down with it as the parchment is let out, so the rolled edge is always
 * present. The sheet's own paper texture stays fixed to the paper (only the window onto it grows), the seal lifts from the
 * paper first, and when the scroll is fully open it becomes ordinary page content (height: auto) for reading.
 */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { RealisticPaper } from "./RealisticPaper";
import { GSAP_SOFT } from "../motion/motionConfig";
import { useReducedMotion } from "../motion/useReducedMotion";

export function ParchmentScroll({
  open,
  onToggle,
  seal,
  children,
  ariaLabel,
  restHeight = 0.5,
  onOpened,
  className,
}: {
  open: boolean;
  onToggle: () => void;
  seal: ReactNode;
  children: ReactNode;
  ariaLabel: string;
  /** visible height while rolled, as a fraction of the viewport height */
  restHeight?: number;
  onOpened?: () => void;
  className?: string;
}) {
  const root = useRef<HTMLDivElement>(null);
  const win = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const reduced = useReducedMotion();
  const done = useRef(false);
  const openedCb = useRef(onOpened);
  useEffect(() => {
    openedCb.current = onOpened;
  });

  const restPx = () => Math.max(300, Math.min(440, window.innerHeight * restHeight));

  useLayoutEffect(() => {
    const w = win.current;
    const r = root.current;
    if (!w || !r) return;
    const ctx = gsap.context(() => {
      const t = gsap.timeline({
        paused: true,
        onComplete: () => {
          done.current = true;
          w.style.height = "auto";
          openedCb.current?.();
        },
      });
      t.to(".st-scroll-seal-wrap", { y: -12, rotate: -9, scale: 1.1, duration: 0.55, ease: "power2.out" }, 0);
      t.to(".st-scroll-seal-shadow", { opacity: 0.55, scale: 1.3, y: 8, duration: 0.55, ease: "power2.out" }, 0);
      t.to(".st-scroll-seal", { y: -46, opacity: 0, rotate: -14, duration: 0.7, ease: "power2.in" }, 0.55);
      t.fromTo(w, { height: () => restPx() }, { height: () => (w.querySelector(".st-scroll-paper") as HTMLElement).offsetHeight, duration: 2.6, ease: GSAP_SOFT }, 0.75);
      tl.current = t;
    }, r);
    w.style.height = `${restPx()}px`;
    const onResize = () => {
      if (!done.current && !tl.current?.isActive()) w.style.height = `${restPx()}px`;
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      ctx.revert();
      tl.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const t = tl.current;
    const w = win.current;
    if (!t || !w) return;
    if (!open) return;
    if (reduced) {
      done.current = true;
      t.progress(1);
      w.style.height = "auto";
      return;
    }
    t.play();
  }, [open, reduced]);

  return (
    <div ref={root} className={`st-scroll ${className ?? ""}`} data-open={open ? "" : undefined}>
      <div className="st-scroll-roll st-scroll-top-roll" aria-hidden="true" />
      <div ref={win} className="st-scroll-window">
        <RealisticPaper tone="parchment" deckle className="st-scroll-paper" shadow={0.8}>
          <div className="st-scroll-content">
            {children}
          </div>
        </RealisticPaper>
        <div className="st-scroll-seal">
          <span className="st-scroll-seal-shadow" aria-hidden="true" />
          <div className="st-scroll-seal-wrap">{seal}</div>
        </div>
        {!open && (
          <button type="button" className="st-scroll-hit" onClick={onToggle} aria-expanded={false} aria-label={ariaLabel}>
            <span className="st-scroll-hint">Tap to Unseal</span>
          </button>
        )}
      </div>
      <div className="st-scroll-roll st-scroll-bottom-roll" aria-hidden="true" />
    </div>
  );
}
