/**
 * /<lang>/invitations/templates/editor: change the invitation and see it change. The form writes the one stored wedding (localStorage); the preview is the
 * real /invite/<template> page in a frame that listens for the same storage, so nothing in a template knows it is being edited.
 * Choosing a template here only stores which one, never the wedding itself. The shareable link carries the data in its #d= part.
 */
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  encodeShared,
  getSelectedTemplate,
  resetWedding,
  saveWedding,
  setSelectedTemplate,
  type Person,
  type WeddingData,
  type WeddingEvent,
} from "@/data/weddingData";
import { TEMPLATES, isTemplateSlug, type TemplateSlug } from "@/data/templateRegistry";
import { NEPALI_DEMO_WEDDING } from "@/data/nepal/preset";
import { nepalPresetFor } from "@/data/nepal/presets";
import { useWeddingData } from "@/data/useWedding";
import { demoWeddingFor } from "@/data/demoWedding";
import { WEDDING_PRESETS } from "@/data/weddingPresets";
import { adLine, bsLine, kathmanduInstant, kathmanduWallClock, weekdayName } from "@/data/nepal/calendar";
import type { NepalCopy, NepalEnglish, NepalExtras } from "@/data/nepal/types";
import { useDocumentMeta } from "@/lib/useDocumentMeta";
import { useLang } from "@/lib/useLang";
import { stationeryPath } from "@/lib/stationeryPaths";
import "@/styles/stationery.css";

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="ed-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

function Text({ value, onChange, lang = "hi" }: { value: string; onChange: (v: string) => void; lang?: string }) {
  return <input type="text" lang={lang} value={value} onChange={(e) => onChange(e.target.value)} />;
}
function Area({ value, onChange, rows = 3 }: { value: string; onChange: (v: string) => void; rows?: number }) {
  return <textarea lang="hi" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />;
}

function Group({ title, children, open = false }: { title: string; children: ReactNode; open?: boolean }) {
  return (
    <details className="ed-group" open={open}>
      <summary>{title}</summary>
      <div className="ed-group-body">{children}</div>
    </details>
  );
}

function PersonFields({ p, set }: { p: Person; set: (next: Person) => void }) {
  return (
    <>
      <Field label="नाम (सम्बोधन सहित)">
        <Text value={p.name} onChange={(name) => set({ ...p, name })} />
      </Field>
      <Field label="केवल नाम">
        <Text value={p.shortName} onChange={(shortName) => set({ ...p, shortName })} />
      </Field>
      <Field label="पिता">
        <Text value={p.father} onChange={(father) => set({ ...p, father })} />
      </Field>
      <Field label="माता">
        <Text value={p.mother} onChange={(mother) => set({ ...p, mother })} />
      </Field>
      <Field label="पता" hint="हर पंक्ति के लिए नई लाइन">
        <Area rows={4} value={p.address.join("\n")} onChange={(v) => set({ ...p, address: v.split("\n") })} />
      </Field>
    </>
  );
}

export function EditorPage() {
  useDocumentMeta({ title: "Edit invitation · Lagan" });
  const lang = useLang() ?? "en";
  const [template, setTemplate] = useState<TemplateSlug>(() => {
    const s = getSelectedTemplate() ?? undefined;
    return isTemplateSlug(s) ? s : "love-letters";
  });
  // the two Nepali templates start from the Nepali demo preset until the host has saved details of their own (the preset is never written over saved details)
  const nepalTemplate = !!nepalPresetFor(template);
  // saved details, else the demonstration wedding of the page language and template
  const data = useWeddingData(template);
  const nepal: NepalExtras = data.nepal ?? (NEPALI_DEMO_WEDDING.nepal as NepalExtras);
  const [viewport, setViewport] = useState<"mobile" | "desktop">("mobile");
  const [note, setNote] = useState("");
  const [frameKey, setFrameKey] = useState(0);

  const patch = (next: Partial<WeddingData>) => saveWedding({ ...data, ...next });
  const setEvent = (i: number, e: WeddingEvent) => patch({ events: data.events.map((x, j) => (j === i ? e : x)) });
  const setNepal = (next: Partial<NepalExtras>) => patch({ nepal: { ...nepal, ...next } });
  const setCopy = (k: keyof NepalCopy, v: string | string[], english = false) => (english ? setNepal({ en: { ...nepal.en, [k]: v } }) : setNepal({ copy: { ...nepal.copy, [k]: v } }));
  const wall = Number.isFinite(Date.parse(nepal.startsAt)) ? kathmanduWallClock(Date.parse(nepal.startsAt)) : { date: "", hhmm: "" };
  const choose = (s: TemplateSlug) => {
    setTemplate(s);
    setSelectedTemplate(s);
  };
  const url = () => `${location.origin}${stationeryPath(lang, template)}#d=${encodeShared(data)}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      setNote("Link copied. It carries your details, so it opens the same invitation on any phone.");
    } catch {
      setNote("Copy is blocked in this browser: use Open in new tab, then copy the address bar.");
    }
    window.setTimeout(() => setNote(""), 5000);
  };

  return (
    <div className="st-root ed" lang="en">
      <header className="ed-top">
        <Link to={stationeryPath(lang)} className="st-nav-btn">
          <span aria-hidden="true">←</span> Templates
        </Link>
        <h1 className="st-bodoni">Edit the invitation</h1>
        <div className="ed-top-actions">
          <button type="button" className="st-btn st-btn-ghost" onClick={copy}>
            Copy link
          </button>
          <a className="st-btn st-btn-ghost" href={stationeryPath(lang, template)} target="_blank" rel="noreferrer">
            Open in new tab
          </a>
          <button
            type="button"
            className="st-btn st-btn-ghost"
            onClick={() => {
              if (window.confirm("Reset every field to the original invitation?")) resetWedding();
            }}
          >
            Reset to original
          </button>
        </div>
      </header>
      {note && (
        <p className="ed-note" role="status">
          {note}
        </p>
      )}

      <div className="ed-grid" role="main">
        <form className="ed-form" onSubmit={(e) => e.preventDefault()} aria-label="Invitation details">
          <fieldset className="ed-templates">
            <legend>Template</legend>
            {TEMPLATES.map((t) => (
              <label key={t.slug} className="ed-tpl" data-on={template === t.slug ? "" : undefined}>
                <input type="radio" name="template" value={t.slug} checked={template === t.slug} onChange={() => choose(t.slug)} />
                <span className="st-bodoni">{t.name}</span>
                <small lang="hi">{t.hindi}</small>
              </label>
            ))}
          </fieldset>

          <Group title="Names & families" open>
            <h3>वर · Groom</h3>
            <PersonFields p={data.groom} set={(groom) => patch({ groom })} />
            <h3>वधू · Bride</h3>
            <PersonFields p={data.bride} set={(bride) => patch({ bride })} />
          </Group>

          <Group title="Ceremonies & baraat">
            {data.events.map((e, i) => (
              <div key={e.id} className="ed-event">
                <Field label={`कार्यक्रम ${i + 1}`}>
                  <Text value={e.title} onChange={(title) => setEvent(i, { ...e, title })} />
                </Field>
                <Field label="तिथि (जैसी कार्ड पर लिखनी है)">
                  <Text value={e.dateLabel} onChange={(dateLabel) => setEvent(i, { ...e, dateLabel })} />
                </Field>
                <Field label="Calendar date">
                  <input type="date" value={e.iso} onChange={(ev) => setEvent(i, { ...e, iso: ev.target.value })} />
                </Field>
                {nepalTemplate && (
                  <>
                    <p className="ed-hint" lang="ne">
                      {e.iso ? (bsLine(e.iso, "ne", true) ? `विक्रम सम्वत्: ${bsLine(e.iso, "ne", true)}, ${weekdayName(e.iso, "ne")} (${adLine(e.iso, "ne")})` : "This date is outside the supported Bikram Sambat table (2081-2086): it cannot be verified, so the written date is shown as typed.") : ""}
                    </p>
                    <Field label="समय">
                      <Text lang="ne" value={e.time ?? ""} onChange={(time) => setEvent(i, { ...e, time })} />
                    </Field>
                    <Field label="स्थान">
                      <Text lang="ne" value={e.place ?? ""} onChange={(place) => setEvent(i, { ...e, place })} />
                    </Field>
                    <Field label="English: title · time · place">
                      <Text
                        lang="en"
                        value={[nepal.en.events[i]?.title ?? "", nepal.en.events[i]?.time ?? "", nepal.en.events[i]?.place ?? ""].join(" | ")}
                        onChange={(v) => {
                          const [title = "", time = "", place = ""] = v.split("|").map((x) => x.trim());
                          const events = data.events.map((_, j) => (j === i ? { title, time, place } : (nepal.en.events[j] ?? { title: "", time: "", place: "" })));
                          setNepal({ en: { ...nepal.en, events } });
                        }}
                      />
                    </Field>
                  </>
                )}
                {data.events.length > 1 && (
                  <button type="button" className="ed-link" onClick={() => patch({ events: data.events.filter((_, j) => j !== i) })}>
                    Remove this ceremony
                  </button>
                )}
              </div>
            ))}
            <button type="button" className="ed-link" onClick={() => patch({ events: [...data.events, { id: `event-${Date.now()}`, title: "नया कार्यक्रम", dateLabel: "", iso: "" }] })}>
              + Add a ceremony
            </button>
            <p className="ed-hint">No ceremony times are shown unless you write them into a title.</p>
            <h3>बारात</h3>
            <Field label="प्रस्थान समय">
              <Text value={data.baraat.departure} onChange={(departure) => patch({ baraat: { ...data.baraat, departure } })} />
            </Field>
            <Field label="तिथि">
              <Text value={data.baraat.date} onChange={(date) => patch({ baraat: { ...data.baraat, date } })} />
            </Field>
            <Field label="प्रस्थान स्थल">
              <Text value={data.baraat.from} onChange={(from) => patch({ baraat: { ...data.baraat, from } })} />
            </Field>
            <Field label="गंतव्य">
              <Text value={data.baraat.destination} onChange={(destination) => patch({ baraat: { ...data.baraat, destination } })} />
            </Field>
          </Group>

          <Group title="Message & blessing">
            <Field label="आमंत्रण शीर्षक">
              <Text value={data.introTitle} onChange={(introTitle) => patch({ introTitle })} />
            </Field>
            <Field label="सम्बोधन">
              <Text value={data.salutation} onChange={(salutation) => patch({ salutation })} />
            </Field>
            <Field label="निमंत्रण संदेश">
              <Area rows={6} value={data.introBody} onChange={(introBody) => patch({ introBody })} />
            </Field>
            <Field label="समापन संदेश">
              <Area rows={2} value={data.closingMessage} onChange={(closingMessage) => patch({ closingMessage })} />
            </Field>
            <Field label="अंतिम आशीर्वाद">
              <Text value={data.closingBlessing} onChange={(closingBlessing) => patch({ closingBlessing })} />
            </Field>
            <Field label="गणेश वंदना (दो पंक्तियाँ)">
              <Area rows={2} value={data.mantra.join("\n")} onChange={(v) => patch({ mantra: v.split("\n") })} />
            </Field>
          </Group>

          {nepalTemplate && (
            <Group title="Nepali templates: venue, countdown, texts" open>
              <Field label="Opens in" hint="the guest can switch the language on the invitation">
                <select value={nepal.lang} onChange={(e) => setNepal({ lang: e.target.value === "en" ? "en" : "ne" })}>
                  <option value="ne">नेपाली</option>
                  <option value="en">English</option>
                </select>
              </Field>
              <Field label="Ceremony date (Asia/Kathmandu)" hint="the countdown counts to this moment; the calendar file starts here">
                <input type="date" value={wall.date} onChange={(e) => e.target.value && setNepal({ startsAt: kathmanduInstant(e.target.value, wall.hhmm || "11:00") })} />
              </Field>
              <Field label="Ceremony time (Asia/Kathmandu)">
                <input type="time" value={wall.hhmm} onChange={(e) => wall.date && e.target.value && setNepal({ startsAt: kathmanduInstant(wall.date, e.target.value) })} />
              </Field>
              <p className="ed-hint">Machine-readable instant: {nepal.startsAt || "not set"}</p>
              <Field label="Venue name">
                <Text lang="ne" value={nepal.copy.venueName} onChange={(v) => setCopy("venueName", v)} />
              </Field>
              <Field label="Venue address">
                <Text lang="ne" value={nepal.copy.venueAddress} onChange={(v) => setCopy("venueAddress", v)} />
              </Field>
              <Field label="Map link" hint="the location button stays inactive until a link or coordinates are entered">
                <input type="url" value={nepal.map.url} placeholder="https://maps.google.com/..." onChange={(e) => setNepal({ map: { ...nepal.map, url: e.target.value } })} />
              </Field>
              <Field label="Latitude · longitude (optional)">
                <input
                  type="text"
                  inputMode="decimal"
                  value={nepal.map.lat !== null && nepal.map.lng !== null ? `${nepal.map.lat}, ${nepal.map.lng}` : ""}
                  placeholder="27.6588, 85.3247"
                  onChange={(e) => {
                    const m = /^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/.exec(e.target.value);
                    setNepal({ map: { ...nepal.map, lat: m ? Number(m[1]) : null, lng: m ? Number(m[2]) : null } });
                  }}
                />
              </Field>
              {(
                [
                  ["taglineEyebrow", "Title reveal: heading"],
                  ["taglineLines", "Title reveal: lines"],
                  ["monogram", "Title reveal: monogram"],
                  ["saveNote", "Save-the-date note"],
                  ["groomSide", "Groom's family (lines)"],
                  ["brideSide", "Bride's family (lines)"],
                  ["countdownTitle", "Countdown title"],
                  ["countdownDone", "Countdown: after the wedding"],
                  ["rsvpTitle", "RSVP title"],
                  ["rsvpNote", "RSVP note"],
                  ["rsvpSuccess", "RSVP success message"],
                  ["blessingTitle", "Blessings title"],
                  ["blessingBody", "Blessings text"],
                  ["closingHeading", "Closing heading"],
                  ["closingLines", "Closing: families (lines)"],
                  ["closingMonogram", "Closing: names"],
                  ["closingNote", "Closing note"],
                  ["closingBless", "Closing blessing"],
                  ["musicLines", "Narsingha lines (two)"],
                ] as [keyof NepalCopy, string][]
              ).map(([k, label]) => {
                const v = nepal.copy[k];
                return (
                  <Field key={k} label={label}>
                    {Array.isArray(v) ? <Area rows={3} value={v.join("\n")} onChange={(x) => setCopy(k, x.split("\n"))} /> : <Text lang="ne" value={v} onChange={(x) => setCopy(k, x)} />}
                  </Field>
                );
              })}
            </Group>
          )}
          {nepalTemplate && (
            <Group title="Nepali templates: English alternatives">
              <p className="ed-hint">Shown when the guest switches to English. A field left as it is keeps the demo's English.</p>
              {(
                [
                  ["groomName", "Groom's name"],
                  ["brideName", "Bride's name"],
                  ["groomHonor", "Groom's honorific"],
                  ["brideHonor", "Bride's honorific"],
                  ["groomParents", "Groom's parents line"],
                  ["brideParents", "Bride's parents line"],
                  ["groomHome", "Groom's home"],
                  ["brideHome", "Bride's home"],
                  ["heading", "Heading"],
                  ["introTitle", "Invitation title"],
                  ["salutation", "Salutation"],
                  ["introBody", "Invitation message"],
                  ["venueName", "Venue name"],
                  ["venueAddress", "Venue address"],
                  ["closingMonogram", "Closing names"],
                  ["closingNote", "Closing note"],
                  ["rsvpTitle", "RSVP title"],
                  ["rsvpSuccess", "RSVP success message"],
                  ["blessingBody", "Blessings text"],
                ] as [keyof NepalEnglish, string][]
              ).map(([k, label]) => (
                <Field key={k} label={label}>
                  {k === "introBody" || k === "blessingBody" ? <Area rows={4} value={String(nepal.en[k])} onChange={(x) => setCopy(k as keyof NepalCopy, x, true)} /> : <Text lang="en" value={String(nepal.en[k])} onChange={(x) => setNepal({ en: { ...nepal.en, [k]: x } })} />}
                </Field>
              ))}
            </Group>
          )}
          <Group title="Presets">
            {WEDDING_PRESETS.map((p) => (
              <div key={p.id} className="ed-event">
                <p>
                  <strong lang="ne">{p.hindi}</strong> · {p.name}
                </p>
                <p className="ed-hint">{p.description}</p>
                <button
                  type="button"
                  className="ed-link"
                  onClick={() => {
                    if (window.confirm("Replace everything in this editor with the preset? Your own saved text will be overwritten (Reset to original brings back the family's first text).")) saveWedding(p.data);
                  }}
                >
                  Load this preset into the editor
                </button>
              </div>
            ))}
          </Group>

          <Group title="Contact, seal & sound">
            <Field label="संपर्क नाम">
              <Text value={data.contact.name} onChange={(name) => patch({ contact: { ...data.contact, name } })} />
            </Field>
            <Field label="मोबाइल" hint="यह नंबर कार्ड पर टैप-टू-कॉल बनता है">
              <input type="tel" inputMode="tel" value={data.contact.mobile} onChange={(e) => patch({ contact: { ...data.contact, mobile: e.target.value } })} />
            </Field>
            <Field label="Wax seal initials" hint="up to three letters">
              <input type="text" maxLength={3} value={data.sealInitials} onChange={(e) => patch({ sealInitials: e.target.value.toUpperCase() })} />
            </Field>
            <label className="ed-check">
              <input type="checkbox" checked={data.sound} onChange={(e) => patch({ sound: e.target.checked })} />
              <span>Play a soft instrumental when the invitation opens</span>
            </label>
          </Group>
          <p className="ed-hint">
            Your changes are saved in this browser. The invitation is not uploaded anywhere; &ldquo;Copy link&rdquo; puts the details inside the link itself. Replies are not collected.
          </p>
          {JSON.stringify(data) !== JSON.stringify(demoWeddingFor(lang, template)) && <p className="ed-hint">Edited. &ldquo;Reset to original&rdquo; brings back the family&rsquo;s original text.</p>}
        </form>

        <section className="ed-preview" aria-label="Live preview">
          <div className="ed-preview-bar">
            <div role="group" aria-label="Preview size">
              <button type="button" className="st-btn st-btn-ghost" aria-pressed={viewport === "mobile"} onClick={() => setViewport("mobile")}>
                Mobile
              </button>
              <button type="button" className="st-btn st-btn-ghost" aria-pressed={viewport === "desktop"} onClick={() => setViewport("desktop")}>
                Desktop
              </button>
            </div>
            <button type="button" className="st-btn st-btn-ghost" onClick={() => setFrameKey((k) => k + 1)}>
              Replay opening
            </button>
          </div>
          <div className="ed-frame" data-viewport={viewport}>
            <iframe key={`${template}-${frameKey}`} title={`${template} preview`} src={`${stationeryPath(lang, template)}?embed=1`} loading="lazy" />
          </div>
        </section>
      </div>
    </div>
  );
}
