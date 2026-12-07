/**
 * Reads a plain-language wedding request ("a wedding in Kathmandu for 300 guests under Rs. 15 lakh") in English,
 * Nepali or Hindi. Used to prefill the planner from the landing page prompt, and by the rules-based assistant when no
 * AI provider is configured. It only picks out what is written; it guesses nothing.
 */
import { PLACE_ALIASES, PLACES } from "./places.ts";
import type { Tradition } from "./types.ts";

export type Intent = "venues" | "cost" | "checklist" | "timeline" | "savings" | "payments" | "tasks" | "menu" | "quotes" | "invitation" | "guests" | "plan" | "unknown";

export type Asked = { intent: Intent; city: string; guests: number; budget: number; perPlate: number; percent: number; tradition: Tradition | "" };

const latinDigits = (s: string) => s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966));

const UNIT: [RegExp, number][] = [
  [/^(crores?|cr|करोड|करोड़)$/, 10_000_000],
  [/^(lakhs?|lacs?|लाख)$/, 100_000],
  [/^(k|thousand|हजार|हज़ार)$/, 1_000],
];

function money(text: string): number {
  // "15 lakh", "Rs. 8.5 lakh", "१५ लाख", "Rs 1,50,000"
  const unit = /(\d+(?:\.\d+)?)\s*(crores?|cr\b|करोड़?|lakhs?|lacs?|लाख|k\b|thousand|हज़?ार)/.exec(text);
  if (unit) {
    const factor = UNIT.find(([re]) => re.test(unit[2]))?.[1] ?? 1;
    return Math.round(Number(unit[1]) * factor) * 100;
  }
  const plain = /(?:rs\.?|npr|रु\.?|₹)\s*([\d,]{4,})/.exec(text);
  return plain ? Number(plain[1].replace(/,/g, "")) * 100 : 0;
}

const INTENTS: [Intent, RegExp][] = [
  ["savings", /\b(reduce|save|saving|cut|cheaper|lower)\b|घटाउ|बचत|घटा|कम कर/],
  ["payments", /\b(pending|due|outstanding)\b.*\bpayment|\bpayments?\b|भुक्तानी|भुगतान/],
  ["tasks", /\b(this week|today|next)\b.*\btasks?\b|\btasks?\b.*\b(this week|next|pending)\b|what should i do|यो हप्ता|इस हफ़?्ते|के गर्ने/],
  ["quotes", /\bquot(e|es|ation|ations)\b|कोटेशन|दरभाउ/],
  ["menu", /\b(menu|catering|caterer)\b|मेनु|मेनू|क्याटर|कैटर/],
  ["invitation", /\binvit(e|ation)s?\b|निम्तो|निमन्त्रण|निमंत्रण/],
  ["checklist", /\bchecklist\b|चेकलिस्ट|कार्यसूची/],
  ["timeline", /\b(timeline|schedule|run ?sheet)\b|कार्यतालिका|तालिका|समय सारणी|कार्यक्रम सूची/],
  ["venues", /\b(venue|venues|party ?palace|party palaces|banquet|hotels?|resorts?|hall)\b|पार्टी प्यालेस|पार्टी पैलेस|भेन्यु|वेन्यू|होटल|रिसोर्ट|रिज़ॉर्ट/],
  ["guests", /\bguest list\b|\brsvp\b|पाहुना सूची|मेहमान सूची/],
  ["cost", /\b(cost|budget|estimate|price|expensive|how much)\b|बजेट|बजट|खर्च|लागत|कति/],
  ["plan", /\b(plan|planning)\b|योजना/],
];

const TRADITION_WORDS: [Tradition, RegExp][] = [
  ["mithila", /mithila|मिथिला/], ["newari", /newar|नेवार/], ["madhesi", /madhesi|मधेस/], ["buddhist", /buddhist|बौद्ध/], ["kirat", /kirat|किराँत|किरात/], ["christian", /christian|क्रिश्चियन|ईसाई/], ["muslim", /muslim|nikah|मुस्लिम|निकाह/], ["hindu", /hindu|हिन्दू|हिंदू/],
];

export function findCity(text: string): string {
  const t = text.toLowerCase();
  for (const p of PLACES) if (new RegExp(`\\b${p.slug}\\b`).test(t) || t.includes(p.en.toLowerCase()) || text.includes(p.ne)) return p.slug;
  for (const [alias, slug] of Object.entries(PLACE_ALIASES)) if (t.includes(alias)) return slug;
  return "";
}

export function readRequest(input: string): Asked {
  const text = latinDigits(String(input).slice(0, 600).toLowerCase());
  const perPlateMatch = /(?:rs\.?|npr|रु\.?)?\s*([\d,]{3,6})\s*(?:\/|per |a )\s*(?:plate|head|person)|प्रति\s*(?:प्लेट|थाली)\s*(?:रु\.?)?\s*([\d,]{3,6})/.exec(text);
  const perPlate = perPlateMatch ? Number((perPlateMatch[1] ?? perPlateMatch[2]).replace(/,/g, "")) * 100 : 0;
  const people = /(\d{1,3}(?:,\d{3})|\d{2,5})\s*(?:\+\s*)?(?:guests?|people|persons?|pax|जना|पाहुना|मेहमान|लोग)/.exec(text) ?? /\bfor\s+(\d{2,5})\b(?!\s*(?:lakh|lac|per|rs|%))/.exec(text);
  const percent = /(\d{1,2})\s*(?:%|percent|प्रतिशत)/.exec(text);
  const intent = INTENTS.find(([, re]) => re.test(text))?.[0] ?? "unknown";
  return {
    intent,
    city: findCity(text),
    guests: people ? Number(people[1].replace(/,/g, "")) : 0,
    budget: money(perPlateMatch ? text.replace(perPlateMatch[0], " ") : text),
    perPlate,
    percent: percent ? Number(percent[1]) : 0,
    tradition: TRADITION_WORDS.find(([, re]) => re.test(text))?.[0] ?? "",
  };
}
