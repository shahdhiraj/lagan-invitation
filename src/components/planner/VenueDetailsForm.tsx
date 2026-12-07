/** A venue vendor's own facts. An unanswered facility stays unanswered: nothing is assumed for them. */
import { useState, type FormEvent } from "react";
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { venueApi, type VenueDetails } from "@/lib/plannerApi";
import { useAsyncData } from "@/lib/useAsyncData";
import type { Locale } from "@/lib/types";
import { label } from "@/planner/labels";
import { VENUE_TYPES } from "@/planner/types";
import type { Space, VenueMenu, VenueProfile } from "@/planner/packages";
import { FACILITIES } from "@/planner/venues";
import { Card, Loading } from "./ui";
import { dateText, errorText, filled, toPaisa, toRupees } from "./util";

const COUNTS = [["capacity", "capacity"], ["floating", "floating"]] as const;
const PRICES = [["per_plate_from", "plateFrom"], ["per_plate_to", "plateTo"], ["rental", "rental"]] as const;

function Form({ lang, initial }: { lang: Locale; initial: VenueDetails }) {
  const t = plannerText(lang);
  const [saved, setSaved] = useState(initial);
  const [state, setState] = useState<{ busy?: boolean; ok?: boolean; error?: string }>({});
  const d = saved.details;
  const [profile, setProfile] = useState<VenueProfile>(() => ({ spaces: [], menus: [], landmark: "", ...initial.details.profile }));
  const space = (i: number, patch: Partial<Space>) => setProfile((p) => ({ ...p, spaces: p.spaces.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
  const menu = (i: number, patch: Partial<VenueMenu>) => setProfile((p) => ({ ...p, menus: p.menus.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {};
    for (const [k] of COUNTS) body[k] = Math.trunc(Number(data.get(k)) || 0);
    for (const [k] of PRICES) body[k] = toPaisa(String(data.get(k) ?? "")) || 0;
    body.facilities = Object.fromEntries(FACILITIES.flatMap((f) => (data.get(`f_${f}`) ? [[f, data.get(`f_${f}`) === "yes"]] : [])));
    body.types = data.getAll("types").map(String);
    body.confirmPrices = data.has("confirmPrices");
    body.profile = profile;
    setState({ busy: true });
    try {
      setSaved(await venueApi.save(body));
      setState({ ok: true });
    } catch (err) {
      setState({ error: errorText(err, lang) });
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="pl-form">
        {COUNTS.map(([k, word]) => (
          <label key={k} className="lg-field">
            <span className="lg-label">{t[word]}</span>
            <input className="lg-input" name={k} type="number" min={0} inputMode="numeric" defaultValue={String(d[k] ?? "")} />
          </label>
        ))}
        {PRICES.map(([k, word]) => (
          <label key={k} className="lg-field">
            <span className="lg-label">{t[word]}</span>
            <input className="lg-input" name={k} inputMode="decimal" pattern="[0-9,]*(\.[0-9]{1,2})?" defaultValue={toRupees(d[k])} />
          </label>
        ))}
      </div>
      <p className="lg-hint">{saved.priceUpdatedAt ? filled(t.priceUpdated, { date: dateText(saved.priceUpdatedAt, lang) }, lang) : t.priceUndated}</p>
      <label className="pl-check">
        <input type="checkbox" name="confirmPrices" />
        {t.confirmPrices}
      </label>

      <fieldset>
        <legend className="lg-label mb-2">{t.facilities}</legend>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {FACILITIES.map((f) => (
            <label key={f} className="lg-field">
              <span className="lg-label">{t[`f_${f}` as PlannerKey]}</span>
              <select className="lg-input" name={`f_${f}`} defaultValue={typeof d[f] === "boolean" ? (d[f] ? "yes" : "no") : ""}>
                <option value="">{t.unanswered}</option>
                <option value="yes">{t.yes}</option>
                <option value="no">{t.no}</option>
              </select>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="lg-label mb-2">{t.venueTypesLabel}</legend>
        <div className="flex flex-wrap gap-2">
          {VENUE_TYPES.map((v) => (
            <label key={v} className="lg-chip pl-pick !min-h-11">
              <input type="checkbox" name="types" value={v} defaultChecked={d[`type_${v}`] === true} />
              {label("venueType", v, lang)}
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="lg-label mb-2">{t.vSpaces}</legend>
        <div className="space-y-3">
          {profile.spaces.map((x, i) => (
            <div key={i} className="pl-form rounded-[var(--r-md)] border border-line-2 p-3">
              <label className="lg-field">
                <span className="lg-label">{t.vSpaceName}</span>
                <input className="lg-input" maxLength={60} value={x.name} onChange={(e) => space(i, { name: e.target.value })} />
              </label>
              <label className="lg-field">
                <span className="lg-label">{t.vSetting}</span>
                <select className="lg-input" value={x.setting} onChange={(e) => space(i, { setting: e.target.value as Space["setting"] })}>
                  {(["indoor", "outdoor", "ceremony"] as const).map((v) => <option key={v} value={v}>{t[`set_${v}` as PlannerKey]}</option>)}
                </select>
              </label>
              <label className="lg-field">
                <span className="lg-label">{t.vSeated}</span>
                <input className="lg-input" type="number" min={0} inputMode="numeric" value={x.seated || ""} onChange={(e) => space(i, { seated: Math.max(0, Math.trunc(Number(e.target.value) || 0)) })} />
              </label>
              <label className="lg-field">
                <span className="lg-label">{t.vStanding}</span>
                <input className="lg-input" type="number" min={0} inputMode="numeric" value={x.floating || ""} onChange={(e) => space(i, { floating: Math.max(0, Math.trunc(Number(e.target.value) || 0)) })} />
              </label>
              <button type="button" className="lg-btn lg-btn--text justify-self-start !px-2" onClick={() => setProfile((p) => ({ ...p, spaces: p.spaces.filter((_, j) => j !== i) }))}>{t.remove}</button>
            </div>
          ))}
        </div>
        {profile.spaces.length < 12 && <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm mt-2 !min-h-11" onClick={() => setProfile((p) => ({ ...p, spaces: [...p.spaces, { name: "", setting: "indoor", seated: 0, floating: 0 }] }))}>+ {t.vAddSpace}</button>}
      </fieldset>

      <fieldset>
        <legend className="lg-label mb-2">{t.vMenus}</legend>
        <div className="space-y-3">
          {profile.menus.map((x, i) => (
            <div key={i} className="pl-form rounded-[var(--r-md)] border border-line-2 p-3">
              <label className="lg-field">
                <span className="lg-label">{t.vMenuName}</span>
                <input className="lg-input" maxLength={60} value={x.name} onChange={(e) => menu(i, { name: e.target.value })} />
              </label>
              <label className="lg-field">
                <span className="lg-label">{t.diet}</span>
                <select className="lg-input" value={x.diet} onChange={(e) => menu(i, { diet: e.target.value as VenueMenu["diet"] })}>
                  {(["veg", "nonveg", "vegan"] as const).map((v) => <option key={v} value={v}>{t[v]}</option>)}
                </select>
              </label>
              <label className="lg-field sm:col-span-2">
                <span className="lg-label">{t.vDishes}</span>
                <textarea className="lg-input" rows={3} maxLength={600} value={x.dishes} onChange={(e) => menu(i, { dishes: e.target.value })} />
              </label>
              <button type="button" className="lg-btn lg-btn--text justify-self-start !px-2" onClick={() => setProfile((p) => ({ ...p, menus: p.menus.filter((_, j) => j !== i) }))}>{t.remove}</button>
            </div>
          ))}
        </div>
        {profile.menus.length < 10 && <button type="button" className="lg-btn lg-btn--ghost lg-btn--sm mt-2 !min-h-11" onClick={() => setProfile((p) => ({ ...p, menus: [...p.menus, { name: "", diet: "veg", dishes: "" }] }))}>+ {t.vAddMenu}</button>}
      </fieldset>

      <label className="lg-field">
        <span className="lg-label">{t.vLandmark}</span>
        <input className="lg-input" maxLength={160} value={profile.landmark} onChange={(e) => setProfile((p) => ({ ...p, landmark: e.target.value }))} />
      </label>

      <button type="submit" className="lg-btn lg-btn--accent" disabled={state.busy}>{state.busy ? t.saving : t.save}</button>
      {state.ok && <p className="lg-status lg-status--ok" role="status">{t.saved}</p>}
      {state.error && <p className="lg-status" role="alert">{state.error}</p>}
    </form>
  );
}

export function VenueDetailsForm({ lang }: { lang: Locale }) {
  const t = plannerText(lang);
  const data = useAsyncData(() => venueApi.mine(), []);
  return (
    <Card title={t.venueDetails}>
      <p className="lg-hint mb-3">{t.venueDetailsBody}</p>
      {data.status === "loading" && <Loading lang={lang} />}
      {data.status === "error" && <p className="lg-status" role="alert">{errorText(data.error, lang)}</p>}
      {data.status === "ready" && <Form lang={lang} initial={data.data} />}
    </Card>
  );
}
