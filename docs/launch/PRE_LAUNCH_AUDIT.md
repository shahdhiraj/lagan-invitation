# Pre-launch audit and issue register

Audit date: 2 December 2026. Stack: Vite 8 + React 19 + React Router 7 single-page app (English, Nepali, Hindi) and a Node 24 API (`server/`, node:sqlite, no framework). Production is one Node process (`npm start`) that serves the API and the built `dist/`.

Statuses: **FIXED AND VERIFIED** (changed and checked by a test named in TEST_REPORT.md), **PASS** (already correct, verified), **MANUAL ACTION REQUIRED**, **OPEN** (known, not fixed), **NOT TESTED**.

## Security and reliability

| ID | Sev | Area / file | Root cause → fix | Verification | Status |
|---|---|---|---|---|---|
| SEC-01 | P0 | `server/index.mjs` static serving | `decodeURIComponent` on a malformed `%` escape threw outside the try block: one request (`/%E0%A4%A`) killed the production process. Now answered 400. | api-test, server-check | FIXED AND VERIFIED |
| SEC-02 | P0 | `/api/me`, `/api/me/password` | Any visitor in a shared demo account could change its password or email and lock everyone out. Refused for demo accounts. | api-test (demo checks) | FIXED AND VERIFIED |
| SEC-03 | P1 | all responses | No security headers. Added CSP (built from the real origins: self, Google Fonts, OSM tiles, Supabase if set, GA after consent), nosniff, Referrer-Policy, X-Frame-Options SAMEORIGIN, Permissions-Policy, COOP, HSTS on HTTPS only. | server-check, full crawl with zero CSP violations after SEC-04 | FIXED AND VERIFIED |
| SEC-04 | P1 | CSP `media-src` | First CSP blocked Howler's `data:` audio unlock (would break invitation music on phones). `data:` allowed for media only. | 256-page crawl re-run: 0 violations | FIXED AND VERIFIED |
| SEC-05 | P1 | rate limits behind a proxy | All visitors behind a proxy shared one IP bucket. `TRUST_PROXY=1` reads the first X-Forwarded-For entry. | code review; documented | FIXED (needs proxy on the live host to observe) |
| SEC-06 | P1 | `/api/enquiries` | Public form had rate limit only. Added a hidden honeypot field (silently accepted, not stored) and client-side duplicate-submit guard. | server-check (honeypot not stored) | FIXED AND VERIFIED |
| SEC-07 | — | auth, sessions, roles | scrypt hashes, HttpOnly SameSite=Lax cookie (Secure in prod), server-side role checks on every route, IDOR checks, brute-force limits, origin check on mutations, no hash or secret in API output. | api-test 145 checks | PASS |
| SEC-08 | — | secrets | No secret in the repo or the client bundle (only the public Supabase anon key placeholder). `.env*` ignored except `.env.example` (placeholders only). | grep of dist + source; `npm audit --omit=dev`: 0 vulnerabilities | PASS |
| SEC-09 | P1 | accounts | No password reset or email verification (needs an email provider). A user who forgets a password cannot recover the account. | — | OPEN / MANUAL (provider) |
| REL-01 | P0 | static MIME types | `.mjs` (MapLibre worker) and `.mp4`/`.webm` (40 preview videos) were served as `application/octet-stream`: the map worker is refused by browsers and Safari will not play the videos. Correct types added. | server-check | FIXED AND VERIFIED |
| REL-02 | P1 | media | No byte-range support: Safari/iOS need it to play video and every browser to seek. 206/416 implemented. | server-check (206 + Content-Range) | FIXED AND VERIFIED |
| REL-03 | P2 | HEAD requests | Routes were GET-only, HEAD answered 404. HEAD now behaves as GET without a body. | api-test | FIXED AND VERIFIED |

## SEO and discoverability

| ID | Sev | Root cause → fix | Verification | Status |
|---|---|---|---|---|
| SEO-01 | P0 | Client-rendered app: crawlers and WhatsApp/Facebook saw `<title>Lagan</title>` on every URL, no description, canonical or social tags. `server/seo.mjs` resolves each path and injects title, description, canonical, hreflang (en/ne/hi/x-default), robots, Open Graph, Twitter card and JSON-LD into the HTML. | server-check (titles in each language, canonicals, og:image absolute) | FIXED AND VERIFIED |
| SEO-02 | P0 | Soft 404: every unknown URL answered 200. Unknown routes, vendors, designs, cities, invitations and templates now answer HTTP 404 with the app's own not-found page; a missing asset answers 404 instead of the HTML shell. | server-check, crawl (16 intended 404s) | FIXED AND VERIFIED |
| SEO-03 | P0 | No sitemap. `/sitemap.xml` lists 423 URLs (141 pages × 3 languages, hreflang alternates, lastmod for database vendors), excludes dashboards, sign-in/up, editor, couples' invitations, filtered search. | server-check (sampled URLs all 200, no localhost) | FIXED AND VERIFIED |
| SEO-04 | P0 | No robots.txt. Generated: allow site, disallow private areas and `/api/`, sitemap link. Without `SITE_URL` it disallows everything and pages say noindex (staging safety). | server-check both modes | FIXED AND VERIFIED |
| SEO-05 | P1 | Direct loads overwrote every page's title with the site default (layout effect order). | titles check (13 routes + SPA navigation) | FIXED AND VERIFIED |
| SEO-06 | P1 | `/` and legacy `/templates`, `/editor`, `/invite/*` redirected only in JavaScript. Server now redirects (302 by language cookie/Accept-Language; 301 for legacy; 301 trailing slash). | server-check | FIXED AND VERIFIED |
| SEO-07 | P2 | JSON-LD: Organization + WebSite (SearchAction) on home, BreadcrumbList on vendor and landing pages. No ratings, reviews, prices or addresses are claimed. | server-check | FIXED AND VERIFIED |
| SEO-08 | P1 | Social preview image: 1200×630 `public/og/lagan-1200x630.png` rendered from the real mark and brand fonts (`npm run icons`). One image site-wide (vendors have no photos yet). | visual check | FIXED AND VERIFIED |
| SEO-09 | — | Production domain unknown, so canonical/sitemap/OG use `SITE_URL`. | — | MANUAL ACTION REQUIRED |

## Legal, privacy, consent

| ID | Sev | Fix | Status |
|---|---|---|---|
| LEG-01 | P0 | No privacy policy or terms. `/<lang>/privacy-policy` and `/<lang>/terms-and-conditions` written from what the code actually collects; footer, sign-up and enquiry form link them. Unconfirmed facts (legal name, contact, address, retention, governing law, minimum age, hosting provider, liability wording) are shown highlighted as `[…]`. English on all three language routes for now. | FIXED; **MANUAL: business details + legal review + translation** |
| LEG-02 | P1 | Cookie consent: shown only when GA is configured (otherwise the site sets only strictly necessary cookies). Accept / Reject equally prominent, manage preferences, footer "Cookie settings" to change or withdraw; GA script is not requested before consent; Consent Mode default denied; ads never granted. | FIXED AND VERIFIED (consent-test 15/16; the 16th was a page overflow, fixed in UX-01) |
| LEG-03 | P1 | GA4 wired behind `VITE_GA_MEASUREMENT_ID`; paths only, no PII (ANALYTICS_EVENTS.md). | FIXED; **MANUAL: measurement ID** |

## Accessibility, responsive, UX

| ID | Sev | Root cause → fix | Verification | Status |
|---|---|---|---|---|
| UX-01 | P1 | Site header overflowed by 180–231px at 768–820px (and 13px at 320px) on every marketplace page: the full bar needs ~1000px. Desktop nav and account buttons now start at 1024px (the menu button carries them below); language buttons tighter under 360px. | responsive sweep: 225 loads × 15 widths, 0 overflow; menu opens/closes at 390/820/1023 | FIXED AND VERIFIED |
| UX-02 | P1 | CLS 0.64–0.68 on home, vendor and landing pages: the footer painted, then the page's API data pushed it down. `<main>` is at least one screen tall. | Lighthouse CLS 0.001–0.074 | FIXED AND VERIFIED |
| UX-03 | P1 | "For vendors" page still said vendor onboarding was "coming in phase 4". Now explains listing and links vendor sign-up and sign-in (reuses translated sign-up text). | crawl | FIXED AND VERIFIED |
| A11Y-01 | P1 | Language buttons' names did not contain their visible text (WCAG 2.5.3). | Lighthouse a11y 100 | FIXED AND VERIFIED |
| A11Y-02 | P1 | Design cards: aria-label hid the visible text (2.5.3). Visible text + screen-reader action text. | Lighthouse | FIXED AND VERIFIED |
| A11Y-03 | P1 | Vendor availability calendars: grid roles without rows; booked/blocked day text 4.3:1 and ~3.4:1. List/group semantics; text to 75% ink (≥4.5:1). | Lighthouse | FIXED AND VERIFIED |
| A11Y-04 | P2 | Focusable content inside an aria-hidden preview link (stationery cards). Preview made `inert`. | Lighthouse | FIXED AND VERIFIED |
| A11Y-05 | P2 | Invitation stage buttons hovered to hard-coded white (pre-existing failing contrast test). Design surface tokens. | vitest 482/482 | FIXED AND VERIFIED |
| A11Y-06 | — | Skip link first, focus moves into main, visible focus, no focus trap, legal pages one h1 + h2 sections, `lang=en` on English text in ne/hi routes. | keyboard 6/6 | PASS |
| A11Y-07 | — | Manual screen-reader testing (NVDA/VoiceOver) | — | NOT TESTED |

## Product data

| ID | Sev | Note | Status |
|---|---|---|---|
| DATA-01 | P1 | Admin dashboard tabs (Platform Overview, Vendors & Approval, Reviews, Invitations, System) showed browser-local seed/mock numbers (41 vendors, 69 reviews). Rebuilt on the database; the reviews tab was removed (no reviews exist to moderate). | FIXED AND VERIFIED (admin-verify 26/28; the 2 misses were test regexes) |
| DATA-02 | P1 | The 41 seed vendors with ratings and reviews are fictional (README). Owner decision on 2 Dec 2026: keep them in production. The footer states on every page that businesses, people and reviews are fictional; no structured data claims ratings. | OPEN by owner decision |
| DATA-03 | P1 | Client dashboard: "Card & Sections", "Ceremonies", "Guests & RSVPs", "Vendors & Checklist" still read browser-local sample data (the database-backed parts are "My invitation" and "My enquiries"). | OPEN |
| DATA-04 | P2 | Enquiries sent to seed vendors are stored but no account receives them. | OPEN |

## Performance

| ID | Sev | Fix | Status |
|---|---|---|---|
| PERF-01 | P0 | No compression: 2.3 MB of JavaScript per page went out raw. Brotli/gzip for text responses, best-quality copies cached and pre-warmed at start. | FIXED AND VERIFIED |
| PERF-02 | P0 | One 2.1 MB bundle for every route. Route-level code splitting: main bundle 594 KB (172 KB gzip); a page transfers ~232–393 KB of JS. | FIXED AND VERIFIED |
| PERF-03 | P1 | Cache headers: content-hashed assets `immutable` for a year, others 1 hour, HTML `no-cache`, Last-Modified + 304. | FIXED AND VERIFIED |
| PERF-04 | P1 | `/invitations` on mobile: TBT ~4.5 s and ~3 MB (19 animated designs, live template previews, video previews). Needs design-aware work (render previews only near the viewport, lighter poster frames). | OPEN |
| PERF-05 | P2 | 13 Google Font families in one render-blocking stylesheet on every page (≈0.3–1 s on mobile; also a third-party request). Self-host and load template fonts only on template pages. | OPEN |
| PERF-06 | P3 | MapLibre chunk 1.1 MB, loaded only when the map tab opens. | PASS (lazy) |
| PERF-07 | P2 | Templates gallery on mobile: CLS 0.116 (target 0.1), the first gallery row moves when the Bodoni Moda web font arrives; Performance 56, LCP 9.3 s (measured 3 Dec 2026). Same root cause as PERF-05, and PERF-04 for the weight. | OPEN |

## Independent QA pass (2–3 December 2026)

The full register of this pass, with evidence, is in [RELEASE_QA_REPORT.md](RELEASE_QA_REPORT.md). Summary:

| ID | Sev | Finding | Status |
|---|---|---|---|
| QA-01 | P0 | A malformed request target (`GET http://[`) killed the production process | FIXED AND VERIFIED (`server/server.test.mjs`) |
| QA-02 | P0 | Any POST over 100 KB killed the production process (a destroyed socket was read) | FIXED AND VERIFIED |
| QA-03 | P1 | `Origin: null` threw; a forged `X-Forwarded-Host` was believed without a proxy | FIXED AND VERIFIED |
| QA-04 | P1 | An enquiry to a seed vendor reported success though nobody receives it; unknown vendors were accepted | FIXED AND VERIFIED (UI: "Saved, not delivered") |
| QA-05 | P2 | Home, search and for-vendors shared one description; 60 design and luxe titles lacked the brand | FIXED AND VERIFIED |
| QA-06 | P2 | A hard-coded "Nine" for a count of 18 templates | FIXED AND VERIFIED |
| QA-07 | P1 | No `main` landmark on 15 pages and no `h1` on 7 template pages | FIXED AND VERIFIED |
| QA-08 | P2 | A legacy `/invite/<slug>` redirected to a 404 page | FIXED AND VERIFIED |
| QA-09, QA-10 | P3 | Lockfile bump; environment docs | FIXED |
| QA-11 | P2 | Prohibited `aria-label` on 13 template-gallery wrappers and the typewriter text (Accessibility 96) | FIXED AND VERIFIED (Lighthouse 100) |
| QA-12 | P2 | Responsive and touch defects (see [../responsive/RESPONSIVE_AUDIT.md](../responsive/RESPONSIVE_AUDIT.md)) | FIXED AND VERIFIED except RSP-14, RSP-15 (OPEN) and RSP-16 (NOT TESTED) |
