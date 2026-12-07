/**
 * Depth-based parallax with one animation loop per stage. A `MotionStage` watches the pointer and the scroll position;
 * each `ParallaxLayer` registers its depth and the stage writes its transform (transform only: no layout, no filters).
 *
 *   depth    how much of the page scroll the layer follows. 1 moves with the page, 0.18 lags far behind it.
 *   pointer  pixels the layer drifts toward the pointer (desktop with a mouse only).
 *   tilt     degrees the layer turns toward the pointer; tilt is switched off by the stage once the object is opened.
 *   base     a fixed transform kept in front of the motion (for centring etc.)
 */
import { createContext, useContext, useEffect, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useFinePointer, useReducedMotion } from "./useReducedMotion";

type LayerConfig = { depth: number; pointer: number; tilt: number; base: string; fixed: boolean };
type Registered = LayerConfig & { el: HTMLElement };
type StageApi = { register: (el: HTMLElement, cfg: LayerConfig) => () => void };

const StageContext = createContext<StageApi | null>(null);

export function MotionStage({
  children,
  className,
  style,
  tilt = true,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  /** pointer tilt on/off (turned off once the object is open, so reading text never wobbles) */
  tilt?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const layers = useRef(new Set<Registered>());
  const reduced = useReducedMotion();
  const fine = useFinePointer();
  const tiltRef = useRef(tilt);
  useLayoutEffect(() => {
    tiltRef.current = tilt;
  }, [tilt]);

  useEffect(() => {
    const el = root.current;
    if (!el || reduced) return;
    let raf = 0;
    let top = 0;
    let height = 1;
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    let tiltK = tiltRef.current ? 1 : 0;

    const measure = () => {
      const r = el.getBoundingClientRect();
      top = r.top + window.scrollY;
      height = Math.max(1, r.height);
    };
    const write = () => {
      raf = 0;
      cur.x += (target.x - cur.x) * 0.09;
      cur.y += (target.y - cur.y) * 0.09;
      tiltK += ((tiltRef.current ? 1 : 0) - tiltK) * 0.12;
      const s = Math.min(Math.max(window.scrollY - top, 0), height * 1.4);
      layers.current.forEach((l) => {
        // a fixed backdrop only has about 5% of the viewport to spare, so its drift eases toward that limit instead of running off
        const max = window.innerHeight * 0.05;
        const dy = l.fixed ? -max * (1 - Math.exp((-s * l.depth) / max)) : s * (1 - l.depth);
        const px = fine ? cur.x * l.pointer : 0;
        const py = fine ? cur.y * l.pointer : 0;
        const rx = fine ? -cur.y * l.tilt * tiltK : 0;
        const ry = fine ? cur.x * l.tilt * tiltK : 0;
        const tilt3d = l.tilt ? ` perspective(1400px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)` : "";
        l.el.style.transform = `translate3d(${px.toFixed(2)}px, ${(py + dy).toFixed(2)}px, 0)${tilt3d}${l.base ? ` ${l.base}` : ""}`;
      });
      const settling = Math.abs(target.x - cur.x) > 0.001 || Math.abs(target.y - cur.y) > 0.001 || Math.abs((tiltRef.current ? 1 : 0) - tiltK) > 0.01;
      if (settling) raf = requestAnimationFrame(write);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(write);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      target.x = (e.clientX / window.innerWidth) * 2 - 1;
      target.y = (e.clientY / window.innerHeight) * 2 - 1;
      kick();
    };
    measure();
    kick();
    window.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("pointermove", onMove, { passive: true });
    const onResize = () => {
      measure();
      kick();
    };
    window.addEventListener("resize", onResize);
    const ro = new ResizeObserver(() => {
      measure();
      kick();
    });
    ro.observe(el);
    const kicker = window.setInterval(kick, 400); // a late layer registration, or a tilt toggle, still gets written
    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(kicker);
      window.removeEventListener("scroll", kick);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      ro.disconnect();
    };
  }, [reduced, fine]);

  const api: StageApi = {
    register(el, cfg) {
      const entry: Registered = { el, ...cfg };
      layers.current.add(entry);
      return () => {
        layers.current.delete(entry);
        el.style.transform = "";
      };
    },
  };

  return (
    <StageContext value={api}>
      <div ref={root} className={className} style={style}>
        {children}
      </div>
    </StageContext>
  );
}

export function ParallaxLayer({
  children,
  className,
  style,
  depth = 1,
  pointer = 0,
  tilt = 0,
  base = "",
  fixed = false,
  ...rest
}: {
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  depth?: number;
  pointer?: number;
  tilt?: number;
  base?: string;
  /** the layer sits in a position:fixed backdrop: it then moves up at `depth` times the scroll instead of lagging a scrolling layer */
  fixed?: boolean;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "style" | "className" | "children">) {
  const ref = useRef<HTMLDivElement>(null);
  const stage = useContext(StageContext);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !stage) return;
    return stage.register(el, { depth, pointer, tilt, base, fixed });
  }, [stage, depth, pointer, tilt, base, fixed]);
  return (
    <div ref={ref} className={className} style={{ willChange: "transform", ...style }} {...rest}>
      {children}
    </div>
  );
}
