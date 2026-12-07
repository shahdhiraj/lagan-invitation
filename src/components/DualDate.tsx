import { formatAd, formatBs } from "@/lib/bsdate";
import type { Locale } from "@/lib/types";

/** Shows a date in BS and AD with equal weight. */
export function DualDate({ iso, lang, className = "" }: { iso: string; lang: Locale; className?: string }) {
  const deva = lang === "ne" || lang === "hi";
  const bsLabel = deva ? "वि.सं." : "BS";
  const adLabel = deva ? "ई.सं." : "AD";
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-2 ${className}`}>
      <span>
        {formatBs(iso, lang)} <span className="text-[0.85em] text-muted">{bsLabel}</span>
      </span>
      <span aria-hidden="true" className="text-muted">·</span>
      <span>
        {formatAd(iso, lang)} <span className="text-[0.85em] text-muted">{adLabel}</span>
      </span>
    </span>
  );
}
