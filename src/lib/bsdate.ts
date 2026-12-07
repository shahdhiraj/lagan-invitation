import NepaliDate, { dateConfigMap } from "nepali-date-converter";
import type { Locale } from "./types";
import { toNeDigits } from "./format";

/**
 * The one place the app converts between Bikram Sambat and AD.
 * Dates travel through the app as ISO AD strings ("YYYY-MM-DD").
 * All conversions use local-time constructors and getters on both sides, so the
 * result does not depend on the server's timezone.
 */

export type BsDate = { year: number; month: number; day: number }; // month 1-12

export const BS_MONTHS_EN = [
  "Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Ashwin",
  "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra",
];
export const BS_MONTHS_NE = [
  "बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज",
  "कात्तिक", "मंसिर", "पुस", "माघ", "फागुन", "चैत",
];
export const BS_MONTHS_HI = [
  "वैशाख", "ज्येष्ठ", "आषाढ़", "श्रावण", "भाद्रपद", "आश्विन",
  "कार्तिक", "मार्गशीर्ष", "पौष", "माघ", "फाल्गुन", "चैत्र",
];
export const WEEKDAYS_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const WEEKDAYS_NE = ["आइत", "सोम", "मंगल", "बुध", "बिही", "शुक्र", "शनि"];
export const WEEKDAYS_HI = ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"];
const AD_MONTHS_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const AD_MONTHS_NE = [
  "जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन",
  "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर",
];
const AD_MONTHS_HI = [
  "जनवरी", "फरवरी", "मार्च", "अप्रैल", "मई", "जून",
  "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर",
];

const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isIsoDate(s: string | undefined | null): s is string {
  if (!s) return false;
  const m = ISO_RE.exec(s);
  if (!m) return false;
  const d = new Date(+m[1], +m[2] - 1, +m[3]);
  return d.getFullYear() === +m[1] && d.getMonth() === +m[2] - 1 && d.getDate() === +m[3];
}

function parseIso(iso: string): Date {
  const m = ISO_RE.exec(iso);
  if (!m) throw new Error(`Invalid ISO date: ${iso}`);
  return new Date(+m[1], +m[2] - 1, +m[3]);
}

export function toIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function adToBs(iso: string): BsDate {
  const nd = new NepaliDate(parseIso(iso));
  return { year: nd.getYear(), month: nd.getMonth() + 1, day: nd.getDate() };
}

export function bsToAd(bs: BsDate): string {
  const nd = new NepaliDate(bs.year, bs.month - 1, bs.day);
  return toIso(nd.toJsDate());
}

export function daysInBsMonth(year: number, month: number): number {
  const cfg = (dateConfigMap as Record<string, Record<string, number>>)[String(year)];
  if (!cfg) throw new Error(`BS year out of range: ${year}`);
  return cfg[BS_MONTHS_EN_CONFIG[month - 1]];
}

/** Keys used by the library's config map (spelling differs from our display names). */
const BS_MONTHS_EN_CONFIG = [
  "Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Aswin",
  "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra",
];

export function bsYearRange(): { min: number; max: number } {
  const years = Object.keys(dateConfigMap).map(Number);
  return { min: Math.min(...years), max: Math.max(...years) };
}

/** 0 = Sunday */
export function weekday(iso: string): number {
  return parseIso(iso).getDay();
}

export function addDays(iso: string, n: number): string {
  const d = parseIso(iso);
  d.setDate(d.getDate() + n);
  return toIso(d);
}

export function formatBs(iso: string, lang: Locale): string {
  const { year, month, day } = adToBs(iso);
  if (lang === "ne") return toNeDigits(`${day} ${BS_MONTHS_NE[month - 1]} ${year}`);
  if (lang === "hi") return toNeDigits(`${day} ${BS_MONTHS_HI[month - 1]} ${year}`);
  return `${day} ${BS_MONTHS_EN[month - 1]} ${year}`;
}

export function formatAd(iso: string, lang: Locale): string {
  const d = parseIso(iso);
  if (lang === "ne") return toNeDigits(`${d.getDate()} ${AD_MONTHS_NE[d.getMonth()]} ${d.getFullYear()}`);
  if (lang === "hi") return toNeDigits(`${d.getDate()} ${AD_MONTHS_HI[d.getMonth()]} ${d.getFullYear()}`);
  return `${d.getDate()} ${AD_MONTHS_EN[d.getMonth()]} ${d.getFullYear()}`;
}

export function bsMonthName(month: number, lang: Locale): string {
  if (lang === "ne") return BS_MONTHS_NE[month - 1];
  if (lang === "hi") return BS_MONTHS_HI[month - 1];
  return BS_MONTHS_EN[month - 1];
}

export function weekdayNames(lang: Locale): string[] {
  if (lang === "ne") return WEEKDAYS_NE;
  if (lang === "hi") return WEEKDAYS_HI;
  return WEEKDAYS_EN;
}
