import type { Locale, PriceType } from "./types";

const NE_DIGITS = ["०", "१", "२", "३", "४", "५", "६", "७", "८", "९"];

export function toNeDigits(s: string | number): string {
  return String(s).replace(/[0-9]/g, (d) => NE_DIGITS[+d]);
}

export function isDeva(lang: Locale): boolean {
  return lang === "ne" || lang === "hi";
}

export function num(n: number, lang: Locale): string {
  return isDeva(lang) ? toNeDigits(n) : String(n);
}

/** Nepali/South-Asian digit grouping: 1,50,000 and 12,50,000 */
export function groupNepali(n: number): string {
  const neg = n < 0;
  const s = String(Math.round(Math.abs(n)));
  if (s.length <= 3) return (neg ? "-" : "") + s;
  const last3 = s.slice(-3);
  const rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return (neg ? "-" : "") + rest + "," + last3;
}

/** Prices are stored as integer paisa. */
export function formatNPR(paisa: number, lang: Locale): string {
  const rupees = Math.round(paisa / 100);
  const grouped = groupNepali(rupees);
  if (lang === "ne") return `रु. ${toNeDigits(grouped)}`;
  if (lang === "hi") return `₹ ${toNeDigits(grouped)}`;
  return `Rs. ${grouped}`;
}

export function priceSuffix(type: PriceType, lang: Locale): string {
  if (type === "per_plate") {
    if (lang === "ne") return " / प्लेट";
    if (lang === "hi") return " / थाली";
    return " / plate";
  }
  if (type === "per_hour") {
    if (lang === "ne") return " / घण्टा";
    if (lang === "hi") return " / घंटा";
    return " / hour";
  }
  return "";
}

export function formatPriceRange(from: number, to: number, type: PriceType, lang: Locale): string {
  const suffix = priceSuffix(type, lang);
  if (to && to !== from) return `${formatNPR(from, lang)} – ${formatNPR(to, lang)}${suffix}`;
  return `${formatNPR(from, lang)}${suffix}`;
}

export function rating(n: number, lang: Locale): string {
  const s = n.toFixed(1);
  return isDeva(lang) ? toNeDigits(s) : s;
}

/** Pick the localized field: pick(v, "business_name", "ne") -> v.business_name_ne (falls back cleanly). */
export function pick<T extends Record<string, unknown>>(obj: T, base: string, lang: Locale): string {
  const v = obj[`${base}_${lang}`] ?? (lang === "hi" ? obj[`${base}_ne`] : undefined) ?? obj[`${base}_en`];
  return typeof v === "string" ? v : "";
}

/** Pick from inline en/ne/hi triplet cleanly. */
export function pickTriplet(lang: Locale, en?: string, ne?: string, hi?: string): string {
  if (lang === "hi") return hi ?? ne ?? en ?? "";
  if (lang === "ne") return ne ?? en ?? "";
  return en ?? ne ?? "";
}
