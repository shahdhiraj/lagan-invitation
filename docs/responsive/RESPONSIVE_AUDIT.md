# Responsive and device-adaptive audit

Audit date: 2 December 2026. Scope: the whole site (marketplace, vendor and landing pages, invitations gallery, 19 design previews, 18 stationery templates, luxe sample, auth, three dashboards, legal pages, 404) in English, Nepali and Hindi.

Statuses: **PASS** (already correct, verified), **FIXED AND VERIFIED**, **FAIL** (known defect, not fixed), **NOT TESTED**, **MANUAL ACTION REQUIRED**, **NOT APPLICABLE**. Evidence for every result is in [RESPONSIVE_TEST_MATRIX.md](RESPONSIVE_TEST_MATRIX.md).

The site was already responsive. This pass kept its design, components, content and animations. It fixed the defects that measurement found, rather than rebuilding layouts.

## 1. What the site already had (the responsive architecture)

| Layer | What exists | Where |
|---|---|---|
| Viewport | `width=device-width, initial-scale=1.0`. Pinch zoom is not disabled (no `maximum-scale` or `user-scalable=no`). | `index.html` |
| Fluid spacing | `--gut: clamp(16px, 2vw, 32px)` page gutter, `--sec: clamp(56px, 7vw, 112px)` section rhythm, `--max: 1280px` content width, `--nav-h: 64px`, a 6–40px spacing scale and radius tokens | `src/styles/system.css` |
| Fluid type | `clamp()` on every heading and lead style: `.lg-display` 40→88px, `.lg-h1` 34→64, `.lg-h2` 30→52, `.lg-h3` 22→30, `.lg-lede` 16→19 with a 52ch measure; `text-wrap: balance / pretty` | `src/styles/system.css` |
| Breakpoints | Tailwind defaults: `sm` 640 (≈207 uses), `md` 768 (≈86), `lg` 1024 (≈120), `xl` 1280 (≈9). Feature stylesheets add their own queries between 520 and 1180px. | components, `src/styles/*.css` |
| Container queries | The stationery and template cards adapt to the space they get, not the window (640/700/820/880px containers), so the same card works in the gallery, the editor preview and full screen. | `stationery-fx.css`, `royalHeritage.css`, `royalNarsingha.css`, `royalPeacock.css` |
| Navigation | Below 1024px the header collapses to a menu button (a disclosure, `aria-expanded`/`aria-controls`). Dashboards collapse their sidebar the same way. | `SiteHeader.tsx`, `DashboardLayout.tsx` |
| Viewport units | About 103 `dvh`/`svh` uses for full-screen stages, gates and heroes, mostly with a `vh` fallback first. | template and invitation CSS |
| Safe areas | `env(safe-area-inset-*)` on about 23 fixed or bottom elements (consent banner, toasts, stage controls). See RSP-12. | various |
| Tables | Wide tables (admin, vendor, RSVPs) sit in a horizontal scroller (`.vd-table-wrap`, `overflow-x-auto`) with a minimum width, so the page itself never scrolls sideways. | `vendor.css`, `ClientDashboardPage.tsx`, `RepliesPage.tsx` |
| Touch sizes | Buttons, chips, links and nav pills have `min-height: 44px` (small buttons 40px). | `system.css` |
| Motion | `prefers-reduced-motion` is handled in about 33 files. Lenis smooth scrolling is not started under reduced motion. Reveal animations start visible and only move when motion is welcome. | `system.css`, template CSS, `useLenis` |
| Images | 77 `<img>` elements; 32 lazy, 41 with explicit `width`/`height`; `<picture>` with modern formats for the stationery and stage art. No `srcset` resolution switching (RSP-14). | components |

## 2. Findings and changes

| ID | Sev | Finding (measured) | Fix | Status |
|---|---|---|---|---|
| RSP-01 | P2 | **Header link clipped at 1024px.** The full bar has 10 controls and needs about 18px more than a 1024px window gives it. Flex shrank the nav pills, which hide overflow: "Invitations" got 83 of its 101px; in Nepali "निम्तो" got 52 of 60px. | Between 1024 and 1279px only: nav pills use 10px side padding instead of 14, keep their width (`flex-shrink: 0`), and the nav sits 8px from the logo instead of 24. Wider screens are unchanged. | FIXED AND VERIFIED: no clipped label and the bar inside the window at 1024/1100/1180/1279/1280px in en/ne/hi |
| RSP-02 | P1 | **iOS zooms the page when a field is focused.** iOS Safari zooms whenever a focused field's text is under 16px. The global `font: inherit` reset let small surrounding text shrink fields: the search sort select (14px) and every enquiry-form field (13px). | On touch screens (`pointer: coarse`), a field that only inherits its size never goes below 16px. The rule has element weight, so any field a stylesheet sizes on purpose keeps its size. The enquiry form gets 16px on touch. Desktop sizes are unchanged. | FIXED AND VERIFIED: touch 16px, desktop 14px/13px as before; RSVP fields in the Narsingha/Heritage/Parchment templates unchanged (16px) |
| RSP-03 | P2 | **Photo carousel dots 22×44px** with no gap between them (below the WCAG 2.2 AA 24px minimum target). | Hit area 24px wide; the visible dot is unchanged. | FIXED AND VERIFIED |
| RSP-04 | P2 | **Unnamed 11×20px delete buttons** in the couple dashboard (RSVP rows and checklist tasks). A screen reader announced "multiplication x". | Named "Delete: guest or task name" in each language; 44×44px hit area with a negative margin, so row heights do not change. | FIXED AND VERIFIED (dashboard sweep) |
| RSP-05 | P3 | Dashboard stat numbers that open a tab are 10–18px wide buttons. They pass WCAG's spacing exception but are hard to hit with a thumb. | `min-width`/`min-height: 44px`, text still left-aligned. | FIXED AND VERIFIED |
| RSP-06 | P3 | Sign-up terms checkbox label 22px tall. | `min-height: 24px`. | FIXED AND VERIFIED |
| RSP-07 | P3 | **Line length.** The invitations page note, the stationery intro on the same page and a vendor's "About" paragraph ran to about 96–107 characters a line on tablets and laptops. | `max-width: 70ch` on all three. | FIXED AND VERIFIED (the final matrix reports no paragraph over 95 characters; the stationery intro measured 604px at 16px) |
| RSP-08 | P2 | **Sticky hover on touch screens.** A tap leaves `:hover` applied, so cards stayed lifted and arrows stayed shifted after a tap. | `@media (hover: none)`: the lift and slide movements stay for mouse and keyboard focus only; colour feedback is kept. | FIXED AND VERIFIED (`hover: none` rules in the built CSS; no layout change) |
| RSP-09 | P2 | **Mobile browser toolbars.** `100vh` is taller than the visible area while the iOS/Android toolbar shows, so full-height layouts were cut off at the bottom: the stationery stage and loading screen, and the dashboard shell and sticky sidebar. | `100svh` after the `100vh` fallback (stationery), and `@supports (height: 100svh)` variants (dashboard). | FIXED AND VERIFIED (rules present in the build; no overflow in sweeps) |
| RSP-10 | P3 | The account toast sat 24px from the bottom edge, under the home indicator on notched phones in standalone mode. | `bottom: max(24px, env(safe-area-inset-bottom) + 12px)`. | FIXED (inert without `viewport-fit=cover`, see RSP-12) |
| RSP-11 | P2 | The mobile menu did not close on Escape. | Escape closes it and returns focus to the menu button. | FIXED AND VERIFIED (UI flow test) |
| RSP-12 | — | `viewport-fit=cover` is not set, so Safari keeps content inside the safe area and the `env()` insets are 0. This is a safe default; the inset rules are harmless and ready if the design ever goes edge to edge. | none | NOT APPLICABLE |
| RSP-13 | — | Reduced-motion probe flagged hidden text on `/en/luxe` and the template gallery. The same text is hidden with motion on as well: it is the luxe card behind its "Open the doors" gate, and stationery faces not yet shown. After opening the gate with reduced motion on, the card is fully visible. | none needed | PASS |
| RSP-14 | P3 | No `srcset`/`sizes` resolution switching: phones download the same image as desktops. The heaviest art is already split into `<picture>` sources, and most images are small. | Recommended: responsive image sizes for vendor and design-preview photos when real photos arrive. | FAIL (P3, not changed) |
| RSP-15 | P1 | `/invitations` on mobile is heavy: 19 animated designs, live template previews and video previews (TBT about 4.5s, about 3MB). | Needs design-aware work: render previews only near the viewport and use lighter poster frames. | FAIL (open; PERF-04) |
| RSP-17 | P3 | **"Map ↗" links on the invitation card were 37×16px** (12px text), under the 24px WCAG 2.5.8 target. They are not inside a sentence, so no exception applies. | Vertical padding with an equal negative margin and a smaller top margin, so the link is 24px tall and the card's layout does not move. | FIXED AND VERIFIED (37×24 at 375 and 1440px) |
| RSP-18 | P3 | **The film player's fullscreen button was 16×37px.** It is the Remotion player's own control. | One CSS rule scoped to the film frame widens its hit area to 40px; the icon stays in place. The player's other controls are unchanged. | FIXED AND VERIFIED (40×37; control bar checked in a screenshot). The player's own controls remain third-party (OPEN-07 in RELEASE_QA_REPORT.md) |
| RSP-16 | — | Real devices, Safari/WebKit and Firefox, foldables (hinge/spanning APIs), browser zoom and OS text scaling on a real phone | — | NOT TESTED / MANUAL ACTION REQUIRED |

False positives from the automated probes, checked by hand and **not** defects:
- The skip link and screen-reader-only labels (1×1px by design).
- Inline breadcrumb links (18px tall text links pass the WCAG 2.5.8 inline and spacing exceptions).
- Checklist, listing, sign-up terms and RSVP checkboxes and radios (16–20px boxes inside labels that are 24px or taller; the label is the real target). The final matrix still lists the vendor-page breadcrumb links ("Find vendors", the category link, 18px tall) and the 16–18px checkbox or radio inputs on the sign-up and design pages for this reason.
- The hidden honeypot field (`aria-hidden`, `tabindex=-1`).

## 3. Adaptive profiles

| Profile | Range | Behaviour |
|---|---|---|
| Small phone | 320–389px | Menu button, one column, 16px gutter, display type at its minimum, language buttons tightened under 360px |
| Phone | 390–639px | Same, larger type via `clamp()`; stationery cards full width |
| Large phone / small tablet | 640–767px | `sm`: two-column grids, the "Make your card" button returns to the header |
| Tablet | 768–1023px | `md`: wider grids, side-by-side forms; header still uses the menu button (the full bar needs about 1000px) |
| Laptop (compact bar) | 1024–1279px | Full header with compact spacing (RSP-01); dashboards show the sidebar |
| Desktop | 1280–1919px | Full spacing; content capped at 1280px (`--max`) |
| Wide / ultra-wide | 1920–3840px | Content stays at 1280px centred. Full-bleed art and stages scale with the viewport, and type stops growing at its `clamp()` maximum. |
| Touch (`pointer: coarse`) | any width | Fields at least 16px (no iOS zoom). Touch emulation was on for every viewport under 1024px in the tests. |
| No hover (`hover: none`) | any width | No lift or slide on tap (RSP-08) |
| Reduced motion | any width | Reveal and parallax effects off, Lenis off, gates still open, content visible |
| Zoom 200% / 400% | 640 / 320 CSS px | Reflows to the tablet and phone profiles; no two-dimensional scrolling (WCAG 1.4.10) |

## 4. Files changed for responsiveness

`src/components/SiteHeader.tsx` (Escape and focus return, compact nav margin), `src/styles/account.css` (compact header range, toast safe area), `src/styles/globals.css` (touch field size), `src/styles/vendor.css` (enquiry fields on touch, stat buttons), `src/styles/system.css` (hover: none), `src/styles/stationery.css` (svh), `src/styles/auth.css` (checkbox target), `src/components/dashboard/DashboardLayout.tsx` (svh), `src/components/invite/invite.css` (dot target), `src/pages/ClientDashboardPage.tsx` (named delete buttons), `src/pages/InvitationsPage.tsx` and `src/pages/VendorPage.tsx` (line length), `src/components/invite/CeremonyDetails.tsx` (map link target) and `src/components/invite/invite.css` (film fullscreen button). No component was replaced, no dependency added, and no breakpoint renamed.
