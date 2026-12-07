# OccasionCard

The bilingual card used for every family occasion: Nepali name in accent, English title in the display serif, one line, a kind label and an arrow link.

**Markup.** `<article class="nm-occ">` with, in order: `.nm-occ__ne` (Nepali, secondary words in a `<span>`), `.nm-occ__en` (English title), `.nm-occ__line` (one sentence, max 34ch), `.nm-occ__kind` ("Ready-made designs" or "Designed for you"), `.nm-link` with the arrow icon.

**Variants**
- Default: white on a `blush-50` section; add `nm-occ--on-white` on a white section to switch the card to `blush-50`.
- `nm-occ--lead`: the first, largest card in a grid, accent ground, all text white, may carry `nm-chips` and fanned phone mockups bleeding off the bottom right.

**Use**
- Nepali always comes first and in accent; English follows. Write the line about what the guest sees, not what the product does.
- The CTA matches the kind: "See the design" / "See 95 designs" for ready-made, "Ask for a design" for designed-for-you.
- Hover lifts 3px with `shadow`; the arrow slides 4px.

**Don't**
- Don't use more than one lead card per grid.
- Don't add icons or emoji for occasions; the Nepali word is the visual.
