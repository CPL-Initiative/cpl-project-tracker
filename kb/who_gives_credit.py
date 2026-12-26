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
OUTSIDE = "kb/non_ccc_institutions.json"


def _read(root, path=RECORD):
    with open(os.path.join(root, path), encoding="utf-8") as f:
        return json.load(f)


def _places(record, root):
    """{place in the record's list: college}. An institution outside the community colleges holds no place: Sam ruled
    that Cal State LA counts beside them, not among them (sheets 33 and 34, 2026-10-04), and the public adoption page
    leaves it out too. A missing list leaves nothing out, as kb/_build_college_identity_crosswalk.py reads it."""
    try:
        listed = _read(root, OUTSIDE)["institutions"]
    except FileNotFoundError:
        listed = []
    outside = {n for x in listed for n in [x["name"]] + (x.get("variants") or [])}
    return {str(i): n for i, n in enumerate(record["colleges"]) if n not in outside}


def colleges(root, record=None):
    """{title: [the colleges that give credit for it, A to Z]}. A title no college gives credit for is absent.
    A reader that already holds the parsed record passes it, so the file is read once."""
    record = record or _read(root)
    at = _places(record, root)
    named = {t: sorted(at[i] for i in r.get("a") or {} if i in at) for t, r in record["credentials"].items()}
    return {t: names for t, names in named.items() if names}


def counts(root, record=None):
    """{title: how many colleges give credit for it}. A title no college gives credit for is absent."""
    return {t: len(names) for t, names in colleges(root, record).items()}
