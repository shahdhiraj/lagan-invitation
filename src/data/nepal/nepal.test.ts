import { existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_WEDDING, mainEvent, normalizeWedding } from "@/data/weddingData";
import { WEDDING_PRESETS } from "@/data/weddingPresets";
import { validateReply } from "@/lib/nepalReplies";
import { buildIcs } from "@/templates/nepal/actions";
import { buildNepalView, countdownText, mapHref } from "@/templates/nepal/view";
import { UI } from "./strings";
import { NEPAL_DEMO_WEDDING_DATE, NEPALI_DEMO_WEDDING, NEPALI_PRESET_ID } from "./preset";
import { BS_FIRST_YEAR, BS_LAST_YEAR, adLine, adToBs, bsLine, bsToAd, countdownParts, kathmanduInstant, kathmanduWallClock, nepaliDigits, validateDatePair, weekdayName } from "./calendar";

describe("Bikram Sambat conversion", () => {
  it("agrees with the three independent facts the table is checked against: the new year of 2082, 2083 and 2084 BS", () => {
    expect(bsToAd({ y: 2082, m: 1, d: 1 })).toBe("2025-04-14");
    expect(bsToAd({ y: 2083, m: 1, d: 1 })).toBe("2026-04-14");
    expect(bsToAd({ y: 2084, m: 1, d: 1 })).toBe("2027-04-14");
    expect(adToBs("2026-04-14")).toEqual({ y: 2083, m: 1, d: 1 });
  });

  it("round-trips every day of the supported years", () => {
    let day = bsToAd({ y: BS_FIRST_YEAR, m: 1, d: 1 });
    expect(day).toBe("2024-04-13");
    const end = bsToAd({ y: BS_LAST_YEAR, m: 12, d: 30 }) as string;
    let n = 0;
    while (day && day <= end && n < 4000) {
      const bs = adToBs(day);
      expect(bs, day).not.toBeNull();
      expect(bsToAd(bs!), day).toBe(day);
      const next = new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
      day = next;
      n++;
    }
    expect(n).toBeGreaterThan(2000);
  });

  it("never guesses outside its table or for a day that does not exist", () => {
    expect(adToBs("2020-01-01")).toBeNull();
    expect(adToBs("2040-01-01")).toBeNull();
    expect(adToBs("2026-02-31")).toBeNull();
    expect(adToBs("nonsense")).toBeNull();
    expect(bsToAd({ y: 2083, m: 8, d: 30 })).toBeNull(); // Mangsir 2083 has 29 days
    expect(bsToAd({ y: 2083, m: 13, d: 1 })).toBeNull();
  });

  it("flags the pairing in the supplied demo text (20 Mangsir 2083, Saturday, 5 December 2026), which is a day out", () => {
    // 5 December 2026 is a Saturday and is 19 Mangsir 2083; 20 Mangsir 2083 is Sunday 6 December
    const written = validateDatePair({ bs: { y: 2083, m: 8, d: 20 }, ad: "2026-12-05", weekday: "शनिबार" });
    expect(written.ok).toBe(false);
    expect(written.expectedBs).toEqual({ y: 2083, m: 8, d: 19 });
    expect(bsToAd({ y: 2083, m: 8, d: 20 })).toBe("2026-12-06");
    const fixed = validateDatePair({ bs: { y: 2083, m: 8, d: 19 }, ad: "2026-12-05", weekday: "शनिबार" });
    expect(fixed.ok).toBe(true);
    expect(validateDatePair({ ad: "2026-12-05", weekday: "आइतबार" }).ok).toBe(false);
  });

  it("prints Nepali numerals and names", () => {
    expect(nepaliDigits("2083 / 05:07")).toBe("२०८३ / ०५:०७");
    expect(bsLine("2026-12-05", "ne", true)).toBe("२०८३ साल मङ्सिर १९ गते");
    expect(bsLine("2026-12-03")).toBe("२०८३ मङ्सिर १७ गते");
    expect(bsLine("2026-12-05", "en")).toBe("19 Mangsir 2083 BS");
    expect(adLine("2026-12-05")).toBe("५ डिसेम्बर २०२६");
    expect(adLine("2026-12-05", "en")).toBe("5 December 2026");
    expect(weekdayName("2026-12-05")).toBe("शनिबार");
    expect(weekdayName("2026-12-03")).toBe("बिहीबार");
    expect(bsLine("2040-01-01")).toBe("");
  });
});

describe("Asia/Kathmandu time and the countdown", () => {
  const start = Date.parse(kathmanduInstant(NEPAL_DEMO_WEDDING_DATE, "11:00"));
  it("writes the instant with the +05:45 offset, which is 05:15 UTC", () => {
    expect(kathmanduInstant("2026-12-05", "11:00")).toBe("2026-12-05T11:00:00+05:45");
    expect(new Date(start).toISOString()).toBe("2026-12-05T05:15:00.000Z");
    expect(kathmanduWallClock(start)).toEqual({ date: "2026-12-05", hhmm: "11:00" });
  });

  it("counts down to it and then reports the wedding has begun", () => {
    const c = countdownParts(start, start - (3 * 86400 + 4 * 3600 + 5 * 60 + 6) * 1000);
    expect(c).toEqual({ done: false, days: 3, hours: 4, minutes: 5, seconds: 6 });
    expect(countdownParts(start, start).done).toBe(true);
    expect(countdownParts(start, start + 1000).done).toBe(true);
    expect(countdownParts(NaN, start).done).toBe(true);
    expect(countdownText(c, "ne")).toEqual({ days: "०३", hours: "०४", minutes: "०५", seconds: "०६" });
    expect(countdownText(c, "en")).toEqual({ days: "03", hours: "04", minutes: "05", seconds: "06" });
  });
});

describe("the Nepali demo preset", () => {
  const d = NEPALI_DEMO_WEDDING;
  it("is registered as a reusable preset", () => {
    expect(WEDDING_PRESETS.map((p) => p.id)).toContain(NEPALI_PRESET_ID);
    expect(WEDDING_PRESETS.find((p) => p.id === NEPALI_PRESET_ID)?.data).toBe(d);
  });

  it("carries the supplied demo content, in Nepali", () => {
    expect(d.groom.shortName).toBe("रोशन अधिकारी");
    expect(d.bride.shortName).toBe("सृष्टि शर्मा");
    expect(d.groom.father).toBe("श्री रामप्रसाद अधिकारी");
    expect(d.bride.mother).toBe("श्रीमती लक्ष्मी शर्मा");
    expect(d.events.map((e) => e.title)).toEqual(["मेहन्दी तथा हल्दी समारोह", "सङ्गीत तथा पारिवारिक भेटघाट", "जन्ती प्रस्थान", "शुभ विवाह तथा पाणिग्रहण", "विवाह भोज"]);
    expect(d.events.map((e) => e.time)).toEqual(["दिउँसो २:०० बजे", "साँझ ५:०० बजे", "बिहान ९:०० बजे", "बिहान ११:०० बजे", "दिउँसो १:०० बजेदेखि"]);
    expect(d.nepal?.copy.venueName).toBe("शुभमङ्गल ब्याङ्क्वेट");
    expect(d.nepal?.copy.countdownDone).toBe("हाम्रो वैवाहिक यात्रा सुरु भयो।");
    expect(d.nepal?.copy.rsvpSuccess).toBe("यहाँको प्रतिक्रियाका लागि हार्दिक धन्यवाद!");
    expect(d.nepal?.lang).toBe("ne");
  });

  it("has every date derived from, and agreeing with, its Gregorian date: Bikram Sambat, weekday and the machine-readable instant", () => {
    d.events.forEach((e) => {
      const v = validateDatePair({ ad: e.iso });
      expect(v.ok, e.id).toBe(true);
      expect(e.dateLabel, e.id).toBe(`${bsLine(e.iso)}, ${weekdayName(e.iso)}`);
      expect(bsToAd(adToBs(e.iso)!), e.id).toBe(e.iso);
    });
    expect(d.events.map((e) => weekdayName(e.iso))).toEqual(["बिहीबार", "शुक्रबार", "शनिबार", "शनिबार", "आइतबार"]);
    expect(mainEvent(d)?.iso).toBe("2026-12-05");
    expect(d.nepal?.startsAt).toBe("2026-12-05T11:00:00+05:45");
    expect(Date.parse(d.nepal!.startsAt)).toBe(Date.parse("2026-12-05T05:15:00Z"));
  });

  it("does not configure a map for the fictional venue, so the location action has nothing to open", () => {
    expect(d.nepal?.map).toEqual({ url: "", lat: null, lng: null });
    expect(mapHref(d.nepal!)).toBe("");
    expect(mapHref({ ...d.nepal!, map: { url: "https://maps.example/x", lat: null, lng: null } })).toBe("https://maps.example/x");
    expect(mapHref({ ...d.nepal!, map: { url: "javascript:alert(1)", lat: 27.5, lng: 85.3 } })).toBe("https://www.google.com/maps/search/?api=1&query=27.5,85.3");
  });

  it("leaves the customer's own data alone: the original wedding has no Nepali extras, and the preset is a separate object", () => {
    expect(DEFAULT_WEDDING.nepal).toBeUndefined();
    expect(d).not.toBe(DEFAULT_WEDDING);
    expect(DEFAULT_WEDDING.groom.shortName).toBe("दीपु कुमार");
  });

  it("survives the stored/shared round trip, filling anything missing", () => {
    const back = normalizeWedding(JSON.parse(JSON.stringify(d)));
    expect(back.nepal?.startsAt).toBe(d.nepal?.startsAt);
    expect(back.events[3].time).toBe("बिहान ११:०० बजे");
    expect(back.events[3].place).toBe("शुभमङ्गल ब्याङ्क्वेट, ललितपुर");
    const partial = normalizeWedding({ nepal: { startsAt: "2027-01-01T10:00:00+05:45", copy: { venueName: "Hall" } } });
    expect(partial.nepal?.copy.venueName).toBe("Hall");
    expect(partial.nepal?.copy.rsvpSuccess).toBe(d.nepal?.copy.rsvpSuccess);
    expect(partial.nepal?.en.groomName).toBe("Roshan Adhikari");
    expect(normalizeWedding({}).nepal).toBeUndefined();
  });
});

describe("the view both templates read", () => {
  it("prints the date three ways, in Nepali by default", () => {
    const v = buildNepalView(NEPALI_DEMO_WEDDING, "ne");
    expect(v.dateBs).toBe("२०८३ साल मङ्सिर १९ गते");
    expect(v.weekday).toBe("शनिबार");
    expect(v.dateAd).toBe("५ डिसेम्बर २०२६");
    expect(v.startsAt).toBe("2026-12-05T11:00:00+05:45");
    expect(v.events.map((e) => e.date)).toEqual(["२०८३ मङ्सिर १७ गते", "२०८३ मङ्सिर १८ गते", "२०८३ मङ्सिर १९ गते", "२०८३ मङ्सिर १९ गते", "२०८३ मङ्सिर २० गते"]);
    expect(v.venue.time).toBe("बिहान ११:०० बजे");
    expect(v.t.openInvitation).toBe("निमन्त्रणा खोल्नुहोस्");
    expect(v.groom.parents).toBe("सुपुत्र – श्री रामप्रसाद अधिकारी तथा श्रीमती सरस्वती अधिकारी");
  });

  it("switches to the English alternatives, and falls back to Nepali where there is none", () => {
    const v = buildNepalView(NEPALI_DEMO_WEDDING, "en");
    expect(v.groom.name).toBe("Roshan Adhikari");
    expect(v.dateBs).toBe("19 Mangsir 2083 BS");
    expect(v.events[0].title).toBe("Mehendi and Haldi ceremony");
    expect(v.events[0].time).toBe("2:00 PM");
    expect(v.t.getDirections).toBe("Get directions");
    expect(v.copy.venueName).toBe("Shubhamangal Banquet");
    const noEnglish = buildNepalView({ ...NEPALI_DEMO_WEDDING, events: [...NEPALI_DEMO_WEDDING.events, { id: "x", title: "नयाँ", dateLabel: "", iso: "2026-12-07", time: "सायं", place: "घर" }] }, "en");
    expect(noEnglish.events[5].title).toBe("नयाँ");
  });

  it("works for a wedding saved without the Nepali extras, without carrying the demo family into it", () => {
    const v = buildNepalView(DEFAULT_WEDDING, "ne");
    const text = JSON.stringify(v);
    expect(text).not.toContain("रोशन");
    expect(text).not.toContain("सृष्टि");
    expect(text).not.toContain("अधिकारी");
    expect(v.groom.name).toBe("दीपु कुमार");
    expect(v.dateBs).toContain("मङ्सिर");
    expect(v.startsAt).toBe("2026-12-06T11:00:00+05:45");
  });

  it("has every interface word in both languages", () => {
    expect(Object.keys(UI.en).sort()).toEqual(Object.keys(UI.ne).sort());
    expect(UI.ne.scrollToExplore).toBe("तल स्क्रोल गर्नुहोस्");
    expect(UI.ne.brideGroom).toBe("वर–वधू");
    expect(UI.ne.program).toBe("माङ्गलिक कार्यक्रम");
    expect(UI.ne.saveTheDate).toBe("मिति सुरक्षित गर्नुहोस्");
    expect(UI.ne.playMusic).toBe("सङ्गीत बजाउनुहोस्");
    expect(UI.ne.pauseMusic).toBe("सङ्गीत रोक्नुहोस्");
    expect(UI.ne.backToTop).toBe("माथि जानुहोस्");
    expect(UI.ne.thankYou).toBe("हार्दिक धन्यवाद");
    expect(UI.ne.submit).toBe("उपस्थिति पुष्टि गर्नुहोस्");
    Object.values(UI.ne).forEach((s) => expect(s.length).toBeGreaterThan(0));
  });
});

describe("the calendar file and the RSVP", () => {
  it("writes an .ics that starts at 11:00 in Kathmandu (05:15 UTC) and lasts four hours", () => {
    const v = buildNepalView(NEPALI_DEMO_WEDDING, "ne");
    const ics = buildIcs(v, "https://example.test/i")!;
    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded).toContain("DTSTART:20261205T051500Z");
    expect(unfolded).toContain("DTEND:20261205T091500Z");
    expect(unfolded).toContain("SUMMARY:शुभ विवाह: रोशन अधिकारी & सृष्टि शर्मा");
    expect(ics.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 76)).toBe(true);
    expect(buildIcs({ ...v, startsMs: NaN }, "x")).toBeNull();
  });

  it("validates a reply and accepts Nepali numerals in the mobile number", () => {
    const t = UI.ne;
    const bad = validateReply({ name: "", mobile: "12", guests: "0", status: "", wish: "" }, t);
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(Object.keys(bad.errors).sort()).toEqual(["mobile", "name", "status"]);
    const yes = validateReply({ name: "  हरि   प्रसाद ", mobile: "९८४१२३४५६७", guests: "३", status: "yes", wish: "  शुभकामना " }, t);
    expect(yes.ok).toBe(true);
    if (yes.ok) expect(yes.reply).toEqual({ name: "हरि प्रसाद", mobile: "9841234567", status: "yes", guests: 3, wish: "शुभकामना" });
    const tooMany = validateReply({ name: "Hari", mobile: "9841234567", guests: "30", status: "yes", wish: "" }, t);
    expect(tooMany.ok).toBe(false);
    const no = validateReply({ name: "Hari", mobile: "+977 9841234567", guests: "", status: "no", wish: "" }, t);
    expect(no.ok && no.reply.guests).toBe(0);
  });
});

describe("the two supplied pictures, cut into layers", () => {
  const dir = (n: string) => path.join(process.cwd(), "public/assets", n);
  it("keeps each source picture and the layers the templates draw", () => {
    ["source-scroll.png", "roller-top.webp", "roller-bottom.webp", "tassel-left.webp", "tassel-right.webp", "edge-left.webp", "edge-right.webp", "paper.webp"].forEach((f) => expect(existsSync(path.join(dir("royal-parchment-scroll"), f)), f).toBe(true));
    ["source-banner.png", "banner-top.webp", "banner-bottom.webp", "border-left.png", "border-right.png", "musician-left.webp", "musician-right.webp", "outer.webp"].forEach((f) => expect(existsSync(path.join(dir("royal-narsingha"), f)), f).toBe(true));
  });
});
