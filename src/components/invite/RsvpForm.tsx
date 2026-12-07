import { useActionState, useEffect, useState, type ComponentType } from "react";
import { submitRsvp, type RsvpState } from "@/lib/rsvp";
import { nepalToday } from "@/lib/invite-format";
import { isDeva, pickTriplet, toNeDigits } from "@/lib/format";
import type { Invitation, Locale } from "@/lib/types";
import type { RsvpFormat } from "./designs/meta";
import { OrnateCard } from "./AnimatedCard";
import { useGuestName } from "./guest";

export type RsvpLabels = {
  rsvpTitle: string; rsvpBy: string; rsvpClosed: string;
  name: string; phone: string; phoneHint: string; attending: string; yes: string; no: string;
  guests: string; which: string; message: string; submit: string; sending: string;
  thanksYes: string; thanksNo: string; repliedBefore: string; replyAgain: string;
  errName: string; errPhone: string; errCeremony: string; errClosed: string; errGeneric: string;
  previewNote: string;
};

const INITIAL: RsvpState = { status: "idle" };

type Props = {
  slug: string;
  lang: Locale;
  /** ISO date, or "" when replies never close */
  rsvpBy: string;
  rsvpByLabel: string;
  ceremonies: { key: string; label: string }[];
  labels: RsvpLabels;
  /** On a design preview the form is shown but can't send anything. */
  preview?: boolean;
  /** Wide multi-column field layout inside full-page cards */
  wide?: boolean;
};

/** Guest reply form. "Reply for someone else" starts a fresh round with its own form state. */
export function RsvpForm({ preview, ...props }: Props) {
  const [round, setRound] = useState(0);
  const form = <RsvpRound key={round} {...props} skipPrevious={round > 0} onAgain={() => setRound((r) => r + 1)} />;
  if (!preview) return form;
  return (
    <div>
      <p className="mb-4 rounded-xl border border-dashed border-trim bg-surface-soft p-3 text-center text-[15px]">{props.labels.previewNote}</p>
      <fieldset disabled className="min-w-0 opacity-75">{form}</fieldset>
    </div>
  );
}

/**
 * Full-page RSVP Section supporting 3 bespoke formats (`classic-card`, `split-concierge`, `wide-banner`).
 */
export function RsvpSection({
  inv,
  lang,
  paper,
  format = "classic-card",
  Divider,
  extraLabels,
  ...formProps
}: Props & {
  inv: Invitation;
  paper: string;
  format?: RsvpFormat;
  Divider: ComponentType<{ className?: string }>;
  extraLabels: { wardrobeLabel: string; hospitalityLabel: string; muhurtaLabel: string };
}) {
  const wardrobe = pickTriplet(lang, inv.dress_theme_en, inv.dress_theme_ne, inv.dress_theme_hi);
  const hospitality = pickTriplet(lang, inv.hospitality_en, inv.hospitality_ne, inv.hospitality_hi);
  const muhurta = pickTriplet(lang, inv.muhurta_en, inv.muhurta_ne, inv.muhurta_hi);

  if (format === "split-concierge") {
    return (
      <div className="mx-auto max-w-6xl px-4">
        <section
          id="rsvp"
          aria-labelledby="rsvp-h"
          className={`scroll-mt-16 overflow-hidden rounded-3xl border-2 border-trim bg-surface shadow-2xl ${paper}`}
        >
          <div className="grid lg:grid-cols-[0.82fr_1.18fr]">
            <aside className="flex flex-col justify-between gap-6 border-b border-trim/45 bg-surface-soft/85 p-7 text-left lg:border-b-0 lg:border-r sm:p-10">
              <div>
                <h2 id="rsvp-h" className="font-display text-3xl text-brand sm:text-4xl">{formProps.labels.rsvpTitle}</h2>
                <Divider className="my-4 h-4 w-32" />
                {muhurta && (
                  <div className="mt-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-trim-ink">{extraLabels.muhurtaLabel}</p>
                    <p className="mt-1 text-sm font-semibold text-ink">{muhurta}</p>
                  </div>
                )}
                {wardrobe && (
                  <div className="mt-4 border-t border-trim/30 pt-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-trim-ink">{extraLabels.wardrobeLabel}</p>
                    <p className="mt-1 text-sm text-ink">{wardrobe}</p>
                  </div>
                )}
                {hospitality && (
                  <div className="mt-4 border-t border-trim/30 pt-3">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-trim-ink">{extraLabels.hospitalityLabel}</p>
                    <p className="mt-1 text-sm text-muted">{hospitality}</p>
                  </div>
                )}
              </div>
              {inv.hashtag && (
                <p className="font-mono text-xs font-semibold text-brand">{inv.hashtag}</p>
              )}
            </aside>

            <div className="p-7 sm:p-10">
              <RsvpForm {...formProps} lang={lang} wide />
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (format === "wide-banner") {
    return (
      <div className="mx-auto max-w-6xl px-4">
        <OrnateCard as="section" id="rsvp" paper={paper} ariaLabelledBy="rsvp-h" className="inv-rsvp-card scroll-mt-16 rounded-2xl px-6 py-10 sm:px-12 sm:py-12">
          <h2 id="rsvp-h" className="text-center font-display text-3xl text-brand sm:text-4xl">{formProps.labels.rsvpTitle}</h2>
          <Divider className="mx-auto mb-7 mt-3 h-5 w-44" />
          <RsvpForm {...formProps} lang={lang} wide />
        </OrnateCard>
      </div>
    );
  }

  // Default: "classic-card" expanded cleanly to fill desktop layout smoothly
  return (
    <div className="mx-auto max-w-4xl px-4">
      <OrnateCard as="section" id="rsvp" paper={paper} ariaLabelledBy="rsvp-h" className="inv-rsvp-card scroll-mt-16 rounded-xl px-6 py-10 sm:px-12 sm:py-12">
        <h2 id="rsvp-h" className="text-center font-display text-3xl text-brand sm:text-4xl">{formProps.labels.rsvpTitle}</h2>
        <Divider className="mx-auto mb-6 mt-3 h-5 w-44" />
        <RsvpForm {...formProps} lang={lang} wide />
      </OrnateCard>
    </div>
  );
}

function RsvpRound({
  slug, lang, rsvpBy, rsvpByLabel, ceremonies, labels, skipPrevious, onAgain, wide = false,
}: Props & { skipPrevious: boolean; onAgain: () => void }) {
  const guest = useGuestName();
  const [state, action, pending] = useActionState(submitRsvp.bind(null, slug), INITIAL);
  const [attending, setAttending] = useState(true);
  const [closed, setClosed] = useState(false);
  const [previous, setPrevious] = useState<string | null>(null);
  const storageKey = `lagan-rsvp:${slug}`;

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (rsvpBy && nepalToday() > rsvpBy) setClosed(true);
    if (!skipPrevious) setPrevious(localStorage.getItem(storageKey));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [rsvpBy, storageKey, skipPrevious]);

  useEffect(() => {
    if (state.status === "ok" && state.name) localStorage.setItem(storageKey, state.name);
  }, [state, storageKey]);

  const field = "min-h-11 w-full rounded-lg border border-trim/70 bg-white px-3 text-[16px] text-ink";
  const errors: Record<string, string> = {
    name: labels.errName, phone: labels.errPhone, ceremony: labels.errCeremony, closed: labels.errClosed, generic: labels.errGeneric,
  };

  let body;
  if (closed || (state.status === "error" && state.error === "closed")) {
    body = <p className="rounded-xl bg-white/70 p-4 text-center">{labels.rsvpClosed}</p>;
  } else if (state.status === "ok") {
    body = (
      <div role="status" className="rise-in rounded-xl border border-trim bg-white/80 p-5 text-center">
        <p className="font-display text-2xl text-brand">✦</p>
        <p className="mt-1 text-lg">{(state.attending ? labels.thanksYes : labels.thanksNo).replace("{name}", state.name)}</p>
        <button type="button" onClick={onAgain} className="mt-3 inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4">
          {labels.replyAgain}
        </button>
      </div>
    );
  } else if (previous) {
    body = (
      <div className="rounded-xl border border-trim bg-white/80 p-5 text-center">
        <p className="text-lg">{labels.repliedBefore.replace("{name}", previous)}</p>
        <button type="button" onClick={() => setPrevious(null)} className="mt-2 inline-flex min-h-11 items-center font-medium text-brand underline underline-offset-4">
          {labels.replyAgain}
        </button>
      </div>
    );
  } else {
    body = (
      <form action={action} className="space-y-4 text-left" noValidate>
        {state.status === "error" && (
          <p role="alert" className="rounded-lg bg-booked px-3 py-2 text-[15px] text-vermilion-dark">{errors[state.error]}</p>
        )}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
        </div>

        <div className={wide ? "grid gap-4 sm:grid-cols-2" : "space-y-4"}>
          <label className="block">
            <span className="mb-1 block font-medium">{labels.name}</span>
            <input name="guest_name" required maxLength={80} autoComplete="name" defaultValue={guest} key={guest} className={field} />
          </label>

          <label className="block">
            <span className="mb-1 block font-medium">{labels.phone}</span>
            <input name="phone" type="tel" inputMode="tel" maxLength={20} autoComplete="tel" className={field} aria-describedby="phone-hint" />
            <span id="phone-hint" className="mt-1 block text-xs text-trim-ink">{labels.phoneHint}</span>
          </label>
        </div>

        <fieldset>
          <legend className="mb-1 font-medium">{labels.attending}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              { v: "yes", label: labels.yes },
              { v: "no", label: labels.no },
            ].map((o) => (
              <label
                key={o.v}
                className="flex min-h-12 cursor-pointer items-center gap-2 rounded-lg border border-trim/70 bg-white px-3 has-[:checked]:border-brand has-[:checked]:bg-surface-soft has-[:checked]:font-medium"
              >
                <input
                  type="radio"
                  name="attending"
                  value={o.v}
                  checked={attending === (o.v === "yes")}
                  onChange={() => setAttending(o.v === "yes")}
                  className="h-4 w-4 accent-brand"
                />
                {o.label}
              </label>
            ))}
          </div>
        </fieldset>

        {attending && (
          <div className={wide ? "grid gap-4 sm:grid-cols-[0.65fr_1.35fr]" : "space-y-4"}>
            <label className="block">
              <span className="mb-1 block font-medium">{labels.guests}</span>
              <select name="guests" defaultValue="1" className={field}>
                {Array.from({ length: 10 }, (_, i) => (
                  <option key={i} value={i + 1}>{isDeva(lang) ? toNeDigits(i + 1) : i + 1}</option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend className="mb-1 font-medium">{labels.which}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {ceremonies.map((c) => (
                  <label key={c.key} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-trim/70 bg-white px-3 has-[:checked]:border-brand has-[:checked]:bg-surface-soft">
                    <input type="checkbox" name="ceremonies" value={c.key} defaultChecked className="h-4 w-4 accent-brand" />
                    <span className="text-sm">{c.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
        )}

        <label className="block">
          <span className="mb-1 block font-medium">{labels.message}</span>
          <textarea name="message" rows={2} maxLength={500} className={`${field} py-2`} />
        </label>

        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-brand px-6 text-lg font-medium text-white hover:bg-brand-dark disabled:opacity-70"
        >
          {pending ? labels.sending : labels.submit}
        </button>
      </form>
    );
  }

  return (
    <div>
      {rsvpByLabel && !closed && state.status !== "ok" && (
        <p className="mb-4 text-center text-sm font-medium text-trim-ink">{labels.rsvpBy.replace("{date}", rsvpByLabel)}</p>
      )}
      {body}
    </div>
  );
}
