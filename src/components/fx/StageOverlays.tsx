/**
 * Two night scenes laid over a full-screen stage (they fade in over the picture and out again, both ways, so scrolling back
 * works): the date reveal and the sacred fire with the seven vows. They are the same effects as the stand-alone DateReveal and
 * SevenVows sections, sized to the stage (container units) and driven by the chapter being on screen instead of by
 * IntersectionObserver. With reduced motion the date is simply shown and the lamps are lit, with no fireworks and no embers.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { dateOnly, mainEvent, weekdayOf, type WeddingData } from "@/data/weddingData";
import { SEVEN_VOWS, VOWS_EYEBROW, VOWS_LEDE, VOWS_TITLE } from "@/data/sevenVows";
import { BurstField } from "./bursts";
import { createCanvasLoop, type CanvasLoop } from "./canvasLoop";
import { dateTokens, rollFrame } from "./dateTokens";
import { EmberField } from "./embers";
import { Flame, FlameDefs, Kund, Lamp } from "./Flame";
import { useReducedMotion } from "../motion/useReducedMotion";
import "@/styles/stationery-fx.css";

type Stage = "idle" | "rolling" | "done";

/** शुभ तिथि: the digits roll and lock left to right, then a flash, confetti from both corners and volleys of fireworks */
export function DateOverlay({ data, active }: { data: WeddingData; active: boolean }) {
  const reduced = useReducedMotion();
  const ev = mainEvent(data);
  const full = ev?.dateLabel ?? "";
  const tokens = dateTokens(dateOnly(full));
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<BurstField | null>(null);
  const loop = useRef<CanvasLoop | null>(null);
  const [stage, setStage] = useState<Stage>("idle");
  const [rolling, setRolling] = useState<string[]>([]);
  const [flash, setFlash] = useState(0);
  const state: Stage = reduced ? "done" : stage;

  useEffect(() => {
    const el = canvas.current;
    if (!el || reduced) return;
    const f = new BurstField();
    field.current = f;
    const l = createCanvasLoop(el, (ctx, _w, _h, dt) => {
      f.step(dt);
      f.draw(ctx);
      return f.active;
    });
    loop.current = l;
    return () => {
      l.stop();
      field.current = null;
      loop.current = null;
    };
  }, [reduced]);

  // entering the chapter plays the reveal; leaving it puts everything back, so scrolling back up plays it again
  useEffect(() => {
    if (reduced) return;
    const timers: number[] = [];
    if (!active) {
      timers.push(window.setTimeout(() => setStage("idle"), 1000));
      return () => timers.forEach((t) => window.clearTimeout(t));
    }
    const blast = () => {
      const f = field.current;
      const l = loop.current;
      if (!f || !l) return;
      const { w, h } = l.size();
      setFlash((n) => n + 1);
      f.confettiBlast(w, h, "both", w < 520 ? 70 : 110);
      f.fireworks(w, h, w < 520 ? 4 : 5);
      l.wake();
      timers.push(
        window.setTimeout(() => {
          const s = l.size();
          f.confettiBlast(s.w, s.h, "both", 50);
          f.fireworks(s.w, s.h, 3);
          l.wake();
        }, 2300),
      );
    };
    timers.push(
      window.setTimeout(() => {
        const t0 = performance.now();
        setRolling(rollFrame(tokens, 0).shown);
        setStage("rolling");
        const id = window.setInterval(() => {
          const { shown, done } = rollFrame(tokens, performance.now() - t0);
          setRolling(shown);
          if (done) {
            window.clearInterval(id);
            setStage("done");
            blast();
          }
        }, 60);
        timers.push(id);
      }, 600),
    );
    return () => timers.forEach((t) => (window.clearTimeout(t), window.clearInterval(t)));
    // tokens is derived from the date text
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduced, full]);

  const display = state === "done" ? tokens.map((t) => t.text) : state === "rolling" && rolling.length === tokens.length ? rolling : tokens.map((t) => (t.digit ? "•" : t.text));
  const weekday = weekdayOf(full);
  return (
    <div className="fxo fxo-date" data-on={active ? "" : undefined} data-state={state} aria-hidden={!active}>
      <canvas ref={canvas} className="fxo-canvas" aria-hidden="true" />
      {flash > 0 && <span key={flash} className="fx-flash" aria-hidden="true" />}
      <div className="fxo-inner">
        <p className="fxo-eyebrow">शुभ तिथि</p>
        {weekday && <p className="fxo-weekday">{weekday}</p>}
        <p className="fxo-main" aria-hidden="true">
          {tokens.map((t, i) =>
            t.digit ? (
              <span key={i} className="fx-dg">
                {display[i]}
              </span>
            ) : (
              <span key={i}>{t.text}</span>
            ),
          )}
        </p>
        <span className="fx-sr">{full}</span>
        {ev && <p className="fxo-event">{ev.title}</p>}
      </div>
    </div>
  );
}

/** the havan fire grows with each vow; the vow for this step is shown and its lamp (and every earlier one) is lit */
export function VowOverlay({ step, active }: { step: number; active: boolean }) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const loop = useRef<CanvasLoop | null>(null);
  const liveRef = useRef(false);
  const litRef = useRef(1);
  const k = Math.max(0, Math.min(SEVEN_VOWS.length - 1, step));
  const lit = k + 1;
  const vow = SEVEN_VOWS[k];

  useEffect(() => {
    litRef.current = lit;
  }, [lit]);
  useEffect(() => {
    const el = canvas.current;
    if (!el || reduced) return;
    const field = new EmberField();
    const l = createCanvasLoop(el, (ctx, w, h, dt) => {
      field.step(dt, w * 0.5, h * 0.67, w * 0.1, liveRef.current ? 20 + litRef.current * 8 : 0);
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
    liveRef.current = active;
    if (active) loop.current?.wake();
  }, [active]);

  return (
    <div className="fxo fxo-vows" data-on={active ? "" : undefined} style={{ "--lit": lit } as CSSProperties} aria-hidden={!active}>
      <FlameDefs />
      <header className="fxo-vows-head">
        <p className="fxo-eyebrow">{VOWS_EYEBROW}</p>
        <h2 className="fxo-vows-title">{VOWS_TITLE}</h2>
        <p className="fxo-vows-lede">{VOWS_LEDE}</p>
      </header>
      <div className="fxo-fire">
        <canvas ref={canvas} className="fxo-embers" />
        <div className="fxo-havan">
          <div className="fxo-havan-flame">
            <Flame />
          </div>
          <Kund className="fxo-kund" />
        </div>
      </div>
      <div key={k} className="fxo-vow">
        <p className="fxo-vow-ord">{vow.ordinal}</p>
        <h3 className="fxo-vow-theme">{vow.theme}</h3>
        <p className="fxo-vow-text">{vow.text}</p>
      </div>
      <ol className="fxo-diyas" aria-label="सात वचन">
        {SEVEN_VOWS.map((v, i) => (
          <li key={v.ordinal} data-lit={i <= k ? "" : undefined}>
            <span className="fxo-diya" aria-hidden="true">
              <Flame />
              <Lamp className="fx-lamp" />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
