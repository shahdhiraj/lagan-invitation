import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { pickTriplet } from "@/lib/format";
import type { InviteMemory, Locale } from "@/lib/types";
import type { CardShape } from "./cardShapes";
import { SectionHeading } from "./AnimatedCard";
import { ShapedFrame } from "./ShapedFrame";

gsap.registerPlugin(ScrollTrigger);

type Labels = {
  title: string;
  body: string;
  prev: string;
  next: string;
  open: string;
  close: string;
  goTo: string;
  of: string;
  credits: string;
};

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Horizontal curved 3D photo strip replicating Nimtto Saubhagya `#wall` / `.sbh-strip.is-arc`:
 * - Cylindrical 3D arc projection (`x = f * sin(i)`, `z = f * (1 - cos(i))`, `rotateY = -i * 57.3deg`)
 * - Smooth entrance fan-out via GSAP ScrollTrigger (`k: 0 -> 1`)
 * - Kinetic pointer drag with momentum & horizontal mouse-wheel scroll
 * - Prev / Next arc snap buttons + dynamic progress bar + lightbox dialog
 */
export function PhotoStrip({
  photos,
  lang,
  shape = "temple",
  labels,
}: {
  photos: InviteMemory[];
  lang: Locale;
  shape?: CardShape;
  labels: Labels;
}) {
  const secRef = useRef<HTMLElement>(null);
  const rowRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<(HTMLDivElement | null)[]>([]);
  const barRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [activeIdx, setActiveIdx] = useState(0);
  const [openPhoto, setOpenPhoto] = useState<number | null>(null);
  const n = photos.length;
  const isArc = n >= 3 && !reducedMotion();
  const caption = (m: InviteMemory) => pickTriplet(lang, m.caption_en, m.caption_ne, m.caption_hi);

  // Imperative 3D arc controller refs
  const snapFnRef = useRef<((idx: number, duration?: number) => void) | null>(null);

  useEffect(() => {
    const row = rowRef.current;
    const sec = secRef.current;
    if (!row || !sec) return;

    const cells = itemsRef.current.slice(0, n).filter(Boolean) as HTMLDivElement[];
    if (!isArc) return;

    const widths: number[] = [];
    const centers: number[] = [];
    let radius = 1000;
    let curCenterIdx = 0;
    const state = { off: 0, k: 0 };
    let tween: gsap.core.Tween | null = null;
    let raf = 0;

    const measure = () => {
      const vw = row.clientWidth;
      const isDesktop = vw >= 760;
      const gap = isDesktop ? 30 : 18;
      radius = isDesktop ? Math.max(1000, vw * 0.8) : Math.max(380, vw * 1.02);
      row.style.perspective = `${isDesktop ? 1700 : 950}px`;

      let cursor = 0;
      cells.forEach((el, idx) => {
        const w = el.offsetWidth || 230;
        widths[idx] = w;
        centers[idx] = cursor + w / 2;
        cursor += w + gap;
      });
      state.off = centers[curCenterIdx] ?? 0;
    };

    const nearest = (off: number) =>
      centers.reduce((best, c, i) => (Math.abs(c - off) < Math.abs(centers[best] - off) ? i : best), 0);

    const draw = () => {
      raf = 0;
      const k = state.k;
      cells.forEach((el, idx) => {
        const dx = centers[idx] - state.off;
        const theta = dx / radius;
        const absT = Math.abs(theta);
        if (absT > 1.2) {
          el.style.visibility = "hidden";
          return;
        }
        el.style.visibility = "visible";
        const x = dx * (1 - k) + radius * Math.sin(theta) * k;
        const z = radius * (1 - Math.cos(theta)) * k;
        const rotY = -theta * k * 57.2958;
        el.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg)`;
        el.style.opacity = Math.max(0, 1 - absT * 0.62).toFixed(3);
      });

      const nextCenter = nearest(state.off);
      if (nextCenter !== curCenterIdx) {
        curCenterIdx = nextCenter;
        setActiveIdx(nextCenter);
      }

      if (barRef.current && n > 1) {
        const norm = (state.off - centers[0]) / (centers[n - 1] - centers[0] || 1);
        const clamped = Math.max(0, Math.min(1, norm));
        barRef.current.style.width = `${(100 / n).toFixed(2)}%`;
        barRef.current.style.transform = `translateX(${(clamped * (n - 1) * 100).toFixed(2)}%)`;
      }
    };

    const scheduleDraw = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };

    const clampOff = (v: number) => Math.max(centers[0] - 90, Math.min(centers[n - 1] + 90, v));

    const snapTo = (targetIdx: number, duration = 0.6) => {
      const clampedIdx = Math.max(0, Math.min(n - 1, targetIdx));
      const targetOff = centers[clampedIdx];
      tween?.kill();
      tween = gsap.to(state, {
        off: targetOff,
        duration,
        ease: "power3.out",
        onUpdate: scheduleDraw,
      });
    };
    snapFnRef.current = snapTo;

    measure();
    draw();

    let fanned = false;
    const fanOut = () => {
      if (fanned) return;
      fanned = true;
      measure();
      gsap.fromTo(row, { opacity: 0.4 }, { opacity: 1, duration: 0.5, ease: "power1.out" });
      gsap.to(state, { k: 1, duration: 1.05, ease: "power3.out", onUpdate: scheduleDraw });
    };

    if (row.getBoundingClientRect().top < window.innerHeight * 0.96) {
      fanned = true;
      state.k = 1;
      row.style.opacity = "1";
      draw();
    }

    const io =
      !fanned && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries) => {
              if (entries.some((e) => e.isIntersecting || e.boundingClientRect.top < window.innerHeight)) {
                fanOut();
                io?.disconnect();
              }
            },
            { threshold: 0.02, rootMargin: "100px 0px" },
          )
        : null;
    io?.observe(row);

    let lastW = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== lastW) {
        lastW = window.innerWidth;
        measure();
        scheduleDraw();
      }
    };
    window.addEventListener("resize", onResize);

    // Drag gesture with velocity inertia
    let drag: { x: number; y: number; off: number; t: number; lx: number } | null = null;
    let dragged = false;
    let vel = 0;

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      tween?.kill();
      drag = { x: e.clientX, y: e.clientY, off: state.off, t: performance.now(), lx: e.clientX };
      dragged = false;
      vel = 0;
    };

    const onMove = (e: PointerEvent) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (!dragged) {
        if (Math.abs(dx) < 7) return;
        if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) {
          drag = null;
          return;
        }
        dragged = true;
        row.classList.add("is-dragging");
      }
      const now = performance.now();
      vel = 0.7 * vel + 0.3 * ((e.clientX - drag.lx) / Math.max(1, now - drag.t));
      drag.lx = e.clientX;
      drag.t = now;
      state.off = clampOff(drag.off - dx * 1.15);
      scheduleDraw();
    };

    const onUp = () => {
      if (!drag) return;
      drag = null;
      row.classList.remove("is-dragging");
      if (dragged) {
        snapTo(nearest(clampOff(state.off - vel * 320)), 0.7);
      }
    };

    // Intercept click if user just dragged or clicked a non-active card (snap to center instead of lightbox)
    const onClickCapture = (e: MouseEvent) => {
      const card = (e.target as HTMLElement)?.closest(".sbh-strip__it");
      if (dragged) {
        e.stopPropagation();
        e.preventDefault();
        dragged = false;
        return;
      }
      if (card) {
        const idx = cells.indexOf(card as HTMLDivElement);
        if (idx !== -1 && idx !== curCenterIdx) {
          e.stopPropagation();
          e.preventDefault();
          snapTo(idx);
        }
      }
    };

    let wheelTimer = 0;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      tween?.kill();
      state.off = clampOff(state.off + e.deltaX);
      scheduleDraw();
      window.clearTimeout(wheelTimer);
      wheelTimer = window.setTimeout(() => snapTo(nearest(state.off), 0.5), 140);
    };

    row.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    row.addEventListener("click", onClickCapture, true);
    row.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      io?.disconnect();
      tween?.kill();
      cancelAnimationFrame(raf);
      window.clearTimeout(wheelTimer);
      window.removeEventListener("resize", onResize);
      row.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      row.removeEventListener("click", onClickCapture, true);
      row.removeEventListener("wheel", onWheel);
    };
  }, [isArc, n]);

  const openLightbox = (idx: number) => {
    setOpenPhoto(idx);
    dialogRef.current?.showModal();
  };

  const closeLightbox = () => {
    dialogRef.current?.close();
    setOpenPhoto(null);
  };

  const currentPhoto = openPhoto != null ? photos[openPhoto] : null;

  return (
    <section
      ref={secRef}
      id="wall"
      aria-labelledby="wall-title"
      className={`sbh-strip relative w-full overflow-hidden py-14 sm:py-20 ${isArc ? "is-arc" : ""}`}
    >
      <div className="mx-auto max-w-xl px-4">
        <SectionHeading id="wall-title" title={labels.title} subtitle={labels.body} tone="stage" />
      </div>

      {/* Horizontal Arc Track */}
      <div className="sbh-strip__wrap relative mt-8 w-full">
        <button
          type="button"
          className="sbh-strip__b sbh-strip__b--prev"
          disabled={activeIdx === 0}
          onClick={() => snapFnRef.current?.(activeIdx - 1)}
          aria-label={labels.prev}
        >
          <span aria-hidden="true">‹</span>
        </button>

        <div
          ref={rowRef}
          tabIndex={0}
          role="region"
          aria-label={labels.title}
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") {
              e.preventDefault();
              snapFnRef.current?.(activeIdx + 1);
            } else if (e.key === "ArrowLeft") {
              e.preventDefault();
              snapFnRef.current?.(activeIdx - 1);
            }
          }}
          className={`sbh-strip__row select-none focus:outline-none ${
            isArc ? "h-[380px] sm:h-[430px]" : "flex justify-center gap-6 overflow-x-auto px-6 py-4"
          }`}
        >
          {photos.map((p, i) => (
            <div
              key={`${p.src}-${i}`}
              ref={(el) => {
                itemsRef.current[i] = el;
              }}
              className="sbh-strip__it shrink-0"
            >
              <button
                type="button"
                tabIndex={!isArc || i === activeIdx ? 0 : -1}
                onClick={() => openLightbox(i)}
                className="group relative block w-52 sm:w-64 focus:outline-none focus-visible:ring-2 focus-visible:ring-trim"
                aria-label={`${caption(p)} (${p.year}): ${labels.open}`}
              >
                <ShapedFrame
                  shape={shape}
                  className="aspect-[4/5] w-full shadow-2xl transition-transform duration-500 group-hover:scale-[1.03]"
                >
                  <img
                    src={p.src}
                    alt=""
                    loading={i < 5 ? "eager" : "lazy"}
                    draggable={false}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.08]"
                    style={{ objectPosition: p.focus }}
                  />
                  <span className="inv-memory-shine" aria-hidden="true" />
                  <span className="inv-memory-year">{p.year}</span>
                </ShapedFrame>
                <p className="mt-3 line-clamp-2 text-center text-xs font-medium text-on-stage transition-opacity group-hover:opacity-80 sm:text-sm">
                  {caption(p)}
                </p>
              </button>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="sbh-strip__b sbh-strip__b--next"
          disabled={activeIdx >= n - 1}
          onClick={() => snapFnRef.current?.(activeIdx + 1)}
          aria-label={labels.next}
        >
          <span aria-hidden="true">›</span>
        </button>
      </div>

      {/* Progress Bar */}
      <div className="sbh-strip__bar mt-5" aria-hidden="true">
        <i
          ref={barRef}
          style={{
            width: `${(100 / Math.max(1, n)).toFixed(2)}%`,
            transition: "transform 0.15s ease-out",
          }}
        />
      </div>

      {/* Lightbox Dialog */}
      <dialog
        ref={dialogRef}
        className="inv-lightbox"
        aria-label={labels.title}
        onClick={(e) => {
          if (e.target === dialogRef.current) closeLightbox();
        }}
        onCancel={closeLightbox}
      >
        {currentPhoto && (
          <div className="inv-lb-inner">
            <div className="inv-lb-stage">
              <img
                src={currentPhoto.src}
                alt={caption(currentPhoto)}
                className="inv-lb-img"
                style={{ objectPosition: currentPhoto.focus }}
              />
            </div>
            <div className="inv-lb-cap">
              <p className="font-display text-xl text-on-stage">{caption(currentPhoto)}</p>
              <p className="text-xs text-on-stage/80">{currentPhoto.year}</p>
              {currentPhoto.place_en && (
                <p className="mt-0.5 text-xs text-on-stage/90">
                  {pickTriplet(lang, currentPhoto.place_en, currentPhoto.place_ne, currentPhoto.place_hi)}
                </p>
              )}
            </div>
            <div className="inv-lb-nav mt-3 flex justify-center gap-3">
              <button
                type="button"
                className="inv-lb-btn"
                onClick={() => setOpenPhoto((prev) => (prev != null ? (prev - 1 + n) % n : 0))}
                aria-label={labels.prev}
              >
                <svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6" /></svg>
              </button>
              <button
                type="button"
                className="inv-lb-btn"
                onClick={closeLightbox}
                aria-label={labels.close}
              >
                <svg viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
              <button
                type="button"
                className="inv-lb-btn"
                onClick={() => setOpenPhoto((prev) => (prev != null ? (prev + 1) % n : 0))}
                aria-label={labels.next}
              >
                <svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
