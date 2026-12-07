/** The three buttons of the venue scene: the map, the calendar and the share sheet. They only use what the wedding data holds. */
import { DEFAULT_WEDDING, encodeShared, type WeddingData } from "@/data/weddingData";
import { NEPALI_DEMO_WEDDING } from "@/data/nepal/preset";
import { stationeryPath } from "@/lib/stationeryPaths";
import type { Locale } from "@/lib/types";
import type { NepalView } from "./view";

const ics = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const fold = (line: string) => {
  // content lines are folded at 75 octets; Devanagari is 3 bytes a letter, so fold by characters well under that
  const out: string[] = [];
  let cur = "";
  let bytes = 0;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (bytes + b > 70) {
      out.push(cur);
      cur = " ";
      bytes = 1;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join("\r\n");
};

/** an .ics file for the ceremony: it starts at the configured Asia/Kathmandu instant and lasts four hours */
export function buildIcs(v: NepalView, url: string): string | null {
  if (!Number.isFinite(v.startsMs)) return null;
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Lagan//Nepali invitation//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${utc(v.startsMs)}-${v.groom.name.length}${v.bride.name.length}@lagan`,
    `DTSTAMP:${utc(Date.now())}`,
    `DTSTART:${utc(v.startsMs)}`,
    `DTEND:${utc(v.startsMs + 4 * 3600_000)}`,
    `SUMMARY:${ics(`${v.heading}: ${v.groom.name} & ${v.bride.name}`)}`,
    `LOCATION:${ics([v.venue.name, v.venue.address].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${ics(v.introBody)}`,
    `URL:${url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

export function downloadIcs(v: NepalView, url: string): boolean {
  const body = buildIcs(v, url);
  if (!body) return false;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: "text/calendar;charset=utf-8" }));
  a.download = "wedding-invitation.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return true;
}

/** the link that opens this invitation with this wedding's details (the preset and the original need no data in the link) */
export function invitationUrl(data: WeddingData, lang: Locale, slug: string): string {
  const plain = JSON.stringify(data) === JSON.stringify(NEPALI_DEMO_WEDDING) || JSON.stringify(data) === JSON.stringify(DEFAULT_WEDDING);
  return `${location.origin}${stationeryPath(lang, slug)}${plain ? "" : `#d=${encodeShared(data)}`}`;
}

/** the share sheet where the browser has one, else the clipboard; resolves to what happened */
export async function shareInvitation(v: NepalView, url: string): Promise<"shared" | "copied" | "failed"> {
  const text = `${v.heading}: ${v.groom.name} & ${v.bride.name}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: text, text, url });
      return "shared";
    }
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch (e) {
    // the guest closing the share sheet is not a failure
    if (e instanceof DOMException && e.name === "AbortError") return "failed";
    try {
      await navigator.clipboard.writeText(url);
      return "copied";
    } catch {
      return "failed";
    }
  }
}
