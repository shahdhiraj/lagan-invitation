/**
 * Bikram Sambat <-> Gregorian conversion for the Nepali templates, and Asia/Kathmandu time without a date library.
 *
 * The month lengths are the published tables for 2081-2086 BS (the years a current invitation can fall in); a date outside that
 * window is reported as "unsupported" and never guessed. The anchor is 1 Baisakh 2081 = 13 April 2024, and the tests check the table
 * against three independent facts (the new year of 2082, 2083 and 2084 BS fall on 14 April of 2025, 2026 and 2027).
 *
 * Nepal keeps UTC+05:45 all year with no daylight saving, so a Kathmandu clock is a fixed offset from UTC.
 */

export const KATHMANDU_OFFSET = "+05:45";
export const KATHMANDU_OFFSET_MIN = 345;
export const TIME_ZONE = "Asia/Kathmandu";

const MONTH_DAYS: Record<number, readonly number[]> = {
  2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2082: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 30, 30],
  2085: [31, 32, 31, 32, 30, 31, 30, 30, 29, 30, 30, 30],
  2086: [30, 32, 31, 32, 31, 30, 30, 30, 29, 30, 30, 30],
};
export const BS_FIRST_YEAR = 2081;
export const BS_LAST_YEAR = 2086;
const DAY = 86_400_000;
/** 1 Baisakh 2081 BS as a UTC day number */
const ANCHOR_DAY = Date.UTC(2024, 3, 13) / DAY;

export const BS_MONTHS_NE = ["बैशाख", "जेठ", "असार", "श्रावण", "भाद्र", "आश्विन", "कार्तिक", "मङ्सिर", "पौष", "माघ", "फाल्गुन", "चैत्र"] as const;
export const BS_MONTHS_EN = ["Baisakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Aswin", "Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra"] as const;
export const WEEKDAYS_NE = ["आइतबार", "सोमबार", "मङ्गलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"] as const;
export const WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const AD_MONTHS_NE = ["जनवरी", "फेब्रुअरी", "मार्च", "अप्रिल", "मे", "जुन", "जुलाई", "अगस्ट", "सेप्टेम्बर", "अक्टोबर", "नोभेम्बर", "डिसेम्बर"] as const;
export const AD_MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;

export type BsDate = { y: number; m: number; d: number };

const NEPALI_DIGITS = "०१२३४५६७८९";
/** "5 December 2026" with Nepali numerals: "५" */
export const nepaliDigits = (v: string | number): string => String(v).replace(/\d/g, (c) => NEPALI_DIGITS[+c]);
/** two digits for a clock: 7 becomes "०७" */
export const pad2 = (n: number) => String(n).padStart(2, "0");

const isoDay = (iso: string): number | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return null;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  const back = new Date(t);
  // reject 2026-02-31 and the like
  if (back.getUTCFullYear() !== +m[1] || back.getUTCMonth() !== +m[2] - 1 || back.getUTCDate() !== +m[3]) return null;
  return t / DAY;
};
const dayToIso = (day: number) => new Date(day * DAY).toISOString().slice(0, 10);

/** the Gregorian date of a Bikram Sambat date ("2026-12-05"), or null when it does not exist or is outside the table */
export function bsToAd({ y, m, d }: BsDate): string | null {
  const months = MONTH_DAYS[y];
  if (!months || m < 1 || m > 12 || d < 1 || d > months[m - 1]) return null;
  let days = 0;
  for (let yy = BS_FIRST_YEAR; yy < y; yy++) days += MONTH_DAYS[yy].reduce((a, b) => a + b, 0);
  for (let mm = 0; mm < m - 1; mm++) days += months[mm];
  return dayToIso(ANCHOR_DAY + days + d - 1);
}

/** the Bikram Sambat date of a Gregorian "YYYY-MM-DD", or null when it is outside the table */
export function adToBs(iso: string): BsDate | null {
  const day = isoDay(iso);
  if (day === null) return null;
  let left = day - ANCHOR_DAY;
  if (left < 0) return null;
  for (let y = BS_FIRST_YEAR; y <= BS_LAST_YEAR; y++) {
    const months = MONTH_DAYS[y];
    const total = months.reduce((a, b) => a + b, 0);
    if (left >= total) {
      left -= total;
      continue;
    }
    for (let m = 0; m < 12; m++) {
      if (left < months[m]) return { y, m: m + 1, d: left + 1 };
      left -= months[m];
    }
  }
  return null;
}

/** 0 (Sunday) to 6 (Saturday) for a Gregorian "YYYY-MM-DD", or null */
export function weekdayIndex(iso: string): number | null {
  const day = isoDay(iso);
  return day === null ? null : new Date(day * DAY).getUTCDay();
}

export type DateStyle = "ne" | "en";

/** "५ डिसेम्बर २०२६" (or "5 December 2026") */
export function adLine(iso: string, lang: DateStyle = "ne"): string {
  const day = isoDay(iso);
  if (day === null) return "";
  const dt = new Date(day * DAY);
  const d = dt.getUTCDate();
  const y = dt.getUTCFullYear();
  const mi = dt.getUTCMonth();
  return lang === "ne" ? `${nepaliDigits(d)} ${AD_MONTHS_NE[mi]} ${nepaliDigits(y)}` : `${d} ${AD_MONTHS_EN[mi]} ${y}`;
}

/** "२०८३ मङ्सिर १९ गते" (withSaal adds "साल": "२०८३ साल मङ्सिर १९ गते"); "" when the date cannot be converted */
export function bsLine(iso: string, lang: DateStyle = "ne", withSaal = false): string {
  const b = adToBs(iso);
  if (!b) return "";
  if (lang === "en") return `${b.d} ${BS_MONTHS_EN[b.m - 1]} ${b.y} BS`;
  return `${nepaliDigits(b.y)}${withSaal ? " साल" : ""} ${BS_MONTHS_NE[b.m - 1]} ${nepaliDigits(b.d)} गते`;
}

export function weekdayName(iso: string, lang: DateStyle = "ne"): string {
  const i = weekdayIndex(iso);
  return i === null ? "" : (lang === "ne" ? WEEKDAYS_NE : WEEKDAYS_EN)[i];
}

export type PairCheck = { ok: boolean; issues: string[]; expectedAd?: string; expectedBs?: BsDate; expectedWeekday?: string };

/**
 * Checks that a written Bikram Sambat date, Gregorian date and weekday belong together. Used by the tests on every date of the
 * demo preset, and by the editor so a mistyped pair is flagged before an invitation is published.
 */
export function validateDatePair(input: { bs?: BsDate; ad: string; weekday?: string }): PairCheck {
  const issues: string[] = [];
  const bs = adToBs(input.ad);
  if (!bs) return { ok: false, issues: [`${input.ad} is outside the supported Bikram Sambat table (${BS_FIRST_YEAR}-${BS_LAST_YEAR}) or not a real date`] };
  const expectedWeekday = weekdayName(input.ad, "ne");
  if (input.bs) {
    const asAd = bsToAd(input.bs);
    if (asAd !== input.ad) issues.push(`${input.bs.y}-${input.bs.m}-${input.bs.d} BS is ${asAd ?? "not a real date"}, not ${input.ad}`);
  }
  if (input.weekday && input.weekday !== expectedWeekday) issues.push(`${input.ad} is a ${expectedWeekday}, not ${input.weekday}`);
  return { ok: issues.length === 0, issues, expectedAd: input.bs ? bsToAd(input.bs) ?? undefined : undefined, expectedBs: bs, expectedWeekday };
}

/* ---------- Asia/Kathmandu time ---------- */

/** "2026-12-05" + "11:00" gives "2026-12-05T11:00:00+05:45", the machine-readable instant the countdown counts to */
export const kathmanduInstant = (isoDate: string, hhmm: string): string => `${isoDate}T${/^\d{1,2}:\d{2}$/.test(hhmm) ? hhmm.padStart(5, "0") : "00:00"}:00${KATHMANDU_OFFSET}`;

export type Countdown = { done: boolean; days: number; hours: number; minutes: number; seconds: number };

/** time left until an instant, counted on the real clock (the timezone only matters for how the instant was written) */
export function countdownParts(targetMs: number, nowMs: number): Countdown {
  const left = targetMs - nowMs;
  if (!Number.isFinite(left) || left <= 0) return { done: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  const s = Math.floor(left / 1000);
  return { done: false, days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}

/** the Kathmandu wall clock for an instant: { date: "2026-12-05", hhmm: "11:00" } */
export function kathmanduWallClock(ms: number): { date: string; hhmm: string } {
  const t = new Date(ms + KATHMANDU_OFFSET_MIN * 60_000);
  return { date: t.toISOString().slice(0, 10), hhmm: `${pad2(t.getUTCHours())}:${pad2(t.getUTCMinutes())}` };
}
