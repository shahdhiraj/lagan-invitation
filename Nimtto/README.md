Nimtto makes online wedding and family-occasion invitations for Nepal: one link that opens like a real card, in English and Nepali, with RSVP. The look is a printed invitation translated to a phone: white paper, sindoor red, a tall editorial serif, and soft rounded cards. Build every screen from the tokens and `components/bundle.css` classes here.

## Content fundamentals

**Voice.** Warm, plain and brief, the way a family member would explain it. Short declarative sentences, often fragments that land a point: "Four steps. No app." "Paid once." "Each one opens."

- Speak to the family as **you**; Nimtto is **we**: "We message you on WhatsApp for names, dates, photos and your song. You see every change."
- **Sentence case** everywhere: headlines, buttons, cards. Uppercase is reserved for `eyebrow`, `kind` and `flag` labels.
- **No emoji, no exclamation marks.** Warmth comes from specifics, not punctuation.
- **Name the real thing.** Ceremonies by name (mehendi, haldi, janti, swayambar, saptapadi), payment by provider (Khalti, eSewa, bank QR, PayPal), channels by app (WhatsApp, Viber, Messenger).
- **Describe what guests see**, not features: "Doors open, a seal breaks, flowers part." "Guests tap, and your digital wedding card opens like a real one."
- **Respect faith and grief.** Each tradition gets its own opening words (॥ श्री गणेशाय नमः ॥, ॥ नमो बुद्धाय ॥, Bismillah). Remembrance cards are "calm, respectful … No music unless you choose it."

**Bilingual pairing.** Nepali and English sit side by side, never as a translation toggle hidden in a menu.
- On occasion cards, the Nepali name comes first in `accent` (`ne-title`), the English title under it in the display serif.
- Plans carry a Nepali word: Standard सरल, Pro शुभ, Pro Max शाही, Custom आफ्नै.
- Dates show Bikram Sambat in Devanagari numerals over the AD date: "माघ २९, २०८३" / "Friday, 12 February 2027".
- Section headers may add a Nepali subline: "Invitations for every faith in Nepal." / "हरेक धर्म र परम्पराका लागि".

**Numbers.** Prices as "Rs 2,999" (space, thousands comma), with "or USD 49 from abroad" beneath. "from Rs 6,999" for starting prices. Counts are concrete: "95 designs", "148 guests coming".

**Headlines.** Two short clauses, one word italicised in `accent`: "Online wedding cards, made to be *opened*." Every section opens with an uppercase `eyebrow`, an `h2` that makes a claim, and an `ink-2` `lede`.

## Visual foundations

**Color.** White (`white`) is the paper. Alternate sections on `blush-50`; cards flip to white on blush and to `blush-50` on white. `accent` is the single brand colour: primary buttons, the offer bar, eyebrows, italic emphasis, Nepali script, links, the lead occasion card and the final step. Hover deepens to `accent-h`, press to `accent-p`; `accent-wash` is the hover veil and focus halo. `night` with `gold` is the premium register (the highlighted plan, Pro Max). Text is `ink` for headings and body, `ink-2` for ledes and descriptions, `ink-3` for meta. `rose-300` is for decorative numerals only. `ok`/`err` with their washes are the only status colours. `logo-red` and `logo-ink` live inside the logo file; never use them in UI.

**Type.** Three families. `display` (Instrument Serif, regular and italic) for every headline, card title and FAQ question, set tight (`letter-spacing` −0.012 to −0.028em) at weight 400 only. `sans` (Geist 300–600) for body, labels, buttons and numerals. `ne` for Devanagari: production uses a custom "Nimtto Digits" face first, then Tiro Devanagari Hindi; here Tiro Devanagari Hindi loads from Google Fonts. Sizes are fluid on the site (each style's usage gives the `clamp()`); the token is the maximum. Numerals are sans, never serif: thin 300 for step numbers, 600 for stats and prices.

**Spacing and layout.** Content is max `max` wide inside a `gut` gutter. Sections are padded `sec` top and bottom; header to content is `head-gap`. Card grids use 12px gaps (`space-4`); card padding runs 24–40px. Headers are left-aligned on wide screens except the hero, which is centred.

**Shape.** Everything is rounded generously. Cards use `r-xl` (fluid 22–32px), fields `r-md`, buttons, chips and badges `r-pill`. No square corners on interactive elements, and no borders on cards: cards are separated by ground colour.

**Elevation.** Flat by default. `shadow` (a soft wine-tinted drop) appears only on hover lift (`translateY(-3px)`), open menus and the language pill. `shadow-tier` sits under tier badges on thumbnails.

**Imagery.** Phone mockups of real invitations, with a 2px `ink` outline and rounded screen, fanned at slight angles in the hero and bleeding off the lead card. Design thumbnails sit on per-design tints (`tint-rose`, `tint-sand`, `tint-blush`). Photography is the couple's own, inside the phone, never as full-bleed page backgrounds.

**Motion.** Easing `cubic-bezier(.22, 1, .36, 1)` for nearly everything (`cubic-bezier(.65, 0, .35, 1)` for in-out); 0.2s for colour changes, 0.25s for icon nudges, 0.35s for card lifts, 0.5s for phone lifts, 0.7s for scroll reveals (fade plus 24px rise). Buttons press to `scale(.98)`. Honour `prefers-reduced-motion`: drop transforms and fades.

**States.** Focus is a 2px solid `accent` outline offset 3px (white on accent grounds); inputs instead take an `accent` border plus a 4px `accent-wash` halo. Disabled buttons drop to 60% opacity with a progress cursor. Errors use `err` text and border, with a message that shows an example of a valid entry.

**Contrast.** All text pairs pass 4.5:1 (see each colour's usage note). Two source values miss and are kept as-is: `rose-300` step numerals (1.69:1, decorative, the title carries the meaning) and the `line-2` ghost-button border (1.45:1, the label carries the control).

## Iconography

Simple line icons drawn inline as SVG: 24-unit viewBox, `stroke: currentColor`, `stroke-width: 1.7`, round caps and joins, no fill (`.nm-ico`). They render at 20px, 18px inside buttons. The common one is the right arrow on CTAs (`M5 12h14M13 6l6 6-6 6`), which slides 4px on hover; the close icon is `M6 6l12 12M18 6L6 18`. Plan checkmarks are a 16px `blush-100` disc with an `accent` tick. No emoji, no filled icon sets, no illustrated spot icons. The site's full icon set was not copied into this system; draw new icons to the same stroke spec.

## Logo

Use `nimtto-logo.svg` (envelope mark plus "Nimtto" wordmark) in the nav at 146×34 and in the footer. Use `nimtto-mark.svg`, the envelope alone, where space is square. Both are fixed two-colour artwork on light grounds: don't recolour, outline or place them on `accent` or `night`. Where the name is set as text, write **Nimtto**; in Nepali, **निम्तो**.

## Building a page

1. Load `tokens.css` and `components/bundle.css` (it imports the three Google faces).
2. Start with `OfferBar`, then a sticky 64px (`nav-h`) white nav with the logo, "Sign in" as a text button and an `nm-btn--accent nm-btn--sm` "Order".
3. Alternate white and `blush-50` sections; open each with `nm-eyebrow`, `nm-h2`, `nm-lede`.
4. Compose from the components: `OccasionCard`, `DesignCard`, `StepCard`, `FeatureTile`, `PlanCard`, `FaqItem`, `Field`.
5. Close with a centred call to action ("नमस्ते / Let's make your invitation.") with an accent and a ghost button, then a `blush-50` footer.
