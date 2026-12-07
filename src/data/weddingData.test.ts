import { describe, expect, it } from "vitest";
import { graphemes, wordsWithSpaces } from "../components/motion/segment";
import { DEFAULT_WEDDING, dateOnly, encodeShared, normalizeWedding, readSharedFromHash, telHref } from "./weddingData";
import { TEMPLATES, TEMPLATE_SLUGS, isTemplateSlug } from "./templateRegistry";

describe("the family's wedding details", () => {
  const d = DEFAULT_WEDDING;

  it("carries the supplied text exactly", () => {
    expect(d.invocation).toBe("॥ श्री गणेशाय नमः ॥");
    expect(d.heading).toBe("शुभ विवाह");
    expect(d.mantra).toEqual(["वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।", "निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥"]);
    expect(d.introBody).toContain("चि. दीपु कुमार का शुभ विवाह आयु. सुमन कुमारी के साथ सुनिश्चित हुआ है");
    expect(d.groom).toMatchObject({ name: "चि. दीपु कुमार", father: "श्री प्रमोद साह", mother: "श्रीमती नौलखा देवी" });
    expect(d.groom.address).toEqual(["ग्राम, पोस्ट एवं थाना – पुनौरा धाम", "वार्ड नं. 04", "जिला – सीतामढ़ी, बिहार – 843302"]);
    expect(d.bride).toMatchObject({ name: "आयु. सुमन कुमारी", father: "श्री साहेब साह", mother: "श्रीमती काजल देवी" });
    expect(d.bride.address[d.bride.address.length - 1]).toBe("जिला – पूर्वी चम्पारण, बिहार – 845406");
    expect(d.contact).toEqual({ name: "श्री ललन साह", mobile: "8507518212" });
    expect(d.closingMessage).toBe("आपकी स्नेहमयी उपस्थिति एवं शुभाशीर्वाद ही हमारे लिए अमूल्य उपहार है।");
    expect(d.closingBlessing).toBe("॥ शुभ मंगलमय विवाह ॥");
  });

  it("lists the three ceremonies on their dates, with no invented times", () => {
    expect(d.events.map((e) => [e.title, e.dateLabel, e.iso])).toEqual([
      ["पूजा, मटकोर एवं हनुमान आराधना", "शनिवार, 05 दिसम्बर 2026", "2026-12-05"],
      ["शुभ विवाह", "रविवार, 06 दिसम्बर 2026", "2026-12-06"],
      ["दीप यज्ञ", "सोमवार, 07 दिसम्बर 2026", "2026-12-07"],
    ]);
    for (const e of d.events) expect(Object.keys(e).sort()).toEqual(["dateLabel", "id", "iso", "title"]);
    expect(d.baraat).toEqual({ departure: "संध्या 5:00 बजे", date: "06 दिसम्बर 2026", from: "पुनौरा धाम निवास", destination: "चक्की, हनुमान नगर" });
  });

  it("drops the weekday for the date on the card", () => {
    expect(dateOnly(d.events[1].dateLabel)).toBe("06 दिसम्बर 2026");
    expect(dateOnly("06 दिसम्बर 2026")).toBe("06 दिसम्बर 2026");
  });

  it("makes the phone number a tap-to-call link", () => {
    expect(telHref(d.contact.mobile)).toBe("tel:8507518212");
    expect(telHref("+91 85075 18212")).toBe("tel:+918507518212");
  });

  it("fills anything missing from a partial or damaged save with the original", () => {
    expect(normalizeWedding(null)).toEqual(d);
    expect(normalizeWedding({ groom: { shortName: "नया" } }).groom).toMatchObject({ shortName: "नया", father: d.groom.father });
    expect(normalizeWedding({ events: "broken" }).events).toEqual(d.events);
    expect(normalizeWedding({ sealInitials: "ABCDE" }).sealInitials).toBe("ABC");
  });

  it("round-trips through a shareable link", () => {
    const edited = { ...d, groom: { ...d.groom, shortName: "दीपु" } };
    const hash = `#d=${encodeShared(edited)}`;
    expect(readSharedFromHash(hash)).toEqual(edited);
    expect(readSharedFromHash("#nothing")).toBeNull();
    expect(readSharedFromHash("#d=%%%")).toBeNull();
  });
});

describe("Devanagari text is only split where it stays intact", () => {
  const sample = `${DEFAULT_WEDDING.introBody} ${DEFAULT_WEDDING.mantra.join(" ")} क्षत्रिय श्रीमती`;

  it("splits into clusters that join back to the original", () => {
    const parts = graphemes(sample);
    expect(parts.join("")).toBe(sample);
  });

  it("never starts a cluster with a vowel sign, a virama, a nukta or an anusvara", () => {
    const orphan = /^[ऀ-ःऺ-़ा-ॏ॑-ॗॢॣ]/;
    for (const g of graphemes(sample)) expect(g, JSON.stringify(g)).not.toMatch(orphan);
  });

  it("keeps a conjunct in one piece", () => {
    expect(graphemes("क्ष")).toEqual(["क्ष"]);
    expect(graphemes("श्री")).toEqual(["श्री"]);
  });

  it("splits words and keeps the spaces separate, so joining gives the input back", () => {
    expect(wordsWithSpaces("शुभ  विवाह").join("")).toBe("शुभ  विवाह");
    expect(wordsWithSpaces("शुभ विवाह")).toEqual(["शुभ", " ", "विवाह"]);
  });
});

describe("template registry", () => {
  it("has the eighteen routes: the five stationery ones, the three royal ones, Royal Peacock Wedding, the five Radha-Krishna ones, then the four Nepali ones", () => {
    expect([...TEMPLATE_SLUGS]).toEqual(["love-letters", "private-invitation", "royal-typewriter", "heritage-scroll", "royal-parchment", "royal-mandala", "peacock-palace", "bansuri-raag", "royal-peacock-classic", "eternal-divine-love", "vrindavan-darshan", "melody-of-love", "sacred-manuscript", "seven-sacred-promises", "royal-parchment-scroll", "royal-narsingha", "royal-heritage-scroll", "royal-peacock-scroll"]);
    expect(TEMPLATES.map((t) => t.slug)).toEqual([...TEMPLATE_SLUGS]);
    expect(new Set(TEMPLATES.map((t) => t.name)).size).toBe(18);
  });

  it("recognises only its own slugs", () => {
    expect(isTemplateSlug("royal-parchment")).toBe(true);
    expect(isTemplateSlug("nope")).toBe(false);
    expect(isTemplateSlug(undefined)).toBe(false);
  });
});
