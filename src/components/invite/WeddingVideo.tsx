import { useEffect, useRef, useState } from "react";
import { Player, Thumbnail } from "@remotion/player";
import { gsap } from "gsap";
import type { CardShape } from "./cardShapes";
import { LotusDivider, SectionHeading } from "./AnimatedCard";
import { pick, pickTriplet } from "@/lib/format";
import type { Invitation, InviteVideo, Locale } from "@/lib/types";
import type { DesignMeta, VideoFormat } from "./designs/meta";
import { useViewportReveal } from "./useRevealTrigger";
import { WeddingFilmComposition, type WeddingFilmProps } from "./WeddingFilmRemotion";

type Labels = {
  title: string;
  body: string;
  play: string;
  pause: string;
  mute: string;
  unmute: string;
  shubhaVivah?: string;
  blessings?: string;
  andLabel?: string;
};

/**
 * Luxury cinema showcase supporting two full-page formats (`cinema-stage` and `split-reel`):
 * - Interactive live Remotion composition (`WeddingFilmComposition` via `@remotion/player`)
 *   combining couple names, photos, mandala choreography, and design palette
 * - Classic video file fallback player toggle when a recorded `.mp4`/`.webm` file is configured
 */
export function WeddingVideo({
  video,
  inv,
  otherNames,
  meta,
  lang,
  labels,
  format = "cinema-stage",
}: {
  video: InviteVideo;
  inv?: Invitation;
  otherNames?: string;
  meta?: DesignMeta;
  lang: Locale;
  shape?: CardShape;
  paper?: string;
  format?: VideoFormat;
  labels: Labels;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const cineRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<"remotion" | "clip">(inv && meta ? "remotion" : "clip");
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef<number | null>(null);

  const title = pickTriplet(lang, video.title_en, video.title_ne, video.title_hi);
  const caption = pickTriplet(lang, video.caption_en, video.caption_ne, video.caption_hi);

  const remotionProps: WeddingFilmProps | null =
    inv && meta
      ? {
          partnerOne: pick(inv, "partner_one", lang),
          partnerTwo: pick(inv, "partner_two", lang),
          otherNames: otherNames || "",
          shubhaVivah: labels.shubhaVivah || "Shubha Vivah",
          shloka: inv.shloka,
          hosts: pick(inv, "hosts", lang),
          blessings: labels.blessings || "With the blessings of our elders",
          photoSrc: inv.hero_photo || inv.memories?.[0]?.src || video.poster || "/memories/lights.webp",
          hashtag: inv.hashtag,
          andLabel: labels.andLabel || "&",
          palette: meta.palette,
        }
      : null;

  useViewportReveal(
    cineRef,
    (cine) => {
      const ctx = gsap.context(() => {
        const brackets = cine.querySelectorAll(".inv-cine-c");
        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          onComplete: () => {
            gsap.set([cine, ...brackets], { clearProps: "transform,opacity" });
          },
        });
        tl.fromTo(cine, { scale: 0.94, y: 24, opacity: 0.4 }, { scale: 1, y: 0, opacity: 1, duration: 0.8 }, 0);
        if (brackets.length) {
          tl.fromTo(brackets, { scale: 0.4, opacity: 0.3 }, { scale: 1, opacity: 1, duration: 0.45, stagger: 0.06 }, 0.35);
        }
      }, cine);
      return () => ctx.revert();
    },
    [format, mode],
  );

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play()
        .then(() => setPlaying(true))
        .catch(() => {});
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const toggleMute = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const toggleFullscreen = () => {
    const c = containerRef.current;
    if (!c) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else {
      c.requestFullscreen().catch(() => {});
    }
  };

  const handleTimeUpdate = () => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    setProgress((v.currentTime / v.duration) * 100);
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    const v = videoRef.current;
    if (!v || !v.duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pos = (e.clientX - rect.left) / rect.width;
    v.currentTime = Math.max(0, Math.min(v.duration, pos * v.duration));
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) window.clearTimeout(controlsTimeoutRef.current);
    if (playing) {
      controlsTimeoutRef.current = window.setTimeout(() => setShowControls(false), 2500);
    }
  };

  useEffect(() => {
    return () => {
      if (controlsTimeoutRef.current) window.clearTimeout(controlsTimeoutRef.current);
    };
  }, []);

  const modeSwitcher = remotionProps && (
    <div className="mb-4 flex justify-center gap-2">
      <button
        type="button"
        onClick={() => setMode("remotion")}
        aria-pressed={mode === "remotion"}
        className={`rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wider transition ${
          mode === "remotion"
            ? "border-trim bg-on-stage text-stage-deep shadow-sm"
            : "border-trim/45 bg-stage-deep/50 text-on-stage/85 hover:border-trim"
        }`}
      >
        Remotion Story Reel
      </button>
      <button
        type="button"
        onClick={() => setMode("clip")}
        aria-pressed={mode === "clip"}
        className={`rounded-full border px-4 py-1.5 text-xs font-semibold tracking-wider transition ${
          mode === "clip"
            ? "border-trim bg-on-stage text-stage-deep shadow-sm"
            : "border-trim/45 bg-stage-deep/50 text-on-stage/85 hover:border-trim"
        }`}
      >
        {labels.play} (MP4)
      </button>
    </div>
  );

  const playerFrame = (
    <div ref={cineRef} className="inv-cine relative w-full p-2">
      {modeSwitcher}
      <i className="inv-cine-c inv-cine-c--tl" aria-hidden="true" />
      <i className="inv-cine-c inv-cine-c--tr" aria-hidden="true" />
      <i className="inv-cine-c inv-cine-c--bl" aria-hidden="true" />
      <i className="inv-cine-c inv-cine-c--br" aria-hidden="true" />

      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => playing && setShowControls(false)}
        className="inv-cine-frame group relative overflow-hidden bg-black"
      >
        {mode === "remotion" && remotionProps ? (
          <div className="relative aspect-[16/9] w-full overflow-hidden">
            <Player
              component={WeddingFilmComposition}
              inputProps={remotionProps}
              durationInFrames={360}
              fps={30}
              compositionWidth={1280}
              compositionHeight={720}
              controls
              loop
              clickToPlay
              acknowledgeRemotionLicense
              style={{ width: "100%", height: "100%" }}
              // the intro fades in from nothing, so the unplayed film shows a frame with the title already on it
              showPosterWhenUnplayed
              renderPoster={({ width, height }) => (
                <Thumbnail
                  component={WeddingFilmComposition}
                  inputProps={remotionProps}
                  durationInFrames={360}
                  fps={30}
                  compositionWidth={1280}
                  compositionHeight={720}
                  frameToDisplay={60}
                  style={{ width, height }}
                />
              )}
            />
          </div>
        ) : (
          <div className="relative aspect-[16/9] w-full overflow-hidden">
            <video
              ref={videoRef}
              src={video.src}
              poster={video.poster}
              playsInline
              preload="metadata"
              muted={muted}
              onTimeUpdate={handleTimeUpdate}
              onEnded={() => setPlaying(false)}
              onClick={togglePlay}
              className="h-full w-full cursor-pointer object-cover"
            >
              {video.webm && <source src={video.webm} type="video/webm" />}
              <source src={video.src} type="video/mp4" />
            </video>

            {!playing && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label={labels.play}
                className="inv-play-btn absolute inset-0 z-20 m-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-trim bg-stage-deep/85 text-on-stage shadow-2xl backdrop-blur-sm transition-transform duration-300 hover:scale-110 sm:h-20 sm:w-20"
              >
                <svg viewBox="0 0 24 24" className="ml-1 h-7 w-7 fill-current sm:h-8 sm:w-8" aria-hidden="true">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
              </button>
            )}

            <div
              className={`absolute inset-x-0 bottom-0 z-20 flex flex-col justify-end bg-gradient-to-t from-black/85 via-black/40 to-transparent p-4 transition-opacity duration-300 ${
                showControls || !playing ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              <div
                role="slider"
                tabIndex={0}
                aria-label="Video timeline"
                aria-valuenow={Math.round(progress)}
                aria-valuemin={0}
                aria-valuemax={100}
                onClick={handleSeek}
                onKeyDown={(e) => {
                  const v = videoRef.current;
                  if (!v) return;
                  if (e.key === "ArrowRight") v.currentTime = Math.min(v.duration, v.currentTime + 5);
                  if (e.key === "ArrowLeft") v.currentTime = Math.max(0, v.currentTime - 5);
                }}
                className="group/track relative mb-3 h-1.5 w-full cursor-pointer rounded-full bg-white/25 transition-all hover:h-2.5"
              >
                <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-200" style={{ width: `${progress}%` }} />
                <span
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 rounded-full border border-black/40 bg-white opacity-0 shadow group-hover/track:opacity-100"
                  style={{ left: `calc(${progress}% - 7px)` }}
                />
              </div>

              <div className="flex items-center justify-between text-sm text-white">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={togglePlay}
                    aria-label={playing ? labels.pause : labels.play}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                  >
                    {playing ? (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
                        <rect x="6" y="4" width="4" height="16" />
                        <rect x="14" y="4" width="4" height="16" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="ml-0.5 h-4 w-4 fill-current" aria-hidden="true">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={muted ? labels.unmute : labels.mute}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                  >
                    {muted ? (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2" aria-hidden="true">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <line x1="23" y1="9" x2="17" y2="15" />
                        <line x1="17" y1="9" x2="23" y2="15" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2" aria-hidden="true">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" />
                      </svg>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label="Fullscreen"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 hover:bg-white/25"
                >
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-current stroke-2" aria-hidden="true">
                    <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  if (format === "split-reel") {
    return (
      <section
        ref={sectionRef}
        aria-labelledby="wedding-film-h"
        className="inv-film-sec relative w-full border-y border-trim/45 px-4 py-16 text-on-stage sm:py-24"
      >
        <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-[0.82fr_1.18fr]">
          <div className="text-center lg:text-left">
            <h2 id="wedding-film-h" className="font-display text-4xl leading-tight text-on-stage sm:text-5xl">
              {title || labels.title}
            </h2>
            <LotusDivider className="mx-auto my-5 w-36 text-trim lg:mx-0" />
            <p className="text-base leading-relaxed text-on-stage/85 sm:text-lg">{caption || labels.body}</p>
            {mode === "clip" && (
              <div className="mt-6 flex flex-wrap justify-center gap-3 lg:justify-start">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-trim bg-on-stage px-6 text-sm font-semibold text-stage transition hover:opacity-90"
                >
                  {playing ? labels.pause : labels.play}
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full border border-trim/65 px-5 text-sm font-semibold text-on-stage hover:border-trim"
                >
                  {muted ? labels.unmute : labels.mute}
                </button>
              </div>
            )}
          </div>
          <div>{playerFrame}</div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      aria-labelledby="wedding-film-h"
      className="inv-film-sec relative w-full border-y border-trim/45 px-4 py-16 text-center sm:py-24"
    >
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          id="wedding-film-h"
          title={title || labels.title}
          subtitle={caption || labels.body}
          tone="stage"
          className="mb-10 sm:mb-14"
        />
        <div className="mx-auto max-w-4xl">{playerFrame}</div>
      </div>
    </section>
  );
}
