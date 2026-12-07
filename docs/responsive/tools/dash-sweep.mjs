// Dashboards (demo accounts) at phone / tablet / desktop: every sidebar tab, page overflow, small targets, small inputs, header overlap
import { launch } from "./cdp.mjs";
const B = process.env.QA_BASE ?? "http://127.0.0.1:8790";
const b = await launch(9367);
const WIDTHS = [[320, 640], [375, 812], [768, 1024], [1024, 768], [1440, 900]];
const issues = [];
let loads = 0;
for (const role of ["client", "vendor", "admin"]) {
  await b.viewport(1280, 800); await b.goto(`${B}/en`, 600);
  const r = await b.evalJs(`fetch('/api/auth/demo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ role: '${role}' }) }).then(r => r.status)`);
  if (r !== 200) { console.log("demo sign-in failed", role, r); continue; }
  for (const [w, h] of WIDTHS) {
    const touch = w < 1024;
    await b.send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: touch });
    await b.send("Emulation.setTouchEmulationEnabled", touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
    await b.goto(`${B}/en/dashboard/${role}`, 1500);
    const tabs = await b.evalJs(`[...document.querySelectorAll('aside nav button')].map(x => x.textContent.trim().slice(0, 30))`);
    for (let i = 0; i < Math.max(tabs.length, 1); i++) {
      if (tabs.length) { await b.evalJs(`document.querySelectorAll('aside nav button')[${i}].click()`); await b.sleep(700); }
      loads++;
      const o = await b.evalJs(`(() => { const vis = (e) => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return s.visibility !== 'hidden' && s.display !== 'none' && r.width > 1 && r.height > 1 && !e.closest('[aria-hidden=true],[inert]'); };
        const over = document.documentElement.scrollWidth - innerWidth;
        // what sticks out: widest offenders not inside a horizontal scroller
        const wide = over > 1 ? [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); if (r.right <= innerWidth + 1 || !vis(e)) return false; let p = e.parentElement; while (p) { const s = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(s.overflowX) && p !== document.body && p !== document.documentElement) return false; p = p.parentElement; } return true; }).slice(0, 3).map(e => e.tagName + '.' + String(e.className).slice(0, 40) + ' r=' + Math.round(e.getBoundingClientRect().right)) : [];
        const small = [...document.querySelectorAll('a[href],button,input:not([type=hidden]),select,textarea,[role=button]')].filter(vis).filter(e => { if (e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.closest('p,li,td')) return false; const r = e.getBoundingClientRect(); return r.width < 24 || r.height < 24; }).slice(0, 4).map(e => (e.textContent.trim() || e.getAttribute('aria-label') || e.type || e.tagName).slice(0, 18) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
        const smallIn = [...document.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]),select,textarea')].filter(vis).filter(e => parseFloat(getComputedStyle(e).fontSize) < 16).slice(0, 3).map(e => (e.name || e.placeholder || e.tagName).slice(0, 16) + ' ' + getComputedStyle(e).fontSize);
        const errs = document.body.innerText.match(/Something went wrong|Unexpected Application Error/g);
        return { over, wide, small, smallIn, errs }; })()`);
      const tag = `${role} @${w} [${tabs[i] ?? "-"}]`;
      if (o.over > 1) issues.push(`OVERFLOW ${tag} +${o.over}px ${o.wide.join(" ; ")}`);
      if (touch && o.small.length) issues.push(`TARGET<24 ${tag} ${o.small.join(" | ")}`);
      if (touch && o.smallIn.length) issues.push(`INPUT<16 ${tag} ${o.smallIn.join(" | ")}`);
      if (o.errs) issues.push(`ERROR ${tag}`);
    }
  }
  await b.evalJs(`fetch('/api/auth/signout', { method: 'POST' })`);
}
b.close();
console.log(`loads ${loads}`);
const grouped = {};
for (const i of issues) { const k = i.split(" @")[0].split(" ")[0] + " " + i.replace(/^.*?\] /, ""); (grouped[k] ??= []).push(i.match(/@\d+ \[[^\]]*\]/)[0]); }
for (const [k, v] of Object.entries(grouped)) console.log(k, "  x" + v.length, v.slice(0, 3).join(", "));
