#!/usr/bin/env python3
"""Local exhibit titles with a spacing fault to correct in MAP (S815, 2026-12-15).

Sam, 2026-12-15 15:08Z: "flag the leading and trailing stuff so i can correct on map". Colleges type exhibit titles
into MAP, and some carry a mechanical spacing fault: a tab (ADJU 222<tab>Profiling Terrorism), two spaces in a row, a
space right after an opening bracket, a space at the start or the end, a line break, or a non-breaking space.

Ruled (r-local-exhibit-title-vs-canonical-cer-title-sam-2026-12-15): a local title is never edited on our side. This
script reads the raw local titles before any stripping and only lists them; the fix is made in MAP, and the next data
pull carries the corrected spelling here.

Sources, read raw: every `exhibit_title` in kb/coci_articulations.json (with its MAP exhibit id and the colleges its
rows name) and every key of kb/unified_titles.json (with its canonical CER title). Writes kb/exhibit_title_spacing.json:
one entry per faulty local title, keyed by the raw spelling, with the kinds found, the spelling the normalizer
suggests, the sources that carry it, and the colleges and exhibit ids where the sources name them.

`normalize_title` is the one normalizer: kb/_audit_exhibits.py imports it, so a key that differs from a MAP title only
by spacing is never tagged stale_kb_entry. exhibits.js carries the browser port (spacingFaults); its test reads this
file's output and fails when the two disagree.

`title_lookup` and `find_title` are the one way a MAP title is looked up in kb/unified_titles.json (S880, 2026-12-28).
The table keeps each title as MAP spelled it the day it was named, so once this list is worked in MAP the title there no
longer reads like its key: by December 28, 76 exhibits had lost their common name that way. The daily build, the
auditor, the nightly fold, the classifier, the re-point, the decision apply and the side by side all look a title up here.

    python3 kb/_exhibit_title_spacing.py           # write kb/exhibit_title_spacing.json
    python3 kb/_exhibit_title_spacing.py --check   # exit 1 if the committed file is stale
"""
import argparse
import json
import os
import re
import sys
from collections import Counter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = "kb/exhibit_title_spacing.json"
ARTICULATIONS = "kb/coci_articulations.json"
UNIFIED_TITLES = "kb/unified_titles.json"

# The order the kinds are listed in, everywhere.
KINDS = ("tab", "line_break", "nonbreaking_space", "leading", "trailing", "doubled", "after_bracket")

_WS_RUN = re.compile(r"\s+")
_INNER_RUN = re.compile(r"(?<=\S)\s{2,}(?=\S)")
_AFTER_BRACKET = re.compile(r"[(\[{]\s")
_BRACKET_SPACE = re.compile(r"([(\[{]) ")
_LINE_BREAK = re.compile(r"[\n\r\v\f  \x85]")


def normalize_title(t):
    """Trim, collapse each whitespace run (tabs, line breaks and non-breaking spaces included) to one space, and drop a
    space right after an opening bracket. The one comparison form; never written back over a local title."""
    s = _WS_RUN.sub(" ", t or "").strip()
    return _BRACKET_SPACE.sub(r"\1", s)


def keys_by_spelling(unified_titles):
    """{normalized spelling: [the kb/unified_titles.json keys that read so, in file order]}."""
    out = {}
    for key in unified_titles:
        out.setdefault(normalize_title(key), []).append(key)
    return out


def shared_spellings(unified_titles):
    """({normalized spelling: key}, clashes): the key each normalized spelling stands for.

    A spelling whose keys all name one credential stands for the first of them. Keys that differ by spacing alone and
    name different credentials are a clash, {normalized spelling: [keys]}: they share no spelling, each answers to its
    own, and the daily build prints them."""
    shared, clashes = {}, {}
    for spelling, keys in keys_by_spelling(unified_titles).items():
        entries = [unified_titles[k] for k in keys]
        if len({e.get("unified_title") if isinstance(e, dict) else None for e in entries}) > 1:
            clashes[spelling] = keys
        elif spelling:
            shared[spelling] = keys[0]
    return shared, clashes


def title_lookup(unified_titles):
    """({spelling: entry}, clashes): kb/unified_titles.json as every reader looks a MAP title up in it.

    An entry answers to its own spelling, then to the trimmed one, then to the normalized one, and never in place of an
    entry already there. Read it with find_title()."""
    lookup = dict(unified_titles)
    for key, entry in unified_titles.items():
        if key.strip():
            lookup.setdefault(key.strip(), entry)
    shared, clashes = shared_spellings(unified_titles)
    for spelling, key in shared.items():
        lookup.setdefault(spelling, unified_titles[key])
    return lookup, clashes


def find_title(lookup, raw):
    """What `lookup` holds for a raw MAP title: as typed, else trimmed, else normalized. None when it holds none.

    The normalized step reads the title too, since a corrected title can still carry a fault: MAP's "SPAN 103<tab>Spanish
    3 - Industry Certification" lost a doubled space and kept its tab."""
    hit = lookup.get(raw)
    if hit is None:
        hit = lookup.get((raw or "").strip())
    if hit is None:
        hit = lookup.get(normalize_title(raw))
    return hit


def spacing_kinds(t):
    """The kinds of spacing fault in a raw title, in KINDS order; empty for a clean title."""
    t = t or ""
    found = set()
    if "\t" in t:
        found.add("tab")
    if _LINE_BREAK.search(t):
        found.add("line_break")
    if any(ch.isspace() and ch not in " \t" and not _LINE_BREAK.match(ch) for ch in t):
        found.add("nonbreaking_space")
    if t[:1].isspace():
        found.add("leading")
    if t[-1:].isspace():
        found.add("trailing")
    if _INNER_RUN.search(t):
        found.add("doubled")
    if _AFTER_BRACKET.search(t):
        found.add("after_bracket")
    return [k for k in KINDS if k in found]


def _load(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return json.load(f)


def build(articulations=None, unified_titles=None):
    arts = articulations if articulations is not None else _load(ARTICULATIONS)
    ut = unified_titles if unified_titles is not None else _load(UNIFIED_TITLES)
    entries = {}

    def entry(raw):
        e = entries.get(raw)
        if e is None:
            e = entries[raw] = {"kinds": spacing_kinds(raw), "suggested": normalize_title(raw), "sources": set(),
                                "colleges": set(), "exhibit_ids": set(), "canonical_cer_title": None}
        return e

    for a in (arts.get("articulations") or []):
        raw = a.get("exhibit_title")
        if not isinstance(raw, str) or not raw or not spacing_kinds(raw):
            continue
        e = entry(raw)
        e["sources"].add("coci_articulations")
        if a.get("exhibit_id"):
            e["exhibit_ids"].add(a["exhibit_id"])
        for c in a.get("earned_by_colleges") or []:
            if c:
                e["colleges"].add(c)
    for raw, rec in ut.items():
        if raw.startswith("_") or not spacing_kinds(raw):
            continue
        e = entry(raw)
        e["sources"].add("unified_titles")
        if isinstance(rec, dict) and rec.get("unified_title"):
            e["canonical_cer_title"] = rec["unified_title"]

    titles = {}
    for raw in sorted(entries):
        e = entries[raw]
        out = {"kinds": e["kinds"], "suggested": e["suggested"], "sources": sorted(e["sources"])}
        if e["canonical_cer_title"]:
            out["canonical_cer_title"] = e["canonical_cer_title"]
        if e["colleges"]:
            out["colleges"] = sorted(e["colleges"])
        if e["exhibit_ids"]:
            out["exhibit_ids"] = sorted(e["exhibit_ids"])
        titles[raw] = out
    by_kind = Counter(k for v in titles.values() for k in v["kinds"])
    by_source = Counter(s for v in titles.values() for s in v["sources"])
    return {
        "schema": 1,
        "about": "Local exhibit titles with a spacing fault, read raw from the two sources, to correct in MAP. "
                 "A local title is never edited here; the suggested spelling is what MAP would read once corrected.",
        "rule": {
            "normalizer": "trim; collapse each whitespace run (tabs, line breaks, non-breaking spaces) to one space; "
                          "drop a space right after an opening bracket",
            "kinds": list(KINDS),
            "colleges": "the colleges the course-credit listing rows for the title name (earned_by_colleges)",
        },
        "built_from": {"coci_articulations": ARTICULATIONS, "unified_titles": UNIFIED_TITLES},
        "counts": {"titles": len(titles), "by_kind": {k: by_kind.get(k, 0) for k in KINDS},
                   "by_source": {s: by_source.get(s, 0) for s in ("coci_articulations", "unified_titles")}},
        "titles": titles,
    }


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    data = build()
    text = json.dumps(data, indent=1, ensure_ascii=False) + "\n"
    path = os.path.join(ROOT, OUT)
    if a.check:
        try:
            cur = open(path, encoding="utf-8").read()
        except OSError:
            cur = ""
        print(OUT + (" is current" if cur == text else " is STALE: run python3 kb/_exhibit_title_spacing.py"))
        return 0 if cur == text else 1
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    print("wrote " + OUT + ": " + json.dumps(data["counts"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
