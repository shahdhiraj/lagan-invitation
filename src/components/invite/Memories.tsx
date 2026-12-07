import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { fmt } from "@/i18n";
import { isDeva, num, pickTriplet, toNeDigits } from "@/lib/format";
import type { InviteMemory, Locale } from "@/lib/types";
import type { CardShape } from "./cardShapes";
import { ShapedFrame } from "./ShapedFrame";

gsap.registerPlugin(ScrollTrigger);

type Labels = {
  title: string;
  body: string;
  open: string;
  prev: string;
  next: string;
  close: string;
  of: string;
  credits: string;
  goTo: string;
  yearRail: string;
  filmstrip: string;
  showPhoto: string;
  story: string;
};

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function Pin() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" className="inline-block shrink-0">
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.3" fill="currentColor" />
    </svg>
  );
}

/** Traditional marigold festoon draped along the gallery header. */
function ToranGarland() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 overflow-hidden h-14 sm:h-18 opacity-90 z-20" aria-hidden="true">
      <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 70">
        {Array.from({ length: 10 }, (_, i) => {
          const x0 = i * 100;
          const xc = x0 + 50;
          const x1 = x0 + 100;
          return (
            <g key={i}>
              <path d={`M${x0} 0 Q${xc} 48 ${x1} 0`} fill="none" stroke="#7a0c16" strokeWidth="2.5" />
              <path d={`M${x0} 0 Q${xc} 45 ${x1} 0`} fill="none" stroke="#d4a537" strokeWidth="1.2" strokeDasharray="3 3" />
              {[0.15, 0.35, 0.5, 0.65, 0.85].map((t, j) => {
                const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * xc + t * t * x1;
                const y = (1 - t) * (1 - t) * 0 + 2 * (1 - t) * t * 45 + t * t * 0;
                const colors = ["#f08c1a", "#f7b733", "#e8a317", "#c0392b"];
                return (
                  <circle key={j} cx={x} cy={y} r={j === 2 ? 7 : 5.5} fill={colors[j % 4]} stroke="#8a0e1a" strokeWidth="0.8" />
                );
              })}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * 3D Coverflow photo gallery replicating the Nimtto Saubhagya animation:
 * - Precise 3D perspective projection (`perspective: 1300px`, `rotateY(-50deg)`, `translate3d(..., 0, -250px)`)
 * - Pinned ScrollTrigger scrub on vertical page scroll
 * - Smooth drag, arrow buttons, dot navigation, and direct mouse wheel response
 * - Center card elevated with glowing double gold frame
 */
export function Memories({
  memories,
  lang,
  shape,
  labels,
  isPinned = true,
}: {
  memories: InviteMemory[];
  lang: Locale;
  shape: CardShape;
  labels: Labels;
  isPinned?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const deck = useRef<HTMLUListElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const thumbs = useRef<(HTMLButtonElement | null)[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);

  const [active, setActive] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [dir, setDir] = useState(0);
  const swipeX = useRef<number | null>(null);
  const n = memories.length;

  const t = (en?: string, ne?: string, hi?: string) => pickTriplet(lang, en, ne, hi);
  const caption = (m: InviteMemory) => pickTriplet(lang, m.caption_en, m.caption_ne, m.caption_hi);
  const years = useMemo(() => [...new Set(memories.map((m) => m.year))], [memories]);
  const digits = (v: number) => {
    const s = String(v).padStart(2, "0");
    return isDeva(lang) ? toNeDigits(s) : s;
  };

  const posRef = useRef(0);
  const targetRef = useRef(0);
  const rafRef = useRef(0);
  const triggerRef = useRef<ScrollTrigger | null>(null);

  // Core render function matching Nimtto Saubhagya 3D Coverflow formula
  const renderCards = (currentPos: number) => {
    const stEl = stage.current;
    if (!stEl || n === 0) return;

    const w = stEl.clientWidth;
    const h = stEl.clientHeight || 560;
    const isDesktop = w >= 768;
    const wanted = isDesktop
      ? Math.min(360, Math.max(250, Math.min(w * 0.27, h * 0.62)))
      : Math.min(w * 0.72, 290);
    // a 4:5 photo and its caption, centred at 52% of the deck, must fit under the heading
    const deckHeight = deck.current?.clientHeight || h;
    const cardWidth = Math.max(150, Math.min(wanted, (deckHeight * 0.96 - 60) * 0.8));
    const cardHeight = Math.round(h * (isDesktop ? 0.62 : 0.54));

    stEl.style.setProperty("--cf-card-w", `${cardWidth}px`);
    stEl.style.setProperty("--cf-card-h", `${cardHeight}px`);

    items.current.forEach((item, idx) => {
      if (!item) return;
      const r = idx - currentPos;
      const dist = Math.abs(r);

      // Hide distant cards outside viewport
      if (dist > 2.8) {
        item.style.visibility = "hidden";
        return;
      }
      item.style.visibility = "visible";

      // Nimtto 3D spatial transformation
      const sign = Math.sign(r);
      const o = sign * Math.min(dist, 1);
      const x = o * cardWidth * (isDesktop ? 0.98 : 1.12) + (dist > 1 ? sign * (dist - 1) * cardWidth * 0.56 : 0);
      const z = -Math.min(dist, 2.6) * (isDesktop ? 250 : 190);
      const rotY = -o * 50;

      item.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(2)}deg)`;
      item.style.opacity = isDesktop
        ? dist <= 1
          ? (1 - dist * 0.2).toFixed(3)
          : Math.max(0, 0.8 - (dist - 1) * 1.7).toFixed(3)
        : Math.max(0, 1 - dist * dist * 1.02).toFixed(3);
      item.style.zIndex = String(50 - Math.round(dist * 10));

      const isActive = Math.round(currentPos) === idx;
      if (isActive) {
        item.setAttribute("data-active", "");
      } else {
        item.removeAttribute("data-active");
      }
    });

    const activeIdx = Math.max(0, Math.min(n - 1, Math.round(currentPos)));
    setActive(activeIdx);
  };

  const goTo = (targetIndex: number, animate = true) => {
    const clamped = Math.max(0, Math.min(n - 1, targetIndex));
    targetRef.current = clamped;

    if (!animate || reducedMotion()) {
      posRef.current = clamped;
      renderCards(clamped);
      return;
    }

    cancelAnimationFrame(rafRef.current);
    let lastTime = performance.now();

    const loop = (time: number) => {
      const dt = Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;
      const diff = targetRef.current - posRef.current;
      if (Math.abs(diff) < 0.005) {
        posRef.current = targetRef.current;
        renderCards(posRef.current);
        return;
      }
      posRef.current += diff * (1 - Math.exp(-dt * 9.5));
      renderCards(posRef.current);
      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  };

  const scrollToCard = (targetIndex: number) => {
    const clamped = Math.max(0, Math.min(n - 1, targetIndex));
    if (triggerRef.current && isPinned && !reducedMotion()) {
      const trig = triggerRef.current;
      const targetScrollY = trig.start + (trig.end - trig.start) * (clamped / (n - 1));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const lenis = (window as any).__lenis;
      if (lenis) {
        lenis.scrollTo(targetScrollY, { duration: 0.6 });
      } else {
        window.scrollTo({ top: targetScrollY, behavior: "smooth" });
      }
    } else {
      goTo(clamped);
    }
  };

  const step = (delta: number) => {
    scrollToCard(Math.round(posRef.current) + delta);
  };

  // GSAP ScrollTrigger pinning and scrub integration on spacious desktop screens
  useEffect(() => {
    const rootEl = root.current;
    const stageEl = stage.current;
    if (!rootEl || !stageEl || !isPinned || n <= 1 || reducedMotion()) return;
    if (window.innerWidth < 1024 || window.innerHeight < 760) return;
    // sized to the screen before ScrollTrigger measures it
    stageEl.dataset.pinned = "";
    renderCards(posRef.current);

    const ctx = gsap.context(() => {
      const scrubDistance = Math.min(2000, Math.round((n - 1) * 240));
      const trigger = ScrollTrigger.create({
        trigger: rootEl,
        start: "top top",
        end: () => `+=${scrubDistance}`,
        pin: stageEl,
        scrub: 0.5,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        snap: {
          snapTo: 1 / (n - 1),
          inertia: false,
          duration: { min: 0.2, max: 0.45 },
          delay: 0.06,
          ease: "power2.inOut",
        },
        onUpdate: (self) => {
          const floatIdx = self.progress * (n - 1);
          posRef.current = floatIdx;
          targetRef.current = floatIdx;
          renderCards(floatIdx);
        },
      });
      triggerRef.current = trigger;
    }, rootEl);

    return () => {
      ctx.revert();
      delete stageEl.dataset.pinned;
      triggerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, isPinned]);

  // Pointer drag & horizontal trackpad wheel interaction
  useLayoutEffect(() => {
    const el = stage.current;
    if (!el || n === 0) return;

    renderCards(posRef.current);

    let down: { x: number; p0: number; stepPx: number; moved: boolean; vx: number; lx: number; lt: number; id: number } | null = null;
    let suppressClick = false;

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      const w = el.clientWidth;
      const stepPx = Math.max(160, w * 0.28);
      down = { x: e.clientX, p0: posRef.current, stepPx, moved: false, vx: 0, lx: e.clientX, lt: e.timeStamp, id: e.pointerId };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      const dx = e.clientX - down.x;
      if (!down.moved) {
        if (Math.abs(dx) < 8) return;
        down.moved = true;
        el.setPointerCapture(e.pointerId);
      }
      const dtm = Math.max(1, e.timeStamp - down.lt);
      down.vx = 0.8 * down.vx + 0.2 * ((e.clientX - down.lx) / dtm);
      down.lx = e.clientX;
      down.lt = e.timeStamp;

      const newPos = Math.max(-0.2, Math.min(n - 0.8, down.p0 - dx / down.stepPx));
      posRef.current = newPos;
      targetRef.current = newPos;
      renderCards(newPos);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!down || e.pointerId !== down.id) return;
      const was = down;
      down = null;
      if (!was.moved) return;

      suppressClick = true;
      setTimeout(() => { suppressClick = false; }, 50);

      const carry = Math.max(-1.5, Math.min(1.5, (-was.vx * 200) / was.stepPx));
      scrollToCard(Math.round(posRef.current + carry));
    };

    const onClick = (e: MouseEvent) => {
      if (suppressClick) {
        e.stopPropagation();
        e.preventDefault();
      }
    };

    let wheelAt = 0;
    const onWheel = (e: WheelEvent) => {
      // Direct trackpad horizontal scrub
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        if (Math.abs(e.deltaX) < 8) return;
        if (e.timeStamp - wheelAt < 200) return;
        wheelAt = e.timeStamp;
        scrollToCard(Math.round(posRef.current) + (e.deltaX > 0 ? 1 : -1));
      }
    };

    el.addEventListener("pointerdown", onPointerDown);
    el.addEventListener("pointermove", onPointerMove);
    el.addEventListener("pointerup", onPointerUp);
    el.addEventListener("pointercancel", onPointerUp);
    el.addEventListener("click", onClick, true);
    el.addEventListener("wheel", onWheel, { passive: true });

    const onResize = () => renderCards(posRef.current);
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(rafRef.current);
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("wheel", onWheel);
      window.removeEventListener("resize", onResize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  const showPhoto = (i: number) => {
    setDir(0);
    setOpen(i);
    dialog.current?.showModal();
  };

  const current = open == null ? null : memories[open];
  const now = memories[active] ?? memories[0];

  return (
    <section ref={root} id="photos" aria-labelledby="memories-h" className="sbh-cf relative w-full overflow-hidden">
      <div ref={stage} className="inv-cf-3d-stage relative flex flex-col justify-between py-8 px-4 select-none">
        <ToranGarland />

        {/* Section Header */}
        <div className="relative z-30 pt-6 text-center text-on-stage">
          <h2 id="memories-h" className="font-display text-3xl sm:text-4xl text-on-stage drop-shadow-md">
            {labels.title}
          </h2>
          <p className="mt-1 text-sm sm:text-base text-on-stage/85">
            {labels.body}
          </p>
        </div>

        {/* 3D Perspective Card Deck */}
        <div className="inv-cf-3d-view relative my-auto h-[64vh] min-h-[380px] max-h-[560px] w-full">
          <ul ref={deck} className="inv-cf-3d-deck" role="list">
            {memories.map((m, i) => (
              <li
                key={m.src}
                ref={(el) => { items.current[i] = el; }}
                className="inv-cf-3d-item"
                data-active={active === i ? "" : undefined}
              >
                <button
                  type="button"
                  tabIndex={active === i ? 0 : -1}
                  onClick={() => (active === i ? showPhoto(i) : scrollToCard(i))}
                  className="inv-memory-btn group relative block w-full focus:outline-none"
                  aria-label={active === i ? `${caption(m)} (${m.year}): ${labels.open}` : `${caption(m)} (${m.year}): ${fmt(labels.goTo, { n: i + 1 }, lang)}`}
                >
                  <ShapedFrame shape={shape} className="aspect-[4/5] w-full shadow-2xl">
                    <img
                      src={m.src}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      className="inv-memory-img h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      style={{ objectPosition: m.focus }}
                    />
                    <span className="inv-memory-shine" aria-hidden="true" />
                    <span className="inv-memory-year">{m.year}</span>
                  </ShapedFrame>
                </button>
                <p className="inv-memory-cap mt-3 text-center text-sm font-medium text-on-stage drop-shadow" lang={lang}>
                  {caption(m)}
                </p>
              </li>
            ))}
          </ul>

          {/* Left / Right Arrow Buttons */}
          <button
            type="button"
            className="inv-cf-arrow-3d"
            data-side="prev"
            onClick={() => step(-1)}
            aria-label={labels.prev}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-2" aria-hidden="true">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            className="inv-cf-arrow-3d"
            data-side="next"
            onClick={() => step(1)}
            aria-label={labels.next}
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-2" aria-hidden="true">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>

        {/* Bottom Details Panel & Hint */}
        <div className="relative z-30 pb-2">
          {now && (
            <div className="inv-mem-panel mx-auto max-w-sm text-center text-on-stage" key={active}>
              <p className="inv-mem-count text-xs tracking-wider opacity-80" aria-hidden="true">
                <b>{digits(active + 1)}</b><span> / {digits(n)}</span>
              </p>
              {t(now.place_en, now.place_ne) && (
                <p className="inv-mem-place mt-1 text-xs sm:text-sm font-semibold text-on-stage/90">
                  <Pin /> {t(now.place_en, now.place_ne)}
                </p>
              )}
              {t(now.story_en, now.story_ne) && (
                <p className="inv-mem-story mt-1 text-xs sm:text-sm leading-relaxed opacity-90">
                  {t(now.story_en, now.story_ne)}
                </p>
              )}
            </div>
          )}

          {/* Year Rail */}
          {years.length > 1 && (
            <div className="inv-years mt-3 flex justify-center gap-1.5" role="group" aria-label={labels.yearRail}>
              {years.map((y) => {
                const first = memories.findIndex((m) => m.year === y);
                const on = now && now.year === y;
                return (
                  <button
                    key={y}
                    type="button"
                    className="inv-year text-xs px-3 py-1 rounded-full border border-on-stage/40 text-on-stage hover:bg-on-stage/15"
                    aria-pressed={on}
                    onClick={() => scrollToCard(first)}
                  >
                    {y}
                  </button>
                );
              })}
            </div>
          )}

          {/* Dots Indicator */}
          <div className="mt-2.5 flex justify-center" role="group" aria-label={labels.title}>
            {memories.map((m, i) => (
              <button
                key={m.src}
                type="button"
                className="inv-dot-hit p-1.5"
                aria-label={fmt(labels.goTo, { n: i + 1 }, lang)}
                aria-current={active === i ? "true" : undefined}
                onClick={() => scrollToCard(i)}
              >
                <span className="inv-dot" data-on={active === i ? "" : undefined} />
              </button>
            ))}
          </div>

          <p className="inv-cf-hint mt-2 text-center text-xs text-on-stage/75">
            {lang === "hi" ? "देखने के लिए स्क्रॉल या स्वाइप करें" : lang === "ne" ? "घुमाउन स्क्रोल गर्नुहोस् वा स्वाइप गर्नुहोस्" : "Scroll or swipe to explore"}
          </p>
        </div>
      </div>

      {/* Credits */}
      <details className="mx-auto my-3 max-w-sm text-center text-[12px] text-on-stage/75">
        <summary className="inline-flex min-h-9 cursor-pointer items-center underline underline-offset-4">{labels.credits}</summary>
        <ul className="mt-1 space-y-1 pb-2">
          {memories.filter((m) => m.credit).map((m) => (
            <li key={m.src}>
              {caption(m)}: {m.credit!.author},{" "}
              <a href={m.credit!.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:opacity-80">{m.credit!.licence}</a>
            </li>
          ))}
        </ul>
      </details>

      {/* Lightbox Dialog */}
      <dialog
        ref={dialog}
        className="inv-lightbox"
        aria-label={labels.title}
        onClose={() => setOpen(null)}
        onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") setOpen((o) => (o == null ? null : (o + 1) % n));
          if (e.key === "ArrowLeft") setOpen((o) => (o == null ? null : (o - 1 + n) % n));
        }}
      >
        {current && open != null && (
          <div
            className="inv-lb-inner"
            onPointerDown={(e) => { swipeX.current = e.clientX; }}
            onPointerUp={(e) => {
              if (swipeX.current == null) return;
              const dx = e.clientX - swipeX.current;
              swipeX.current = null;
              if (Math.abs(dx) > 50) setOpen((open + (dx < 0 ? 1 : -1) + n) % n);
            }}
          >
            <div className="inv-lb-stage">
              <img key={open} src={current.src} alt="" draggable={false} className="inv-lb-img" data-dir={dir} />
            </div>
            <div className="inv-lb-cap" lang={lang}>
              <span className="font-display text-2xl">{caption(current)}</span>
              <span className="text-sm text-on-stage/80">
                {current.year} · {fmt(labels.of, { n: num(open + 1, lang), total: num(n, lang) }, lang)}
                {t(current.place_en, current.place_ne, current.place_hi) && <> · <Pin /> {t(current.place_en, current.place_ne, current.place_hi)}</>}
              </span>
              {t(current.story_en, current.story_ne, current.story_hi) && <span className="inv-lb-story">{t(current.story_en, current.story_ne, current.story_hi)}</span>}
            </div>
            <ul className="inv-lb-strip" role="list" aria-label={labels.filmstrip}>
              {memories.map((m, i) => (
                <li key={m.src}>
                  <button
                    type="button"
                    ref={(el) => { thumbs.current[i] = el; }}
                    className="inv-lb-thumb"
                    aria-label={fmt(labels.showPhoto, { n: i + 1 }, lang)}
                    aria-current={open === i ? "true" : undefined}
                    onClick={() => { setDir(i > open ? 1 : -1); setOpen(i); }}
                  >
                    <img src={m.src} alt="" loading="lazy" draggable={false} style={{ objectPosition: m.focus }} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="inv-lb-nav">
              <button type="button" className="inv-lb-btn" onClick={() => setOpen((open - 1 + n) % n)} aria-label={labels.prev}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
              </button>
              <button type="button" className="inv-lb-btn" onClick={() => dialog.current?.close()} aria-label={labels.close}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
              <button type="button" className="inv-lb-btn" onClick={() => setOpen((open + 1) % n)} aria-label={labels.next}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
