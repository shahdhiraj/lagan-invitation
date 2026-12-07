import type { Locale } from "@/lib/types";

export function MusicToggle({
  playing,
  onToggle,
  lang,
  labelText,
}: {
  playing: boolean;
  onToggle: () => void;
  lang: Locale;
  labelText?: string;
}) {
  const aria =
    lang === "hi"
      ? (playing ? "मङ्गल धुन बंद करें" : "मङ्गल धुन चलाएं")
      : lang === "ne"
        ? (playing ? "मङ्गल धुन बन्द गर्नुहोस्" : "मङ्गल धुन बजाउनुहोस्")
        : (playing ? "Turn Mangal Dhun off" : "Play Mangal Dhun");

  const visibleLabel = labelText || (lang === "en" ? "Mangal Dhun" : "मङ्गल धुन");

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={playing}
      aria-label={aria}
      title={aria}
      className={`inv-music-btn group flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-xs font-medium backdrop-blur-md transition-all select-none ${
        playing
          ? "border-trim/85 bg-stage-deep/90 text-on-stage shadow-[0_0_18px_rgba(212,165,55,0.4)]"
          : "border-trim/45 bg-stage-deep/70 text-on-stage/85 hover:border-trim/80 hover:bg-stage-deep/90 hover:text-on-stage"
      }`}
    >
      <span className="flex items-center gap-2">
        {playing ? (
          <span className="inv-music-eq" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        ) : (
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 fill-none stroke-current stroke-2" aria-hidden="true">
            <path d="M9 18V6l10-2v12" />
            <circle cx="7" cy="18" r="2" />
            <circle cx="17" cy="16" r="2" />
            <path d="M3 3l18 18" strokeWidth="2" />
          </svg>
        )}
        <span className="tracking-wide">{visibleLabel}</span>
      </span>
    </button>
  );
}
