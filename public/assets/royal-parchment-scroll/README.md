# Royal Parchment Scroll: artwork

`source-scroll.png` (736 x 1104) is the supplied picture ("download (11).png"), kept exactly as received: a blank antique parchment between two golden
rollers with two hanging tassels, on white.

Nothing here is redrawn or regenerated. The other files are pixels cut from that picture, so the template can build a scroll of any length from them
and unroll it for real:

| file | what it is (source coordinates) |
|---|---|
| `roller-top.webp` | the upper roller with both gold ends, y 46-156; the white ground removed; the chains below the ends cleared (the tassels are their own layers) |
| `roller-bottom.webp` | the lower roller, y 922-1028, same treatment |
| `tassel-left.webp`, `tassel-right.webp` | the two hanging tassels, 48 x 198 |
| `edge-left.webp`, `edge-right.webp` | the golden edge with its aged paper margin, a clean band mirrored once top-to-bottom so it repeats without a seam |
| `paper.webp` | the parchment (x 106-628, y 176-892), mirrored once top-to-bottom so it tiles without a seam; the sheet grows by repeating it, never by stretching the picture |

The white ground was removed by flooding in from the outside of each crop and stopping at the artwork, then softening the one-pixel edge; nothing inside
the artwork was touched. Sizes are the originals: the template measures everything in 1/736ths of the scroll's width, so proportions never change.
