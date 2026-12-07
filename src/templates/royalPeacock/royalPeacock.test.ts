import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_WEDDING, dateOnly, mainEvent } from "@/data/weddingData";
import { baraatDateLabel, computeDurations, derivePhase, firstNames, IMAGE_RATIO, parentsLine, SAFE, SCENES, sceneAt, sceneChars, scrollWeights, startsOf } from "./config";

const D = DEFAULT_WEDDING;

describe("Royal Peacock Wedding: timeline", () => {
  it("has the eleven scenes in order (the date reveal and the seven vows added to the nine of the film), on the right pictures, and the configured 129 seconds", () => {
    expect(SCENES.map((s) => s.id)).toEqual(["ganesh", "couple", "date", "formal", "groom", "bride", "program", "vows", "baraat", "contact", "blessing"]);
    expect(SCENES.map((s) => s.base)).toEqual([8, 9, 8, 14, 10, 10, 15, 27, 10, 8, 10]);
    expect(SCENES.find((s) => s.id === "vows")?.steps).toBe(7);
    expect(SCENES.reduce((a, s) => a + s.base, 0)).toBe(129);
    expect(SCENES[0].image).toBe("ganesh");
    expect(SCENES.slice(1).every((s) => s.image === "background")).toBe(true);
  });

  it("never makes a scene shorter than configured, and gives long text the time to be read", () => {
    const d = computeDurations(D, false);
    SCENES.forEach((s, i) => expect(d[i]).toBeGreaterThanOrEqual(s.base));
    expect(d[0]).toBe(8); // the opening has no text to extend it
    const long = { ...D, introBody: D.introBody.repeat(3) };
    expect(computeDurations(long, false)[3]).toBeGreaterThan(d[3]);
    // a phone gets a little longer to read the same words
    expect(computeDurations(D, true)[3]).toBeGreaterThan(d[3]);
  });

  it("finds the scene a point of the timeline belongs to", () => {
    const starts = startsOf(computeDurations(D, false));
    expect(starts[0]).toBe(0);
    expect(sceneAt(0, starts)).toBe(0);
    expect(sceneAt(starts[4], starts)).toBe(4);
    expect(sceneAt(starts[4] - 0.01, starts)).toBe(3);
    expect(sceneAt(9999, starts)).toBe(SCENES.length - 1);
  });

  it("gives scroll mode more room for the long scenes", () => {
    const w = scrollWeights(computeDurations(D, false));
    expect(Math.min(...w)).toBeGreaterThanOrEqual(1);
    expect(Math.max(...w)).toBeLessThanOrEqual(4);
    expect(w[SCENES.findIndex((s) => s.id === "vows")]).toBeGreaterThan(3); // the seven vows get the most room
    expect(w[3]).toBeGreaterThan(w[9]); // a long paragraph gets more than the contact card
  });
});

describe("Royal Peacock Wedding: state", () => {
  const base = { loaded: true, view: "cinematic" as const, playing: true, transitioning: false, done: false };
  it("reports one explicit phase", () => {
    expect(derivePhase({ ...base, loaded: false })).toBe("loading");
    expect(derivePhase(base)).toBe("playing");
    expect(derivePhase({ ...base, playing: false })).toBe("paused");
    expect(derivePhase({ ...base, transitioning: true })).toBe("transitioning");
    expect(derivePhase({ ...base, playing: false, done: true })).toBe("completed");
    expect(derivePhase({ ...base, view: "reading" })).toBe("reading");
    expect(derivePhase({ ...base, view: "scroll" })).toBe("ready");
    // being paused wins over a transition that is still finishing
    expect(derivePhase({ ...base, playing: false, transitioning: true })).toBe("paused");
  });
});

describe("Royal Peacock Wedding: the words come from the one wedding", () => {
  it("shows the supplied facts exactly", () => {
    expect(D.groom.name).toBe("चि. दीपु कुमार");
    expect(D.bride.name).toBe("आयु. सुमन कुमारी");
    expect(mainEvent(D)?.dateLabel).toBe("रविवार, 06 दिसम्बर 2026");
    expect(dateOnly(mainEvent(D)?.dateLabel ?? "")).toBe("06 दिसम्बर 2026");
    expect(firstNames(D)).toBe("दीपु एवं सुमन");
    expect(parentsLine(D.groom, "सुपुत्र")).toBe("सुपुत्र – श्री प्रमोद साह एवं श्रीमती नौलखा देवी");
    expect(parentsLine(D.bride, "सुपुत्री")).toBe("सुपुत्री – श्री साहेब साह एवं श्रीमती काजल देवी");
    expect(baraatDateLabel(D)).toBe("रविवार, 06 दिसम्बर 2026");
    expect(D.baraat.departure).toBe("संध्या 5:00 बजे");
    expect(D.events.map((e) => e.dateLabel)).toEqual(["शनिवार, 05 दिसम्बर 2026", "रविवार, 06 दिसम्बर 2026", "सोमवार, 07 दिसम्बर 2026"]);
    expect(D.contact).toEqual({ name: "श्री ललन साह", mobile: "8507518212" });
  });

  it("counts text for every scene but the opening, whose words are in the picture", () => {
    expect(sceneChars("ganesh", D)).toBe(0);
    SCENES.filter((s) => s.id !== "ganesh" && s.id !== "date" && s.id !== "vows").forEach((s) => expect(sceneChars(s.id, D), s.id).toBeGreaterThan(10));
    // the date and the vows are night scenes drawn over the stage, with no text of their own to count
    expect(sceneChars("date", D) + sceneChars("vows", D)).toBe(0);
  });
});

describe("Royal Peacock Wedding: the two images and nothing else", () => {
  const dir = path.join(process.cwd(), "public/assets/royal-peacock-classic");
  it("has exactly the two pictures (each as the supplied png and a same-size webp), plus a readme", () => {
    const files = readdirSync(dir).sort();
    expect(files).toEqual(["README.md", "ganesh-intro.png", "ganesh-intro.webp", "wedding-background.png", "wedding-background.webp"]);
    files.forEach((f) => expect(statSync(path.join(dir, f)).size).toBeGreaterThan(100));
  });

  it("keeps the 16:9 ratio of both pictures (1672 x 941) and a text area that clears the painted heading and the peacocks", () => {
    for (const f of ["ganesh-intro.png", "wedding-background.png"]) {
      const b = readFileSync(path.join(dir, f));
      expect(b.readUInt32BE(16)).toBe(1672); // PNG header: width then height
      expect(b.readUInt32BE(20)).toBe(941);
    }
    expect(IMAGE_RATIO).toBeCloseTo(1672 / 941, 5);
    expect(SAFE.top).toBeGreaterThanOrEqual(38); // the painted heading ends at about 37%
    expect(SAFE.left).toBeGreaterThanOrEqual(22); // the flowers reach in to about 22%
    expect(SAFE.bottom).toBeGreaterThanOrEqual(9); // the lower border is at about 91%
  });

  it("references no other artwork from its source", () => {
    const srcDir = path.join(process.cwd(), "src/templates/royalPeacock");
    const text = readdirSync(srcDir).map((f) => readFileSync(path.join(srcDir, f), "utf8")).join("\n");
    const urls = [...text.matchAll(/["'(]\/(?:assets|stationery|luxe|images)[^"')\s]*\.(?:png|jpe?g|webp|svg|gif|avif)/g)].map((m) => m[0].replace(/^["'(]/, ""));
    expect([...new Set(urls)].sort()).toEqual(["/assets/royal-peacock-classic/ganesh-intro.png", "/assets/royal-peacock-classic/ganesh-intro.webp", "/assets/royal-peacock-classic/wedding-background.png", "/assets/royal-peacock-classic/wedding-background.webp"]);
  });
});
