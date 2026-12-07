# DesignCard

One invitation design in the scrolling rail: a tinted rounded frame holding a phone screenshot, the design's name in English and Nepali, and its starting price.

**Markup.** `.nm-rcard` > `.nm-tier` (optional), `a.nm-rcard__pic` holding the phone image, `.nm-rcard__name` (English + `<span>` Nepali, or "International" for non-Nepali designs), `.nm-rcard__meta` ("from Rs 6,999").

**The consumer provides** the screenshot (portrait phone, `object-fit: cover`) and a ground: set `background` on the frame to `tint-rose`, `tint-sand` or `tint-blush` to match the design's palette; default is `blush-100`. The phone outline in this preview stands in for the screenshot.

**Use**
- Cards are 220px wide in a horizontal snap-scrolling rail with 12–24px gaps.
- Prices always read "from Rs N,NNN" with a thousands comma.
- The phone lifts 6px on hover.

**Don't**
- Don't show the design without a tier badge in the rail; don't crop the phone.
