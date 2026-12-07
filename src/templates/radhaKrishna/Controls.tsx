/**
 * The discreet controls, in the burgundy margin: chapter markers (seven or more small gold dots on a thin gold line that fills
 * as you read; the active one is larger and shows its name, and each is a button that jumps straight there), previous and next
 * chapter, back to the beginning, Read Full Invitation, Share and, where the site has authorised music, a sound switch.
 */
import type { ReactNode, Ref } from "react";
import { Link } from "react-router-dom";
import { AutoScrollToggle } from "@/components/fx/OpeningGate";
import type { ChapterDef } from "./config";

const Ico = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
    {children}
  </svg>
);

export function ChapterProgress({ chapters, active, named, fillRef, onGo, className }: { chapters: ChapterDef[]; active: number; named: boolean; fillRef?: Ref<HTMLSpanElement>; onGo: (i: number) => void; className?: string }) {
  return (
    <nav className={`rk-progress ${className ?? ""}`} aria-label="अध्याय · Chapters" data-named={named ? "" : undefined}>
      <span className="rk-progress-line" aria-hidden="true">
        <span ref={fillRef} className="rk-progress-fill" />
      </span>
      <ol className="rk-markers">
        {chapters.map((c, i) => (
          <li key={c.id + i} data-active={i === active ? "" : undefined}>
            <button type="button" className="rk-marker" onClick={() => onGo(i)} aria-current={i === active ? "step" : undefined} aria-label={`अध्याय ${i + 1}: ${c.label}`}>
              <span className="rk-dot" aria-hidden="true" />
              <span className="rk-dot-label" lang="hi" aria-hidden="true">
                {named || i === active ? c.label : ""}
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export type Music = { available: boolean; playing: boolean; toggle: () => void };

export function SoundToggle({ music }: { music: Music }) {
  if (!music.available) return null;
  return (
    <button type="button" className="rk-ctl" onClick={music.toggle} aria-pressed={music.playing} aria-label={music.playing ? "संगीत बंद · Sound off" : "संगीत चालू · Sound on"}>
      <Ico>
        <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
        {!music.playing && <path d="M3 3l18 18" />}
      </Ico>
    </button>
  );
}

export function ShareButton({ onShare }: { onShare: () => void }) {
  return (
    <button type="button" className="rk-ctl" onClick={onShare} aria-label="निमंत्रण साझा करें · Share Invitation">
      <Ico>
        <path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" />
      </Ico>
    </button>
  );
}

type Props = {
  chapters: ChapterDef[];
  active: number;
  named: boolean;
  fillRef: Ref<HTMLSpanElement>;
  music: Music;
  status: string;
  templatesHref: string;
  onGo: (i: number) => void;
  onTop: () => void;
  onRead: () => void;
  onShare: () => void;
  auto: { running: boolean; toggle: () => void };
};

export function ChapterControls(p: Props) {
  const n = String(p.active + 1).padStart(2, "0");
  const t = String(p.chapters.length).padStart(2, "0");
  return (
    <div className="rk-controls">
      <ChapterProgress chapters={p.chapters} active={p.active} named={p.named} fillRef={p.fillRef} onGo={p.onGo} />
      <div className="rk-bar">
        <Link className="rk-ctl rk-ctl-text" to={p.templatesHref}>
          <span aria-hidden="true">←</span> Templates
        </Link>
        <p className="rk-now" aria-live="polite">
          {n} / {t}
        </p>
        <div className="rk-tools" role="group" aria-label="नियंत्रण · Controls">
          <button type="button" className="rk-ctl" onClick={() => p.onGo(p.active - 1)} disabled={p.active === 0} aria-label="पिछला अध्याय · Previous chapter">
            <Ico>
              <path d="M5 15l7-7 7 7" />
            </Ico>
          </button>
          <button type="button" className="rk-ctl" onClick={() => p.onGo(p.active + 1)} disabled={p.active === p.chapters.length - 1} aria-label="अगला अध्याय · Next chapter">
            <Ico>
              <path d="M5 9l7 7 7-7" />
            </Ico>
          </button>
          <button type="button" className="rk-ctl" onClick={p.onTop} aria-label="शुरुआत पर लौटें · Back to the beginning">
            <Ico>
              <path d="M12 19V6M6 11l6-6 6 6M5 20h14" />
            </Ico>
          </button>
          <AutoScrollToggle className="rk-ctl rk-ctl-text" running={p.auto.running} onToggle={p.auto.toggle} />
          <SoundToggle music={p.music} />
          <button type="button" className="rk-ctl rk-ctl-text" onClick={p.onRead}>
            Read Full Invitation
          </button>
          <ShareButton onShare={p.onShare} />
        </div>
      </div>
      {p.status && (
        <p className="rk-status" role="status">
          {p.status}
        </p>
      )}
    </div>
  );
}
