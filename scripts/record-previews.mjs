// Records a short video of every invitation design opening, for the gallery on /[lang]/invitations.
//
//   npm run dev                                   (in another terminal)
//   node scripts/record-previews.mjs [baseUrl] [design ...]
//
// baseUrl defaults to http://localhost:5173. With no designs listed it records all of them.
// Needs Google Chrome or Chromium (set CHROME_PATH if it is not in a usual place) and Node 22+.
//
// How: Chrome opens the design's preview page and the DevTools screencast streams every rendered frame. A second
// tab draws those frames onto a canvas that MediaRecorder encodes, so the video is Chrome's own encoder (no ffmpeg).
// Each loop is: the closed gate, the tap, the opening, then the card. Output goes to public/previews/ as
// <design>.webm (+ <design>.mp4 when this Chrome can encode H.264), and the list of
// recorded designs is written to src/data/previews.ts so the gallery only asks for videos that exist.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const [baseArg, ...only] = process.argv.slice(2);
const BASE = (baseArg && baseArg.startsWith("http") ? baseArg : "http://localhost:5173").replace(/\/$/, "");
if (baseArg && !baseArg.startsWith("http")) only.unshift(baseArg);

const typesSrc = readFileSync(path.join(root, "src/lib/types.ts"), "utf8");
const ALL = [...typesSrc.match(/INVITE_DESIGNS = \[([\s\S]*?)\] as const/)[1].matchAll(/"([a-z]+)"/g)].map((m) => m[1]);
const designs = only.length ? only.filter((d) => ALL.includes(d)) : ALL;

const W = 360, H = 640; // video size (9:16); the gallery crops it to 4:5 around the artwork
const BEFORE_TAP = 1100, AFTER_TAP = 5200; // milliseconds
const OUT = path.join(root, "public/previews");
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
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(path.join(tmpdir(), "previews-"))}`,
  "--headless=new", "--disable-gpu", "--hide-scrollbars", "--mute-audio", "--no-first-run", "--autoplay-policy=no-user-gesture-required",
  // keep both tabs running at full speed even though only one is "visible"
  "--disable-background-timer-throttling", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding",
  "about:blank",
], { stdio: "ignore" });

async function json(url, init) {
  for (let i = 0; i < 100; i++) {
    try { return await (await fetch(url, init)).json(); } catch { await sleep(150); }
  }
  throw new Error("Chrome did not start");
}

/** A tiny DevTools-protocol connection to one tab. */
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
  const off = (method) => listeners.delete(method);
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return { send, on, off, evaluate, close: () => ws.close() };
}

// The recorder tab: a canvas, a stream from it, and one MediaRecorder per format.
const RECORDER = `(() => {
  const c = document.createElement("canvas"); c.width = ${W}; c.height = ${H};
  document.body.appendChild(c);
  const g = c.getContext("2d");
  window.__draw = (src) => new Promise((res) => { const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, ${W}, ${H}); res(); }; im.src = src; });
  window.__start = () => {
    const stream = c.captureStream(30);
    const types = ["video/webm;codecs=vp9", "video/mp4;codecs=avc1.42E01E"].filter((t) => MediaRecorder.isTypeSupported(t));
    window.__recs = types.map((type) => {
      const chunks = []; const rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 900_000 });
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data); rec.start(250);
      return { type, rec, chunks };
    });
    return types;
  };
  window.__stop = () => Promise.all(window.__recs.map(({ type, rec, chunks }) => new Promise((res) => {
    rec.onstop = async () => {
      const buf = new Uint8Array(await new Blob(chunks, { type }).arrayBuffer());
      let s = ""; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      res({ type, data: btoa(s) });
    };
    rec.stop();
  })));
})()`;

const recorder = await connect();
await recorder.evaluate(RECORDER);
const page = await connect();
await page.send("Page.enable");
await page.send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1.5, mobile: true });
await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });

const done = [];
try {
  for (const design of designs) {
    const loaded = new Promise((r) => page.on("Page.loadEventFired", r));
    await page.send("Page.navigate", { url: `${BASE}/en/designs/${design}` });
    await Promise.race([loaded, sleep(20000)]);
    page.off("Page.loadEventFired");
    // The gallery shows the whole screen, so hide the page's own controls (skip link, language button, and the
    // "All designs / Use this design" bar): they are for the live page, not part of the design.
    await page.evaluate(`(() => {
      const s = document.createElement("style");
      s.textContent = "#invite-gate > div:first-child { visibility: hidden !important } .fixed.inset-x-0.bottom-0.z-40, .inv-stage > .sticky.top-0 { display: none !important }"
        // the gallery crops about 40px off the top and bottom of the 9:16 video: keep the words and the button inside
        + " #invite-gate { padding-block: 44px 52px !important } .inv-stage { padding-top: 44px !important }";
      document.head.appendChild(s);
    })()`);
    await sleep(1600); // fonts, layout and the idle animations settle
    if (!(await page.evaluate(`!!document.querySelector("#invite-gate [data-gate-open]")`))) {
      console.warn(`  ${design}: no gate on the page, skipped`);
      continue;
    }

    // stream frames into the recorder; draw them in order, one at a time
    let queue = Promise.resolve();
    let frames = 0;
    page.on("Page.screencastFrame", ({ data, sessionId }) => {
      page.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
      frames++;
      queue = queue.then(() => recorder.evaluate(`window.__draw("data:image/jpeg;base64,${data}")`)).catch(() => {});
    });
    await page.send("Page.startScreencast", { format: "jpeg", quality: 88, maxWidth: W * 1.5, maxHeight: H * 1.5, everyNthFrame: 1 });
    await sleep(250); // the first frame is on the canvas before the recording starts
    const types = await recorder.evaluate("window.__start()");
    await sleep(BEFORE_TAP);
    await page.evaluate(`document.querySelector("#invite-gate [data-gate-open]").click()`);
    await sleep(AFTER_TAP);
    await page.send("Page.stopScreencast");
    page.off("Page.screencastFrame");
    await queue;
    const files = await recorder.evaluate("window.__stop()");
    for (const f of files) {
      const ext = f.type.startsWith("video/mp4") ? "mp4" : "webm";
      writeFileSync(path.join(OUT, `${design}.${ext}`), Buffer.from(f.data, "base64"));
    }
    done.push(design);
    const kb = files.map((f) => `${f.type.split(";")[0].split("/")[1]} ${Math.round((f.data.length * 0.75) / 1024)} KB`).join(", ");
    console.log(`  ${design}: ${frames} frames → ${kb} (${types.length} format${types.length === 1 ? "" : "s"})`);
  }
} finally {
  recorder.close();
  page.close();
  chrome.kill();
}

// Tell the gallery which designs have a video and which formats, merging with any recorded earlier.
const listFile = path.join(root, "src/data/previews.ts");
const previous = existsSync(listFile) ? [...readFileSync(listFile, "utf8").matchAll(/"([a-z]+)"/g)].map((m) => m[1]) : [];
const all = [...new Set([...previous, ...done])].filter((d) => ALL.includes(d) && existsSync(path.join(OUT, `${d}.webm`))).sort();
const hasMp4 = all.length > 0 && all.every((d) => existsSync(path.join(OUT, `${d}.mp4`)));
writeFileSync(listFile, `// GENERATED by scripts/record-previews.mjs: designs with a recorded video in public/previews/.
// Re-run the script after changing a design's opening. Keep the version in step so browsers fetch new videos.
export const PREVIEW_VIDEOS: readonly string[] = [${all.map((d) => `"${d}"`).join(", ")}];
export const PREVIEW_HAS_MP4 = ${hasMp4};
export const PREVIEW_VERSION = "${new Date().toISOString().slice(0, 10).replace(/-/g, "")}";
`);
console.log(`Recorded ${done.length} of ${designs.length}; ${all.length} design videos listed in src/data/previews.ts.`);
process.exit(0);
