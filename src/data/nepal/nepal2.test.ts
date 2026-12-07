import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { mainEvent, normalizeWedding } from "@/data/weddingData";
import { WEDDING_PRESETS } from "@/data/weddingPresets";
import { TEMPLATES } from "@/data/templateRegistry";
import { buildNepalView } from "@/templates/nepal/view";
import { MOTION } from "@/templates/royalHeritage/motion";
import { adToBs, bsToAd, validateDatePair, weekdayName } from "./calendar";
import { NEPAL_PRESET_FOR, nepalPresetFor } from "./presets";
import { NEPALI_DEMO_WEDDING } from "./preset";
import { NEPALI_DEMO_WEDDING_2, NEPALI_PRESET_2_ID } from "./preset2";

describe("the second Nepali demo preset (Royal Heritage Scroll, Royal Peacock Scroll)", () => {
  const d = NEPALI_DEMO_WEDDING_2;

  it("is registered, and each Nepali template starts from its own preset", () => {
    expect(WEDDING_PRESETS.map((p) => p.id)).toContain(NEPALI_PRESET_2_ID);
    expect(nepalPresetFor("royal-heritage-scroll")).toBe(d);
    expect(nepalPresetFor("royal-peacock-scroll")).toBe(d);
    expect(nepalPresetFor("royal-parchment-scroll")).toBe(NEPALI_DEMO_WEDDING);
    expect(nepalPresetFor("royal-narsingha")).toBe(NEPALI_DEMO_WEDDING);
    expect(nepalPresetFor("love-letters")).toBeUndefined();
    expect(Object.keys(NEPAL_PRESET_FOR).sort()).toEqual(["royal-heritage-scroll", "royal-narsingha", "royal-parchment-scroll", "royal-peacock-scroll"]);
  });

  it("carries the supplied wording", () => {
    expect(d.groom.name).toBe("चि. आदित्य शर्मा");
    expect(d.bride.name).toBe("आयु. सृष्टि अधिकारी");
    expect(d.groom.father).toBe("श्री रमेश प्रसाद शर्मा");
    expect(d.bride.mother).toBe("श्रीमती सीता अधिकारी");
    expect(d.groom.address[0]).toBe("बूढानीलकण्ठ–८, काठमाडौं, नेपाल");
    expect(d.bride.address[0]).toBe("मध्यपुर थिमि–४, भक्तपुर, नेपाल");
    expect(d.heading).toBe("शुभ विवाह");
    expect(d.introTitle).toBe("मंगल परिणय समारोह");
    expect(d.nepal?.copy.venueName).toBe("शुभम पार्टी प्यालेस");
    expect(d.nepal?.copy.closingNote).toBe("यहाँको आगमन हाम्रो सौभाग्य हुनेछ।");
    expect(d.nepal?.copy.closingBless).toBe("॥ शुभ मंगलम् ॥");
    expect(d.events.map((e) => e.title)).toEqual(["हल्दी तथा मेहन्दी समारोह", "संगीत तथा सांस्कृतिक साँझ", "जन्ती प्रस्थान", "शुभ विवाह", "विवाह भोज"]);
    expect(d.events.map((e) => e.time)).toEqual(["दिउँसो २ बजे", "साँझ ६ बजे", "बिहान ९ बजे", "बिहान ११ बजे", "साँझ ५ बजे"]);
  });

  it("has the supplied programme days (18, 18, 19, 19, 20 Mangsir 2083), all consistent with the calendar", () => {
    const view = buildNepalView(d, "ne");
    expect(view.events.map((e) => e.date)).toEqual(["२०८३ मङ्सिर १८ गते", "२०८३ मङ्सिर १८ गते", "२०८३ मङ्सिर १९ गते", "२०८३ मङ्सिर १९ गते", "२०८३ मङ्सिर २० गते"]);
    d.events.forEach((e) => expect(validateDatePair({ ad: e.iso }).ok, e.id).toBe(true));
    expect(d.events.map((e) => weekdayName(e.iso))).toEqual(["शुक्रबार", "शुक्रबार", "शनिबार", "शनिबार", "आइतबार"]);
    expect(bsToAd({ y: 2083, m: 8, d: 18 })).toBe("2026-12-04");
    expect(adToBs(mainEvent(d)!.iso)).toEqual({ y: 2083, m: 8, d: 19 });
    expect(view.dateBs).toBe("२०८३ साल मङ्सिर १९ गते");
    expect(view.weekday).toBe("शनिबार");
    expect(view.startsAt).toBe("2026-12-05T11:00:00+05:45");
  });

  it("lays the parents out as relation, father, connector, mother", () => {
    const v = buildNepalView(d, "ne");
    expect(v.groom.lines).toEqual(["सुपुत्र", "श्री रमेश प्रसाद शर्मा", "एवं", "श्रीमती सुशीला शर्मा"]);
    expect(v.bride.lines).toEqual(["सुपुत्री", "श्री सुरेश प्रसाद अधिकारी", "एवं", "श्रीमती सीता अधिकारी"]);
    const en = buildNepalView(d, "en");
    expect(en.groom.name).toBe("Aditya Sharma");
    expect(en.groom.lines).toEqual(["Son of Shri Ramesh Prasad Sharma and Shrimati Sushila Sharma"]);
    expect(en.events[3].place).toBe("Shubham Party Palace, Kathmandu");
  });

  it("survives the stored round trip with its extra heading text, and the map stays unconfigured", () => {
    const back = normalizeWedding(JSON.parse(JSON.stringify(d)));
    expect(back.nepal?.copy.inviteHeading).toBe("सादर निमन्त्रणा");
    expect(back.nepal?.map).toEqual({ url: "", lat: null, lng: null });
    expect(back.groom.name).toBe(d.groom.name);
  });
});

describe("the Royal Heritage Scroll and Royal Peacock Scroll", () => {
  it("are registered as Nepali Royal templates", () => {
    const slugs = TEMPLATES.map((t) => t.slug);
    expect(slugs.slice(-2)).toEqual(["royal-heritage-scroll", "royal-peacock-scroll"]);
    expect(TEMPLATES.filter((t) => t.category === "Nepali Royal").length).toBe(4);
  });

  it("keep their mandala and peacock motion slow and below the brief's limits", () => {
    expect(MOTION.mandala.outer).toBeGreaterThanOrEqual(100);
    expect(MOTION.mandala.outer).toBeLessThanOrEqual(140);
    expect(MOTION.mandala.inner).toBeGreaterThanOrEqual(70);
    expect(MOTION.mandala.inner).toBeLessThanOrEqual(100);
    expect(MOTION.motifScale).toBe(1.03);
    expect(MOTION.peacock.head[0]).toBeGreaterThanOrEqual(3);
    expect(MOTION.peacock.tail[1]).toBeLessThanOrEqual(9);
    expect(MOTION.opening).toBeGreaterThanOrEqual(2.2);
    expect(MOTION.opening).toBeLessThanOrEqual(3);
    expect(MOTION.intro.total).toBeGreaterThanOrEqual(4);
    expect(MOTION.intro.total).toBeLessThanOrEqual(5);
    // the rings are symmetrical every 15 degrees (24 petals), so the finale can settle them without a jump
    expect(360 % MOTION.symmetry).toBe(0);
  });

  it("have the layers cut from the supplied reference", () => {
    const dir = path.join(process.cwd(), "public/assets/royal-heritage");
    ["source-reference.png", "roller-top.webp", "ganesh.webp", "kalash.webp", "peacock.webp", "README.md"].forEach((f) => expect(existsSync(path.join(dir, f)), f).toBe(true));
  });
});
