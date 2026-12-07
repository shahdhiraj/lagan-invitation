import type { InvitationEvent, Lang, LuxeInvitation } from "./types";

/** Nepal is UTC+5:45 with no daylight saving, so event times convert to UTC with a fixed offset. */
const NEPAL_OFFSET_MIN = 5 * 60 + 45;

function utcStamp(dateAd: string, hhmm: string): string {
  const [y, mo, d] = dateAd.split("-").map(Number);
  const [h, m] = hhmm.split(":").map(Number);
  const t = new Date(Date.UTC(y, mo - 1, d, h, m) - NEPAL_OFFSET_MIN * 60000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}${p(t.getUTCDate())}T${p(t.getUTCHours())}${p(t.getUTCMinutes())}00Z`;
}

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

/** A one-event .ics calendar file (RFC 5545) that opens in Apple, Google and Outlook calendars. */
export function calendarFile(inv: LuxeInvitation, e: InvitationEvent, lang: Lang): string {
  const names = `${inv.couple.partner1.name[lang]} & ${inv.couple.partner2.name[lang]}`;
  const title = `${lang === "ne" ? e.name_ne : e.name_en}: ${names}`;
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lagan//Luxe invitation//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${inv.slug}-${e.name_en.toLowerCase()}-${e.date_ad}@lagan`,
    `DTSTAMP:${utcStamp(e.date_ad, "00:00")}`,
    `DTSTART:${utcStamp(e.date_ad, e.start)}`,
    `DTEND:${utcStamp(e.date_ad, e.end)}`,
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc(e.venue[lang])}`,
    `DESCRIPTION:${esc(`${e.dress_hint[lang]}\n${e.map_url}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

export function downloadText(filename: string, text: string, mime: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
