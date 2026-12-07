// Device-adaptive QA matrix: the 19 viewports from the responsive brief + in-between widths + landscape,
// zoom reflow (200% / 400% as CSS widths), touch emulation, reduced motion. Writes matrix-result.json.
import { launch } from "./cdp.mjs";
import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const BASE = process.argv[2] || "http://127.0.0.1:8790";
const ROUTES = (process.argv[3] || "/en,/en/search,/en/v/aankha-studio,/en/photographers/kathmandu,/en/invitations,/en/invitations/templates,/en/invitations/templates/royal-typewriter,/en/luxe,/en/designs/himal,/en/for-vendors,/en/privacy-policy,/en/nope-404,/en/sign-in,/en/sign-up/vendor,/ne,/hi/search").split(",");
const VIEWPORTS = [
  [320, 568], [360, 640], [375, 667], [390, 844], [393, 852], [412, 915], [430, 932], [600, 960], [768, 1024], [820, 1180],
  [1024, 768], [1280, 720], [1366, 768], [1440, 900], [1536, 864], [1920, 1080], [2560, 1440], [3440, 1440], [3840, 2160],
  // in-between widths around common breakpoints
  [340, 700], [480, 860], [540, 900], [639, 900], [700, 1000], [767, 1000], [900, 1100], [1023, 900], [1100, 800], [1279, 800],
  // landscape phones / tablets / split screen
  [568, 320], [667, 375], [844, 390], [915, 412], [1180, 820], [960, 600],
];
const b = await launch(9347);
const issues = {};
const add = (k, v) => ((issues[k] ??= []).push(v));
const PROBE = `(() => {
  const vw = innerWidth, out = {};
  out.overflow = document.documentElement.scrollWidth - vw;
  const vis = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 1 && r.height > 1 && !e.closest('[aria-hidden=true],[inert]'); };
  // clipped text: a text block whose content is wider than its box while it hides overflow (not an intentional ellipsis)
  out.clipped = [...document.querySelectorAll('h1,h2,h3,button,a,label,p,span')].filter((e) => { if (!vis(e) || !e.textContent.trim()) return false; const s = getComputedStyle(e); return (s.overflow === 'hidden' || s.overflowX === 'hidden') && s.textOverflow !== 'ellipsis' && e.scrollWidth > e.clientWidth + 2 && e.children.length === 0; }).slice(0, 3).map((e) => e.tagName + ':' + e.textContent.trim().slice(0, 30));
  // header controls overlapping each other
  const hdr = document.querySelector('header');
  out.headerOverlap = [];
  if (hdr) { const items = [...hdr.querySelectorAll('a,button')].filter(vis).map((e) => [e, e.getBoundingClientRect()]); for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const [a, ra] = items[i], [c, rc] = items[j]; if (a.contains(c) || c.contains(a)) continue; const ox = Math.min(ra.right, rc.right) - Math.max(ra.left, rc.left), oy = Math.min(ra.bottom, rc.bottom) - Math.max(ra.top, rc.top); if (ox > 2 && oy > 2) out.headerOverlap.push((a.textContent.trim() || a.getAttribute('aria-label') || '?').slice(0, 16) + ' x ' + (c.textContent.trim() || c.getAttribute('aria-label') || '?').slice(0, 16)); } }
  // touch targets (WCAG 2.5.8 minimum 24px; 44px aim) for visible controls not inline in a sentence
  out.small24 = []; out.small44 = 0;
  for (const e of document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button],summary')) { if (!vis(e)) continue; const r = e.getBoundingClientRect(); const inline = e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.closest('p,li,td'); if (inline) continue; if (r.width < 24 || r.height < 24) out.small24.push((e.textContent.trim() || e.getAttribute('aria-label') || e.tagName).slice(0, 20) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height)); else if (r.height < 44 && r.width < 44) out.small44++; }
  out.small24 = out.small24.slice(0, 4);
  // line length: paragraphs wider than ~95 characters of their own font
  out.longLines = [...document.querySelectorAll('main p')].filter(vis).filter((p) => { const fs = parseFloat(getComputedStyle(p).fontSize); return p.getBoundingClientRect().width / (fs * 0.5) > 95 && p.textContent.length > 120; }).length;
  out.brokenImg = [...document.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.getAttribute('src').slice(-40)).slice(0, 3);
  // content off the right edge (not page overflow, but clipped by an overflow:hidden ancestor)
  out.smallInputs = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea')].filter(vis).filter((e) => parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => (e.name || e.id || e.tagName) + ' ' + getComputedStyle(e).fontSize).slice(0, 4);
  return out;
})()`;
let loads = 0;
for (const r of ROUTES) {
  for (const [w, h] of VIEWPORTS) {
    const mobile = w < 1024 || (w < 1200 && h > w);
    await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile });
    await b.send("Emulation.setTouchEmulationEnabled", mobile ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
    await b.goto(BASE + r, 1100);
    loads++;
    const o = await b.evalJs(PROBE);
    const tag = `${r} @${w}x${h}`;
    if (o.overflow > 1) add("overflow", `${tag}: +${o.overflow}px`);
    if (o.clipped.length) add("clipped-text", `${tag}: ${o.clipped.join(" | ")}`);
    if (o.headerOverlap.length) add("header-overlap", `${tag}: ${o.headerOverlap.slice(0, 3).join(" | ")}`);
    if (mobile && o.small24.length) add("target<24px(touch)", `${tag}: ${o.small24.join(" | ")}`);
    if (o.longLines) add("line-length>95ch", `${tag}: ${o.longLines} paragraphs`);
    if (mobile && o.smallInputs.length) add("input<16px(iOS-zoom)", `${tag}: ${o.smallInputs.join(" | ")}`);
    if (o.brokenImg.length) add("broken-img", `${tag}: ${o.brokenImg.join(" ")}`);
  }
}
// zoom reflow: 1280px window at 200% = 640 CSS px, at 400% = 320 CSS px (WCAG 1.4.10 uses 320 CSS px)
for (const r of ROUTES) for (const [w, h, z] of [[640, 360, "200%"], [320, 256, "400%"]]) {
  await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
  await b.send("Emulation.setTouchEmulationEnabled", { enabled: false });
  await b.goto(BASE + r, 1100);
  loads++;
  const o = await b.evalJs(PROBE);
  if (o.overflow > 1) add("zoom-reflow-overflow", `${r} @${z} (${w}x${h}): +${o.overflow}px`);
  if (o.headerOverlap.length) add("zoom-header-overlap", `${r} @${z}: ${o.headerOverlap.slice(0, 2).join(" | ")}`);
}
// reduced motion: nothing in main may stay invisible once the page settles
await b.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
for (const r of ROUTES) {
  await b.send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await b.goto(BASE + r, 2500);
  loads++;
  const hidden = await b.evalJs(`[...document.querySelectorAll('main h1, main h2, main p, main a, main button')].filter((e) => { const r = e.getBoundingClientRect(); if (r.width === 0 || r.top > innerHeight * 1.2 || e.closest('[aria-hidden=true],[inert],dialog:not([open])')) return false; let n = e; while (n && n !== document.body) { if (parseFloat(getComputedStyle(n).opacity) < 0.05) return true; n = n.parentElement; } return false; }).map((e) => e.tagName + ':' + e.textContent.trim().slice(0, 24)).slice(0, 4)`);
  if (hidden.length) add("reduced-motion-invisible", `${r}: ${hidden.join(" | ")}`);
}
b.close();
const OUT = process.env.QA_OUT ?? path.join(tmpdir(), "lagan-matrix-result.json");
writeFileSync(OUT, JSON.stringify({ loads, routes: ROUTES.length, viewports: VIEWPORTS.length, issues }, null, 1));
console.log(`results written to ${OUT}`);
console.log(`loads ${loads} (${ROUTES.length} routes x ${VIEWPORTS.length} viewports + zoom + reduced motion)`);
for (const [k, v] of Object.entries(issues)) console.log(`\n## ${k} (${v.length})\n` + v.slice(0, 15).join("\n"));
