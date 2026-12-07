/**
 * The understated header: the wordmark on the left, four links in the middle, "Open Invitation" and the sound toggle on the
 * right. It is transparent over the velvet and takes on a burgundy ground once the page scrolls. On a phone it is the
 * monogram and a menu button (a real disclosure: keyboard and screen-reader friendly, closes on Escape).
 */
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useShell } from "@/components/invitation/InvitationShell";
import { useLang } from "@/lib/useLang";
import { stationeryPath } from "@/lib/stationeryPaths";
import type { Phase } from "./ScarletEnvelope";

const LINKS = [
  ["invitation", "Invitation"],
  ["families", "Families"],
  ["date", "Date"],
  ["ceremonies", "Ceremonies"],
  ["vows", "Vows"],
  ["location", "Location"],
] as const;

const EnvelopeIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round">
    <rect x="3" y="5.5" width="18" height="13" rx="1.5" />
    <path d="M3.5 6.5 12 13l8.5-6.5" />
  </svg>
);

export function ScarletNav({ initials, phase, onOpen, onGo }: { initials: string; phase: Phase; onOpen: () => void; onGo: (id: string) => void }) {
  const { music } = useShell();
  const lang = useLang() ?? "en";
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const mono = initials.split("").join(" & ");

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [menu]);

  const go = (id: string) => {
    setMenu(false);
    onGo(id);
  };
  const canOpen = phase === "closed";

  return (
    <header className="sc-nav" data-scrolled={scrolled ? "" : undefined}>
      <div className="sc-nav-in">
        <a className="sc-wordmark" href="#top" onClick={(e) => { e.preventDefault(); go("top"); }} aria-label="शुभ विवाह: ऊपर जाएँ">
          <span className="sc-wordmark-mono" aria-hidden="true">{mono}</span>
          <span className="sc-wordmark-text st-deva-display" lang="hi">शुभ विवाह</span>
        </a>
        <nav className="sc-nav-links" aria-label="निमंत्रण">
          {LINKS.map(([id, label]) => (
            <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); go(id); }}>
              {label}
            </a>
          ))}
        </nav>
        <div className="sc-nav-right">
          {music.available && (
            <button type="button" className="sc-nav-icon" onClick={music.toggle} aria-pressed={music.playing} aria-label={music.playing ? "Sound off" : "Sound on"}>
              ♪{!music.playing && <span className="sc-nav-slash" aria-hidden="true" />}
            </button>
          )}
          <button type="button" className="sc-nav-open" onClick={onOpen} disabled={!canOpen} aria-disabled={!canOpen}>
            <EnvelopeIcon />
            <span>Open Invitation</span>
          </button>
          <button type="button" className="sc-nav-menu" aria-expanded={menu} aria-controls="sc-menu" onClick={() => setMenu((m) => !m)}>
            <span className="sc-burger" aria-hidden="true" />
            <span className="sc-sr">Menu</span>
          </button>
        </div>
      </div>
      <div id="sc-menu" ref={panel} className="sc-menu" hidden={!menu}>
        {LINKS.map(([id, label]) => (
          <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); go(id); }}>
            {label}
          </a>
        ))}
        <button type="button" onClick={() => { setMenu(false); onOpen(); }} disabled={!canOpen}>
          Open Invitation
        </button>
        <Link to={stationeryPath(lang)}>All templates</Link>
      </div>
    </header>
  );
}
