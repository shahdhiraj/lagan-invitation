# Final responsive report

Dates: 2 and 3 December 2026. Scope: the whole site in English, Nepali and Hindi.

## Outcome

**The site is responsive across the tested matrix. Real-device, Safari and Firefox testing is still to be done and cannot be done from here (MANUAL ACTION REQUIRED).**

The site was already built responsively (fluid tokens, `clamp()` type, container queries, a menu button below 1024px, 44px touch targets, reduced-motion handling in 33 files). This pass kept its design, content, components, logic, animations and stack, and fixed what measurement found. No component was replaced, no dependency was added, no breakpoint was renamed.

| Question | Answer | Evidence |
|---|---|---|
| Does any page scroll sideways at any of the 35 viewports (320×568 to 3840×2160), at 200% or 400% zoom? | No | 608 loads, 0 overflow; 125 dashboard loads, 0 overflow |
| Does any header control overlap or clip? | No, after RSP-01 | 0 overlaps; header re-measured at 1024–1280px in en, ne and hi |
| Will iOS Safari zoom the page when a field is focused? | No by the 16px rule (inferred from the documented behaviour; not observed on a device) | 0 fields under 16px on touch viewports, was 69 flags |
| Are touch targets large enough? | Yes, at the WCAG 2.2 AA minimum (24px) or by its exceptions; most controls are 44px | Section 4 of RESPONSIVE_TEST_MATRIX.md lists the 69 remaining flags and why each passes |
| Are lines a readable length? | Yes | 0 paragraphs over about 95 characters; the three that were are capped at 70ch |
| Does reduced motion leave content visible? | Yes | gates still open and the luxe card is fully visible afterwards |
| Is the page usable at 400% zoom? | Yes | 320px reflow, 0 overflow |

## What changed

| ID | Change | Effect on the design |
|---|---|---|
| RSP-01 | Header between 1024 and 1279px: tighter nav padding, no shrinking, smaller gap to the logo | Slightly tighter spacing in that range only; wider screens unchanged |
| RSP-02 | Fields at least 16px on touch screens (global rule at element weight, plus the enquiry form) | None on desktop; on phones the sort box and enquiry fields are 2–3px larger |
| RSP-03 to 06, 17, 18 | Photo dots 24px, couple-dashboard ✕ buttons named and 44px, dashboard stat buttons 44px, terms checkbox row 24px, "Map ↗" links 24px, film fullscreen button 40px wide | Hit areas only; the visible controls and row heights do not change |
| RSP-07 | `max-width: 70ch` on three paragraphs | Shorter lines on tablets and laptops |
| RSP-08 | `@media (hover: none)`: no lift or slide after a tap | Touch screens only; colour feedback kept |
| RSP-09 | `100svh` after the `100vh` fallback for the stationery stage and loading screen; `@supports` variants for the dashboard shell | Full-height layouts stop being cut off by mobile browser toolbars |
| RSP-10 | Account toast keeps clear of the home indicator | Inert until `viewport-fit=cover` is set |
| RSP-11 | The mobile menu closes on Escape and focus returns to its button | Keyboard behaviour only |

Details, causes and measurements are in [RESPONSIVE_AUDIT.md](RESPONSIVE_AUDIT.md) and [RESPONSIVE_TEST_MATRIX.md](RESPONSIVE_TEST_MATRIX.md). Files changed: `SiteHeader.tsx`, `DashboardLayout.tsx`, `ClientDashboardPage.tsx`, `InvitationsPage.tsx`, `VendorPage.tsx`, `CeremonyDetails.tsx`, `invite.css`, and `globals.css`, `account.css`, `vendor.css`, `system.css`, `stationery.css`, `auth.css`. The repository checks stay green: typecheck 0 errors, lint 0 errors (9 pre-existing warnings), 496 / 496 tests, build OK.

## Open and not fixed

| ID | Item | Why |
|---|---|---|
| RSP-14 (P3, FAIL) | No `srcset` or `sizes`: phones download the same image as desktops | Most images are small and the heaviest art is already split into `<picture>` sources. Worth doing when real vendor photos arrive |
| RSP-15 (P1, FAIL) | `/en/invitations` and the templates gallery are heavy on mobile (Performance 52 and 56, LCP 6.0 s and 9.3 s; about 3 MB) | Needs design-aware work: render previews only near the viewport, lighter poster frames. See PERF-04 |
| PERF-07 (P2, OPEN) | Templates gallery mobile CLS 0.116 (target 0.1), from a web-font swap | Same cause as PERF-05 (13 Google Font families). Self-hosting or matching fallback metrics can change how the cards look |
| OPEN-07 (P3) | The Remotion film player's own controls (play, volume, timeline) are third-party; only the fullscreen hit area was widened | Library controls |
| RSP-12 (NOT APPLICABLE) | `viewport-fit=cover` is not set, so Safari keeps content inside the safe area and the `env(safe-area-inset-*)` rules are inert | A safe default. The rules are ready if the design ever goes edge to edge |

## Adaptive behaviour (what each class of device gets)

See section 3 of [RESPONSIVE_AUDIT.md](RESPONSIVE_AUDIT.md): small phone, phone, large phone and small tablet, tablet, compact laptop, desktop, wide and ultra-wide, touch, no-hover, reduced motion, and zoom. Content stays at 1280px (`--max`), centred, on wide and ultra-wide screens; full-bleed art and stages scale with the viewport.

## Not tested (and what to do)

| Item | Status | Suggested action |
|---|---|---|
| Real iPhone and iPad (Safari) | NOT TESTED / MANUAL ACTION REQUIRED | Open `/en`, `/en/search`, a vendor page, the enquiry form, `/en/invitations/templates` and a design preview. Focus a field and check the page does not zoom. Check the full-height stages against the toolbar |
| Real Android phones (Chrome) and a Samsung tablet | NOT TESTED / MANUAL ACTION REQUIRED | The same pages; check the gate, music and the film player |
| Firefox and WebKit engines | NOT TESTED | The same pages on a desktop |
| Foldables and dual-screen | NOT TESTED | Check the layout in both folded states |
| OS text scaling and large browser fonts on a real phone | NOT TESTED | Raise the system font size to the largest setting and check the header and forms |
| Screen readers | NOT TESTED | NVDA or VoiceOver pass on search, vendor page, enquiry, sign-up and dashboards (MANUAL_ACTIONS.md item 12) |

No result in these documents was estimated: every number comes from a run named in RESPONSIVE_TEST_MATRIX.md or PERFORMANCE_REPORT.md. Nothing was deployed or committed.
