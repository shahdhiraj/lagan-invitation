// Rasterises a theme's SVG layer sources to transparent WebP at 2x, for the luxe gate.
//
//   node scripts/rasterize-layers.mjs <theme>          e.g. mandir
//
// Reads scripts/luxe-src/<theme>/*.svg and writes public/luxe/<theme>/<name>.webp (damask stays SVG: it is a tiny tiling
// texture). Layers are drawn on the shared 360 x 640 canvas, so they come out 720 x 1280; the door leaf is 98 x 330 -> 196 x 660.
// Why: a large SVG with filters is re-rasterised every time the stage scales; a WebP is just a texture. Uses headless Chrome.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const theme = process.argv[2];
if (!theme) throw new Error("usage: node scripts/rasterize-layers.mjs <theme>");
const SRC = path.join(root, "scripts/luxe-src", theme);
const OUT = path.join(root, "public/luxe", theme);
mkdirSync(OUT, { recursive: true });

const CHROME = process.env.CHROME_PATH || ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => existsSync(p));
if (!CHROME) throw new Error("Chrome not found: set CHROME_PATH");
const PORT = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "rl-"))}`, "--headless=new", "--no-first-run", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function json(u, i) { for (let k = 0; k < 100; k++) { try { return await (await fetch(u, i)).json(); } catch { await sleep(150); } } throw new Error("Chrome did not start"); }
const t = await json(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" });
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pend = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pend.set(i, (m) => (m.error ? rej(new Error(m.error.message)) : res(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });

let total = 0;
for (const file of readdirSync(SRC).filter((f) => f.endsWith(".svg") && f !== "damask.svg")) {
  const svg = readFileSync(path.join(SRC, file));
  const code = `(async () => {
    const img = new Image(); img.src = "data:image/svg+xml;base64,${svg.toString("base64")}"; await img.decode();
    const w = img.naturalWidth * 2, h = img.naturalHeight * 2;
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(img, 0, 0, w, h);
    return { url: c.toDataURL("image/webp", 0.88), w, h };
  })()`;
  const r = await send("Runtime.evaluate", { expression: code, awaitPromise: true, returnByValue: true });
  if (r.result.exceptionDetails || r.exceptionDetails) throw new Error(`${file}: ${JSON.stringify(r.result.exceptionDetails ?? r.exceptionDetails)}`);
  const v = r.result.value;
  const out = path.join(OUT, file.replace(/\.svg$/, ".webp"));
  writeFileSync(out, Buffer.from(v.url.split(",")[1], "base64"));
  const kb = Math.round(statSync(out).size / 1024);
  total += kb;
  console.log(`  ${file} -> ${path.basename(out)}  ${v.w}x${v.h}  ${kb} KB`);
}
console.log(`Total ${total} KB (budget for the gate layers: 600 KB)`);
chrome.kill();
process.exit(0);
