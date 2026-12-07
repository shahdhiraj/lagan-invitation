import type { ComponentType } from "react";
import { pick, pickTriplet } from "@/lib/format";
import type { Invitation, Locale } from "@/lib/types";
import { OrnateCard } from "./AnimatedCard";
import type { PatraFormat } from "./designs/meta";
import { useGuestName } from "./guest";

function PatraSalutation({ dearTemplate }: { dearTemplate: string }) {
  const guest = useGuestName();
  if (!guest) return null;
  return <p className="mt-2 font-display text-2xl text-brand">{dearTemplate.replace("{name}", guest)}</p>;
}

type PatraLabels = {
  patraTitle: string;
  dear: string;
  muhurtaLabel: string;
  wardrobeLabel: string;
  hospitalityLabel: string;
};

/**
 * Full-page invitation letter section ("Patra") with 4 genuinely different architectural card formats.
 */
export function PatraSection({
  inv,
  lang,
  format,
  paper,
  Emblem,
  Divider,
  labels,
}: {
  inv: Invitation;
  lang: Locale;
  format: PatraFormat;
  paper: string;
  Emblem: ComponentType<{ className?: string }>;
  Divider: ComponentType<{ className?: string }>;
  labels: PatraLabels;
}) {
  const hosts = pick(inv, "hosts", lang);
  const message = pick(inv, "message", lang);
  const muhurta = pickTriplet(lang, inv.muhurta_en, inv.muhurta_ne, inv.muhurta_hi);
  const wardrobe = pickTriplet(lang, inv.dress_theme_en, inv.dress_theme_ne, inv.dress_theme_hi);
  const hospitality = pickTriplet(lang, inv.hospitality_en, inv.hospitality_ne, inv.hospitality_hi);

  if (format === "quote-monograph") {
    return (
      <div id="patra" className="mx-auto max-w-6xl px-4">
        <section
          aria-labelledby="patra-title"
          className={`relative overflow-hidden rounded-2xl border-2 border-trim bg-surface shadow-[0_26px_55px_-22px_rgb(0_0_0/0.55)] ${paper}`}
        >
          <div className="grid md:grid-cols-[0.88fr_1.12fr]">
            <aside className="flex flex-col justify-between gap-4 border-b border-trim/45 bg-surface-soft/85 p-6 text-left md:border-b-0 md:border-r sm:p-10">
              <div className="space-y-4">
                <div className="flex items-center gap-3">
                  <Emblem className="h-12 w-12 shrink-0" />
                  {inv.shloka && <p className="text-sm font-semibold leading-snug text-brand">{inv.shloka}</p>}
                </div>
                {muhurta && (
                  <div className="border-t border-trim/35 pt-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-trim-ink">{labels.muhurtaLabel}</p>
                    <p className="mt-1 text-sm font-semibold text-ink">{muhurta}</p>
                  </div>
                )}
                {wardrobe && (
                  <div className="border-t border-trim/35 pt-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-trim-ink">{labels.wardrobeLabel}</p>
                    <p className="mt-1 text-sm text-ink">{wardrobe}</p>
                  </div>
                )}
                {hospitality && (
                  <div className="border-t border-trim/35 pt-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-trim-ink">{labels.hospitalityLabel}</p>
                    <p className="mt-1 text-sm text-muted">{hospitality}</p>
                  </div>
                )}
              </div>
              {inv.hashtag && <p className="font-mono text-xs font-semibold text-brand">{inv.hashtag}</p>}
            </aside>

            <div className="flex flex-col justify-center p-7 text-left sm:p-12">
              <h2 id="patra-title" className="font-display text-3xl text-brand sm:text-4xl lg:text-5xl">
                {labels.patraTitle}
              </h2>
              <PatraSalutation dearTemplate={labels.dear} />
              <Divider className="my-5 h-4 w-36" />
              <p className="text-lg leading-relaxed text-ink sm:text-xl">{message}</p>
              <p className="mt-7 text-sm font-semibold text-trim-ink">— {hosts}</p>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (format === "folded-missal") {
    return (
      <div id="patra" className="mx-auto max-w-5xl px-4">
        <section
          aria-labelledby="patra-title"
          className={`relative overflow-hidden rounded-xl border border-trim bg-surface px-7 py-10 shadow-[0_24px_50px_-20px_rgb(0_0_0/0.5)] sm:px-14 sm:py-12 ${paper}`}
        >
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-brand/70 via-trim to-brand/70" aria-hidden="true" />
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-trim/45 pb-3.5 text-left">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-trim-ink">{hosts}</span>
            {inv.hashtag && (
              <span className="rounded border border-trim/50 bg-surface-soft px-3 py-0.5 font-mono text-xs text-brand">
                {inv.hashtag}
              </span>
            )}
          </div>

          <div className="mt-7 grid items-start gap-8 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="text-left">
              <h2 id="patra-title" className="font-display text-3xl text-brand sm:text-4xl">
                {labels.patraTitle}
              </h2>
              <PatraSalutation dearTemplate={labels.dear} />
              <p className="mt-4 border-l-2 border-trim pl-5 text-lg leading-relaxed text-ink sm:text-xl">{message}</p>
            </div>

            <div className="space-y-3 rounded-xl border border-trim/40 bg-surface-soft/65 p-5 text-left">
              {muhurta && (
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-trim-ink">{labels.muhurtaLabel}</p>
                  <p className="mt-0.5 text-xs font-semibold text-ink">{muhurta}</p>
                </div>
              )}
              {wardrobe && (
                <div className="border-t border-trim/25 pt-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-trim-ink">{labels.wardrobeLabel}</p>
                  <p className="mt-0.5 text-xs text-ink">{wardrobe}</p>
                </div>
              )}
              {hospitality && (
                <div className="border-t border-trim/25 pt-2.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-trim-ink">{labels.hospitalityLabel}</p>
                  <p className="mt-0.5 text-xs text-muted">{hospitality}</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-7 flex items-center justify-between border-t border-trim/35 pt-4">
            <p className="text-sm font-semibold text-trim-ink">{hosts}</p>
            <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-trim bg-brand/90 text-white shadow-md">
              <Emblem className="h-8 w-8" />
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (format === "illuminated-scroll") {
    return (
      <div id="patra" className="mx-auto max-w-5xl px-4">
        <div className="relative">
          <div className="mx-auto flex h-4 w-[98%] items-center justify-between rounded-full border border-trim bg-gradient-to-r from-brand-dark via-trim to-brand-dark px-2 shadow-md" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-surface" />
            <span className="h-2.5 w-2.5 rounded-full bg-surface" />
          </div>
          <section
            aria-labelledby="patra-title"
            className={`mx-2 border-x-2 border-trim bg-surface px-6 py-10 shadow-[0_24px_48px_-20px_rgb(0_0_0/0.6)] sm:mx-4 sm:px-14 sm:py-12 ${paper}`}
          >
            <div className="grid items-center gap-8 md:grid-cols-[0.75fr_1.25fr]">
              <div className="flex flex-col items-center border-b border-trim/35 pb-6 text-center md:border-b-0 md:border-r md:pb-0 md:pr-8">
                <Emblem className="h-14 w-14" />
                {inv.shloka && <p className="mt-3 text-sm font-semibold leading-snug text-trim-ink">{inv.shloka}</p>}
                {muhurta && <p className="mt-3 rounded-lg bg-surface-soft px-3 py-1.5 text-xs font-semibold text-brand">{muhurta}</p>}
              </div>
              <div className="text-center md:text-left">
                <h2 id="patra-title" className="font-display text-3xl text-brand sm:text-4xl">
                  {labels.patraTitle}
                </h2>
                <PatraSalutation dearTemplate={labels.dear} />
                <Divider className="mx-auto my-4 h-4 w-36 md:mx-0" />
                <p className="text-lg leading-relaxed text-ink">{message}</p>
                {hospitality && (
                  <p className="mt-4 inline-block rounded-full border border-trim/45 bg-surface-soft px-4 py-1.5 text-xs font-medium text-trim-ink">
                    {hospitality}
                  </p>
                )}
                <p className="mt-5 text-sm font-semibold text-brand">{hosts}</p>
              </div>
            </div>
          </section>
          <div className="mx-auto flex h-4 w-[98%] items-center justify-between rounded-full border border-trim bg-gradient-to-r from-brand-dark via-trim to-brand-dark px-2 shadow-md" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-surface" />
            <span className="h-2.5 w-2.5 rounded-full bg-surface" />
          </div>
        </div>
      </div>
    );
  }

  // Default: "classic-parchment" — expanded spacious layout
  return (
    <div id="patra" className="mx-auto max-w-5xl px-4">
      <OrnateCard as="section" paper={paper} ariaLabelledBy="patra-title" className="px-6 py-12 text-center sm:px-14 sm:py-14">
        <Emblem className="mx-auto h-12 w-12" />
        {inv.shloka && <p className="mt-2 text-xs font-semibold text-trim-ink">{inv.shloka}</p>}
        <h2 id="patra-title" className="mt-2 font-display text-3xl text-brand sm:text-4xl">
          {labels.patraTitle}
        </h2>
        <PatraSalutation dearTemplate={labels.dear} />
        <Divider className="mx-auto my-4 h-4 w-36" />
        <p className="mx-auto max-w-2xl text-lg leading-relaxed text-ink sm:text-xl">{message}</p>
        {(hospitality || wardrobe) && (
          <div className="mx-auto mt-6 grid max-w-3xl gap-3 text-left sm:grid-cols-2">
            {wardrobe && (
              <div className="rounded-lg border border-trim/40 bg-surface-soft/75 px-4 py-2.5 text-xs text-ink">
                <strong className="font-bold text-trim-ink">{labels.wardrobeLabel}:</strong> {wardrobe}
              </div>
            )}
            {hospitality && (
              <div className="rounded-lg border border-trim/40 bg-surface-soft/75 px-4 py-2.5 text-xs text-ink">
                <strong className="font-bold text-trim-ink">{labels.hospitalityLabel}:</strong> {hospitality}
              </div>
            )}
          </div>
        )}
        <p className="mt-6 text-sm font-medium text-trim-ink">{hosts}</p>
      </OrnateCard>
    </div>
  );
}
