/**
 * Names for the planner's stored codes, in the site's three languages, as [English, Nepali, Hindi].
 * Used by the browser and by the server (checklist titles, assistant answers), so there is one wording for each.
 */
import type { Locale } from "../lib/types.ts";

export type Tri = [string, string, string];
export const tri = (t: Tri, lang: Locale) => t[lang === "ne" ? 1 : lang === "hi" ? 2 : 0];

const table = <K extends string>(t: Record<K, Tri>) => t;

export const L = {
  event: table({
    engagement: ["Engagement", "टीका टालो / इन्गेजमेन्ट", "सगाई"], swayambar: ["Swayambar", "स्वयम्बर", "स्वयंवर"], haldi: ["Haldi", "हल्दी", "हल्दी"], mehendi: ["Mehendi", "मेहेन्दी", "मेहंदी"],
    matkor: ["Matkor", "मटकोर", "मटकोर"], puja: ["Puja", "पूजा", "पूजा"], janti: ["Janti", "जन्ती", "बारात"], wedding: ["Wedding ceremony", "विवाह समारोह", "विवाह संस्कार"],
    reception: ["Reception", "रिसेप्सन (भोज)", "रिसेप्शन"], bidai: ["Bidai", "बिदाइ", "विदाई"], griha_pravesh: ["Griha Pravesh", "गृहप्रवेश", "गृह प्रवेश"],
  }),
  tradition: table({
    hindu: ["Traditional Hindu", "परम्परागत हिन्दू", "पारंपरिक हिंदू"], newari: ["Newari", "नेवार", "नेवारी"], mithila: ["Mithila", "मिथिला", "मिथिला"], madhesi: ["Madhesi", "मधेसी", "मधेसी"],
    buddhist: ["Buddhist", "बौद्ध", "बौद्ध"], kirat: ["Kirat", "किराँत", "किरात"], muslim: ["Muslim", "मुस्लिम", "मुस्लिम"], christian: ["Christian", "क्रिश्चियन", "ईसाई"],
    intercultural: ["Intercultural", "अन्तरसांस्कृतिक", "अंतर-सांस्कृतिक"], custom: ["Our own way", "आफ्नै तरिका", "अपना तरीका"],
  }),
  venueType: table({
    party_palace: ["Party palace", "पार्टी प्यालेस", "पार्टी पैलेस"], banquet_hall: ["Banquet hall", "ब्याङ्क्वेट हल", "बैंक्वेट हॉल"], hotel: ["Hotel", "होटल", "होटल"], luxury_hotel: ["Luxury hotel", "लक्जरी होटल", "लग्ज़री होटल"],
    garden: ["Garden", "बगैंचा", "गार्डन"], resort: ["Resort", "रिसोर्ट", "रिज़ॉर्ट"], temple: ["Temple ceremony", "मन्दिरमा विवाह", "मंदिर विवाह"], community_hall: ["Community hall", "सामुदायिक भवन", "सामुदायिक भवन"],
    destination: ["Destination", "गन्तव्य विवाह", "डेस्टिनेशन"], home: ["At home", "घरमै", "घर पर"], heritage: ["Heritage", "सम्पदा स्थल", "हेरिटेज"], rooftop: ["Rooftop", "रुफटप", "रूफ़टॉप"],
    lakeside: ["Lakeside", "तालकिनार", "झील किनारे"], mountain_view: ["Mountain view", "हिमाल देखिने", "पहाड़ का नज़ारा"], outdoor: ["Outdoor", "खुला ठाउँ", "खुली जगह"],
  }),
  priority: table({
    budget: ["Saving money", "खर्च बचत", "बचत"], food: ["Food", "खाना", "भोजन"], decoration: ["Decoration", "सजावट", "सजावट"], photography: ["Photography", "फोटोग्राफी", "फ़ोटोग्राफ़ी"],
    comfort: ["Guest comfort", "पाहुनाको सुविधा", "मेहमानों की सुविधा"], accessibility: ["Accessibility", "सहज पहुँच", "सुगम पहुँच"], traditions: ["Traditions", "परम्परा", "परंपराएँ"], luxury: ["Luxury", "भव्यता", "भव्यता"],
    accommodation: ["Accommodation", "बसोबास", "ठहरने की व्यवस्था"], location: ["Location", "स्थान", "स्थान"],
  }),
  level: table({ economy: ["Economy", "किफायती", "किफ़ायती"], standard: ["Standard", "मध्यम", "मानक"], premium: ["Premium", "विशेष", "प्रीमियम"] }),
  category: table({
    venue_catering: ["Venue and catering", "भेन्यु र भोज", "वेन्यू और भोज"], catering: ["Catering", "क्याटरिङ", "कैटरिंग"], decoration: ["Decoration", "सजावट", "सजावट"], photography: ["Photography and video", "फोटो र भिडियो", "फ़ोटो और वीडियो"],
    videography: ["Videography", "भिडियोग्राफी", "वीडियोग्राफ़ी"], makeup: ["Makeup and styling", "मेकअप र स्टाइलिङ", "मेकअप और स्टाइलिंग"], mehendi: ["Mehendi", "मेहेन्दी", "मेहंदी"], clothing: ["Clothing", "लुगा", "कपड़े"],
    jewellery: ["Jewellery", "गरगहना", "गहने"], ritual: ["Rituals and puja", "पूजा र विधि", "पूजा और रस्म"], music: ["Music", "बाजा र सङ्गीत", "संगीत"], entertainment: ["Entertainment", "मनोरञ्जन", "मनोरंजन"],
    transport: ["Transport", "यातायात", "परिवहन"], accommodation: ["Accommodation", "बसोबास", "ठहरना"], invitations: ["Invitations", "निम्तो", "निमंत्रण"], gifts: ["Gifts", "उपहार", "उपहार"],
    planner: ["Planner fees", "प्लानर शुल्क", "प्लानर शुल्क"], taxes: ["Taxes", "कर", "कर"], contingency: ["Contingency", "आकस्मिक कोष", "आकस्मिक निधि"], other: ["Other", "अन्य", "अन्य"],
  }),
  service: table({
    venue_catering: ["Venue and catering", "भेन्यु र भोज", "वेन्यू और भोज"], decoration: ["Decoration", "सजावट", "सजावट"], photo_video: ["Photo and video", "फोटो र भिडियो", "फ़ोटो और वीडियो"], bridal_makeup: ["Bridal makeup", "दुलही मेकअप", "दुल्हन मेकअप"],
    groom_styling: ["Groom styling", "दुलहाको पहिरन", "दूल्हे की स्टाइलिंग"], mehendi: ["Mehendi", "मेहेन्दी", "मेहंदी"], panche_baja: ["Panche baja", "पञ्चे बाजा", "पंचे बाजा"], dj_sound: ["DJ and sound", "डीजे र साउन्ड", "डीजे और साउंड"],
    ritual: ["Pandit and rituals", "पण्डित र विधि", "पंडित और रस्म"], transport: ["Transport", "यातायात", "परिवहन"], accommodation: ["Accommodation", "बसोबास", "ठहरना"], invitation: ["Invitations", "निम्तो", "निमंत्रण"], planner: ["Wedding planner", "वेडिङ प्लानर", "वेडिंग प्लानर"],
  }),
  allowance: table({
    photo_video: ["Photography and videography", "फोटो र भिडियोग्राफी", "फ़ोटो और वीडियोग्राफ़ी"], decoration: ["Decoration", "सजावट", "सजावट"], bridal_makeup: ["Bridal makeup", "दुलही मेकअप", "दुल्हन मेकअप"], mehendi: ["Mehendi", "मेहेन्दी", "मेहंदी"],
    panche_baja: ["Panche baja", "पञ्चे बाजा", "पंचे बाजा"], dj_sound: ["DJ and sound", "डीजे र साउन्ड", "डीजे और साउंड"], transport: ["Transport", "यातायात", "परिवहन"], ritual: ["Pandit and puja", "पण्डित र पूजा", "पंडित और पूजा"], planner: ["Planner fees", "प्लानर शुल्क", "प्लानर शुल्क"],
  }),
  unit: table({
    per_guest: ["per guest", "प्रति पाहुना", "प्रति मेहमान"], per_plate: ["per plate", "प्रति प्लेट", "प्रति थाली"], per_package: ["per package", "प्रति प्याकेज", "प्रति पैकेज"], per_event: ["per ceremony", "प्रति कार्यक्रम", "प्रति समारोह"],
    rental: ["hall rental", "हल भाडा", "हॉल किराया"], from: ["starting price", "सुरुवाती मूल्य", "शुरुआती कीमत"], per_hour: ["per hour", "प्रति घण्टा", "प्रति घंटा"], per_night: ["per night", "प्रति रात", "प्रति रात"],
  }),
  stage: table({
    six_months: ["About 6 months before", "करिब ६ महिना अघि", "लगभग 6 महीने पहले"], three_months: ["3 months before", "३ महिना अघि", "3 महीने पहले"], one_month: ["1 month before", "१ महिना अघि", "1 महीना पहले"],
    final_week: ["Final week", "अन्तिम हप्ता", "आख़िरी हफ़्ता"], wedding_day: ["Wedding day", "विवाहको दिन", "शादी का दिन"], after: ["After the wedding", "विवाहपछि", "शादी के बाद"],
  }),
  package: table({
    "small-family": ["Small family wedding", "सानो पारिवारिक विवाह", "छोटा पारिवारिक विवाह"], essential: ["Essential wedding", "आवश्यक विवाह", "ज़रूरी विवाह"], "traditional-nepali": ["Traditional Nepali wedding", "परम्परागत नेपाली विवाह", "पारंपरिक नेपाली विवाह"],
    mithila: ["Mithila wedding", "मिथिला विवाह", "मिथिला विवाह"], newari: ["Newari wedding", "नेवारी विवाह", "नेवारी विवाह"], standard: ["Standard wedding", "मध्यम विवाह", "मानक विवाह"], premium: ["Premium wedding", "विशेष विवाह", "प्रीमियम विवाह"],
    luxury: ["Luxury wedding", "भव्य विवाह", "लग्ज़री विवाह"], destination: ["Destination wedding", "गन्तव्य विवाह", "डेस्टिनेशन वेडिंग"], custom: ["Make your own", "आफ्नै प्याकेज बनाउनुहोस्", "अपना पैकेज बनाएँ"],
  }),
};

export const label = (group: keyof typeof L, key: string, lang: Locale): string => {
  const t = (L[group] as Record<string, Tri>)[key];
  return t ? tri(t, lang) : key;
};
