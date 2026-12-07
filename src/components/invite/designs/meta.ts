/**
 * Everything about an invitation design that is plain data: palette, display font, timing, shapes,
 * and full architectural layout grammar covering every single section (`hero`, `patra`, `couple`,
 * `story`, `vows`, `ceremony`, `date`, `video`, `travel`, `rsvp`, `order`) so every template
 * utilizes full responsive page space with genuinely varied formats.
 * No React components here, so server code, client code and tests can all import it.
 */
import type { CSSProperties } from "react";
import type { InviteDesign } from "../../../lib/types";
import type { CardShape } from "../cardShapes";

export type Palette = {
  stage: string;
  stageDeep: string;
  stageGlow: string;
  onStage: string;
  surface: string;
  surfaceSoft: string;
  brand: string;
  brandDark: string;
  trim: string;
  trimInk: string;
};

export const PALETTE_VARS: Record<keyof Palette, string> = {
  stage: "--color-stage",
  stageDeep: "--color-stage-deep",
  stageGlow: "--color-stage-glow",
  onStage: "--color-on-stage",
  surface: "--color-surface",
  surfaceSoft: "--color-surface-soft",
  brand: "--color-brand",
  brandDark: "--color-brand-dark",
  trim: "--color-trim",
  trimInk: "--color-trim-ink",
};

export type Reveal = "doors" | "curtain" | "iris" | "unfold" | "rise" | "drop";
/** The card stock: handmade Nepali lokta with fibres, fine cotton, woven linen or a silk sheen (see invite.css). */
export type Paper = "lokta" | "cotton" | "linen" | "silk";
/** How the wedding date is hidden until the guest uncovers it (DateReveal.tsx). */
export type DateRevealStyle = "foil" | "gulal" | "shadow" | "seal" | "lotus" | "gate" | "scroll";
export type ConfettiShape = "petal" | "leaf" | "dot" | "flag";
type DisplayFont = "rozha" | "tiro";

export type HeroFormat = "arch-shrine" | "letter-seal" | "editorial-split" | "sacred-mandala" | "botanical-folio";
export type PatraFormat = "classic-parchment" | "folded-missal" | "quote-monograph" | "illuminated-scroll";
export type CoupleFormat = "symmetrical-foil" | "twin-cards" | "editorial-banner" | "medallion-ring";
export type StoryFormat = "vertical-spine" | "horizontal-cards" | "photo-mosaic";
export type VowsFormat = "fire-altar" | "seven-grid" | "lotus-accord";
export type CeremonyFormat = "editorial-zigzag" | "single-shrine" | "bento-grid" | "chronicle-timeline" | "staggered-spotlight";
export type DateFormat = "scratch-split" | "centered-altar" | "dark-contrast-split";
export type VideoFormat = "cinema-stage" | "split-reel";
export type TravelFormat = "accordion" | "concierge-cards" | "split-hospitality";
export type RsvpFormat = "classic-card" | "split-concierge" | "wide-banner";
export type SectionOrderPreset = "classic" | "story-first" | "schedule-first";

export type DesignLayout = {
  hero: HeroFormat;
  patra: PatraFormat;
  couple: CoupleFormat;
  story: StoryFormat;
  vows: VowsFormat;
  ceremony: CeremonyFormat;
  date: DateFormat;
  video: VideoFormat;
  travel: TravelFormat;
  rsvp: RsvpFormat;
  order: SectionOrderPreset;
};

export type DesignMeta = {
  palette: Palette;
  /** Rozha One is bold and traditional; Tiro Devanagari is a lighter, more formal serif. */
  font: DisplayFont;
  /** How each ceremony card appears when it scrolls into view. */
  reveal: Reveal;
  /** The widest the tappable artwork on the gate gets, in px; it shrinks to fit the screen (invite.css). */
  artWidth: number;
  /** How far the opening reaches above the artwork, as a share of its height: that room is left under the heading. */
  rise?: number;
  /** Milliseconds after the tap until the gate starts to fade, and until the card takes over. */
  timing: { enterAt: number; finishAt: number };
  /** What falls when the card opens. */
  confetti: { colors: string[]; shape: ConfettiShape };
  /** Tailwind classes for the main card and its inner keyline. */
  hero: string;
  heroInner: string;
  /** The silhouette of a ceremony card and of its photo frames (invite/cardShapes.ts); every design has its own. */
  cardShape: CardShape;
  /** Texture of the card paper. */
  paper: Paper;
  /** How the date is covered: gold foil, powder, lamplight, a wax seal, a lotus, gates or a scroll. */
  dateReveal: DateRevealStyle;
  /** Approximate width / height of the gate artwork, for thumbnails. */
  aspect: number;
  /** Per-template structural format so every template uses tailored card formats across the whole page. */
  layout: DesignLayout;
};

export const DESIGNS: Record<InviteDesign, DesignMeta> = {
  dhoka: {
    palette: {
      stage: "#5c0f0b", stageDeep: "#3a0806", stageGlow: "#8c1a12", onStage: "#f3d98b",
      surface: "#fbf3e2", surfaceSoft: "#fdf1d6", brand: "#a8231b", brandDark: "#861a14", trim: "#d4a537", trimInk: "#7a5a10",
    },
    font: "rozha",
    reveal: "doors",
    artWidth: 340,
    timing: { enterAt: 1700, finishAt: 2600 },
    confetti: { colors: ["#f08c1a", "#f7b733", "#e8a317", "#c0392b", "#f5c542"], shape: "petal" },
    hero: "rounded-t-[12rem] rounded-b-3xl",
    heroInner: "rounded-t-[11.5rem] rounded-b-[1.25rem]",
    cardShape: "temple",
    paper: "lokta",
    dateReveal: "foil",
    aspect: 300 / 440,
    layout: {
      hero: "arch-shrine",
      patra: "classic-parchment",
      couple: "symmetrical-foil",
      story: "vertical-spine",
      vows: "fire-altar",
      ceremony: "editorial-zigzag",
      date: "scratch-split",
      video: "cinema-stage",
      travel: "accordion",
      rsvp: "classic-card",
      order: "classic",
    },
  },
  envelope: {
    palette: {
      stage: "#f2e0d8", stageDeep: "#e4c6ba", stageGlow: "#fbf0ea", onStage: "#4b1f2c",
      surface: "#fffaf5", surfaceSoft: "#fbe7e2", brand: "#9b2748", brandDark: "#7a1a37", trim: "#c79a4a", trimInk: "#7a5a1a",
    },
    font: "tiro",
    reveal: "unfold",
    artWidth: 430,
    rise: 0.55,
    timing: { enterAt: 2300, finishAt: 3200 },
    confetti: { colors: ["#e58fa5", "#d4687f", "#f4c6cf", "#d9a441", "#ffffff"], shape: "petal" },
    hero: "rounded-2xl",
    heroInner: "rounded-xl",
    cardShape: "flap",
    paper: "cotton",
    dateReveal: "seal",
    aspect: 3 / 2,
    layout: {
      hero: "letter-seal",
      patra: "folded-missal",
      couple: "twin-cards",
      story: "horizontal-cards",
      vows: "seven-grid",
      ceremony: "bento-grid",
      date: "dark-contrast-split",
      video: "split-reel",
      travel: "concierge-cards",
      rsvp: "split-concierge",
      order: "schedule-first",
    },
  },
  himal: {
    palette: {
      stage: "#22407a", stageDeep: "#12234a", stageGlow: "#3b64a8", onStage: "#fde9c9",
      surface: "#fbf7ef", surfaceSoft: "#e6eefb", brand: "#1f4a8f", brandDark: "#163770", trim: "#e3a83c", trimInk: "#7a5200",
    },
    font: "rozha",
    reveal: "curtain",
    artWidth: 340,
    timing: { enterAt: 2500, finishAt: 3400 },
    confetti: { colors: ["#2f6bd1", "#f4f4f4", "#d63b2f", "#2e9b57", "#f2c230"], shape: "flag" },
    hero: "rounded-3xl",
    heroInner: "rounded-[1.25rem]",
    cardShape: "ridge",
    paper: "lokta",
    dateReveal: "scroll",
    aspect: 300 / 440,
    layout: {
      hero: "editorial-split",
      patra: "quote-monograph",
      couple: "editorial-banner",
      story: "photo-mosaic",
      vows: "seven-grid",
      ceremony: "chronicle-timeline",
      date: "dark-contrast-split",
      video: "split-reel",
      travel: "concierge-cards",
      rsvp: "split-concierge",
      order: "story-first",
    },
  },
  diyo: {
    palette: {
      stage: "#24101f", stageDeep: "#12060f", stageGlow: "#4a2038", onStage: "#ffd99a",
      surface: "#fff6e8", surfaceSoft: "#ffe9c7", brand: "#a33a08", brandDark: "#7f2c05", trim: "#f0a030", trimInk: "#7d4e00",
    },
    font: "rozha",
    reveal: "iris",
    artWidth: 380,
    timing: { enterAt: 2700, finishAt: 3600 },
    confetti: { colors: ["#ffb347", "#ff8c1a", "#ffd27a", "#ff6a00", "#fff0c2"], shape: "dot" },
    hero: "rounded-[2.5rem] shadow-[0_0_60px_-10px_rgb(240_160_48/0.45)]",
    heroInner: "rounded-[2.1rem]",
    cardShape: "bowl",
    paper: "lokta",
    dateReveal: "shadow",
    aspect: 300 / 340,
    layout: {
      hero: "sacred-mandala",
      patra: "illuminated-scroll",
      couple: "medallion-ring",
      story: "photo-mosaic",
      vows: "fire-altar",
      ceremony: "staggered-spotlight",
      date: "centered-altar",
      video: "cinema-stage",
      travel: "split-hospitality",
      rsvp: "wide-banner",
      order: "classic",
    },
  },
  kamal: {
    palette: {
      stage: "#0f3c40", stageDeep: "#07272a", stageGlow: "#1b5f63", onStage: "#ffe2ec",
      surface: "#fff7f5", surfaceSoft: "#fde4ec", brand: "#a5185a", brandDark: "#80103f", trim: "#e58aaa", trimInk: "#8a2551",
    },
    font: "tiro",
    reveal: "rise",
    artWidth: 380,
    timing: { enterAt: 2400, finishAt: 3300 },
    confetti: { colors: ["#f7b3c8", "#ec7fa4", "#fff0f4", "#d8438a"], shape: "petal" },
    hero: "rounded-tl-[7rem] rounded-br-[7rem] rounded-tr-2xl rounded-bl-2xl",
    heroInner: "rounded-tl-[6.6rem] rounded-br-[6.6rem] rounded-tr-xl rounded-bl-xl",
    cardShape: "petal",
    paper: "silk",
    dateReveal: "lotus",
    aspect: 1,
    layout: {
      hero: "botanical-folio",
      patra: "quote-monograph",
      couple: "editorial-banner",
      story: "photo-mosaic",
      vows: "lotus-accord",
      ceremony: "chronicle-timeline",
      date: "centered-altar",
      video: "split-reel",
      travel: "split-hospitality",
      rsvp: "split-concierge",
      order: "story-first",
    },
  },
  mandala: {
    palette: {
      stage: "#2b1559", stageDeep: "#170a35", stageGlow: "#4b2a8a", onStage: "#ffdc8e",
      surface: "#fdf6e8", surfaceSoft: "#efe4fa", brand: "#5f2a96", brandDark: "#471c75", trim: "#f1a62f", trimInk: "#7f4f00",
    },
    font: "tiro",
    reveal: "iris",
    artWidth: 380,
    timing: { enterAt: 2100, finishAt: 3000 },
    confetti: { colors: ["#f0a732", "#fcd37a", "#a56bd6", "#fff1c7"], shape: "dot" },
    hero: "rounded-[3rem]",
    heroInner: "rounded-[2.6rem]",
    cardShape: "octagon",
    paper: "cotton",
    dateReveal: "foil",
    aspect: 1,
    layout: {
      hero: "sacred-mandala",
      patra: "illuminated-scroll",
      couple: "medallion-ring",
      story: "photo-mosaic",
      vows: "fire-altar",
      ceremony: "staggered-spotlight",
      date: "centered-altar",
      video: "cinema-stage",
      travel: "split-hospitality",
      rsvp: "wide-banner",
      order: "classic",
    },
  },
  mehendi: {
    palette: {
      stage: "#273519", stageDeep: "#151d0e", stageGlow: "#41562a", onStage: "#f4e6b8",
      surface: "#f9f2e1", surfaceSoft: "#efe6c9", brand: "#8a3a12", brandDark: "#6b2b0b", trim: "#c58f2f", trimInk: "#6b4b08",
    },
    font: "rozha",
    reveal: "rise",
    artWidth: 330,
    timing: { enterAt: 2500, finishAt: 3400 },
    confetti: { colors: ["#6c8f3a", "#9db451", "#c28a2c", "#4e6b2a"], shape: "leaf" },
    hero: "rounded-t-[50%_10rem] rounded-b-[2rem]",
    heroInner: "rounded-t-[50%_9.6rem] rounded-b-[1.6rem]",
    cardShape: "ogee",
    paper: "lokta",
    dateReveal: "scroll",
    aspect: 300 / 440,
    layout: {
      hero: "botanical-folio",
      patra: "illuminated-scroll",
      couple: "medallion-ring",
      story: "horizontal-cards",
      vows: "lotus-accord",
      ceremony: "chronicle-timeline",
      date: "dark-contrast-split",
      video: "split-reel",
      travel: "split-hospitality",
      rsvp: "wide-banner",
      order: "schedule-first",
    },
  },
  gulabi: {
    palette: {
      stage: "#5b2238", stageDeep: "#35101f", stageGlow: "#8a3855", onStage: "#ffe6da",
      surface: "#fff6f1", surfaceSoft: "#fde5e8", brand: "#a8334f", brandDark: "#862640", trim: "#e0ae7c", trimInk: "#7c4a1e",
    },
    font: "tiro",
    reveal: "drop",
    artWidth: 340,
    rise: 0.06,
    timing: { enterAt: 2600, finishAt: 3500 },
    confetti: { colors: ["#f6b6c6", "#ec8aa6", "#fff0f3", "#e0ae7c"], shape: "petal" },
    hero: "rounded-t-[4rem] rounded-b-[2rem] sm:rounded-t-[6rem]",
    heroInner: "rounded-t-[3.4rem] rounded-b-[1.6rem] sm:rounded-t-[5.4rem]",
    cardShape: "dome",
    paper: "silk",
    dateReveal: "seal",
    aspect: 300 / 440,
    layout: {
      hero: "letter-seal",
      patra: "folded-missal",
      couple: "twin-cards",
      story: "horizontal-cards",
      vows: "lotus-accord",
      ceremony: "bento-grid",
      date: "dark-contrast-split",
      video: "split-reel",
      travel: "concierge-cards",
      rsvp: "split-concierge",
      order: "story-first",
    },
  },
  phuldwar: {
    palette: {
      stage: "#6e3b06", stageDeep: "#3f2003", stageGlow: "#8f4e0b", onStage: "#ffeabd",
      surface: "#fffaf0", surfaceSoft: "#fdecc8", brand: "#a14a00", brandDark: "#7d3a00", trim: "#f2a900", trimInk: "#76490a",
    },
    font: "rozha",
    reveal: "iris",
    artWidth: 340,
    timing: { enterAt: 2300, finishAt: 3200 },
    confetti: { colors: ["#f08c1a", "#f7b733", "#e8a317", "#ffd966", "#fff1c2"], shape: "petal" },
    hero: "rounded-t-[8rem] rounded-b-[2.5rem]",
    heroInner: "rounded-t-[7.6rem] rounded-b-[2.1rem]",
    cardShape: "garland",
    paper: "lokta",
    dateReveal: "gate",
    aspect: 300 / 440,
    layout: {
      hero: "arch-shrine",
      patra: "classic-parchment",
      couple: "medallion-ring",
      story: "horizontal-cards",
      vows: "lotus-accord",
      ceremony: "chronicle-timeline",
      date: "scratch-split",
      video: "cinema-stage",
      travel: "accordion",
      rsvp: "wide-banner",
      order: "schedule-first",
    },
  },
  durbar: {
    palette: {
      stage: "#efe6d4", stageDeep: "#dccfb4", stageGlow: "#faf5ea", onStage: "#3a2a14",
      surface: "#fffdf7", surfaceSoft: "#f6ecd4", brand: "#7a1730", brandDark: "#5c0f23", trim: "#b8923a", trimInk: "#6e5314",
    },
    font: "tiro",
    reveal: "unfold",
    artWidth: 340,
    timing: { enterAt: 2600, finishAt: 3500 },
    confetti: { colors: ["#ffffff", "#f4d6dc", "#e6c27a", "#fff3d6"], shape: "petal" },
    hero: "rounded-lg",
    heroInner: "rounded-md",
    cardShape: "scoop",
    paper: "linen",
    dateReveal: "gate",
    aspect: 300 / 440,
    layout: {
      hero: "editorial-split",
      patra: "folded-missal",
      couple: "twin-cards",
      story: "horizontal-cards",
      vows: "seven-grid",
      ceremony: "bento-grid",
      date: "dark-contrast-split",
      video: "split-reel",
      travel: "concierge-cards",
      rsvp: "split-concierge",
      order: "schedule-first",
    },
  },
  jaimala: {
    palette: {
      stage: "#f7dc8e", stageDeep: "#eec45f", stageGlow: "#fdeeb8", onStage: "#3d2a05",
      surface: "#fffbea", surfaceSoft: "#fbeab4", brand: "#a82a14", brandDark: "#82200f", trim: "#c98a10", trimInk: "#7a5200",
    },
    font: "rozha",
    reveal: "rise",
    artWidth: 380,
    timing: { enterAt: 2400, finishAt: 3300 },
    confetti: { colors: ["#f08c1a", "#f7b733", "#d63b5a", "#ffd966", "#f07a92"], shape: "petal" },
    hero: "rounded-[4rem]",
    heroInner: "rounded-[3.6rem]",
    cardShape: "squircle",
    paper: "cotton",
    dateReveal: "gulal",
    aspect: 1,
    layout: {
      hero: "botanical-folio",
      patra: "quote-monograph",
      couple: "medallion-ring",
      story: "photo-mosaic",
      vows: "lotus-accord",
      ceremony: "staggered-spotlight",
      date: "scratch-split",
      video: "split-reel",
      travel: "split-hospitality",
      rsvp: "wide-banner",
      order: "schedule-first",
    },
  },
  bagaincha: {
    palette: {
      stage: "#dfe8d6", stageDeep: "#c7d6bb", stageGlow: "#f1f6ea", onStage: "#1f3a2a",
      surface: "#fdfef9", surfaceSoft: "#e4efdb", brand: "#2c6746", brandDark: "#1f4d34", trim: "#a89a52", trimInk: "#5c5220",
    },
    font: "tiro",
    reveal: "iris",
    artWidth: 340,
    timing: { enterAt: 2500, finishAt: 3400 },
    confetti: { colors: ["#7fb07f", "#a6cfa0", "#4f8a5e", "#d9ead3"], shape: "leaf" },
    hero: "rounded-t-[4rem] rounded-b-[1.5rem]",
    heroInner: "rounded-t-[3.4rem] rounded-b-[1.1rem]",
    cardShape: "roof",
    paper: "cotton",
    dateReveal: "scroll",
    aspect: 300 / 440,
    layout: {
      hero: "editorial-split",
      patra: "quote-monograph",
      couple: "editorial-banner",
      story: "photo-mosaic",
      vows: "seven-grid",
      ceremony: "bento-grid",
      date: "dark-contrast-split",
      video: "split-reel",
      travel: "concierge-cards",
      rsvp: "split-concierge",
      order: "story-first",
    },
  },
  resham: {
    palette: {
      stage: "#6e0f24", stageDeep: "#3f0715", stageGlow: "#9a1d3a", onStage: "#ffe2a8",
      surface: "#fff6ea", surfaceSoft: "#fde7d8", brand: "#a3162f", brandDark: "#7d0f23", trim: "#d9a73a", trimInk: "#7a5410",
    },
    font: "rozha",
    reveal: "curtain",
    artWidth: 340,
    timing: { enterAt: 2300, finishAt: 3200 },
    confetti: { colors: ["#f08c1a", "#f7b733", "#d9a73a", "#ffffff", "#d63b5a"], shape: "petal" },
    hero: "rounded-t-xl rounded-b-[3rem]",
    heroInner: "rounded-t-lg rounded-b-[2.6rem]",
    cardShape: "drape",
    paper: "silk",
    dateReveal: "gate",
    aspect: 300 / 440,
    layout: {
      hero: "letter-seal",
      patra: "classic-parchment",
      couple: "twin-cards",
      story: "horizontal-cards",
      vows: "seven-grid",
      ceremony: "single-shrine",
      date: "dark-contrast-split",
      video: "cinema-stage",
      travel: "accordion",
      rsvp: "wide-banner",
      order: "schedule-first",
    },
  },
  agni: {
    palette: {
      stage: "#1e0d08", stageDeep: "#0d0503", stageGlow: "#4a1a0c", onStage: "#ffd9a0",
      surface: "#fff5e8", surfaceSoft: "#ffe6c7", brand: "#9e2a14", brandDark: "#7a1f0e", trim: "#e8a03a", trimInk: "#7a4a0e",
    },
    font: "rozha",
    reveal: "rise",
    artWidth: 340,
    timing: { enterAt: 2700, finishAt: 3600 },
    confetti: { colors: ["#ffb347", "#ff8c1a", "#ffd27a", "#ff6a00", "#fff0c2"], shape: "dot" },
    hero: "rounded-t-[14rem] rounded-b-3xl",
    heroInner: "rounded-t-[13.6rem] rounded-b-[1.25rem]",
    cardShape: "lancet",
    paper: "lokta",
    dateReveal: "shadow",
    aspect: 300 / 440,
    layout: {
      hero: "sacred-mandala",
      patra: "illuminated-scroll",
      couple: "symmetrical-foil",
      story: "vertical-spine",
      vows: "fire-altar",
      ceremony: "single-shrine",
      date: "centered-altar",
      video: "cinema-stage",
      travel: "accordion",
      rsvp: "classic-card",
      order: "classic",
    },
  },
  saptapadi: {
    palette: {
      stage: "#141a3a", stageDeep: "#080b1f", stageGlow: "#2a2f66", onStage: "#ffe0a8",
      surface: "#fff7ea", surfaceSoft: "#ffe9c9", brand: "#9c3a12", brandDark: "#7a2c0b", trim: "#e8a03a", trimInk: "#7a4a0e",
    },
    font: "rozha",
    reveal: "iris",
    artWidth: 380,
    timing: { enterAt: 3100, finishAt: 4000 },
    confetti: { colors: ["#ffb347", "#ff8c1a", "#ffd27a", "#ff6a00", "#fff0c2"], shape: "dot" },
    hero: "rounded-[2.5rem] shadow-[0_0_60px_-10px_rgb(232_160_58/0.45)]",
    heroInner: "rounded-[2.1rem]",
    cardShape: "heptagon",
    paper: "lokta",
    dateReveal: "lotus",
    aspect: 300 / 340,
    layout: {
      hero: "sacred-mandala",
      patra: "illuminated-scroll",
      couple: "symmetrical-foil",
      story: "vertical-spine",
      vows: "fire-altar",
      ceremony: "staggered-spotlight",
      date: "centered-altar",
      video: "cinema-stage",
      travel: "accordion",
      rsvp: "classic-card",
      order: "classic",
    },
  },
  sindoor: {
    palette: {
      stage: "#f9dcc0", stageDeep: "#efc19a", stageGlow: "#fff0de", onStage: "#4a1608",
      surface: "#fffaf3", surfaceSoft: "#fde4d2", brand: "#c1280d", brandDark: "#9a1d08", trim: "#d99a1c", trimInk: "#7a4c00",
    },
    font: "rozha",
    reveal: "unfold",
    artWidth: 340,
    rise: 0.08,
    timing: { enterAt: 3000, finishAt: 3900 },
    confetti: { colors: ["#e0260f", "#ff6a3d", "#d99a1c", "#fff0d8"], shape: "petal" },
    hero: "rounded-t-[50%_12rem] rounded-b-3xl",
    heroInner: "rounded-t-[50%_11.6rem] rounded-b-[1.25rem]",
    cardShape: "drop",
    paper: "silk",
    dateReveal: "gulal",
    aspect: 300 / 440,
    layout: {
      hero: "botanical-folio",
      patra: "illuminated-scroll",
      couple: "symmetrical-foil",
      story: "vertical-spine",
      vows: "lotus-accord",
      ceremony: "staggered-spotlight",
      date: "scratch-split",
      video: "cinema-stage",
      travel: "accordion",
      rsvp: "classic-card",
      order: "classic",
    },
  },
  saubhagya: {
    palette: {
      stage: "#5a0c10", stageDeep: "#33060a", stageGlow: "#8a1a1e", onStage: "#ffdf8a",
      surface: "#fff4e0", surfaceSoft: "#fdebc6", brand: "#a3141c", brandDark: "#7e0f16", trim: "#d9a62e", trimInk: "#7a5410",
    },
    font: "rozha",
    reveal: "doors",
    artWidth: 340,
    timing: { enterAt: 2300, finishAt: 3200 },
    confetti: { colors: ["#f08c1a", "#f7b733", "#e8a317", "#c0392b", "#f5c542"], shape: "petal" },
    hero: "rounded-t-[11rem] rounded-b-3xl",
    heroInner: "rounded-t-[10.6rem] rounded-b-[1.25rem]",
    cardShape: "step",
    paper: "lokta",
    dateReveal: "foil",
    aspect: 300 / 440,
    layout: {
      hero: "arch-shrine",
      patra: "classic-parchment",
      couple: "symmetrical-foil",
      story: "vertical-spine",
      vows: "fire-altar",
      ceremony: "editorial-zigzag",
      date: "scratch-split",
      video: "cinema-stage",
      travel: "accordion",
      rsvp: "classic-card",
      order: "classic",
    },
  },
  shree: {
    palette: {
      stage: "#290d25", stageDeep: "#1a0617", stageGlow: "#50182e", onStage: "#fff1d6",
      surface: "#fff8ea", surfaceSoft: "#f8e9cc", brand: "#6b1d46", brandDark: "#4d1432", trim: "#d4af66", trimInk: "#735417",
    },
    font: "tiro",
    reveal: "iris",
    artWidth: 372,
    timing: { enterAt: 2900, finishAt: 3900 },
    confetti: { colors: ["#f4b65b", "#d4af66", "#fff1d6", "#c8416b", "#ffd98a"], shape: "dot" },
    hero: "rounded-t-[10rem] rounded-b-3xl shadow-[0_0_70px_-12px_rgb(244_182_91/0.4)]",
    heroInner: "rounded-t-[9.6rem] rounded-b-[1.25rem]",
    cardShape: "cusp",
    paper: "silk",
    dateReveal: "lotus",
    aspect: 300 / 440,
    layout: {
      hero: "sacred-mandala",
      patra: "illuminated-scroll",
      couple: "symmetrical-foil",
      story: "vertical-spine",
      vows: "lotus-accord",
      ceremony: "chronicle-timeline",
      date: "centered-altar",
      video: "cinema-stage",
      travel: "concierge-cards",
      rsvp: "wide-banner",
      order: "classic",
    },
  },
  rajmahal: {
    palette: {
      stage: "#400e19", stageDeep: "#24130f", stageGlow: "#6a1a2b", onStage: "#f6e7cc",
      surface: "#fff7e8", surfaceSoft: "#f7e6c4", brand: "#5e1424", brandDark: "#400e19", trim: "#cda45e", trimInk: "#6e5016",
    },
    font: "rozha",
    reveal: "doors",
    artWidth: 384,
    timing: { enterAt: 3300, finishAt: 4300 },
    confetti: { colors: ["#e9ac50", "#cda45e", "#f6e7cc", "#9a1f33", "#ffd98a"], shape: "petal" },
    hero: "rounded-2xl shadow-[0_0_60px_-14px_rgb(233_172_80/0.35)]",
    heroInner: "rounded-xl",
    cardShape: "parapet",
    paper: "linen",
    dateReveal: "gate",
    aspect: 300 / 440,
    layout: {
      hero: "arch-shrine",
      patra: "classic-parchment",
      couple: "twin-cards",
      story: "horizontal-cards",
      vows: "seven-grid",
      ceremony: "staggered-spotlight",
      date: "dark-contrast-split",
      video: "split-reel",
      travel: "split-hospitality",
      rsvp: "classic-card",
      order: "story-first",
    },
  },
};

const DISPLAY_FONT: Record<DisplayFont, string> = {
  rozha: "var(--font-rozha), var(--font-mukta), serif",
  tiro: "var(--font-tiro), var(--font-rozha), var(--font-mukta), serif",
};

/** Inline style that re-themes everything inside it. Put it on the element carrying `data-invite`. */
export function themeStyle(design: InviteDesign): CSSProperties {
  const { palette, font } = DESIGNS[design];
  const vars: Record<string, string> = { "--font-display": DISPLAY_FONT[font] };
  for (const key of Object.keys(PALETTE_VARS) as (keyof Palette)[]) vars[PALETTE_VARS[key]] = palette[key];
  return vars as CSSProperties;
}
