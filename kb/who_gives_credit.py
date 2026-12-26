"""Which colleges give credit for each exhibit title, by MAP's own record. One rule, and every reader calls it.

kb/exhibits_adoption.json is MAP's record of every articulated exhibit, read each night (kb/_build_exhibits_review.py).
For a title, `a` names each college that articulates it by its place in `colleges`. The reference's own articulation
lines (credential_reference_data.js) never answer this question: they are a copy of May 21, 2026, and only for a course
that sits in a common course. On 2026-12-26 they named 3,038 pairs of a title and a college, and MAP named 9,769.

Readers: Sierra's table (kb/_sync_credential_catalog.py), the Commons' credential count (kb/_build_commons_status.py),
its list's filter (kb/_build_commons_filters.py) and the colleges in a title's details (kb/_build_exhibits_related.py).
"""
import json
import os

RECORD = "kb/exhibits_adoption.json"


def _read(root):
    with open(os.path.join(root, RECORD), encoding="utf-8") as f:
        return json.load(f)


def counts(root):
    """{title: how many colleges give credit for it}. A title no college gives credit for is absent."""
    return {t: len(r["a"]) for t, r in _read(root)["credentials"].items() if r.get("a")}


def colleges(root):
    """{title: [the colleges that give credit for it, A to Z]}. A title no college gives credit for is absent."""
    d = _read(root)
    names = d["colleges"]
    return {t: sorted(names[int(i)] for i in r["a"]) for t, r in d["credentials"].items() if r.get("a")}
