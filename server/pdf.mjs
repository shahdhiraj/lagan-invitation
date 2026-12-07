/**
 * HTML to PDF with a locally installed Chrome, Chromium or Edge, run headless. No extra npm dependency; the browser
 * does the Devanagari shaping and keeps the text selectable.
 *
 * LAGAN_CHROME (or CHROME_PATH) names the browser; without it the usual install places are tried.
 * The pages given to it carry `default-src 'none'`, so nothing in them can run a script or fetch anything.
 */
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

const CANDIDATES = [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/google-chrome-stable",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

export function chromePath() {
  const set = process.env.LAGAN_CHROME || process.env.CHROME_PATH;
  if (set) return existsSync(set) ? set : null;
  return CANDIDATES.find((p) => existsSync(p)) ?? null;
}

/** @font-face rules with the fonts inside them, read once */
let faces = null;
export function fontFaces() {
  if (faces !== null) return faces;
  faces = [
    ["LaganSans", "NotoSans-Regular", 400],
    ["LaganSans", "NotoSans-Bold", 700],
    ["LaganDeva", "NotoSansDevanagari-Regular", 400],
    ["LaganDeva", "NotoSansDevanagari-Bold", 700],
  ]
    .map(([family, file, weight]) => `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/ttf;base64,${readFileSync(path.join(here, "fonts", `${file}.ttf`)).toString("base64")}) format("truetype")}`)
    .join("");
  return faces;
}

export class PdfUnavailable extends Error {}

/* at most two browsers at once; a short queue behind them, then refuse rather than pile up */
const MAX_RUNNING = 2;
const MAX_WAITING = 12;
let running = 0;
const waiting = [];
async function slot() {
  if (running < MAX_RUNNING) return void running++;
  if (waiting.length >= MAX_WAITING) throw new PdfUnavailable("busy");
  await new Promise((resolve) => waiting.push(resolve));
}
function release() {
  const next = waiting.shift();
  if (next) next();
  else running--;
}

function print(chrome, args, timeoutMs) {
  return new Promise((resolve, reject) => {
    const child = spawn(chrome, args, { stdio: "ignore", windowsHide: true });
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new PdfUnavailable("timed out"));
    }, timeoutMs);
    child.on("error", (e) => {
      clearTimeout(timer);
      reject(new PdfUnavailable(e.message));
    });
    child.on("exit", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

/** @param {string} html a complete document @returns {Promise<Buffer>} */
export async function htmlToPdf(html) {
  const chrome = chromePath();
  if (!chrome) throw new PdfUnavailable("no browser");
  await slot();
  let dir;
  try {
    dir = await mkdtemp(path.join(tmpdir(), "lagan-pdf-"));
    const source = path.join(dir, "doc.html");
    const target = path.join(dir, "doc.pdf");
    await writeFile(source, html, "utf8");
    const args = ["--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--no-pdf-header-footer", `--user-data-dir=${path.join(dir, "profile")}`, `--print-to-pdf=${target}`];
    // only for containers that run as root, where Chrome cannot start its sandbox
    if (process.env.LAGAN_CHROME_NO_SANDBOX === "1") args.push("--no-sandbox");
    await print(chrome, [...args, pathToFileURL(source).href], 45_000);
    const pdf = await readFile(target).catch(() => null);
    if (!pdf || pdf.subarray(0, 5).toString() !== "%PDF-") throw new PdfUnavailable("no output");
    return pdf;
  } finally {
    release();
    // Windows may hold the profile for a moment after the browser exits
    if (dir) rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
  }
}
