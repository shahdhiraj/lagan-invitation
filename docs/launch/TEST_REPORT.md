# Test report

Environment: Windows 11, Node 24.18.0, Chrome (headless, driven over the DevTools protocol; no Playwright installed), 2 December 2026. All end-to-end runs used throwaway SQLite files, never `server/data/lagan.db`. The browser scripts live outside the repository (session scratchpad); the in-repo suite is vitest.

## Repository checks — `npm run verify`
| Step | Result |
|---|---|
| `tsc --noEmit` | 0 errors |
| `eslint .` | 0 errors, 9 warnings (pre-existing `react-refresh/only-export-components`) |
| `vitest run` | **496 / 496 passed**, 17 files (3 Dec 2026, after the independent QA pass). It was 482 / 482 in 16 files at the first launch pass (and 481/482 before it: the contrast test on `HeroSection.tsx` failed). The 14 new tests are `server/server.test.mjs` |
| `vite build` | succeeds; main bundle 594 KB (was 2,118 KB). Warning: the MapLibre chunk (1.1 MB) is over 500 KB; it loads only on the map tab |
| `npm audit` / `npm audit --omit=dev` | 0 vulnerabilities in both (3 Dec 2026) |

## End-to-end (production build unless stated)
| Suite | Checks | Result | Notes |
|---|---|---|---|
| API (sign-up validation, auth, sessions, role matrix, IDOR, profile, invitation, vendor flow, admin, enquiries, availability, rate limits, production mode) | 145 | 144 pass | The miss expects an unknown deep link to answer 200; it now answers 404 by design (SEO-02) |
| Site serving (redirects, statuses, head tags per language, robots/sitemap in both modes, compression, 304, ranges, MIME, headers, honeypot) | 46 | 45 pass | The miss is the test's own comparison (Node fetch always asks for gzip); compression verified separately |
| Route crawl: 64 routes × (en desktop, en 390px, ne, hi) | 256 loads | 0 JS errors, 0 CSP violations, 0 overflow, 0 garbled text | 16 intended HTTP 404s. The first run found the CSP media issue (SEC-04), fixed and re-crawled |
| Signed-in flows (sign-up per role, validation, guards, sign-out, wrong password, vendor listing/packages/calendar, admin approval, public search, enquiry → vendor inbox, demo accounts, ne/hi dashboards, 390px) | 39 | 34 pass | The 5 misses are test selectors (package-name input has no `type`; demo button reads "Couple", not "client"); both flows verified working by hand-driven runs |
| Admin dashboard on database data | 28 | 26 pass | The 2 misses are test regexes (the deliberate "41 built-in sample listings" note; CSS-uppercased label) |
| Consent + GA4 (fake ID, Google blocked in the browser) | 16 | 15 pass | The miss was a 320px header overflow, fixed in UX-01 |
| Responsive: 15 routes × 15 widths (320–2560) + menu at 390/820/1023 + desktop nav at 1024 | 225 loads | 0 overflow, menu OK | First run found the header overflow (UX-01) |
| Keyboard (skip link, focus into main, focus ring, no trap, legal page structure, lang attributes) | 6 | 6 pass | |
| Lighthouse | see PERFORMANCE_REPORT.md (12 runs re-measured on 3 Dec 2026) | | |

## Independent QA pass (2–3 December 2026)
| Suite | Checks | Result | Notes |
|---|---|---|---|
| `server/server.test.mjs` (in vitest; spawns the real server in production mode on a free port and a throwaway SQLite file) | 14 | 14 pass | Raw malformed request targets, `Origin: null`, announced and chunked oversize bodies, enquiry delivery, forged `X-Forwarded-Host`, distinct SEO text. With the original crash code restored, 11 of 14 fail |
| Responsive matrix: 16 routes × 35 viewports (320×568 to 3840×2160, in-between widths, landscape) + 200% and 400% zoom + reduced motion | 608 loads | see [../responsive/RESPONSIVE_TEST_MATRIX.md](../responsive/RESPONSIVE_TEST_MATRIX.md) | Probes: overflow, clipped text, header overlap, touch targets, fields under 16px, line length, broken images, invisible text under reduced motion |
| Dashboard sweep: demo couple, vendor and admin accounts, every tab, 320 / 375 / 768 / 1024 / 1440px | 125 loads | 0 overflow, 0 fields under 16px | The only small targets are checkboxes inside labels. The couple dashboard's ✕ buttons are named and 44×44px at 375 and 1440px |
| Route crawls: English; Nepali and Hindi | 148 pages; 296 pages | 0 JS errors; HTTP 404 only on the deliberate `does-not-exist` routes | The English crawl found no `main` landmark on 15 pages and no `h1` on 7 (QA-07, fixed); the Nepali and Hindi crawl found `main`-count issues only on the two editor routes, which use `role="main"` |
| SEO audit of every sitemap URL | 423 URLs | 0 failures, 124 warnings | Every warning is one page in two languages sharing identical title or description text. Before the fixes: 188 warnings and 1 failure (a redirect chain to a 404) |
| Lighthouse 12.8.2, 6 pages × mobile and desktop | 12 runs | Accessibility 100 and Best Practices 100 on all; SEO 100 except sign-in (66: blocked from indexing on purpose) | Performance by page in PERFORMANCE_REPORT.md. The first run of the templates gallery scored Accessibility 96 (QA-11); fixed and re-run at 100 |
## Not tested
- Firefox and WebKit engines; real Safari, iOS Safari, Android Chrome devices.
- Screen readers (NVDA, JAWS, VoiceOver).
- A real HTTPS host, CDN or reverse proxy (HSTS, `TRUST_PROXY`, `upgrade-insecure-requests` paths are code-reviewed only).
- Supabase mode (no project configured).
- Sending to Google Analytics (deliberately blocked in tests).
