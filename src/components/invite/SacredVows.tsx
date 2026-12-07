import { useRef, useState } from "react";
import { gsap } from "gsap";
import { isDeva, pickTriplet, toNeDigits } from "@/lib/format";
import type { InviteVow, Locale } from "@/lib/types";
import type { VowsFormat } from "./designs/meta";
import { LotusDivider, SectionHeading } from "./AnimatedCard";
import { useViewportReveal } from "./useRevealTrigger";

/**
 * Interactive Saptapadi / Sacred Vows section supporting 3 full-page visual formats (`format`):
 * - `fire-altar`: Deep stage glow with Havan Kunda sacred fire animation left + 7-step interactive explorer right
 * - `seven-grid`: Full-page parchment grid showcasing all 7 vows simultaneously in numbered cards
 * - `lotus-accord`: Two-column parchment editorial selector left + featured vow calligraphy sanctuary right
 */
export function SacredVows({
  vows,
  lang,
  format = "fire-altar",
  paper = "",
  labels,
}: {
  vows: InviteVow[];
  lang: Locale;
  format?: VowsFormat;
  paper?: string;
  labels: { title: string; subtitle: string };
}) {
  const rootRef = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);

  useViewportReveal(
    rootRef,
    (el) => {
      const ctx = gsap.context(() => {
        const panel = el.querySelectorAll(".inv-agni-panel > *, .inv-vow-card");
        if (!panel.length) return;
        gsap.fromTo(
          panel,
          { y: 18, opacity: 0.4 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.06,
            ease: "power3.out",
            onComplete: () => {
              gsap.set(panel, { clearProps: "transform,opacity" });
            },
          },
        );
      }, el);
      return () => ctx.revert();
    },
    [format, vows.length],
  );

  if (!vows.length) return null;
  const active = vows[step] ?? vows[0];
  const nFmt = (v: number) => (isDeva(lang) ? toNeDigits(v) : String(v));

  if (format === "seven-grid") {
    return (
      <section
        ref={rootRef}
        id="vows"
        aria-labelledby="vows-h"
        className={`relative w-full border-y border-trim/35 bg-surface px-4 py-16 text-ink sm:py-24 ${paper}`}
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading id="vows-h" title={labels.title} subtitle={labels.subtitle} tone="surface" />

          <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {vows.map((v, idx) => (
              <li
                key={v.title_en}
                className={`inv-vow-card flex flex-col justify-between rounded-2xl border border-trim/45 bg-surface-soft/55 p-6 text-left shadow-sm ${
                  idx === 0 ? "sm:col-span-2 bg-surface-soft/90" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-trim bg-surface font-display text-lg font-bold text-brand">
                      {nFmt(idx + 1)}
                    </span>
                    <LotusDivider className="w-20 text-trim opacity-70" />
                  </div>
                  <h3 className="mt-4 font-display text-2xl text-brand">
                    {pickTriplet(lang, v.title_en, v.title_ne, v.title_hi)}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/90">
                    {pickTriplet(lang, v.text_en, v.text_ne, v.text_hi)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
    );
  }

  if (format === "lotus-accord") {
    return (
      <section
        ref={rootRef}
        id="vows"
        aria-labelledby="vows-h"
        className={`relative w-full border-y border-trim/35 bg-surface px-4 py-16 text-ink sm:py-24 ${paper}`}
      >
        <div className="mx-auto max-w-6xl">
          <SectionHeading id="vows-h" title={labels.title} subtitle={labels.subtitle} tone="surface" />

          <div className="mt-12 grid items-stretch gap-8 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="flex flex-col justify-center space-y-2.5">
              {vows.map((v, idx) => {
                const selected = idx === step;
                return (
                  <button
                    key={v.title_en}
                    type="button"
                    onClick={() => setStep(idx)}
                    aria-pressed={selected}
                    className={`flex items-center gap-3.5 rounded-xl border px-4 py-3 text-left transition-all ${
                      selected
                        ? "border-brand bg-surface-soft shadow-sm ring-2 ring-brand/20"
                        : "border-trim/35 bg-white/60 hover:border-trim"
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-base font-bold ${
                        selected ? "bg-brand text-white" : "border border-trim/60 bg-surface text-brand"
                      }`}
                    >
                      {nFmt(idx + 1)}
                    </span>
                    <span className={`text-sm font-semibold ${selected ? "text-brand" : "text-ink"}`}>
                      {pickTriplet(lang, v.title_en, v.title_ne, v.title_hi)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="inv-vow-card flex flex-col items-center justify-center rounded-3xl border-2 border-trim bg-stage-deep p-8 text-center text-on-stage shadow-2xl sm:p-12">
              <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-trim bg-stage font-display text-3xl text-on-stage shadow-inner">
                {nFmt(step + 1)}
              </span>
              <LotusDivider className="mx-auto my-5 w-36 text-trim" />
              <h3 className="font-display text-3xl text-on-stage sm:text-4xl">
                {pickTriplet(lang, active.title_en, active.title_ne, active.title_hi)}
              </h3>
              <p className="mt-4 max-w-md text-lg leading-relaxed text-on-stage/95">
                {pickTriplet(lang, active.text_en, active.text_ne, active.text_hi)}
              </p>
            </div>
          </div>
        </div>
      </section>
    );
  }

  // Default: "fire-altar" (full-page dark Havan Kunda sacred fire layout)
  return (
    <section
      ref={rootRef}
      id="vows"
      aria-labelledby="vows-h"
      className="relative w-full overflow-hidden border-y border-trim/45 bg-stage-deep text-on-stage"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 md:grid-cols-[0.95fr_1.05fr]">
        <div
          className="relative flex min-h-[300px] items-center justify-center overflow-hidden p-8 sm:min-h-[420px]"
          style={{ background: "radial-gradient(80% 70% at 50% 60%, var(--color-stage) 0%, var(--color-stage-deep) 65%, #120203 100%)" }}
          aria-hidden="true"
        >
          <div className="inv-agni-kunda relative flex flex-col items-center">
            <div
              className="pointer-events-none absolute left-1/2 top-1/3 h-64 w-64 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-75 blur-2xl animate-pulse"
              style={{ background: "radial-gradient(circle, rgba(255,190,85,0.45), rgba(255,110,30,0.12), transparent 70%)" }}
            />
            <svg viewBox="0 0 220 200" className="relative z-10 h-56 w-60 sm:h-72 sm:w-80">
              <defs>
                <linearGradient id="vow-flame-o" x1="0" y1="1" x2="0" y2="0">
                  <stop offset="0" stopColor="#e84b1a" />
                  <stop offset="0.55" stopColor="#f59e0b" />
                  <stop offset="1" stopColor="#fde68a" />
                </linearGradient>
                <linearGradient id="vow-brass" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0" stopColor="#8a5f12" />
                  <stop offset="0.5" stopColor="#f6d77a" />
                  <stop offset="1" stopColor="#7a510c" />
                </linearGradient>
              </defs>
              <path
                d="M110 22 C134 52 140 82 125 106 C133 88 122 72 110 56 C100 76 86 90 95 110 C78 92 84 52 110 22 Z"
                fill="url(#vow-flame-o)"
                className="inv-ag-l1"
                style={{ transformOrigin: "110px 115px" }}
              />
              <path
                d="M110 46 C123 68 124 88 114 108 C117 95 110 85 110 74 C104 88 99 98 103 110 C94 96 98 66 110 46 Z"
                fill="#fffbeb"
                opacity="0.9"
                className="inv-ag-l3"
                style={{ transformOrigin: "110px 115px" }}
              />
              {vows.map((_, idx) => {
                const angle = (-Math.PI * 0.85) + (idx / Math.max(1, vows.length - 1)) * (Math.PI * 0.7);
                const cx = 110 + Math.cos(angle - Math.PI / 2) * 86;
                const cy = 96 + Math.sin(angle - Math.PI / 2) * 70;
                const activeDot = idx === step;
                return (
                  <g key={idx}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={activeDot ? 8 : 4.5}
                      fill={activeDot ? "#fde68a" : "#d4a537"}
                      opacity={activeDot ? 1 : 0.45}
                    />
                    {activeDot && (
                      <circle cx={cx} cy={cy} r={14} fill="none" stroke="#fde68a" strokeWidth="1" opacity="0.6" />
                    )}
                  </g>
                );
              })}
              <ellipse cx="110" cy="116" rx="52" ry="12" fill="#42070e" stroke="url(#vow-brass)" strokeWidth="2.5" />
              <path d="M58 116 L72 146 H148 L162 116 Z" fill="#5e0a14" stroke="url(#vow-brass)" strokeWidth="2" />
              <path d="M44 146 H176 L166 164 H54 Z" fill="url(#vow-brass)" />
              <path d="M36 164 H184 V174 H36 Z" fill="#8a5f12" />
            </svg>
          </div>
        </div>

        <div
          className="inv-agni-panel flex flex-col items-center justify-center border-t border-trim/40 bg-stage-deep px-6 py-12 text-center md:border-l md:border-t-0 md:px-12 md:py-16"
        >
          <LotusDivider className="mx-auto w-32 text-trim" />
          <h2 id="vows-h" className="mt-3 font-display text-3xl text-on-stage sm:text-4xl">
            {labels.title}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-on-stage/80 sm:text-base">{labels.subtitle}</p>

          <div className="mt-7 w-full max-w-lg rounded-2xl border border-trim/55 bg-stage/85 px-6 py-6 shadow-md backdrop-blur-sm">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full border border-trim bg-stage-deep text-lg font-bold text-on-stage shadow">
              {nFmt(step + 1)}
            </div>
            <h3 className="mt-3 font-display text-2xl text-on-stage">
              {pickTriplet(lang, active.title_en, active.title_ne, active.title_hi)}
            </h3>
            <p className="mt-2 text-[15px] leading-relaxed text-on-stage/90 sm:text-base">
              {pickTriplet(lang, active.text_en, active.text_ne, active.text_hi)}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2" role="tablist" aria-label={labels.title}>
            {vows.map((v, idx) => {
              const selected = idx === step;
              return (
                <button
                  key={v.title_en}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setStep(idx)}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm font-bold transition-all ${
                    selected
                      ? "border-brand bg-brand text-white shadow-md scale-105"
                      : "border-trim/50 bg-stage/85 text-on-stage hover:border-on-stage/70 hover:bg-stage"
                  }`}
                >
                  {nFmt(idx + 1)}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
