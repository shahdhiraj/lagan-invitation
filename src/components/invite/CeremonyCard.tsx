import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { insetPath, shapeGeometry, type CardShape } from "./cardShapes";
import type { Reveal } from "./designs/meta";

gsap.registerPlugin(ScrollTrigger);

const prefersReduced = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Ceremony animation card combining each design's bespoke SVG silhouette (`cardShapes.ts`),
 * door/curtain/iris/unfold/rise/drop reveal transition, self-drawing double gold contour stroke,
 * smooth staggered GSAP entrance of inner content blocks, and 3D mouse hover sheen.
 */
export function CeremonyCard({
  children, label, reveal, shape, paper = "", className = "",
}: {
  children: ReactNode;
  label: string;
  reveal: Reveal;
  shape: CardShape;
  /** Paper texture classes (inv-paper …) */
  paper?: string;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const art = useRef<HTMLElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [pending, setPending] = useState(false);
  const [box, setBox] = useState<{ w: number; h: number; padTop: number; padBottom: number; padX: number } | null>(null);

  useLayoutEffect(() => {
    const el = inner.current;
    if (!el) return;
    const measure = () => {
      const w = el.offsetWidth;
      const ch = el.offsetHeight;
      if (!w || !ch) return;
      const { padTop, padBottom, padX } = shapeGeometry(shape, w, ch + 100);
      setBox((b) =>
        b && b.w === w && Math.abs(b.h - (ch + padTop + padBottom)) < 0.5
          ? b
          : { w, h: ch + padTop + padBottom, padTop, padBottom, padX },
      );
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [shape]);

  const geo = useMemo(() => {
    if (!box) return null;
    return { outer: shapeGeometry(shape, box.w, box.h).d, inner: insetPath(shape, box.w, box.h, 7) };
  }, [box, shape]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window)) return;
    if (prefersReduced()) return;
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.94 && r.bottom > 0) return;

    setPending(true);
    let settled = false;
    const unlock = () => {
      if (settled) return;
      settled = true;
      setPending(false);
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting || e.boundingClientRect.top < window.innerHeight)) {
          window.setTimeout(unlock, 90);
          io.disconnect();
        }
      },
      { threshold: 0.01, rootMargin: "100px 0px" },
    );
    io.observe(el);
    return () => {
      settled = true;
      io.disconnect();
    };
  }, []);

  // GSAP staggered entrance of inner details once the card becomes revealed (`pending === false`)
  useEffect(() => {
    const el = inner.current;
    if (!el || pending || prefersReduced()) return;

    const ctx = gsap.context(() => {
      const items = el.querySelectorAll(".inv-ce-stagger > *");
      if (!items.length) return;
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          gsap.set(items, { clearProps: "transform,opacity" });
        },
      });
      tl.fromTo(items, { y: 14, opacity: 0.45 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05 }, 0.08);
    }, el);

    return () => ctx.revert();
  }, [pending]);

  function track(e: PointerEvent<HTMLElement>) {
    const el = art.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.setAttribute("data-tracking", "");
    el.style.setProperty("--ry", `${((x - 0.5) * 7).toFixed(2)}deg`);
    el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
    el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  }
  function settle() {
    const el = art.current;
    if (!el) return;
    el.removeAttribute("data-tracking");
    el.style.setProperty("--ry", "0deg");
  }

  const doors = reveal === "doors";
  const leaf =
    "pointer-events-none absolute inset-y-0 w-1/2 border-trim/80 bg-[linear-gradient(90deg,#7a150f,#a3221a_55%,#8e1b14)] transition-[transform,opacity] duration-[1100ms] ease-[cubic-bezier(.6,.04,.3,1)]";

  return (
    <div ref={ref} className={`inv-card-wrap ${className}`}>
      <article
        ref={art}
        aria-label={label}
        data-pending={pending ? "" : undefined}
        className={`inv-card ${doors ? "" : `inv-reveal inv-reveal-${reveal}`}`}
        onPointerMove={track}
        onPointerLeave={settle}
      >
        <div
          className={`inv-card-body ${paper}`}
          style={{
            clipPath: geo ? `path('${geo.outer}')` : undefined,
            paddingTop: box?.padTop,
            paddingBottom: box?.padBottom,
            paddingInline: box?.padX,
            perspective: doors ? "900px" : undefined,
          }}
        >
          <div ref={inner}>{children}</div>
          {doors && (
            <>
              <span
                aria-hidden="true"
                className={`${leaf} left-0 origin-left border-r`}
                style={{ transform: pending ? "rotateY(0deg)" : "rotateY(-105deg)", opacity: pending ? 1 : 0 }}
              >
                <DoorDetail side="left" />
              </span>
              <span
                aria-hidden="true"
                className={`${leaf} right-0 origin-right border-l`}
                style={{ transform: pending ? "rotateY(0deg)" : "rotateY(105deg)", opacity: pending ? 1 : 0 }}
              >
                <DoorDetail side="right" />
              </span>
            </>
          )}
          {reveal === "curtain" && (
            <>
              <span aria-hidden="true" className="inv-curtain inv-curtain-l" />
              <span aria-hidden="true" className="inv-curtain inv-curtain-r" />
            </>
          )}
          <span aria-hidden="true" className="inv-card-sheen" />
        </div>
        {geo && box && (
          <svg className="inv-card-line" width={box.w} height={box.h} viewBox={`0 0 ${box.w} ${box.h}`} aria-hidden="true">
            <path d={geo.outer} pathLength={1} stroke="var(--color-trim)" strokeWidth="2" strokeLinejoin="round" />
            <path d={geo.inner} pathLength={1} transform="translate(7 7)" stroke="var(--color-trim)" strokeWidth="1" strokeOpacity="0.55" strokeLinejoin="round" style={{ animationDelay: "0.25s" }} />
          </svg>
        )}
      </article>
    </div>
  );
}

function DoorDetail({ side }: { side: "left" | "right" }) {
  return (
    <>
      <span className="absolute inset-x-4 bottom-6 top-[38%] rounded-md border border-trim/70" />
      <span className="absolute inset-x-6 bottom-10 top-[46%] rounded-sm border border-on-stage/40" />
      <span className={`absolute top-1/2 h-5 w-5 -translate-y-1/2 rounded-full border-[3px] border-trim ${side === "left" ? "right-2" : "left-2"}`} />
    </>
  );
}
