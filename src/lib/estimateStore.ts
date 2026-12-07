/**
 * Saved estimates and the one being worked on, in this browser only. They hold a name and phone number the person
 * typed, so nothing here is sent anywhere. Every read goes through readDraft: storage is not trusted.
 */
import { packageBySlug } from "@/planner/data";
import { readDraft, type EstimateDraft } from "@/planner/estimateBill";

const SAVED = "lagan.estimates.v1";
const WORK = "lagan.estimate.work.";
export const MAX_SAVED = 20;

export type SavedEstimate = { id: string; savedAt: string; draft: EstimateDraft };

function parse(raw: string | null): unknown {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function savedEstimates(): SavedEstimate[] {
  try {
    const list = parse(localStorage.getItem(SAVED));
    if (!Array.isArray(list)) return [];
    return list.flatMap((x): SavedEstimate[] => {
      const template = packageBySlug(String(x?.draft?.slug));
      return template && typeof x.id === "string" ? [{ id: x.id, savedAt: String(x.savedAt ?? ""), draft: readDraft(x.draft, template) }] : [];
    });
  } catch {
    return [];
  }
}

/** adds, or replaces the one with this id; false when the browser would not keep it */
export function saveEstimate(entry: SavedEstimate): boolean {
  try {
    const others = savedEstimates().filter((x) => x.id !== entry.id);
    localStorage.setItem(SAVED, JSON.stringify([entry, ...others].slice(0, MAX_SAVED)));
    return true;
  } catch {
    return false;
  }
}

export function removeEstimate(id: string) {
  try {
    localStorage.setItem(SAVED, JSON.stringify(savedEstimates().filter((x) => x.id !== id)));
  } catch {
    /* storage unavailable: there is nothing to remove */
  }
}

/** the unsaved choices for a package, so a reload or a language switch does not lose them */
export function loadWork(slug: string): { draft: unknown; id: string } | null {
  try {
    return parse(sessionStorage.getItem(WORK + slug)) as { draft: unknown; id: string } | null;
  } catch {
    return null;
  }
}

export function keepWork(draft: EstimateDraft, id: string) {
  try {
    sessionStorage.setItem(WORK + draft.slug, JSON.stringify({ draft, id }));
  } catch {
    /* the choices live only as long as the page */
  }
}
