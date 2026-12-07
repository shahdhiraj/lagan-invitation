/**
 * Which icon and which photo stands for what in the planning wizard.
 * The photos are illustrations from Wikimedia Commons already shipped with the site (credits: public/packages/README.md and
 * public/memories/README.md), never a picture of a listed venue or vendor. The credit is shown on the photo.
 */
import type { Locale } from "@/lib/types";
import type { PackageService } from "@/planner/data";
import type { DateMode, EventKey, Priority, ServiceLevel, Stage, Tradition, VenueType } from "@/planner/types";
import type { IconName } from "./Icon";

export const STAGE_ICON: Record<Stage, IconName> = { exploring: "search", date_set: "dateSet", booking: "booking", final_weeks: "hourglass" };
export const DATE_ICON: Record<DateMode, IconName> = { exact: "dateSet", month: "month", flexible: "flexible" };
export const LEVEL_ICON: Record<ServiceLevel, IconName> = { economy: "leaf", standard: "flower", premium: "crown" };
export const TRADITION_ICON: Record<Tradition, IconName> = {
  hindu: "diya", newari: "pagoda", mithila: "fish", madhesi: "sun", buddhist: "stupa", kirat: "mountain", muslim: "dome", christian: "church", intercultural: "rings", custom: "pencil",
};
export const EVENT_ICON: Record<EventKey, IconName> = {
  engagement: "ring", swayambar: "garland", haldi: "bowl", mehendi: "hand", matkor: "pot", puja: "diya", janti: "drum", wedding: "fire", reception: "plate", bidai: "car", griha_pravesh: "door",
};
export const SERVICE_ICON: Record<PackageService, IconName> = {
  venue_catering: "plate", decoration: "flower", photo_video: "camera", bridal_makeup: "lipstick", groom_styling: "topi", mehendi: "hand", panche_baja: "drum",
  dj_sound: "speaker", ritual: "book", transport: "bus", accommodation: "bed", invitation: "envelope", planner: "clipboard",
};
export const VENUE_ICON: Record<VenueType, IconName> = {
  party_palace: "tent", banquet_hall: "hall", hotel: "hotel", luxury_hotel: "crown", garden: "tree", resort: "palm", temple: "temple", community_hall: "community",
  destination: "plane", home: "home", heritage: "pagoda", rooftop: "rooftop", lakeside: "lake", mountain_view: "mountain", outdoor: "outdoor",
};
export const PRIORITY_ICON: Record<Priority, IconName> = {
  budget: "coins", food: "plate", decoration: "flower", photography: "camera", comfort: "chair", accessibility: "access", traditions: "diya", luxury: "gem", accommodation: "bed", location: "pin",
};

export type Photo = { src: string; focus: string; author: string; licence: string; url: string; alt: Record<Locale, string> };

const photo = (src: string, focus: string, author: string, licence: string, file: string, en: string, ne: string, hi: string): Photo => ({
  src, focus, author, licence, url: `https://commons.wikimedia.org/wiki/File:${file}`, alt: { en, ne, hi },
});

export const PHOTOS = {
  ring: photo("/packages/ring.webp", "50% 50%", "Bijaya2043", "CC BY-SA 4.0", "Nepali_Hindu_Wedding_(11).jpg", "A ring being put on during a wedding", "विवाहमा औँठी लगाइँदै", "विवाह में अंगूठी पहनाते हुए"),
  thali: photo("/packages/thali.webp", "50% 50%", "suketdedhia", "CC0", "Hindu_pooja_thali.jpg", "A puja thali with a lamp and flowers", "बत्ती र फूल सहितको पूजा थाली", "दीये और फूलों वाली पूजा थाली"),
  ritual: photo("/packages/ritual.webp", "50% 50%", "Bijaya2043", "CC BY-SA 4.0", "Nepali_Hindu_Wedding_(29).jpg", "Hands of a couple during a Nepali wedding ritual", "नेपाली विवाह विधिमा दुलहा–दुलहीका हात", "नेपाली विवाह रस्म में वर-वधू के हाथ"),
  janakpur: photo("/packages/janakpur.webp", "50% 50%", "Ashutoshkarna18", "CC BY-SA 4.0", "Vivah_Mandap,_Janakpur.jpg", "Vivah Mandap in Janakpur", "जनकपुरको विवाह मण्डप", "जनकपुर का विवाह मंडप"),
  samaybaji: photo("/packages/samaybaji.webp", "50% 50%", "Shristi24", "CC BY-SA 4.0", "Samay_Baji_-_Newar_Culture.jpg", "A Newar Samay Baji spread", "नेवार समय बजी", "नेवार समय बजी"),
  lotus: photo("/packages/lotus.webp", "50% 50%", "Kritzolina", "CC BY-SA 4.0", "Lotus_buds_as_decoration_at_an_Indian_wedding_02.jpg", "Lotus buds hung as wedding decoration", "सजावटमा झुन्ड्याइएका कमलका कोपिला", "सजावट में लटकी कमल की कलियाँ"),
  table: photo("/packages/table.webp", "50% 50%", "Bhullargraphic", "CC BY-SA 4.0", "Legant_table_setting_with_white_floral_centerpiece.jpg", "A table set with white flowers", "सेतो फूलले सजाइएको टेबल", "सफ़ेद फूलों से सजी मेज़"),
  mehendi: photo("/packages/mehendi.webp", "50% 50%", "An4shubam", "CC BY-SA 4.0", "Putting_Mehendi_on_Bride%27s_Hand.jpg", "Mehendi on a bride's hands", "दुलहीको हातमा मेहेन्दी", "दुल्हन के हाथों पर मेहंदी"),
  marigold: photo("/memories/marigold.webp", "50% 35%", "Maina Tudu", "CC0", "Yellow_Marigold_Flowers_%E1%B1%A0%E1%B1%A9%E1%B1%A5%E1%B1%B5%E1%B1%A4.jpg", "Yellow marigold flowers", "पहेँला सयपत्री फूल", "पीले गेंदे के फूल"),
  lights: photo("/memories/lights.webp", "50% 50%", "Shree Krishna", "CC BY-SA 3.0", "Glowing_electric_lights_in_Deepawali.jpg", "Festival lights at night", "रातमा चाडका बत्ती", "रात में त्योहार की रोशनी"),
  patan: photo("/memories/patan.webp", "66% 40%", "Alexander Shafir", "CC BY-SA 4.0", "Nepal_Patan_Durbar_Square_10_(full_res).jpg", "Patan Durbar Square", "पाटन दरबार स्क्वायर", "पाटन दरबार स्क्वेयर"),
  fewa: photo("/memories/fewa.webp", "50% 72%", "Saroj Pandey", "CC BY-SA 4.0", "Colorful_Boats_waiting_in_the_bank_of_Fewa_Lake,_Pokhara_during_rainy_season._(By_Saroj_Pandey).jpg", "Boats on Fewa Lake, Pokhara", "पोखराको फेवा तालका डुङ्गा", "पोखरा की फेवा झील की नावें"),
  kathmandu: photo("/memories/kathmandu.webp", "50% 62%", "Rahul Kumar Shakya", "CC BY-SA 4.0", "Kathmandu_Tihar_Swayambhu.jpg", "Kathmandu lit up at night", "रातमा झिलिमिली काठमाडौं", "रात में जगमगाता काठमांडू"),
  boudha: photo("/memories/boudhanath.webp", "50% 50%", "Cfcdikpal", "CC BY-SA 4.0", "Boudhanath_Evening.jpg", "Boudhanath stupa in the evening", "साँझमा बौद्धनाथ स्तुपा", "शाम को बौद्धनाथ स्तूप"),
  annapurna: photo("/memories/annapurna.webp", "60% 40%", "Jmhullot", "CC BY 3.0", "The_Annapurna_range_from_Pokhara.jpg", "The Annapurna range", "अन्नपूर्ण हिमशृङ्खला", "अन्नपूर्णा पर्वतमाला"),
};

const CITY_PHOTO: Record<string, keyof typeof PHOTOS> = { kathmandu: "kathmandu", budhanilkantha: "kathmandu", kirtipur: "kathmandu", lalitpur: "patan", bhaktapur: "patan", pokhara: "fewa", janakpur: "janakpur" };
const TRADITION_PHOTO: Partial<Record<Tradition, keyof typeof PHOTOS>> = { hindu: "ritual", newari: "samaybaji", mithila: "janakpur", madhesi: "janakpur", buddhist: "boudha" };
const STEP_PHOTO: (keyof typeof PHOTOS)[] = ["ring", "thali", "annapurna", "table", "marigold", "ritual", "mehendi", "lotus", "patan", "lights", "annapurna"];

/** the picture beside a step: the city and the tradition change it as they are chosen */
export function stepPhoto(step: number, city: string, traditions: Tradition[]): Photo {
  if (step === 2 && CITY_PHOTO[city]) return PHOTOS[CITY_PHOTO[city]];
  if (step === 5) {
    const last = [...traditions].reverse().find((x) => TRADITION_PHOTO[x]);
    if (last) return PHOTOS[TRADITION_PHOTO[last]!];
  }
  return PHOTOS[STEP_PHOTO[step]];
}
