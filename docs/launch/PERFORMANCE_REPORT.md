# Performance report (lab measurements)

**Tool:** Lighthouse 12.8.2 via `npx`, local Chrome headless on Windows 11, default throttling (mobile: simulated slow 4G + 4× CPU, Moto G Power viewport; desktop: `--preset=desktop`). **Server:** the production build served by `npm start`'s server (`NODE_ENV=production`) on localhost, fresh SQLite database. Lab data only: no field (CrUX) data exists yet, so INP is not available. Localhost has no network latency for the document, so TTFB is optimistic compared with a real host.

**Runs:**
- *Baseline*: before any launch change (2 Dec 2026). `SITE_URL` not set (robots.txt did not exist yet, hence SEO 91).
- *After*: all launch changes except the last three (header breakpoint, CSP media fix, compression pre-warming), `SITE_URL` set to the test origin so the page is indexable as on production.
- *Final*: the delivered build. Only mobile `/en` and `/en/search` completed: Lighthouse then failed repeatedly with its own `NO_NAVSTART` trace error ("run Lighthouse again"), on this machine, for every remaining page; those cells are left empty rather than estimated.

## Mobile

| Page | Run | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS | JS KB | Total KB | Req |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| /en | baseline | 51 | 100 | 100 | 91 | 15.5 s | 15.6 s | 210 ms | 0.004 | 2,323 | 2,860 | 12 |
| /en | after | 48 | 100 | 100 | 100 | 5.4 s | 7.6 s | 380 ms | 0.005 | 239 | 390 | 21 |
| /en | **final** | **79** | 100 | 100 | 100 | 3.6 s | 4.0 s | 30 ms | 0.001 | 239 | 390 | 21 |
| /en/search | baseline | 53 | 100 | 100 | 91 | 15.4 s | 15.6 s | 150 ms | 0.001 | 2,323 | 2,845 | 11 |
| /en/search | after | 72 | 100 | 100 | 100 | 3.0 s | 3.6 s | 440 ms | 0.001 | 237 | 382 | 20 |
| /en/search | **final** | **78** | 100 | 100 | 100 | 3.7 s | 4.2 s | 30 ms | 0.002 | 237 | 382 | 20 |
| /en/v/himali-garden-palace | baseline | 52 | 87 | 100 | 91 | 15.5 s | 15.7 s | 200 ms | 0.004 | 2,323 | 2,911 | 12 |
| /en/v/himali-garden-palace | after | 66 | 100 | 100 | 100 | 3.0 s | 3.7 s | 680 ms | 0.004 | 243 | 449 | 22 |
| /en/invitations | baseline | 33 | 96 | 100 | 91 | 15.9 s | 20.0 s | 830 ms | 0.098 | 2,326 | 5,247 | 39 |
| /en/invitations | after | 28 | 100 | 100 | 100 | 4.9 s | 6.6 s | 4,460 ms | 0.048 | 393 | 3,057 | 80 |
| /en/photographers/kathmandu | baseline | 55 | 100 | 100 | 91 | 15.2 s | 15.5 s | 40 ms | 0.001 | 2,323 | 2,845 | 11 |
| /en/photographers/kathmandu | after | 69 | 100 | 100 | 100 | 2.8 s | 3.7 s | 560 ms | 0.001 | 232 | 367 | 18 |

The mobile `/en` "after" figure (48) included the server compressing every bundle at maximum quality on that first request (TTFB 1.4 s); the final build compresses fast on demand and pre-warms the best copies at start.

## Desktop

| Page | Run | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS | Total KB |
|---|---|---|---|---|---|---|---|---|---|---|
| /en | baseline | 45 | 100 | 100 | 91 | 2.8 s | 2.9 s | 0 ms | **0.669** | 2,860 |
| /en | after | **91** | 100 | 100 | 100 | 1.3 s | 1.3 s | 0 ms | 0.010 | 390 |
| /en/search | baseline | 67 | 100 | 100 | 91 | 2.9 s | 2.9 s | 0 ms | 0.062 | 2,845 |
| /en/search | after | **90** | 100 | 100 | 100 | 1.3 s | 1.3 s | 0 ms | 0.004 | 382 |
| /en/v/himali-garden-palace | baseline | 46 | 87 | 100 | 91 | 2.8 s | 2.8 s | 0 ms | **0.681** | 2,911 |
| /en/v/himali-garden-palace | after | **92** | 100 | 100 | 100 | 1.3 s | 1.3 s | 0 ms | 0.022 | 449 |
| /en/invitations | baseline | 56 | 96 | 100 | 91 | 3.2 s | 4.2 s | 20 ms | 0.102 | 7,347 |
| /en/invitations | after | 68 | 100 | 100 | 100 | 2.4 s | 2.5 s | 80 ms | 0.074 | 5,102 |
| /en/photographers/kathmandu | baseline | 46 | 100 | 100 | 91 | 2.7 s | 2.8 s | 0 ms | **0.640** | 2,845 |
| /en/photographers/kathmandu | after | **92** | 100 | 100 | 100 | 1.3 s | 1.3 s | 0 ms | 0.001 | 367 |

## QA re-measurement (3 December 2026, final build)

Same tool and method as above (Lighthouse 12.8.2, simulated throttling, localhost production server, fresh database, `SITE_URL` set to a test origin). All 12 runs completed this time (no `NO_NAVSTART` failures), so the cells the "final" run left empty are filled for these pages. Mobile Performance is higher than the 78–79 recorded earlier on the same pages. The same build was not re-run under the earlier conditions, so the difference is reported as measured, not attributed to a change; lab scores on this machine move by several points between sessions.

| Page | Device | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|---|---|
| /en | mobile | 88 | 100 | 100 | 100 | 2.8 s | 3.2 s | 60 ms | 0.005 |
| /en | desktop | 92 | 100 | 100 | 100 | 1.3 s | 1.3 s | 0 ms | 0.010 |
| /en/search | mobile | 86 | 100 | 100 | 100 | 2.7 s | 3.2 s | 140 ms | 0.001 |
| /en/search | desktop | 91 | 100 | 100 | 100 | 1.3 s | 1.3 s | 0 ms | 0.004 |
| /en/v/aankha-studio | mobile | 85 | 100 | 100 | 100 | 2.8 s | 3.4 s | 110 ms | 0.001 |
| /en/v/aankha-studio | desktop | 93 | 100 | 100 | 100 | 1.3 s | 1.3 s | 0 ms | 0.001 |
| /en/invitations | mobile | 52 | 100 | 100 | 100 | 3.6 s | 6.0 s | 400 ms | 0.098 |
| /en/invitations | desktop | 81 | 100 | 100 | 100 | 1.3 s | 1.8 s | 40 ms | 0.074 |
| /en/invitations/templates | mobile | 56 | 100 | 100 | 100 | 3.5 s | 9.3 s | 220 ms | 0.116 |
| /en/invitations/templates | desktop | 92 | 100 | 100 | 100 | 1.3 s | 1.3 s | 0 ms | 0.008 |
| /en/sign-in | mobile | 85 | 100 | 100 | **66** | 3.0 s | 3.3 s | 40 ms | 0.001 |
| /en/sign-in | desktop | 93 | 100 | 100 | **66** | 1.3 s | 1.3 s | 0 ms | 0.000 |

- **Sign-in SEO 66 is by design.** The only failing audit is "page is blocked from indexing": `robots.txt` disallows the sign-in and sign-up pages on purpose (private areas). It is not a defect.
- **Templates accessibility.** The first run scored 96: the gallery's preview wrappers carried `aria-label` on elements with no role (13 wrappers in `TemplatePreviews.tsx` and `NepalPreviews.tsx`, plus the typewriter text). Fixed (QA-11 in RELEASE_QA_REPORT.md) and re-measured at 100 on mobile and desktop.
- **Open: layout shift on the templates gallery, mobile (CLS 0.116, target 0.1).** Lighthouse attributes 0.113 of it to the first gallery row moving when the Bodoni Moda web font arrives. It is the same cause as PERF-05 (Google Fonts, 13 families, not self-hosted). Not changed: a fix means self-hosting the fonts or matching fallback metrics, which can change how the cards look. `/en/invitations` mobile CLS (0.098) is also web-font swap on the lede and is inside the target by 0.002.
- **Open: `/en/invitations` mobile Performance 52 and templates mobile 56** (PERF-04). LCP 6.0 s and 9.3 s are far from the 2.5 s target. TBT on `/invitations` mobile measured 400 ms here against 4,460 ms in the "after" run above, so the figure is unstable between runs; treat the page as failing the target either way.
- Desktop Performance is at or above 90 on every page except `/en/invitations` (81).

## What changed the numbers
- Brotli/gzip on every text response (the JS bundle: 2.1 MB raw → ~500 KB brotli).
- Route-level code splitting (main bundle 2,118 KB → 594 KB; per-page JS ~232–393 KB transferred).
- CLS: the main area is at least one screen tall, so the footer no longer jumps when API data arrives.
- Immutable caching of hashed assets, 304s for the rest.

## Against the targets (Perf ≥ 90, A11y ≥ 95, BP ≥ 95, SEO ≥ 95, LCP ≤ 2.5 s, CLS ≤ 0.1)
- Met on every measured page: Accessibility 100, Best Practices 100, SEO 100, CLS ≤ 0.074.
- Desktop Performance ≥ 90 on 4 of 5 pages; `/invitations` is 68.
- Not met on mobile: Performance 78–79 (final) and LCP ~4 s. The remaining cost is the render-blocking Google Fonts stylesheet (13 families) and the JavaScript the pages need before they can render (client-rendered app). `/invitations` mobile is the weakest page (PERF-04) and its TBT rose versus baseline: in the baseline the 2.3 MB bundle arrived after ~15 s, so most of the gallery's animation work fell outside the measured window; LCP improved from 20.0 s to 6.6 s.
- Next steps, in order of expected gain: self-host and split the fonts (PERF-05); render the invitation gallery's live previews only near the viewport (PERF-04); then consider prerendering the marketplace pages.
