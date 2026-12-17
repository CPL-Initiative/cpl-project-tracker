#!/usr/bin/env python3
"""The Review sheet's accepted CRs (D9; Sam, 2026-12-16: "d9 yes"), read from kb/reference/cr_review_accepted_d9.json.

    from kb.cr_review_d9 import load, recommended_for

`recommended_for(text)` returns the accepted recommended CR for an ACE wording exactly as stored, or None when the
Review sheet does not hold it. It is a lookup for the recommended column only: ACE's wording is never rewritten.
kb/_extract_cr_review_d9.py builds the file from the workbook.
"""
from __future__ import annotations

import json
import os

PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reference", "cr_review_accepted_d9.json")
_CACHE: dict = {}


def load(path: str = PATH) -> dict:
    if path not in _CACHE:
        with open(path, encoding="utf-8") as f:
            _CACHE[path] = json.load(f)
    return _CACHE[path]


def accepted(path: str = PATH) -> dict[str, dict]:
    """ACE wording as stored -> its group (id, kind, recommended)."""
    out: dict[str, dict] = {}
    for g in load(path)["groups"]:
        for w in g["ace_wordings"]:
            out[w] = g
    return out


def recommended_for(text: str, path: str = PATH):
    g = accepted(path).get(text)
    return g["recommended"] if g else None
