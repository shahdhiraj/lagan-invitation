/**
 * Text is only ever split at boundaries that keep Devanagari intact: whole words, or extended grapheme clusters
 * (a consonant with its vowel sign, or a whole conjunct such as क्ष). Never single code points.
 */
type SegmenterLike = { segment(input: string): Iterable<{ segment: string }> };
type SegmenterCtor = new (locale: string, options: { granularity: "grapheme" }) => SegmenterLike;

const Ctor = typeof Intl !== "undefined" ? (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter : undefined;
const segmenter: SegmenterLike | null = Ctor ? new Ctor("hi", { granularity: "grapheme" }) : null;

export function graphemes(text: string): string[] {
  if (segmenter) return Array.from(segmenter.segment(text), (s) => s.segment);
  // Without Intl.Segmenter, split by whole words so no cluster is ever cut.
  return text.split(/(\s+)/).filter(Boolean);
}

/** Words with the whitespace kept as separate entries, so joining the result gives back the input. */
export function wordsWithSpaces(text: string): string[] {
  return text.split(/(\s+)/).filter(Boolean);
}

export const isSpace = (s: string) => /^\s+$/.test(s);
