/**
 * An envelope built from separate layers, so every motion has a physical cause:
 *
 *   back      the rear panel and its lining (a lining strip shows above the pocket's top edge)
 *   flap      folds back along its real hinge (rotateX about the top edge); the outside face carries the seal, the inside
 *             face the lace-trimmed lining, and the flap drops behind the letter once it passes vertical
 *   letter    slides up out of the pocket (so it sits between back and front until it is clear of the envelope)
 *   front     the pocket, with the crease shading of its folded flaps
 *
 * Every layer shares one box, so they stay aligned; each carries its own parallax depth (see ParallaxLayer). The open and
 * close motions are one GSAP timeline played forward or in reverse. Opening is a real button (Enter / Space work).
 */
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ParallaxLayer } from "../motion/ParallaxLayer";
import { DEPTH, GSAP_SOFT, POINTER } from "../motion/motionConfig";
import { useReducedMotion } from "../motion/useReducedMotion";

export type EnvelopeProps = {
  open: boolean;
  onToggle: () => void;
  variant?: "burgundy" | "ivory";
  seal: ReactNode;
  letter: ReactNode;
  /** how far (px) the letter must travel up to reach its reading position, given the envelope's box */
  rise: (box: DOMRect) => number;
  /** how far the envelope sinks as the letter leaves, in envelope heights */
  sink?: number;
  /** the letter's visible height while it is inside the envelope, in envelope heights */
  restHeight?: number;
  ariaLabel: string;
  className?: string;
  onOpened?: () => void;
  onClosed?: () => void;
};

export function PhysicalEnvelope({ open, onToggle, variant = "burgundy", seal, letter, rise, sink = 1.15, restHeight = 0.88, ariaLabel, className, onOpened, onClosed }: EnvelopeProps) {
  const box = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const reduced = useReducedMotion();
  const first = useRef(true);
  const cb = useRef({ onOpened, onClosed, rise });
  useEffect(() => {
    cb.current = { onOpened, onClosed, rise };
  });

  // keep the letter's "closed" clip equal to whatever its content height is now (fonts load late, text can be edited)
  useLayoutEffect(() => {
    const el = box.current;
    const pos = el?.querySelector<HTMLElement>(".st-env-letter-pos");
    if (!el || !pos) return;
    const update = () => {
      const eh = el.getBoundingClientRect().height;
      pos.style.setProperty("--closed-inset", `${Math.max(0, pos.scrollHeight - eh * restHeight)}px`);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(pos);
    ro.observe(el);
    return () => ro.disconnect();
  }, [restHeight]);

  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    const ctx = gsap.context(() => {
      const q = <T extends Element>(s: string) => root.querySelector<T>(s)!;
      const t = gsap.timeline({
        paused: true,
        defaults: { overwrite: "auto" },
        onComplete: () => cb.current.onOpened?.(),
        onReverseComplete: () => {
          if (!first.current) cb.current.onClosed?.();
        },
      });
      const h = () => root.getBoundingClientRect().height;
      // 1. the seal lifts off the paper
      t.to(".st-seal-wrap", { y: -7, rotate: -6, scale: 1.08, duration: 0.6, ease: "power2.out" }, 0);
      t.to(".st-seal-shadow", { opacity: 0.5, scale: 1.25, y: 6, duration: 0.6, ease: "power2.out" }, 0);
      // 2. the flap folds back along its crease; the cast shadow it threw on the pocket goes with it
      t.to(".st-env-flap", { rotateX: -178, duration: 1.25, ease: GSAP_SOFT }, 0.45);
      t.to(".st-env-flap-shadow", { opacity: 0, duration: 0.5, ease: "power1.out" }, 0.45);
      t.set(".st-env-l-flap", { zIndex: 1 }, 1.0);
      // 3. the camera moves a little closer
      t.to(".st-env-camera", { scale: 1.07, duration: 2.6, ease: GSAP_SOFT }, 0.4);
      // 4. the letter slides out of the pocket; as it leaves the envelope sinks away beneath it
      t.to(".st-env-letter-pos", { y: () => -cb.current.rise(root.getBoundingClientRect()), duration: 1.6, ease: "power3.out" }, 1.5);
      t.to(".st-env-letter-pos", { "--open": 1, duration: 1.6, ease: "power2.out" }, 1.5);
      t.to(".st-env-sink", { y: () => h() * sink, duration: 1.5, ease: GSAP_SOFT }, 1.75);
      t.set(".st-env-l-letter", { zIndex: 5 }, 2.75);
      q(".st-env-letter-pos"); // fail early if the markup is missing
      tl.current = t;
      if (first.current) {
        first.current = false;
        if (open) t.progress(1);
      }
    }, root);
    return () => {
      ctx.revert();
      tl.current = null;
      first.current = true;
    };
    // the timeline is built once per mount; `open` is applied by the effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sink]);

  useEffect(() => {
    const t = tl.current;
    if (!t) return;
    if (reduced) {
      t.progress(open ? 1 : 0);
      return;
    }
    if (open) {
      t.timeScale(1).play();
    } else {
      t.timeScale(1.5).reverse();
    }
  }, [open, reduced]);

  const layerProps = (depth: number, pointer: number) => ({ depth, pointer, tilt: POINTER.tiltEnvelope });

  return (
    <div ref={box} className={`st-env ${className ?? ""}`} data-variant={variant} data-open={open ? "" : undefined}>
      <div className="st-env-camera">
        <span className="st-env-table-shadow" aria-hidden="true" />
        <ParallaxLayer className="st-env-layer st-env-l-back" {...layerProps(DEPTH.envelope, 4)}>
          <div className="st-env-sink">
            <div className="st-env-back">
              <span className="st-env-lining-strip" aria-hidden="true" />
            </div>
          </div>
        </ParallaxLayer>
        <ParallaxLayer className="st-env-layer st-env-l-flap" {...layerProps(DEPTH.envelope, 5)}>
          <div className="st-env-sink">
            <span className="st-env-flap-shadow" aria-hidden="true" />
            <div className="st-env-flap">
              <div className="st-env-face st-env-face-out">
                <span className="st-env-face-shade" aria-hidden="true" />
              </div>
              <div className="st-env-face st-env-face-in" aria-hidden="true">
                <span className="st-lace" />
              </div>
              {/* not clipped by the flap's point: the seal is wider than the tip */}
              <div className="st-seal-slot">
                <span className="st-seal-shadow" aria-hidden="true" />
                <div className="st-seal-wrap">{seal}</div>
              </div>
            </div>
          </div>
        </ParallaxLayer>
        <ParallaxLayer className="st-env-layer st-env-l-letter" {...layerProps(DEPTH.letter, 5.5)}>
          <div className="st-env-letter-pos">{letter}</div>
        </ParallaxLayer>
        <ParallaxLayer className="st-env-layer st-env-l-front" {...layerProps(DEPTH.envelope, 6)}>
          <div className="st-env-sink">
            <div className="st-env-front">
              <svg className="st-env-creases" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                <path d="M0 4 L50 56 L100 4" />
                <path d="M0 100 L50 56 L100 100" />
              </svg>
              <span className="st-env-front-shade" aria-hidden="true" />
            </div>
          </div>
        </ParallaxLayer>
        {!open && (
          <button type="button" className="st-env-hit" onClick={onToggle} aria-expanded={false} aria-label={ariaLabel}>
            <span className="st-env-focus" />
          </button>
        )}
      </div>
    </div>
  );
}
