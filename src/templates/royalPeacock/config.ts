/**
 * Royal Peacock Wedding: the one scene configuration, the two image sources, the safe text area on the parchment, and the
 * timing logic (pure functions, so they are tested without a browser). Nothing here is wedding data: all words come from
 * WeddingData; this file only says which scene shows which picture and for how long.
 */
import type { WeddingData } from "@/data/weddingData";
import { dateOnly, mainEvent } from "@/data/weddingData";

export const RP_IMAGES = {
  ganesh: { webp: "/assets/royal-peacock-classic/ganesh-intro.webp", png: "/assets/royal-peacock-classic/ganesh-intro.png" },
  background: { webp: "/assets/royal-peacock-classic/wedding-background.webp", png: "/assets/royal-peacock-classic/wedding-background.png" },
} as const;

/** both supplied images are 1672 x 941: the stage takes this ratio so neither is ever stretched or cropped */
export const IMAGE_W = 1672;
export const IMAGE_H = 941;
export const IMAGE_RATIO = IMAGE_W / IMAGE_H;

/**
 * Where text may sit on Image 02 (percent of the picture): below the painted heading, between the two peacocks and their
 * flowers, above the lower golden border. Measured on the artwork: the heading ends at 37% of the height, the flowers reach in
 * to 22% of the width at the bottom corners, the inner border is at about 91%.
 */
export const SAFE = { left: 23, right: 23, top: 40, bottom: 12 } as const;

export type SceneId = "ganesh" | "couple" | "date" | "formal" | "groom" | "bride" | "program" | "vows" | "baraat" | "contact" | "blessing";
/** `steps` are the consecutive readings inside a scene (the seven vows are seven steps) */
export type SceneDef = { id: SceneId; image: "ganesh" | "background"; base: number; label: string; steps?: number };

/** the configurable timeline, in seconds: the nine scenes of the film (94) plus the date reveal (8) and the sacred fire with the seven vows (27), before any extension for reading time */
export const SCENES: readonly SceneDef[] = [
  { id: "ganesh", image: "ganesh", base: 8, label: "श्री गणेश वंदना" },
  { id: "couple", image: "background", base: 9, label: "वर एवं वधू" },
  { id: "date", image: "background", base: 8, label: "शुभ तिथि" },
  { id: "formal", image: "background", base: 14, label: "सप्रेम निमंत्रण" },
  { id: "groom", image: "background", base: 10, label: "वर परिचय" },
  { id: "bride", image: "background", base: 10, label: "वधू परिचय" },
  { id: "program", image: "background", base: 15, label: "मांगलिक कार्यक्रम" },
  { id: "vows", image: "background", base: 27, label: "सात वचन", steps: 7 },
  { id: "baraat", image: "background", base: 10, label: "बारात प्रस्थान" },
  { id: "contact", image: "background", base: 8, label: "संपर्क सूत्र" },
  { id: "blessing", image: "background", base: 10, label: "आशीर्वाद" },
];

export const sceneLabel = (i: number, data: WeddingData): string => (SCENES[i]?.id === "formal" ? data.introTitle : (SCENES[i]?.label ?? ""));

const first = (n: string) => n.split(" ")[0];
export const firstNames = (d: WeddingData) => `${first(d.groom.shortName)} एवं ${first(d.bride.shortName)}`;
export const parentsLine = (p: { father: string; mother: string }, relation: string) => `${relation} – ${p.father} एवं ${p.mother}`;
export const baraatDateLabel = (d: WeddingData) => d.events.find((e) => e.dateLabel.includes(d.baraat.date))?.dateLabel ?? d.baraat.date;

/** how much text a scene shows: drives how long it stays up so a guest can actually read it */
export function sceneChars(id: SceneId, d: WeddingData): number {
  const main = mainEvent(d)?.dateLabel ?? "";
  const lines: string[] =
    id === "ganesh" || id === "date" || id === "vows"
      ? []
      : id === "couple"
        ? [d.groom.name, "संग", d.bride.name, main]
        : id === "formal"
          ? [d.introTitle, d.salutation, d.introBody]
          : id === "groom"
            ? ["वर परिचय", d.groom.name, parentsLine(d.groom, "सुपुत्र"), ...d.groom.address]
            : id === "bride"
              ? ["वधू परिचय", d.bride.name, parentsLine(d.bride, "सुपुत्री"), ...d.bride.address]
              : id === "program"
                ? ["मांगलिक कार्यक्रम", ...d.events.flatMap((e) => [e.dateLabel, e.title])]
                : id === "baraat"
                  ? ["बारात प्रस्थान", baraatDateLabel(d), d.baraat.departure, `${d.baraat.from} से`, `${d.baraat.destination} के लिए`]
                  : id === "contact"
                    ? ["संपर्क सूत्र", d.contact.name, d.contact.mobile, "संपर्क करें"]
                    : [d.closingMessage, d.closingBlessing, firstNames(d), dateOnly(main)];
  return lines.join("").length;
}

/** reading speed assumed for Hindi, in characters a second, and the time the reveals themselves take */
const READ_CPS = 20;
const REVEAL_S = 2.5;

/** each scene lasts its configured time, or longer when its text needs it (and a little longer again on a phone) */
export function computeDurations(d: WeddingData, narrow: boolean): number[] {
  return SCENES.map((s) => {
    if (s.id === "ganesh") return s.base;
    const need = REVEAL_S + sceneChars(s.id, d) / READ_CPS;
    return Math.round(Math.max(s.base, need) * (narrow ? 1.15 : 1) * 10) / 10;
  });
}

export const startsOf = (durations: number[]): number[] => durations.reduce<number[]>((acc, dur, i) => [...acc, i === 0 ? 0 : acc[i - 1] + durations[i - 1]], []);

/** which scene a point on the master timeline falls in */
export function sceneAt(time: number, starts: number[]): number {
  let idx = 0;
  for (let i = 0; i < starts.length; i++) if (time >= starts[i]) idx = i;
  return idx;
}

export type View = "cinematic" | "scroll" | "reading";
export type Phase = "loading" | "ready" | "playing" | "paused" | "transitioning" | "completed" | "reading";

/** the one explicit state the page reports (data-phase): derived from a few facts, never set by hand */
export function derivePhase(s: { loaded: boolean; view: View; playing: boolean; transitioning: boolean; done: boolean }): Phase {
  if (!s.loaded) return "loading";
  if (s.view === "reading") return "reading";
  if (s.view === "scroll") return "ready";
  if (s.done) return "completed";
  if (!s.playing) return "paused";
  return s.transitioning ? "transitioning" : "playing";
}

/** scroll mode gives each scene a share of the page: more room for the long ones */
export const scrollWeights = (durations: number[]): number[] => durations.map((d, i) => Math.min(SCENES[i]?.id === "vows" ? 4 : 2.2, Math.max(1, d / 8)));

/** which step of a scene a scroll position is on (scenes without steps are always step 0) */
export const stepOf = (scene: number, local: number): number => {
  const n = SCENES[scene]?.steps ?? 1;
  return Math.min(n - 1, Math.max(0, Math.floor(local * n)));
};
