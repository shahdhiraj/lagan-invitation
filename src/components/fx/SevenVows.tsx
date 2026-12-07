/**
 * सात वचन: the seven vows around a sacred fire. The fire burns in the middle (flicker, a rippled edge, embers rising) and
 * grows a little with each vow; each vow lights its own small lamp as it scrolls into view. On a wide container the vows
 * alternate either side of the fire, which stays in view while they pass; on a narrow one the fire comes first and the vows
 * stack below it. With reduced motion every lamp is already lit and the flames stand still.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { SEVEN_VOWS, VOWS_EYEBROW, VOWS_LEDE, VOWS_TITLE } from "@/data/sevenVows";
import { createCanvasLoop, type CanvasLoop } from "./canvasLoop";
import { EmberField } from "./embers";
import { Flame, FlameDefs, Kund, Lamp } from "./Flame";
import { useReducedMotion } from "../motion/useReducedMotion";
import "@/styles/stationery-fx.css";

export function SevenVows({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const items = useRef<(HTMLLIElement | null)[]>([]);
  const loop = useRef<CanvasLoop | null>(null);
  const liveRef = useRef(false);
  const countRef = useRef(0);
  const [lit, setLit] = useState<boolean[]>(() => SEVEN_VOWS.map(() => false));
  const [live, setLive] = useState(false);
  const count = reduced ? SEVEN_VOWS.length : lit.filter(Boolean).length;

  useEffect(() => {
    countRef.current = count;
  }, [count]);

  // each vow lights once, the first time it is well into view
  useEffect(() => {
    if (reduced) return;
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = Number((e.target as HTMLElement).dataset.i);
          setLit((prev) => (prev[i] ? prev : prev.map((v, k) => (k === i ? true : v))));
          io.unobserve(e.target);
        });
      },
      { threshold: 0.6, rootMargin: "0px 0px -10% 0px" },
    );
    items.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [reduced]);

  // the section is "live" (embers, the rippled flame) only while it is on screen
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setLive(e.isIntersecting), { rootMargin: "80px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || reduced) return;
    const field = new EmberField();
    const l = createCanvasLoop(el, (ctx, w, h, dt) => {
      field.step(dt, w / 2, h - 108, w * 0.13, liveRef.current ? 20 + countRef.current * 8 : 0);
      field.draw(ctx);
      return liveRef.current || field.active;
    });
    loop.current = l;
    return () => {
      l.stop();
      loop.current = null;
    };
  }, [reduced]);

  useEffect(() => {
    liveRef.current = live;
    if (live) loop.current?.wake();
  }, [live]);

  return (
    <section ref={root} className={`fx-vows ${className ?? ""}`} style={{ "--lit": count } as CSSProperties} data-live={live && !reduced ? "" : undefined} aria-labelledby="fx-vows-h">
      <FlameDefs />
      <header className="fx-vows-head">
        <p className="fx-vows-eyebrow st-deva-text">{VOWS_EYEBROW}</p>
        <h2 id="fx-vows-h" className="fx-vows-title st-deva-display">
          {VOWS_TITLE}
        </h2>
        <p className="fx-vows-lede st-deva-text">{VOWS_LEDE}</p>
      </header>
      <div className="fx-vows-grid">
        <div className="fx-vows-fire" aria-hidden="true">
          <canvas ref={canvas} className="fx-vows-embers" />
          <div className="fx-havan">
            <div className="fx-havan-flame">
              <Flame />
            </div>
            <Kund className="fx-kund" />
          </div>
        </div>
        <ol className="fx-vows-list" role="list">
          {SEVEN_VOWS.map((v, i) => (
            <li
              key={v.ordinal}
              ref={(el) => {
                items.current[i] = el;
              }}
              data-i={i}
              className="fx-vow"
              data-lit={reduced || lit[i] ? "" : undefined}
              style={{ "--n": i + 1 } as CSSProperties}
            >
              <div className="fx-vow-head">
                <span className="fx-diya" aria-hidden="true">
                  <Flame />
                  <Lamp className="fx-lamp" />
                </span>
                <p className="fx-vow-ord st-deva-text">{v.ordinal}</p>
              </div>
              <h3 className="fx-vow-theme st-deva-display">{v.theme}</h3>
              <p className="fx-vow-text st-deva-text">{v.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
