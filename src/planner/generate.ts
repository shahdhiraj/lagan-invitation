/**
 * The deterministic plan: events, checklist, budget split, vendor needs, assumptions and risks, built from the
 * onboarding answers. The same input gives the same plan, with or without an AI provider.
 * It proposes no ceremony times: auspicious timings come from the family's own advisor.
 */
import type { Locale } from "../lib/types.ts";
import { suggestedAllocation, type PackageService } from "./data.ts";
import { estimateCost, type Estimate } from "./finance.ts";
import { label, tri, type Tri } from "./labels.ts";
import { placeBySlug } from "./places.ts";
import { EVENT_KEYS } from "./types.ts";
import type { Answers, PlannedEvent, Task, WeddingEventItem } from "./types.ts";

export function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

/** today in Nepal (UTC+05:45), so the countdown does not depend on the device's timezone */
export function nepalTodayIso(now = Date.now()): string {
  return new Date(now + (5 * 60 + 45) * 60_000).toISOString().slice(0, 10);
}

/** the date used to schedule tasks: the exact date, the 15th of an approximate month, or none */
export function planningDate(a: Pick<Answers, "dateMode" | "date" | "month">): string {
  if (a.dateMode === "exact" && a.date) return a.date;
  if (a.dateMode === "month" && a.month) return `${a.month}-15`;
  return "";
}

/** the events to start from when the couple has not picked any */
export function defaultEvents(a: Answers): PlannedEvent[] {
  const keys = a.traditions.includes("mithila") || a.traditions.includes("madhesi")
    ? ["matkor", "haldi", "janti", "wedding", "bidai", "reception"]
    : a.traditions.includes("muslim") || a.traditions.includes("christian")
      ? ["engagement", "wedding", "reception"]
      : ["engagement", "mehendi", "wedding", "reception"];
  return keys.map((key) => ({ key, name: "", date: "", guests: 0 }));
}

export const eventName = (e: { key: string; name: string }, lang: Locale) => e.name || label("event", e.key, lang);

export function planEvents(a: Answers, lang: Locale): Omit<WeddingEventItem, "id">[] {
  const chosen = a.events.length ? a.events : defaultEvents(a);
  const main = a.dateMode === "exact" ? a.date : "";
  const order = (k: string) => {
    const i = (EVENT_KEYS as readonly string[]).indexOf(k);
    return i < 0 ? EVENT_KEYS.length : i;
  };
  return [...chosen]
    .sort((x, y) => (x.date || "9999").localeCompare(y.date || "9999") || order(x.key) - order(y.key))
    .map((e) => ({
      key: e.key,
      name: eventName(e, lang),
      // only the wedding itself takes the wedding date; other ceremonies keep the date the family gives them
      date: e.date || (e.key === "wedding" ? main : ""),
      start: "",
      end: "",
      venue: "",
      venueSlug: "",
      guests: e.guests || (e.key === "wedding" || e.key === "reception" ? a.guests : 0),
      coordinator: "",
      vendors: "",
      equipment: "",
      catering: "",
      notes: "",
    }));
}

/* ---------- checklist ---------- */

type Rule = { stage: Task["stage"]; days: number; category: string; high?: boolean; title: Tri; when?: (a: Answers) => boolean };

const has = (a: Answers, ...events: string[]) => (a.events.length ? a.events : defaultEvents(a)).some((e) => events.includes(e.key));
const tradition = (a: Answers, ...t: string[]) => a.traditions.some((x) => t.includes(x));
const guestsOver = (a: Answers, n: number) => a.guests > n;

const RULES: Rule[] = [
  { stage: "six_months", days: -180, category: "other", high: true, title: ["Agree the total budget and who contributes what", "कुल बजेट र कसले कति दिने टुंग्याउनुहोस्", "कुल बजट और किसका कितना योगदान होगा, तय करें"] },
  { stage: "six_months", days: -180, category: "ritual", high: true, title: ["Ask your family advisor or pandit for auspicious dates and timings", "पण्डित वा घरका ज्येष्ठसँग साइत र समय सोध्नुहोस्", "पंडित या बड़ों से शुभ मुहूर्त पूछें"], when: (a) => !tradition(a, "christian", "muslim") },
  { stage: "six_months", days: -170, category: "other", title: ["Draft the guest list for both families", "दुवै परिवारको पाहुना सूची बनाउनुहोस्", "दोनों परिवारों की मेहमान सूची बनाएँ"] },
  { stage: "six_months", days: -160, category: "venue_catering", high: true, title: ["Visit venues and book one", "भेन्यु हेरेर बुक गर्नुहोस्", "वेन्यू देखकर बुक करें"] },
  { stage: "six_months", days: -150, category: "photography", title: ["Shortlist photographers and videographers", "फोटो तथा भिडियोग्राफर छान्नुहोस्", "फ़ोटो और वीडियोग्राफ़र चुनें"] },
  { stage: "three_months", days: -90, category: "venue_catering", high: true, title: ["Confirm the menu and the per-plate terms in writing", "मेनु र प्रति प्लेट सर्त लिखित पक्का गर्नुहोस्", "मेनू और प्रति थाली शर्तें लिखित में पक्की करें"] },
  { stage: "three_months", days: -90, category: "decoration", title: ["Choose the decorator and mandap design", "सजावटकर्ता र मण्डप डिजाइन छान्नुहोस्", "सजावटकर्ता और मंडप डिज़ाइन चुनें"] },
  { stage: "three_months", days: -85, category: "clothing", title: ["Order wedding clothes and jewellery", "विवाहको लुगा र गहना अर्डर गर्नुहोस्", "शादी के कपड़े और गहने ऑर्डर करें"] },
  { stage: "three_months", days: -80, category: "makeup", title: ["Book the makeup artist", "मेकअप आर्टिस्ट बुक गर्नुहोस्", "मेकअप आर्टिस्ट बुक करें"] },
  { stage: "three_months", days: -75, category: "mehendi", title: ["Book the mehendi artist", "मेहेन्दी आर्टिस्ट बुक गर्नुहोस्", "मेहंदी आर्टिस्ट बुक करें"], when: (a) => has(a, "mehendi") },
  { stage: "three_months", days: -75, category: "music", title: ["Book panche baja or the band for the janti", "जन्तीका लागि पञ्चे बाजा बुक गर्नुहोस्", "बारात के लिए बैंड या पंचे बाजा बुक करें"], when: (a) => has(a, "janti") },
  { stage: "three_months", days: -70, category: "transport", title: ["Arrange janti buses and the couple's car", "जन्ती बस र दुलहा–दुलहीको गाडी मिलाउनुहोस्", "बारात की बस और दूल्हा-दुल्हन की गाड़ी तय करें"], when: (a) => has(a, "janti") || a.needTransport > 0 },
  { stage: "three_months", days: -70, category: "accommodation", title: ["Reserve rooms for guests coming from outside", "बाहिरबाट आउने पाहुनाका लागि कोठा रोक्नुहोस्", "बाहर से आने वाले मेहमानों के लिए कमरे रोकें"], when: (a) => a.needAccommodation > 0 || a.destination },
  { stage: "three_months", days: -60, category: "ritual", title: ["Confirm the ritual list and who brings the samagri", "विधि सूची र सामग्री कसले ल्याउने पक्का गर्नुहोस्", "रस्मों की सूची और सामग्री की ज़िम्मेदारी तय करें"] },
  { stage: "three_months", days: -60, category: "ritual", title: ["Plan Matkor with the women of the family", "घरका महिलासँग मटकोरको तयारी गर्नुहोस्", "घर की महिलाओं के साथ मटकोर की तैयारी करें"], when: (a) => has(a, "matkor") },
  { stage: "three_months", days: -60, category: "ritual", title: ["Prepare Supari and Bhoj arrangements with elders", "ज्येष्ठसँग सुपारी र भोजको तयारी गर्नुहोस्", "बड़ों के साथ सुपारी और भोज की तैयारी करें"], when: (a) => tradition(a, "newari") },
  { stage: "one_month", days: -35, category: "invitations", high: true, title: ["Send invitations and collect replies", "निम्तो पठाएर जवाफ सङ्कलन गर्नुहोस्", "निमंत्रण भेजें और जवाब लें"] },
  { stage: "one_month", days: -30, category: "makeup", title: ["Do the makeup and hair trial", "मेकअप र कपालको ट्रायल गर्नुहोस्", "मेकअप और हेयर ट्रायल करें"] },
  { stage: "one_month", days: -28, category: "other", title: ["Give family members their duties for each ceremony", "हरेक कार्यक्रमको जिम्मेवारी बाँड्नुहोस्", "हर समारोह की ज़िम्मेदारी बाँटें"] },
  { stage: "one_month", days: -25, category: "other", title: ["Check the venue's parking, generator and washrooms for your guest count", "पाहुना अनुसार पार्किङ, जेनेरेटर र शौचालय जाँच्नुहोस्", "मेहमानों के हिसाब से पार्किंग, जनरेटर और शौचालय जाँचें"], when: (a) => guestsOver(a, 250) },
  { stage: "final_week", days: -7, category: "venue_catering", high: true, title: ["Send the final guest count to the venue and caterer", "भेन्यु र क्याटररलाई अन्तिम पाहुना संख्या दिनुहोस्", "वेन्यू और कैटरर को आख़िरी मेहमान संख्या दें"] },
  { stage: "final_week", days: -5, category: "other", title: ["Reconfirm every vendor's arrival time", "सबै सेवा प्रदायकको आउने समय पुनः पक्का गर्नुहोस्", "सभी वेंडर के पहुँचने का समय दोबारा पक्का करें"] },
  { stage: "final_week", days: -3, category: "other", title: ["Prepare envelopes for balance payments", "बाँकी भुक्तानीको खाम तयार पार्नुहोस्", "बकाया भुगतान के लिफ़ाफ़े तैयार करें"] },
  { stage: "final_week", days: -2, category: "other", title: ["Make the seating plan", "बस्ने व्यवस्था मिलाउनुहोस्", "बैठने की व्यवस्था बनाएँ"] },
  { stage: "wedding_day", days: 0, category: "other", high: true, title: ["Give the run sheet to one coordinator", "दिनको कार्यतालिका एक संयोजकलाई दिनुहोस्", "दिन का कार्यक्रम एक समन्वयक को दें"] },
  { stage: "after", days: 7, category: "other", title: ["Settle remaining payments and keep the receipts", "बाँकी भुक्तानी गरी रसिद राख्नुहोस्", "बाकी भुगतान करें और रसीद रखें"] },
  { stage: "after", days: 14, category: "other", title: ["Register the marriage at the ward office", "वडा कार्यालयमा विवाह दर्ता गर्नुहोस्", "वार्ड कार्यालय में विवाह पंजीकरण कराएँ"] },
  { stage: "after", days: 21, category: "photography", title: ["Choose album photos", "एल्बमका फोटो छान्नुहोस्", "एल्बम की तस्वीरें चुनें"] },
];

/**
 * The checklist for these answers. With a date, each task gets a due date counted back from it (never earlier than
 * today); without one, tasks carry only their stage.
 */
export function generateChecklist(a: Answers, lang: Locale, today: string): Omit<Task, "id">[] {
  const date = planningDate(a);
  return RULES.filter((r) => !r.when || r.when(a)).map((r) => {
    let due = "";
    if (date) {
      due = addDaysIso(date, r.days);
      if (r.days < 0 && due < today) due = today < date ? today : "";
    }
    return {
      title: tri(r.title, lang), description: "", assignee: "", due, stage: r.stage, category: r.category, priority: r.high ? "high" : "normal", status: "todo", eventId: "", vendor: "", notes: "",
    };
  });
}

/* ---------- the plan ---------- */

export type Risk = { code: "no_date" | "short_notice" | "no_budget" | "over_estimate" | "no_city" | "large_guest_count" | "no_guests"; amount?: number; days?: number };

export function servicesFor(a: Answers): PackageService[] {
  const out: PackageService[] = ["venue_catering", "decoration", "photo_video", "bridal_makeup", "ritual", "invitation"];
  if (has(a, "mehendi")) out.push("mehendi");
  if (has(a, "janti")) out.push("panche_baja", "transport");
  else if (a.needTransport > 0) out.push("transport");
  if (has(a, "reception")) out.push("dj_sound");
  if (a.needAccommodation > 0 || a.destination) out.push("accommodation");
  if (a.destination || a.level === "premium") out.push("planner");
  return out;
}

/** what the couple ticked, or the suggestion until they have; what the family already has is left out */
export function chosenServices(a: Answers): PackageService[] {
  const picked = a.servicesPicked || a.services.length || a.arranged.length ? a.services : servicesFor(a);
  return picked.filter((s) => !a.arranged.includes(s));
}

export const mealCount = (events: { key: string }[]) => Math.max(1, events.filter((e) => e.key === "wedding" || e.key === "reception").length);

export type Plan = {
  answers: Answers;
  city: string;
  date: string;
  events: Omit<WeddingEventItem, "id">[];
  checklist: Omit<Task, "id">[];
  services: PackageService[];
  estimate: Estimate | null;
  allocation: Record<string, number>;
  risks: Risk[];
};

export function generatePlan(a: Answers, lang: Locale, today: string): Plan {
  const events = planEvents(a, lang);
  const services = chosenServices(a);
  const mealEvents = mealCount(events);
  const estimate = a.guests ? estimateCost({ guests: a.guests, level: a.level, mealEvents, services }) : null;
  const date = planningDate(a);
  const risks: Risk[] = [];
  if (!a.guests) risks.push({ code: "no_guests" });
  if (!date) risks.push({ code: "no_date" });
  else if (daysBetween(today, date) < 90) risks.push({ code: "short_notice", days: Math.max(0, daysBetween(today, date)) });
  if (!a.budget) risks.push({ code: "no_budget" });
  else if (estimate && estimate.plan > a.budget) risks.push({ code: "over_estimate", amount: estimate.plan - a.budget });
  if (!a.city) risks.push({ code: "no_city" });
  if (a.guests > 600) risks.push({ code: "large_guest_count" });
  return {
    answers: a,
    city: placeBySlug(a.city)?.slug ?? a.city,
    date,
    events,
    checklist: generateChecklist(a, lang, today),
    services,
    estimate,
    allocation: suggestedAllocation(a.budget),
    risks,
  };
}
