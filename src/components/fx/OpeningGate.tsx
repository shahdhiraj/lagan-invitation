/**
 * The opening screen. Browsers only let a page play sound after a tap, so the invitation begins with one: "begin with music"
 * starts the bansuri and the automatic scroll together; "begin without music" starts only the scroll. Either way the page
 * then turns itself, and the visitor can take over at any moment by scrolling. The sound choice is the visitor's, never assumed.
 */
import "@/styles/stationery-fx.css";

export function OpeningGate({ names, subtitle, soundAvailable, onStart }: { names: string; subtitle: string; soundAvailable: boolean; onStart: (withSound: boolean) => void }) {
  return (
    <div className="fxo-gate" role="dialog" aria-modal="true" aria-label="निमंत्रण आरंभ करें">
      <p className="fxo-gate-names" lang="hi">
        {names}
      </p>
      <p className="fxo-gate-sub" lang="hi">
        {subtitle}
      </p>
      <span className="fxo-gate-line" aria-hidden="true" />
      <div className="fxo-gate-actions">
        {soundAvailable && (
          <button type="button" className="fxo-gate-btn fxo-gate-main" onClick={() => onStart(true)} autoFocus>
            <span lang="hi">संगीत के साथ आरंभ करें</span>
            <span className="fxo-gate-en">Begin with music</span>
          </button>
        )}
        <button type="button" className={`fxo-gate-btn ${soundAvailable ? "" : "fxo-gate-main"}`} onClick={() => onStart(false)} autoFocus={!soundAvailable}>
          <span lang="hi">{soundAvailable ? "बिना संगीत के" : "आरंभ करें"}</span>
          <span className="fxo-gate-en">{soundAvailable ? "Begin without music" : "Begin"}</span>
        </button>
      </div>
      <p className="fxo-gate-hint" lang="en">
        The invitation scrolls by itself. Scroll to take over.
      </p>
    </div>
  );
}

/** the small switch for the automatic scroll, in the controls */
export function AutoScrollToggle({ running, onToggle, className }: { running: boolean; onToggle: () => void; className: string }) {
  return (
    <button type="button" className={className} onClick={onToggle} aria-pressed={running} aria-label={running ? "अपने आप स्क्रॉल बंद करें · Stop auto scroll" : "अपने आप स्क्रॉल चालू करें · Start auto scroll"}>
      <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        {running ? <path d="M8 5v14M16 5v14" /> : <path d="M12 4v14M6 13l6 6 6-6" />}
      </svg>
      <span className="fxo-auto-label">Auto</span>
    </button>
  );
}
