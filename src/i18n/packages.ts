/** The words of the package pages and the estimate document, [English, Nepali, Hindi]. */
import type { Locale } from "../lib/types.ts";
import type { BillLine } from "../planner/estimateBill.ts";
import { label, tri, type Tri } from "../planner/labels.ts";

const words = <K extends string>(t: Record<K, Tri>) => t;

const W = words({
  listNote: ["Figures are estimated planning allowances, not quotations or market averages. Photos are illustrations.", "रकम योजनाका अनुमान हुन्, कोटेशन वा बजार औसत होइन। फोटो उदाहरण मात्र हुन्।", "राशियाँ अनुमानित हैं, कोटेशन या बाज़ार औसत नहीं। तस्वीरें केवल उदाहरण हैं।"],
  estimated: ["Estimated", "अनुमानित", "अनुमानित"],
  included: ["What's included", "के-के समावेश छ", "क्या-क्या शामिल है"],
  ceremonies: ["Ceremonies you might plan (families differ)", "सम्भावित कार्यक्रम (घरअनुसार फरक)", "संभावित समारोह (हर परिवार में अलग)"],
  customise: ["View and customise", "विवरण हेरेर मिलाउनुहोस्", "विवरण देखें और बदलें"],
  startOwn: ["Choose your own", "आफैँ छान्नुहोस्", "ख़ुद चुनें"],
  serviceCount: ["{n} services", "{n} सेवा", "{n} सेवाएँ"],
  photoBy: ["Photo", "फोटो", "तस्वीर"],
  savedTitle: ["Your saved estimates", "तपाईंका सेभ गरिएका अनुमान", "आपके सहेजे हुए अनुमान"],
  savedHere: ["Saved in this browser only.", "यही ब्राउजरमा मात्र सेभ हुन्छ।", "केवल इसी ब्राउज़र में सहेजे जाते हैं।"],
  open: ["Open", "खोल्नुहोस्", "खोलें"],
  confirmDelete: ["Delete this saved estimate?", "यो सेभ गरिएको अनुमान हटाउने?", "यह सहेजा हुआ अनुमान हटाएँ?"],

  basics: ["Guests and level", "पाहुना र स्तर", "मेहमान और स्तर"],
  services: ["Choose your services", "सेवा छान्नुहोस्", "अपनी सेवाएँ चुनें"],
  options: ["Details and options", "विवरण र विकल्प", "विवरण और विकल्प"],
  ask: ["Ask the provider", "प्रदायकलाई सोध्नुहोस्", "वेंडर से पूछें"],
  find: ["Find providers", "प्रदायक खोज्नुहोस्", "वेंडर खोजें"],
  levelRow: ["Level", "स्तर", "स्तर"],
  sameLevel: ["Same as above", "माथिकै जस्तो", "ऊपर जैसा"],
  qty: ["Quantity", "परिमाण", "मात्रा"],
  rate: ["Your rate each (Rs.)", "तपाईंको प्रति एकाइ दर (रु.)", "आपकी प्रति इकाई दर (रु.)"],
  rateHint: ["Empty uses the planning allowance.", "खाली छोडे योजना अनुमान लिइन्छ।", "ख़ाली छोड़ने पर अनुमान लगेगा।"],
  rateNone: ["No allowance for this. Enter a rate to include it in the total.", "यसको अनुमान छैन। जम्मामा जोड्न दर लेख्नुहोस्।", "इसका अनुमान नहीं है। कुल में जोड़ने के लिए दर भरें।"],
  note: ["Your choice or note", "तपाईंको रोजाइ वा टिप्पणी", "आपकी पसंद या टिप्पणी"],
  notePh: ["e.g. marigold mandap, veg menu", "जस्तै: सयपत्री मण्डप, शाकाहारी मेनु", "जैसे: गेंदे का मंडप, शाकाहारी मेनू"],
  ownItems: ["Your own items", "तपाईंका थप शीर्षक", "आपकी अपनी मदें"],
  ownHint: ["Clothes, jewellery, sweets, gifts or anything else.", "लुगा, गहना, मिठाई, उपहार वा अन्य।", "कपड़े, गहने, मिठाई, उपहार या कुछ और।"],
  itemName: ["Item", "शीर्षक", "मद"],
  addItem: ["Add an item", "शीर्षक थप्नुहोस्", "मद जोड़ें"],
  removeItem: ["Remove item", "शीर्षक हटाउनुहोस्", "मद हटाएँ"],
  details: ["Your details", "तपाईंको विवरण", "आपका विवरण"],
  client: ["Prepared for (names)", "कसका लागि (नाम)", "किसके लिए (नाम)"],
  phone: ["Phone", "फोन", "फ़ोन"],
  date: ["Wedding date", "विवाह मिति", "विवाह की तारीख़"],
  place: ["Venue or city", "भेन्यु वा सहर", "वेन्यू या शहर"],
  notes: ["Notes", "टिप्पणी", "टिप्पणी"],
  adjust: ["Discount, charges and advance", "छुट, शुल्क र बैना", "छूट, शुल्क और अग्रिम"],
  contingency: ["Add 5% contingency", "५% आकस्मिक रकम थप्नुहोस्", "5% आकस्मिक राशि जोड़ें"],
  contingencyLine: ["Contingency (5%)", "आकस्मिक (५%)", "आकस्मिक (5%)"],
  discount: ["Discount (Rs.)", "छुट (रु.)", "छूट (रु.)"],
  servicePct: ["Service charge (%)", "सेवा शुल्क (%)", "सेवा शुल्क (%)"],
  taxPct: ["Tax (%)", "कर (%)", "कर (%)"],
  advance: ["Advance planned (Rs.)", "योजना गरिएको बैना (रु.)", "नियोजित अग्रिम (रु.)"],

  docTitle: ["Your document", "तपाईंको कागजात", "आपका दस्तावेज़"],
  kindEstimate: ["Cost estimate", "खर्च अनुमान", "खर्च अनुमान"],
  kindRequest: ["Quotation request", "कोटेशन अनुरोध", "कोटेशन अनुरोध"],
  madeOn: ["Prepared on", "तयार मिति", "तैयार करने की तारीख़"],
  package: ["Package", "प्याकेज", "पैकेज"],
  colItem: ["Item", "शीर्षक", "मद"],
  colQty: ["Qty", "संख्या", "मात्रा"],
  colRate: ["Rate", "दर", "दर"],
  colAmount: ["Amount", "रकम", "राशि"],
  ownFigure: ["your rate", "तपाईंको दर", "आपकी दर"],
  allowance: ["allowance", "अनुमान", "अनुमान"],
  toQuote: ["Not priced", "मूल्य राखिएको छैन", "मूल्य नहीं"],
  subtotal: ["Subtotal", "उपजम्मा", "उप-योग"],
  serviceCharge: ["Service charge", "सेवा शुल्क", "सेवा शुल्क"],
  tax: ["Tax", "कर", "कर"],
  total: ["Total", "जम्मा", "कुल"],
  advanceLine: ["Advance", "बैना", "अग्रिम"],
  discountLine: ["Discount", "छुट", "छूट"],
  balance: ["Balance", "बाँकी", "बाकी"],
  range: ["Likely range", "सम्भावित दायरा", "संभावित सीमा"],
  disclaimer: ["This is a planning estimate prepared by the couple on Lagan. It is not a quotation, bill, receipt or booking from any provider. Confirm every price in writing.", "यो लगनमा आफैँ तयार गरिएको योजना अनुमान हो। कुनै प्रदायकको कोटेशन, बिल, रसिद वा बुकिङ होइन। हरेक मूल्य लिखित पक्का गर्नुहोस्।", "यह लगन पर स्वयं तैयार किया गया योजना अनुमान है। किसी वेंडर का कोटेशन, बिल, रसीद या बुकिंग नहीं। हर मूल्य लिखित में पक्का करें।"],
  requestBody: ["Please quote your rates for the items below, with taxes, service charge, what is included, payment terms and how long the quotation is valid.", "कृपया तलका शीर्षकको दर, कर, सेवा शुल्क, के-के समावेश, भुक्तानी सर्त र कोटेशन मान्य अवधि लेखिदिनुहोस्।", "कृपया नीचे दी गई मदों की दरें, कर, सेवा शुल्क, क्या शामिल है, भुगतान की शर्तें और कोटेशन की वैधता लिखें।"],
  empty: ["Tick a service or add an item to see the document.", "कागजात हेर्न सेवा छान्नुहोस् वा शीर्षक थप्नुहोस्।", "दस्तावेज़ देखने के लिए सेवा चुनें या मद जोड़ें।"],

  pdf: ["Download PDF", "PDF डाउनलोड", "PDF डाउनलोड"],
  pdfHint: ["In the window that opens, choose “Save as PDF”.", "खुल्ने विन्डोमा “Save as PDF” छान्नुहोस्।", "खुलने वाली विंडो में “Save as PDF” चुनें।"],
  save: ["Save estimate", "अनुमान सेभ गर्नुहोस्", "अनुमान सहेजें"],
  savedOk: ["Saved in this browser.", "यही ब्राउजरमा सेभ भयो।", "इस ब्राउज़र में सहेज लिया।"],
  saveFailed: ["This browser would not save it. Download the PDF instead.", "ब्राउजरले सेभ गर्न सकेन। PDF डाउनलोड गर्नुहोस्।", "ब्राउज़र सहेज नहीं सका। PDF डाउनलोड करें।"],
  toWedding: ["Save to my wedding", "मेरो विवाहमा सेभ गर्नुहोस्", "मेरी शादी में सहेजें"],
  toWeddingOk: ["Added to your wedding under Quotations, as a draft.", "तपाईंको विवाहको कोटेशनमा ड्राफ्टका रूपमा थपियो।", "आपकी शादी के कोटेशन में ड्राफ़्ट के रूप में जुड़ गया।"],
  toWeddingHave: ["This exact estimate is already in your wedding.", "यही अनुमान तपाईंको विवाहमा पहिल्यै छ।", "यही अनुमान आपकी शादी में पहले से है।"],
  needSignIn: ["Sign in to keep it with your wedding.", "विवाहसँगै राख्न साइन इन गर्नुहोस्।", "शादी के साथ रखने के लिए साइन इन करें।"],
  signIn: ["Sign in", "साइन इन", "साइन इन"],
  myEstimate: ["My own estimate", "मेरो आफ्नै अनुमान", "मेरा अपना अनुमान"],
  reset: ["Start again", "फेरि सुरु गर्नुहोस्", "फिर से शुरू करें"],
  confirmReset: ["Clear your changes to this package?", "यो प्याकेजका परिवर्तन हटाउने?", "इस पैकेज के बदलाव हटाएँ?"],
  seeDoc: ["See the document", "कागजात हेर्नुहोस्", "दस्तावेज़ देखें"],
});

export type PackageText = Record<keyof typeof W, string>;

const cache: Partial<Record<Locale, PackageText>> = {};

export function packageText(lang: Locale): PackageText {
  return (cache[lang] ??= Object.fromEntries(Object.entries(W).map(([k, v]) => [k, tri(v as Tri, lang)])) as PackageText);
}

/** what a bill line is called in the reader's language; the couple's own items keep their own words */
export function lineName(l: BillLine, lang: Locale): string {
  if (l.kind === "service" && l.service) return label("service", l.service, lang);
  return l.kind === "contingency" ? packageText(lang).contingencyLine : l.name;
}
