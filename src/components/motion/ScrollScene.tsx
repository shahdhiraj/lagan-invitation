/* eslint-disable react-refresh/only-export-components -- exports a hook or helper next to its components on purpose */
/**
 * A GSAP ScrollTrigger scene with its lifecycle handled: everything built inside `build` is created in a gsap.context
 * and reverted on unmount (no leaked triggers, no duplicates when React re-runs an effect). With reduced motion the scene
 * is never built, so the content simply stays in its readable end state.
 */
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useReducedMotion } from "./useReducedMotion";

gsap.registerPlugin(ScrollTrigger);
export { gsap, ScrollTrigger };

export type SceneApi = { root: HTMLElement; gsap: typeof gsap; ScrollTrigger: typeof ScrollTrigger; q: (selector: string) => HTMLElement[] };

export function ScrollScene({
  build,
  children,
  className,
  style,
  deps = [],
  as: Tag = "div",
  id,
  "aria-label": ariaLabel,
}: {
  build: (api: SceneApi) => void | (() => void);
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  deps?: unknown[];
  as?: "div" | "section";
  id?: string;
  "aria-label"?: string;
}) {
  const ref = useRef<HTMLDivElement & HTMLElement>(null);
  const reduced = useReducedMotion();
  const buildRef = useRef(build);
  useLayoutEffect(() => {
    buildRef.current = build;
  });
  useLayoutEffect(() => {
    const root = ref.current;
    if (!root || reduced) return;
    let cleanup: void | (() => void);
    const ctx = gsap.context(() => {
      cleanup = buildRef.current({ root, gsap, ScrollTrigger, q: (s) => Array.from(root.querySelectorAll<HTMLElement>(s)) });
    }, root);
    const refresh = window.setTimeout(() => ScrollTrigger.refresh(), 120);
    return () => {
      window.clearTimeout(refresh);
      if (typeof cleanup === "function") cleanup();
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced, ...deps]);
  return (
    <Tag ref={ref} id={id} aria-label={ariaLabel} className={className} style={style}>
      {children}
    </Tag>
  );
}
