#!/usr/bin/env python3
"""Whose outline a row of a curriculum list is: one rule, in one place (S881, January 1, 2027).

A curriQunet or CurricUNET list can hold the outlines of two or more colleges, and each of its rows names its college
(ClientTitle). The index dropped that name until January 1, 2027. Where two colleges use one course number, the read took
the first of the two outlines: 82 courses of Crafton Hills College got San Bernardino Valley College's outlines, and 250
of Santiago Canyon College got Santa Ana College's. So the index now keeps the name on every row, and a read takes a row
only where that name is the college it files for.

  colleges_of(label)             the slugs a name on a list speaks for
  serves(row, slugs)             which of these colleges a row of an index belongs to
  why_not(index, slugs, filed)   why a read of these colleges cannot use this index, or None
  own(index, slugs, filed)       (the index with the rows of these colleges alone, why_not)

An index filed before this rule keeps no name on its rows. A read still takes it where its host's list names the one
college asked for, or where the index took that college's rows alone (its client line). Where no index of the host keeps
any name, the host's own name decides: chabot.curriqunet.com is Chabot College's list, and sac.curriqunet.com is Santa Ana
College's and not Santiago Canyon College's. Anywhere else the index does not say whose outline a row is, and the host
needs a fresh one (FRESH).

The index, the outline reader and the SLO queue import this file; none keeps a copy of the rule.
"""
from __future__ import annotations

import functools
import importlib.util
import os
import re
import unicodedata

HERE = os.path.dirname(os.path.abspath(__file__))
KEY = "list_college"     # the name a list gives a row, as an index and a read keep it
FRESH = "a fresh index first"
# A district that lists its colleges' outlines under its own name: one outline serves each college that teaches the course.
DISTRICTS = {
    "Riverside Community College District": ("moreno_valley", "norco", "riverside_city"),
    "San Diego Community College District": ("san_diego_city", "san_diego_mesa", "san_diego_miramar",
                                             "san_diego_of_continuing_education")}
# Peralta's list: one read serves its four colleges and takes each row for the college its proposal type names, and the
# load files it by the college the page prints (SHARED_CODE_HOSTS in kb/_course_outcomes_read.py).
ROW_BY_ROW = ("lan.curriqunet.com",)


def _load(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


public_reports = _load("public_outline_reports", "public_outline_reports.py")


@functools.lru_cache(maxsize=1)
def states():
    """kb/state_courses.py, which knows each college's name; loaded where a name is first asked for."""
    return _load("state_courses", "state_courses.py")


def core(name: str) -> str:
    """A college's name without the words College and Community, its accents and its case: a list prints "Clovis" for
    Clovis Community College and "Madera Community College" for Madera College."""
    plain = unicodedata.normalize("NFKD", str(name or "")).encode("ascii", "ignore").decode().lower()
    return " ".join(w for w in re.findall(r"[a-z0-9]+", plain) if w not in ("college", "community"))


@functools.lru_cache(maxsize=None)
def colleges_of(label: str) -> tuple[str, ...]:
    """The slugs a name on a list speaks for: the district's colleges, or the one college of that name. Empty for a name
    that is no college's and no district's here ("client 57", "New Course")."""
    for district, slugs in DISTRICTS.items():
        if " ".join(str(label or "").split()).lower() == district.lower():
            return slugs
    mine = core(label)
    return tuple(slug for slug, (name, _) in sorted(states()._names().items()) if mine and core(name) == mine)


def host_is(host: str, slug: str) -> bool:
    """Is this host the college's own, or its district's, by its name: the college's name run together (laspositas), or the
    initials (frc, sac, sdccd)? True for a slug that is no college here, of which a host's name says nothing."""
    first, name = re.sub(r"[^a-z0-9]", "", host.split(".")[0].lower()), (states()._names().get(slug) or ("",))[0]
    for n in [name] + [district for district, slugs in DISTRICTS.items() if slug in slugs]:
        words = [w for w in re.findall(r"[a-z0-9]+", n.lower()) if w not in ("of", "the", "and")]
        if not n or first in (core(n).replace(" ", ""), "".join(words), "".join(w[0] for w in words)):
            return True
    return False


def serves(row: dict, slugs) -> list[str]:
    """Which of these colleges a row of an index belongs to, by the name its list gives it: every one where the row keeps
    no name (why_not has refused an index that leaves it open)."""
    label = (row or {}).get(KEY)
    return list(slugs) if not label else [s for s in slugs if s in colleges_of(label)]


def rows_of(index: dict) -> list[dict]:
    """Every row a read could ask for: the index, its own list of courses, and the rows it passes over."""
    return ([e for entries in (index.get("index") or {}).values() for e in entries or []] + list(index.get("courses") or [])
            + list((index.get("passed_over") or {}).get("courses") or []))


def _names_in(index: dict) -> set[str]:
    """The names one index keeps: on its rows, and in its count of the rows the search returned (rows_seen). That count
    also holds words that are no college's ("client 57"), which say nothing here."""
    counted = (index.get("rows_seen") or {}).get("client_labels") or {}
    return {r[KEY] for r in rows_of(index) if r.get(KEY)} | {x for x in counted if colleges_of(x)}


def names_on(index: dict, filed=()) -> set[str]:
    """The colleges a host's list names: as this index keeps them, else as the newest filed index of its host that keeps
    any does. An index that took one college's rows alone (its client line) names that college."""
    names = _names_in(index)
    for d in sorted(filed, key=public_reports._age, reverse=True):
        if names:
            break
        names = _names_in(d)
    client = index.get("client")
    return {x for x in names if re.search(client, x, re.I)} if client else names


def why_not(index: dict, slugs, filed=()) -> str | None:
    """Why a read of these colleges cannot use this index, or None. filed: every filed index of its host. A route that lists
    no reports (a catalog, a folder of files) names no college a row, so nothing is asked of it."""
    slugs, host = list(slugs), public_reports.host_of(index)
    if not slugs or not public_reports.lists_reports(index) or host in ROW_BY_ROW:
        return None
    names = names_on(index, filed)
    if not names:
        strangers = sorted(s for s in slugs if not host_is(host, s))
        return None if not strangers else "no index of %s names a college, and the list is not %s's by its name: %s" % (
            host, " or ".join(strangers), FRESH)
    by = {s: {x for x in names if s in colleges_of(x)} for s in slugs}
    none = sorted(s for s, mine in by.items() if not mine)
    if none:
        return "%s lists its outlines under %s and none under %s" % (host, " and ".join(sorted(names)), ", ".join(none))
    if len({tuple(sorted(mine)) for mine in by.values()}) > 1:
        return "%s lists the outlines of %s apart: one college a read" % (host, ", ".join(sorted(slugs)))
    listed = [e for entries in (index.get("index") or {}).values() for e in entries or []]
    by_hand = rows_of(index)[len(listed):]          # the courses a list names one by one
    if names != by[slugs[0]] and (listed and not any(r.get(KEY) for r in listed) or not all(r.get(KEY) for r in by_hand)):
        return "%s lists the outlines of %s, and this index does not say whose each one is: %s" % (
            host, " and ".join(sorted(names)), FRESH)
    return None


def own(index: dict, slugs, filed=()) -> tuple[dict, str | None]:
    """(the index with the rows of these colleges alone, why a read cannot use it or None). The index comes back as it is
    where a read cannot use it and where its list names these colleges alone. Else other_colleges on it names each code whose
    every row is another college's or nobody's, so a read names the code in its not_read and drops nothing in silence."""
    why, names = why_not(index, slugs, filed), names_on(index, filed)
    if why or public_reports.host_of(index) in ROW_BY_ROW or names == {x for x in names if serves({KEY: x}, slugs)}:
        return index, why
    ours = lambda r: bool(r.get(KEY) and serves(r, slugs))     # noqa: E731
    held = index.get("index") or {}
    kept = {code: [e for e in entries or [] if ours(e)] for code, entries in held.items()}
    out = dict(index, index={code: mine for code, mine in kept.items() if mine},
               other_colleges={code: sorted({e.get(KEY) or "no college" for e in held[code] or []})
                               for code, mine in kept.items() if not mine})
    if index.get("courses") is not None:
        out["courses"] = [r for r in index["courses"] if ours(r)]
    if (index.get("passed_over") or {}).get("courses"):
        out["passed_over"] = dict(index["passed_over"], courses=[r for r in index["passed_over"]["courses"] if ours(r)])
    return out, None
