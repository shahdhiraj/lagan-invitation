/**
 * शुभ तिथि: the wedding date is kept off the first page and revealed here, on a night-sky stage. When the stage is well in
 * view the digits roll like a counter and lock one by one; the last one lands with a flash, a cannon of confetti from both
 * corners, volleys of fireworks (peony, ring, willow and a heart) and a shower of petals over the whole invitation. The three
 * ceremony days then fade in beneath. It can be played again. With reduced motion the date is simply there, with no effects.
 * Screen readers always get the full date as text; the rolling digits are decoration.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { dateOnly, mainEvent, weekdayOf, type WeddingData } from "@/data/weddingData";
import { BurstField } from "./bursts";
import { createCanvasLoop, type CanvasLoop } from "./canvasLoop";
import { dateTokens, rollFrame } from "./dateTokens";
import { useShell } from "../invitation/InvitationShell";
import { useInView } from "../motion/reveals";
import { useReducedMotion } from "../motion/useReducedMotion";
import "@/styles/stationery-fx.css";

type Stage = "idle" | "rolling" | "done";

export function DateReveal({ data, className }: { data: WeddingData; className?: string }) {
  const reduced = useReducedMotion();
  const { fx } = useShell();
  const ev = mainEvent(data);
  const full = ev?.dateLabel ?? "";
  const tokens = useMemo(() => dateTokens(dateOnly(full)), [full]);
  const [ref, seen] = useInView<HTMLElement>({ threshold: 0.6 });
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<BurstField | null>(null);
  const loop = useRef<CanvasLoop | null>(null);
  const timers = useRef<number[]>([]);
  const auto = useRef(false);
  const [stage, setStage] = useState<Stage>("idle");
  const [rolling, setRolling] = useState<string[]>([]);
  const [flash, setFlash] = useState(0);
  const state: Stage = reduced ? "done" : stage;

  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  const blast = useCallback(() => {
    const f = field.current;
    const l = loop.current;
    if (!f || !l) return;
    const { w, h } = l.size();
    setFlash((n) => n + 1);
    f.confettiBlast(w, h, "both", w < 520 ? 70 : 110);
    f.fireworks(w, h, w < 520 ? 4 : 5);
    l.wake();
    fx.petalBurst();
    later(() => {
      const s = l.size();
      f.confettiBlast(s.w, s.h, "both", 50);
      f.fireworks(s.w, s.h, 3);
      l.wake();
    }, 2300);
  }, [fx, later]);

  const play = useCallback(() => {
    const t0 = performance.now();
    setRolling(rollFrame(tokens, 0).shown);
    setStage("rolling");
    const id = window.setInterval(() => {
      const { shown: s, done } = rollFrame(tokens, performance.now() - t0);
      setRolling(s);
      if (done) {
        window.clearInterval(id);
        setStage("done");
        blast();
      }
    }, 60);
    timers.current.push(id);
  }, [tokens, blast]);

  const replay = useCallback(() => {
    setStage("idle");
    later(play, 350);
  }, [later, play]);

  // the canvas for the effects: asleep until a blast wakes it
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

  // plays by itself the first time the stage is well in view
  useEffect(() => {
    if (!seen || reduced || auto.current) return;
    auto.current = true;
    later(play, 500);
  }, [seen, reduced, later, play]);

  useEffect(() => {
    const t = timers.current;
    return () => {
      t.forEach((id) => {
        window.clearTimeout(id);
        window.clearInterval(id);
      });
      t.length = 0;
    };
  }, []);

  const weekday = weekdayOf(full);
  // before the roll the digits are dots; during it they spin; after it they are the real date
  const display = state === "done" ? tokens.map((t) => t.text) : state === "rolling" && rolling.length === tokens.length ? rolling : tokens.map((t) => (t.digit ? "•" : t.text));

  return (
    <section ref={ref} className={`fx-date ${className ?? ""}`} data-state={state} aria-label="शुभ तिथि">
      <canvas ref={canvas} className="fx-date-canvas" aria-hidden="true" />
      {flash > 0 && <span key={flash} className="fx-flash" aria-hidden="true" />}
      <div className="fx-date-inner">
        <p className="fx-date-eyebrow st-deva-display">शुभ तिथि</p>
        {weekday && (
          <p className="fx-date-weekday st-deva-display" aria-hidden="true">
            {weekday}
          </p>
        )}
        <p className="fx-date-main st-deva-display" aria-hidden="true">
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
        {ev && <p className="fx-date-event st-deva-display">{ev.title}</p>}
        <ul className="fx-date-days st-deva-text">
          {data.events.map((e, i) => (
            <li key={e.id} style={{ "--i": i } as CSSProperties}>
              <time dateTime={e.iso}>{e.dateLabel}</time>
              <span>{e.title}</span>
            </li>
          ))}
        </ul>
        {!reduced && (
          <button type="button" className="fx-btn" onClick={state === "idle" ? play : replay} disabled={state === "rolling"} data-hidden={state === "rolling" ? "" : undefined}>
            {state === "idle" ? "शुभ तिथि प्रकट करें" : "फिर से देखें"}
          </button>
        )}
      </div>
    </section>
  );
}
