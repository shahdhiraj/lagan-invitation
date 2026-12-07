/**
 * Nepal's seven provinces and 77 districts, and the cities the planner and vendor listings can be set in.
 * City coordinates are approximate town centres, used only to centre maps and sort by distance.
 */

export const PROVINCES: { slug: string; en: string; ne: string; districts: string[] }[] = [
  { slug: "koshi", en: "Koshi", ne: "कोशी", districts: ["Bhojpur", "Dhankuta", "Ilam", "Jhapa", "Khotang", "Morang", "Okhaldhunga", "Panchthar", "Sankhuwasabha", "Solukhumbu", "Sunsari", "Taplejung", "Terhathum", "Udayapur"] },
  { slug: "madhesh", en: "Madhesh", ne: "मधेश", districts: ["Bara", "Dhanusha", "Mahottari", "Parsa", "Rautahat", "Saptari", "Sarlahi", "Siraha"] },
  { slug: "bagmati", en: "Bagmati", ne: "बागमती", districts: ["Bhaktapur", "Chitwan", "Dhading", "Dolakha", "Kathmandu", "Kavrepalanchok", "Lalitpur", "Makwanpur", "Nuwakot", "Ramechhap", "Rasuwa", "Sindhuli", "Sindhupalchok"] },
  { slug: "gandaki", en: "Gandaki", ne: "गण्डकी", districts: ["Baglung", "Gorkha", "Kaski", "Lamjung", "Manang", "Mustang", "Myagdi", "Nawalpur", "Parbat", "Syangja", "Tanahun"] },
  { slug: "lumbini", en: "Lumbini", ne: "लुम्बिनी", districts: ["Arghakhanchi", "Banke", "Bardiya", "Dang", "Gulmi", "Kapilvastu", "Palpa", "Parasi", "Pyuthan", "Rolpa", "Rukum East", "Rupandehi"] },
  { slug: "karnali", en: "Karnali", ne: "कर्णाली", districts: ["Dailekh", "Dolpa", "Humla", "Jajarkot", "Jumla", "Kalikot", "Mugu", "Rukum West", "Salyan", "Surkhet"] },
  { slug: "sudurpashchim", en: "Sudurpashchim", ne: "सुदूरपश्चिम", districts: ["Achham", "Baitadi", "Bajhang", "Bajura", "Dadeldhura", "Darchula", "Doti", "Kailali", "Kanchanpur"] },
];

export type Place = { slug: string; en: string; ne: string; district: string; province: string; lat: number; lng: number };

const p = (slug: string, en: string, ne: string, district: string, province: string, lat: number, lng: number): Place => ({ slug, en, ne, district, province, lat, lng });

export const PLACES: Place[] = [
  p("kathmandu", "Kathmandu", "काठमाडौं", "Kathmandu", "bagmati", 27.7172, 85.324),
  p("lalitpur", "Lalitpur", "ललितपुर", "Lalitpur", "bagmati", 27.6644, 85.3188),
  p("bhaktapur", "Bhaktapur", "भक्तपुर", "Bhaktapur", "bagmati", 27.671, 85.4298),
  p("kirtipur", "Kirtipur", "कीर्तिपुर", "Kathmandu", "bagmati", 27.6786, 85.2775),
  p("budhanilkantha", "Budhanilkantha", "बुढानीलकण्ठ", "Kathmandu", "bagmati", 27.7788, 85.3624),
  p("pokhara", "Pokhara", "पोखरा", "Kaski", "gandaki", 28.2096, 83.9856),
  p("nagarkot", "Nagarkot", "नगरकोट", "Bhaktapur", "bagmati", 27.7154, 85.52),
  p("dhulikhel", "Dhulikhel", "धुलिखेल", "Kavrepalanchok", "bagmati", 27.6222, 85.5428),
  p("banepa", "Banepa", "बनेपा", "Kavrepalanchok", "bagmati", 27.6298, 85.5214),
  p("chitwan", "Chitwan", "चितवन", "Chitwan", "bagmati", 27.6833, 84.4333),
  p("janakpur", "Janakpur", "जनकपुर", "Dhanusha", "madhesh", 26.7288, 85.9263),
  p("biratnagar", "Biratnagar", "विराटनगर", "Morang", "koshi", 26.4525, 87.2718),
  p("dharan", "Dharan", "धरान", "Sunsari", "koshi", 26.8065, 87.2846),
  p("itahari", "Itahari", "इटहरी", "Sunsari", "koshi", 26.6646, 87.2718),
  p("birtamod", "Birtamod", "बिर्तामोड", "Jhapa", "koshi", 26.642, 87.9892),
  p("damak", "Damak", "दमक", "Jhapa", "koshi", 26.659, 87.7016),
  p("birgunj", "Birgunj", "वीरगञ्ज", "Parsa", "madhesh", 27.0104, 84.877),
  p("hetauda", "Hetauda", "हेटौंडा", "Makwanpur", "bagmati", 27.4287, 85.0322),
  p("butwal", "Butwal", "बुटवल", "Rupandehi", "lumbini", 27.7006, 83.4484),
  p("bhairahawa", "Bhairahawa", "भैरहवा", "Rupandehi", "lumbini", 27.505, 83.45),
  p("nepalgunj", "Nepalgunj", "नेपालगञ्ज", "Banke", "lumbini", 28.05, 81.6167),
  p("surkhet", "Surkhet", "सुर्खेत", "Surkhet", "karnali", 28.6, 81.6333),
  p("dhangadhi", "Dhangadhi", "धनगढी", "Kailali", "sudurpashchim", 28.6833, 80.6),
  p("mahendranagar", "Mahendranagar", "महेन्द्रनगर", "Kanchanpur", "sudurpashchim", 28.9644, 80.1815),
];

export const placeBySlug = (slug: string) => PLACES.find((x) => x.slug === slug);

/** the cities offered as wedding destinations, in the order shown */
export const DESTINATIONS = ["kathmandu", "pokhara", "nagarkot", "dhulikhel", "chitwan", "janakpur", "butwal", "lalitpur", "bhaktapur", "biratnagar"];

/** names a search or a chat message may use for a city */
export const PLACE_ALIASES: Record<string, string> = {
  ktm: "kathmandu", baneshwor: "kathmandu", "new baneshwor": "kathmandu", kalanki: "kathmandu", patan: "lalitpur", narayanghat: "chitwan", sauraha: "chitwan", bharatpur: "chitwan",
  "काठमाण्डौ": "kathmandu", "काठमांडू": "kathmandu", "बानेश्वर": "kathmandu",
};
