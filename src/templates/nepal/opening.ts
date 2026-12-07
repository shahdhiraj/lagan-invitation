/**
 * The scroll-driven opening both Nepali templates share. Until the invitation is open the page itself does not scroll (the document is
 * locked): the guest's scroll gestures (the wheel, a finger drag, the arrow and page keys) move an opening progress `p` from 0 to 1 instead,
 * smoothed, reversible while it is not complete. A tap on the button plays the same progress by itself in about two and a half seconds.
 */
import gsap from "gsap";

export type OpeningProgress = { p: number; busy: boolean };
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function attachVirtualScroll({ prog, onUpdate, onComplete, lockClass }: { prog: OpeningProgress; onUpdate: () => void; onComplete: () => void; lockClass: string }): () => void {
  document.documentElement.classList.add(lockClass);
  let target = prog.p;
  let lastY = 0;
  const go = (to: number) => {
    if (prog.busy) return;
    target = clamp(to);
    gsap.to(prog, {
      p: target,
      duration: 0.7,
      ease: "power2.out",
      overwrite: true,
      onUpdate,
      onComplete: () => {
        if (target >= 1 && !prog.busy) {
          prog.busy = true;
          onComplete();
        }
      },
    });
  };
  const onWheel = (e: WheelEvent) => go(target + e.deltaY / 1100);
  const onStart = (e: TouchEvent) => {
    lastY = e.touches[0]?.clientY ?? 0;
  };
  const onMove = (e: TouchEvent) => {
    const y = e.touches[0]?.clientY ?? lastY;
    go(target + (lastY - y) / (window.innerHeight * 0.9));
    lastY = y;
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.target instanceof Element && e.target.closest("button, a, input, textarea, select")) return;
    if (e.key === "ArrowDown" || e.key === "PageDown" || e.key === " ") go(target + 0.4);
    if (e.key === "ArrowUp" || e.key === "PageUp") go(target - 0.4);
  };
  window.addEventListener("wheel", onWheel, { passive: true });
  window.addEventListener("touchstart", onStart, { passive: true });
  window.addEventListener("touchmove", onMove, { passive: true });
  window.addEventListener("keydown", onKey);
  return () => {
    document.documentElement.classList.remove(lockClass);
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("touchstart", onStart);
    window.removeEventListener("touchmove", onMove);
    window.removeEventListener("keydown", onKey);
  };
}

/** the tap: the opening plays by itself */
export function playOpening(prog: OpeningProgress, onUpdate: () => void, onComplete: () => void, duration = 2.4) {
  if (prog.busy) return;
  prog.busy = true;
  gsap.to(prog, { p: 1, duration, ease: "power2.inOut", overwrite: true, onUpdate, onComplete });
}

/** closing: the progress runs back to 0 */
export function playClosing(prog: OpeningProgress, onUpdate: () => void, duration = 2.2) {
  prog.busy = true;
  gsap.to(prog, {
    p: 0,
    duration,
    ease: "power2.inOut",
    overwrite: true,
    onUpdate,
    onComplete: () => {
      prog.busy = false;
    },
  });
}
