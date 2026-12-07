/* eslint-disable react-refresh/only-export-components -- exports a constant/helper next to its components on purpose */
/**
 * The Scarlet Love Letters envelope, built from independent layers that share one box:
 *
 *   back      the rear panel and the dark interior (its shade changes as the flap lifts off it)
 *   flap      hinges at the top edge (rotateX about the top centre, 0 to 175deg); outside is the scarlet paper, inside the
 *             silk with the real lace laid over it; it drops behind the card once past vertical
 *   card      the invitation, between back and front: it rises out of the pocket and is revealed as it goes
 *   front     three folds, not one rectangle: the left and right side folds and the bottom pocket, each with its own
 *             edge light and contact shadow, so the card shows in the V between them
 *   seal      the wax seal, stuck over the V where the flap tip meets the pocket. It lifts and is left on the pocket
 *
 * The timeline (GSAP) runs forward to open and backward to close. Phase durations follow the brief: seal 0.55s, flap 1.05s,
 * card 1.6s. Components that are physically attached share one parallax depth so the folds never come apart.
 */
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ParallaxLayer } from "@/components/motion/ParallaxLayer";
import { POINTER } from "@/components/motion/motionConfig";
import { useReducedMotion } from "@/components/motion/useReducedMotion";

export type Phase = "closed" | "opening" | "opened" | "closing";
export type EnvelopeHandle = { skip: () => void };

/** Parallax depths (1 = moves with the page): the attached envelope parts share one depth; the paper runs closer to the page. */
export const SC_DEPTH = { envelope: 0.55, card: 0.9 } as const;

type Props = {
  phase: Phase;
  card: ReactNode;
  seal: ReactNode;
  /** called when the opening finishes / when the closing finishes */
  onOpened: () => void;
  onClosed: () => void;
  /** the typography reveal: true once the card is far enough out to read */
  onReveal: (revealed: boolean) => void;
  onActivate: () => void;
  ariaLabel: string;
};

export const ScarletEnvelope = forwardRef<EnvelopeHandle, Props>(function ScarletEnvelope({ phase, card, seal, onOpened, onClosed, onReveal, onActivate, ariaLabel }, handle) {
  const box = useRef<HTMLDivElement>(null);
  const tl = useRef<gsap.core.Timeline | null>(null);
  const reduced = useReducedMotion();
  const cb = useRef({ onOpened, onClosed, onReveal });
  const startPhase = useRef(phase);
  useEffect(() => {
    cb.current = { onOpened, onClosed, onReveal };
  });

  useImperativeHandle(handle, () => ({
    skip: () => {
      const t = tl.current;
      if (!t) return;
      t.timeScale(1).progress(1);
    },
  }));

  // the card is taller than the envelope: while closed it is clipped to the pocket, and the clip opens as it rises
  useLayoutEffect(() => {
    const el = box.current;
    const pos = el?.querySelector<HTMLElement>(".sc-card-pos");
    const tilt = el?.querySelector<HTMLElement>(".sc-card-tilt");
    if (!el || !pos || !tilt) return;
    const update = () => {
      const eh = el.getBoundingClientRect().height;
      pos.style.setProperty("--closed-inset", `${Math.max(0, tilt.offsetHeight - eh * 0.9)}px`);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(tilt);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const root = box.current;
    if (!root) return;
    let lastRevealed = false;
    const ctx = gsap.context(() => {
      const t = gsap.timeline({
        paused: true,
        defaults: { overwrite: "auto" },
        onComplete: () => cb.current.onOpened(),
        onReverseComplete: () => cb.current.onClosed(),
        onUpdate: () => {
          const r = t.progress() > 0.66;
          if (r !== lastRevealed) {
            lastRevealed = r;
            cb.current.onReveal(r);
          }
        },
      });
      const tilt = root.querySelector<HTMLElement>(".sc-card-tilt")!;
      const eh = () => root.getBoundingClientRect().height;
      // A. the wax seal lifts off the paper, turns a little, then settles on the pocket, away from the flap
      t.to(".sc-seal-wrap", { y: -9, rotate: -6, scale: 1.07, duration: 0.3, ease: "power3.out" }, 0);
      t.to(".sc-seal-shadow", { opacity: 0.45, scale: 1.3, y: 7, duration: 0.3, ease: "power3.out" }, 0);
      t.to(".sc-seal-wrap", { y: 14, rotate: -3, scale: 1, duration: 0.3, ease: "power2.inOut" }, 0.3);
      t.to(".sc-seal-shadow", { opacity: 0.75, scale: 1, y: 3, duration: 0.3, ease: "power2.inOut" }, 0.3);
      // B. the flap folds back along its hinge; the interior is lit as it clears it
      t.to(".sc-flap", { rotateX: -175, duration: 1.05, ease: "power2.inOut" }, 0.45);
      t.to(".sc-flap-shadow", { opacity: 0, duration: 0.5, ease: "power1.out" }, 0.45);
      t.to(".sc-interior-shade", { opacity: 0.22, duration: 1.05, ease: "power2.inOut" }, 0.45);
      t.set(".sc-l-flap", { zIndex: 1 }, 0.95);
      // C. the card slides out of the pocket, straightening as it comes; the camera follows it
      t.to(".sc-card-pos", { y: () => -(tilt.offsetHeight - eh() * 0.5 + eh() * 0.04), duration: 1.6, ease: "power3.out" }, 1.3);
      t.to(".sc-card-pos", { "--open": 1, duration: 1.6, ease: "power2.out" }, 1.3);
      t.fromTo(".sc-card-tilt", { rotateX: 5, rotate: -0.6 }, { rotateX: 0, rotate: 0.3, duration: 1.5, ease: "power2.out" }, 1.3);
      t.fromTo(".sc-card-sheen", { opacity: 0.55, yPercent: 40 }, { opacity: 0, yPercent: -40, duration: 1.5, ease: "power2.out" }, 1.3);
      t.to(".sc-card-shadow", { opacity: 1, duration: 1.4, ease: "power2.out" }, 1.3);
      t.to(".sc-camera", { scale: 1.045, duration: 2.5, ease: "power2.inOut" }, 0.5);
      // E. the envelope settles back as the card becomes the thing to read
      t.to(".sc-recede", { y: () => eh() * 0.05, scale: 0.975, duration: 0.8, ease: "power2.inOut" }, 2.6);
      tl.current = t;
      if (startPhase.current === "opened") {
        t.progress(1, true);
        lastRevealed = true;
        cb.current.onReveal(true);
      }
    }, root);
    return () => {
      ctx.revert();
      tl.current = null;
    };
  }, []);

  useEffect(() => {
    const t = tl.current;
    if (!t) return;
    if (phase === "opening") {
      if (reduced) t.progress(1);
      else t.timeScale(1).play();
    } else if (phase === "closing") {
      if (reduced) t.progress(0);
      else t.timeScale(1.3).reverse();
    }
  }, [phase, reduced]);

  const layer = (depth: number, pointer: number) => ({ depth, pointer, tilt: POINTER.tiltEnvelope });
  const active = phase === "closed";

  return (
    <div ref={box} className="sc-env" data-phase={phase}>
      <div className="sc-camera">
        <span className="sc-env-table-shadow" aria-hidden="true" />
        <ParallaxLayer className="sc-layer sc-l-back" {...layer(SC_DEPTH.envelope, 3)}>
          <div className="sc-recede">
            <div className="sc-env-back">
              <span className="sc-interior" aria-hidden="true">
                <span className="sc-interior-shade" />
              </span>
            </div>
          </div>
        </ParallaxLayer>
        <ParallaxLayer className="sc-layer sc-l-flap" {...layer(SC_DEPTH.envelope, 3)}>
          <div className="sc-recede">
            <div className="sc-persp">
              <span className="sc-flap-shadow" aria-hidden="true" />
              <div className="sc-flap">
                <div className="sc-face sc-face-out">
                  <span className="sc-paper" />
                  <span className="sc-edge-light" />
                </div>
                <div className="sc-face sc-face-in" aria-hidden="true">
                  <span className="sc-silk" />
                  <span className="sc-lace" />
                  <span className="sc-lining-shade" />
                </div>
              </div>
            </div>
          </div>
        </ParallaxLayer>
        <ParallaxLayer className="sc-layer sc-l-card" {...layer(SC_DEPTH.card, 4)}>
          <div className="sc-card-pos">
            <span className="sc-card-shadow" aria-hidden="true" />
            <div className="sc-card-tilt">
              {card}
              <span className="sc-card-sheen" aria-hidden="true" />
            </div>
          </div>
        </ParallaxLayer>
        <ParallaxLayer className="sc-layer sc-l-front" {...layer(SC_DEPTH.envelope, 3)}>
          <div className="sc-recede">
            {/* each fold is a wrapper that throws its own contact shadow over the one beneath it */}
            <div className="sc-fold sc-fold-l"><i className="sc-paper" /><i className="sc-edge-light" /></div>
            <div className="sc-fold sc-fold-r"><i className="sc-paper" /><i className="sc-edge-light" /></div>
            <div className="sc-fold sc-fold-b"><i className="sc-paper" /><i className="sc-edge-light" /></div>
          </div>
        </ParallaxLayer>
        <ParallaxLayer className="sc-layer sc-l-seal" {...layer(SC_DEPTH.envelope, 3)}>
          <div className="sc-recede">
            <div className="sc-seal-slot">
              <span className="sc-seal-shadow" aria-hidden="true" />
              <div className="sc-seal-wrap">
                {seal}
                <span className="sc-seal-glint" aria-hidden="true" />
              </div>
            </div>
          </div>
        </ParallaxLayer>
        <span className="sc-env-gloss" aria-hidden="true" />
        {active && (
          <button type="button" className="sc-env-hit" onClick={onActivate} aria-label={ariaLabel}>
            <span className="sc-env-focus" />
          </button>
        )}
      </div>
    </div>
  );
});
