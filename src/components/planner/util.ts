/** Formatting and small helpers the planner screens share. */
import { plannerText, type PlannerKey } from "@/i18n/planner";
import { ApiError } from "@/lib/api";
import { formatAd, formatBs, isIsoDate } from "@/lib/bsdate";
import { formatNPR, num, pick } from "@/lib/format";
import { categories } from "@/data/seed";
import type { Locale } from "@/lib/types";
import { toCsv } from "@/planner/csv";
import { nepalTodayIso } from "@/planner/generate";
import type { Finding } from "@/planner/finance";
import { label } from "@/planner/labels";
import { placeBySlug } from "@/planner/places";
import type { VenueFacts } from "@/planner/venues";

export const money = (paisa: number | null | undefined, lang: Locale) => (paisa === null || paisa === undefined ? "—" : formatNPR(paisa, lang));

/** "२० माघ २०८३ · 3 Feb 2027": Bikram Sambat first, AD beside it */
export function dateText(iso: string | undefined, lang: Locale): string {
  if (!isIsoDate(iso)) return "";
  try {
    return `${formatBs(iso, lang)} · ${formatAd(iso, lang)}`;
  } catch {
    return iso; // outside the converter's range
  }
}

/** "{n} days to go" with Devanagari digits where the language uses them */
export const filled = (text: string, vars: Record<string, string | number>, lang: Locale) => text.replace(/\{(\w+)\}/g, (_, k: string) => (typeof vars[k] === "number" ? num(vars[k] as number, lang) : String(vars[k] ?? "")));

export function downloadCsv(filename: string, rows: unknown[][]) {
  // the byte-order mark makes Excel read the Devanagari correctly
  const blob = new Blob(["﻿", toCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** rupees typed by a person to integer paisa */
export const toPaisa = (v: string) => Math.round(Number(v.replace(/[,\s]/g, "") || 0) * 100);

export const toRupees = (v: unknown) => (typeof v === "number" && v ? String(v / 100) : "");

export function errorText(e: unknown, lang: Locale) {
  const t = plannerText(lang);
  if (e instanceof ApiError) return e.offline ? t.needServer : e.message;
  return t.failed;
}

/** the Nepal calendar date of a stored timestamp (which is UTC) */
export const stampDate = (iso: string, lang: Locale) => (iso ? dateText(nepalTodayIso(Date.parse(iso)), lang) : "");

export const categoryName = (slug: string, lang: Locale) => {
  const c = categories.find((x) => x.slug === slug);
  return c ? pick(c, "name", lang) : slug;
};

export const cityName = (slug: string, lang: Locale) => {
  const place = placeBySlug(slug);
  return place ? (lang === "en" ? place.en : place.ne) : slug;
};

export function findingText(f: Finding, lang: Locale) {
  const t = plannerText(lang);
  const name = "category" in f ? label("category", f.category, lang) : "title" in f ? f.title : "";
  return filled(t[`find_${f.code}` as PlannerKey], { amount: "amount" in f ? money(f.amount, lang) : "", name }, lang);
}

export function plateText(v: VenueFacts, lang: Locale) {
  if (v.perPlateMin === null) return plannerText(lang).priceOnRequest;
  return v.perPlateMax && v.perPlateMax !== v.perPlateMin ? `${money(v.perPlateMin, lang)} – ${money(v.perPlateMax, lang)}` : money(v.perPlateMin, lang);
}
