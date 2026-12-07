import { pickTriplet } from "@/lib/format";
import type { InviteArrangement, Locale } from "@/lib/types";
import { SectionHeading } from "./AnimatedCard";

function ArrangementIcon({ icon }: { icon: InviteArrangement["icon"] }) {
  switch (icon) {
    case "parking":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="4" />
          <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
        </svg>
      );
    case "accessible":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]" aria-hidden="true">
          <circle cx="12" cy="5" r="2" />
          <path d="M8 9h8l-1 6h-6zM7 20l2-5M17 20l-2-5" />
        </svg>
      );
    case "dining":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]" aria-hidden="true">
          <path d="M4 12h16M5 12a7 7 0 0 0 14 0M12 19v3M8 22h8M9 6c0-1.5 1-2.5 1-4M14 6c0-1.5 1-2.5 1-4" />
        </svg>
      );
    case "music":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]" aria-hidden="true">
          <path d="M9 18V5l12-2v13" />
          <circle cx="6" cy="18" r="3" />
          <circle cx="18" cy="16" r="3" />
        </svg>
      );
    case "wardrobe":
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]" aria-hidden="true">
          <path d="M12 3a2 2 0 0 1 2 2c0 1.2-2 1.8-2 3m0 0L4 14h16L12 8zm-5 6v6h10v-6" />
        </svg>
      );
    case "gift":
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current stroke-[1.8]" aria-hidden="true">
          <rect x="3" y="8" width="18" height="4" rx="1" />
          <path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8v13" />
          <path d="M12 8C12 5 9 3 7.5 4.5S9 8 12 8zm0 0c0-3 3-5 4.5-3.5S15 8 12 8z" />
        </svg>
      );
  }
}

/**
 * Full-page 6-card Complex Event & Guest Care Arrangements matrix rendered on textured paper.
 * Covers shuttle/valet parking, elder accessibility, Sattvic kitchen, live ensembles, wardrobe care, and keepsakes.
 */
export function ArrangementsBand({
  arrangements,
  lang,
  paper = "",
  labels,
}: {
  arrangements: InviteArrangement[];
  lang: Locale;
  paper?: string;
  labels: { title: string; subtitle: string };
}) {
  if (!arrangements.length) return null;

  return (
    <section
      aria-labelledby="arrangements-h"
      className={`w-full border-y border-trim/35 bg-surface px-4 py-16 text-ink sm:py-24 ${paper}`}
    >
      <div className="mx-auto max-w-6xl">
        <SectionHeading id="arrangements-h" title={labels.title} subtitle={labels.subtitle} tone="surface" />

        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {arrangements.map((item) => (
            <li
              key={item.title_en}
              className="flex flex-col justify-between rounded-2xl border border-trim/50 bg-white/75 p-6 text-left shadow-[0_16px_32px_-22px_rgba(40,12,8,0.3)]"
            >
              <div>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-trim/55 bg-surface-soft text-brand shadow-xs">
                    <ArrangementIcon icon={item.icon} />
                  </span>
                  <h3 className="font-display text-2xl leading-tight text-brand">
                    {pickTriplet(lang, item.title_en, item.title_ne, item.title_hi)}
                  </h3>
                </div>
                <p className="mt-3 text-[15px] leading-relaxed text-muted">
                  {pickTriplet(lang, item.detail_en, item.detail_ne, item.detail_hi)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
