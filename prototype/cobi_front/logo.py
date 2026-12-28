#!/usr/bin/env python3
"""The Cobi logo and the letter mark, as outlines: *Cobi* in Young Serif with a gold dot on the i, and the C alone with
the dot in its center.

  python3 prototype/cobi_front/logo.py FONT.woff2     writes the three files in cobi_front/ (needs fontTools and brotli)

FONT is Young Serif Regular, the Latin file: young-serif-latin-400-normal.woff2 in the npm package
@fontsource/young-serif. Copyright 2023 The Young Serif Project Authors (https://github.com/noirblancrouge/YoungSerif),
under the SIL Open Font License 1.1. The font is not kept here: the logo carries its own drawn letters, and no page
loads the font.
"""
import os
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "cobi_front")
NAVY, WHITE = "#002F6D", "#FFFFFF"
GOLD_ON_BLUE, GOLD_ON_WHITE = "#F9C64A", "#B77900"


class Font:
    """Letters as SVG paths, 1,000 units to the em."""

    def __init__(self, path):
        font = TTFont(path)
        self.glyphs, self.map, self.unit = font.getGlyphSet(), font.getBestCmap(), 1000 / font["head"].unitsPerEm

    def path(self, ch, x):
        pen = SVGPathPen(self.glyphs, lambda v: ("%.1f" % v).rstrip("0").rstrip("."))
        self.glyphs[self.map[ord(ch)]].draw(TransformPen(pen, (self.unit, 0, 0, -self.unit, x, 0)))
        return pen.getCommands()

    def box(self, ch):
        pen = BoundsPen(self.glyphs)
        self.glyphs[self.map[ord(ch)]].draw(pen)
        return [v * self.unit for v in pen.bounds]

    def advance(self, ch):
        return self.glyphs[self.map[ord(ch)]].width * self.unit


def logo(font, color, gold):
    """The word, framed on the ink itself. The i is the dotless letter with a round gold dot above it."""
    x, placed = -font.box("C")[0], []
    for ch in "Cob\u0131":
        placed.append((ch, x, font.box(ch)))
        x += font.advance(ch) + (16 if ch == "C" else 4)
    low, high = min(0, *(b[1] for _, _, b in placed)), max(b[3] for _, _, b in placed)
    dotted, radius = font.box("i"), 70
    cx, cy = placed[-1][1] + (dotted[0] + dotted[2]) / 2, -font.box("\u0131")[3] - 118
    top = min(-high, cy - radius) - 4
    right = max(px + b[2] for _, px, b in placed) + 4
    letters = "".join('<path d="%s"/>' % font.path(ch, px) for ch, px, _ in placed)
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 %.0f %.0f %.0f" role="img" aria-label="COBI">'
            '<g fill="%s">%s</g><circle cx="%.0f" cy="%.0f" r="%d" fill="%s"/></svg>'
            % (top, right + 4, -low - top + 4, color, letters, cx, cy, radius, gold))


def mark(font):
    """The C alone on a navy tile, for the browser tab: the gold dot stands in the middle of the letter's round."""
    c = font.box("C")
    k = 700 / (c[3] - c[1])
    x0, y0 = 500 - (c[2] - c[0]) * k / 2, 500 - (c[3] - c[1]) * k / 2
    cx, cy = x0 + (398 - c[0]) * k, y0 + (c[3] - 374.5) * k
    return ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" role="img" aria-label="COBI">'
            '<rect width="1000" height="1000" rx="210" fill="%s"/><g transform="translate(%.1f %.1f) scale(%.4f)">'
            '<path d="%s" fill="#fff"/></g><circle cx="%.0f" cy="%.0f" r="88" fill="%s"/></svg>'
            % (NAVY, x0 - c[0] * k, y0 + c[3] * k, k, font.path("C", 0), cx, cy, GOLD_ON_BLUE))


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    font = Font(sys.argv[1])
    for name, text in (("cobi_logo_on_blue.svg", logo(font, WHITE, GOLD_ON_BLUE)),
                       ("cobi_logo_on_white.svg", logo(font, NAVY, GOLD_ON_WHITE)), ("cobi_tile.svg", mark(font))):
        with open(os.path.join(OUT, name), "w", encoding="utf-8") as f:
            f.write(text)
        print(name, len(text), "bytes")


if __name__ == "__main__":
    main()
