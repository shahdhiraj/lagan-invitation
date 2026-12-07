import { useCallback, useEffect, useRef, useState } from "react";
import { Howl } from "howler";

const DEFAULT_VOLUME = 0.55;

/**
 * Background wedding soundtrack hook.
 * Streams audio via Howler, fades in smoothly, and loops seamlessly.
 * Uses a stable key string for source URLs so parent re-renders never unload active playback.
 */
export function useMusic(src: readonly string[] = ["/audio/bansuri.mp3", "/audio/bansuri.ogg"], autoPrepare = true) {
  const howl = useRef<Howl | null>(null);
  const fadeTimer = useRef<number>(0);
  const [playing, setPlaying] = useState(false);
  const srcKey = src.join("|");

  useEffect(() => {
    if (!autoPrepare || typeof window === "undefined") return;
    const sources = srcKey ? srcKey.split("|") : [];
    if (!sources.length) return;

    let instance: Howl | null = null;
    try {
      instance = new Howl({
        src: sources,
        html5: true,
        loop: true,
        volume: 0,
        preload: "metadata",
      });
      howl.current = instance;
    } catch {
      // Audio fallback fails gracefully if audio context is blocked
    }

    return () => {
      window.clearTimeout(fadeTimer.current);
      try {
        instance?.unload();
      } catch {
        // Safe unload
      }
      if (howl.current === instance) {
        howl.current = null;
      }
      setPlaying(false);
    };
  }, [srcKey, autoPrepare]);

  const start = useCallback(() => {
    try {
      const sources = srcKey ? srcKey.split("|") : [];
      if (!howl.current && sources.length) {
        howl.current = new Howl({ src: sources, html5: true, loop: true, volume: 0 });
      }
      const h = howl.current;
      if (!h) return;
      window.clearTimeout(fadeTimer.current);
      if (!h.playing()) {
        h.play();
      }
      h.fade(h.volume(), DEFAULT_VOLUME, 1800);
      setPlaying(true);
    } catch {
      // Audio playback error handled gracefully
    }
  }, [srcKey]);

  const toggle = useCallback(() => {
    const h = howl.current;
    if (!h) {
      start();
      return;
    }
    window.clearTimeout(fadeTimer.current);
    if (h.playing()) {
      h.fade(h.volume(), 0, 400);
      fadeTimer.current = window.setTimeout(() => {
        try {
          h.pause();
        } catch {
          // Ignore
        }
      }, 420);
      setPlaying(false);
    } else {
      try {
        h.play();
        h.fade(0, DEFAULT_VOLUME, 800);
        setPlaying(true);
      } catch {
        // Ignore
      }
    }
  }, [start]);

  return { playing, start, toggle };
}
