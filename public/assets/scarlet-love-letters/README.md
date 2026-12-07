# Scarlet Love Letters: assets

Real photographs from Wikimedia Commons, cropped, colour-graded and (for the lace) converted to an alpha mask with `sharp`
by a local script; nothing here is an illustration. The wording of each row says exactly what was done.

| File | Source | Licence | What was done |
| --- | --- | --- | --- |
| `lace-lining.webp` | [Battenberg lace doily, DPLA (page 1)](https://commons.wikimedia.org/wiki/File:Battenberg_lace_doily_-_DPLA_-_01e2b2ba69d5171408db12a25d3ff010_(page_1).jpg): handmade Battenberg lace on linen, photographed on black | Public domain | the top border cropped; its brightness became the alpha channel and the thread was tinted ivory, so the lace lies over the silk lining as real lace would |
| `envelope-velvet.webp` | the velvet curtain photograph below | CC BY-SA 4.0 | the dense folds cropped, rotated, brightened to scarlet, fine fibre noise added; used under a grain at soft-light so the envelope paper reads as velvet-finished stock |
| `burgundy-velvet-background.webp` | [Red velvet curtain](https://commons.wikimedia.org/wiki/File:Red_velvet_curtain.jpg), IAVAI | CC BY-SA 4.0 | cropped to the drape, graded to burgundy, softened |
| `ivory-paper-texture.webp` | [Old paper6](https://commons.wikimedia.org/wiki/File:Old_paper6.jpg) | Public domain | cropped, lightened |
| `parchment-texture.webp` | [Old paper4](https://commons.wikimedia.org/wiki/File:Old_paper4.jpg) | Public domain | edges cropped |
| `subtle-grain.webp` | generated monochrome noise | n/a | tile for the film grain |

CC BY-SA asks that the credit stay with the images and any derivative carry the same licence.

## Named in the brief but not supplied as separate image files

These were not available as photographs and are **built in code from the textures above** instead, rather than faked as files:

- `red-wax-seal.webp` and `gold-monogram.webp`: the seal is rendered live by an SVG lighting filter from a height map
  (raised rim and initials, uneven edge, specular glint that follows the pointer), with the gold initials lit as pressed foil
  on top. This keeps the initials editable. A photographed seal would need a new photo for every initial.
- `envelope-back/front/left-fold/right-fold/flap.webp`: the envelope is separate DOM layers (back, flap, left and right folds,
  bottom pocket) clipped to the real fold geometry and textured with `envelope-velvet.webp`, so each can move independently.
- `parchment-roll-left/right.webp`: the scroll's rolls are CSS cylinders (shading gradient over `parchment-texture.webp`,
  whose texture moves as the roll turns).

Replace any of these with a photograph later by changing the matching CSS background in `src/templates/scarlet/scarlet.css`.
