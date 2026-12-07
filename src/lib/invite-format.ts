import type { Locale } from "./types";
import { toNeDigits } from "./format";

/** Helpers for invitation cards. Times are Nepal time (UTC+05:45), stored as "HH:MM". */

const WEEKDAYS_LONG_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAYS_LONG_NE = ["आइतबार", "सोमबार", "मंगलबार", "बुधबार", "बिहीबार", "शुक्रबार", "शनिबार"];
const WEEKDAYS_LONG_HI = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function weekdayLong(iso: string, lang: Locale): string {
  const [y, m, d] = iso.split("-").map(Number);
  const wd = new Date(y, m - 1, d).getDay();
  if (lang === "ne") return WEEKDAYS_LONG_NE[wd];
  if (lang === "hi") return WEEKDAYS_LONG_HI[wd];
  return WEEKDAYS_LONG_EN[wd];
}

/** "15:00" -> "3:00 PM" / "दिउँसो ३:००" / "दोपहर ३:००". */
export function formatTime(hhmm: string, lang: Locale): string {
  const m = TIME_RE.exec(hhmm);
  if (!m) return hhmm;
  const h = +m[1];
  const h12 = h % 12 === 0 ? 12 : h % 12;
  const clock = `${h12}:${m[2]}`;
  if (lang === "en") return `${clock} ${h < 12 ? "AM" : "PM"}`;
  if (lang === "hi") {
    const part = h < 4 ? "रात" : h < 12 ? "सुबह" : h < 16 ? "दोपहर" : h < 19 ? "शाम" : "रात";
    return `${part} ${toNeDigits(clock)}`;
  }
  const part = h < 4 ? "राति" : h < 12 ? "बिहान" : h < 16 ? "दिउँसो" : h < 19 ? "साँझ" : "बेलुका";
  return `${part} ${toNeDigits(clock)}`;
}

/** Milliseconds since epoch for a Nepal-time date and time. */
export function nepalTimeToEpoch(iso: string, hhmm: string): number {
  return Date.parse(`${iso}T${TIME_RE.test(hhmm) ? hhmm : "00:00"}:00+05:45`);
}

function gcalStamp(ms: number): string {
  return new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Google Calendar "add event" link. Events default to three hours. */
export function calendarUrl(e: { title: string; iso: string; time: string; location: string; details?: string; hours?: number }): string {
  const start = nepalTimeToEpoch(e.iso, e.time);
  const end = start + (e.hours ?? 3) * 3600_000;
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${gcalStamp(start)}/${gcalStamp(end)}`,
    location: e.location,
    ctz: "Asia/Kathmandu",
  });
  if (e.details) p.set("details", e.details);
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

export function mapUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

/** Today's date in Nepal as ISO "YYYY-MM-DD". */
export function nepalToday(now: number = Date.now()): string {
  return new Date(now + (5 * 60 + 45) * 60_000).toISOString().slice(0, 10);
}

/** Cleans a guest name taken from a ?to= link. */
export function cleanGuestName(raw: string | null | undefined): string {
  if (!raw) return "";
  return [...raw]
    .filter((ch) => ch.charCodeAt(0) > 0x1f && ch !== "<" && ch !== ">")
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}
