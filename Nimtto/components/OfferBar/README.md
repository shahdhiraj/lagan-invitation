# OfferBar

Full-width accent strip, 42px tall (`offer-h`), sticky above the nav, with one short sentence and a white pill link.

**Markup.** `.nm-offer` holding the sentence, an `a.nm-offer__a` and an optional `button.nm-offer__x` with `aria-label="Hide this"`.

**Use**
- One sentence, then a two-to-three-word link: "See the plans", "How it works", "Try it free".
- Messages may rotate with a short opacity fade; respect `prefers-reduced-motion`.

**Don't**
- Don't stack two bars or add icons; the bar is text and one link.
