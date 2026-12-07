/**
 * The demonstration wedding each language shows until the host has saved details of their own. The language of the page (/en, /ne, /hi) picks it:
 *
 *   hi  the original Hindi wedding (Deepu Kumar and Suman Kumari)
 *   ne  the Nepali demo preset (Bikram Sambat dates, Nepali wording); the two royal Nepali pairs read their own preset
 *   en  the same first wedding written in English
 *
 * The first nine templates were written for one Hindi date style ("रविवार, 06 दिसम्बर 2026", Latin digits that roll in the date reveal), so for them
 * the Nepali preset's dates are written in that style (`legacyLabel`); the Nepali templates derive their Bikram Sambat dates from the ISO date instead.
 */
import type { Locale } from "@/lib/types";
import { DEFAULT_WEDDING, type WeddingData } from "./weddingData";
import { NEPALI_DEMO_WEDDING } from "./nepal/preset";
import { NEPAL_PRESET_FOR } from "./nepal/presets";
import { WEEKDAYS_EN, WEEKDAYS_NE, weekdayIndex } from "./nepal/calendar";

const MONTHS_LEGACY = ["जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितम्बर", "अक्टूबर", "नवम्बर", "दिसम्बर"];
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "शनिबार, 05 दिसम्बर 2026" (or "Saturday, 05 December 2026"): the written date style the first nine templates read */
export function legacyLabel(iso: string, lang: "ne" | "en"): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  const wd = weekdayIndex(iso);
  if (!m || wd === null) return iso;
  const month = (lang === "en" ? MONTHS_EN : MONTHS_LEGACY)[+m[2] - 1];
  return `${(lang === "en" ? WEEKDAYS_EN : WEEKDAYS_NE)[wd]}, ${m[3]} ${month} ${m[1]}`;
}

const dateOf = (label: string) => label.split(", ").slice(1).join(", ");

export const ENGLISH_DEMO_WEDDING: WeddingData = {
  ...DEFAULT_WEDDING,
  heading: "Shubh Vivah",
  introTitle: "With love, an invitation",
  salutation: "Dear family and friends,",
  introBody:
    "By the boundless grace of God, the wedding of our son Deepu Kumar to Suman Kumari has been blessed and fixed. On this sacred and auspicious occasion, we warmly invite you and your family to grace the celebration, to bless the newlyweds with your love, and to honour us with your presence.",
  groom: { name: "Deepu Kumar", shortName: "Deepu Kumar", father: "Shri Pramod Sah", mother: "Shrimati Naulakha Devi", address: ["Village, Post and Police Station: Punaura Dham", "Ward No. 04", "District Sitamarhi, Bihar, 843302"] },
  bride: { name: "Suman Kumari", shortName: "Suman Kumari", father: "Shri Saheb Sah", mother: "Shrimati Kajal Devi", address: ["Village: Chakki, Hanuman Nagar", "Post: Narha Panapur", "Police Station: Rajepur", "District East Champaran, Bihar, 845406"] },
  events: [
    { id: "puja", title: "Puja, Matkor and Hanuman prayers", dateLabel: "Saturday, 05 December 2026", iso: "2026-12-05" },
    { id: "vivah", title: "The wedding", dateLabel: "Sunday, 06 December 2026", iso: "2026-12-06" },
    { id: "deep-yagya", title: "Deep Yagya", dateLabel: "Monday, 07 December 2026", iso: "2026-12-07" },
  ],
  baraat: { departure: "5:00 PM", date: "06 December 2026", from: "Punaura Dham residence", destination: "Chakki, Hanuman Nagar" },
  closingMessage: "Your loving presence and blessings are the most precious gift to us.",
  closingBlessing: "॥ Shubh Mangalam ॥",
};

/** the Nepali demo in the first nine templates' date style (Latin digits, a weekday first) */
function legacyNepali(): WeddingData {
  const d = NEPALI_DEMO_WEDDING;
  const events = d.events.map((e) => ({ ...e, dateLabel: legacyLabel(e.iso, "ne") }));
  const main = events.find((e) => e.id === "vivah") ?? events[0];
  return { ...d, events, baraat: { ...d.baraat, date: dateOf(main.dateLabel) } };
}
export const NEPALI_LEGACY_DEMO: WeddingData = legacyNepali();

/** the Nepali pair's preset with the language the invitation opens in */
const withLang = (d: WeddingData, lang: "ne" | "en"): WeddingData => (d.nepal ? { ...d, nepal: { ...d.nepal, lang } } : d);
const NEPAL_BY_LANG = new Map<string, WeddingData>();
function nepalDemo(slug: string, lang: "ne" | "en"): WeddingData {
  const key = `${slug}|${lang}`;
  let v = NEPAL_BY_LANG.get(key);
  if (!v) {
    v = withLang(NEPAL_PRESET_FOR[slug], lang);
    NEPAL_BY_LANG.set(key, v);
  }
  return v;
}

/** the demonstration wedding for a page language and (optionally) a template */
export function demoWeddingFor(lang: Locale, slug?: string): WeddingData {
  if (slug && NEPAL_PRESET_FOR[slug]) return nepalDemo(slug, lang === "en" ? "en" : "ne");
  if (lang === "ne") return NEPALI_LEGACY_DEMO;
  if (lang === "en") return ENGLISH_DEMO_WEDDING;
  return DEFAULT_WEDDING;
}
