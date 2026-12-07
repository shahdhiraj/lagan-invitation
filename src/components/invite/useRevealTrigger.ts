import { useEffect, type RefObject } from "react";

const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Reliable viewport reveal hook backed by native `IntersectionObserver` + safety check.
 * Never pre-hides elements at `opacity: 0` before trigger, preventing GSAP ScrollTrigger
 * from stranding below-the-fold sections (like Countdown or Headings) invisible when
 * dynamic card resizes or pinned galleries shift scroll height.
 */
export function useViewportReveal(
  ref: RefObject<HTMLElement | null>,
  onReveal: (el: HTMLElement) => (() => void) | void,
  deps: readonly unknown[] = [],
) {
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReduced() || typeof IntersectionObserver === "undefined") return;

    let cleanAnim: (() => void) | void;
    let triggered = false;

    const trigger = () => {
      if (triggered) return;
      triggered = true;
      cleanAnim = onReveal(el);
    };

    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      trigger();
      return () => {
        if (typeof cleanAnim === "function") cleanAnim();
      };
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            trigger();
            io.disconnect();
            break;
          }
        }
      },
      { threshold: 0.02, rootMargin: "90px 0px" },
    );

    io.observe(el);

    return () => {
      io.disconnect();
      if (typeof cleanAnim === "function") cleanAnim();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
