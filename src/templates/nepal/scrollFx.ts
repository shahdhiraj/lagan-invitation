/**
 * The scroll effects both Nepali templates share, wired to plain data attributes so a template only writes markup:
 *
 *   data-rv="up|mask|draw|fade|gold"   reveals when it enters and un-reveals when scrolled back above it (data-in is set / removed;
 *                                       the motion itself is CSS, so a template styles it its own way). --d is a delay in seconds.
 *   data-par="0.55"                    scroll parallax: the element drifts by (factor x amplitude) pixels across its pass through the screen
 *   data-grow                          a line that draws from the top as the section scrolls by (scrubbed, so it reverses with the scroll)
 *   [data-progress]                    a thin line that fills with the document's scroll
 *
 * Reduced motion: everything is shown at once and nothing moves.
 */
import { useLayoutEffect, type RefObject } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function useScrollFx(root: RefObject<HTMLElement | null>, { reduced, ready }: { reduced: boolean; ready: boolean }) {
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const all = el.querySelectorAll<HTMLElement>("[data-rv]");
    if (reduced) {
      all.forEach((n) => n.setAttribute("data-in", ""));
      el.querySelectorAll<HTMLElement>("[data-grow]").forEach((n) => (n.style.transform = "scaleY(1)"));
      return;
    }
    const ctx = gsap.context(() => {
      all.forEach((n) => {
        ScrollTrigger.create({
          trigger: n,
          start: "top 88%",
          onEnter: () => n.setAttribute("data-in", ""),
          onLeaveBack: () => n.removeAttribute("data-in"),
        });
      });
      el.querySelectorAll<HTMLElement>("[data-par]").forEach((n) => {
        const f = parseFloat(n.dataset.par ?? "0.5");
        const amp = parseFloat(n.dataset.parAmp ?? "90");
        gsap.fromTo(n, { y: -f * amp }, { y: f * amp, ease: "none", scrollTrigger: { trigger: n.dataset.parTrigger ? document.querySelector(n.dataset.parTrigger) ?? n : n, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true } });
      });
      // fixed layers (the room, the ambient light) travel at a fraction of the scroll: they are made taller than the screen by exactly that much
      el.querySelectorAll<HTMLElement>("[data-fixed-par]").forEach((n) => {
        const f = parseFloat(n.dataset.fixedPar ?? "0.1");
        const extra = () => f * Math.max(0, ScrollTrigger.maxScroll(window));
        gsap.fromTo(n, { y: 0 }, { y: () => -extra(), ease: "none", scrollTrigger: { start: 0, end: "max", scrub: true, invalidateOnRefresh: true, onRefresh: () => n.style.setProperty("--par-extra", `${extra()}px`) } });
        n.style.setProperty("--par-extra", `${extra()}px`);
      });
      el.querySelectorAll<HTMLElement>("[data-grow]").forEach((n) => {
        const host = n.closest<HTMLElement>("[data-grow-host]") ?? n.parentElement ?? n;
        gsap.fromTo(n, { scaleY: 0 }, { scaleY: 1, transformOrigin: "50% 0%", ease: "none", scrollTrigger: { trigger: host, start: "top 72%", end: "bottom 62%", scrub: 0.4 } });
      });
      el.querySelectorAll<HTMLElement>("[data-progress]").forEach((n) => {
        gsap.fromTo(n, { scaleX: 0 }, { scaleX: 1, transformOrigin: "0% 50%", ease: "none", scrollTrigger: { start: 0, end: "max", scrub: 0.3 } });
      });
    }, el);
    const refresh = () => ScrollTrigger.refresh();
    // the page grows when the fonts arrive and when the opening ends: measure again
    document.fonts?.ready.then(refresh).catch(() => {});
    window.addEventListener("load", refresh);
    return () => {
      window.removeEventListener("load", refresh);
      ctx.revert();
    };
  }, [root, reduced, ready]);
}
