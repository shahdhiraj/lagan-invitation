/** The card designs in gallery order and by style, shared by the public gallery and the dashboard's. */
import { INVITE_DESIGNS, type InviteDesign } from "@/lib/types";

export type DesignFilter = "all" | "photoreal" | "doors" | "floral" | "sacred";

export const PHOTOREAL: readonly InviteDesign[] = ["sindoor", "diyo", "himal", "resham"];

export const GALLERY_ORDER: InviteDesign[] = [...PHOTOREAL, ...INVITE_DESIGNS.filter((id) => !PHOTOREAL.includes(id))];

const GROUPS: Record<Exclude<DesignFilter, "all">, readonly InviteDesign[]> = {
  photoreal: PHOTOREAL,
  doors: ["dhoka", "saubhagya", "durbar", "envelope"],
  floral: ["kamal", "gulabi", "phuldwar", "jaimala", "bagaincha"],
  sacred: ["agni", "saptapadi", "mandala", "mehendi"],
};

export const designsIn = (filter: DesignFilter): InviteDesign[] => (filter === "all" ? GALLERY_ORDER : GALLERY_ORDER.filter((id) => GROUPS[filter].includes(id)));
