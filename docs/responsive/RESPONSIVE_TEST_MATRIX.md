# Responsive test matrix

Test dates: 2 and 3 December 2026. Browser: Google Chrome 158 (headless), driven over the DevTools protocol with a small driver (no Playwright in the project). Server: the production build on localhost (`NODE_ENV=production`), throwaway SQLite database, demo accounts on. Only Chromium was used.

Statuses: PASS, FIXED AND VERIFIED, FAIL, NOT TESTED, MANUAL ACTION REQUIRED, NOT APPLICABLE.

## 1. Viewports (35, all tested)

| Group | Sizes (CSS px) |
|---|---|
| The 19 requested | 320×568, 360×640, 375×667, 390×844, 393×852, 412×915, 430×932, 600×960, 768×1024, 820×1180, 1024×768, 1280×720, 1366×768, 1440×900, 1536×864, 1920×1080, 2560×1440, 3440×1440, 3840×2160 |
| In-between widths, around the breakpoints | 340×700, 480×860, 540×900, 639×900, 700×1000, 767×1000, 900×1100, 1023×900, 1100×800, 1279×800 |
| Landscape phones, tablets and split screens | 568×320, 667×375, 844×390, 915×412, 1180×820, 960×600 |
| Zoom (WCAG 1.4.10) | 640×360 (a 1280px window at 200%) and 320×256 (at 400%) |
| Reduced motion | 390×844 with `prefers-reduced-motion: reduce` |

Touch emulation (`maxTouchPoints` 5, so `(pointer: coarse)` matches) is on for every viewport under 1024px and for portrait viewports under 1200px. Device pixel ratio is 1.

## 2. Routes (16)

`/en`, `/en/search`, `/en/v/aankha-studio`, `/en/photographers/kathmandu`, `/en/invitations`, `/en/invitations/templates`, `/en/invitations/templates/royal-typewriter`, `/en/luxe`, `/en/designs/himal`, `/en/for-vendors`, `/en/privacy-policy`, `/en/nope-404`, `/en/sign-in`, `/en/sign-up/vendor`, `/ne`, `/hi/search`. These cover the marketplace, a vendor page, the gallery, a stationery template, the luxe sample, a design preview, the legal pages, the 404, auth, and one Nepali and one Hindi route. Most are English; the other pages of the site share the same layouts, and the earlier launch crawl loaded every route in all three languages (see [../launch/TEST_REPORT.md](../launch/TEST_REPORT.md)).

Dashboards need a signed-in account, so they have their own sweep (section 5).

## 3. What each load checks

| Probe | Pass condition |
|---|---|
| Overflow | `scrollWidth` does not exceed the viewport (no sideways page scroll) |
| Clipped text | no visible text element hides overflow while its content is wider than its box (ignoring ellipsis and 1px screen-reader-only text) |
| Header overlap | no two header controls overlap by more than 2px |
| Touch targets (touch viewports) | visible controls that are not inline in a sentence are at least 24×24 (WCAG 2.5.8) |
| Field text (touch viewports) | no text field, select or textarea under 16px (iOS Safari zooms the page otherwise) |
| Line length | no paragraph over about 95 characters per line |
| Broken images | no `<img>` with a source that failed to load |
| Reduced motion | nothing in `main` stays invisible once the page settles |
| Zoom reflow | no sideways scrolling at 200% and 400% |

The matrix runs 608 loads: 16 routes × 35 viewports (560), plus 32 zoom loads, plus 16 reduced-motion loads.

## 4. Results

| Probe | Before the fixes (2 Dec, 9:35 pm) | Final build (3 Dec) | Status |
|---|---|---|---|
| Overflow (sideways page scroll) | 0 | 0 | PASS |
| Zoom reflow at 200% / 400% | 0 | 0 | PASS |
| Header overlap | 0 | 0 | PASS |
| Broken images | 0 | 0 | PASS |
| Fields under 16px on touch | 69 flags: the search sort box (14px) and the enquiry form's fields (13px) on touch viewports | 0 | FIXED AND VERIFIED (RSP-02) |
| Line length over 95 characters | 23 flags on `/en/invitations` and the vendor page | 0 | FIXED AND VERIFIED (RSP-07) |
| Touch targets under 24px | 276 flags | 69 flags, all classified below | FIXED AND VERIFIED (RSP-03, 04, 05, 06, 17, 18), remainder PASS by exception |
| Clipped text | 420 flags | 0 | see note |
| Reduced-motion text invisible | 2 routes | 2 routes | PASS (hidden by design) |

**Clipped-text note.** The first probe also counted 1px screen-reader-only text (the skip link, the "Year" and "Month" labels, the Nepali and Hindi skip links), which is hidden on purpose. That is why 420 flags dropped to 0 when the probe skipped elements 1px or smaller; they were not 420 defects. The one genuine clip in that list was "Invitations" (and "निम्तो" in Nepali) in the header at 1024–1279px (RSP-01), which a width measurement confirmed (83 of 101px visible). It is fixed and was re-measured at 1024, 1100, 1180, 1279 and 1280px in English, Nepali and Hindi.

**Touch-target flags left in the final run (69), all PASS by exception:**

| Count | Route | What | Why it passes |
|---|---|---|---|
| 23 | `/en/v/aankha-studio` | Breadcrumb links "Find vendors" (82×18) and the category link (186×18) | Text links in a breadcrumb line: WCAG 2.5.8's spacing exception applies (no other target within 24px of their centres). They sit in a `nav`, so the probe does not recognise them as inline in a sentence |
| 23 | `/en/designs/himal` | Radio and checkbox inputs in the RSVP form (13–16px) | Each sits inside a label that is the real target, 24px or taller |
| 1 | `/en/designs/himal` at 568×320 | "Let the sun rise" 20×30 | A measurement taken about a second after load, while the button's entrance animation is still growing it. Settled size: 165–171×48 (checked at 667×375 after 600, 1100 and 2500ms) |
| 23 | `/en/sign-up/vendor` | The terms checkbox (18×18) | Inside a label that is 24px tall (RSP-06) |

**Reduced-motion note.** `/en/invitations/templates` and `/en/luxe` report hidden text under reduced motion. It is hidden with motion on as well: the stationery faces that are not yet shown, and the luxe card behind its "Open the doors" gate. After the gate opens with reduced motion on, the luxe card is fully visible (checked). PASS, not a defect (RSP-13).

### Findings from these runs, by ID

| ID | Result |
|---|---|
| RSP-01 header clipped at 1024px | FIXED AND VERIFIED |
| RSP-02 iOS zoom on focus | FIXED AND VERIFIED: touch 16px, desktop sizes unchanged (14px sort box, 13px enquiry fields), the RSVP fields of the Narsingha, Heritage and Parchment templates unchanged (16px) |
| RSP-03 photo dots | FIXED AND VERIFIED: 24px wide |
| RSP-04 unnamed ✕ buttons in the couple dashboard | FIXED AND VERIFIED: named "Delete: guest or task name", 44×44px at 375 and 1440px |
| RSP-05 dashboard stat buttons | FIXED AND VERIFIED: 44px |
| RSP-06 terms checkbox row | FIXED AND VERIFIED: 24px |
| RSP-07 line length | FIXED AND VERIFIED: 0 flags |
| RSP-17 "Map ↗" links on the invitation card | FIXED AND VERIFIED: 37×24 at 375 and 1440px |
| RSP-18 fullscreen button of the film player | FIXED AND VERIFIED: 40×37; control bar checked in a screenshot |

## 5. Dashboard sweep

Demo couple, vendor and admin accounts, signed in over the API, every sidebar tab, at 320×640, 375×812, 768×1024, 1024×768 and 1440×900 (touch emulation under 1024px).

| Result | Value |
|---|---|
| Page loads | 125 |
| Sideways page overflow | 0 |
| Fields under 16px | 0 |
| Header overlap | 0 |
| Small targets | only checkboxes inside labels (13×20, 20×20, 13×13), all PASS by the label exception |
| Couple dashboard ✕ buttons | named and 44×44 at 375 and 1440px |

## 6. Not covered by this matrix

| Item | Status |
|---|---|
| Safari, Firefox, iOS and Android browsers; real devices | NOT TESTED / MANUAL ACTION REQUIRED. Touch was emulated. The 16px field rule and the `svh` units follow the documented iOS Safari behaviour but were not observed on a device |
| Foldables (hinge and spanning APIs), dual-screen | NOT TESTED |
| OS-level text scaling and browser minimum font size on a real phone | NOT TESTED |
| Browser zoom of 300% and zoom with a real browser's own zoom (only 200% and 400% as CSS widths) | NOT TESTED beyond the two widths above |
| Printing | NOT TESTED |
| Signed-in pages other than the three dashboards (account panels, the editor while signed in) | covered by the earlier launch suites at 390px and by the dashboard sweep, not by this matrix |
| Orientation changes while a page is open (rotation events) | NOT TESTED: each orientation was loaded fresh |
| Performance and Core Web Vitals | see [../launch/PERFORMANCE_REPORT.md](../launch/PERFORMANCE_REPORT.md) |

## 7. How to re-run

The scripts are in [tools/](tools/): `cdp.mjs` (the driver), `matrix.mjs` (sections 1–4) and `dash-sweep.mjs` (section 5). They need Chrome and Node 24, which has a global `WebSocket`; no package is installed.

```powershell
# start the production server on a throwaway database, then:
$env:NODE_ENV = "production"; $env:PORT = "8790"; $env:LAGAN_DB = "$env:TEMP\qa.db"; $env:LAGAN_DEMO = "1"
Start-Process node -ArgumentList "server/index.mjs"
node docs\responsive\tools\matrix.mjs http://127.0.0.1:8790          # roughly 10–15 minutes; prints a summary
node docs\responsive\tools\matrix.mjs http://127.0.0.1:8790 /en/sign-in   # one route
node docs\responsive\tools\dash-sweep.mjs                              # needs LAGAN_DEMO=1
```

Set `CHROME_PATH` if Chrome is not in the default Windows location, `QA_OUT` for the JSON result file (default: the temp folder) and `QA_BASE` for the dashboard sweep's server address. Never point the tests at `server/data/lagan.db`.
