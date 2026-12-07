/**
 * The reusable Nepali wedding demo preset: a complete, fictional Nepali wedding in the same `WeddingData` shape every template reads.
 * All names, families, dates, times and the venue are demonstration content. The dates are written once, as Gregorian ISO dates, and the
 * Bikram Sambat day and the weekday are derived from them by `calendar.ts`, so the two can never disagree.
 */
import type { WeddingData, WeddingEvent } from "../weddingData";
import { adLine, bsLine, kathmanduInstant, weekdayName } from "./calendar";
import { NEPAL_COPY_EN, NEPAL_COPY_NE } from "./copy";

const ev = (id: string, title: string, iso: string, time: string, place: string): WeddingEvent => ({
  id,
  title,
  iso,
  dateLabel: `${bsLine(iso)}, ${weekdayName(iso)}`,
  time,
  place,
});

/** the wedding day: Saturday 5 December 2026, 11:00 in Kathmandu */
export const NEPAL_DEMO_WEDDING_DATE = "2026-12-05";

export const NEPALI_DEMO_WEDDING: WeddingData = {
  invocation: "॥ श्री गणेशाय नमः ॥",
  heading: "शुभ विवाह",
  mantra: ["मङ्गलम् भगवान् विष्णुः", "मङ्गलम् गरुडध्वजः।", "मङ्गलम् पुण्डरीकाक्षः", "मङ्गलाय तनो हरिः॥"],
  introTitle: "हार्दिक निमन्त्रणा",
  salutation: "आदरणीय आफन्तजन, इष्टमित्र तथा शुभचिन्तकहरू,",
  introBody:
    "हाम्रा प्रिय सुपुत्र तथा सुपुत्रीको शुभ विवाहको पावन अवसरमा यहाँको गरिमामय उपस्थितिका साथै नवविवाहित वर–वधूलाई शुभाशीर्वाद प्रदान गरिदिनुहुन सपरिवार हार्दिक निमन्त्रणा गर्दछौँ।",
  groom: { name: "आयुष्मान् रोशन अधिकारी", shortName: "रोशन अधिकारी", father: "श्री रामप्रसाद अधिकारी", mother: "श्रीमती सरस्वती अधिकारी", address: ["काठमाडौँ, नेपाल"] },
  bride: { name: "आयुष्मती सृष्टि शर्मा", shortName: "सृष्टि शर्मा", father: "श्री कृष्णप्रसाद शर्मा", mother: "श्रीमती लक्ष्मी शर्मा", address: ["ललितपुर, नेपाल"] },
  events: [
    ev("mehendi-haldi", "मेहन्दी तथा हल्दी समारोह", "2026-12-03", "दिउँसो २:०० बजे", "निवास"),
    ev("sangeet", "सङ्गीत तथा पारिवारिक भेटघाट", "2026-12-04", "साँझ ५:०० बजे", "निवास"),
    ev("janti", "जन्ती प्रस्थान", NEPAL_DEMO_WEDDING_DATE, "बिहान ९:०० बजे", "काठमाडौँ"),
    ev("vivah", "शुभ विवाह तथा पाणिग्रहण", NEPAL_DEMO_WEDDING_DATE, "बिहान ११:०० बजे", "शुभमङ्गल ब्याङ्क्वेट, ललितपुर"),
    ev("bhoj", "विवाह भोज", "2026-12-06", "दिउँसो १:०० बजेदेखि", "शुभमङ्गल ब्याङ्क्वेट, ललितपुर"),
  ],
  baraat: { departure: "बिहान ९:०० बजे", date: adLine(NEPAL_DEMO_WEDDING_DATE), from: "काठमाडौँ", destination: "शुभमङ्गल ब्याङ्क्वेट, ललितपुर" },
  contact: { name: "श्री रामप्रसाद अधिकारी", mobile: "9800000000" }, // a placeholder number
  closingMessage: "यहाँको गरिमामय उपस्थिति नै हाम्रो लागि अमूल्य उपहार हुनेछ।",
  closingBlessing: "॥ शुभ विवाह ॥",
  sealInitials: "RS",
  sound: false,
  nepal: {
    lang: "ne",
    startsAt: kathmanduInstant(NEPAL_DEMO_WEDDING_DATE, "11:00"),
    // no map link or coordinates are configured for the fictional venue, so the location button stays inactive until the host adds one
    map: { url: "", lat: null, lng: null },
    groomHonor: "आयुष्मान्",
    brideHonor: "आयुष्मती",
    copy: NEPAL_COPY_NE,
    en: NEPAL_COPY_EN,
  },
};

export const NEPALI_PRESET_ID = "nepali-wedding-demo";
