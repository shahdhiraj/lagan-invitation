import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { stagger, useAnimate, type AnimationPlaybackControls, type DOMKeyframesDefinition, type AnimationOptions } from "framer-motion";
import type { Lang, LuxeInvitation } from "./types";
import { isLiteMode, prefersReducedMotion } from "./motionPrefs";

const W = 360;
const H = 640;
const EASE_DOOR = [0.22, 0.8, 0.2, 1] as const;
const pct = (v: number, of: number) => `${(v / of) * 100}%`;
const rnd = (i: number, k: number) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/**
 * Stage 1: the gate. Separate image layers (background, interior, two door leaves, frame, garlands, kalash) on a shared
 * 9:16 stage, played by one timeline:
 *   0-1.2s   frame, garlands and kalash rise in (staggered), then idle: garlands sway, gold sparks drift up, the camera
 *            breathes, and the layers drift against each other with the pointer or device tilt (depth parallax)
 *   2.4s     the invitation line, then the button
 *   on tap   music (unless "without music"); doors swing inward with a gold seam of light and a specular sheen; an
 *            anamorphic flare and god rays pour through; the lotus surfaces; the camera pushes through the doorway into
 *            light; the card dissolves in. Card shows at ~3.4s.
 * Skip jumps to the end. Reduced motion: a 400ms cross-fade only. Lite mode: doors slide apart in 2D, no sparks, rays,
 * bokeh or parallax. Only transform and opacity are animated.
 */
export function LuxeGate({
  inv, lang, onOpen, onReveal, onDone, cinematic = false, pace = 1,
}: {
  inv: LuxeInvitation;
  lang: Lang;
  /** called on the tap, with whether the guest chose music */
  onOpen: (withMusic: boolean) => void;
  /** the card should start revealing (the gate begins to dissolve) */
  onReveal: () => void;
  /** the gate is gone: unlock scrolling and move focus to the card */
  onDone: () => void;
  /** film mode: no text or controls, the doors open by themselves at 2s (used to record the reveal as a video) */
  cinematic?: boolean;
  /** stretches every duration and delay (1 = the spec timing; the film uses a slower, more reverent pace) */
  pace?: number;
}) {
  const [scope, animate] = useAnimate();
  const stage = useRef<HTMLDivElement>(null);
  const [reduced] = useState(prefersReducedMotion);
  const [lite] = useState(isLiteMode);
  const fancy = !lite && !reduced;
  const running = useRef<AnimationPlaybackControls[]>([]);
  const opened = useRef(false);
  const finished = useRef(false);
  const { layers, doorway } = inv.theme;
  const c = inv.copy;

  const sparks = useMemo(
    () => Array.from({ length: 24 }, (_, i) => ({ left: `${4 + rnd(i, 1) * 92}%`, size: 1.5 + rnd(i, 2) * 2.5, dur: 7 + rnd(i, 3) * 6, delay: -rnd(i, 4) * 12, dx: `${Math.round((rnd(i, 5) - 0.5) * 60)}px` })),
    [],
  );
  // large soft out-of-focus lights in the foreground: they give the scene a depth of field
  const bokeh = useMemo(
    () => Array.from({ length: 8 }, (_, i) => ({ left: `${6 + rnd(i, 11) * 88}%`, size: 22 + rnd(i, 12) * 34, dur: 14 + rnd(i, 13) * 10, delay: -rnd(i, 14) * 20, o: 0.16 + rnd(i, 15) * 0.16 })),
    [],
  );

  // Decode every layer before the tap: a browser skips decoding transparent images, so the lotus (hidden behind the
  // doors) would otherwise decode on its first fade-in and drop frames right as the doors start to turn.
  useEffect(() => {
    Object.values(layers).forEach((src) => {
      if (!src || src.endsWith(".svg")) return;
      const img = new Image();
      img.src = src;
      img.decode().catch(() => {});
    });
  }, [layers]);

  // depth parallax: the pointer (or the phone's tilt) writes -1..1 into --px / --py; each layer moves by its own depth
  useEffect(() => {
    const el = stage.current;
    if (!el || !fancy || cinematic) return;
    const set = (x: number, y: number) => {
      el.style.setProperty("--px", Math.max(-1, Math.min(1, x)).toFixed(3));
      el.style.setProperty("--py", Math.max(-1, Math.min(1, y)).toFixed(3));
    };
    const tilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      set(e.gamma / 20, (e.beta - 45) / 25);
    };
    window.addEventListener("deviceorientation", tilt);
    return () => window.removeEventListener("deviceorientation", tilt);
  }, [fancy, cinematic]);
  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const el = stage.current;
    if (!el || !fancy || cinematic) return;
    const r = e.currentTarget.getBoundingClientRect();
    el.style.setProperty("--px", (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3));
    el.style.setProperty("--py", (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
  }

  // the intro, then the idle line and button
  useEffect(() => {
    if (reduced) return;
    const a = animate(".lx-intro", { opacity: [0, 1], y: [24, 0] }, { duration: 0.95, delay: stagger(0.12), ease: "easeOut" });
    const b = animate(".lx-line", { opacity: [0, 1], y: [8, 0] }, { duration: 0.7, delay: 2.4, ease: "easeOut" });
    const d = animate(".lx-cta, .lx-text-link", { opacity: [0, 1], y: [8, 0] }, { duration: 0.7, delay: 2.7, ease: "easeOut" });
    running.current.push(a, b, d);
    const auto = cinematic ? window.setTimeout(() => open(false), 2000) : 0;
    return () => {
      [a, b, d].forEach((x) => x.stop());
      window.clearTimeout(auto);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once on mount; open() reads refs only
  }, [animate, reduced, cinematic]);

  async function finish(fast: boolean) {
    if (finished.current) return;
    finished.current = true;
    running.current.forEach((x) => x.stop());
    onReveal();
    await animate(scope.current, { opacity: 0 }, { duration: fast ? 0.3 : 0.4, ease: "easeOut" });
    onDone();
  }

  async function open(withMusic: boolean) {
    if (opened.current) return;
    opened.current = true;
    onOpen(withMusic);
    running.current.forEach((x) => x.stop());
    const go = (sel: string, kf: DOMKeyframesDefinition, opts: AnimationOptions) => {
      const o = { ...opts } as AnimationOptions & { duration?: number; delay?: number };
      if (typeof o.duration === "number") o.duration *= pace;
      if (typeof o.delay === "number") o.delay *= pace;
      const ctl = animate(sel, kf, o);
      running.current.push(ctl);
      return ctl;
    };
    go(".lx-line, .lx-cta, .lx-text-link", { opacity: 0 }, { duration: 0.25 });
    if (reduced) return finish(false);

    // doors: inward swing (or a 2D slide in lite mode), darkening as they turn, with a seam of gold light
    if (lite) {
      go(".lx-door-l", { x: "-100%" }, { duration: 1.6, delay: 0.2, ease: EASE_DOOR });
      go(".lx-door-r", { x: "100%" }, { duration: 1.6, delay: 0.2, ease: EASE_DOOR });
    } else {
      go(".lx-door-l", { rotateY: 105 }, { duration: 2, delay: 0.2, ease: EASE_DOOR });
      go(".lx-door-r", { rotateY: -105 }, { duration: 2, delay: 0.2, ease: EASE_DOOR });
      go(".lx-door-shade", { opacity: [0, 0.7] }, { duration: 2, delay: 0.2, ease: "easeIn" });
      // a specular highlight slides across each leaf as it turns toward the light
      go(".lx-door-sheen", { x: ["-130%", "130%"], opacity: [0, 0.9, 0] }, { duration: 1.5, delay: 0.35, ease: "easeInOut", times: [0, 0.5, 1] });
      // an anamorphic lens streak flares as the gap opens, then settles
      go(".lx-flare", { opacity: [0, 1, 0.35, 0], scaleX: [0.15, 1, 1.15, 1.3] }, { duration: 2.2, delay: 0.45, ease: "easeOut", times: [0, 0.25, 0.6, 1] });
      // god rays pour out through the doorway and keep turning slowly
      go(".lx-rays", { opacity: [0, 0.85], scale: [0.7, 1] }, { duration: 1.8, delay: 0.7, ease: "easeOut" });
    }
    go(".lx-seam", { opacity: [0, 1, 1, 0], scaleY: [0, 1, 1, 1], scaleX: [1, 1, 6, 10] }, { duration: 1.5, delay: 0.1, times: [0, 0.22, 0.6, 1] });
    // the lotus surfaces behind, its glow pulsing once
    go(".lx-interior", { opacity: [0.001, 1], scale: [0.92, 1] }, { duration: 1.2, delay: 0.8, ease: "easeOut" });
    go(".lx-glow", { opacity: [0, 1, 0.75], scale: [0.8, 1.18, 1] }, { duration: 1.3, delay: 0.8, ease: "easeOut" });
    // push through the doorway into light; garlands lift up and out
    go(".lx-stage", { scale: [1, 1.35] }, { duration: 1.2, delay: 2.2, ease: [0.55, 0, 0.35, 1] });
    go(".lx-garland-out", { y: "-45%", opacity: 0 }, { duration: 1, delay: 2.2, ease: "easeIn" });
    go(".lx-sparkles, .lx-bokeh", { opacity: 0 }, { duration: 0.6, delay: 2.2 });
    go(".lx-bloom", { opacity: [0, 1] }, { duration: 0.8, delay: 2.35, ease: "easeIn" });
    const wait = window.setTimeout(() => finish(false), 3000 * pace);
    running.current.push({ stop: () => window.clearTimeout(wait) } as unknown as AnimationPlaybackControls);
  }

  const visible: CSSProperties = reduced ? { opacity: 1 } : {};
  const doorsBox: CSSProperties = { left: pct(doorway.x, W), top: pct(doorway.y, H), width: pct(doorway.w, W), height: pct(doorway.h, H) };
  const centre: CSSProperties = { left: "50%", top: pct(doorway.y + doorway.h / 2, H) };
  const depth = (d: number): CSSProperties => ({ ["--d" as string]: d });

  return (
    <div ref={scope} id="invite-gate" className={`lx-gate ${cinematic ? "lx-gate--film" : ""}`} role="dialog" aria-modal="true" aria-labelledby="lx-gate-line" onPointerMove={onPointerMove}>
      <div className="lx-bg" />

      {!cinematic && <button type="button" onClick={() => finish(true)} className="lx-ctl absolute left-1/2 z-[61] -translate-x-1/2" style={{ top: "max(10px, env(safe-area-inset-top))" }}>
        {c.skip[lang]}
      </button>}

      <div className="lx-stage-wrap">
        <div ref={stage} className="lx-stage">
          {/* 2: interior and its light, behind the doors */}
          <div className="lx-par" style={depth(3)}>
            <div className="lx-glow" />
            {fancy && <div className="lx-rays" style={centre} />}
            <div className="lx-layer lx-interior">
              <img src={layers.interior} alt="" draggable={false} />
            </div>
          </div>

          {/* 3 + 4: the two leaves, hinged on their outer edges, and the carved frame that never moves (same depth, so they stay locked) */}
          <div className="lx-par" style={depth(8)}>
            <div className="lx-doors" style={doorsBox}>
              <div className="lx-door lx-door-l">
                <img src={layers.doorLeft} alt="" draggable={false} />
                <span className="lx-door-shade" />
                {fancy && <span className="lx-door-sheen" />}
              </div>
              <div className="lx-door lx-door-r">
                <img src={layers.doorRight ?? layers.doorLeft} alt="" draggable={false} className={layers.doorRight ? "" : "lx-mirror"} />
                <span className="lx-door-shade" />
                {fancy && <span className="lx-door-sheen lx-door-sheen-r" />}
              </div>
              <span className="lx-seam" />
            </div>
            <div className="lx-layer lx-intro" style={visible}>
              <img src={layers.frame} alt="" draggable={false} />
            </div>
          </div>

          {/* 5: garlands sway, nearer the camera, and lift away on the push-through */}
          <div className="lx-par" style={depth(13)}>
            {layers.garlandSide && (
              <div className="lx-layer lx-garland-out">
                <div className="lx-layer lx-intro" style={visible}>
                  <div className="lx-sway lx-sway-side"><img src={layers.garlandSide} alt="" draggable={false} className="lx-layer" /></div>
                  <div className="lx-layer lx-mirror"><div className="lx-sway lx-sway-side" style={{ animationDelay: "-1.7s" }}><img src={layers.garlandSide} alt="" draggable={false} className="lx-layer" /></div></div>
                </div>
              </div>
            )}
            {layers.garlandTop && (
              <div className="lx-layer lx-garland-out">
                <div className="lx-layer lx-intro" style={visible}>
                  <div className="lx-sway"><img src={layers.garlandTop} alt="" draggable={false} className="lx-layer" /></div>
                </div>
              </div>
            )}
          </div>

          {/* 6: kalash in the bottom corners, nearest */}
          {layers.kalash && (
            <div className="lx-par" style={depth(19)}>
              <div className="lx-layer lx-intro" style={visible}><img src={layers.kalash} alt="" draggable={false} /></div>
              <div className="lx-layer lx-intro" style={visible}><img src={layers.kalash} alt="" draggable={false} className="lx-mirror" /></div>
            </div>
          )}

          {fancy && <span className="lx-flare" style={centre} />}

          {fancy && (
            <div className="lx-sparkles">
              {sparks.map((s, i) => (
                <span key={i} className="lx-spark" style={{ left: s.left, width: s.size, height: s.size, animationDuration: `${s.dur}s`, animationDelay: `${s.delay}s`, ["--dx" as string]: s.dx }} />
              ))}
            </div>
          )}
          {fancy && (
            <div className="lx-bokeh lx-par" style={depth(30)} aria-hidden="true">
              {bokeh.map((b, i) => (
                <span key={i} className="lx-bokeh-dot" style={{ left: b.left, width: b.size, height: b.size, opacity: b.o, animationDuration: `${b.dur}s`, animationDelay: `${b.delay}s` }} />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="lx-bloom" />
      <div className="lx-grain" />

      {/* 7: the invitation line and actions */}
      <div className="lx-ui" style={cinematic ? { visibility: "hidden" } : undefined}>
        <p id="lx-gate-line" lang={lang} className="lx-line" style={visible}>{c.invitationLine[lang]}</p>
        <button type="button" data-gate-open="" onClick={() => open(true)} className="lx-cta" style={visible} lang={lang}>
          {c.openCta[lang]}
        </button>
        <button type="button" onClick={() => open(false)} className="lx-text-link" style={visible} lang={lang}>
          {c.withoutMusic[lang]}
        </button>
      </div>
    </div>
  );
}
