import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Petals, type Confetti } from "./Petals";
import { ScratchDate } from "./ScratchDate";
import type { DateRevealStyle } from "./designs/meta";

type Props = {
  /** How the date is hidden until the guest uncovers it. */
  style: DateRevealStyle;
  /** The date card itself: ordinary text, always in the page, so it reads without JavaScript or for screen readers. */
  children: ReactNode;
  /** The line shown on the cover, and the accessible name of the control. */
  hint: string;
  /** The label of the "Reveal date" button. */
  label: string;
  confetti?: Confetti;
  onReveal?: () => void;
};

const reducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The shared frame: the date card with a cover on top, and a shower of confetti once it is gone. */
function Frame({ children, cover, done, confetti }: { children: ReactNode; cover: ReactNode; done: boolean; confetti?: Confetti }) {
  return (
    <div className="relative mx-auto w-full max-w-[440px]">
      <div className="relative overflow-hidden rounded-lg border border-trim/70 bg-surface shadow-[0_24px_45px_-28px_rgb(0_0_0/0.45)]">
        <div className="relative isolate z-0">{children}</div>
        {cover}
      </div>
      {done && <Petals count={24} {...confetti} />}
    </div>
  );
}

/** Seven ways to uncover the date. Wiping styles share ScratchDate; the rest animate in CSS. */
export function DateReveal({ style, children, hint, label, confetti, onReveal }: Props) {
  if (style === "foil" || style === "gulal" || style === "shadow") {
    return (
      <ScratchDate kind={style} hint={hint} revealLabel={label} confetti={confetti} onReveal={onReveal}>
        {children}
      </ScratchDate>
    );
  }
  if (style === "seal") return <SealReveal hint={hint} label={label} confetti={confetti} onReveal={onReveal}>{children}</SealReveal>;
  if (style === "lotus") return <LotusReveal hint={hint} label={label} confetti={confetti} onReveal={onReveal}>{children}</LotusReveal>;
  return <SliderReveal kind={style} hint={hint} confetti={confetti} onReveal={onReveal}>{children}</SliderReveal>;
}

function useCover(openMs: number, onReveal?: () => void) {
  const [phase, setPhase] = useState<"closed" | "opening" | "open">("closed");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const trigger = () => {
    if (phase !== "closed") return;
    if (reducedMotion()) {
      setPhase("open");
      onReveal?.();
      return;
    }
    setPhase("opening");
    timer.current = window.setTimeout(() => {
      setPhase("open");
      onReveal?.();
    }, openMs);
  };
  return { phase, trigger };
}

function SealMark() {
  return (
    <svg viewBox="0 0 64 64" className="inv-dr-seal-mark" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <circle key={i} cx={32 + Math.cos(a) * 24} cy={32 + Math.sin(a) * 24} r="7" className="fill-brand" />;
      })}
      <circle cx="32" cy="32" r="25" className="fill-brand" />
      <circle cx="32" cy="32" r="20" fill="none" className="stroke-surface" strokeWidth="1" opacity="0.6" />
      <g transform="translate(32 40)" className="fill-surface">
        {[-64, -32, 0, 32, 64].map((a) => (
          <path key={a} d="M0 0 C-4 -4 -5 -11 0 -17 C5 -11 4 -4 0 0Z" transform={`rotate(${a})`} />
        ))}
      </g>
    </svg>
  );
}

function SealReveal({
  children, hint, label, confetti, onReveal,
}: { children: ReactNode; hint: string; label: string; confetti?: Confetti; onReveal?: () => void }) {
  const { phase, trigger } = useCover(1500, onReveal);
  const cover =
    phase === "open" ? null : (
      <button type="button" onClick={trigger} aria-label={label} className={`inv-dr-seal ${phase === "opening" ? "is-open" : ""}`}>
        {["t", "b", "l", "r"].map((k) => (
          <span key={k} className={`inv-dr-flap inv-dr-flap-${k}`} />
        ))}
        <SealMark />
        {Array.from({ length: 7 }, (_, i) => {
          const a = (i / 7) * Math.PI * 2 + 0.4;
          return (
            <span
              key={i}
              className="inv-dr-shard"
              style={{ "--tx": `${Math.round(Math.cos(a) * 120)}px`, "--ty": `${Math.round(Math.sin(a) * 70)}px`, "--r": `${i * 83}deg` } as CSSProperties}
            />
          );
        })}
        <span className="inv-dr-hint">{hint}</span>
      </button>
    );
  return <Frame cover={cover} done={phase === "open"} confetti={confetti}>{children}</Frame>;
}

const LOTUS_LAYERS = [
  { s: 0.95, op: 0.5, angles: [-78, -52, -26, 26, 52, 78], d: 0 },
  { s: 0.82, op: 0.7, angles: [-62, -36, -12, 12, 36, 62], d: 0.12 },
  { s: 0.68, op: 0.9, angles: [-42, -14, 14, 42], d: 0.24 },
  { s: 0.54, op: 1, angles: [0], d: 0.36 },
];

function LotusReveal({
  children, hint, label, confetti, onReveal,
}: { children: ReactNode; hint: string; label: string; confetti?: Confetti; onReveal?: () => void }) {
  const { phase, trigger } = useCover(2200, onReveal);
  const cover =
    phase === "open" ? null : (
      <button type="button" onClick={trigger} aria-label={label} className={`inv-dr-lotus ${phase === "opening" ? "is-open" : ""}`}>
        <svg viewBox="0 0 200 130" className="inv-dr-lotus-svg" aria-hidden="true">
          <circle cx="100" cy="86" r="46" className="inv-dr-lotus-glow" />
          <g transform="translate(100 112)">
            {LOTUS_LAYERS.map((layer) =>
              layer.angles.map((a) => (
                <path
                  key={`${layer.s}${a}`}
                  d="M0 0 C-17 -14 -20 -58 0 -100 C20 -58 17 -14 0 0Z"
                  className="inv-dr-petal fill-brand stroke-surface"
                  strokeWidth="0.9"
                  style={{ "--a": a, "--s": layer.s, "--d": `${layer.d}s`, fillOpacity: layer.op } as CSSProperties}
                />
              )),
            )}
          </g>
          <circle cx="100" cy="82" r="7" className="inv-dr-lotus-core fill-trim" />
        </svg>
        <span className="inv-dr-hint">{hint}</span>
      </button>
    );
  return <Frame cover={cover} done={phase === "open"} confetti={confetti}>{children}</Frame>;
}

function SliderReveal({
  kind, children, hint, confetti, onReveal,
}: { kind: "gate" | "scroll"; children: ReactNode; hint: string; confetti?: Confetti; onReveal?: () => void }) {
  const [p, setP] = useState(0);
  const [settling, setSettling] = useState(false);
  const [done, setDone] = useState(false);
  const settledRef = useRef(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function settle(to: number) {
    window.clearTimeout(timer.current);
    settledRef.current = to >= 100;
    setSettling(true);
    setP(to);
    timer.current = window.setTimeout(() => {
      setSettling(false);
      if (to >= 100) {
        setDone(true);
        onReveal?.();
      }
    }, 650);
  }

  const style = { "--p": p } as CSSProperties;
  const cover = done ? null : (
    <>
      {kind === "gate" ? (
        <>
          <span aria-hidden="true" className="inv-dr-gatepanel inv-dr-gatepanel-l" />
          <span aria-hidden="true" className="inv-dr-gatepanel inv-dr-gatepanel-r" />
        </>
      ) : (
        <>
          <span aria-hidden="true" className="inv-dr-rolled" />
          <span aria-hidden="true" className="inv-dr-roller" />
        </>
      )}
      <span className="inv-dr-hint inv-dr-hint-slide" style={{ opacity: Math.max(0, 1 - p / 18) }} aria-hidden="true">{hint}</span>
      <input
        type="range" min={0} max={100} step={1} value={p}
        aria-label={hint}
        className={`inv-dr-range inv-dr-range-${kind}`}
        style={style}
        onChange={(e) => {
          const v = Number(e.target.value);
          if (v >= 96) settle(100);
          else {
            settledRef.current = false;
            setP(v);
          }
        }}
        onPointerUp={() => !settledRef.current && settle(0)}
      />
    </>
  );
  return (
    <div style={style} className={`inv-dr-slider inv-dr-${kind} ${settling ? "is-settling" : ""} ${done ? "is-done" : ""}`}>
      <Frame cover={cover} done={done} confetti={confetti}>
        <div className="inv-dr-content">{children}</div>
      </Frame>
    </div>
  );
}
