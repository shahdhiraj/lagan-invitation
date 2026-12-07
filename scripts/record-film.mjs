// Records a 9:16 video of any page of the running app, e.g. the luxe invitation's cinematic reveal.
//
//   npm run dev                                                   (in another terminal)
//   node scripts/record-film.mjs [path] [name] [seconds] [baseUrl]
//
// Defaults: path "/en/luxe?cinematic=1", name "luxe-mandir", 9 seconds, baseUrl http://localhost:5173.
// Output: public/films/<name>.webm, plus <name>.mp4 when this Chrome can encode H.264. 720 x 1280, 30 fps.
// In Git Bash, prefix with MSYS_NO_PATHCONV=1 so the path argument is not rewritten into a Windows path.
//
// How: the page renders at 360 x 640 CSS px at 2x; the DevTools screencast streams each frame to a second tab that
// draws it on a canvas, which MediaRecorder encodes (Chrome's own encoder, no ffmpeg). Same method as record-previews.mjs.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [pagePath = "/en/luxe?cinematic=1", name = "luxe-mandir", seconds = "9", baseArg = "http://localhost:5173"] = process.argv.slice(2);
const BASE = baseArg.replace(/\/$/, "");
const W = 720, H = 1280;
const OUT = path.join(root, "public/films");
mkdirSync(OUT, { recursive: true });

const CHROME = process.env.CHROME_PATH || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((p) => existsSync(p));
if (!CHROME) throw new Error("Chrome not found: set CHROME_PATH");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PORT = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "film-"))}`,
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio", "--no-first-run", "--autoplay-policy=no-user-gesture-required",
  "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
  "about:blank",
], { stdio: "ignore" });

async function json(url, init) {
  for (let i = 0; i < 100; i++) { try { return await (await fetch(url, init)).json(); } catch { await sleep(150); } }
  throw new Error("Chrome did not start");
}
async function connect() {
  const t = await json(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" });
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let id = 0;
  const pending = new Map();
  const listeners = new Map();
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
    for (const fn of listeners.get(msg.method) ?? []) fn(msg.params);
  };
  const send = (method, params = {}) => new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result)));
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  const on = (method, fn) => listeners.set(method, [...(listeners.get(method) ?? []), fn]);
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return { send, on, evaluate, close: () => ws.close() };
}

const recorder = await connect();
await recorder.evaluate(`(() => {
  const c = document.createElement("canvas"); c.width = ${W}; c.height = ${H}; document.body.appendChild(c);
  const g = c.getContext("2d");
  window.__draw = (src) => new Promise((res) => { const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, ${W}, ${H}); res(); }; im.src = src; });
  window.__start = () => {
    const stream = c.captureStream(30);
    const types = ["video/webm;codecs=vp9", "video/mp4;codecs=avc1.42E01E"].filter((t) => MediaRecorder.isTypeSupported(t));
    window.__recs = types.map((type) => { const chunks = []; const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 5_000_000 });
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data); rec.start(250); return { type, rec, chunks }; });
    return types;
  };
  window.__stop = () => Promise.all(window.__recs.map(({ type, rec, chunks }) => new Promise((res) => {
    rec.onstop = async () => { const buf = new Uint8Array(await new Blob(chunks, { type }).arrayBuffer());
      let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000)); res({ type, data: btoa(s) }); };
    rec.stop();
  })));
})()`);

const page = await connect();
await page.send("Page.enable");
await page.send("Emulation.setDeviceMetricsOverride", { width: 360, height: 640, deviceScaleFactor: 2, mobile: true });
await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });

try {
  // load once to warm caches (fonts, layers), then reload so the recording starts at the very first frame
  await page.send("Page.navigate", { url: BASE + pagePath });
  await sleep(3500);
  let queue = Promise.resolve();
  let frames = 0;
  page.on("Page.screencastFrame", ({ data, sessionId }) => {
    page.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
    frames++;
    queue = queue.then(() => recorder.evaluate(`window.__draw("data:image/jpeg;base64,${data}")`)).catch(() => {});
  });
  await page.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: W, maxHeight: H, everyNthFrame: 1 });
  await page.send("Page.reload", { ignoreCache: false });
  await sleep(150);
  const types = await recorder.evaluate("window.__start()");
  await sleep(Number(seconds) * 1000);
  await page.send("Page.stopScreencast");
  await queue;
  const files = await recorder.evaluate("window.__stop()");
  for (const f of files) {
    const ext = f.type.startsWith("video/mp4") ? "mp4" : "webm";
    writeFileSync(path.join(OUT, `${name}.${ext}`), Buffer.from(f.data, "base64"));
  }
  console.log(`${name}: ${frames} frames, ${types.length} format(s) → public/films/`);
} finally {
  recorder.close();
  page.close();
  chrome.kill();
}
process.exit(0);
