import { useEffect, useState } from "react";
import { RP_IMAGES } from "./config";

type Loaded = { ganesh: boolean; fonts: boolean; background: boolean };

const loadImage = (src: string) =>
  new Promise<void>((resolve) => {
    const img = new Image();
    img.onload = () => void (img.decode ? img.decode().catch(() => {}) : Promise.resolve()).then(() => resolve());
    img.onerror = () => resolve(); // a missing picture must not hold the invitation hostage
    img.src = src;
  });

/** The Hindi faces the invitation sets its words in. A slow font network never blocks forever: after 2.5 s the page proceeds (the words then set in a fallback face and swap when it arrives). */
const loadFonts = () => {
  if (!document.fonts?.load) return Promise.resolve();
  const sample = "दीपु सुमन";
  const all = Promise.all([document.fonts.load('400 24px "Tiro Devanagari Hindi"', sample), document.fonts.load('600 24px "Noto Serif Devanagari"', sample), document.fonts.load('400 22px "Mukta"', sample)]);
  return Promise.race([all.then(() => undefined), new Promise<void>((r) => window.setTimeout(r, 2500))]);
};

/**
 * Loads what the first scene needs (the Ganesh picture and the fonts) and, at the same time, the parchment picture. The
 * invitation is shown the moment the first scene is ready: there is no artificial delay, and the second picture is normally
 * long done by the time the first scene ends. `progress` (0 to 1) drives the gold line of the preloader.
 */
export function useRoyalPeacockAssets() {
  const [loaded, setLoaded] = useState<Loaded>({ ganesh: false, fonts: false, background: false });
  useEffect(() => {
    let alive = true;
    const mark = (k: keyof Loaded) => () => alive && setLoaded((s) => ({ ...s, [k]: true }));
    void loadImage(RP_IMAGES.ganesh.webp).then(mark("ganesh"));
    void loadFonts().then(mark("fonts"));
    void loadImage(RP_IMAGES.background.webp).then(mark("background"));
    return () => {
      alive = false;
    };
  }, []);
  const progress = (Number(loaded.ganesh) + Number(loaded.fonts) + Number(loaded.background)) / 3;
  return { ready: loaded.ganesh && loaded.fonts, backgroundReady: loaded.background, progress };
}
