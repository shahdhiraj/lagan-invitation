# TierBadge

Small pill that names a design's plan tier on its thumbnail, plus the uppercase flag that marks the most chosen plan.

**Markup.** `<span class="nm-tier nm-tier--saral|shubha|shahi">` for Standard, Pro and Pro Max. The class names are the Nepali tier words (सरल, शुभ, शाही). The flag is `<span class="nm-flag">Most chosen</span>`.

**Use**
- `saral`: `accent` on `blush-100`. `shubha`: white on `accent`. `shahi`: `gold` on `night`, the only place gold appears.
- Badges sit absolutely at 12px from the top-left of a design thumbnail with `shadow-tier`.
- Use the flag once per pricing grid, on the Pro card.

**Don't**
- Don't invent extra tiers or colours; Custom has no badge.
