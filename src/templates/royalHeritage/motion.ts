/**
 * One motion configuration for both royal templates (Royal Heritage Scroll and Royal Peacock Scroll). Times are in seconds. Nothing here bounces or
 * overshoots: every curve is the same long ease-out, and every ambient loop is slow enough to read as breathing, never as spinning.
 */
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** GSAP's closest named curve to EASE */
export const GSAP_EASE = "expo.out";

export const MOTION = {
  micro: [0.18, 0.25],
  textReveal: [0.7, 1.0],
  ornament: [1.0, 1.6],
  section: [1.2, 1.8],
  /** the unrolling when the guest taps (about 2.2-3 s); the scroll-driven version follows the guest instead */
  opening: 2.6,
  /** the cinematic intro before the button (about 4-5 s) */
  intro: { light: 1.2, mandala: 2.4, ganesh: 1.0, arrive: 1.3, total: 4.6 },
  stagger: [0.08, 0.14],
  /** full turns of the mandala rings, in seconds */
  mandala: { outer: 130, inner: 85, lotus: 110, geometric: 100 },
  /** the centre motif breathes between 100% and this */
  motifScale: 1.03,
  ambient: [8, 15],
  peacock: { breath: [4, 7], head: [3, 9], tail: [5, 9] },
  /** how far each layer drifts over the whole scroll, as a fraction of the scroll distance (the brief's starting values, tuned for a phone) */
  parallax: { leather: 0.08, shadows: 0.12, outerMandala: 0.18, innerMandala: 0.25, florals: 0.35, peacock: 0.3, foreground: 0.5 },
  /** the rings are symmetrical every this many degrees, so the finale can settle them without a visible jump */
  symmetry: 15,
} as const;

export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
