import { useEffect, useRef, useState, type ReactNode } from "react";
import "./invite.css";

type Video = {
  /** e.g. "/previews/agni": the files are <base>.mp4 / <base>.webm, recorded by scripts/record-previews.mjs */
  base: string;
  /** cache-busting version, so a re-recorded video is fetched again */
  version: string;
  hasMp4: boolean;
};

/**
 * A design's gate as a gallery thumbnail in a balanced phone frame.
 *
 * Performance & video-like playback:
 * - Uses IntersectionObserver (`autoPlayInView`) so cards entering the viewport automatically
 *   play smoothly and pause immediately on exit, capping simultaneous video decoders for 60fps scroll.
 * - Hovering or focusing on desktop restarts the opening seamlessly from frame 0 and traces
 *   playback along the foot progress hairline.
 * - Pure opacity fade without CSS blur filter repaints.
 */
export function DesignThumb({
  children,
  aspect,
  delay = 0,
  video,
  autoPlayInView = true,
  compactAspect = true,
  playTrigger = 0,
}: {
  children: ReactNode;
  aspect: number;
  delay?: number;
  video?: Video;
  autoPlayInView?: boolean;
  compactAspect?: boolean;
  playTrigger?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);
  const [active, setActive] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [canHover] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches,
  );
  const useVideo = Boolean(video) && !failed;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const link = el.closest("a") ?? el;
    let raf = 0;
    let timer = 0;

    const trace = () => {
      const v = videoRef.current;
      const bar = barRef.current;
      if (v && bar && Number.isFinite(v.duration) && v.duration > 0) {
        bar.style.transform = `scaleX(${Math.min(1, v.currentTime / v.duration)})`;
      }
      if (!v?.paused) {
        raf = requestAnimationFrame(trace);
      }
    };

    const start = (restart = false) => {
      setActive(true);
      const v = videoRef.current;
      if (v) {
        if (restart && v.readyState >= 1) v.currentTime = 0;
        v.play().catch(() => {});
      }
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(trace);
    };

    const stop = () => {
      window.clearTimeout(timer);
      setActive(false);
      videoRef.current?.pause();
      cancelAnimationFrame(raf);
    };

    const onEnter = () => start(true);
    const onLeave = (e: Event) => {
      if (e.type === "focusout" && link.contains((e as FocusEvent).relatedTarget as Node)) return;
      if (autoPlayInView && !reduced) return;
      stop();
    };

    if (canHover || reduced) link.addEventListener("pointerenter", onEnter);
    if (canHover || reduced) link.addEventListener("pointerleave", onLeave);
    link.addEventListener("focusin", onEnter);
    link.addEventListener("focusout", onLeave);

    let io: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        ([entry]) => {
          const v = videoRef.current;
          if (entry.isIntersecting && v && v.preload === "none") {
            v.preload = "metadata";
          }
          if (reduced || !autoPlayInView) {
            if (!canHover && !reduced && autoPlayInView === false) stop();
            return;
          }
          window.clearTimeout(timer);
          if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
            timer = window.setTimeout(() => start(false), delay % 450);
          } else {
            stop();
          }
        },
        { threshold: [0, 0.25, 0.6], rootMargin: "140px 0px" },
      );
      io.observe(el);
    }

    return () => {
      stop();
      io?.disconnect();
      link.removeEventListener("pointerenter", onEnter);
      link.removeEventListener("pointerleave", onLeave);
      link.removeEventListener("focusin", onEnter);
      link.removeEventListener("focusout", onLeave);
    };
  }, [delay, canHover, autoPlayInView, playTrigger]);

  const width = Math.round(Math.min(0.88, 0.925 * aspect) * 100);
  const open = active && !useVideo;
  const showVideo = useVideo && active && playing;

  const frameClass = useVideo
    ? compactAspect
      ? "aspect-[9/14]"
      : "aspect-[9/16]"
    : compactAspect
      ? "aspect-[3/4]"
      : "aspect-[4/5]";

  return (
    <div
      ref={ref}
      data-stage={open ? "opening" : "closed"}
      data-open={open ? "" : undefined}
      className={`inv-gate-bg relative flex items-center justify-center overflow-hidden ${frameClass}`}
    >
      <div className="inv-gate-art relative" style={{ width: `${width}%`, aspectRatio: String(aspect) }}>
        {children}
      </div>
      {useVideo && video && (
        <video
          ref={videoRef}
          muted
          loop={autoPlayInView || !canHover}
          playsInline
          preload="none"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ease-out ${
            showVideo ? "opacity-100" : "opacity-0"
          }`}
        >
          {video.hasMp4 && <source src={`${video.base}.mp4?v=${video.version}`} type="video/mp4" />}
          <source src={`${video.base}.webm?v=${video.version}`} type="video/webm" />
        </video>
      )}
      {useVideo && (
        <span aria-hidden="true" className={`lg-dthumb-track ${showVideo ? "opacity-100" : "opacity-0"}`}>
          <span ref={barRef} className="lg-dthumb-bar" />
        </span>
      )}
    </div>
  );
}
