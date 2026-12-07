/** /rsvp/:token: a guest answers for their own party. They see no other guest. */
import { useState, type FormEvent } from "react";
import { useParams } from "react-router-dom";
import { Loading, SampleTag } from "@/components/planner/ui";
import { cityName, dateText, errorText, filled } from "@/components/planner/util";
import { getDict } from "@/i18n";
import { plannerText } from "@/i18n/planner";
import { rsvpApi, type RsvpView } from "@/lib/plannerApi";
import { useAsyncData } from "@/lib/useAsyncData";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import type { Locale } from "@/lib/types";

const CHOICES = [["attending", "rsvpCome"], ["maybe", "rsvpMaybe"], ["declined", "rsvpNo"]] as const;
const DIET_WORDS = ["veg", "nonveg", "vegan"] as const;

function Reply({ lang, token, initial }: { lang: Locale; token: string; initial: RsvpView }) {
  const t = plannerText(lang);
  const [view, setView] = useState(initial);
  const g = view.guest;
  const answered = CHOICES.some(([v]) => v === g.status);
  const [status, setStatus] = useState(answered ? g.status : "");
  const [count, setCount] = useState(String(g.attending || g.party));
  const [meal, setMeal] = useState(g.meal);
  const [stay, setStay] = useState(g.accommodation);
  const [ride, setRide] = useState(g.transport);
  const [state, setState] = useState<{ busy?: boolean; ok?: boolean; error?: string }>({});
  const w = view.wedding;
  const couple = [w.brideName, w.groomName].filter(Boolean).join(" & ");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setState({ busy: true });
    try {
      setView(await rsvpApi.reply(token, { status, attending: Number(count) || 0, meal, accommodation: stay, transport: ride }));
      setState({ ok: true });
    } catch (err) {
      setState({ error: errorText(err, lang) });
    }
  }

  return (
    <>
      <header className="text-center">
        {w.sample && <SampleTag lang={lang} />}
        <h1 className="lg-h1 mt-2 break-words">{couple || t.rsvpTitle}</h1>
        <p className="mt-2 text-muted">{[dateText(w.date, lang), w.city && cityName(w.city, lang)].filter(Boolean).join(" · ")}</p>
        <p className="mt-3 font-medium">{filled(t.rsvpFor, { name: g.name }, lang)}</p>
      </header>

      {view.events.length > 0 && (
        <ul className="lg-card mt-5 space-y-2 text-sm">
          {view.events.map((ev) => (
            <li key={ev.name + ev.date} className="flex flex-wrap justify-between gap-2">
              <span className="font-medium">{ev.name}</span>
              <span className="text-muted">{[dateText(ev.date, lang) || t.dateOpen, ev.start, ev.venue].filter(Boolean).join(" · ")}</span>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={submit} className="lg-card lg-card--blush mt-5 space-y-4">
        <fieldset>
          <legend className="lg-label mb-2">{t.rsvpTitle}</legend>
          <div className="flex flex-wrap gap-2">
            {CHOICES.map(([v, word]) => (
              <label key={v} className="lg-chip pl-pick !min-h-11">
                <input type="radio" name="status" required checked={status === v} onChange={() => setStatus(v)} />
                {t[word]}
              </label>
            ))}
          </div>
        </fieldset>
        {status === "attending" && (
          <>
            <label className="lg-field">
              <span className="lg-label">{t.attendingCount}</span>
              <input className="lg-input" type="number" inputMode="numeric" min={1} max={g.party || 1} required value={count} onChange={(e) => setCount(e.target.value)} />
            </label>
            <label className="lg-field">
              <span className="lg-label">{t.meal}</span>
              <select className="lg-input" value={meal} onChange={(e) => setMeal(e.target.value)}>
                <option value="">{t.unanswered}</option>
                {DIET_WORDS.map((x) => <option key={x} value={x}>{t[x]}</option>)}
              </select>
            </label>
            <label className="pl-check">
              <input type="checkbox" checked={stay} onChange={(e) => setStay(e.target.checked)} />
              {t.needsStay}
            </label>
            <label className="pl-check">
              <input type="checkbox" checked={ride} onChange={(e) => setRide(e.target.checked)} />
              {t.needsRide}
            </label>
          </>
        )}
        <button type="submit" className="lg-btn lg-btn--accent lg-btn--block" disabled={state.busy}>{state.busy ? t.saving : t.rsvpSend}</button>
        {state.ok && <p className="lg-status lg-status--ok" role="status">{t.rsvpThanks}</p>}
        {state.error && <p className="lg-status" role="alert">{state.error}</p>}
      </form>
    </>
  );
}

export function RsvpPage({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const d = getDict(lang);
  const { token = "" } = useParams();
  const data = useAsyncData(() => rsvpApi.view(token), [token]);
  useDocumentMeta({ title: `${t.rsvpTitle} · ${d.brand.name}`, lang });

  return (
    <div className="lg-wrap lg-sec--tight max-w-xl">
      {data.status === "loading" && <Loading lang={lang} />}
      {data.status === "error" && (
        <div className="lg-card lg-card--blush" role="alert">
          <h1 className="lg-h3">{t.rsvpTitle}</h1>
          <p className="mt-2">{t.rsvpBad}</p>
        </div>
      )}
      {data.status === "ready" && <Reply key={token} lang={lang} token={token} initial={data.data} />}
    </div>
  );
}
