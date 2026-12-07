/** Why a venue sits beside another one, from the two listings' own facts. */
import { plannerText } from "@/i18n/planner";
import type { Locale, Vendor } from "@/lib/types";
import { filled } from "./util";

export function venueWhy(base: Vendor, other: Vendor, lang: Locale): string {
  const t = plannerText(lang);
  const parts = [other.city_slug === base.city_slug ? t.whySameCity : t.whyOtherCity];
  const capacity = other.attributes.capacity;
  parts.push(typeof capacity === "number" && capacity > 0 ? filled(t.whyCapacity, { n: capacity }, lang) : t.whyCapacityUnknown);
  // starting prices compare only when both listings price the same thing
  if (base.price_from && other.price_from && base.price_type === other.price_type) {
    const ratio = other.price_from / base.price_from;
    parts.push(ratio < 0.85 ? t.whyCheaper : ratio > 1.15 ? t.whyDearer : t.whyCloser);
  }
  return parts.join(" · ");
}
