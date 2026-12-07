// Renders Lagan's own mark (the arch and marigold of src/components/BrandMark.tsx) into the browser icons and the
// 1200 x 630 link-preview image, with the local Chrome (no extra packages):
//   public/favicon.svg, public/favicon.ico (16/32/48), public/icons/apple-touch-icon.png (180),
//   public/icons/icon-192.png, icon-512.png, icon-maskable-512.png, public/og/lagan-1200x630.png
// Run again after changing the mark or the brand colours:  node scripts/gen-brand-icons.mjs
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CHROME = process.env.CHROME_PATH || "C:/Program Files/Google/Chrome/Application/chrome.exe";
const ACCENT = "#a8123a";
const GOLD = "#e8a317";
const BLUSH = "#fff6f7";
const INK = "#22141a";

// the same geometry as BrandMark: an arch, eight gold petals, an accent centre (34 x 34 view box)
const petals = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2;
  return `<circle cx="${(17 + Math.cos(a) * 4.5).toFixed(3)}" cy="${(16 + Math.sin(a) * 4.5).toFixed(3)}" r="3" fill="${GOLD}"/>`;
}).join("");
const markInner = `<path d="M6 31V17a11 11 0 0 1 22 0v14" fill="none" stroke="${ACCENT}" stroke-width="3" stroke-linecap="round"/>${petals}<circle cx="17" cy="16" r="2.6" fill="${ACCENT}"/>`;
const markSvg = (size, bg = null, pad = 0) => {
  const vb = 34 + pad * 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${-pad} ${-pad} ${vb} ${vb}">${bg ? `<rect x="${-pad}" y="${-pad}" width="${vb}" height="${vb}" fill="${bg}"/>` : ""}${markInner}</svg>`;
};

async function launch() {
  const port = 9399;
  const dir = mkdtempSync(path.join(tmpdir(), "lagan-icons-"));
  const proc = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, "--headless=new", "--disable-gpu", "--no-first-run", "about:blank"], { stdio: "ignore" });
  let targets = [];
  for (let i = 0; i < 50 && !targets.length; i++) {
    try {
      targets = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((t) => t.type === "page");
    } catch {
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  const ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const wait = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id && wait.has(d.id)) wait.get(d.id)(d.result), wait.delete(d.id);
  };
  const send = (method, params = {}) => new Promise((r) => (wait.set(++id, r), ws.send(JSON.stringify({ id, method, params }))));
  await send("Page.enable");
  return { send, close: () => (ws.close(), proc.kill()) };
}

async function shot(c, html, w, h, transparent) {
  await c.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await c.send("Emulation.setDefaultBackgroundColorOverride", { color: transparent ? { r: 0, g: 0, b: 0, a: 0 } : { r: 255, g: 255, b: 255, a: 1 } });
  await c.send("Page.navigate", { url: `data:text/html;charset=utf-8,${encodeURIComponent(html)}` });
  await new Promise((r) => setTimeout(r, 400));
  // wait for the web fonts themselves, not a fixed delay, so the wordmark is never a fallback face
  const fonts = await c.send("Runtime.evaluate", { expression: "document.fonts.ready.then(() => [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family).join(','))", awaitPromise: true, returnByValue: true });
  if (html.includes("@font-face")) console.log("fonts loaded:", fonts.result?.value || "(none)");
  const { data } = await c.send("Page.captureScreenshot", { format: "png", clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  return Buffer.from(data, "base64");
}
/** the Google Fonts CSS with every font file inlined, so the page renders in the real faces without network access of its own */
async function inlineFonts(cssUrl) {
  const ua = { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36" };
  let css = await (await fetch(cssUrl, { headers: ua })).text();
  for (const url of new Set(css.match(/https:\/\/fonts\.gstatic\.com\/[^)]+\.woff2/g) ?? [])) {
    const b64 = Buffer.from(await (await fetch(url)).arrayBuffer()).toString("base64");
    css = css.split(url).join(`data:font/woff2;base64,${b64}`);
  }
  return css;
}
const page = (body, css = "") => `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}${css}</style></head><body>${body}</body></html>`;

/** an .ico holding PNG images (supported by every current browser and by Windows) */
function ico(pngs) {
  const header = Buffer.alloc(6 + 16 * pngs.length);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  let offset = header.length;
  pngs.forEach(({ size, buf }, i) => {
    const e = 6 + i * 16;
    header.writeUInt8(size >= 256 ? 0 : size, e);
    header.writeUInt8(size >= 256 ? 0 : size, e + 1);
    header.writeUInt16LE(1, e + 4);
    header.writeUInt16LE(32, e + 6);
    header.writeUInt32LE(buf.length, e + 8);
    header.writeUInt32LE(offset, e + 12);
    offset += buf.length;
  });
  return Buffer.concat([header, ...pngs.map((p) => p.buf)]);
}

const out = (p) => path.join(ROOT, "public", p);
mkdirSync(out("icons"), { recursive: true });
mkdirSync(out("og"), { recursive: true });
writeFileSync(out("favicon.svg"), markSvg(34).replace(/ width="34" height="34"/, ""));

const c = await launch();
const icoPngs = [];
for (const size of [16, 32, 48]) icoPngs.push({ size, buf: await shot(c, page(markSvg(size, null, 0.5)), size, size, true) });
writeFileSync(out("favicon.ico"), ico(icoPngs));
writeFileSync(out("icons/apple-touch-icon.png"), await shot(c, page(markSvg(180, BLUSH, 5)), 180, 180, false)); // iOS fills transparency with black
writeFileSync(out("icons/icon-192.png"), await shot(c, page(markSvg(192, null, 2)), 192, 192, true));
writeFileSync(out("icons/icon-512.png"), await shot(c, page(markSvg(512, null, 2)), 512, 512, true));
writeFileSync(out("icons/icon-maskable-512.png"), await shot(c, page(markSvg(512, BLUSH, 10)), 512, 512, false)); // the safe zone is the inner 80%

// the link preview: the mark, the wordmark and the tagline in the site's own fonts and colours
const og = page(
  `<div class="og"><div class="mark">${markSvg(300)}</div><div class="txt"><div class="word">Lagan <span class="deva">लगन</span></div><div class="tag">Wedding vendors across Nepal</div><div class="sub">Venues · Photographers · Caterers · Online invitations</div></div></div>`,
  `${await inlineFonts("https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Geist:wght@400;500&family=Rozha+One&display=block")}
   .sub{white-space:nowrap}
   .og{box-sizing:border-box;width:1200px;height:630px;display:flex;align-items:center;gap:56px;padding:0 90px;background:radial-gradient(120% 140% at 0% 0%,#fdedf0 0%,${BLUSH} 55%,#ffffff 100%);border-bottom:14px solid ${ACCENT}}
   .mark{flex:none;width:300px;height:300px}
   .word{font:400 132px/1 'Instrument Serif',serif;color:${INK};letter-spacing:-0.02em}
   .deva{font:400 84px/1 'Rozha One',serif;color:${ACCENT};margin-left:18px}
   .tag{margin-top:22px;font:500 44px/1.15 'Geist',system-ui,sans-serif;color:${ACCENT}}
   .sub{margin-top:18px;font:400 26px/1.3 'Geist',system-ui,sans-serif;color:#574550}`,
);
writeFileSync(out("og/lagan-1200x630.png"), await shot(c, og, 1200, 630, false));
c.close();
console.log("wrote favicon.svg, favicon.ico, icons/*, og/lagan-1200x630.png");
process.exit(0);
