import { useEffect, useState, type ReactNode } from "react";
import { useReducedMotion } from "@/components/motion/useReducedMotion";

/**
 * Swaps one scene's words for the next without ever overlapping them. The outgoing text fades and lifts 10px over 400ms; only
 * then does the incoming scene mount (its own reveals start from its own delays, and its block rises 14px as it fades in).
 * If the scene changes again while one is leaving, the latest one wins.
 */
export function SceneTextTransition({ scene, render }: { scene: number; render: (i: number) => ReactNode }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(scene);
  useEffect(() => {
    if (shown === scene) return;
    const t = window.setTimeout(() => setShown(scene), reduced ? 0 : 400);
    return () => window.clearTimeout(t);
  }, [scene, shown, reduced]);
  return (
    <div className="rp-swap" data-leaving={shown !== scene ? "" : undefined}>
      <div key={shown} className="rp-swap-in">
        {render(shown)}
      </div>
    </div>
  );
}
