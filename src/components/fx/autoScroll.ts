/**
 * Auto scroll: the invitation turns its own pages. One requestAnimationFrame loop moves the page a little every frame at a speed
 * set for the chapter being read (so a long paragraph gets longer than a short heading), keeps its own fractional position (a
 * browser rounds scroll offsets, which would stall a slow scroll) and stops the instant the visitor takes over: the wheel, a
 * finger drag or a navigation key, or any scroll it did not make itself (momentum, the scrollbar). It never fights a visitor, it can be switched off and on, and it is not used at all with
 * reduced motion. Two shapes: `useStageAutoScroll` for the pinned stage (progress through a tall wrapper, chapter by chapter) and
 * `useFlowAutoScroll` for an ordinary flowing page (a steady pace in pixels a second).
 */
import { useCallback, useEffect, useState, type RefObject } from "react";

const KEYS = new Set(["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " ", "Spacebar"]);

/** the visitor taking over ends the automatic scroll (only wheel, touch drag and navigation keys count: a tap on a button does not) */
function useInterrupt(running: boolean, stop: () => void) {
  useEffect(() => {
    if (!running) return;
    const onKey = (e: KeyboardEvent) => {
      if (KEYS.has(e.key) && !(e.target instanceof Element && e.target.closest("button, a, input, textarea, select"))) stop();
    };
    window.addEventListener("wheel", stop, { passive: true });
    window.addEventListener("touchmove", stop, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", stop);
      window.removeEventListener("touchmove", stop);
      window.removeEventListener("keydown", onKey);
    };
  }, [running, stop]);
}

export function useAutoScroll() {
  const [running, setRunning] = useState(false);
  const start = useCallback(() => setRunning(true), []);
  const stop = useCallback(() => setRunning(false), []);
  const toggle = useCallback(() => setRunning((r) => !r), []);
  return { running, start, stop, toggle };
}

/** progress per second through the wrapper at progress `p`, given each chapter's weight and its seconds */
export function stageRate(p: number, weights: number[], seconds: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  const at = Math.min(Math.max(p, 0), 0.99999) * total;
  let acc = 0;
  let i = 0;
  for (let k = 0; k < weights.length; k++) {
    if (at >= acc) i = k;
    acc += weights[k];
  }
  return weights[i] / total / seconds[i];
}

export function useStageAutoScroll({ running, wrap, weights, seconds, stop }: { running: boolean; wrap: RefObject<HTMLElement | null>; weights: number[]; seconds: number[]; stop: () => void }) {
  useInterrupt(running, stop);
  useEffect(() => {
    const el = wrap.current;
    if (!running || !el) return;
    let raf = 0;
    let last = performance.now();
    let pos = window.scrollY;
    let lastSet = pos;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const range = el.offsetHeight - window.innerHeight;
      if (range <= 0) return stop();
      if (Math.abs(window.scrollY - lastSet) > 3) return stop(); // moved by something else (a drag, momentum, the scrollbar): the visitor has taken over
      const p = (pos - top) / range;
      const next = pos + stageRate(p, weights, seconds) * range * dt;
      if (next >= top + range) {
        window.scrollTo(0, top + range);
        return stop();
      }
      pos = next;
      lastSet = next;
      window.scrollTo(0, next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, wrap, weights, seconds, stop]);
}

export function useFlowAutoScroll({ running, pxPerSecond, stop }: { running: boolean; pxPerSecond: number; stop: () => void }) {
  useInterrupt(running, stop);
  useEffect(() => {
    if (!running) return;
    let raf = 0;
    let last = performance.now();
    let pos = window.scrollY;
    let lastSet = pos;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (Math.abs(window.scrollY - lastSet) > 3) return stop();
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const next = pos + pxPerSecond * dt;
      if (next >= max) {
        window.scrollTo(0, max);
        return stop();
      }
      pos = next;
      lastSet = next;
      window.scrollTo(0, next);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [running, pxPerSecond, stop]);
}
