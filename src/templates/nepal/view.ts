/**
 * One flat, ready-to-print view of the wedding for the Nepali templates, in the chosen language. Both templates read this and nothing else,
 * so a name, a date or a line edited anywhere appears in both. Dates are derived from the events' Gregorian ISO dates (validated Bikram
 * Sambat, weekday and Nepali numerals); a weddings saved without the Nepali extras gets neutral fallbacks, never the demo's names.
 */
import { mainEvent, type WeddingData } from "@/data/weddingData";
import { adLine, bsLine, countdownParts, kathmanduInstant, nepaliDigits, weekdayName, type Countdown } from "@/data/nepal/calendar";
import { NEPAL_COPY_EN, NEPAL_COPY_NE } from "@/data/nepal/copy";
import { UI, type NepalLang, type NepalStrings } from "@/data/nepal/strings";
import type { NepalCopy, NepalEnglish, NepalExtras } from "@/data/nepal/types";

export type NepalEventView = { id: string; title: string; date: string; weekday: string; time: string; place: string };
export type NepalPerson = { honor: string; name: string; parents: string; home: string; /** the parents as separate lines: relation, father, "एवं", mother (one line of English in English) */ lines: string[] };

export type NepalView = {
  lang: NepalLang;
  t: NepalStrings;
  invocation: string;
  heading: string;
  introTitle: string;
  salutation: string;
  introBody: string;
  mantra: string[];
  groom: NepalPerson;
  bride: NepalPerson;
  copy: NepalCopy;
  /** the wedding day, three ways */
  dateBs: string;
  weekday: string;
  dateAd: string;
  /** the machine-readable instant of the ceremony ("...+05:45") and its epoch milliseconds */
  startsAt: string;
  startsMs: number;
  events: NepalEventView[];
  venue: { name: string; address: string; date: string; time: string; mapUrl: string };
  contact: { name: string; mobile: string };
  title: string;
};

const FALLBACK_EXTRAS = (d: WeddingData): NepalExtras => {
  const main = mainEvent(d);
  return {
    lang: "ne",
    startsAt: main?.iso ? kathmanduInstant(main.iso, "11:00") : "",
    map: { url: "", lat: null, lng: null },
    groomHonor: "आयुष्मान्",
    brideHonor: "आयुष्मती",
    copy: {
      ...NEPAL_COPY_NE,
      // nothing of the demo family is carried into someone else's wedding
      monogram: `${d.groom.shortName.split(" ")[0]} ♥ ${d.bride.shortName.split(" ")[0]}`,
      groomSide: [d.groom.father, d.groom.mother],
      brideSide: [d.bride.father, d.bride.mother],
      venueName: d.baraat.destination,
      venueAddress: d.bride.address[0] ?? "",
      closingLines: ["आपका स्नेहाकांक्षी", d.groom.father, d.bride.father],
      closingMonogram: `${d.groom.shortName.split(" ")[0]} एवं ${d.bride.shortName.split(" ")[0]}`,
    },
    en: { ...NEPAL_COPY_EN, groomName: d.groom.shortName, brideName: d.bride.shortName },
  };
};

const parents = (p: { father: string; mother: string }, word: string) => `${word} – ${p.father} तथा ${p.mother}`;

export function buildNepalView(d: WeddingData, lang: NepalLang): NepalView {
  const x = d.nepal ?? FALLBACK_EXTRAS(d);
  const en: NepalEnglish = x.en;
  const ne = lang === "ne";
  const main = mainEvent(d);
  const iso = main?.iso ?? "";
  const startsAt = x.startsAt || (iso ? kathmanduInstant(iso, "11:00") : "");
  const startsMs = startsAt ? Date.parse(startsAt) : NaN;
  const style = ne ? "ne" : "en";
  const copy: NepalCopy = ne ? x.copy : { ...x.copy, ...en };
  const events: NepalEventView[] = d.events.map((e, i) => {
    const alt = en.events[i];
    return {
      id: e.id,
      title: ne || !alt ? e.title : alt.title,
      // the Bikram Sambat day is always derived from the Gregorian date, so the pair is never out of step; the written label is the fallback
      date: (e.iso && bsLine(e.iso, style)) || e.dateLabel,
      weekday: e.iso ? weekdayName(e.iso, style) : "",
      time: ne || !alt ? (e.time ?? "") : alt.time,
      place: ne || !alt ? (e.place ?? "") : alt.place,
    };
  });
  const venueName = copy.venueName;
  return {
    lang,
    t: UI[lang],
    invocation: d.invocation,
    heading: ne ? d.heading : en.heading,
    introTitle: ne ? d.introTitle : en.introTitle,
    salutation: ne ? d.salutation : en.salutation,
    introBody: ne ? d.introBody : en.introBody,
    mantra: d.mantra,
    groom: ne
      ? { honor: x.groomHonor, name: d.groom.shortName, parents: parents(d.groom, "सुपुत्र"), home: d.groom.address[0] ?? "", lines: ["सुपुत्र", d.groom.father, "एवं", d.groom.mother] }
      : { honor: en.groomHonor, name: en.groomName, parents: en.groomParents, home: en.groomHome, lines: [en.groomParents] },
    bride: ne
      ? { honor: x.brideHonor, name: d.bride.shortName, parents: parents(d.bride, "सुपुत्री"), home: d.bride.address[0] ?? "", lines: ["सुपुत्री", d.bride.father, "एवं", d.bride.mother] }
      : { honor: en.brideHonor, name: en.brideName, parents: en.brideParents, home: en.brideHome, lines: [en.brideParents] },
    copy,
    dateBs: iso ? bsLine(iso, style, ne) : "",
    weekday: iso ? weekdayName(iso, style) : "",
    dateAd: iso ? adLine(iso, style) : "",
    startsAt,
    startsMs,
    events,
    venue: {
      name: venueName,
      address: copy.venueAddress,
      date: iso ? bsLine(iso, style) : (main?.dateLabel ?? ""),
      time: events.find((e) => e.id === main?.id)?.time ?? "",
      mapUrl: mapHref(x),
    },
    contact: d.contact,
    title: `${ne ? d.heading : en.heading} · ${ne ? d.groom.shortName : en.groomName} & ${ne ? d.bride.shortName : en.brideName}`,
  };
}

/** a map link only from what the host configured: an explicit URL, or coordinates; otherwise "" and the button stays inactive */
export function mapHref(x: NepalExtras): string {
  const url = x.map.url.trim();
  if (/^https?:\/\//i.test(url)) return url;
  if (x.map.lat !== null && x.map.lng !== null) return `https://www.google.com/maps/search/?api=1&query=${x.map.lat},${x.map.lng}`;
  return "";
}

/** the countdown as printed: Nepali numerals in Nepali, two digits so the width does not jump */
export function countdownText(c: Countdown, lang: NepalLang): { days: string; hours: string; minutes: string; seconds: string } {
  const f = (n: number, w: number) => {
    const s = String(n).padStart(w, "0");
    return lang === "ne" ? nepaliDigits(s) : s;
  };
  return { days: f(c.days, 2), hours: f(c.hours, 2), minutes: f(c.minutes, 2), seconds: f(c.seconds, 2) };
}

export { countdownParts };
