"""The C-ID/CCN pattern folds, read in one place (S766).

Sam's ruling, 2026-12-02 3:35 PM PT, with COBIx's recommendation approved at 4:18 PM PT: a course built on a C-ID or
CCN descriptor whose college never submitted it for C-ID approval folds into that C-ID/CCN group, not an M-ID. A
"with Support" variant stays separate from the base group. kb/_build_cid_pattern_folds.py writes the list to
kb/reference/cid_pattern_folds.json; this module reads it.

A fold is never a C-ID approval. The COCI/c-id.net carriage flag (a C-ID carrier: COCI's own C-ID column, column 8 of
coci_lookup_data.js, and kb/reference/cid_articulations.json) is a separate field that nothing here reads or writes.
Every surface shows a fold with LABEL's words, which say so.

    import cid_pattern_folds as cpf
    folds = cpf.load()                       # {} when the file is absent (a fixture root)
    members, not_applied = cpf.apply_to_members(members)  # folded courses leave their M-ID, join their C-ID group
    cpf.summary(not_applied)                 # {"n": ..., "examples": [up to 3]}, for a status output

Standard library only.
"""
from __future__ import annotations

import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join("kb", "reference", "cid_pattern_folds.json")
LABEL = "Pattern-folded into {target}, not C-ID approved."
SUPPORT = re.compile(r"with\s+support", re.I)

_CODE = re.compile(r"^(.*?[A-Za-z][A-Za-z ./&-]*?)[\s-]*(\d+[A-Za-z]*)\s*$")


def label(target):
    """The one display line for a folded course. Exact words, everywhere."""
    return LABEL.format(target=target)


def is_support(*titles):
    """A "with Support" title on either side: the hard guard, never folded."""
    return any(SUPPORT.search(t or "") for t in titles)


def norm_college(c):
    return re.sub(r"[^A-Z0-9]", "", (c or "").upper())


def course_key(college, code):
    """(college, subject, number) folded for matching: case, spaces and punctuation out, number's leading zeros out."""
    code = (code or "").strip()
    m = _CODE.match(code)
    if not m:
        return (norm_college(college), re.sub(r"[^A-Z0-9]", "", code.upper()), "")
    num = m.group(2).upper()
    num = re.sub(r"^0+(?=\d)", "", num)
    return (norm_college(college), re.sub(r"[^A-Z0-9]", "", m.group(1).upper()), num)


def load(root=ROOT):
    path = os.path.join(root, PATH)
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def folded_rows(folds):
    """The folded rows, with the guard applied again on read: a "with Support" row never folds."""
    return [r for r in (folds or {}).get("folded") or []
            if not is_support(r.get("title"), r.get("target_title"))]


def apply_to_members(members, folds=None, root=ROOT):
    """Move each folded course out of its M-ID's member list and into its C-ID group's.

    `members` is {id: [row, ...]} with rows carrying "college" and "code" (kb/_mid_outcomes_compare.py load_members).
    A moved row gains "fold": the target and "fold_label". Returns (members, not_applied): a new dict (the input is not
    changed) and the folds it did not apply, each {college, course, from_mid, target, why}. A fold whose course is not
    in its M-ID's list (the members file moved on) is never guessed: it is listed, so its caller says so (COBIx's
    review of #4101: no silent skip). An M-ID left with no member is dropped from the result."""
    folds = load(root) if folds is None else folds
    rows = folded_rows(folds)
    if not rows:
        return members, []
    out = {k: list(v) for k, v in members.items()}
    not_applied = []

    def skip(r, why):
        not_applied.append({"college": r.get("college"), "course": r.get("course"), "from_mid": r.get("from_mid"),
                            "target": r.get("target"), "why": why})

    for r in rows:
        src, tgt = r.get("from_mid"), r.get("target")
        if not src or not tgt:
            skip(r, "the fold names no M-ID or no target")
            continue
        if src not in out:
            skip(r, "its M-ID %s is not in the members file" % src)
            continue
        want = course_key(r.get("college"), r.get("course"))
        # Every row under the course's code moves: COCI lists a few courses twice under one code (two control
        # numbers, one title), and the members file carries both.
        keep, moved = [], []
        for m in out[src]:
            if course_key(m.get("college"), m.get("code")) == want:
                moved.append(dict(m, fold=tgt, fold_label=label(tgt)))
            else:
                keep.append(m)
        if not moved:
            skip(r, "the course is no longer under %s" % src)
            continue
        out[src] = keep
        out.setdefault(tgt, []).extend(moved)
    # An M-ID left with no member carries none in the counts. It is not deleted: the Commons' Priority List names it
    # for a person to retire (the fold file's emptied_mids).
    emptied = {k for k, v in out.items() if not v and members.get(k)}
    return {k: v for k, v in out.items() if k not in emptied}, not_applied


def summary(not_applied):
    """What a status output carries for the folds not applied: the count and up to 3 examples."""
    not_applied = not_applied or []
    return {"n": len(not_applied), "examples": not_applied[:3]}
