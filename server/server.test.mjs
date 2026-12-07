// @vitest-environment node
/**
 * Regression tests for the API server's robustness and the public enquiry contract. Each run starts the real server
 * (production mode, a throwaway SQLite file, a free port) and talks to it over HTTP and raw TCP.
 *
 * The first two blocks guard against crashes found in the 2 December 2026 release QA: a single request could stop the
 * whole process (an unparsable request target, and an oversized body whose socket was gone when the error was answered).
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MARKETPLACE_ENABLED, PLANNER_ENABLED } from "../src/lib/features.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let proc;
let base;
let dir;
let stderr = "";

const freePort = () =>
  new Promise((resolve) => {
    const s = net.createServer();
    s.listen(0, "127.0.0.1", () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

beforeAll(async () => {
  dir = mkdtempSync(path.join(tmpdir(), "lagan-server-test-"));
  const port = await freePort();
  base = `http://127.0.0.1:${port}`;
  proc = spawn(process.execPath, ["server/index.mjs"], {
    cwd: ROOT,
    env: { ...process.env, NODE_ENV: "production", PORT: String(port), LAGAN_DB: path.join(dir, "t.db"), LAGAN_DEMO: "1", SITE_URL: "", TRUST_PROXY: "" },
    stdio: ["ignore", "ignore", "pipe"],
  });
  proc.stderr.on("data", (d) => (stderr += d));
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${base}/api/health`)).ok) return;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`server did not start: ${stderr}`);
}, 20_000);

afterAll(() => {
  proc?.kill();
  try {
    rmSync(dir, { recursive: true, force: true });
  } catch {
    /* Windows may still hold the WAL file for a moment */
  }
});

/** one raw HTTP request on its own connection; resolves with the status line ("" if the connection died) */
const raw = (text) =>
  new Promise((resolve) => {
    const s = net.connect(Number(new URL(base).port), "127.0.0.1", () => s.write(text));
    let out = "";
    s.on("data", (d) => (out += d));
    s.on("error", () => resolve(""));
    s.on("close", () => resolve(out.split("\r\n")[0]));
    setTimeout(() => s.destroy(), 2000);
  });
const alive = async () => (await fetch(`${base}/api/health`, { headers: { connection: "close" } })).status === 200;
const post = (body, headers = {}) => fetch(`${base}/api/enquiries`, { method: "POST", headers: { "content-type": "application/json", connection: "close", ...headers }, body: JSON.stringify(body) });

describe("one request cannot stop the server", () => {
  it.each(["http://[", "//[", "http://x:99999/", "/%E0%A4%A"])("answers 400 to the request target %s and stays up", async (target) => {
    expect(await raw(`GET ${target} HTTP/1.1\r\nHost: localhost\r\nConnection: close\r\n\r\n`)).toMatch(/^HTTP\/1\.1 400/);
    expect(await alive()).toBe(true);
  });

  it("refuses an Origin: null mutation with 403, not a 500", async () => {
    const status = await raw("POST /api/enquiries HTTP/1.1\r\nHost: localhost\r\nOrigin: null\r\nContent-Type: application/json\r\nContent-Length: 2\r\nConnection: close\r\n\r\n{}");
    expect(status).toMatch(/^HTTP\/1\.1 403/);
    expect(await alive()).toBe(true);
  });

  it("answers an announced oversize body with 413 and closes that connection", async () => {
    const r = await fetch(`${base}/api/enquiries`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ message: "y".repeat(120_000) }) });
    expect(r.status).toBe(413);
    expect(r.headers.get("connection")).toBe("close");
    expect(await alive()).toBe(true);
  });

  it("survives a chunked oversize upload with no Content-Length", async () => {
    const chunk = new TextEncoder().encode("z".repeat(10_000));
    const body = new ReadableStream({
      start(c) {
        for (let i = 0; i < 30; i++) c.enqueue(chunk);
        c.close();
      },
    });
    await fetch(`${base}/api/enquiries`, { method: "POST", headers: { "content-type": "application/json" }, body, duplex: "half" }).then((r) => r.text()).catch(() => {});
    expect(await alive()).toBe(true);
    expect(stderr).not.toMatch(/TypeError|Unhandled/);
  });
});

describe("public enquiries tell the truth", () => {
  const ok = { name: "Test Visitor", phone: "9800000099", message: "Automated test enquiry" };

  it("a built-in sample business: stored, but reported as not delivered", async () => {
    const r = await post({ ...ok, vendorSlug: "aankha-studio" });
    expect(r.status).toBe(201);
    expect((await r.json()).delivered).toBe(false);
  });

  it("an approved account (the demo studio): delivered", async () => {
    const r = await post({ ...ok, vendorSlug: "demo-studio-lalitpur" });
    expect(r.status).toBe(201);
    expect((await r.json()).delivered).toBe(true);
  });

  it("an unknown vendor is refused instead of silently stored", async () => {
    const r = await post({ ...ok, vendorSlug: "no-such-vendor-anywhere" });
    expect(r.status).toBe(404);
    expect((await r.json()).error).toBe("vendor_not_found");
  });

  it("a forged X-Forwarded-Host does not pass the origin check without TRUST_PROXY", async () => {
    const r = await post({ ...ok, vendorSlug: "aankha-studio" }, { origin: "https://evil.example", "x-forwarded-host": "evil.example" });
    expect(r.status).toBe(403);
  });
});

describe("page metadata", async () => {
  const seo = await import("./seo.mjs");
  it.runIf(!MARKETPLACE_ENABLED)("marketplace switched off: vendor pages are 404s and leave the sitemap; home points to the invitations", () => {
    for (const p of ["/search", "/for-vendors", "/v/aankha-studio", "/venues/kathmandu"]) expect(seo.resolve(`/en${p}`, "").status, p).toBe(404);
    expect(seo.resolve("/en", "")).toMatchObject({ status: 200, canonicalPath: "/en/invitations" });
    const sitemap = seo.sitemapXml("https://example.test");
    expect(sitemap).toContain("https://example.test/en/invitations");
    for (const p of ["/en/search", "/for-vendors", "/v/"]) expect(sitemap, p).not.toContain(p);
  });
  it.runIf(MARKETPLACE_ENABLED)("home, search and for-vendors each have their own description", () => {
    for (const lang of ["en", "ne", "hi"]) {
      const d = ["", "/search", "/for-vendors"].map((p) => seo.resolve(`/${lang}${p}`, "").description);
      expect(new Set(d).size).toBe(3);
    }
  });
  it("design previews and the luxe sample carry the brand in the title", () => {
    expect(seo.resolve("/en/designs/himal", "").title).toMatch(/· Lagan$/);
    expect(seo.resolve("/ne/designs/himal", "").title).toMatch(/· लगन$/);
    expect(seo.resolve("/en/luxe", "").title).toMatch(/· Lagan$/);
  });
  it.runIf(!PLANNER_ENABLED)("planner switched off: its pages are 404s and leave the sitemap; guest RSVP links stay", () => {
    for (const p of ["/wedding-planner", "/wedding-planner/start", "/my-wedding", "/price-guide", "/venues", "/venues/compare", "/wedding-packages/newari", "/destination-weddings/kathmandu"]) {
      expect(seo.resolve(`/en${p}`, "").status, p).toBe(404);
    }
    expect(seo.resolve("/en/rsvp/abc123", "").status).toBe(200);
    const sitemap = seo.sitemapXml("https://example.test");
    for (const p of ["/price-guide", "/wedding-planner", "/wedding-packages", "/destination-weddings"]) expect(sitemap, p).not.toContain(p);
  });
  it.runIf(PLANNER_ENABLED)("planner pages: public ones are indexable, private ones are not, unknown ones are real 404s", () => {
    for (const p of ["/wedding-planner", "/price-guide", "/venues", "/wedding-packages/newari", "/destination-weddings/kathmandu"]) {
      expect(seo.resolve(`/en${p}`, ""), p).toMatchObject({ status: 200, index: true });
    }
    for (const p of ["/my-wedding", "/my-wedding/budget", "/rsvp/abc123", "/wedding-planner/results", "/wedding-planner/ai", "/venues/compare", "/destination-weddings/butwal"]) {
      expect(seo.resolve(`/ne${p}`, ""), p).toMatchObject({ status: 200, index: false });
    }
    for (const p of ["/wedding-planner/nope", "/wedding-packages/nope", "/destination-weddings/atlantis", "/venues/nope"]) {
      expect(seo.resolve(`/en${p}`, "").status, p).toBe(404);
    }
    expect(seo.resolve("/en/venues", "city=pokhara").index).toBe(false);
    const sitemap = seo.sitemapXml("https://example.test");
    expect(sitemap).toContain("https://example.test/en/price-guide");
    expect(sitemap).not.toContain("my-wedding");
    expect(seo.venueAlias("/en/venues/kathmandu")).toBe(null);
    expect(seo.venueAlias("/en/venues/compare")).toBe(null);
  });
  it("the stationery description counts the real templates", () => {
    expect(seo.resolve("/en/invitations/templates", "").description).not.toMatch(/^Nine /);
  });
});
