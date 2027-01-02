"""What a college's local subject code should read today: its newest saved answer, else the one a dated ruling gave it.

A check that pins a code to a ruling goes stale the day a person files a newer answer for the same code, and the newer
answer wins: kb/subject_decisions.py puts a college's save ahead of every rule, pick and statewide filing (the ruling of
December 18, 2026, r-newer-decisions-override-overdue-notes-sam-2026-12-18). On January 2, 2027 the daily build brought in
the listings filed on January 1, and main went red because tests still asked for the answers those listings replaced.

Each reader gives one exact value, so a check stays as strict as it was: the save's where the code has one, the ruled
value where it has none. They read kb/status/subject_decisions.json itself, never the resolver a test is checking.
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PERSON_TITLE = "a person's save"      # title_source of a title a person saved (kb/_build_local_subject_titles.py)
OTHER_BAND = {"credit": "whole", "whole": "credit"}
_SAVES = {}


def _saves():
    if not _SAVES:
        with open(os.path.join(ROOT, "kb", "status", "subject_decisions.json"), encoding="utf-8") as f:
            for d in json.load(f)["decisions"]:
                held = _SAVES.get(d["key"])
                if held is None or str(d.get("at") or "") > str(held.get("at") or ""):
                    _SAVES[d["key"]] = d
    return _SAVES


def save(slug, code, band="credit"):
    """The newest save on the college's code and band, or None. Credit and whole read each other's where their own has
    none, as the build does; a noncredit band (nc:<category>) reads its own alone."""
    key = "SUBJ:%s|%s|%s"
    return _saves().get(key % (slug, code, band)) or _saves().get(key % (slug, code, OTHER_BAND.get(band)))


def common(slug, code, ruled, band="credit"):
    """The common subject code the row should show: the newest save's, else `ruled`."""
    s = save(slug, code, band)
    return s["common_code"] if s and s.get("common_code") else ruled


def common_row(slug, code, ruled, band="credit"):
    """(common code, its source, its confidence) the row should show: a save's reads (code, "person", None)."""
    s = save(slug, code, band)
    return (s["common_code"], "person", None) if s and s.get("common_code") else ruled


def title_row(slug, code, ruled, band="credit"):
    """(local title, where it came from) the row should show: the newest save's title, else `ruled`."""
    s = save(slug, code, band)
    return (s["local_title"], PERSON_TITLE) if s and s.get("local_title") else ruled
