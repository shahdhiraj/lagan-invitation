/**
 * Every city a listing can be based in: the marketplace's original cities first, then the planner's other places.
 * Public search offers only the original ones and those that have a listing.
 */
import { cities } from "@/data/seed";
import { PLACES } from "@/planner/places";
import type { City } from "./types";

export const ALL_CITIES: City[] = [
  ...cities,
  ...PLACES.filter((p) => !cities.some((c) => c.slug === p.slug)).map((p) => ({ slug: p.slug, name_en: p.en, name_ne: p.ne, province: p.province, lat: p.lat, lng: p.lng })),
];
