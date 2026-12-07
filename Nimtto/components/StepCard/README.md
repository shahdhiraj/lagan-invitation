# StepCard

A numbered step in a real sequence: a thin oversized numeral, a serif title pinned to the bottom, and one or two sentences.

**Markup.** `.nm-steps` grid of `.nm-step` > `.nm-step__n` ("01"), `.nm-step__t`, `.nm-step__d`. Mark the final step `nm-step--last`.

**Use**
- Only for an actual order of events (How it works has four). The last step, the payoff, takes the accent ground.
- Numerals are two digits in `rose-300`; they are decorative (1.69:1), so the title must carry the meaning.

**Don't**
- Don't number things that aren't a sequence; use OccasionCard or a feature tile instead.
