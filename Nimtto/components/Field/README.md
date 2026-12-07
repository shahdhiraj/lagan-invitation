# Field

A labelled input: 14px medium label, 50px-tall field with a `field` border and `r-md` corners, optional hint or error beneath.

**Markup.** `.nm-field` > `label` (with `.nm-req` "*" or `.nm-opt` "(optional)"), `input|select|textarea.nm-input`, then `.nm-field__hint` or `.nm-field__err`. A failed submit shows `.nm-form-status` above the form.

**States**
- Hover: border `ink-3`. Focus: border `accent` plus a 4px `accent-wash` halo, no outline.
- Error: `aria-invalid="true"` turns the border `err`; the message says what to type, with an example.

**Don't**
- Don't use placeholder text as the label, and don't go below 16px input text (iOS zoom).
