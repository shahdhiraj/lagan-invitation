/** Every timing, easing and depth the stationery templates use, in one place. Durations are in seconds. */
export const EASE = "cubic-bezier(0.22, 1, 0.36, 1)";
/** GSAP's equivalent of EASE */
export const GSAP_EASE = "expo.out";
export const GSAP_SOFT = "power2.inOut";

export const DURATION = {
  hover: 0.22,
  textReveal: 0.75,
  envelope: 1.2,
  waxRelease: 0.6,
  paperExtraction: 1.6,
  section: 0.85,
  pageTransition: 0.7,
  arrival: 1.4,
} as const;

/** How much of the page scroll each depth plane follows (1 = moves with the page). Artistic ratios, not physics. */
export const DEPTH = {
  velvet: 0.18,
  light: 0.3,
  envelope: 0.65,
  object: 0.7,
  letter: 1,
} as const;

/** Pointer-driven drift, in pixels, and tilt, in degrees, for the object planes on desktop. */
export const POINTER = {
  background: 6,
  object: 10,
  tiltEnvelope: 2.4,
  tiltCard: 1.6,
} as const;

export const SOURCES = {
  velvet: "/stationery/velvet.webp",
  ivory: "/stationery/paper-ivory.webp",
  cream: "/stationery/paper-cream.webp",
  parchment: "/stationery/paper-parchment.webp",
  typewriter: "/stationery/typewriter.webp",
  grain: "/stationery/grain.png",
  music: ["/audio/bansuri.ogg", "/audio/bansuri.mp3"],
} as const;
