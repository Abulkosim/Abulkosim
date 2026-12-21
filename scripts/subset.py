"""Cut the embedded fonts down to the characters each card sets.

Reads a JSON list of jobs on stdin: [{"font": "inter" | "mono", "text": "..."}]
and prints a JSON list of base64 woff2 files, one per job. Inter is pinned to
weight 400 first: the cards use one weight, so the variation data is dead
weight. Hinting goes too; SVGs are drawn at fractional sizes anyway.
"""

import base64
import io
import json
import sys

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

FILES = {"inter": "assets/fonts/inter.woff2", "mono": "assets/fonts/jetbrains-mono.woff2"}


def load(name):
    font = TTFont(FILES[name])
    if "fvar" in font:
        font = instancer.instantiateVariableFont(font, {"wght": 400})
    return font


def cut(name, text):
    font = load(name)
    options = subset.Options()
    options.flavor = "woff2"
    options.hinting = False
    options.desubroutinize = True
    options.name_IDs = []
    options.notdef_outline = False
    options.layout_features = ["*"]
    sub = subset.Subsetter(options)
    sub.populate(text=text)
    sub.subset(font)
    out = io.BytesIO()
    font.flavor = "woff2"
    font.recalcTimestamp = False  # same glyphs, same bytes: renders stay reproducible
    font.save(out)
    return base64.b64encode(out.getvalue()).decode()


jobs = json.load(sys.stdin)
json.dump([cut(j["font"], j["text"]) for j in jobs], sys.stdout)
