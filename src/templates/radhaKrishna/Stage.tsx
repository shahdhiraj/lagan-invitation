/**
 * The shared Radha-Krishna stage. The picture is one flattened composition, so nothing here pretends it has separate layers:
 * the camera moves the whole picture by a few pixels and at most 1.5% of scale, the light is a CSS radial gradient over it, the
 * vignette darkens only the burgundy edge, and the words are HTML in a safe area to the right of the figures. The figures, the
 * bansuri, the bells, the feathers, the flowers and the painted heading are never touched.
 */
import { useEffect, useRef, useState, type MutableRefObject, type ReactNode } from "react";
import { useFinePointer, useReducedMotion } from "@/components/motion/useReducedMotion";
import { ARTWORK, type Pose, type TemplateSpec } from "./config";


/** `true` once the picture has been fetched and decoded (a missing picture never holds the invitation up) */
export function useImageReady(src: string) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let alive = true;
    const img = new Image();
    const done = () => void (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => alive && setReady(true));
    img.onload = done;
    img.onerror = () => alive && setReady(true);
    img.src = src;
    const link = document.createElement("link");
    link.rel = "preload";
    link.as = "image";
    link.href = src;
    document.head.appendChild(link);
    return () => {
      alive = false;
      link.remove();
    };
  }, [src]);
  return ready;
}

/** a soft warm light over the picture (placed by the pose), a one-time golden sweep, and a faint pointer glow on desktop */
export function AmbientLighting({ sweepKey, sweep, pointer }: { sweepKey: number; sweep: boolean; pointer: boolean }) {
  return (
    <div className="rk-lights" aria-hidden="true">
      <span className="rk-light" />
      {pointer && <span className="rk-light-p" />}
      {sweep && sweepKey > 0 && <span key={sweepKey} className="rk-sweep" />}
    </div>
  );
}

export function RadhaKrishnaStage({ spec, ready, sweepKey, applyRef, children }: { spec: TemplateSpec; ready: boolean; sweepKey: number; applyRef: MutableRefObject<(p: Pose) => void>; children?: ReactNode }) {
  const reduced = useReducedMotion();
  const fine = useFinePointer();
  const stage = useRef<HTMLDivElement>(null);
  const cam = useRef<HTMLDivElement>(null);
  const light = useRef<HTMLSpanElement>(null);
  const pointer = spec.pointerLight && fine && !reduced;

  // the engine hands over a pose; it is written to the two elements that use it, never to the whole stage
  useEffect(() => {
    applyRef.current = (p) => {
      const c = cam.current;
      const l = light.current;
      if (c) {
        c.style.setProperty("--cs", p.scale.toFixed(4));
        c.style.setProperty("--cx", p.x.toFixed(2));
        c.style.setProperty("--cy", p.y.toFixed(2));
      }
      if (l) {
        l.style.setProperty("--lx", `${p.lx.toFixed(1)}%`);
        l.style.setProperty("--ly", `${p.ly.toFixed(1)}%`);
        l.style.setProperty("--lo", p.lo.toFixed(3));
      }
    };
  }, [applyRef]);

  // desktop only: the light leans a little toward the pointer (no tilt, no movement of the picture)
  const onMove = (e: React.PointerEvent) => {
    if (!pointer || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    const el = stage.current?.querySelector<HTMLElement>(".rk-light-p");
    el?.style.setProperty("--px", `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
    el?.style.setProperty("--py", `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
    el?.setAttribute("data-on", "");
  };

  return (
    <div ref={stage} className="rk-stage" data-art={spec.art} data-open={spec.open} data-ready={ready ? "" : undefined} onPointerMove={onMove}>
      <div ref={cam} className="rk-cam">
        <img className="rk-img" src={ARTWORK[spec.art].webp} alt={ARTWORK[spec.art].alt} lang="hi" width={1672} height={941} decoding="async" fetchPriority="high" draggable={false} />
      </div>
      <div ref={(el) => void (light.current = el?.querySelector<HTMLSpanElement>(".rk-light") ?? null)}>
        <AmbientLighting sweepKey={sweepKey} sweep={spec.sweep && !reduced} pointer={pointer} />
      </div>
      <div className="rk-vignette" aria-hidden="true" />
      {children}
    </div>
  );
}

/**
 * One chapter's words giving way to the next. The outgoing words leave first (400 to 500ms); only then do the incoming ones
 * mount and begin their own reveals, so two chapters are never on the parchment together. If the guest keeps scrolling, the
 * latest chapter wins. Three ways to leave and arrive: `mask` (lift and rise), `dissolve` (opacity only, slower) and `wipe`
 * (horizontal clipping).
 */
export function ChapterSwap({ k, variant, render }: { k: string; variant: TemplateSpec["swap"]; render: (key: string) => ReactNode }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(k);
  useEffect(() => {
    if (shown === k) return;
    const t = window.setTimeout(() => setShown(k), reduced ? 0 : variant === "dissolve" ? 500 : 420);
    return () => window.clearTimeout(t);
  }, [k, shown, reduced, variant]);
  return (
    <div className="rk-swap" data-variant={variant} data-leaving={shown !== k ? "" : undefined}>
      <div key={shown} className="rk-swap-in">
        {render(shown)}
      </div>
    </div>
  );
}
