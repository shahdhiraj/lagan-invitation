import { useEffect, useState } from "react";

/** The arrival: the scene comes up out of darkness (a black cover that fades away and then removes itself). */
export function CinematicEntrance({ duration = 1.4 }: { duration?: number }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setGone(true), duration * 1000 + 200);
    return () => window.clearTimeout(t);
  }, [duration]);
  if (gone) return null;
  return <div className="st-arrival" aria-hidden="true" style={{ animationDuration: `${duration}s` }} />;
}
