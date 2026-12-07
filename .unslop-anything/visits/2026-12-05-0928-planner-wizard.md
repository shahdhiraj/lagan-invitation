# Visit: planning wizard (`/:lang/wedding-planner/start`), 2026-12-05

Case: light. Findings fixed; brand, copy, photos, icons and controls kept. No scores given.

## Fixed

| Finding | Before | After |
|---|---|---|
| City names split mid-word | all of them at 320px, "Kathmandu" at 375px | none in en/ne/hi at 320, 375, 768, 1280 |
| Keyboard focus hidden behind the fixed bars | up to 12 of 40 controls on a step | none on steps 3, 5, 7, 8, 9 at 375 and 1280 |
| Language and calendar switches | 32px high | 44px |
| Phone footer broke inside the amount | "Rs." on one line, figure on the next | label, then the whole figure |
| Phone ceremony, venue and similar tiles | two across | three across (two when there are four choices) |
| Budget step | exact figure below the presets; presets ragged | slider and exact figure in one card; even columns |
| Service level on budget step | tall tiles | row tiles |
| Hover lift | also applied on touch | hover pointers only |
| Large guest number focus | underline colour change only | outline |

## Detector hits left on purpose

- `hover-scale` (3): micro-interactions were requested by the owner.
- `focus-removed` on `.wz-main` and `.wz-question`: focused by script only, not controls.
- `placeholder-label` in `PackagesPage.tsx:305`: false positive, the input is wrapped by a labelled field.

## Not changed

- Icon-only step rail from 960px (the current step is named in the footer).
- A single tile or chip can still sit alone on the last row.
- Hindi pages show `₹` for Nepali rupee amounts (waiting on the owner).

## Not checked

Real phone, screen reader, 200% zoom, performance profiling, separate fresh-context reviewer.
UI/UX Pro Max search tool not run (no Python); its written rules were used.
