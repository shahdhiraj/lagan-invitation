import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cleanGuestName } from "@/lib/invite-format";
import type { InviteDesign, Locale } from "@/lib/types";
import { DESIGNS } from "./designs/meta";
import { GuestContext } from "./guest";
import { Petals } from "./Petals";

type Stage = "closed" | "opening" | "entering" | "open";


export type GateLabels = {
  shubhaVivah: string;
  youAreInvited: string;
  dear: string;
  /** What the button says: "Open the doors", "Light the diyos"… depends on the design */
  openCta: string;
  skip: string;
};

/**
 * Wraps a guest invitation. Shows the closed gate over the card until the guest taps it; the card itself is
 * server-rendered underneath (children), so it works without JavaScript too.
 *
 * The gate artwork (`art`) is static markup rendered on the server. This component only tracks the stage and
 * writes it to `data-stage` / `data-open`; invite.css animates the artwork from those.
 */
export function InviteShell({
  slug, lang, design, names, labels, langToggle, musicToggle, art, persist = true, onOpen, onOpenStateChange, children,
}: {
  slug: string;
  lang: Locale;
  design: InviteDesign;
  /** "आरती र सुजन" style line shown under the artwork */
  names: string;
  labels: GateLabels;
  langToggle: ReactNode;
  musicToggle?: ReactNode;
  art: ReactNode;
  /** Remember in this browser tab that the card was opened. Off for design previews, which should replay. */
  persist?: boolean;
  /** Fired when guest taps to open */
  onOpen?: () => void;
  /** Notifies parent when the gate stage becomes open */
  onOpenStateChange?: (open: boolean) => void;
  children: ReactNode;
}) {
  const { timing, confetti, artWidth, aspect, rise = 0 } = DESIGNS[design];
  const [stage, setStage] = useState<Stage>("closed");
  const [guest, setGuest] = useState("");
  const [petals, setPetals] = useState(false);
  const timers = useRef<number[]>([]);
  const storageKey = `lagan-invite-open:${slug}`;

  useEffect(() => {
    const to = cleanGuestName(new URLSearchParams(window.location.search).get("to"));
    // Reading the URL and sessionStorage can only happen after hydration.
    /* eslint-disable react-hooks/set-state-in-effect */
    if (to) setGuest(to);
    if (persist && sessionStorage.getItem(storageKey)) setStage("open");
    /* eslint-enable react-hooks/set-state-in-effect */
    const activeTimers = timers.current;
    return () => {
      activeTimers.forEach(clearTimeout);
      timers.current = [];
    };
  }, [storageKey, persist]);

  // Lock page scroll while the gate covers the screen, and notify parent when open.
  useEffect(() => {
    onOpenStateChange?.(stage === "open");
    if (stage === "open") {
      document.documentElement.style.overflow = "";
      return;
    }
    const el = document.documentElement;
    el.style.overflow = "hidden";
    return () => {
      el.style.overflow = "";
    };
  }, [stage, onOpenStateChange]);

  const finish = useCallback(() => {
    setStage("open");
    if (persist) sessionStorage.setItem(storageKey, "1");
    window.scrollTo(0, 0);
    requestAnimationFrame(() => document.getElementById("invite-top")?.focus({ preventScroll: true }));
  }, [storageKey, persist]);

  const open = useCallback(
    (animate: boolean) => {
      if (stage !== "closed") return;
      onOpen?.();
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!animate || reduced) {
        finish();
        return;
      }
      setStage("opening");
      timers.current.push(
        window.setTimeout(() => {
          setStage("entering");
          setPetals(true);
        }, timing.enterAt),
        window.setTimeout(finish, timing.finishAt),
        window.setTimeout(() => setPetals(false), 8000),
      );
    },
    [stage, finish, timing, onOpen],
  );

  return (
    <GuestContext value={guest}>
      {/* Without JavaScript the gate can't open, so hide it and show the card. */}
      <noscript>
        <style>{`#invite-gate{display:none!important}`}</style>
      </noscript>

      {stage !== "open" && (
        <div
          id="invite-gate"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gate-title"
          data-stage={stage}
          data-open={stage === "closed" ? undefined : ""}
          className={`inv-gate-bg fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden px-4 pb-6 pt-5 text-on-stage transition-opacity duration-700 ${
            stage === "entering" ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="inv-gate-top flex w-full max-w-lg items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => open(false)}
                className="min-h-11 rounded-full px-1 text-[13px] leading-tight text-on-stage/90 underline-offset-4 hover:underline sm:px-3 sm:text-sm"
              >
                {labels.skip}
              </button>
              {musicToggle}
            </div>
            {langToggle}
          </div>

          {/* z-10: artwork that overflows its box (an opened envelope flap, a lantern glow) goes behind the heading */}
          <div className="inv-gate-head relative z-10 flex flex-col items-center text-center">
            <p id="gate-title" lang="ne" className="font-display text-3xl leading-tight text-on-stage sm:text-4xl">
              शुभ विवाह
            </p>
            {lang === "en" && <p className="text-xs uppercase tracking-[0.3em] text-on-stage/80">{labels.shubhaVivah}</p>}
            <p className="mt-2 min-h-7 text-lg">{guest ? labels.dear.replace("{name}", guest) : labels.youAreInvited}</p>
          </div>

          <div className="inv-gate-stage">
            <button
              type="button"
              data-gate-open=""
              onClick={() => open(true)}
              aria-label={labels.openCta}
              className="inv-gate-art relative shrink-0"
              style={{ "--art-max": `${artWidth}px`, "--art-aspect": aspect, "--art-rise": rise } as CSSProperties}
            >
              {art}
            </button>
          </div>

          <div className="inv-gate-foot flex flex-col items-center gap-2 text-center">
            <p className="font-display text-2xl text-on-stage">{names}</p>
            <button
              type="button"
              onClick={() => open(true)}
              className="glow-pulse inline-flex min-h-12 items-center gap-2 rounded-full border border-trim bg-on-stage px-7 text-lg font-medium text-stage hover:opacity-90"
            >
              {labels.openCta}
            </button>
          </div>
        </div>
      )}

      {petals && <Petals colors={confetti.colors} shape={confetti.shape} />}
      {children}
    </GuestContext>
  );
}
