/** The wizard's answers, kept in this browser until the couple saves them to an account. */
import { readRequest } from "@/planner/ask";
import { placeBySlug } from "@/planner/places";
import { cleanAnswers, EMPTY_ANSWERS } from "@/planner/schema";
import type { Answers } from "@/planner/types";
import type { Locale } from "./types";

const KEY = "lagan.planner.draft.v1";

export function loadDraft(lang: Locale): Answers {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return cleanAnswers(JSON.parse(raw));
  } catch {
    /* an unreadable draft starts again */
  }
  return { ...EMPTY_ANSWERS, language: lang };
}

export const hasDraft = () => {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
};

export function saveDraft(answers: Answers) {
  try {
    localStorage.setItem(KEY, JSON.stringify(answers));
  } catch {
    /* storage unavailable: the answers live only as long as the page */
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
}

/** what a city choice implies */
export function withCity(a: Answers, slug: string): Answers {
  const place = placeBySlug(slug);
  return { ...a, city: slug, district: place?.district ?? a.district, province: place?.province ?? a.province };
}

/** a typed sentence ("300 guests in Pokhara under 15 lakh") laid over the draft; only what it states is changed */
export function draftFromRequest(text: string, lang: Locale): Answers {
  const asked = readRequest(text);
  let a = loadDraft(lang);
  if (asked.city) a = withCity(a, asked.city);
  if (asked.guests > 0 && asked.guests <= 20_000) a = { ...a, guests: asked.guests };
  if (asked.budget > 0) a = { ...a, budget: asked.budget };
  if (asked.tradition && !a.traditions.includes(asked.tradition)) a = { ...a, traditions: [asked.tradition] };
  return a;
}
