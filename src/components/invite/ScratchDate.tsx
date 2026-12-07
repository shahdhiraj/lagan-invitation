import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { Petals, type Confetti } from "./Petals";

/** What covers the date: gold `foil`, a pile of coloured holi powder (`gulal`), or a `shadow` of night that lamplight wipes away. */
export type ScratchKind = "foil" | "gulal" | "shadow";

/** Brush size and how much must be cleared, per kind. Soft kinds wipe with a feathered pool rather than a hard line. */
const KIND = {
  foil: { brush: 36, reveal: 0.42, soft: false },
  gulal: { brush: 28, reveal: 0.4, soft: true },
  shadow: { brush: 52, reveal: 0.38, soft: true },
} as const;

const POWDER = ["#e8467c", "#f7931e", "#3da35d", "#7b3fb8", "#f9d423", "#d6261c"];

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/**
 * Rich metallic gold foil matching the Saubhagya scratch card:
 * 7-stop diagonal metallic shimmer, foil grain, double crimson hairline inner border
 * with diamond dots along top/bottom tracks, heart outline glyph & curved underline.
 */
function paintFoil(ctx: CanvasRenderingContext2D, width: number, height: number, hint: string) {
  const g = ctx.createLinearGradient(0, 0, width, height);
  [
    [0, "#B8832A"],
    [0.2, "#F2D184"],
    [0.38, "#CB9A3C"],
    [0.55, "#FBE9B0"],
    [0.72, "#B98428"],
    [0.88, "#EBC66E"],
    [1, "#A6741F"],
  ].forEach(([stop, col]) => g.addColorStop(stop as number, col as string));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  // Subtle foil grain
  const rnd = seeded(17);
  for (let i = 0; i < (width * height) / 140; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,248,220,0.32)" : "rgba(96,56,8,0.14)";
    ctx.fillRect(rnd() * width, rnd() * height, 1.3, 1.3);
  }

  // Double inner crimson border & diamond dots along top & bottom edges
  const pad = Math.min(14, width * 0.04);
  const gap = 8;
  ctx.strokeStyle = "rgba(126,14,26,0.85)";
  ctx.lineWidth = 1.6;
  ctx.strokeRect(pad, pad, width - 2 * pad, height - 2 * pad);
  ctx.lineWidth = 1;
  ctx.strokeRect(pad + gap, pad + gap, width - 2 * (pad + gap), height - 2 * (pad + gap));

  ctx.fillStyle = "rgba(126,14,26,0.8)";
  const r = 2.6;
  const topY = pad + gap * 0.5;
  const botY = height - pad - gap * 0.5;
  for (let x = pad + 14; x < width - pad - 10; x += 15) {
    for (const y of [topY, botY]) {
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Heart outline icon above text
  const cx = width / 2;
  const cy = height / 2;
  const isDeva = /[\u0900-\u097F]/.test(hint);
  const fontSize = Math.round(Math.min(width / (isDeva ? 11.5 : 14.5), 24));
  const font = getComputedStyle(document.body).fontFamily;

  ctx.strokeStyle = "rgba(106,12,22,0.85)";
  ctx.lineWidth = 1.7;
  const hs = fontSize * 0.72;
  const hy = cy - fontSize * 1.45;
  ctx.beginPath();
  ctx.moveTo(cx, hy + hs * 0.85);
  ctx.bezierCurveTo(cx - hs * 1.35, hy - hs * 0.1, cx - hs * 0.65, hy - hs * 1.0, cx, hy - hs * 0.3);
  ctx.bezierCurveTo(cx + hs * 0.65, hy - hs * 1.0, cx + hs * 1.35, hy - hs * 0.1, cx, hy + hs * 0.85);
  ctx.stroke();

  // Prompt text with engraved highlight + crimson ink
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `600 ${fontSize}px ${font}`;
  ctx.fillStyle = "rgba(255,250,230,0.6)";
  ctx.fillText(hint, cx + 1, cy + 4, width - 48);
  ctx.fillStyle = "#6A0C16";
  ctx.fillText(hint, cx, cy + 3, width - 48);

  // Subtle curved underline arc beneath the text
  const arcY = cy + fontSize * 1.15;
  ctx.strokeStyle = "rgba(106,12,22,0.72)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx - 34, arcY);
  ctx.quadraticCurveTo(cx, arcY + 8, cx + 34, arcY);
  ctx.stroke();
}

function paintGulal(ctx: CanvasRenderingContext2D, width: number, height: number, hint: string) {
  const rnd = seeded(42);
  ctx.fillStyle = "#f4e3c8";
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 48; i++) {
    const x = rnd() * width;
    const y = rnd() * height;
    const r = 26 + rnd() * 48;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const c = POWDER[Math.floor(rnd() * POWDER.length)];
    g.addColorStop(0, c);
    g.addColorStop(0.6, c + "cc");
    g.addColorStop(1, c + "00");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < (width * height) / 45; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.28)" : "rgba(60,20,40,0.14)";
    ctx.fillRect(rnd() * width, rnd() * height, 1.3, 1.3);
  }
  const font = getComputedStyle(document.body).fontFamily;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#3a1a10";
  ctx.shadowColor = "rgba(255,255,255,0.92)";
  ctx.shadowBlur = 8;
  ctx.font = `600 17px ${font}`;
  ctx.fillText(hint, width / 2, height / 2 + 14, width - 36);
  ctx.font = `28px ${font}`;
  ctx.fillText("✦", width / 2, height / 2 - 16);
  ctx.shadowBlur = 0;
}

function paintShadow(ctx: CanvasRenderingContext2D, width: number, height: number, hint: string) {
  const rnd = seeded(7);
  const g = ctx.createLinearGradient(0, 0, 0, height);
  g.addColorStop(0, "#1c1430");
  g.addColorStop(1, "#0a0712");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  for (let i = 0; i < 48; i++) {
    ctx.fillStyle = `rgba(255,240,200,${0.25 + rnd() * 0.6})`;
    ctx.beginPath();
    ctx.arc(rnd() * width, rnd() * height, 0.5 + rnd() * 1.3, 0, Math.PI * 2);
    ctx.fill();
  }
  const font = getComputedStyle(document.body).fontFamily;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffe0a8";
  ctx.font = `600 16px ${font}`;
  ctx.fillText(hint, width / 2, height / 2 + 14, width - 36);
  ctx.font = `28px ${font}`;
  ctx.fillText("🪔", width / 2, height / 2 - 16);
}

/**
 * Interactive scratch reveal card matching the Nimtto Saubhagya gold foil presentation.
 * Supports gold foil, gulal powder, and night shadow wipe modes, plus accessible Reveal button.
 */
export function ScratchDate({
  children,
  hint,
  revealLabel,
  confetti,
  kind = "foil",
  onReveal,
}: {
  children: ReactNode;
  hint: string;
  revealLabel: string;
  confetti?: Confetti;
  kind?: ScratchKind;
  onReveal?: () => void;
}) {
  const { brush, reveal: revealAt, soft } = KIND[kind];
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const last = useRef<{ x: number; y: number } | null>(null);
  const moves = useRef(0);
  const scratched = useRef(false);
  const [revealed, setRevealed] = useState(false);
  const [touched, setTouched] = useState(false);
  const [painted, setPainted] = useState(false);

  const reveal = useCallback(() => {
    setRevealed((prev) => {
      if (!prev) onReveal?.();
      return true;
    });
  }, [onReveal]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;

    function paint() {
      if (!wrap || !canvas || scratched.current) return;
      const { width, height } = wrap.getBoundingClientRect();
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = "source-over";

      if (kind === "gulal") paintGulal(ctx, width, height, hint);
      else if (kind === "shadow") paintShadow(ctx, width, height, hint);
      else paintFoil(ctx, width, height, hint);

      setPainted(true);
    }

    paint();
    const ro = new ResizeObserver(() => paint());
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [hint, kind]);

  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  }

  function scratch(to: { x: number; y: number }) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    if (!touched) setTouched(true);
    scratched.current = true;
    ctx.globalCompositeOperation = "destination-out";
    const from = last.current ?? to;
    if (soft) {
      const dist = Math.hypot(to.x - from.x, to.y - from.y);
      const steps = Math.max(1, Math.ceil(dist / (brush * 0.3)));
      for (let s = 1; s <= steps; s++) {
        const x = from.x + ((to.x - from.x) * s) / steps;
        const y = from.y + ((to.y - from.y) * s) / steps;
        const g = ctx.createRadialGradient(x, y, 0, x, y, brush);
        g.addColorStop(0, "rgba(0,0,0,1)");
        g.addColorStop(0.55, "rgba(0,0,0,0.85)");
        g.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x, y, brush, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = brush;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x + 0.01, to.y);
      ctx.stroke();
    }
    last.current = to;
    if (++moves.current % 6 === 0) checkProgress();
  }

  function checkProgress() {
    const c = canvasRef.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const { data } = ctx.getImageData(0, 0, c.width, c.height);
    let clear = 0;
    let total = 0;
    for (let i = 3; i < data.length; i += 4 * 24) {
      total++;
      if (data[i] < 64) clear++;
    }
    if (clear / total > revealAt) reveal();
  }

  return (
    <div className="relative mx-auto w-full max-w-[440px]">
      <div
        ref={wrapRef}
        className={`relative overflow-hidden border border-trim/70 bg-surface shadow-[0_24px_45px_-28px_rgb(0_0_0/0.45)] transition-all duration-500 ${
          revealed ? "rounded-lg" : "rounded-sm"
        }`}
      >
        {children}
        {!revealed && (
          <>
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className={`absolute inset-0 z-10 h-full w-full cursor-grab touch-none select-none active:cursor-grabbing ${
                painted ? "" : "opacity-0"
              }`}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                last.current = null;
                scratch(point(e));
              }}
              onPointerMove={(e) => {
                if (e.buttons === 0 && e.pointerType === "mouse") return;
                if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
                scratch(point(e));
              }}
              onPointerUp={() => {
                last.current = null;
                checkProgress();
              }}
            />
            {!touched && (
              <span className="inv-sc-finger pointer-events-none absolute bottom-3.5 right-3.5 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white/85 shadow-md" aria-hidden="true">
                <svg viewBox="0 0 24 24" className="h-6 w-6 fill-none stroke-ink stroke-[1.6]" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V10m0-1.5a1.5 1.5 0 0 1 3 0V11m0-1a1.5 1.5 0 0 1 3 0v4.5a6 6 0 0 1-6 6h-.6a6 6 0 0 1-4.6-2.2L4.6 15a1.6 1.6 0 0 1 2.4-2.1L9 15" />
                </svg>
              </span>
            )}
          </>
        )}
      </div>

      {revealed ? (
        <Petals count={24} {...confetti} />
      ) : (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={reveal}
            className="inline-flex min-h-10 items-center justify-center rounded border border-brand/60 bg-white/90 px-5 py-1.5 text-sm font-semibold text-brand shadow-sm transition-all hover:border-brand hover:bg-brand hover:text-white active:scale-95"
          >
            {revealLabel}
          </button>
        </div>
      )}
    </div>
  );
}
