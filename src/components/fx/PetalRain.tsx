/**
 * A continuous fall of rose petals and leaves over an invitation, in the colours of the template (crimson roses for the
 * scarlet letter, blush and gold for the ivory envelope, marigold for the scroll). One fixed canvas, one animation loop,
 * paused when the tab is hidden; a phone gets a lighter fall and a slow device sheds density by itself. Nothing is drawn
 * for visitors who asked for reduced motion. The canvas never takes a click.
 */
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { createCanvasLoop } from "./canvasLoop";
import { PetalField } from "./petals";
import { featherSprite, leafSprite, petalSprite } from "./sprites";
import { useReducedMotion } from "../motion/useReducedMotion";
import type { TemplateSlug } from "@/data/templateRegistry";

export type PetalHandle = { burst: () => void };
type Pair = [string, string];
/** `leaves` are real leaves unless `feathers` is set: then the second kind of falling piece is a peacock feather */
type Palette = { petals: Pair[]; leaves: Pair[]; feathers?: boolean };
const FEATHERS: Pair[] = [
  ["#2fb8a0", "#0e7a7d"],
  ["#3aa88a", "#1a6fb0"],
];

const GREEN: Pair[] = [
  ["#7ea45c", "#35652e"],
  ["#5f8a4a", "#2c5528"],
  ["#9bb86a", "#4a7a3a"],
];
const ROSES: Pair[] = [
  ["#e8506a", "#8b1226"],
  ["#ff8399", "#b8243f"],
  ["#c4223f", "#6e0b1d"],
  ["#f9aebb", "#d1566e"],
];

const PALETTES: Record<TemplateSlug, Palette> = {
  "love-letters": { petals: ROSES, leaves: GREEN },
  "private-invitation": {
    petals: [["#fbe6e6", "#dba5ab"], ["#f6cdd2", "#cb808b"], ["#f5e6bd", "#c7a15a"], ["#ffffff", "#e7c7c7"]],
    leaves: [["#a9bf86", "#5c7d49"], ["#8aa86a", "#47693a"]],
  },
  "royal-typewriter": { petals: [["#ea4040", "#8c1010"], ["#ff6b5e", "#a31a1a"], ["#d02a35", "#6f0b14"]], leaves: GREEN },
  "heritage-scroll": {
    petals: [["#ffb62e", "#d97706"], ["#ff8f23", "#c2410c"], ["#ffd24f", "#e08a00"], ["#e8506a", "#8b1226"]],
    leaves: GREEN,
  },
  "royal-parchment": { petals: [...ROSES.slice(0, 2), ["#ffb62e", "#d97706"], ["#ffd24f", "#e08a00"]], leaves: GREEN },
  "royal-mandala": { petals: [["#ffb62e", "#d97706"], ["#ff8f23", "#c2410c"], ["#e8506a", "#8b1226"], ["#ffd24f", "#e08a00"], ["#f9aebb", "#d1566e"]], leaves: GREEN },
  "peacock-palace": { petals: [["#ffd24f", "#e08a00"], ["#f9aebb", "#d1566e"], ["#ffb62e", "#d97706"], ["#e8506a", "#8b1226"]], leaves: FEATHERS, feathers: true },
  "royal-peacock-classic": { petals: ROSES, leaves: GREEN }, // not drawn: this theme has no particles
  "eternal-divine-love": { petals: ROSES, leaves: GREEN }, // the Radha-Krishna five draw no particles either
  "vrindavan-darshan": { petals: ROSES, leaves: GREEN },
  "melody-of-love": { petals: ROSES, leaves: GREEN },
  "sacred-manuscript": { petals: ROSES, leaves: GREEN },
  "seven-sacred-promises": { petals: ROSES, leaves: GREEN },
  "royal-parchment-scroll": { petals: ROSES, leaves: GREEN }, // the two Nepali templates draw no particles
  "royal-narsingha": { petals: ROSES, leaves: GREEN },
  "royal-heritage-scroll": { petals: ROSES, leaves: GREEN }, // these two draw their own few petals
  "royal-peacock-scroll": { petals: ROSES, leaves: GREEN },
  "bansuri-raag": { petals: [["#fbd7e2", "#d77a97"], ["#ffffff", "#e4a3b8"], ["#f6c1d4", "#c75c80"], ["#ffe08a", "#d99a1e"]], leaves: FEATHERS, feathers: true },
};

export function PetalRain({ slug, ref }: { slug: TemplateSlug; ref?: Ref<PetalHandle> }) {
  const reduced = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<PetalField | null>(null);

  useImperativeHandle(ref, () => ({ burst: () => field.current?.burst(46) }), []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || reduced) return;
    const pal = PALETTES[slug];
    const petals = pal.petals.map(petalSprite);
    const leaves = pal.leaves.map(pal.feathers ? featherSprite : leafSprite);
    const f = new PetalField(petals.length, leaves.length);
    field.current = f;
    const loop = createCanvasLoop(el, (ctx, w, h, dt) => {
      if (w !== f.w || h !== f.h) f.resize(w, h);
      f.step(dt);
      f.draw(ctx, petals, leaves);
    });
    loop.wake();
    return () => {
      loop.stop();
      field.current = null;
    };
  }, [slug, reduced]);

  if (reduced) return null;
  return <canvas ref={canvas} className="fx-petals" aria-hidden="true" />;
}
