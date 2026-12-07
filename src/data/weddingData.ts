/**
 * The one wedding the five stationery templates (and the gallery, the editor and the previews) all read.
 * Nothing about the couple, the families or the dates is written inside a template. Dates and the baraat time are
 * exactly what the family supplied: no ceremony times were given, so none are shown.
 */
import { useSyncExternalStore } from "react";
import { accountStorageKey, getAccount, onAccountSignedIn, subscribeAccount } from "@/lib/account";
import { api } from "@/lib/api";
import { NEPAL_COPY_EN, NEPAL_COPY_NE } from "./nepal/copy";
import type { NepalCopy, NepalEnglish, NepalExtras } from "./nepal/types";

export type Parent = { father: string; mother: string };
export type Person = Parent & {
  /** as written on the card, with the honorific: "चि. दीपु कुमार" */
  name: string;
  /** the name alone: "दीपु कुमार" */
  shortName: string;
  /** one line per element */
  address: string[];
};
/** `time` and `place` are only written by the Nepali templates' demo preset; the other templates never show them */
export type WeddingEvent = { id: string; title: string; dateLabel: string; iso: string; time?: string; place?: string };
export type Baraat = { departure: string; date: string; from: string; destination: string };

export type WeddingData = {
  invocation: string;
  heading: string;
  mantra: string[];
  introTitle: string;
  salutation: string;
  introBody: string;
  groom: Person;
  bride: Person;
  events: WeddingEvent[];
  baraat: Baraat;
  contact: { name: string; mobile: string };
  closingMessage: string;
  closingBlessing: string;
  /** the letters pressed into the wax seal */
  sealInitials: string;
  /** play the soft instrumental when an invitation opens */
  sound: boolean;
  /** the extra part the Nepali templates read (venue, countdown instant, RSVP and blessing texts, English alternatives); absent on most weddings */
  nepal?: NepalExtras;
};

export const DEFAULT_WEDDING: WeddingData = {
  invocation: "॥ श्री गणेशाय नमः ॥",
  heading: "शुभ विवाह",
  mantra: ["वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।", "निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥"],
  introTitle: "सप्रेम निमंत्रण",
  salutation: "स्नेही स्वजन,",
  introBody:
    "ईश्वर की असीम कृपा से मेरे सुपुत्र चि. दीपु कुमार का शुभ विवाह आयु. सुमन कुमारी के साथ सुनिश्चित हुआ है। इस पावन एवं मांगलिक अवसर पर आप सपरिवार पधारकर नवयुगल को अपना स्नेह एवं शुभाशीर्वाद प्रदान करें तथा हमें अनुगृहीत करें।",
  groom: {
    name: "चि. दीपु कुमार",
    shortName: "दीपु कुमार",
    father: "श्री प्रमोद साह",
    mother: "श्रीमती नौलखा देवी",
    address: ["ग्राम, पोस्ट एवं थाना – पुनौरा धाम", "वार्ड नं. 04", "जिला – सीतामढ़ी, बिहार – 843302"],
  },
  bride: {
    name: "आयु. सुमन कुमारी",
    shortName: "सुमन कुमारी",
    father: "श्री साहेब साह",
    mother: "श्रीमती काजल देवी",
    address: ["ग्राम – चक्की, हनुमान नगर", "पोस्ट – नरहा पानापुर", "थाना – राजेपुर", "जिला – पूर्वी चम्पारण, बिहार – 845406"],
  },
  events: [
    { id: "puja", title: "पूजा, मटकोर एवं हनुमान आराधना", dateLabel: "शनिवार, 05 दिसम्बर 2026", iso: "2026-12-05" },
    { id: "vivah", title: "शुभ विवाह", dateLabel: "रविवार, 06 दिसम्बर 2026", iso: "2026-12-06" },
    { id: "deep-yagya", title: "दीप यज्ञ", dateLabel: "सोमवार, 07 दिसम्बर 2026", iso: "2026-12-07" },
  ],
  baraat: { departure: "संध्या 5:00 बजे", date: "06 दिसम्बर 2026", from: "पुनौरा धाम निवास", destination: "चक्की, हनुमान नगर" },
  contact: { name: "श्री ललन साह", mobile: "8507518212" },
  closingMessage: "आपकी स्नेहमयी उपस्थिति एवं शुभाशीर्वाद ही हमारे लिए अमूल्य उपहार है।",
  closingBlessing: "॥ शुभ मंगलमय विवाह ॥",
  sealInitials: "DS",
  sound: false,
};

/** Fills anything missing from a stored or shared object with the defaults, so an older save never breaks a template. */
export function normalizeWedding(input: unknown): WeddingData {
  const d = DEFAULT_WEDDING;
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const str = (v: unknown, fallback: string) => (typeof v === "string" ? v : fallback);
  const lines = (v: unknown, fallback: string[]) => (Array.isArray(v) && v.every((x) => typeof x === "string") ? (v as string[]) : fallback);
  const person = (v: unknown, f: Person): Person => {
    const p = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
    return { name: str(p.name, f.name), shortName: str(p.shortName, f.shortName), father: str(p.father, f.father), mother: str(p.mother, f.mother), address: lines(p.address, f.address) };
  };
  const events = Array.isArray(o.events)
    ? (o.events as unknown[]).map((e, i) => {
        const x = (e && typeof e === "object" ? e : {}) as Record<string, unknown>;
        const f = d.events[i] ?? d.events[0];
        const ev: WeddingEvent = { id: str(x.id, `event-${i}`), title: str(x.title, f.title), dateLabel: str(x.dateLabel, f.dateLabel), iso: str(x.iso, f.iso) };
        if (typeof x.time === "string") ev.time = x.time;
        if (typeof x.place === "string") ev.place = x.place;
        return ev;
      })
    : d.events;
  const bar = (o.baraat && typeof o.baraat === "object" ? o.baraat : {}) as Record<string, unknown>;
  const con = (o.contact && typeof o.contact === "object" ? o.contact : {}) as Record<string, unknown>;
  return {
    invocation: str(o.invocation, d.invocation),
    heading: str(o.heading, d.heading),
    mantra: lines(o.mantra, d.mantra),
    introTitle: str(o.introTitle, d.introTitle),
    salutation: str(o.salutation, d.salutation),
    introBody: str(o.introBody, d.introBody),
    groom: person(o.groom, d.groom),
    bride: person(o.bride, d.bride),
    events,
    baraat: { departure: str(bar.departure, d.baraat.departure), date: str(bar.date, d.baraat.date), from: str(bar.from, d.baraat.from), destination: str(bar.destination, d.baraat.destination) },
    contact: { name: str(con.name, d.contact.name), mobile: str(con.mobile, d.contact.mobile) },
    closingMessage: str(o.closingMessage, d.closingMessage),
    closingBlessing: str(o.closingBlessing, d.closingBlessing),
    sealInitials: str(o.sealInitials, d.sealInitials).slice(0, 3),
    sound: typeof o.sound === "boolean" ? o.sound : d.sound,
    ...(o.nepal ? { nepal: normalizeNepal(o.nepal) } : {}),
  };
}

function normalizeNepal(input: unknown): NepalExtras {
  const o = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const mixin = <T extends Record<string, unknown>>(v: unknown, base: T): T => {
    const p = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
    const out: Record<string, unknown> = { ...base };
    for (const k of Object.keys(base)) {
      const b = base[k];
      if (typeof b === "string" && typeof p[k] === "string") out[k] = p[k];
      else if (Array.isArray(b) && Array.isArray(p[k]) && (p[k] as unknown[]).every((x) => typeof x === "string")) out[k] = p[k];
    }
    return out as T;
  };
  const map = (o.map && typeof o.map === "object" ? o.map : {}) as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  const enIn = (o.en && typeof o.en === "object" ? o.en : {}) as Record<string, unknown>;
  const en = mixin(enIn, NEPAL_COPY_EN as unknown as Record<string, unknown>) as unknown as NepalEnglish;
  if (Array.isArray(enIn.events)) {
    en.events = (enIn.events as unknown[]).map((e, i) => {
      const x = (e && typeof e === "object" ? e : {}) as Record<string, unknown>;
      const f = NEPAL_COPY_EN.events[i] ?? { title: "", time: "", place: "" };
      return { title: str2(x.title, f.title), time: str2(x.time, f.time), place: str2(x.place, f.place) };
    });
  }
  return {
    lang: o.lang === "en" ? "en" : "ne",
    startsAt: typeof o.startsAt === "string" ? o.startsAt : "",
    map: { url: typeof map.url === "string" ? map.url : "", lat: num(map.lat), lng: num(map.lng) },
    groomHonor: typeof o.groomHonor === "string" ? o.groomHonor : "आयुष्मान्",
    brideHonor: typeof o.brideHonor === "string" ? o.brideHonor : "आयुष्मती",
    copy: mixin(o.copy, NEPAL_COPY_NE as unknown as Record<string, unknown>) as unknown as NepalCopy,
    en,
  };
}
const str2 = (v: unknown, fallback: string) => (typeof v === "string" ? v : fallback);

/* ---------- storage: local to this browser; the template choice is kept separately so choosing one never touches the data ---------- */

/** the invitation belongs to the signed-in account: two accounts on one device never share details (a signed-out visitor has a "guest" one) */
const BASE = "lagan.wedding.v1";
const TEMPLATE_BASE = "lagan.template.v1";
const keyOf = () => (getAccount() ? `${BASE}.${accountStorageKey()}` : BASE);
const templateKeyOf = () => (getAccount() ? `${TEMPLATE_BASE}.${accountStorageKey()}` : TEMPLATE_BASE);
const listeners = new Set<() => void>();
let cache: { raw: string | null; value: WeddingData } | null = null;

function readRaw(): string | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage.getItem(keyOf());
  } catch {
    return null;
  }
}

export function getWedding(): WeddingData {
  const raw = readRaw();
  if (cache && cache.raw === raw) return cache.value;
  let value = DEFAULT_WEDDING;
  if (raw) {
    try {
      value = normalizeWedding(JSON.parse(raw));
    } catch {
      value = DEFAULT_WEDDING;
    }
  }
  cache = { raw, value };
  return value;
}

export function saveWedding(next: WeddingData): void {
  try {
    localStorage.setItem(keyOf(), JSON.stringify(next));
  } catch {
    /* storage may be unavailable (private mode): the editor still works for this session through the cache below */
    cache = { raw: JSON.stringify(next), value: next };
  }
  listeners.forEach((l) => l());
  scheduleSync();
}

export function resetWedding(): void {
  try {
    localStorage.removeItem(keyOf());
  } catch {
    /* nothing stored */
  }
  cache = null;
  listeners.forEach((l) => l());
  scheduleSync();
}

/* ---------- the account's invitation, kept on the server too (so it follows the account to another device) ---------- */

let syncTimer = 0;
function scheduleSync() {
  const a = getAccount();
  if (!a || a.source !== "api" || typeof window === "undefined") return;
  window.clearTimeout(syncTimer);
  syncTimer = window.setTimeout(() => {
    const raw = readRaw();
    api("/api/me/invitation", { method: "PUT", body: { template: getSelectedTemplate() ?? "", wedding: raw ? JSON.parse(raw) : null } }).catch(() => {
      /* it stays on this device; the next save tries again */
    });
  }, 800);
}

/** after signing in: the server's copy of this account's invitation replaces the device's, or (a new account) the device's is sent up */
onAccountSignedIn((a) => {
  if (a.source !== "api") return;
  api<{ invitation: { template: string; wedding: unknown } | null }>("/api/me/invitation")
    .then(({ invitation }) => {
      if (invitation) {
        try {
          if (invitation.wedding) localStorage.setItem(keyOf(), JSON.stringify(normalizeWedding(invitation.wedding)));
          else localStorage.removeItem(keyOf());
          if (invitation.template) localStorage.setItem(templateKeyOf(), invitation.template);
        } catch {
          /* ignore */
        }
        cache = null;
        listeners.forEach((l) => l());
      } else if (readRaw() || getSelectedTemplate()) scheduleSync();
    })
    .catch(() => {});
});

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null || (e.key ?? "").startsWith(BASE)) cb();
  };
  window.addEventListener("storage", onStorage);
  // signing in or out changes whose invitation this is
  const offAccount = subscribeAccount(cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
    offAccount();
  };
}

/** True once the visitor has saved their own details in this browser (the Nepali templates then show those, not the demo preset). */
export function hasStoredWedding(): boolean {
  return readRaw() !== null;
}

/** The stored wedding (or the original), live: an edit in another tab or the editor's preview frame shows at once. */
export function useStoredWedding(): WeddingData {
  return useSyncExternalStore(subscribe, getWedding, () => DEFAULT_WEDDING);
}

export function getSelectedTemplate(): string | null {
  try {
    return localStorage.getItem(templateKeyOf());
  } catch {
    return null;
  }
}
export function setSelectedTemplate(slug: string): void {
  try {
    localStorage.setItem(templateKeyOf(), slug);
  } catch {
    /* ignore */
  }
  scheduleSync();
}

/* ---------- a shareable link: the data rides in the URL, so another phone shows the same invitation ---------- */

const toB64 = (s: string) => btoa(String.fromCharCode(...new TextEncoder().encode(s)));
const fromB64 = (s: string) => new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));

export function encodeShared(data: WeddingData): string {
  return encodeURIComponent(toB64(JSON.stringify(data)));
}

export function readSharedFromHash(hash: string): WeddingData | null {
  const m = /[#&]d=([^&]+)/.exec(hash);
  if (!m) return null;
  try {
    return normalizeWedding(JSON.parse(fromB64(decodeURIComponent(m[1]))));
  } catch {
    return null;
  }
}

/** "रविवार, 06 दिसम्बर 2026" gives "06 दिसम्बर 2026" (the weekday dropped). */
export const dateOnly = (label: string) => label.split(", ").slice(1).join(", ") || label;

/** "रविवार, 06 दिसम्बर 2026" gives "रविवार" ("" when the label has no weekday). */
export const weekdayOf = (label: string) => (label.includes(", ") ? label.split(", ")[0] : "");

/** The wedding ceremony itself: the event called "vivah", or the second (then first) one in the list. */
export const mainEvent = (d: WeddingData): WeddingEvent | undefined => d.events.find((e) => e.id === "vivah") ?? d.events[1] ?? d.events[0];

/** The phone number as a tel: link. */
export const telHref = (mobile: string) => `tel:${mobile.replace(/[^\d+]/g, "")}`;
