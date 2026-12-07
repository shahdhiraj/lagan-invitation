export type Locale = "en" | "ne" | "hi";

export type Faith = "hindu" | "buddhist" | "kirat" | "christian" | "muslim" | "neutral";
export const FAITHS: Faith[] = ["hindu", "buddhist", "kirat", "christian", "muslim", "neutral"];

export type Tier = "free" | "verified" | "featured";
export type VerificationStatus = "unverified" | "pending" | "verified" | "rejected";
export type PriceType = "fixed" | "from" | "per_plate" | "per_hour";
export type Slot = "full_day" | "morning" | "evening";
export type AvailabilityStatus = "available" | "tentative" | "booked" | "blocked";

export type AttrDef = {
  key: string;
  label_en: string;
  label_ne: string;
  type: "number" | "boolean";
};

export type Category = {
  slug: string;
  name_en: string;
  name_ne: string;
  /** plural, used in headings like "Photographers in Pokhara" */
  plural_en: string;
  plural_ne: string;
  icon: string;
  sort_order: number;
  attributes: AttrDef[];
  /** price shown per plate etc. */
  price_unit: PriceType;
};

export type City = {
  slug: string;
  name_en: string;
  name_ne: string;
  province: string;
  lat: number;
  lng: number;
};

import type { PackageTerms, VenueProfile } from "../planner/packages.ts";

/** Public vendor fields. Contact details live in a separate private table and are never sent to browsers here. */
export type Vendor = {
  id: string;
  slug: string;
  business_name_en: string;
  business_name_ne: string;
  category_slugs: string[];
  city_slug: string;
  address_en: string;
  address_ne: string;
  lat: number;
  lng: number;
  service_area_city_slugs: string[];
  description_en: string;
  description_ne: string;
  faiths_served: Faith[];
  ceremonies_served: string[];
  languages: string[];
  /** paisa */
  price_from: number;
  /** paisa */
  price_to: number;
  price_type: PriceType;
  attributes: Record<string, number | boolean>;
  /** a venue's halls, menus and landmark, when the venue has stated them */
  venue_profile?: VenueProfile;
  tier: Tier;
  verification_status: VerificationStatus;
  rating_avg: number;
  rating_count: number;
  response_time_hours: number;
  media_count: number;
};

export type Package = {
  id: string;
  vendor_id: string;
  name_en: string;
  name_ne: string;
  /** paisa */
  price: number;
  price_type: PriceType;
  inclusions_en: string[];
  inclusions_ne: string[];
  min_guests: number | null;
  max_guests: number | null;
  /** null when the vendor states no deposit */
  advance_percent: number | null;
  /** the vendor's stated terms, amounts in paisa */
  terms?: PackageTerms;
};

export type Review = {
  id: string;
  vendor_id: string;
  couple_name: string;
  rating: number;
  body: string;
  body_lang: Locale;
  /** ISO AD date */
  created_at: string;
  vendor_reply: string | null;
};

export type Availability = {
  vendor_id: string;
  /** ISO AD date YYYY-MM-DD */
  date: string;
  slot: Slot;
  status: AvailabilityStatus;
};

export type LaganDate = { date: string; note_en: string; note_ne: string };

export type VendorCard = Vendor & {
  distance_km?: number;
};

export type VendorDetail = {
  vendor: Vendor;
  packages: Package[];
  reviews: Review[];
  availability: Availability[];
};

export type SortKey = "recommended" | "price_asc" | "price_desc" | "rating" | "distance" | "response";

export type SearchFilters = {
  q?: string;
  category?: string;
  city?: string;
  /** ISO AD date */
  date?: string;
  /** NPR, whole rupees */
  min?: number;
  max?: number;
  guests?: number;
  faith?: Faith;
  rating?: number;
  verified?: boolean;
  near?: { lat: number; lng: number };
  sort: SortKey;
  page: number;
};

export type SearchResult = {
  featured: VendorCard[];
  results: VendorCard[];
  total: number;
  page: number;
  pageSize: number;
};

/* ---------- wedding invitations ---------- */

/**
 * Invitation designs. Each one lives in src/components/invite/designs/. Keep this list in step with
 * the `invitations_design_check` constraint (the latest supabase/migrations/*_invitation_designs.sql);
 * designs/meta.test.ts fails if they drift apart.
 */
export const INVITE_DESIGNS = [
  "dhoka", "envelope", "himal", "diyo", "kamal", "mandala", "mehendi",
  "gulabi", "phuldwar", "durbar", "jaimala", "bagaincha", "resham", "agni",
  "saptapadi", "sindoor", "saubhagya", "shree", "rajmahal",
] as const;
export type InviteDesign = (typeof INVITE_DESIGNS)[number];

export function isInviteDesign(value: string | null | undefined): value is InviteDesign {
  return (INVITE_DESIGNS as readonly string[]).includes(value ?? "");
}

/** Narrows a stored value to a known design, so a row written by a newer version still renders. */
export function resolveDesign(value: string | null | undefined): InviteDesign {
  return isInviteDesign(value) ? value : "dhoka";
}

export type InviteCeremony = {
  /** key into the `ceremonies` dictionary: mehendi, haldi, janti, wedding, reception… */
  key: string;
  /** optional cultural ceremony display title overriding the dictionary lookup */
  title_en?: string;
  title_ne?: string;
  title_hi?: string;
  /** ISO AD date */
  date: string;
  /** 24h "HH:MM", Nepal time */
  time: string;
  venue_en: string;
  venue_ne: string;
  venue_hi?: string;
  address_en: string;
  address_ne: string;
  address_hi?: string;
  lat: number;
  lng: number;
  /** optional link to the venue's Lagan profile */
  vendor_slug?: string;
  /** 24h "HH:MM", Nepal time: when it ends */
  end_time?: string;
  /** one line about the occasion */
  note_en?: string;
  note_ne?: string;
  note_hi?: string;
  /** primary ritual highlight */
  ritual_en?: string;
  ritual_ne?: string;
  ritual_hi?: string;
  /** feast / hospitality highlight */
  menu_en?: string;
  menu_ne?: string;
  menu_hi?: string;
  /** optional ceremony frame photo for alternating editorial spreads */
  photo?: string;
  photo_focus?: string;
  /** practical guest arrangement details for this ceremony */
  valet_en?: string;
  valet_ne?: string;
  valet_hi?: string;
  music_en?: string;
  music_ne?: string;
  music_hi?: string;
  seating_en?: string;
  seating_ne?: string;
  seating_hi?: string;
  /** what to wear, and colour swatches (hex) to show beside it */
  dress_en?: string;
  dress_ne?: string;
  dress_hi?: string;
  dress_colors?: string[];
  /** the run of the day */
  schedule?: InviteScheduleItem[];
};

export type InviteScheduleItem = { /** 24h "HH:MM" */ time: string; en: string; ne: string; hi?: string };

/** A photo in the memories gallery. Credits are required for CC BY and CC BY-SA photos. */
export type InviteMemory = {
  src: string;
  /** CSS object-position, to keep the subject in frame when the photo is cropped */
  focus?: string;
  year: string;
  caption_en: string;
  caption_ne: string;
  caption_hi?: string;
  /** where it was taken, and a sentence or two about it (shown under the row and in the lightbox) */
  place_en?: string;
  place_ne?: string;
  place_hi?: string;
  story_en?: string;
  story_ne?: string;
  story_hi?: string;
  credit?: { author: string; licence: string; url: string };
};

export type InviteVideo = {
  src: string;
  webm?: string;
  poster?: string;
  title_en?: string;
  title_ne?: string;
  title_hi?: string;
  caption_en?: string;
  caption_ne?: string;
  caption_hi?: string;
};

export type InviteStay = { name_en: string; name_ne: string; name_hi?: string; note_en: string; note_ne: string; note_hi?: string; lat?: number; lng?: number };
export type InviteContact = { name_en: string; name_ne: string; name_hi?: string; role_en: string; role_ne: string; role_hi?: string; phone: string };
/** Getting there, where to stay, and who to ask. */
export type InviteTravel = { how_en: string; how_ne: string; how_hi?: string; stays: InviteStay[]; contacts: InviteContact[] };

export type InviteStoryChapter = {
  year: string;
  title_en?: string;
  title_ne?: string;
  title_hi?: string;
  story_en: string;
  story_ne: string;
  story_hi?: string;
  src?: string;
  focus?: string;
};

export type InviteElder = {
  role_en: string;
  role_ne: string;
  role_hi?: string;
  name_en: string;
  name_ne: string;
  name_hi?: string;
};

export type InviteVow = {
  title_en: string;
  title_ne: string;
  title_hi?: string;
  text_en: string;
  text_ne: string;
  text_hi?: string;
};

export type InviteSectionsConfig = {
  showPatra?: boolean;
  showCouplePair?: boolean;
  showStory?: boolean;
  showDateSection?: boolean;
  showSaptapadi?: boolean;
  showCeremonies?: boolean;
  showMemories?: boolean;
  showVideo?: boolean;
  showTravel?: boolean;
  showRsvp?: boolean;
  showPhotoWall?: boolean;
  showGiftNote?: boolean;
  showMusic?: boolean;
};

export type InviteArrangement = {
  icon: "parking" | "accessible" | "music" | "dining" | "wardrobe" | "gift";
  title_en: string;
  title_ne: string;
  title_hi?: string;
  detail_en: string;
  detail_ne: string;
  detail_hi?: string;
};

/** Public invitation fields. The host link key is stored separately and never sent to browsers. */
export type Invitation = {
  id: string;
  slug: string;
  design: InviteDesign;
  partner_one_en: string;
  partner_one_ne: string;
  partner_one_hi?: string;
  partner_two_en: string;
  partner_two_ne: string;
  partner_two_hi?: string;
  /** optional detailed family & residence info for the Bride & Groom showcase card */
  partner_one_full_en?: string;
  partner_one_full_ne?: string;
  partner_one_full_hi?: string;
  partner_one_parents_en?: string;
  partner_one_parents_ne?: string;
  partner_one_parents_hi?: string;
  partner_one_home_en?: string;
  partner_one_home_ne?: string;
  partner_one_home_hi?: string;
  partner_two_full_en?: string;
  partner_two_full_ne?: string;
  partner_two_full_hi?: string;
  partner_two_parents_en?: string;
  partner_two_parents_ne?: string;
  partner_two_parents_hi?: string;
  partner_two_home_en?: string;
  partner_two_home_ne?: string;
  partner_two_home_hi?: string;
  /** who is inviting, e.g. "The Sharma and Adhikari families" */
  hosts_en: string;
  hosts_ne: string;
  hosts_hi?: string;
  message_en: string;
  message_ne: string;
  message_hi?: string;
  ceremonies: InviteCeremony[];
  /** the ceremony whose date sits under the scratch foil */
  main_ceremony: string;
  /** ISO AD date; replies close after this day */
  rsvp_by: string;
  /** optional: photos from the couple's story, video, travel, story timeline, vows, elders, notes & section toggles */
  memories?: InviteMemory[];
  video?: InviteVideo;
  travel?: InviteTravel;
  story?: InviteStoryChapter[];
  saptapadi?: InviteVow[];
  bride_elders?: InviteElder[];
  groom_elders?: InviteElder[];
  closing_note_en?: string;
  closing_note_ne?: string;
  closing_note_hi?: string;
  hashtag?: string;
  shloka?: string;
  hero_photo?: string;
  muhurta_en?: string;
  muhurta_ne?: string;
  muhurta_hi?: string;
  dress_theme_en?: string;
  dress_theme_ne?: string;
  dress_theme_hi?: string;
  hospitality_en?: string;
  hospitality_ne?: string;
  hospitality_hi?: string;
  arrangements?: InviteArrangement[];
  sections?: InviteSectionsConfig;
};

export type Rsvp = {
  id: string;
  invitation_id: string;
  guest_name: string;
  phone: string;
  attending: boolean;
  /** people coming, including the guest; 0 when declining */
  guests: number;
  ceremonies: string[];
  message: string;
  /** ISO timestamp */
  created_at: string;
};
