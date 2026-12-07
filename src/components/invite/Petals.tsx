import type { CSSProperties } from "react";
import type { ConfettiShape } from "./designs/meta";

const LUXURY_BOTANICALS = ["#e85d75", "#f08c1a", "#f7b733", "#c81d4e", "#6e9b4b", "#f3d98b"];

export type Confetti = { colors: string[]; shape: ConfettiShape };

type ParticleKind = "flower" | "leaf" | "heart" | "spark";

function kindFor(i: number, shape: ConfettiShape): ParticleKind {
  if (shape === "leaf") return i % 4 === 3 ? "heart" : i % 3 === 0 ? "flower" : "leaf";
  if (shape === "dot") return i % 3 === 0 ? "spark" : i % 2 === 0 ? "heart" : "flower";
  // petal / flag blend: flowers, leaves, and love hearts gracefully alternating
  const cycle: ParticleKind[] = ["flower", "heart", "leaf", "flower", "heart"];
  return cycle[i % cycle.length];
}

function ParticleGlyph({ kind, color }: { kind: ParticleKind; color: string }) {
  if (kind === "heart") {
    return (
      <svg viewBox="0 0 24 24" className="h-full w-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.22)]" aria-hidden="true">
        <path
          d="M12 21.2s-7.4-4.7-9.6-9.1C.8 8.9 2.4 4.8 6 4.2c2.2-.4 4.3.7 6 2.8 1.7-2.1 3.8-3.2 6-2.8 3.6.6 5.2 4.7 3.6 7.9-2.2 4.4-9.6 9.1-9.6 9.1z"
          fill={color}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="0.9"
        />
      </svg>
    );
  }
  if (kind === "leaf") {
    return (
      <svg viewBox="0 0 24 24" className="h-full w-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.2)]" aria-hidden="true">
        <path
          d="M20 4C11 4 5 9.5 4 19.5c9.5-1 15-6.8 16-15.5z"
          fill={color}
          stroke="rgba(255,255,255,0.35)"
          strokeWidth="0.8"
        />
        <path d="M5.5 18.5C10 14 14.5 9.5 19 5" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "spark") {
    return (
      <svg viewBox="0 0 24 24" className="h-full w-full" aria-hidden="true">
        <path d="M12 2L14.6 9.4L22 12L14.6 14.6L12 22L9.4 14.6L2 12L9.4 9.4Z" fill={color} />
      </svg>
    );
  }
  // 5-petal luxury blossom
  return (
    <svg viewBox="0 0 24 24" className="h-full w-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.22)]" aria-hidden="true">
      <g transform="translate(12 12)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-5.6"
            rx="3.4"
            ry="5"
            transform={`rotate(${deg})`}
            fill={color}
            opacity="0.92"
          />
        ))}
        <circle cx="0" cy="0" r="2.6" fill="#fff3c4" />
      </g>
    </svg>
  );
}

/**
 * Handcrafted SVG shower of falling flowers, mango/peepal leaves, and romantic love hearts.
 * Supports one-off celebration bursts (`loop = false`) as well as seamless infinite background
 * ambient drifts (`loop = true`) running strictly on GPU-composited `translate3d` / `rotate`.
 */
export function Petals({
  count = 28,
  fixed = true,
  loop = false,
  colors = LUXURY_BOTANICALS,
  shape = "petal",
  zClass = "z-40",
}: {
  count?: number;
  fixed?: boolean;
  loop?: boolean;
  zClass?: string;
} & Partial<Confetti>) {
  const palette = loop ? [...colors.slice(0, 3), "#e24a6b", "#6e9b4b", "#f3d98b"] : [...colors, "#e24a6b"];

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none inset-0 ${zClass} overflow-hidden inv-ambient ${fixed ? "fixed" : "absolute"}`}
    >
      {Array.from({ length: count }, (_, i) => {
        const r = (k: number) => ((i * 9301 + k * 49297) % 233280) / 233280;
        const kind = kindFor(i, shape);
        const size = kind === "flower" ? 15 + Math.round(r(1) * 9) : 13 + Math.round(r(1) * 9);
        const dur = loop ? 11 + r(4) * 9 : 3.4 + r(4) * 2.5;
        const delay = loop ? -(r(3) * 18) : r(3) * 1.4;

        const style = {
          left: `${Math.round(r(2) * 96) + 2}%`,
          width: size,
          height: size,
          "--delay": `${delay.toFixed(2)}s`,
          "--dur": `${dur.toFixed(2)}s`,
          "--drift": `${Math.round((r(5) - 0.5) * 160)}px`,
          "--spin": `${Math.round(180 + r(6) * 520)}deg`,
        } as CSSProperties;

        const color =
          kind === "heart"
            ? i % 2 === 0
              ? "#d9385a"
              : "#f2849e"
            : kind === "leaf"
              ? i % 2 === 0
                ? "#739b48"
                : "#a3b859"
              : palette[i % palette.length];

        return (
          <span
            key={i}
            className={`${loop ? "petal-loop" : "petal"} absolute -top-6 opacity-0 will-change-transform`}
            style={style}
          >
            <ParticleGlyph kind={kind} color={color} />
          </span>
        );
      })}
    </div>
  );
}
