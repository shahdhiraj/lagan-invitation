import { useEffect } from "react";
import Lenis from "lenis";

/**
 * Inertial smooth scrolling for the invitation, the feel of a produced piece: wheel and trackpad scrolling glide with
 * easing instead of stepping. Touch keeps the browser's own momentum scrolling (it is already smooth and native).
 *
 * Off while `enabled` is false (the gate is up) and for reduced motion. Anything with its own scroller, such as the
 * modal, should carry `data-lenis-prevent`. Framer Motion's useScroll reads the same window scroll position, so every
 * scroll-linked effect follows the eased motion with no extra wiring.
 */
export function useSmoothScroll(enabled: boolean, reduced: boolean) {
  useEffect(() => {
    if (!enabled || reduced) return;
    const lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.9, anchors: true });
    let raf = 0;
    const loop = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, [enabled, reduced]);
}
