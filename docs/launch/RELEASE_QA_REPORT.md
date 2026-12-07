# Independent release QA report

Review dates: 2 and 3 December 2026. Reviewer: an independent pass over the launch work in [FINAL_LAUNCH_REPORT.md](FINAL_LAUNCH_REPORT.md). It started from a fresh audit and did not assume the earlier fixes were correct. Evidence is named for every result; anything not exercised is listed as not tested.

## Verdict: **NOT APPROVED FOR PRODUCTION YET — CONDITIONALLY READY, MANUAL ACTION REQUIRED**

- **Code:** no known critical (P0) defect remains. The two P0 defects this review found (QA-01, QA-02: one request could kill the production process) are fixed and covered by an automated test.
- **Launch:** blocked on actions that cannot be done from the repository (domain and HTTPS, `SITE_URL`, the legal text's business details and review, admin access, version control and backups). They are MANUAL_ACTIONS.md items 1–5. Until they are done the launch is not approved. Nothing was deployed and nothing was committed (there is no git repository).
- **Strongly recommended before marketing the site:** password reset (no email provider), the fictional sample catalogue (owner decision of 2 Dec 2026, see items 6, 13, 14 in MANUAL_ACTIONS.md), and the mobile weight of the invitations gallery.

## What was run (final build, 3 December 2026)

| Check | Result |
|---|---|
| `npm run verify` | typecheck 0 errors; eslint 0 errors, 9 warnings (all `react-refresh/only-export-components`, the same 9 as before); **vitest 496 / 496 passed, 17 files**; production build succeeds |
| `npm audit` (all dependencies, then `--omit=dev`) | 0 vulnerabilities in both |
| `server/server.test.mjs` (new, part of vitest) | 14 / 14 pass. With the crash fixes (QA-01, QA-02) put back to the original code, 11 of the 14 fail (the file was restored byte-identical afterwards) |
| Responsive matrix | 608 page loads (16 routes × 35 viewports from 320×568 to 3840×2160, plus 200% and 400% zoom and reduced motion): 0 horizontal overflow, 0 clipped text, 0 header overlaps, 0 broken images, 0 fields under 16px on touch, 0 zoom-reflow overflow. Details in [../responsive/RESPONSIVE_TEST_MATRIX.md](../responsive/RESPONSIVE_TEST_MATRIX.md) |
| Dashboard sweep (demo couple, vendor and admin accounts, every tab, 5 widths 320–1440px) | 125 loads, 0 overflow, 0 fields under 16px |
| Lighthouse 12.8.2 (6 pages × mobile and desktop) | Accessibility 100 and Best Practices 100 on all 12 runs; SEO 100 except sign-in (66, blocked from indexing on purpose); table in [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md) |
| Route crawl, English | 148 pages, 285 internal links; one HTTP 404 (the deliberate `/en/does-not-exist`) |
| Route crawl, Nepali and Hindi | 296 pages, 568 internal links, 290 external links listed; two HTTP 404s (the deliberate `does-not-exist` routes) |
| SEO audit of all 423 sitemap URLs | 0 failures; 124 warnings, all of one kind: the same page in two languages has identical title or description text (Nepali and Hindi routes that share a word or are still English). No title over 70 characters, no description over 170 |
| Earlier launch suites (API 145 checks, site serving 46, signed-in flows 39, admin 28, consent 16) | recorded in [TEST_REPORT.md](TEST_REPORT.md) with their counts from the first launch pass; this report does not re-count them. The server-side behaviours this pass changed are covered by the new `server.test.mjs` |

## Findings and fixes

IDs are this report's own. The first column's severity follows the register in PRE_LAUNCH_AUDIT.md.

| ID | Sev | Finding (measured) | Fix | Evidence | Status |
|---|---|---|---|---|---|
| QA-01 | P0 | **A malformed request target killed the production server.** `GET http://[` (and `//[`, `http://x:99999/`) made `new URL()` throw outside any handler, so the process exited. One unauthenticated request took the site down. | `requestUrl()` returns null for an unparsable target and the server answers 400; a last-resort `.catch` on the request handler answers 500 instead of crashing | `server.test.mjs`: four raw targets answer 400 and the server keeps answering. Reverting the fix fails them | FIXED AND VERIFIED |
| QA-02 | P0 | **Any POST over 100 KB killed the production server.** The header code read `req.socket.encrypted` on a socket the body-size check had already destroyed. | The size is checked from `Content-Length` first (413 with `Connection: close`); socket reads are guarded (`req.socket?.encrypted`, `req.socket?.remoteAddress`); sending to a destroyed response is a no-op | `server.test.mjs`: an announced oversize body gets 413 and a chunked oversize body leaves the server alive | FIXED AND VERIFIED |
| QA-03 | P1 | **Cross-site check could be fooled and could 500.** `Origin: null` (sandboxed frames, some privacy modes) made the origin parser throw. A forged `X-Forwarded-Host` was believed even when no proxy is configured, so an attacker could supply the host that the origin was compared with. | `originHost()` returns null for "null" or an unparsable value (answered 403). `X-Forwarded-Host` is used only when `TRUST_PROXY=1`. `.env.example` and ENVIRONMENT_SETUP.md say so | `server.test.mjs`: `Origin: null` → 403; a forged `X-Forwarded-Host` → 403 | FIXED AND VERIFIED |
| QA-04 | P1 | **Incorrect success state: an enquiry to a seed vendor said it was sent.** The 41 sample vendors have no account, so nobody receives it. An unknown vendor slug was also accepted. | The API returns `delivered: true or false`; an unknown vendor is 404 `vendor_not_found`; the form shows "Saved, not delivered" (en, ne, hi) | `server.test.mjs`: aankha-studio `delivered:false`, demo-studio-lalitpur `delivered:true`, unknown vendor 404 | FIXED AND VERIFIED |
| QA-05 | P2 | **Duplicate and brandless SEO text.** The home, search and for-vendors pages shared one description (three groups, one per language); 60 design and luxe pages had titles without the brand; the templates description hard-coded a count. | Search and for-vendors build their own description (search: the real categories; for-vendors: the vendor sign-up text); design and luxe titles carry the brand; descriptions clip at 160 | SEO audit of the sitemap: 188 warnings and 1 failure before (60 brandless titles, 3 same-description groups, 125 same-page-in-two-languages, plus the QA-08 failure), 124 warnings and 0 failures after, every one of them the same page in two languages; `server.test.mjs` checks distinct descriptions and brand in titles | FIXED AND VERIFIED |
| QA-06 | P2 | **Stale hard-coded template count.** "Nine handcrafted invitation experiences" and "See all nine" while the registry holds 18. | The count is read from the registry, in the page, the meta description, the server-side head and all three languages ("{count}" in the dictionaries) | `server.test.mjs`: the templates description does not say "Nine"; the page now reads "Eighteen invitations you can hold" | FIXED AND VERIFIED |
| QA-07 | P1 | **Landmarks and headings missing or wrong on 15 English routes.** The English crawl found no `main` landmark on 15 pages (the templates gallery, the luxe page and template pages) and no `h1` on seven lettering-only templates. | One `<main>` per page: the invitation shell, the gallery and the luxe page wrap their content in `<main style="display:contents">` (no box, no layout change); five templates that had their own inner `<main>` now use a `<div>` so a page never has two; the editor grid has `role="main"`; the seven templates whose artwork carries the title get a visually hidden `h1`. The site and sign-in `<main>` is focusable (`tabindex="-1"`) so the skip link moves focus into it | Crawl before: `main-count` 15 pages, `h1-count` 7. Nepali/Hindi crawl after: `main-count` 2 (the two editor routes, which use `role="main"` on a `div` and so do not match the crawl's `<main>` selector), `h1-count` 0 | FIXED AND VERIFIED |
| QA-08 | P2 | **A legacy URL redirected to a 404 page** (`/invite/royal-heritage` → `/en/invitations/templates/royal-heritage` → 404), a redirect chain. | A legacy `/invite/<slug>` whose slug is not a template renders the not-found page directly | SEO audit: the one failure before, 0 after | FIXED AND VERIFIED |
| QA-09 | P3 | **Dependency lockfile.** `cross-spawn` 7.0.6 in the lockfile. | Lockfile-only bump to 7.1.2 (no `package.json` change) | `npm audit` and `npm audit --omit=dev`: 0 vulnerabilities; verify green | FIXED AND VERIFIED |
| QA-10 | P3 | **Environment docs out of date.** `TRUST_PROXY` also governs which host the cross-site check trusts. | `.env.example` and ENVIRONMENT_SETUP.md updated | read-through | FIXED |
| QA-11 | P2 | **Prohibited ARIA on the templates gallery** (found by Lighthouse: Accessibility 96 on `/en/invitations/templates`). `aria-label` on 13 focusable preview wrappers and on the typewriter text, none with a role. Screen readers may ignore the name. | The wrappers get `role="group"` while they are focusable; the typewriter text keeps a visually hidden full copy and hides the letters one by one | Lighthouse re-run: Accessibility 100 on mobile and desktop; vitest 496 / 496 | FIXED AND VERIFIED |
| QA-12 | P2 | **Touch and layout defects found by the device matrix** (iOS zoom on focus, header clipped at 1024px, small tap targets, sticky hover, mobile toolbar height, long lines, menu without Escape). 18 items, with measured before and after. | See RSP-01 to RSP-18 in [../responsive/RESPONSIVE_AUDIT.md](../responsive/RESPONSIVE_AUDIT.md) | [../responsive/RESPONSIVE_TEST_MATRIX.md](../responsive/RESPONSIVE_TEST_MATRIX.md) | FIXED AND VERIFIED except RSP-14 and RSP-15 |

### Open after this pass

| ID | Sev | Item | Why it is not fixed here |
|---|---|---|---|
| OPEN-01 | P1 | **Mobile performance of `/en/invitations` and the templates gallery**: Performance 52 and 56, LCP 6.0 s and 9.3 s (PERF-04) | Needs design-aware work (render the live previews only near the viewport, lighter poster frames); it changes how the gallery loads |
| OPEN-02 | P2 | **Layout shift on the templates gallery on mobile, CLS 0.116** (target 0.1), caused by the Bodoni Moda web font arriving | Same cause as PERF-05 (13 Google Font families). The fix is self-hosting the fonts or matching fallback metrics, which can change how the cards look |
| OPEN-03 | P1 | No password reset or email verification (SEC-09) | Needs an email provider |
| OPEN-04 | P1 | The four client-dashboard tabs that still read browser-local sample data (DATA-03) | Product work |
| OPEN-05 | P2 | Legal pages are English-only on the Nepali and Hindi routes | Translation and legal review |
| OPEN-06 | — | A real-format phone number and a named contact in the sample wedding (`weddingData.ts`, MANUAL_ACTIONS.md item 13) | Content decision |
| OPEN-07 | P3 | The Remotion player's built-in controls are third-party; only the fullscreen button's hit area was widened (RSP-18) | Library controls |

## The launch register, area by area

This table maps each area of the launch register to the evidence for it. The 19-item requirements list of the first launch plan is not in the retained text of this session, so the areas follow the register's own sections (PRE_LAUNCH_AUDIT.md) and the original brief of "security, accessibility, performance, SEO, responsive, backend and deployment".

| Area | Status | Evidence |
|---|---|---|
| Build, typecheck, lint, unit tests | PASS | verify: 0 type errors, 0 lint errors, 496 / 496 tests, build OK |
| Security (headers, CSP, auth, sessions, origin check, rate limits, secrets, input handling) | PASS after QA-01 to QA-04 | API suite (145 checks, earlier), `server.test.mjs` 14 / 14, 256-page crawl with 0 CSP violations (earlier), `npm audit` 0 |
| Process reliability (crash resistance) | FIXED AND VERIFIED | QA-01, QA-02; reverting the fixes fails 11 of 14 tests |
| SEO (titles, descriptions, canonicals, hreflang, JSON-LD, sitemap, robots, real 404s, redirects) | PASS | SEO audit of 423 URLs: 0 failures; Lighthouse SEO 100 on every indexable page |
| Legal, privacy, consent, analytics | PASS as built; **MANUAL ACTION REQUIRED** for business details, legal review and the GA4 ID | LEG-01 to LEG-03; consent suite 15 / 16 (the miss was fixed in UX-01); GA4 sending was not tested (deliberately blocked) |
| Accessibility | PASS in automation; screen readers NOT TESTED | Lighthouse 100 on every page measured, landmarks fixed (QA-07), ARIA fixed (QA-11), keyboard suite 6 / 6, skip link and focus verified in the matrix |
| Responsive and device adaptation | PASS on Chromium; real devices, Safari and Firefox NOT TESTED | 608-load matrix and 125-load dashboard sweep; [../responsive/FINAL_RESPONSIVE_REPORT.md](../responsive/FINAL_RESPONSIVE_REPORT.md) |
| Performance | PASS on desktop (Performance ≥ 90 except `/invitations` 81); **FAIL on mobile for the invitations gallery** (OPEN-01) | PERFORMANCE_REPORT.md, QA re-measurement |
| Backend and data (API, database, enquiries, accounts) | PASS with the open items above | API and flows suites (earlier), QA-04, DATA-02 to DATA-04 |
| Deployment | **MANUAL ACTION REQUIRED** | DEPLOYMENT_GUIDE.md and ENVIRONMENT_SETUP.md describe it; there is no host, TLS or proxy to test against |
| Content integrity (no fabricated business facts) | PASS with owner decisions recorded | The seed vendors stay by owner decision, the footer says they are fictional, no structured data claims ratings; MANUAL_ACTIONS.md items 13 and 14 |

## Not tested

- Firefox and WebKit; real iPhone, iPad, Android and foldable devices. Touch was emulated in Chromium (`pointer: coarse` matched through touch emulation), so Safari's own zoom-on-focus and toolbar behaviour are inferred from the 16px field size and the `svh` units, not observed.
- Screen readers (NVDA, JAWS, VoiceOver, TalkBack).
- A real HTTPS host, CDN or reverse proxy: HSTS, `TRUST_PROXY`, `X-Forwarded-Host` and `upgrade-insecure-requests` are verified through code review and the test server only.
- Supabase mode (no project is configured).
- Sending data to Google Analytics (blocked in tests on purpose).
- Email (there is none yet), payments (none exist), and load or stress behaviour beyond the oversize-request tests.
- Mobile Lighthouse results are lab runs on a fast local machine with simulated throttling; there is no field data yet.

## What I changed in this pass (files)

`server/index.mjs`, `server/seo.mjs`, `server/server.test.mjs` (new), `src/data/templateSlugs.ts` (new), `src/data/templateRegistry.ts`, `src/i18n/en.json`, `ne.json`, `hi.json`, `src/i18n/vendor.ts`, `src/lib/vendorApi.ts`, `src/components/EnquiryForm.tsx`, `src/layouts/SiteLayout.tsx`, `src/components/auth/AuthShell.tsx`, `src/components/invitation/InvitationShell.tsx`, `TemplatePreviews.tsx`, `NepalPreviews.tsx`, `src/components/motion/reveals.tsx`, five template files (`<main>` to `<div>`), `src/components/luxe/LuxeInvitation.tsx`, `src/pages/TemplatesPage.tsx`, `EditorPage.tsx`, `InvitationsPage.tsx`, `VendorPage.tsx`, `ClientDashboardPage.tsx`, `src/components/invite/CeremonyDetails.tsx`, `invite.css`, `SiteHeader.tsx`, `DashboardLayout.tsx`, `src/styles/globals.css`, `account.css`, `auth.css`, `stationery.css`, `system.css`, `vendor.css`, `package-lock.json`, `.env.example`, and the documentation under `docs/`. No dependency was added or removed; no database was modified (every test used a throwaway SQLite file); no secret was printed.
