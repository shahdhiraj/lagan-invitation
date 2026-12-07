/**
 * A 2D canvas animation loop for the invitation effects: sized to its element in CSS pixels at a capped pixel ratio, paused
 * while the tab is hidden, and asleep (no requestAnimationFrame at all) once the frame function reports nothing is moving.
 * `wake()` starts it again, so a canvas that only draws a burst costs nothing between bursts.
 */
export type CanvasLoop = {
  wake: () => void;
  stop: () => void;
  size: () => { w: number; h: number };
};

export type FrameFn = (ctx: CanvasRenderingContext2D, w: number, h: number, dt: number) => boolean | void;

export function createCanvasLoop(canvas: HTMLCanvasElement, frame: FrameFn, maxDpr = 1.75): CanvasLoop {
  const ctx = canvas.getContext("2d");
  let w = 1;
  let h = 1;
  let raf = 0;
  let last = 0;
  let wanted = false;
  let dead = false;

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const tick = (now: number) => {
    raf = 0;
    if (dead || !ctx) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    ctx.clearRect(0, 0, w, h);
    wanted = frame(ctx, w, h, dt) !== false;
    if (wanted && !document.hidden) raf = requestAnimationFrame(tick);
  };

  const wake = () => {
    wanted = true;
    if (raf || dead || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };

  const onVisible = () => {
    if (!document.hidden && wanted) wake();
  };

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  document.addEventListener("visibilitychange", onVisible);

  return {
    wake,
    size: () => ({ w, h }),
    stop: () => {
      dead = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisible);
    },
  };
}
