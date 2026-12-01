#!/usr/bin/env python3
"""Sam's Subjects rule families (Sky note of 2026-11-30, Part A), read once for every builder that applies them.

THE FILE. kb/reference/subject_rule_families.json names four families, each with its date and Sam's words:
  cpr-nc-voce        a noncredit (N or E) course whose title names CPR, BLS, ACLS or PALS goes to VOCE at course level,
                     only where its college-code row is mixed (or is one of the named course-level-only codes).
  art-family         a subject whose printed title is Graphic Design / Visual Communication (GFCD), gallery or
                     illustration studio (ARTS), or Digital Arts / New Media (MULT), first branch that matches.
  film-studies-ftve  a subject whose printed title is film or cinema studies is FTVE; a film-studies course votes FTVE
                     in the recommender even under a BRDC M-ID.
  nc-clear-cut-mq    a noncredit-only code with exactly one named COCI category whose noncredit MQ has one common code
                     takes that code.

This module matches; it decides nothing about precedence. kb/subject_decisions.py Decisions.resolve puts a family hit
below a college save, Sam's direct curation and _deliberately_unmapped, and above a statewide filing, a COBI pick and
the subject map. A family rule never remints: the recommender lists a Courses flag where it would change an M-ID.
"""
import json
import os
import re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RULES = os.path.join("kb", "reference", "subject_rule_families.json")
NO_CATEGORY = "(no category in the export)"
SCORE, BAND, SOURCE = 90, "90_plus", "family_rule"


def norm(t):
    """kb/_build_local_subject_recommendations.py norm: lower case, & as and, parentheticals and punctuation folded."""
    t = (t or "").lower().replace("&", " and ")
    t = re.sub(r"\(.*?\)", " ", t)
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def code_key(s):
    return str(s or "").strip().upper()


class Families:
    def __init__(self, doc, nc_codes=None):
        """doc: the rules file; nc_codes: {COCI noncredit category: its noncredit MQ common code or None}."""
        self.doc = doc or {}
        self.score = int(self.doc.get("score", SCORE))
        self.source = self.doc.get("source", SOURCE)
        self.by_name = {f["name"]: f for f in self.doc.get("families") or []}
        self.nc_codes = dict(nc_codes or {})
        cpr = self.by_name.get("cpr-nc-voce") or {}
        m = cpr.get("matcher") or {}
        self.cpr_re = re.compile(m["course_title_regex"], re.I) if m.get("course_title_regex") else None
        self.cpr_bands = set(m.get("course_bands") or ())
        self.cpr_target = cpr.get("target_common")
        self.cpr_also = {(x["slug"], code_key(x["code"])) for x in m.get("course_level_also") or []}
        art = self.by_name.get("art-family") or {}
        self.art = [(b["target_common"], [re.compile(p) for p in b.get("match_any") or []],
                     [re.compile(p) for p in b.get("exclude_any") or []]) for b in art.get("branches_in_order") or []]
        film = self.by_name.get("film-studies-ftve") or {}
        fm = film.get("matcher") or {}
        self.film_target = film.get("target_common")
        self.film_exact = set(fm.get("subject_title_exact") or ())
        self.film_contains = re.compile(fm["subject_title_contains"]) if fm.get("subject_title_contains") else None
        self.film_course = re.compile(fm["course_title_regex"]) if fm.get("course_title_regex") else None
        self.film_course_not = re.compile(fm["course_title_exclude"]) if fm.get("course_title_exclude") else None
        nc = self.by_name.get("nc-clear-cut-mq") or {}
        self.nc_carve = {(x["slug"], code_key(x["code"])): x["why"] for x in nc.get("carve_outs") or []}

    # ── subject level ───────────────────────────────────────────────────────────────────────────────────────────
    def art_hit(self, title):
        """(common code, family) for a printed title the art family reaches, first branch that matches, or None."""
        t = norm(title)
        if not t:
            return None
        for target, match, exclude in self.art:
            if any(p.search(t) for p in match) and not any(p.search(t) for p in exclude):
                return target
        return None

    def film_hit(self, title):
        t = norm(title)
        if not t or not self.film_target:
            return None
        if t in self.film_exact or (self.film_contains and self.film_contains.search(t)):
            return self.film_target
        return None

    def clear_cut(self, slug, code, credit, noncredit, categories):
        """(common code, category) for a clear-cut noncredit-only row, or None: no credit course, exactly one named
        COCI category with a nonzero count, whose noncredit MQ has a common code; a carve-out is never clear-cut."""
        if credit or not noncredit or (slug, code_key(code)) in self.nc_carve:
            return None
        live = [(n, k) for n, k in (categories or []) if k]
        if len(live) != 1 or live[0][0] == NO_CATEGORY:
            return None
        common = self.nc_codes.get(live[0][0])
        return (common, live[0][0]) if common else None

    def subject_hit(self, slug, code, title, credit, noncredit, categories):
        """The family that gives one college-code row its common code: {family, common_code, why, confidence} or None.
        A noncredit-only row is read by its category alone (the MQs keep credit and noncredit disciplines apart,
        r-noncredit-disciplines-separate-in-mqs-sam-2026-11-21); a row with credit courses by its printed title."""
        if noncredit and not credit:
            got = self.clear_cut(slug, code, credit, noncredit, categories)
            if got:
                return {"family": "nc-clear-cut-mq", "common_code": got[0], "confidence": self.score,
                        "why": "Clear-cut noncredit: its one COCI category, %s, maps to one noncredit MQ (%s)." % (got[1], got[0])}
            return None
        c = self.art_hit(title)
        if c:
            return {"family": "art-family", "common_code": c, "confidence": self.score,
                    "why": "The art family: the printed title %r reads as %s." % (title, c)}
        c = self.film_hit(title)
        if c:
            return {"family": "film-studies-ftve", "common_code": c, "confidence": self.score,
                    "why": "Film studies titles are FTVE: the printed title %r." % title}
        return None

    # ── course level ────────────────────────────────────────────────────────────────────────────────────────────
    def cpr_course(self, slug, code, title, band, parent_credit):
        """VOCE for a noncredit CPR-titled course whose parent row is mixed (or a named course-level-only code)."""
        if not self.cpr_re or band not in self.cpr_bands or not self.cpr_re.search(title or ""):
            return None
        if parent_credit or (slug, code_key(code)) in self.cpr_also:
            return self.cpr_target
        return None

    def film_course_hit(self, title):
        t = norm(title)
        if not self.film_course or not t or (self.film_course_not and self.film_course_not.search(t)):
            return False
        return bool(self.film_course.search(t))


def nc_codes_table():
    import sys
    here = os.path.dirname(os.path.abspath(__file__))
    if here not in sys.path:
        sys.path.insert(0, here)
    from _build_noncredit_subject_titles import MQ  # noqa: E402
    return {cat: code for cat, (_d, code) in MQ.items()}


def load(root=ROOT, path=None, nc_codes=None):
    p = path or os.path.join(root, RULES)
    doc = {}
    if os.path.exists(p):
        with open(p, encoding="utf-8") as f:
            doc = json.load(f)
    return Families(doc, nc_codes if nc_codes is not None else nc_codes_table())
