import { useCallback, useEffect, useRef, useState } from "react";
import { Howl } from "howler";

const VOLUME = 0.55;

/**
 * The invitation's soundtrack. Nothing plays until `start()` is called from a tap (never autoplay).
 * It streams (html5) so a long track does not have to download first, fades in, and loops.
 *
 * With `prepare`, the audio element is created during idle time before the tap, with `preload: "metadata"` only (the
 * track itself is not downloaded), so the tap does not stall the opening animation. Do not prepare on save-data connections.
 */
export function useMusic(src?: string[], prepare = false) {
  const howl = useRef<Howl | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!prepare || !src?.length || howl.current) return;
    const make = () => { howl.current ??= new Howl({ src, html5: true, loop: true, volume: 0, preload: "metadata" as unknown as boolean }); };
    const idle = window.requestIdleCallback ?? ((fn: () => void) => window.setTimeout(fn, 600));
    const h = idle(make);
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(h as number);
  }, [prepare, src]);

  const start = useCallback(() => {
    if (!src?.length) return;
    if (!howl.current) howl.current = new Howl({ src, html5: true, loop: true, volume: 0 });
    const h = howl.current;
    if (!h.playing()) h.play();
    h.fade(h.volume(), VOLUME, 1800);
    setPlaying(true);
  }, [src]);

  const toggle = useCallback(() => {
    const h = howl.current;
    if (!h) return start();
    if (h.playing()) {
      h.fade(h.volume(), 0, 450);
      window.setTimeout(() => h.pause(), 470);
      setPlaying(false);
    } else {
      h.play();
      h.fade(0, VOLUME, 800);
      setPlaying(true);
    }
  }, [start]);

  useEffect(() => () => {
    howl.current?.unload();
  }, []);

  return { available: Boolean(src?.length), playing, start, toggle };
}
