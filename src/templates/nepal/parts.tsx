/**
 * The interactive parts both Nepali templates share, styled through `.np-*` classes that each template themes with CSS variables:
 * the live countdown, the RSVP form with the blessings wall, the three venue actions, and the language switch.
 */
import { useCallback, useEffect, useId, useState, type FormEvent } from "react";
import type { WeddingData } from "@/data/weddingData";
import type { NepalLang } from "@/data/nepal/strings";
import { saveReply, useReplies, validateReply, type ReplyErrors } from "@/lib/nepalReplies";
import { useLang } from "@/lib/useLang";
import { downloadIcs, invitationUrl, shareInvitation } from "./actions";
import { countdownParts, countdownText, type NepalView } from "./view";

export function useNepalLang(data: WeddingData): [NepalLang, () => void] {
  const [lang, setLang] = useState<NepalLang>(data.nepal?.lang ?? "ne");
  const toggle = useCallback(() => setLang((l) => (l === "ne" ? "en" : "ne")), []);
  return [lang, toggle];
}

/** the live countdown to the configured Asia/Kathmandu instant; fixed-width cells so the numbers never shift the layout */
export function NepalCountdown({ view }: { view: NepalView }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const c = countdownParts(view.startsMs, now);
  const n = countdownText(c, view.lang);
  if (c.done) {
    return (
      <p className="np-cd-done" role="status">
        {view.copy.countdownDone}
      </p>
    );
  }
  const cells: [string, string][] = [
    [n.days, view.t.days],
    [n.hours, view.t.hours],
    [n.minutes, view.t.minutes],
    [n.seconds, view.t.seconds],
  ];
  return (
    <div className="np-cd" role="timer" aria-label={view.copy.countdownTitle}>
      {cells.map(([num, label], i) => (
        <div key={i} className="np-cd-cell">
          <span className="np-cd-num">{num}</span>
          <span className="np-cd-label">{label}</span>
        </div>
      ))}
    </div>
  );
}

/** the venue scene's buttons: map (only when a link or coordinates are configured), calendar file and share */
export function NepalVenueActions({ view, data, slug }: { view: NepalView; data: WeddingData; slug: string }) {
  const lang = useLang() ?? "en";
  const [note, setNote] = useState("");
  const say = (m: string) => {
    setNote(m);
    window.setTimeout(() => setNote(""), 3500);
  };
  const url = () => invitationUrl(data, lang, slug);
  return (
    <div className="np-actions">
      {view.venue.mapUrl ? (
        <a className="np-btn" href={view.venue.mapUrl} target="_blank" rel="noreferrer">
          {view.t.getDirections}
        </a>
      ) : (
        <button type="button" className="np-btn" disabled title={view.t.directionsUnavailable} aria-disabled="true">
          {view.t.getDirections}
        </button>
      )}
      <button
        type="button"
        className="np-btn"
        onClick={() => {
          if (!downloadIcs(view, url())) say(view.t.unsupportedDate);
        }}
      >
        {view.t.addToCalendar}
      </button>
      <button
        type="button"
        className="np-btn"
        onClick={async () => {
          const r = await shareInvitation(view, url());
          if (r === "shared") say(view.t.shared);
          if (r === "copied") say(view.t.linkCopied);
        }}
      >
        {view.t.share}
      </button>
      <p className="np-note" role="status" aria-live="polite">
        {note}
      </p>
    </div>
  );
}

/** the guests' wishes, newest first, drawn from the replies kept on this device */
export function NepalWishes({ view }: { view: NepalView }) {
  const wishes = useReplies().filter((r) => r.wish);
  return (
    <section className="np-wishes" aria-label={view.copy.blessingTitle}>
      <h3 className="np-wishes-title">{view.copy.blessingTitle}</h3>
      <p className="np-wishes-body">{view.copy.blessingBody}</p>
      {wishes.length === 0 ? (
        <p className="np-wishes-empty">{view.t.noWishes}</p>
      ) : (
        <ul className="np-wishes-list">
          {wishes.slice(0, 6).map((w) => (
            <li key={w.id}>
              <q>{w.wish}</q>
              <cite>— {w.name}</cite>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** the RSVP form: simple underlined fields, validated here, kept on the device (see lib/nepalReplies) */
export function NepalRsvp({ view }: { view: NepalView }) {
  const uid = useId();
  const [errors, setErrors] = useState<ReplyErrors>({});
  const [done, setDone] = useState(false);
  const [status, setStatus] = useState("");
  const t = view.t;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const res = validateReply({ name: String(f.get("name") ?? ""), mobile: String(f.get("mobile") ?? ""), guests: String(f.get("guests") ?? ""), status: String(f.get("status") ?? ""), wish: String(f.get("wish") ?? "") }, t);
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    saveReply(res.reply);
    setErrors({});
    setDone(true);
  };
  if (done) {
    return (
      <p className="np-thanks" role="status">
        {view.copy.rsvpSuccess}
      </p>
    );
  }
  const err = (k: keyof ReplyErrors) => (errors[k] ? <small className="np-err" id={`${uid}-${k}-e`}>{errors[k]}</small> : null);
  return (
    <form className="np-form" onSubmit={submit} noValidate aria-label={t.rsvp}>
      <label className="np-field">
        <span>{t.fullName}</span>
        <input name="name" type="text" autoComplete="name" maxLength={80} aria-invalid={!!errors.name} aria-describedby={errors.name ? `${uid}-name-e` : undefined} />
        {err("name")}
      </label>
      <label className="np-field">
        <span>{t.mobile}</span>
        <input name="mobile" type="tel" inputMode="tel" autoComplete="tel" aria-invalid={!!errors.mobile} aria-describedby={errors.mobile ? `${uid}-mobile-e` : undefined} />
        {err("mobile")}
      </label>
      <fieldset className="np-field np-choices">
        <legend>{t.status}</legend>
        {(
          [
            ["yes", t.attending],
            ["no", t.declining],
            ["later", t.later],
          ] as const
        ).map(([v, label]) => (
          <label key={v} className="np-choice">
            <input type="radio" name="status" value={v} onChange={() => setStatus(v)} />
            <span>{label}</span>
          </label>
        ))}
        {err("status")}
      </fieldset>
      {(status === "" || status === "yes") && (
        <label className="np-field">
          <span>{t.guests}</span>
          <input name="guests" type="number" inputMode="numeric" min={1} max={20} defaultValue={1} aria-invalid={!!errors.guests} aria-describedby={errors.guests ? `${uid}-guests-e` : undefined} />
          {err("guests")}
        </label>
      )}
      <label className="np-field">
        <span>{t.wish}</span>
        <textarea name="wish" rows={3} maxLength={500} />
      </label>
      <button type="submit" className="np-btn np-submit">
        {t.submit}
      </button>
    </form>
  );
}

export function NepalLangToggle({ view, onToggle, className }: { view: NepalView; onToggle: () => void; className?: string }) {
  return (
    <button type="button" className={className ?? "np-ctl"} onClick={onToggle} aria-label={`${view.t.language}: ${view.t.switchLang}`} lang={view.lang === "ne" ? "en" : "ne"}>
      {view.t.switchLang}
    </button>
  );
}
