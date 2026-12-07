/**
 * The discreet controls of Royal Peacock Wedding. There is no play button: the invitation moves only as you scroll. A small
 * floating bar over the lower edge of the full-screen stage carries nine gold scene markers (each jumps straight to its scene,
 * the active one is larger and named), a thin gold progress line, a sound switch where the site has authorised music, Read Full
 * Invitation and Share. Every control is at least 44px and has an accessible name.
 */
import type { ReactNode, Ref } from "react";
import { Link } from "react-router-dom";
import { AutoScrollToggle } from "@/components/fx/OpeningGate";
import { SCENES } from "./config";

const Ico = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

type Props = {
  scene: number;
  label: string;
  music: { available: boolean; playing: boolean; toggle: () => void };
  status: string;
  templatesHref: string;
  progressRef: Ref<HTMLSpanElement>;
  onGo: (i: number) => void;
  onRead: () => void;
  onShare: () => void;
  auto: { running: boolean; toggle: () => void };
};

export function ScrollControls({ scene, label, music, status, templatesHref, progressRef, onGo, onRead, onShare, auto }: Props) {
  const n = String(scene + 1).padStart(2, "0");
  const t = String(SCENES.length).padStart(2, "0");
  return (
    <div className="rp-float">
      <nav className="rp-markers" aria-label="दृश्य चुनें · Scenes">
        <span className="rp-markers-line" aria-hidden="true">
          <span ref={progressRef} className="rp-progress-fill" />
        </span>
        <ol>
          {SCENES.map((s, i) => (
            <li key={s.id} data-active={i === scene ? "" : undefined}>
              <button type="button" onClick={() => onGo(i)} aria-current={i === scene ? "step" : undefined} aria-label={`दृश्य ${i + 1}: ${s.label}`}>
                <span className="rp-dot" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ol>
      </nav>
      <div className="rp-float-row">
        <Link className="rp-ctl rp-ctl-text" to={templatesHref}>
          <span aria-hidden="true">←</span> Templates
        </Link>
        <p className="rp-now" aria-live="polite">
          <span className="rp-now-n">
            {n} / {t}
          </span>
          <span aria-hidden="true"> — </span>
          <span lang="hi" className="rp-now-l">
            {label}
          </span>
        </p>
        <div className="rp-tools">
          <AutoScrollToggle className="rp-ctl rp-ctl-text" running={auto.running} onToggle={auto.toggle} />
          {music.available && (
            <button type="button" className="rp-ctl" onClick={music.toggle} aria-pressed={music.playing} aria-label={music.playing ? "संगीत बंद · Sound off" : "संगीत चालू · Sound on"}>
              <Ico>
                <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
                {!music.playing && <path d="M3 3l18 18" />}
              </Ico>
            </button>
          )}
          <button type="button" className="rp-ctl rp-ctl-text" onClick={onRead}>
            Read Full Invitation
          </button>
          <button type="button" className="rp-ctl" onClick={onShare} aria-label="निमंत्रण साझा करें · Share Invitation">
            <Ico>
              <path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" />
            </Ico>
          </button>
        </div>
      </div>
      {status && (
        <p className="rp-status rp-status-bar" role="status">
          {status}
        </p>
      )}
    </div>
  );
}
