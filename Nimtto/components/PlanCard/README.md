# PlanCard

A pricing plan: serif name with its Nepali word, price in NPR with the USD price beneath, a one-line pitch, a full-width button and a checked feature list.

**Markup.** `.nm-plan` > `.nm-plan__top` (`.nm-plan__name` + `.nm-plan__ne`), `.nm-plan__num`, `.nm-plan__alt`, `.nm-plan__pitch`, `.nm-btn`, `ul.nm-plan__feats`. Highlight one plan with `nm-plan--hi` and an `.nm-flag`.

**Use**
- Four plans: Standard सरल Rs 2,999, Pro शुभ Rs 4,999, Pro Max शाही Rs 6,999, Custom आफ्नै from Rs 11,111.
- The highlighted plan is on `night` with a white button; others use a ghost button.
- Lists start with "Everything in <previous plan>", then only what's new.
- "Paid once. No monthly fees." belongs in the section header, not on each card.

**Don't**
- Don't highlight more than one plan, and don't use accent as the highlighted card ground (accent is the flag).
