/**
 * Seed data for local development. Used two ways:
 *  - the app reads it directly when no Supabase env vars are set (src/lib/repo/local.ts)
 *  - scripts/gen-seed-sql.ts turns it into supabase/seed.sql
 * Keep this file free of runtime imports so Node can run the generator script directly.
 * All businesses, people and reviews here are fictional.
 */
import type {
  Availability, AvailabilityStatus, Category, City, Faith, LaganDate, Package, PriceType, Review, Tier, Vendor,
} from "../lib/types";

export const categories: Category[] = [
  {
    slug: "venues", name_en: "Venue", name_ne: "भेन्यु", plural_en: "Venues", plural_ne: "भेन्युहरू",
    icon: "arch", sort_order: 1, price_unit: "from",
    attributes: [
      { key: "capacity", label_en: "Guest capacity", label_ne: "पाहुना क्षमता", type: "number" },
      { key: "parking", label_en: "Parking", label_ne: "पार्किङ", type: "boolean" },
      { key: "outdoor", label_en: "Outdoor lawn", label_ne: "बाहिरी बगैंचा", type: "boolean" },
      { key: "in_house_catering", label_en: "In-house catering", label_ne: "आफ्नै क्याटरिङ", type: "boolean" },
    ],
  },
  {
    slug: "photographers", name_en: "Photographer", name_ne: "फोटोग्राफर", plural_en: "Photographers", plural_ne: "फोटोग्राफरहरू",
    icon: "aperture", sort_order: 2, price_unit: "from",
    attributes: [
      { key: "drone", label_en: "Drone shots", label_ne: "ड्रोन फोटो", type: "boolean" },
      { key: "same_day_edit", label_en: "Same-day edit video", label_ne: "उही दिन भिडियो सम्पादन", type: "boolean" },
      { key: "team_size", label_en: "Team size", label_ne: "टोली संख्या", type: "number" },
    ],
  },
  {
    slug: "caterers", name_en: "Caterer", name_ne: "क्याटरर", plural_en: "Caterers", plural_ne: "क्याटररहरू",
    icon: "thali", sort_order: 3, price_unit: "per_plate",
    attributes: [
      { key: "min_plates", label_en: "Minimum plates", label_ne: "न्यूनतम प्लेट", type: "number" },
      { key: "veg_only", label_en: "Vegetarian only", label_ne: "शाकाहारी मात्र", type: "boolean" },
      { key: "halal", label_en: "Halal", label_ne: "हलाल", type: "boolean" },
    ],
  },
  {
    slug: "decorators", name_en: "Decorator", name_ne: "सजावटकर्ता", plural_en: "Decorators", plural_ne: "सजावटकर्ताहरू",
    icon: "garland", sort_order: 4, price_unit: "from",
    attributes: [
      { key: "fresh_flowers", label_en: "Fresh flowers", label_ne: "ताजा फूल", type: "boolean" },
      { key: "mandap", label_en: "Mandap setup", label_ne: "मण्डप सजावट", type: "boolean" },
    ],
  },
  {
    slug: "makeup-artists", name_en: "Makeup artist", name_ne: "मेकअप आर्टिस्ट", plural_en: "Makeup artists", plural_ne: "मेकअप आर्टिस्टहरू",
    icon: "lotus", sort_order: 5, price_unit: "from",
    attributes: [
      { key: "home_visit", label_en: "Home visit", label_ne: "घरमै सेवा", type: "boolean" },
      { key: "airbrush", label_en: "Airbrush", label_ne: "एयरब्रस", type: "boolean" },
    ],
  },
  {
    slug: "mehendi-artists", name_en: "Mehendi artist", name_ne: "मेहेन्दी आर्टिस्ट", plural_en: "Mehendi artists", plural_ne: "मेहेन्दी आर्टिस्टहरू",
    icon: "paisley", sort_order: 6, price_unit: "from",
    attributes: [
      { key: "organic_henna", label_en: "Organic henna", label_ne: "प्राकृतिक मेहेन्दी", type: "boolean" },
      { key: "guest_artists", label_en: "Artists for guests", label_ne: "पाहुनाका लागि कलाकार", type: "number" },
    ],
  },
  {
    slug: "bands", name_en: "Panche baja & band", name_ne: "पञ्चे बाजा र ब्यान्ड", plural_en: "Panche baja & bands", plural_ne: "पञ्चे बाजा र ब्यान्डहरू",
    icon: "drum", sort_order: 7, price_unit: "from",
    attributes: [
      { key: "members", label_en: "Members", label_ne: "सदस्य संख्या", type: "number" },
      { key: "janti_procession", label_en: "Janti procession", label_ne: "जन्ती जुलुस", type: "boolean" },
    ],
  },
  {
    slug: "officiants", name_en: "Pandit & officiant", name_ne: "पण्डित र पुरोहित", plural_en: "Pandits & officiants", plural_ne: "पण्डित र पुरोहितहरू",
    icon: "diyo", sort_order: 8, price_unit: "from",
    attributes: [
      { key: "samagri_included", label_en: "Puja samagri included", label_ne: "पूजा सामग्री समावेश", type: "boolean" },
      { key: "saait_consultation", label_en: "Saait consultation", label_ne: "साइत परामर्श", type: "boolean" },
    ],
  },
  {
    slug: "planners", name_en: "Wedding planner", name_ne: "विवाह योजनाकार", plural_en: "Wedding planners", plural_ne: "विवाह योजनाकारहरू",
    icon: "knot", sort_order: 9, price_unit: "from",
    attributes: [
      { key: "full_planning", label_en: "Full planning", label_ne: "पूर्ण योजना", type: "boolean" },
      { key: "destination", label_en: "Destination weddings", label_ne: "डेस्टिनेसन विवाह", type: "boolean" },
    ],
  },
];

export const cities: City[] = [
  { slug: "kathmandu", name_en: "Kathmandu", name_ne: "काठमाडौं", province: "Bagmati", lat: 27.7172, lng: 85.324 },
  { slug: "lalitpur", name_en: "Lalitpur", name_ne: "ललितपुर", province: "Bagmati", lat: 27.6644, lng: 85.3188 },
  { slug: "bhaktapur", name_en: "Bhaktapur", name_ne: "भक्तपुर", province: "Bagmati", lat: 27.671, lng: 85.4298 },
  { slug: "pokhara", name_en: "Pokhara", name_ne: "पोखरा", province: "Gandaki", lat: 28.2096, lng: 83.9856 },
  { slug: "chitwan", name_en: "Chitwan", name_ne: "चितवन", province: "Bagmati", lat: 27.6833, lng: 84.4333 },
  { slug: "biratnagar", name_en: "Biratnagar", name_ne: "विराटनगर", province: "Koshi", lat: 26.4525, lng: 87.2718 },
];

const ALL_FAITHS: Faith[] = ["hindu", "buddhist", "kirat", "christian", "muslim", "neutral"];
const NEARBY: Record<string, string[]> = {
  kathmandu: ["kathmandu", "lalitpur", "bhaktapur"],
  lalitpur: ["lalitpur", "kathmandu", "bhaktapur"],
  bhaktapur: ["bhaktapur", "kathmandu", "lalitpur"],
  pokhara: ["pokhara"],
  chitwan: ["chitwan"],
  biratnagar: ["biratnagar"],
};

type Row = [
  slug: string, en: string, ne: string, category: string, city: string,
  fromNpr: number, toNpr: number, tier: Tier, verified: boolean,
  rating: number, count: number, responseHrs: number,
  attrs: Record<string, number | boolean>, faiths?: Faith[],
];

const rows: Row[] = [
  ["sundar-dhara-banquet", "Sundar Dhara Banquet", "सुन्दर धारा ब्याङ्क्वेट", "venues", "kathmandu", 350000, 1200000, "featured", true, 4.7, 128, 3, { capacity: 800, parking: true, outdoor: false, in_house_catering: true }],
  ["himali-garden-palace", "Himali Garden Palace", "हिमाली गार्डेन प्यालेस", "venues", "lalitpur", 250000, 900000, "verified", true, 4.5, 86, 6, { capacity: 600, parking: true, outdoor: true, in_house_catering: true }],
  ["lakeside-mandap", "Lakeside Mandap", "लेकसाइड मण्डप", "venues", "pokhara", 200000, 700000, "featured", true, 4.8, 64, 4, { capacity: 400, parking: true, outdoor: true, in_house_catering: false }],
  ["malla-courtyard", "Malla Courtyard", "मल्ल चोक", "venues", "bhaktapur", 150000, 500000, "verified", true, 4.6, 41, 8, { capacity: 300, parking: false, outdoor: true, in_house_catering: false }],
  ["narayani-party-palace", "Narayani Party Palace", "नारायणी पार्टी प्यालेस", "venues", "chitwan", 120000, 450000, "free", false, 4.2, 19, 12, { capacity: 500, parking: true, outdoor: false, in_house_catering: true }],
  ["koshi-convention-hall", "Koshi Convention Hall", "कोशी कन्भेन्सन हल", "venues", "biratnagar", 180000, 650000, "verified", true, 4.4, 33, 5, { capacity: 1000, parking: true, outdoor: false, in_house_catering: true }],
  ["bagmati-riverside-resort", "Bagmati Riverside Resort", "बागमती रिभरसाइड रिसोर्ट", "venues", "kathmandu", 400000, 1500000, "verified", true, 4.6, 72, 4, { capacity: 700, parking: true, outdoor: true, in_house_catering: true }],
  ["phewa-terrace", "Phewa Terrace", "फेवा टेरेस", "venues", "pokhara", 90000, 300000, "free", false, 4.0, 11, 18, { capacity: 150, parking: false, outdoor: true, in_house_catering: false }],

  ["aankha-studio", "Aankha Studio", "आँखा स्टुडियो", "photographers", "kathmandu", 80000, 300000, "featured", true, 4.9, 154, 2, { drone: true, same_day_edit: true, team_size: 6 }],
  ["pal-pal-films", "Pal Pal Films", "पल पल फिल्म्स", "photographers", "lalitpur", 60000, 220000, "verified", true, 4.7, 98, 3, { drone: true, same_day_edit: false, team_size: 4 }],
  ["phulbari-photography", "Phulbari Photography", "फूलबारी फोटोग्राफी", "photographers", "pokhara", 50000, 180000, "verified", true, 4.6, 57, 5, { drone: true, same_day_edit: false, team_size: 3 }],
  ["tihar-light-pictures", "Tihar Light Pictures", "तिहार लाइट पिक्चर्स", "photographers", "chitwan", 35000, 120000, "free", false, 4.3, 22, 10, { drone: false, same_day_edit: false, team_size: 2 }],
  ["sagarmatha-frames", "Sagarmatha Frames", "सगरमाथा फ्रेम्स", "photographers", "biratnagar", 40000, 150000, "verified", true, 4.5, 31, 6, { drone: true, same_day_edit: false, team_size: 3 }],
  ["kathmandu-candid", "Kathmandu Candid", "काठमाडौं क्यान्डिड", "photographers", "kathmandu", 45000, 160000, "free", false, 4.1, 14, 20, { drone: false, same_day_edit: true, team_size: 2 }],

  ["newa-bhoj-caterers", "Newa Bhoj Caterers", "नेवा भोज क्याटरर्स", "caterers", "bhaktapur", 900, 2200, "verified", true, 4.8, 76, 4, { min_plates: 150, veg_only: false, halal: false }],
  ["annapurna-kitchen", "Annapurna Kitchen", "अन्नपूर्ण किचन", "caterers", "kathmandu", 1100, 3000, "featured", true, 4.6, 112, 3, { min_plates: 200, veg_only: false, halal: false }],
  ["thakali-thali-catering", "Thakali Thali Catering", "थकाली थाली क्याटरिङ", "caterers", "pokhara", 800, 1800, "verified", true, 4.7, 45, 5, { min_plates: 100, veg_only: false, halal: false }],
  ["terai-swad", "Terai Swad", "तराई स्वाद", "caterers", "biratnagar", 700, 1600, "free", false, 4.2, 17, 9, { min_plates: 100, veg_only: true, halal: false }],
  ["dastarkhan-halal-catering", "Dastarkhan Halal Catering", "दस्तरखान हलाल क्याटरिङ", "caterers", "kathmandu", 950, 2400, "verified", true, 4.5, 28, 6, { min_plates: 120, veg_only: false, halal: true }, ["muslim", "neutral", "christian"]],

  ["sayapatri-decor", "Sayapatri Decor", "सयपत्री डेकोर", "decorators", "kathmandu", 75000, 500000, "featured", true, 4.7, 90, 3, { fresh_flowers: true, mandap: true }],
  ["mandap-and-more", "Mandap & More", "मण्डप एन्ड मोर", "decorators", "lalitpur", 50000, 350000, "verified", true, 4.5, 52, 5, { fresh_flowers: true, mandap: true }],
  ["laligurans-events-decor", "Laligurans Events Decor", "लालीगुराँस इभेन्ट्स डेकोर", "decorators", "pokhara", 40000, 250000, "free", false, 4.3, 18, 12, { fresh_flowers: false, mandap: true }],
  ["chitwan-tent-house", "Chitwan Tent House", "चितवन टेन्ट हाउस", "decorators", "chitwan", 30000, 200000, "verified", true, 4.4, 26, 7, { fresh_flowers: false, mandap: true }],

  ["sringar-by-anju", "Sringar by Anju", "शृङ्गार बाइ अन्जु", "makeup-artists", "kathmandu", 25000, 80000, "featured", true, 4.9, 140, 2, { home_visit: true, airbrush: true }],
  ["dulahi-glam-studio", "Dulahi Glam Studio", "दुलही ग्ल्याम स्टुडियो", "makeup-artists", "lalitpur", 20000, 60000, "verified", true, 4.6, 67, 4, { home_visit: true, airbrush: false }],
  ["pokhara-bridal-lounge", "Pokhara Bridal Lounge", "पोखरा ब्राइडल लाउन्ज", "makeup-artists", "pokhara", 15000, 50000, "verified", true, 4.5, 38, 5, { home_visit: false, airbrush: true }],
  ["glow-and-go-makeup", "Glow & Go Makeup", "ग्लो एन्ड गो मेकअप", "makeup-artists", "biratnagar", 12000, 40000, "free", false, 4.2, 15, 10, { home_visit: true, airbrush: false }],
  ["rangoli-beauty-parlour", "Rangoli Beauty Parlour", "रङ्गोली ब्युटी पार्लर", "makeup-artists", "chitwan", 10000, 35000, "free", false, 4.0, 9, 14, { home_visit: false, airbrush: false }],

  ["mehendi-by-sita", "Mehendi by Sita", "मेहेन्दी बाइ सीता", "mehendi-artists", "kathmandu", 8000, 30000, "verified", true, 4.8, 81, 3, { organic_henna: true, guest_artists: 4 }],
  ["henna-house-pokhara", "Henna House", "हेना हाउस", "mehendi-artists", "pokhara", 6000, 20000, "free", false, 4.4, 21, 8, { organic_henna: true, guest_artists: 2 }],
  ["lalitpur-mehendi-art", "Lalitpur Mehendi Art", "ललितपुर मेहेन्दी आर्ट", "mehendi-artists", "lalitpur", 7000, 25000, "verified", true, 4.6, 34, 5, { organic_henna: false, guest_artists: 3 }],

  ["shree-panche-baja-samuha", "Shree Panche Baja Samuha", "श्री पञ्चे बाजा समूह", "bands", "bhaktapur", 25000, 70000, "verified", true, 4.7, 49, 6, { members: 9, janti_procession: true }],
  ["dhime-dhun", "Dhime Dhun", "धिमे धुन", "bands", "kathmandu", 20000, 60000, "free", false, 4.4, 16, 12, { members: 7, janti_procession: true }],
  ["royal-brass-band", "Royal Brass Band", "रोयल ब्रास ब्यान्ड", "bands", "kathmandu", 35000, 120000, "featured", true, 4.6, 58, 4, { members: 14, janti_procession: true }],
  ["gandaki-panche-baja", "Gandaki Panche Baja", "गण्डकी पञ्चे बाजा", "bands", "pokhara", 18000, 50000, "verified", true, 4.5, 23, 7, { members: 9, janti_procession: true }],

  ["pandit-hari-prasad-sharma", "Pt. Hari Prasad Sharma", "पं. हरिप्रसाद शर्मा", "officiants", "kathmandu", 11000, 51000, "verified", true, 4.9, 63, 2, { samagri_included: true, saait_consultation: true }, ["hindu"]],
  ["lama-tashi-ritual-services", "Lama Tashi Ritual Services", "लामा टासी अनुष्ठान सेवा", "officiants", "kathmandu", 15000, 45000, "verified", true, 4.8, 22, 6, { samagri_included: true, saait_consultation: true }, ["buddhist"]],
  ["pandit-ramesh-adhikari", "Pt. Ramesh Adhikari", "पं. रमेश अधिकारी", "officiants", "chitwan", 7000, 31000, "free", false, 4.6, 12, 8, { samagri_included: false, saait_consultation: true }, ["hindu"]],
  ["kirat-phedangma-sewa", "Kirat Phedangma Sewa", "किरात फेदाङ्मा सेवा", "officiants", "biratnagar", 10000, 35000, "verified", true, 4.7, 14, 9, { samagri_included: true, saait_consultation: false }, ["kirat"]],

  ["shubha-lagan-planners", "Shubha Lagan Planners", "शुभ लगन प्लानर्स", "planners", "kathmandu", 150000, 1000000, "featured", true, 4.8, 47, 2, { full_planning: true, destination: true }],
  ["biha-sathi-events", "Biha Sathi Events", "बिहा साथी इभेन्ट्स", "planners", "pokhara", 80000, 500000, "verified", true, 4.5, 19, 5, { full_planning: true, destination: true }],
];

/* ---------- deterministic helpers (no randomness: same seed every run) ---------- */

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seedUuid(kind: number, n: number): string {
  return `00000000-0000-4000-8${String(kind).padStart(3, "0")}-${String(n).padStart(12, "0")}`;
}

function isoAdd(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
}

/* ---------- descriptions ---------- */

const DESC: Record<string, (en: string, ne: string, cityEn: string, cityNe: string) => [string, string]> = {
  venues: (en, ne, c, cn) => [
    `${en} is a wedding venue in ${c} with space for the wedding, reception and family functions. We help you plan the hall layout, stage and dining for your guest count.`,
    `${ne} ${cn}मा रहेको विवाह भेन्यु हो, जहाँ विवाह, रिसेप्सन र पारिवारिक कार्यक्रमका लागि ठाउँ छ। पाहुना संख्या अनुसार हल, स्टेज र भोजको व्यवस्था मिलाउन हामी सहयोग गर्छौं।`,
  ],
  photographers: (en, ne, c, cn) => [
    `${en} photographs and films weddings in ${c} and beyond — from Mehendi and Haldi to Janti and the reception. Candid moments, family portraits and a cinematic highlight film.`,
    `${ne} ले ${cn} र वरपर मेहेन्दी, हल्दी, जन्ती देखि रिसेप्सनसम्म विवाहको फोटो र भिडियो खिच्छ। स्वाभाविक पल, पारिवारिक तस्बिर र सिनेम्याटिक हाइलाइट फिल्म।`,
  ],
  caterers: (en, ne, c, cn) => [
    `${en} caters weddings and bhoj in ${c}, with traditional and modern menus, live counters and trained serving staff. Tasting sessions available before booking.`,
    `${ne} ले ${cn}मा विवाह र भोजका लागि परम्परागत तथा आधुनिक मेनु, लाइभ काउन्टर र तालिम प्राप्त कर्मचारीसहित क्याटरिङ सेवा दिन्छ। बुकिङअघि स्वाद परीक्षण गर्न सकिन्छ।`,
  ],
  decorators: (en, ne, c, cn) => [
    `${en} designs mandap, stage, entrance and table decor for weddings in ${c}, using marigold, fresh flowers, fabric and lights.`,
    `${ne} ले ${cn}मा विवाहका लागि सयपत्री, ताजा फूल, कपडा र बत्तीले मण्डप, स्टेज, प्रवेशद्वार र टेबल सजावट गर्छ।`,
  ],
  "makeup-artists": (en, ne, c, cn) => [
    `${en} offers bridal and family makeup in ${c}, with hairstyling, draping and a trial session before the big day.`,
    `${ne} ले ${cn}मा दुलही र परिवारका लागि मेकअप, कपाल सजावट र साडी/लेहेंगा लगाइदिने सेवा दिन्छ। विवाहअघि ट्रायल सेसन पनि उपलब्ध छ।`,
  ],
  "mehendi-artists": (en, ne, c, cn) => [
    `${en} creates bridal mehendi in ${c} — traditional, Arabic and portrait designs — plus quick designs for guests at your Mehendi night.`,
    `${ne} ले ${cn}मा परम्परागत, अरबी र पोर्ट्रेट डिजाइनसहित दुलहीको मेहेन्दी, र मेहेन्दी रातमा पाहुनाका लागि छिटो डिजाइन बनाउँछ।`,
  ],
  bands: (en, ne, c, cn) => [
    `${en} plays for Janti processions, swayambar and receptions in ${c}, with traditional instruments and a repertoire of wedding songs.`,
    `${ne} ले ${cn}मा जन्ती जुलुस, स्वयम्बर र रिसेप्सनमा परम्परागत बाजा र विवाहका गीतहरू बजाउँछ।`,
  ],
  officiants: (en, ne, c, cn) => [
    `${en} conducts wedding rituals in ${c} and nearby, explains each step to the families, and can advise on dates and timings.`,
    `${ne} ले ${cn} र वरपर विवाहका विधि सम्पन्न गराउँछ, हरेक चरण परिवारलाई बुझाउँछ, र मिति तथा समयबारे सल्लाह दिन्छ।`,
  ],
  planners: (en, ne, c, cn) => [
    `${en} plans weddings end to end from ${c}: budget, vendor shortlist, day-of coordination and guest logistics, so the family can enjoy the ceremonies.`,
    `${ne} ले ${cn}बाट बजेट, भेन्डर छनोट, विवाहको दिनको समन्वय र पाहुनाको व्यवस्थासहित सम्पूर्ण विवाह योजना गर्छ, ताकि परिवारले उत्सवको आनन्द लिन सकोस्।`,
  ],
};

const CEREMONIES_BY_CAT: Record<string, string[]> = {
  venues: ["wedding", "reception", "mehendi", "engagement"],
  photographers: ["mehendi", "haldi", "janti", "wedding", "reception"],
  caterers: ["wedding", "reception", "engagement"],
  decorators: ["mehendi", "haldi", "wedding", "reception"],
  "makeup-artists": ["engagement", "wedding", "reception"],
  "mehendi-artists": ["mehendi"],
  bands: ["janti", "wedding"],
  officiants: ["wedding", "engagement", "bratabandha"],
  planners: ["mehendi", "haldi", "janti", "wedding", "reception"],
};

const CITY_COORD = Object.fromEntries(cities.map((c) => [c.slug, c]));

export const vendors: Vendor[] = rows.map((r, i) => {
  const [slug, en, ne, cat, city, fromNpr, toNpr, tier, verified, rating, count, resp, attrs, faiths] = r;
  const c = CITY_COORD[city];
  const h = hash(slug);
  const [descEn, descNe] = DESC[cat](en, ne, c.name_en, c.name_ne);
  const priceType: PriceType = cat === "caterers" ? "per_plate" : "from";
  return {
    id: seedUuid(1, i + 1),
    slug,
    business_name_en: en,
    business_name_ne: ne,
    category_slugs: [cat],
    city_slug: city,
    address_en: `Ward ${(h % 30) + 1}, ${c.name_en}`,
    address_ne: `वडा नं. ${toNe((h % 30) + 1)}, ${c.name_ne}`,
    // spread vendors around the city centre so the map isn't one pin
    lat: +(c.lat + (((h >> 3) % 100) - 50) / 2500).toFixed(5),
    lng: +(c.lng + (((h >> 10) % 100) - 50) / 2500).toFixed(5),
    service_area_city_slugs: cat === "planners" || cat === "photographers" ? cities.map((x) => x.slug) : NEARBY[city],
    description_en: descEn,
    description_ne: descNe,
    faiths_served: faiths ?? ALL_FAITHS,
    ceremonies_served: CEREMONIES_BY_CAT[cat],
    languages: city === "biratnagar" ? ["ne", "en", "mai"] : city === "bhaktapur" || city === "lalitpur" ? ["ne", "en", "new"] : ["ne", "en"],
    price_from: fromNpr * 100,
    price_to: toNpr * 100,
    price_type: priceType,
    attributes: attrs,
    tier,
    verification_status: verified ? "verified" : tier === "free" && h % 3 === 0 ? "pending" : "unverified",
    rating_avg: rating,
    rating_count: count,
    response_time_hours: resp,
    media_count: tier === "free" ? 4 : tier === "verified" ? 8 : 12,
  };
});

function toNe(n: number): string {
  return String(n).replace(/[0-9]/g, (d) => "०१२३४५६७८९"[+d]);
}

/* ---------- packages ---------- */

const PKG_NAMES: [string, string][] = [["Basic", "आधारभूत"], ["Classic", "क्लासिक"], ["Grand", "भव्य"]];
const INCLUSIONS: Record<string, [string, string][][]> = {
  venues: [
    [["Hall for 6 hours", "६ घण्टाका लागि हल"], ["Stage and basic lighting", "स्टेज र साधारण बत्ती"], ["Parking", "पार्किङ"]],
    [["Hall for 10 hours", "१० घण्टाका लागि हल"], ["Stage decor", "स्टेज सजावट"], ["Bridal room", "दुलही कोठा"], ["Sound system", "साउन्ड सिस्टम"]],
    [["Full day, hall + lawn", "पूरा दिन, हल + बगैंचा"], ["Premium decor", "विशेष सजावट"], ["Two bridal rooms", "दुई दुलही कोठा"], ["Generator backup", "जेनेरेटर ब्याकअप"]],
  ],
  photographers: [
    [["1 photographer, 1 day", "१ फोटोग्राफर, १ दिन"], ["300 edited photos", "३०० सम्पादित फोटो"]],
    [["2 photographers + 1 videographer", "२ फोटोग्राफर + १ भिडियोग्राफर"], ["600 edited photos", "६०० सम्पादित फोटो"], ["5-minute highlight film", "५ मिनेटको हाइलाइट फिल्म"]],
    [["Full team, all ceremonies", "पूरा टोली, सबै समारोह"], ["Drone coverage", "ड्रोन कभरेज"], ["Printed album", "छापिएको एल्बम"], ["Full-length film", "पूर्ण लम्बाइको फिल्म"]],
  ],
  caterers: [
    [["Dal-bhat-tarkari set", "दाल-भात-तरकारी सेट"], ["2 sweets", "२ मिठाई"], ["Serving staff", "सेवा कर्मचारी"]],
    [["Veg + non-veg mains", "शाकाहारी + मांसाहारी मुख्य परिकार"], ["Live chatpate counter", "लाइभ चटपटे काउन्टर"], ["3 desserts", "३ मिठाई"]],
    [["Newari/Thakali specials", "नेवारी/थकाली विशेष परिकार"], ["4 live counters", "४ लाइभ काउन्टर"], ["Welcome drinks", "स्वागत पेय"], ["Premium crockery", "विशेष भाँडाकुँडा"]],
  ],
  default: [
    [["Core service", "मुख्य सेवा"], ["One ceremony", "एक समारोह"]],
    [["Core service", "मुख्य सेवा"], ["Two ceremonies", "दुई समारोह"], ["Trial / consultation", "ट्रायल / परामर्श"]],
    [["All ceremonies", "सबै समारोह"], ["Senior lead on the day", "विवाहको दिन वरिष्ठ प्रमुख"], ["Priority booking", "प्राथमिकता बुकिङ"]],
  ],
};

export const packages: Package[] = vendors.flatMap((v, vi) => {
  const cat = v.category_slugs[0];
  const sets = INCLUSIONS[cat] ?? INCLUSIONS.default;
  const n = v.tier === "free" ? 1 : 3;
  return Array.from({ length: n }, (_, k) => {
    const t = n === 1 ? 0 : k / (n - 1);
    const raw = v.price_from + (v.price_to - v.price_from) * (n === 1 ? 0 : t * 0.85);
    const price = Math.round(raw / 100 / 500) * 500 * 100 || v.price_from;
    const isVenue = cat === "venues";
    const isCaterer = cat === "caterers";
    return {
      id: seedUuid(2, vi * 10 + k + 1),
      vendor_id: v.id,
      name_en: PKG_NAMES[k][0],
      name_ne: PKG_NAMES[k][1],
      price: isCaterer ? Math.round(raw / 100 / 50) * 50 * 100 : price,
      price_type: isCaterer ? "per_plate" : k === 0 ? "from" : "fixed",
      inclusions_en: sets[k].map((x) => x[0]),
      inclusions_ne: sets[k].map((x) => x[1]),
      min_guests: isVenue || isCaterer ? [100, 250, 400][k] : null,
      max_guests: isVenue ? Math.min([250, 450, 1000][k], Number(v.attributes.capacity) || 1000) : null,
      advance_percent: isVenue ? 30 : 20,
    } satisfies Package;
  });
});

/* ---------- reviews ---------- */

const REVIEW_POOL: { body: string; lang: "en" | "ne"; rating: number }[] = [
  { body: "Very professional and on time for every ceremony. Our families were happy.", lang: "en", rating: 5 },
  { body: "सबै कुरा समयमै र राम्रोसँग भयो। परिवार सबै खुसी भए।", lang: "ne", rating: 5 },
  { body: "Good value for the price. Communication could be faster during the busy season.", lang: "en", rating: 4 },
  { body: "पाहुनाहरूले धेरै तारिफ गरे। फेरि पनि यिनैलाई नै बोलाउँछौं।", lang: "ne", rating: 5 },
  { body: "They understood exactly what we wanted for the Janti day. Highly recommended.", lang: "en", rating: 5 },
  { body: "सेवा राम्रो थियो, तर अन्तिम दिन अलि ढिलो भयो।", lang: "ne", rating: 4 },
  { body: "Helped us stay inside our budget without cutting corners.", lang: "en", rating: 4 },
  { body: "Friendly team, flexible with last-minute changes from both families.", lang: "en", rating: 5 },
];
const COUPLES = ["Aarati & Bikash", "सुनिता र रमेश", "Pooja & Sujan", "प्रतिभा र अनिल", "Riya & Kiran", "Sabina & Dipesh", "मनिषा र सन्जय", "Anjali & Roshan"];
const REPLIES: [string, "en" | "ne"][] = [["Thank you! It was an honour to be part of your day.", "en"], ["धन्यवाद! तपाईंहरूको शुभ दिनमा सहभागी हुन पाउँदा खुसी लाग्यो।", "ne"]];

export const reviews: Review[] = vendors.flatMap((v, vi) => {
  const h = hash(v.slug + "r");
  const n = Math.min(3, Math.max(1, Math.round(v.rating_count / 30)));
  return Array.from({ length: n }, (_, k) => {
    const pick = REVIEW_POOL[(h + k * 3) % REVIEW_POOL.length];
    const reply = (h + k) % 3 === 0 ? REPLIES[(h + k) % 2][0] : null;
    return {
      id: seedUuid(3, vi * 10 + k + 1),
      vendor_id: v.id,
      couple_name: COUPLES[(h + k) % COUPLES.length],
      rating: pick.rating,
      body: pick.body,
      body_lang: pick.lang,
      created_at: isoAdd("2026-03-01", -((h >> (k + 2)) % 200)),
      vendor_reply: reply,
    };
  });
});

/* ---------- lagan season & availability ---------- */

/**
 * SAMPLE lagan dates for Mangsir–Falgun 2083 so the calendar has something to highlight.
 * These are NOT official saait dates. An admin must replace them each year from a trusted patro.
 */
export const laganDates: LaganDate[] = [
  "2026-11-22", "2026-11-26", "2026-11-29", "2026-12-03", "2026-12-06", "2026-12-10",
  "2027-01-21", "2027-01-24", "2027-01-28", "2027-02-01", "2027-02-04", "2027-02-08",
  "2027-02-15", "2027-02-19", "2027-02-22", "2027-02-26", "2027-03-01", "2027-03-05",
].map((date) => ({ date, note_en: "Sample lagan date", note_ne: "नमुना लगन मिति" }));

/** 1 Mangsir 2083 to end of Chaitra 2083 */
export const SEASON_START = "2026-11-17";
export const SEASON_DAYS = 150;

const laganSet = new Set(laganDates.map((d) => d.date));

export const availability: Availability[] = vendors.flatMap((v) => {
  const out: Availability[] = [];
  const busy = v.tier === "featured" ? 0.45 : v.tier === "verified" ? 0.3 : 0.18;
  for (let i = 0; i < SEASON_DAYS; i++) {
    const date = isoAdd(SEASON_START, i);
    const r = (hash(v.slug + date) % 1000) / 1000;
    const lagan = laganSet.has(date);
    let status: AvailabilityStatus | null = null;
    if (r < (lagan ? busy * 1.8 : busy * 0.35)) status = "booked";
    else if (r > 0.985) status = "blocked";
    else if (r > 0.96) status = "tentative";
    if (status) out.push({ vendor_id: v.id, date, slot: "full_day", status });
  }
  return out;
});
