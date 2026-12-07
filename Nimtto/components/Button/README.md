# Button

Pill-shaped action in three looks: **accent** for the one thing the view is for, **ghost** for the alternative beside it, **white** for actions on an accent or night ground.

**Markup.** `<a>` or `<button>` with `nm-btn` plus one look (`nm-btn--accent`, `nm-btn--ghost`, `nm-btn--white`) and optionally a size: `nm-btn--sm` (38px, nav), default (44px), `nm-btn--lg` (50px, hero and closing CTA). An optional trailing icon is an `nm-ico` SVG; it renders at 18px.

**Use**
- One accent button per view. Pair it with a ghost button for the softer path: "See the designs" + "Order an invitation".
- Labels are short verb phrases in sentence case: "Order", "Choose Pro", "Ask on WhatsApp".
- On `plan--hi` (night) or an accent card, use `nm-btn--white`.

**Don't**
- Don't square the corners or add shadows; buttons are always `r-pill` and flat.
- Don't put two accent buttons side by side.
- The ghost border (`line-2`) is 1.45:1 on white; keep the label present so the control still reads.
