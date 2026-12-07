/**
 * What the package pages show about each template and service: a photo, a description, and what to ask a provider.
 * The photos are illustrations from Wikimedia Commons (credits in public/packages/README.md), not any package or
 * provider. The descriptions are general planning notes, not anyone's offer.
 */
import type { PackageService } from "./data.ts";
import type { Tri } from "./labels.ts";

export type PackagePhoto = { src: string; alt: Tri; author: string; licence: string; page: string };

const commons = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;
const photo = (src: string, author: string, licence: string, file: string, ...alt: Tri): PackagePhoto => ({ src, author, licence, page: commons(file), alt });

export const PACKAGE_PHOTOS: Record<string, PackagePhoto> = {
  "small-family": photo("/packages/thali.webp", "suketdedhia", "CC0", "Hindu_pooja_thali.jpg", "A puja thali with a lamp and flowers", "बत्ती र फूल सहितको पूजा थाली", "दीये और फूलों वाली पूजा थाली"),
  essential: photo("/memories/marigold.webp", "Maina Tudu", "CC0", "Yellow_Marigold_Flowers_%E1%B1%A0%E1%B1%A9%E1%B1%A5%E1%B1%B5%E1%B1%A4.jpg", "Yellow marigold flowers", "पहेँला सयपत्री फूल", "पीले गेंदे के फूल"),
  "traditional-nepali": photo("/packages/ritual.webp", "Bijaya2043", "CC BY-SA 4.0", "Nepali_Hindu_Wedding_(29).jpg", "Hands of a couple during a Nepali wedding ritual", "नेपाली विवाह विधिमा दुलहा–दुलहीका हात", "नेपाली विवाह रस्म में वर-वधू के हाथ"),
  mithila: photo("/packages/janakpur.webp", "Ashutoshkarna18", "CC BY-SA 4.0", "Vivah_Mandap,_Janakpur.jpg", "Vivah Mandap in Janakpur", "जनकपुरको विवाह मण्डप", "जनकपुर का विवाह मंडप"),
  newari: photo("/packages/samaybaji.webp", "Shristi24", "CC BY-SA 4.0", "Samay_Baji_-_Newar_Culture.jpg", "A Newar Samay Baji spread", "नेवार समय बजी", "नेवार समय बजी"),
  standard: photo("/packages/ring.webp", "Bijaya2043", "CC BY-SA 4.0", "Nepali_Hindu_Wedding_(11).jpg", "A ring being put on during a wedding", "विवाहमा औँठी लगाइँदै", "विवाह में अंगूठी पहनाते हुए"),
  premium: photo("/packages/lotus.webp", "Kritzolina", "CC BY-SA 4.0", "Lotus_buds_as_decoration_at_an_Indian_wedding_02.jpg", "Lotus buds hung as wedding decoration", "सजावटमा झुन्ड्याइएका कमलका कोपिला", "सजावट में लटकी कमल की कलियाँ"),
  luxury: photo("/packages/table.webp", "Bhullargraphic", "CC BY-SA 4.0", "Legant_table_setting_with_white_floral_centerpiece.jpg", "A table set with white flowers", "सेतो फूलले सजाइएको टेबल", "सफ़ेद फूलों से सजी मेज़"),
  destination: photo("/memories/fewa.webp", "Saroj Pandey", "CC BY-SA 4.0", "Colorful_Boats_waiting_in_the_bank_of_Fewa_Lake,_Pokhara_during_rainy_season._(By_Saroj_Pandey).jpg", "Boats on Fewa Lake, Pokhara", "पोखराको फेवा तालका डुङ्गा", "पोखरा की फेवा झील की नावें"),
  custom: photo("/packages/mehendi.webp", "An4shubam", "CC BY-SA 4.0", "Putting_Mehendi_on_Bride%27s_Hand.jpg", "Mehendi on a bride's hands", "दुलहीको हातमा मेहेन्दी", "दुल्हन के हाथों पर मेहंदी"),
};

export const PACKAGE_ABOUT: Record<string, Tri> = {
  "small-family": ["A short guest list of close family: the rituals, a meal and photographs, without the extras.", "नजिकका परिवार मात्र: विधि, भोज र फोटो, थप तामझाम बिना।", "सिर्फ़ करीबी परिवार: रस्में, भोजन और तस्वीरें, अतिरिक्त तामझाम के बिना।"],
  essential: ["The main things most families arrange, with panche baja and careful spending.", "धेरै परिवारले मिलाउने मुख्य कुरा, पञ्चे बाजासहित र खर्चमा ध्यान।", "ज़्यादातर परिवार जो मुख्य चीज़ें करते हैं, पंचे बाजे के साथ और सोच-समझकर खर्च।"],
  "traditional-nepali": ["A full traditional wedding with mehendi, panche baja and transport for the janti.", "मेहेन्दी, पञ्चे बाजा र जन्तीको यातायातसहित पूर्ण परम्परागत विवाह।", "मेहंदी, पंचे बाजा और बारात के परिवहन के साथ पूरा पारंपरिक विवाह।"],
  mithila: ["A larger gathering over several ceremonies, with rooms for relatives who travel in.", "धेरै कार्यक्रमको ठूलो जमघट, बाहिरबाट आउने आफन्तका लागि कोठासहित।", "कई रस्मों वाला बड़ा आयोजन, बाहर से आने वाले रिश्तेदारों के कमरों के साथ।"],
  newari: ["A starting list for a Newar wedding. Add your family's own feasts and rituals as your own items.", "नेवार विवाहका लागि सुरुवाती सूची। आफ्नो घरको भोज र विधि आफ्नै शीर्षकमा थप्नुहोस्।", "नेवार विवाह की शुरुआती सूची। अपने परिवार के भोज और रस्में अपनी मदों में जोड़ें।"],
  standard: ["A balanced plan with styling for both, mehendi, music for the reception and transport.", "दुवैको स्टाइलिङ, मेहेन्दी, रिसेप्सनको सङ्गीत र यातायातसहित सन्तुलित योजना।", "दोनों की स्टाइलिंग, मेहंदी, रिसेप्शन का संगीत और परिवहन वाली संतुलित योजना।"],
  premium: ["The upper end of each allowance, with both panche baja and a DJ.", "हरेक अनुमानको माथिल्लो तह, पञ्चे बाजा र डीजे दुवै।", "हर अनुमान का ऊपरी स्तर, पंचे बाजा और डीजे दोनों के साथ।"],
  luxury: ["A large wedding with guest rooms and a planner to run the days.", "पाहुना कोठा र दिन सम्हाल्ने प्लानरसहित ठूलो विवाह।", "मेहमानों के कमरे और दिन सँभालने वाले प्लानर के साथ बड़ा विवाह।"],
  destination: ["Fewer guests away from home, with their rooms, transport and a planner on site.", "घरबाट टाढा थोरै पाहुना, कोठा, यातायात र स्थलमै प्लानरसहित।", "घर से दूर कम मेहमान, उनके कमरे, परिवहन और मौक़े पर प्लानर के साथ।"],
  custom: ["Start with nothing ticked. Choose each service, set your own rates and add anything else.", "केही पनि नछानी सुरु गर्नुहोस्। हरेक सेवा आफैँ छान्नुहोस्, आफ्नै दर र थप शीर्षक राख्नुहोस्।", "बिना कुछ चुने शुरू करें। हर सेवा ख़ुद चुनें, अपनी दरें डालें और जो चाहें जोड़ें।"],
};

export const SERVICE_ABOUT: Record<PackageService, { covers: Tri; ask: Tri }> = {
  venue_catering: {
    covers: ["The hall or party palace and the meal, usually priced per plate.", "हल वा पार्टी प्यालेस र भोज, प्रायः प्रति प्लेट।", "हॉल या पार्टी पैलेस और भोजन, आम तौर पर प्रति थाली।"],
    ask: ["Minimum plates, tax and service charge, hall rent, generator and parking.", "न्यूनतम प्लेट, कर र सेवा शुल्क, हल भाडा, जेनेरेटर र पार्किङ।", "न्यूनतम थाली, कर और सेवा शुल्क, हॉल किराया, जनरेटर और पार्किंग।"],
  },
  decoration: {
    covers: ["Mandap, stage, entrance gate, flowers and lights, for each ceremony.", "मण्डप, स्टेज, प्रवेशद्वार, फूल र बत्ती, हरेक कार्यक्रमका लागि।", "मंडप, स्टेज, प्रवेश द्वार, फूल और रोशनी, हर समारोह के लिए।"],
    ask: ["Fresh or artificial flowers, setup time, and what is taken back afterwards.", "ताजा वा कृत्रिम फूल, सजाउने समय, र पछि के फिर्ता लगिन्छ।", "ताज़े या नक़ली फूल, सजाने का समय और बाद में क्या वापस जाता है।"],
  },
  photo_video: {
    covers: ["Photographers and videographers for the ceremonies, and the edited album.", "कार्यक्रमका फोटो र भिडियोग्राफर, र सम्पादित एल्बम।", "समारोहों के फ़ोटो-वीडियोग्राफ़र और संपादित एलबम।"],
    ask: ["Team size, hours covered, delivery date, raw files and drone permission.", "टोली संख्या, घण्टा, बुझाउने मिति, कच्चा फाइल र ड्रोन अनुमति।", "टीम का आकार, घंटे, डिलीवरी तारीख़, कच्ची फ़ाइलें और ड्रोन अनुमति।"],
  },
  bridal_makeup: {
    covers: ["The bride's makeup, hair and draping.", "दुलहीको मेकअप, कपाल र पहिरन।", "दुल्हन का मेकअप, बाल और साड़ी पहनाना।"],
    ask: ["Whether a trial is included, travel to your place, and family members' rates.", "ट्रायल समावेश छ कि, घरसम्म आउने, र परिवारका सदस्यको दर।", "ट्रायल शामिल है या नहीं, घर तक आना और परिवार के सदस्यों की दर।"],
  },
  groom_styling: {
    covers: ["The groom's grooming and dressing on the day.", "दुलहाको सिँगार र पहिरन।", "दूल्हे की साज-सज्जा और पहनावा।"],
    ask: ["What is included, timing and travel.", "के-के समावेश, समय र आवतजावत।", "क्या-क्या शामिल, समय और आना-जाना।"],
  },
  mehendi: {
    covers: ["Mehendi for the bride, and often for family guests.", "दुलही र प्रायः घरका पाहुनाको मेहेन्दी।", "दुल्हन और अक्सर घर के मेहमानों की मेहंदी।"],
    ask: ["Bridal design price, per-hand rate for guests, and number of artists.", "दुलही डिजाइनको दर, पाहुनाको प्रति हात दर, कलाकार संख्या।", "दुल्हन डिज़ाइन की दर, मेहमानों की प्रति हाथ दर और कलाकारों की संख्या।"],
  },
  panche_baja: {
    covers: ["Panche baja or a band for the janti and the ceremony.", "जन्ती र विवाहका लागि पञ्चे बाजा वा ब्यान्ड।", "बारात और विवाह के लिए पंचे बाजा या बैंड।"],
    ask: ["Number of players, hours, travel distance and meals.", "बजाउने संख्या, घण्टा, दूरी र खाना।", "वादकों की संख्या, घंटे, दूरी और भोजन।"],
  },
  dj_sound: {
    covers: ["DJ, speakers and microphones for the reception.", "रिसेप्सनका लागि डीजे, स्पिकर र माइक।", "रिसेप्शन के लिए डीजे, स्पीकर और माइक।"],
    ask: ["The venue's sound curfew, power backup and extra hours.", "भेन्युको साउन्ड बन्द गर्ने समय, ब्याकअप बिजुली र थप घण्टा।", "वेन्यू में आवाज़ बंद करने का समय, बिजली बैकअप और अतिरिक्त घंटे।"],
  },
  ritual: {
    covers: ["The pandit or officiant and ritual materials.", "पण्डित वा पुरोहित र पूजा सामग्री।", "पंडित या पुरोहित और पूजा सामग्री।"],
    ask: ["Who brings the samagri, the auspicious time and the ceremony length.", "सामग्री कसले ल्याउने, साइत र विधिको अवधि।", "सामग्री कौन लाएगा, मुहूर्त और रस्म की अवधि।"],
  },
  transport: {
    covers: ["Janti buses, the couple's car and guest pickups.", "जन्ती बस, दुलहा–दुलहीको गाडी र पाहुना ल्याउने।", "बारात की बस, दूल्हा-दुल्हन की गाड़ी और मेहमानों को लाना।"],
    ask: ["Seats, waiting charges, fuel, route and driver contact.", "सिट, पर्खने शुल्क, इन्धन, बाटो र चालकको सम्पर्क।", "सीटें, प्रतीक्षा शुल्क, ईंधन, रास्ता और चालक का संपर्क।"],
  },
  accommodation: {
    covers: ["Rooms for relatives and guests who travel in.", "बाहिरबाट आउने आफन्त र पाहुनाका कोठा।", "बाहर से आने वाले रिश्तेदारों और मेहमानों के कमरे।"],
    ask: ["Rate per night, breakfast, check-in time and cancellation.", "प्रति रात दर, बिहानको खाजा, चेक-इन समय र रद्द नियम।", "प्रति रात दर, नाश्ता, चेक-इन समय और रद्द करने का नियम।"],
  },
  invitation: {
    covers: ["Printed cards or a digital invitation.", "छापिएको वा डिजिटल निम्तो।", "छपा हुआ या डिजिटल निमंत्रण।"],
    ask: ["Quantity, printing time and delivery.", "संख्या, छाप्ने समय र वितरण।", "संख्या, छपाई का समय और वितरण।"],
  },
  planner: {
    covers: ["Someone to coordinate providers and run each day.", "सेवा प्रदायक मिलाउने र दिन सम्हाल्ने व्यक्ति।", "वेंडरों का तालमेल और हर दिन सँभालने वाला व्यक्ति।"],
    ask: ["What they manage, how they charge and who is on site.", "के सम्हाल्छन्, कसरी शुल्क लिन्छन् र स्थलमा को हुन्छ।", "क्या सँभालते हैं, शुल्क कैसे लेते हैं और मौक़े पर कौन रहेगा।"],
  },
};

/** where to look for providers of a service on this site */
export function providerPath(service: PackageService): string {
  const category: Partial<Record<PackageService, string>> = {
    decoration: "decorators", photo_video: "photographers", bridal_makeup: "makeup-artists", mehendi: "mehendi-artists", panche_baja: "bands", ritual: "officiants", planner: "planners",
  };
  if (service === "venue_catering") return "venues";
  if (service === "invitation") return "invitations";
  return category[service] ? `search?category=${category[service]}` : "";
}
