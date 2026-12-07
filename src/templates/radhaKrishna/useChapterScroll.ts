/**
 * The reusable cinematic scroll engine (CinematicScrollEngine). One ScrollTrigger tween per template maps the page's scroll
 * through a tall wrapper (the stage inside it is pinned with CSS sticky, so the page still scrolls normally and can always be
 * scrolled back) to two things:
 *   - the chapter and step being read, kept in React state and changed only when it really changes (reversible: scrolling up
 *     brings the previous chapter back), and
 *   - a smoothed progress (scrub 0.8s) that the caller turns into camera and light, written straight to the DOM, never to state.
 * Everything is created inside a gsap.context and reverted on cleanup, so nothing leaks when the mode or the page changes.
 */
import { useEffect, useRef, useState, type RefObject } from "react";
import { gsap, ScrollTrigger } from "@/components/motion/ScrollScene";
import { chapterAt, progressOf, type ChapterDef } from "./config";

export type ChapterPos = { i: number; step: number };

export function useChapterScroll({ wrap, chapters, enabled, onProgress, smooth = true }: { wrap: RefObject<HTMLElement | null>; chapters: ChapterDef[]; enabled: boolean; onProgress?: (p: number) => void; smooth?: boolean }) {
  const [pos, setPos] = useState<ChapterPos>({ i: 0, step: 0 });
  const posRef = useRef(pos);
  const progressRef = useRef(onProgress);
  useEffect(() => {
    progressRef.current = onProgress;
  });

  useEffect(() => {
    const el = wrap.current;
    if (!el || !enabled) return;
    const proxy = { p: 0 };
    // come back to where the guest was (for example after Read Full Invitation)
    const range = () => el.offsetHeight - window.innerHeight;
    if (posRef.current.i > 0) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + progressOf(posRef.current.i, chapters) * range());
    const ctx = gsap.context(() => {
      gsap.to(proxy, {
        p: 1,
        ease: "none",
        onUpdate: () => progressRef.current?.(proxy.p),
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "bottom bottom",
          scrub: smooth ? 0.8 : true,
          onUpdate: (self) => {
            const c = chapterAt(self.progress, chapters);
            if (c.i !== posRef.current.i || c.step !== posRef.current.step) {
              posRef.current = { i: c.i, step: c.step };
              setPos(posRef.current);
            }
          },
        },
      });
    }, el);
    progressRef.current?.(proxy.p);
    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 150);
    return () => {
      window.clearTimeout(refresh);
      ctx.revert();
    };
  }, [wrap, chapters, enabled, smooth]);

  /** scroll to the start of chapter `i` (smoothly unless the visitor asked for less motion) */
  const goTo = (i: number, instant = false) => {
      const el = wrap.current;
      if (!el) return;
      const k = Math.max(0, Math.min(chapters.length - 1, i));
      const top = el.getBoundingClientRect().top + window.scrollY + progressOf(k, chapters) * (el.offsetHeight - window.innerHeight);
      posRef.current = { i: k, step: 0 };
      setPos(posRef.current);
      window.scrollTo({ top: k === 0 ? el.getBoundingClientRect().top + window.scrollY : top, behavior: instant || window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  return { pos, goTo };
}
