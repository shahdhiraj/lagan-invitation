/**
 * The five Radha-Krishna templates share one picture and one set of rules; this file holds what is pure about them: where the
 * picture is, where words may sit on it, each template's chapter plan, and the maths that turns a scroll position into a
 * chapter, a step inside it and a camera pose. No wedding words live here (they come from WeddingData); the few lines of
 * template copy (for example "प्रेम की बाँसुरी") are in content.tsx.
 */
export const RK_IMAGE = { webp: "/assets/radha-krishna/radha-krishna-wedding.webp", png: "/assets/radha-krishna/radha-krishna-wedding.png" } as const;

/**
 * The pictures these templates can sit on. Four use the Radha-Krishna painting; Melody of Love uses the parchment-and-peacocks
 * picture the Royal Peacock template already has (the very same file, so nothing is duplicated). Each has its own alt text.
 */
export type ArtId = "radha" | "peacock";
export const ARTWORK: Record<ArtId, { webp: string; alt: string }> = {
  radha: { webp: RK_IMAGE.webp, alt: "राधा और कृष्ण: कृष्ण सुनहरी बाँसुरी बजा रहे हैं और राधा उनके कंधे पर सिर टिकाए हैं; ऊपर सुलेख में “शुभ विवाह” लिखा है" },
  peacock: { webp: "/assets/royal-peacock-classic/wedding-background.webp", alt: "प्राचीन सुनहरा पत्र, जिस पर ऊपर सुलेख में “शुभ विवाह” लिखा है; दोनों ओर एक-एक मोर और बीच में खाली स्थान" },
};

/** the supplied artwork is 1672 x 941: the stage takes its ratio so it is never stretched or cropped */
export const IMAGE_W = 1672;
export const IMAGE_H = 941;
export const IMAGE_RATIO = IMAGE_W / IMAGE_H;

/**
 * Where words may sit, as percent of the picture: right of Radha and Krishna (her veil ends at about 44% of the width), below
 * the painted heading (its lotus rule ends at about 38% of the height), clear of the lower-right flowers (they reach in to 79%
 * of the width below 64% of the height) and above the bottom golden ornament (its top is at about 83%).
 */
export const SAFE = { left: 46, right: 20, top: 40, bottom: 17 } as const;

export type TemplateId = "eternal-divine-love" | "vrindavan-darshan" | "melody-of-love" | "sacred-manuscript" | "seven-sacred-promises";
export type ChapterId = "opening" | "invocation" | "couple" | "date" | "coupledate" | "formal" | "groom" | "bride" | "families" | "program" | "vows" | "programvows" | "baraat" | "contact" | "blessing" | "closing" | "promise";
/** `weight` is the share of the scroll a chapter gets (1 is about one screen); `steps` are the consecutive readings inside it */
export type ChapterDef = { id: ChapterId; label: string; weight: number; steps: number };

export type TemplateSpec = {
  id: TemplateId;
  /** which picture the template sits on */
  art: ArtId;
  chapters: ChapterDef[];
  /** multiplier on every reveal delay: below 1 is brisker, above 1 is slower */
  tempo: number;
  /** how one chapter's words give way to the next */
  swap: "mask" | "dissolve" | "wipe";
  /** the camera: a barely-there drift, a journey that pushes in and pulls back, or a still frame */
  camera: "drift" | "journey" | "still";
  /** how the picture first appears */
  open: "fade" | "clip";
  numbered: boolean;
  /** show every chapter's name beside its marker (not only the active one) */
  namedMarkers: boolean;
  sweep: boolean;
  pointerLight: boolean;
};

const ch = (id: ChapterId, label: string, weight: number, steps = 1): ChapterDef => ({ id, label, weight, steps });

export const SPECS: Record<TemplateId, TemplateSpec> = {
  "eternal-divine-love": {
    id: "eternal-divine-love",
    art: "radha",
    chapters: [ch("opening", "आरंभ", 1), ch("couple", "पावन बंधन", 1), ch("date", "शुभ तिथि", 1.3), ch("formal", "सप्रेम निमंत्रण", 1.8, 2), ch("groom", "वर परिचय", 1.1), ch("bride", "वधू परिचय", 1.1), ch("program", "मांगलिक कार्यक्रम", 1.6), ch("vows", "सात वचन", 3.6, 7), ch("baraat", "बारात प्रस्थान", 1), ch("contact", "संपर्क सूत्र", 1), ch("blessing", "आशीर्वाद", 1.2)],
    tempo: 1,
    swap: "mask",
    camera: "drift",
    open: "fade",
    numbered: false,
    namedMarkers: false,
    sweep: true,
    pointerLight: true,
  },
  "vrindavan-darshan": {
    id: "vrindavan-darshan",
    art: "radha",
    chapters: [ch("opening", "राधे राधे", 1), ch("invocation", "गणेश वंदना", 1), ch("couple", "वर एवं वधू", 1), ch("date", "शुभ तिथि", 1.3), ch("formal", "सप्रेम निमंत्रण", 1.8, 2), ch("groom", "वर परिचय", 1.1), ch("bride", "वधू परिचय", 1.1), ch("program", "मांगलिक कार्यक्रम", 1.6), ch("vows", "सात वचन", 3.6, 7), ch("baraat", "बारात प्रस्थान", 1), ch("closing", "आशीर्वाद", 2.2, 2)],
    tempo: 1.1,
    swap: "dissolve",
    camera: "journey",
    open: "fade",
    numbered: false,
    namedMarkers: false,
    sweep: false,
    pointerLight: true,
  },
  "melody-of-love": {
    id: "melody-of-love",
    art: "peacock",
    chapters: [ch("opening", "प्रेम की बाँसुरी", 1.2), ch("couple", "वर एवं वधू", 1.1), ch("date", "शुभ तिथि", 1.4), ch("formal", "सप्रेम निमंत्रण", 2, 2), ch("groom", "वर परिचय", 1.2), ch("bride", "वधू परिचय", 1.2), ch("program", "मांगलिक कार्यक्रम", 1.8), ch("vows", "सात वचन", 3.8, 7), ch("baraat", "बारात प्रस्थान", 1.1), ch("contact", "संपर्क सूत्र", 1.1), ch("closing", "आशीर्वाद", 2.4, 2)],
    tempo: 1.7,
    swap: "dissolve",
    camera: "still",
    open: "fade",
    numbered: false,
    namedMarkers: false,
    sweep: false,
    pointerLight: false,
  },
  "sacred-manuscript": {
    id: "sacred-manuscript",
    art: "radha",
    chapters: [ch("opening", "पावन विवाह पत्रिका", 1), ch("invocation", "मंगलाचरण", 1), ch("couple", "वर एवं वधू", 1), ch("date", "शुभ तिथि", 1.3), ch("formal", "सप्रेम निमंत्रण", 1.8, 2), ch("groom", "वर परिचय", 1.1), ch("bride", "वधू परिचय", 1.1), ch("program", "मांगलिक कार्यक्रम", 1.6), ch("vows", "सात वचन", 3.6, 7), ch("baraat", "बारात प्रस्थान", 1), ch("contact", "संपर्क सूत्र", 1), ch("blessing", "आशीर्वाद", 1.2)],
    tempo: 1.2,
    swap: "wipe",
    camera: "drift",
    open: "clip",
    numbered: true,
    namedMarkers: false,
    sweep: true,
    pointerLight: false,
  },
  "seven-sacred-promises": {
    id: "seven-sacred-promises",
    art: "radha",
    chapters: [ch("invocation", "मंगल आरंभ", 1), ch("coupledate", "पावन बंधन", 2.4, 2), ch("families", "परिवार का आशीर्वाद", 2.2, 2), ch("formal", "सप्रेम निमंत्रण", 1.8, 2), ch("programvows", "मांगलिक उत्सव", 5.2, 8), ch("baraat", "शुभ यात्रा", 1.1), ch("promise", "प्रेम और आशीर्वाद", 3.2, 3)],
    tempo: 1.3,
    swap: "dissolve",
    camera: "drift",
    open: "fade",
    numbered: true,
    namedMarkers: true,
    sweep: true,
    pointerLight: false,
  },
};

export const TEMPLATE_IDS = Object.keys(SPECS) as TemplateId[];
export const totalWeight = (spec: TemplateSpec) => spec.chapters.reduce((a, c) => a + c.weight, 0);

/** where each chapter begins, in the same units as the weights */
export const cumulative = (chapters: ChapterDef[]): number[] => chapters.reduce<number[]>((acc, c, i) => [...acc, i === 0 ? 0 : acc[i - 1] + chapters[i - 1].weight], []);

/** which chapter, and which step inside it, a scroll progress (0 to 1) falls in; `local` is how far through that chapter (0 to 1) */
export function chapterAt(progress: number, chapters: ChapterDef[]): { i: number; step: number; local: number } {
  const total = chapters.reduce((a, c) => a + c.weight, 0);
  const at = Math.min(Math.max(progress, 0), 0.99999) * total;
  const starts = cumulative(chapters);
  let i = 0;
  for (let k = 0; k < starts.length; k++) if (at >= starts[k]) i = k;
  const local = (at - starts[i]) / chapters[i].weight;
  return { i, step: Math.min(chapters[i].steps - 1, Math.floor(local * chapters[i].steps)), local };
}

/** the scroll progress at which chapter `i` begins (with a hair of margin so it lands inside the chapter) */
export function progressOf(i: number, chapters: ChapterDef[]): number {
  const total = chapters.reduce((a, c) => a + c.weight, 0);
  return (cumulative(chapters)[i] + 0.002) / total;
}

/**
 * The invitation paragraph in `n` consecutive readings. It is cut only after a full stop (the danda), never inside a sentence, and
 * the pieces joined with a space give back the original text exactly, so nothing is shortened and nothing is lost.
 */
export function segmentBody(body: string, n = 2): string[] {
  const sentences = body.split(/(?<=।)\s*/).filter(Boolean);
  if (sentences.length <= 1 || n <= 1) return [body];
  const out: string[] = [];
  const size = Math.ceil(sentences.length / n);
  for (let i = 0; i < sentences.length; i += size) out.push(sentences.slice(i, i + size).join(" "));
  return out;
}

export type Pose = { scale: number; x: number; y: number; lx: number; ly: number; lo: number };

/**
 * The camera over the whole scroll (p from 0 to 1). It moves the whole flattened picture, never a part of it, and stays inside
 * the limits of the brief: a scale between 0.97 and 1.015, at most 8px of travel, and a light that breathes between 0.02 and 0.07.
 */
export function poseAt(kind: TemplateSpec["camera"], p: number): Pose {
  const q = Math.min(Math.max(p, 0), 1);
  if (kind === "still") return { scale: 1, x: 0, y: 0, lx: 58 + 6 * q, ly: 52, lo: 0.035 + 0.02 * Math.sin(q * Math.PI) };
  if (kind === "drift") return { scale: 1 + 0.012 * q, x: -3 * q, y: -2 * q, lx: 50 + 18 * q, ly: 56 - 8 * q, lo: 0.03 + 0.03 * Math.sin(q * Math.PI) };
  // journey: the picture starts a little small in its burgundy room, pushes in through the chapters, and pulls back to the whole composition for the close
  const push = Math.min(q / 0.82, 1);
  const pull = q > 0.82 ? (q - 0.82) / 0.18 : 0;
  const ease = (t: number) => t * t * (3 - 2 * t);
  const scale = 0.97 + 0.045 * ease(push) - 0.015 * ease(pull);
  return { scale, x: 6 * Math.sin(q * Math.PI) * (1 - pull), y: -4 * ease(push) * (1 - pull), lx: 30 + 40 * q, ly: 58 - 14 * Math.sin(q * Math.PI), lo: 0.02 + 0.05 * Math.sin(q * Math.PI) };
}

/** how long auto scroll spends on a chapter, in seconds: a short heading gets a moment, a long paragraph or the seven vows get time to be read */
export function chapterSeconds(c: ChapterDef, tempo = 1): number {
  const t = c.id === "vows" ? c.steps * 3.8 : c.id === "programvows" ? 9 + 7 * 3.8 : c.id === "date" ? 8 : c.id === "coupledate" ? 7 + 8 : Math.max(6, c.weight * 7);
  return Math.round(t * Math.max(1, tempo) * 10) / 10;
}
