#!/usr/bin/env python3
"""The blocked-catalog hunt: one to-do, read by both Commons builders (S678, COBIx's item 8 on #3464).

Sam, 2026-11-17: "Make sure those blocked catalogs and cors are on my cdc to do"; "To do should be on both cdc and
commons". kb/reference/blocked_catalog_hunt.json names the colleges; this module adds each college's catalog link (its
committed capture) and whether a person has filed its catalog or outlines (kb/hand_filed_catalogs/outlines/<slug>.json).
kb/_build_commons_data_status.py writes it into kb/status/commons_data.json (the College Data Collection page), and
kb/_build_commons_status.py turns the same status into one item on the Commons' Waiting on a person list. One source,
so filing a college clears it in both places on their next build.
"""
import json
import os

CONFIG = "kb/reference/blocked_catalog_hunt.json"
FILED = "kb/hand_filed_catalogs/outlines"
OPEN = "#commons/data"


def _load(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def status(root):
    """{title, hunt, colleges: [...], open, done, hunted, on_hunt_list, local_courses, local_courses_open,
    still_taught_total, still_taught_open, courses, open_link} or None when the config is missing.

    Sam, 2026-11-20 (his work order, relayed by COBIx on #3584): blocked course outlines are a person's to-do only for
    the courses still taught, and those are named. So once the config lists its courses, a college is HUNTED (on the
    person's to-do) only when it has a still-taught course, and it is OPEN while hunted and not filed. Before the
    course list is filed (courses is null) every college is hunted, as S678 built it.

    Sam, 2026-12-02 (relayed by COBIx to S764; it supersedes the Nov 20 "not a priority" half,
    d-hunt-only-still-taught-colleges-2026-11-20): nothing blocked is set aside. Every college whose outlines are not
    filed and that is not on the person's to-do carries `hunt_row`, and hunt_rows() makes it a ranked Collect hunt row
    in kb/status/collect_hunts.json, below the catalog and program hunts. None is held.

    S693: a course whose config row carries `answered` (what a person handed over for it, by whom and when) is not on
    the to-do. Each college's `still_taught` holds the courses still waiting, `answered` the ones a person answered,
    and a college is hunted only while it has a course still waiting."""
    cfg = _load(os.path.join(root, CONFIG))
    if not cfg:
        return None
    courses = cfg.get("courses")
    listed = isinstance(courses, list)
    # A course a person has answered (S693; Sam, 2026-11-20, worked all 12: eight catalog descriptions pasted, four
    # noted as not in the catalog) leaves the to-do and is listed as answered. Asking again for what a person already
    # gave is the failure CLAUDE.md names (no re-asking; a person's entry is terminal).
    by, done = {}, {}
    for x in courses or []:
        row = {"course": x.get("course"), "control_number": x.get("control_number"), "title": x.get("title")}
        a = x.get("answered")
        if isinstance(a, dict) and a.get("what"):
            done.setdefault(x.get("slug"), []).append(dict(row, what=a.get("what"), how=a.get("how"), by=a.get("by"),
                                                           on=a.get("on")))
        else:
            by.setdefault(x.get("slug"), []).append(row)
    rows = []
    for c in cfg.get("colleges") or []:
        slug = c["slug"]
        cap = _load(os.path.join(root, "kb/program_requirements_college", slug, "capture.json")) or {}
        filed = os.path.exists(os.path.join(root, FILED, slug + ".json"))
        mine = by.get(slug, [])
        rows.append({"slug": slug, "college": c["college"], "reason": c.get("reason"),
                     "catalog_url": cap.get("catalog_url"), "local_courses": c.get("local_courses"),
                     "filed": filed, "filed_file": (FILED + "/" + slug + ".json") if filed else None,
                     "still_taught": mine if listed else None, "answered": done.get(slug, []) if listed else None,
                     "hunted": bool(mine) if listed else True})
        rows[-1]["hunt_row"] = not filed and not rows[-1]["hunted"]
    hunted = [r for r in rows if r["hunted"]]
    still = [r for r in hunted if not r["filed"]]
    # A college whose still-taught courses a person has all answered is done on the to-do; its other blocked outlines
    # are a hunt row, as is a college with no still-taught course (Sam, 2026-12-02). Nothing is set aside.
    answered = [r for r in rows if not r["hunted"] and r.get("answered")]
    return {"title": cfg.get("title"), "hunt": cfg.get("hunt"), "source": cfg.get("source"), "colleges": rows,
            "open": len(still), "done": len(hunted) - len(still) + len(answered),
            "hunted": len(hunted), "on_hunt_list": sum(1 for r in rows if r["hunt_row"]),
            "local_courses": sum(r["local_courses"] or 0 for r in rows),
            "local_courses_open": sum(r["local_courses"] or 0 for r in still),
            "still_taught_total": len(courses) if listed else cfg.get("still_taught_total"),
            "still_taught_open": sum(len(r["still_taught"] or []) for r in still) if listed else None,
            "still_taught_answered": sum(len(r["answered"] or []) for r in rows) if listed else None,
            "courses": courses, "file_in": FILED, "open_link": OPEN}


HUNT_SINCE = "2026-12-02"     # Sam's ruling that made the set-aside outlines hunt rows (relayed by COBIx)
HUNT_RECHECK = "2026-12-09"    # a week after it, the default recheck the S764 brief names
HUNT_OWNER = "COBI (a public route first; if none answers, a hand fetch in Sam's Collect lightning round)"


def hunt_rows(root):
    """One Collect hunt row per blocked college whose outlines are neither filed nor on the person's to-do (Sam,
    2026-12-02: nothing goes silent). kb/_collect_hunts.py ranks them below the catalog and program hunts. The count is
    the config's local courses at that college, in a unit of its own ("blocked outlines"), since the college's census
    row already counts its courses. The row asks for a public route or a hand fetch, never a read that routes around a
    bot check or robots.txt."""
    s = status(root)
    if not s:
        return []
    found = (_load(os.path.join(root, CONFIG)) or {}).get("found_on")
    out = []
    for c in s["colleges"]:
        if not c.get("hunt_row"):
            continue
        named = [x["course"] for x in (c.get("answered") or []) + (c.get("still_taught") or []) if x.get("course")]
        row = {"kind": "outline_blocked_site", "college": c["college"], "slug": c["slug"],
               "source": "Course outlines behind a bot check or robots.txt refusal"
                         + (" (catalog: %s)" % c["catalog_url"] if c.get("catalog_url") else ""),
               "reason": "%s; set aside by the Nov 20 order, a hunt row since Sam's Dec 2 ruling"
                         % (c.get("reason") or "the site blocks automated reading"),
               "found_on": found, "recheck_on": HUNT_RECHECK, "hunt_since": HUNT_SINCE, "owner": HUNT_OWNER,
               "frees": {"n": c.get("local_courses") or 0, "what": "blocked outlines (local courses)"},
               "if_recheck_fails": "a hand fetch in Sam's Collect lightning round", "from": CONFIG}
        if named:
            row["examples"] = named[:3]
        out.append(row)
    return out


def queue_issue(root):
    """The Commons' Needs you item for the same hunt, or None when no hunted college is left to file."""
    s = status(root)
    if not s or not s["open"]:
        return None
    if s["still_taught_open"] is None:
        words = ("colleges whose sites block automated reading: find their catalog or course outlines "
                 "(%d local courses, %s still taught)" % (s["local_courses_open"], s["still_taught_total"]))
    else:
        words = ("colleges where %d still-taught courses need their course outline from a person"
                 % s["still_taught_open"])
    return {"n": s["open"], "words": words,
            "owner": "CPL curator (send the PDF to COBIx; a session files it in %s)" % FILED, "recheck_on": HUNT_RECHECK,
            "carry": "no_procedure", "open": OPEN}
