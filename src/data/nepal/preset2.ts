/**
 * The second reusable Nepali wedding demo preset: Aditya Sharma and Srishti Adhikari (Kathmandu and Bhaktapur), for the Royal Heritage Scroll
 * and the Royal Peacock Scroll. Fictional demonstration content, like the first preset. Dates are Gregorian ISO dates with the Bikram Sambat
 * day and the weekday derived from them: 18 Mangsir 2083 is Friday 4 December 2026, the wedding is Saturday 5 December (19 Mangsir) and the
 * feast Sunday 6 December (20 Mangsir).
 */
import type { WeddingData, WeddingEvent } from "../weddingData";
import { adLine, bsLine, kathmanduInstant, weekdayName } from "./calendar";
import { NEPAL_COPY_EN, NEPAL_COPY_NE } from "./copy";
import type { NepalCopy, NepalEnglish } from "./types";

const ev = (id: string, title: string, iso: string, time: string, place: string): WeddingEvent => ({ id, title, iso, dateLabel: `${bsLine(iso)}, ${weekdayName(iso)}`, time, place });

const WEDDING = "2026-12-05";

const copy: NepalCopy = {
  ...NEPAL_COPY_NE,
  taglineEyebrow: "दुई आत्माको पवित्र मिलन",
  taglineLines: ["दुई परिवारको मिलन,", "दुई आत्माको पवित्र बन्धन।"],
  monogram: "आदित्य ♥ सृष्टि",
  inviteHeading: "सादर निमन्त्रणा",
  groomSide: ["श्री रमेश प्रसाद शर्मा", "श्रीमती सुशीला शर्मा", "तथा समस्त शर्मा परिवार"],
  brideSide: ["श्री सुरेश प्रसाद अधिकारी", "श्रीमती सीता अधिकारी", "तथा समस्त अधिकारी परिवार"],
  venueName: "शुभम पार्टी प्यालेस",
  venueAddress: "काठमाडौं, नेपाल",
  closingHeading: "सादर निमन्त्रक",
  closingLines: ["समस्त शर्मा तथा अधिकारी परिवार"],
  closingMonogram: "आदित्य एवं सृष्टि",
  closingNote: "यहाँको आगमन हाम्रो सौभाग्य हुनेछ।",
  closingBless: "॥ शुभ मंगलम् ॥",
};

const en: NepalEnglish = {
  ...NEPAL_COPY_EN,
  taglineEyebrow: "The sacred union of two souls",
  taglineLines: ["The union of two families,", "the sacred bond of two souls."],
  monogram: "Aditya ♥ Srishti",
  inviteHeading: "A cordial invitation",
  groomSide: ["Shri Ramesh Prasad Sharma", "Shrimati Sushila Sharma", "and the entire Sharma family"],
  brideSide: ["Shri Suresh Prasad Adhikari", "Shrimati Sita Adhikari", "and the entire Adhikari family"],
  venueName: "Shubham Party Palace",
  venueAddress: "Kathmandu, Nepal",
  closingHeading: "With warm regards",
  closingLines: ["The entire Sharma and Adhikari families"],
  closingMonogram: "Aditya & Srishti",
  closingNote: "Your presence will be our good fortune.",
  closingBless: "॥ Shubh Mangalam ॥",
  groomHonor: "Chi.",
  brideHonor: "Ayu.",
  groomName: "Aditya Sharma",
  brideName: "Srishti Adhikari",
  groomParents: "Son of Shri Ramesh Prasad Sharma and Shrimati Sushila Sharma",
  brideParents: "Daughter of Shri Suresh Prasad Adhikari and Shrimati Sita Adhikari",
  groomHome: "Budhanilkantha-8, Kathmandu, Nepal",
  brideHome: "Madhyapur Thimi-4, Bhaktapur, Nepal",
  heading: "Shubh Vivah",
  introTitle: "Mangal Parinay Samaroh",
  salutation: "",
  introBody:
    "By the boundless grace of God and the blessings of our revered elders, the auspicious wedding ceremony is taking place. We warmly invite you and your family to grace it with your presence.",
  events: [
    { title: "Haldi and Mehendi ceremony", time: "2:00 PM", place: "" },
    { title: "Music and cultural evening", time: "6:00 PM", place: "" },
    { title: "Wedding procession departs", time: "9:00 AM", place: "" },
    { title: "The wedding", time: "11:00 AM", place: "Shubham Party Palace, Kathmandu" },
    { title: "Wedding feast", time: "5:00 PM", place: "Shubham Party Palace, Kathmandu" },
  ],
};

export const NEPALI_DEMO_WEDDING_2: WeddingData = {
  invocation: "॥ श्री गणेशाय नमः ॥",
  heading: "शुभ विवाह",
  mantra: ["मङ्गलम् भगवान् विष्णुः", "मङ्गलम् गरुडध्वजः।", "मङ्गलम् पुण्डरीकाक्षः", "मङ्गलाय तनो हरिः॥"],
  introTitle: "मंगल परिणय समारोह",
  salutation: "",
  introBody: "ईश्वरको असीम कृपा तथा पूजनीय अग्रजहरूको आशीर्वादले सम्पन्न हुन गइरहेको शुभ विवाह समारोहमा यहाँको सपरिवार गरिमामय उपस्थितिका लागि हार्दिक निमन्त्रणा गर्दछौँ।",
  groom: { name: "चि. आदित्य शर्मा", shortName: "आदित्य शर्मा", father: "श्री रमेश प्रसाद शर्मा", mother: "श्रीमती सुशीला शर्मा", address: ["बूढानीलकण्ठ–८, काठमाडौं, नेपाल"] },
  bride: { name: "आयु. सृष्टि अधिकारी", shortName: "सृष्टि अधिकारी", father: "श्री सुरेश प्रसाद अधिकारी", mother: "श्रीमती सीता अधिकारी", address: ["मध्यपुर थिमि–४, भक्तपुर, नेपाल"] },
  events: [
    ev("haldi-mehendi", "हल्दी तथा मेहन्दी समारोह", "2026-12-04", "दिउँसो २ बजे", ""),
    ev("sangeet", "संगीत तथा सांस्कृतिक साँझ", "2026-12-04", "साँझ ६ बजे", ""),
    ev("janti", "जन्ती प्रस्थान", WEDDING, "बिहान ९ बजे", ""),
    ev("vivah", "शुभ विवाह", WEDDING, "बिहान ११ बजे", "शुभम पार्टी प्यालेस, काठमाडौं"),
    ev("bhoj", "विवाह भोज", "2026-12-06", "साँझ ५ बजे", "शुभम पार्टी प्यालेस, काठमाडौं"),
  ],
  baraat: { departure: "बिहान ९ बजे", date: adLine(WEDDING), from: "बूढानीलकण्ठ, काठमाडौं", destination: "शुभम पार्टी प्यालेस, काठमाडौं" },
  contact: { name: "श्री रमेश प्रसाद शर्मा", mobile: "9800000000" }, // a placeholder number
  closingMessage: "यहाँको आगमन हाम्रो सौभाग्य हुनेछ।",
  closingBlessing: "॥ शुभ मंगलम् ॥",
  sealInitials: "AS",
  sound: false,
  nepal: {
    lang: "ne",
    startsAt: kathmanduInstant(WEDDING, "11:00"),
    // no map link is configured for the fictional venue, so the directions button stays inactive until the host adds one
    map: { url: "", lat: null, lng: null },
    groomHonor: "चि.",
    brideHonor: "आयु.",
    copy,
    en,
  },
};

export const NEPALI_PRESET_2_ID = "nepali-wedding-demo-royal";
