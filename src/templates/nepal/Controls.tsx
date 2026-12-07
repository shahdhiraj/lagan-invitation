/**
 * The small floating controls of the Nepali templates: language, music (play, pause and a volume that goes down to mute) and back to top.
 * Music is the existing bansuri recording of the shell, started only by the guest; the volume is Howler's master volume.
 */
import { useEffect, useState } from "react";
import { Howler } from "howler";
import { useShell } from "@/components/invitation/InvitationShell";
import { NepalLangToggle } from "./parts";
import type { NepalView } from "./view";

export function NepalControls({ view, onToggleLang, className }: { view: NepalView; onToggleLang: () => void; className: string }) {
  const { music } = useShell();
  const [vol, setVol] = useState(0.8);
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const on = () => setShowTop(window.scrollY > window.innerHeight * 0.9);
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <div className={className} role="group" aria-label={view.t.music}>
      <NepalLangToggle view={view} onToggle={onToggleLang} />
      {music.available ? (
        <>
          <button type="button" className="np-ctl" onClick={music.toggle} aria-pressed={music.playing} aria-label={music.playing ? view.t.pauseMusic : view.t.playMusic}>
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {music.playing ? <path d="M8 5v14M16 5v14" /> : <path d="M8 5l11 7-11 7z" />}
            </svg>
          </button>
          <label className="np-ctl np-ctl-vol">
            <span className="np-sr">{view.t.musicVolume}</span>
            <input
              className="np-vol"
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={vol}
              aria-label={view.t.musicVolume}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVol(v);
                Howler.volume(v);
              }}
            />
          </label>
        </>
      ) : null}
      {showTop && (
        <button type="button" className="np-ctl" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} aria-label={view.t.backToTop}>
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 19V5M6 11l6-6 6 6" />
          </svg>
        </button>
      )}
    </div>
  );
}
