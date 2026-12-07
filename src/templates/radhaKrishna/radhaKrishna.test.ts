import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DEFAULT_WEDDING } from "@/data/weddingData";
import { ARTWORK, chapterAt, chapterSeconds, cumulative, IMAGE_RATIO, poseAt, progressOf, SAFE, segmentBody, SPECS, TEMPLATE_IDS, totalWeight } from "./config";

describe("Radha-Krishna templates: the five specs", () => {
  it("has the five templates, each with its own motion character", () => {
    expect(TEMPLATE_IDS).toEqual(["eternal-divine-love", "vrindavan-darshan", "melody-of-love", "sacred-manuscript", "seven-sacred-promises"]);
    const keys = TEMPLATE_IDS.map((id) => `${SPECS[id].swap}|${SPECS[id].camera}|${SPECS[id].open}|${SPECS[id].tempo}`);
    expect(new Set(keys).size).toBe(5); // no two share the same combination of swap, camera, opening and tempo
    expect(SPECS["melody-of-love"].tempo).toBeGreaterThan(SPECS["eternal-divine-love"].tempo);
    expect(SPECS["sacred-manuscript"].open).toBe("clip");
    expect(SPECS["vrindavan-darshan"].camera).toBe("journey");
  });

  it("gives Seven Sacred Promises exactly the seven named chapters of the brief", () => {
    const s = SPECS["seven-sacred-promises"];
    expect(s.chapters.map((c) => c.label)).toEqual(["मंगल आरंभ", "पावन बंधन", "परिवार का आशीर्वाद", "सप्रेम निमंत्रण", "मांगलिक उत्सव", "शुभ यात्रा", "प्रेम और आशीर्वाद"]);
    expect(s.namedMarkers).toBe(true);
  });

  it("gives Vrindavan Darshan the nine chapters of the brief, in order, with the date reveal and the vows added", () => {
    expect(SPECS["vrindavan-darshan"].chapters.map((c) => c.id)).toEqual(["opening", "invocation", "couple", "date", "formal", "groom", "bride", "program", "vows", "baraat", "closing"]);
  });

  it("gives every template the date reveal and the sacred fire with seven vows (Seven Sacred Promises inside its seven chapters)", () => {
    for (const id of TEMPLATE_IDS) {
      const cs = SPECS[id].chapters;
      const hasDate = cs.some((c) => c.id === "date" || c.id === "coupledate");
      const vows = cs.find((c) => c.id === "vows" || c.id === "programvows");
      expect(hasDate, id).toBe(true);
      expect(vows, id).toBeTruthy();
      expect(vows?.steps, id).toBeGreaterThanOrEqual(7);
    }
    expect(SPECS["seven-sacred-promises"].chapters).toHaveLength(7);
  });

  it("spends auto scroll time by what a chapter holds", () => {
    const vows = SPECS["eternal-divine-love"].chapters.find((c) => c.id === "vows")!;
    expect(chapterSeconds(vows)).toBeGreaterThanOrEqual(7 * 3.5); // each vow is on screen long enough to read
    const slow = SPECS["melody-of-love"];
    const formal = slow.chapters.find((c) => c.id === "formal")!;
    expect(chapterSeconds(formal, slow.tempo)).toBeGreaterThan(chapterSeconds(formal, 1));
  });

  it("covers all the wedding information in every template", () => {
    for (const id of TEMPLATE_IDS) {
      const ids = SPECS[id].chapters.map((c) => c.id);
      const alias: Record<string, string> = { couple: "coupledate", program: "programvows" }; // Seven Sacred Promises keeps its seven chapters
      for (const needed of ["couple", "formal", "program", "baraat"]) expect(ids.includes(needed as never) || ids.includes(alias[needed] as never), `${id} lacks ${needed}`).toBe(true);
      // groom and bride (their own chapters, or the shared "families" one), contact and the blessing (alone or inside a closing chapter)
      expect(ids.includes("groom") || ids.includes("families"), id).toBe(true);
      expect(ids.some((x) => ["contact", "closing", "promise"].includes(x)), id).toBe(true);
      expect(ids.some((x) => ["blessing", "closing", "promise"].includes(x)), id).toBe(true);
    }
  });
});

describe("Radha-Krishna templates: scroll maths", () => {
  const chapters = SPECS["eternal-divine-love"].chapters;
  it("finds the chapter and step for any scroll progress, and is reversible", () => {
    expect(chapterAt(0, chapters)).toMatchObject({ i: 0, step: 0 });
    expect(chapterAt(1, chapters).i).toBe(chapters.length - 1);
    const total = totalWeight(SPECS["eternal-divine-love"]);
    const start = cumulative(chapters);
    const formal = chapters.findIndex((c) => c.id === "formal");
    const mid1 = (start[formal] + chapters[formal].weight * 0.25) / total;
    const mid2 = (start[formal] + chapters[formal].weight * 0.75) / total;
    expect(chapterAt(mid1, chapters)).toMatchObject({ i: formal, step: 0 });
    expect(chapterAt(mid2, chapters)).toMatchObject({ i: formal, step: 1 });
    // up again: the same positions give the same answers
    expect(chapterAt(mid1, chapters)).toMatchObject({ i: formal, step: 0 });
  });

  it("lands inside the chapter it is asked for", () => {
    for (const id of TEMPLATE_IDS) {
      const cs = SPECS[id].chapters;
      cs.forEach((_, i) => expect(chapterAt(progressOf(i, cs), cs)).toMatchObject({ i, step: 0 }));
    }
  });

  it("does not make the page needlessly long", () => {
    for (const id of TEMPLATE_IDS) expect(totalWeight(SPECS[id])).toBeLessThan(21);
  });
});

describe("Radha-Krishna templates: the formal invitation keeps its exact words", () => {
  const body = DEFAULT_WEDDING.introBody;
  it("splits only after a full stop and joins back to the original text", () => {
    const segs = segmentBody(body, 2);
    expect(segs).toHaveLength(2);
    expect(segs.join(" ")).toBe(body);
    expect(segs[0].endsWith("।")).toBe(true);
    expect(segs[0]).toContain("सुनिश्चित हुआ है।");
    expect(segs[1]).toContain("अनुगृहीत करें।");
  });
  it("leaves a one-sentence message whole", () => {
    expect(segmentBody("एक ही वाक्य है।", 2)).toEqual(["एक ही वाक्य है।"]);
  });
});

describe("Radha-Krishna templates: the camera stays inside the brief", () => {
  it("never scales outside 0.97 to 1.015, moves more than 8px, or lets the light leave 0.02 to 0.07", () => {
    for (const kind of ["drift", "journey", "still"] as const) {
      for (let k = 0; k <= 100; k++) {
        const p = poseAt(kind, k / 100);
        expect(p.scale).toBeGreaterThanOrEqual(0.97 - 1e-9);
        expect(p.scale).toBeLessThanOrEqual(1.015 + 1e-9);
        expect(Math.abs(p.x)).toBeLessThanOrEqual(8);
        expect(Math.abs(p.y)).toBeLessThanOrEqual(8);
        expect(p.lo).toBeGreaterThanOrEqual(0.02 - 1e-9);
        expect(p.lo).toBeLessThanOrEqual(0.07 + 1e-9);
      }
    }
  });
  it("starts the journey small and pulls back to the whole composition at the end", () => {
    expect(poseAt("journey", 0).scale).toBeCloseTo(0.97, 3);
    expect(poseAt("journey", 0.82).scale).toBeCloseTo(1.015, 3);
    expect(poseAt("journey", 1).scale).toBeCloseTo(1, 3);
    expect(poseAt("journey", 1).x).toBeCloseTo(0, 3);
  });
});

describe("Radha-Krishna templates: one picture only", () => {
  const dir = path.join(process.cwd(), "public/assets/radha-krishna");
  it("has the supplied artwork (png as supplied, same-pixel webp) and a readme, and nothing else", () => {
    expect(readdirSync(dir).sort()).toEqual(["README.md", "radha-krishna-wedding.png", "radha-krishna-wedding.webp"]);
    const b = readFileSync(path.join(dir, "radha-krishna-wedding.png"));
    expect(b.readUInt32BE(16)).toBe(1672);
    expect(b.readUInt32BE(20)).toBe(941);
    expect(IMAGE_RATIO).toBeCloseTo(1672 / 941, 5);
  });
  it("sets Melody of Love on the parchment-and-peacocks picture (the Royal Peacock file, not a copy) and the other four on the painting", () => {
    expect(SPECS["melody-of-love"].art).toBe("peacock");
    expect(ARTWORK.peacock.webp).toBe("/assets/royal-peacock-classic/wedding-background.webp");
    for (const id of TEMPLATE_IDS.filter((x) => x !== "melody-of-love")) expect(SPECS[id].art, id).toBe("radha");
    expect(readdirSync(path.join(process.cwd(), "public/assets/royal-peacock-classic"))).toContain("wedding-background.webp");
  });
  it("keeps words clear of the figures (left 46%) and the flowers (right 20%)", () => {
    expect(SAFE.left).toBeGreaterThanOrEqual(46);
    expect(SAFE.right).toBeGreaterThanOrEqual(20);
    expect(SAFE.top).toBeGreaterThanOrEqual(40);
  });
  it("references no other artwork from its source", () => {
    const srcDir = path.join(process.cwd(), "src/templates/radhaKrishna");
    const text = readdirSync(srcDir).map((f) => readFileSync(path.join(srcDir, f), "utf8")).join("\n");
    const urls = [...text.matchAll(/["'(]\/(?:assets|stationery|luxe|images)[^"')\s]*\.(?:png|jpe?g|webp|svg|gif|avif)/g)].map((m) => m[0].replace(/^["'(]/, ""));
    expect([...new Set(urls)].sort()).toEqual(["/assets/radha-krishna/radha-krishna-wedding.png", "/assets/radha-krishna/radha-krishna-wedding.webp", "/assets/royal-peacock-classic/wedding-background.webp"]);
  });
});
