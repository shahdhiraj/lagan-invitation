# Final launch report — 2 December 2026

## Readiness status: **CONDITIONALLY READY — MANUAL ACTION REQUIRED** (not approved for production)

An independent QA pass on 2–3 December 2026 re-audited this work, found and fixed two P0 crashes and several other defects, and did **not** approve the launch while the manual blockers remain: see [RELEASE_QA_REPORT.md](RELEASE_QA_REPORT.md). The responsive audit is in [../responsive/FINAL_RESPONSIVE_REPORT.md](../responsive/FINAL_RESPONSIVE_REPORT.md).

The application builds, passes its checks and has no known critical security or functional defect. It must not go live until the blocking manual actions are done: domain + HTTPS + `SITE_URL`, the legal text's business details and legal review, an admin access decision, and version control with database backups (MANUAL_ACTIONS.md 1–5). Two product gaps are strongly recommended before marketing it: password reset (needs an email provider) and the fictional sample catalogue (kept by owner decision).

## Project
- Vite 8 + React 19 + React Router 7 single-page app in English, Nepali and Hindi; Node 24 API on node:sqlite in `server/`; npm (package-lock.json).
- Production: one Node process (`npm start`) serving the API and `dist/`; no hosting configuration exists in the repository.
- Routes inspected: 64 route patterns × 3 languages (marketplace, vendor and landing pages, invitations, 19 design previews, 18 stationery templates, luxe, auth, dashboards, legal, 404).

## What changed (by category)
- **Security:** production crash on malformed URLs fixed; demo accounts locked against credential changes; CSP and security headers on every response; proxy-aware rate limiting; honeypot on the public enquiry form.
- **Reliability:** correct MIME types for the map worker and preview videos; byte-range responses for media; HEAD support.
- **SEO:** server-injected per-page title/description/canonical/hreflang/Open Graph/Twitter/JSON-LD in all three languages; real 404 statuses; generated robots.txt and 423-URL sitemap; staging-safe noindex until `SITE_URL` is set; server-side redirects; brand social image; page titles no longer overwritten on direct load.
- **Legal and consent:** privacy policy and terms pages (drafts with highlighted unconfirmed facts), linked from footer, sign-up and enquiry form; GA4 behind a consent banner, off unless configured.
- **Performance:** brotli/gzip, route code splitting (main bundle 2,118 → 594 KB), immutable caching, layout-shift fix (CLS 0.68 → ≤ 0.074).
- **Accessibility and responsive:** header overflow at tablet widths fixed; label-in-name fixes; calendar semantics and contrast; inert hidden previews; invitation hover contrast; keyboard path verified.
- **Brand:** favicon set, app icons and manifest from the real Lagan mark; Next/Vercel starter files removed.
- **Admin dashboard (same session):** all tabs now read the database; the mock reviews tab is gone.
- **Content:** "For vendors" page now leads to vendor sign-up instead of an outdated "coming soon".

## Results (details in PERFORMANCE_REPORT.md and TEST_REPORT.md)
- `npm run verify` (after the QA pass, 3 Dec 2026): typecheck clean, lint 0 errors, **496/496 tests** (17 files), build OK. `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities.
- Lighthouse 12.8.2, re-measured on the final build (12 runs): Accessibility **100** and Best Practices **100** on every run; SEO **100** on every indexable page (sign-in is 66 because it is blocked from indexing on purpose). Desktop Performance 91–93 on home, search, vendor and templates, 81 on `/invitations`. Mobile Performance 85–88 on home, search and vendor (earlier run: 78–79 on home and search; baseline 51–53), but **52 on `/invitations` and 56 on the templates gallery**. Mobile CLS is 0.116 on the templates gallery (web-font swap); every other page is at or under 0.098. See PERFORMANCE_REPORT.md.
- 256-page crawl: 0 JS errors, 0 CSP violations. Responsive matrix of 608 page loads (320×568 to 3840×2160, zoom, reduced motion): 0 overflow; dashboard sweep 125 loads: 0 overflow.

## Remaining issues
| Sev | Issue | Where |
|---|---|---|
| P1 | No password reset / email verification | accounts (needs email provider) |
| P1 | 41 fictional seed vendors with ratings and reviews in production (owner decision) | marketplace |
| P1 | Client dashboard tabs Card & Sections, Ceremonies, Guests & RSVPs, Vendors & Checklist read browser-local sample data | `/dashboard/client` |
| P1 | `/invitations` and the templates gallery heavy on mobile (Performance 52 and 56, LCP 6.0 s and 9.3 s, about 3 MB) | invitations gallery |
| P1 | Mobile Performance below 90 on the other pages (85–88; render-blocking fonts, client rendering) | all pages |
| P2 | Templates gallery mobile CLS 0.116, over the 0.1 target (Bodoni Moda web-font swap) | templates gallery |
| P2 | Sample wedding names a contact with a real-format mobile number; seed vendors show Verified and reply-time badges (owner decisions) | `weddingData.ts`, marketplace |
| P2 | 13 Google Font families loaded on every page (third-party, render-blocking) | `index.html` |
| P2 | Legal pages English-only on ne/hi routes | legal pages |
| P2 | Enquiries to seed vendors reach no one (the form now says "Saved, not delivered", QA-04) | enquiries |
| P2 | OpenStreetMap public tile server not for production traffic | search map |
| P3 | 9 lint warnings (fast-refresh exports) | various |
| — | Not tested: Firefox/WebKit, real iOS/Android devices, screen readers, a real HTTPS host | — |

## Files
Created: `server/seo.mjs`, `src/content/legal.ts`, `src/pages/LegalPage.tsx`, `src/lib/analytics.ts`, `src/components/ConsentBanner.tsx`, `scripts/gen-brand-icons.mjs`, `public/favicon.svg`, `public/icons/*` (4), `public/og/lagan-1200x630.png`, `public/site.webmanifest`, `docs/launch/*`.
Modified: `server/index.mjs`, `server/db.mjs`, `src/App.tsx`, `src/layouts/LangLayout.tsx`, `src/layouts/SiteLayout.tsx`, `src/components/SiteHeader.tsx`, `src/components/SiteFooter.tsx`, `src/components/LangToggle.tsx`, `src/components/EnquiryForm.tsx`, `src/components/AvailabilityCalendar.tsx`, `src/components/vendor/VendorPanels.tsx`, `src/components/invitation/StationeryCards.tsx`, `src/components/invite/DesignCard.tsx`, `src/components/invite/HeroSection.tsx`, `src/components/admin/AdminPanels.tsx`, `src/pages/AdminDashboardPage.tsx`, `src/pages/ForVendorsPage.tsx`, `src/pages/SignInPage.tsx`, `src/pages/SignUpPage.tsx`, `src/pages/SearchPage.tsx`, `src/lib/vendorApi.ts`, `src/i18n/vendor.ts`, `src/styles/system.css`, `src/vite-env.d.ts`, `index.html`, `package.json` (scripts `verify`, `icons`), `.env.example`, `public/favicon.ico`.
Removed: `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` (unused starter files).
Dependencies added or removed: none (the QA pass bumped one lockfile entry, `cross-spawn` 7.0.6 → 7.1.2). Files changed by the QA and responsive passes are listed in RELEASE_QA_REPORT.md and RESPONSIVE_AUDIT.md.

## Trade-offs
- `<main>` is at least one screen tall (fixes CLS); on very short pages (404, For vendors) the footer starts one scroll down.
- Below 1024 px the header shows the menu button instead of the inline links and account buttons (the full bar did not fit).
- Fonts stay on Google Fonts (render-blocking) rather than risk visible font-swap shifts; self-hosting is the recommended next step.
- CSP keeps `style-src 'unsafe-inline'` because React and the animation libraries set inline styles.
