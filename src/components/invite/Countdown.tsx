import { useRef, useState, useEffect } from "react";
import { gsap } from "gsap";
import { isDeva, toNeDigits } from "@/lib/format";
import type { Locale } from "@/lib/types";
import { useViewportReveal } from "./useRevealTrigger";

type Labels = {
  title: string;
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  today: string;
  over: string;
};

/**
 * Counts down to the main ceremony. Uses `useViewportReveal` with gentle slide-in
 * rather than pre-hiding at `opacity: 0`, ensuring countdown digits remain reliably
 * visible across dynamic card resizes and smooth-scroll jumps.
 */
export function Countdown({
  target,
  lang,
  labels,
  variant = "hairline",
  tone = "surface",
}: {
  target: number;
  lang: Locale;
  labels: Labels;
  variant?: "hairline" | "boxed";
  tone?: "surface" | "stage";
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  useViewportReveal(
    rootRef,
    (el) => {
      const ctx = gsap.context(() => {
        const title = el.querySelector(".inv-count-title");
        const cells = el.querySelectorAll(".inv-count-cell");
        if (!cells.length) return;
        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          onComplete: () => {
            gsap.set([...(title ? [title] : []), ...cells], { clearProps: "transform,opacity" });
          },
        });
        if (title) tl.fromTo(title, { y: 16, opacity: 0.35 }, { y: 0, opacity: 1, duration: 0.5 }, 0);
        tl.fromTo(
          cells,
          { y: 24, opacity: 0.3 },
          { y: 0, opacity: 1, duration: 0.65, stagger: 0.08, ease: "back.out(1.3)" },
          0.06,
        );
      }, el);
      return () => ctx.revert();
    },
    [now !== null, variant, tone],
  );

  if (now === null) return <div className="h-[116px]" aria-hidden="true" />;

  const diff = target - now;
  if (diff <= 0) {
    const msg = diff > -18 * 3600_000 ? labels.today : labels.over;
    return <p className="flex h-[116px] items-center justify-center font-display text-2xl text-brand">{msg}</p>;
  }

  const s = Math.floor(diff / 1000);
  const parts: [number, string][] = [
    [Math.floor(s / 86400), labels.days],
    [Math.floor((s % 86400) / 3600), labels.hours],
    [Math.floor((s % 3600) / 60), labels.minutes],
    [s % 60, labels.seconds],
  ];
  const n = (v: number) => {
    const padded = String(v).padStart(2, "0");
    return isDeva(lang) ? toNeDigits(padded) : padded;
  };

  const isStage = tone === "stage";

  return (
    <div ref={rootRef} className="w-full text-center">
      <p
        className={`inv-count-title text-xs font-semibold ${
          isStage ? "text-on-stage/90" : "text-trim-ink"
        } ${lang === "en" ? "uppercase tracking-[0.22em]" : "text-sm"}`}
      >
        {labels.title}
      </p>
      <ol
        className={`mx-auto mt-4 grid w-full grid-cols-4 [container-type:inline-size] ${
          variant === "boxed" ? "max-w-[540px] gap-2.5 sm:gap-4" : "max-w-[480px]"
        }`}
        aria-label={labels.title}
      >
        {parts.map(([v, label], i) => (
          <li
            key={label}
            className={`inv-count-cell text-center ${
              variant === "boxed"
                ? `rounded-xl border px-1 py-4 shadow-sm ${
                    isStage ? "border-trim/55 bg-stage/85 backdrop-blur-sm" : "border-trim/45 bg-surface-soft/75"
                  }`
                : "px-1 py-2 [&+.inv-count-cell]:border-l [&+.inv-count-cell]:border-trim/45"
            }`}
          >
            <span
              key={`${i}-${v}`}
              className={`inv-tick block font-display text-3xl leading-none tabular-nums sm:text-[46px] ${
                isStage ? "text-on-stage" : "text-brand"
              }`}
              aria-hidden={i === 3}
            >
              {n(v)}
            </span>
            <span
              className={`mt-2 block text-[length:clamp(9px,3.1cqw,12px)] font-medium uppercase tracking-[0.06em] ${
                isStage ? "text-on-stage/80" : "text-muted"
              }`}
            >
              {label}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
