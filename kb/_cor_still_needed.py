#!/usr/bin/env python3
"""_cor_still_needed.py: every college by what its course outline of record (COR) still needs.

Sam, 2026-11-29 (S755; cpl_memory r-cor-wording-and-cor-still-needed-sam-2026-11-29): rebuild
#collect/outlines-blocked as "COR still needed", every college listed by what is actually needed,
computed from the registry's COR fields and the course outcomes on file, not from the public-view
link alone. kb/_build_commons_data_status.py calls status() and writes the result as the
"cor_needed" key of kb/status/commons_data.json; commons_data.js draws the view from it.

WHAT IT READS, committed files only:
  kb/reference/cor_source_found.json     a source found and not loaded (generated from the college registry, #4455)
  kb/cor_routes.json                     the membership a person chose (Sam on a college, the
                                         Los Angeles library, the eLumen tiers, Los Rios, the routes
                                         a trial found, Evergreen Valley), each entry with its source
  kb/course_outline_census/census_*.json the registry's cor_access / cor_system / cor_url as each
                                         census filled them (the newest row per college, read through
                                         scripts/next_slo_colleges.py's census(), never restated)
  each college's outcomes file           slo_courses, objective_courses and the read files whose
                                         host the read used (kb/status/commons_data_programs/)
  the "live" block                       courses in Active programs per college, and whether the
                                         registry holds a course outline link (course_outline_link)

LOADED OUTRANKS A NOTE (S761; Sam, 2026-12-01: "Load, don't hold", kb/loaded_outranks_notes.py). "SLOs on file" is
the live count of SLO courses on Active programs (misfiled rows left out, on kb/course_key.py's key), never the
committed read file's all-course count. A college with SLOs loaded leaves a curated group and the blocked label for
the on-file groups, with its remaining gap on the row; only the group a person holds (KEEP_WHEN_LOADED: "Sam is on
these") keeps its colleges, and those rows print their live figures and say when a note's date has passed with no
outcome. "Nothing needed for SLOs now" takes scripts/next_slo_colleges.py's slo_standing(), the scheduler's own
done/gap test: the gap is 0, or the college's page census says the outline prints no SLOs.

THE GROUPS, first match wins, so every college sits in exactly one:
  the curated groups of kb/cor_routes.json, in file order (G, B, C, D, E, F); a college with SLOs loaded, or whose
     outline prints none (S777), leaves all but KEEP_WHEN_LOADED for the groups below
  K  nothing needed for SLOs now: the census says the outline prints none
  A  course SLOs on file and no course outline link in the registry
  K  course SLOs on every Active-program course, with a link in the registry
  L  course SLOs on file with a link, Active-program courses still without
  H  blocked: the census recorded sign_in, refused or unreached for its outline or access
  J  a link in the registry and no course SLOs on file
  I  no COR source found: no link and no course SLOs on file
"""
from __future__ import annotations

import datetime as dt
import importlib.util
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import loaded_outranks_notes as LO  # noqa: E402  (loaded outranks notes, S761)
import _cor_source_found as SF  # noqa: E402  (a source found, not loaded: #4455)
import _outline_read_state as ORS  # noqa: E402  (why a college is not loaded; partial reads: Sam, 2026-12-10)
ROUTES = "kb/cor_routes.json"
# The curated group a person holds: Sam asks these colleges himself, so loaded SLOs never move them; the rows print
# their live figures instead (Person-settled wins, CLAUDE.md). Every other curated group yields to loaded SLOs.
KEEP_WHEN_LOADED = ("sam",)
BLOCKED = ("sign_in", "refused", "unreached")
ACCESS_WORDS = {"sign_in": "behind a sign-in", "refused": "refused automated reading", "unreached": "did not answer"}
SYSTEM_WORDS = {"curriqunet": "CurrIQunet", "curricunet": "CurricUNET", "elumen": "eLumen", "coursedog": "Coursedog",
                "courseleaf_cim": "CourseLeaf CIM", "courseleaf": "CourseLeaf", "kuali": "Kuali", "webcms": "WebCMS"}

DERIVED = [
    {"id": "blocked", "letter": "H", "title": "Behind a sign-in, refused, or unreachable",
     "next": "Whether to ask these colleges is the CPL curator's call. Nobody emails them; they show as blocked.",
     "defined": "The course outline census recorded a sign-in, a refusal or no answer at the college's curriculum system."},
    {"id": "on_file_no_link", "letter": "A", "title": "Course SLOs on file, registry link empty",
     "next": "Fill the registry's COR link from the host the college's own outcomes read used. The SLOs on file count; each row names the Active-program courses still without.",
     "defined": "SLOs are loaded on the college's Active-program courses and the registry holds no course outline link."},
    {"id": "on_file_gap", "letter": "L", "title": "Course SLOs on file, Active-program courses still without",
     "next": "The nightly SLO read lists each of these with its gap, largest first, and reads the remaining courses.",
     "defined": "SLOs are loaded on some of the college's Active-program courses, the registry holds a course outline link, and the live gap is above 0."},
    {"id": "no_slos_link", "letter": "J", "title": "COR source known, no course SLOs on Active-program courses",
     "next": "Read the source where it prints SLOs; where the census says it prints none, it stays here until a COR that does is found.",
     "defined": "The registry holds a course outline link and no SLOs are loaded on the college's Active-program courses."},
    {"id": "source_found", "letter": "M", "title": "COR source found, not loaded",
     "next": "The nightly SLO read builds the site's course index and loads what its outlines print; a hand-over or a load moves it on.",
     "defined": "No SLOs are loaded on the college's Active-program courses, and either kb/reference/cor_source_found.json names a source found (a hand-over, a branch or a recorded route, with its evidence) or the course outline census found a public outline site and the registry holds no course outline link."},
    {"id": "none_found", "letter": "I", "title": "No COR source found yet",
     "next": "COBI scouts each college for a public COR. Hand over a COR file or link if you have one.",
     "defined": "No course outline link in the registry and no SLOs loaded on the college's Active-program courses."},
    {"id": "on_file", "letter": "K", "title": "Course SLOs on file with a COR link",
     "next": "Nothing needed for SLOs now. A college with no objectives on file still needs a COR that prints them.",
     "defined": "SLOs are loaded on every Active-program course and the registry holds a course outline link, or the college's page census says its outline prints no SLOs (the scheduler's own test, scripts/next_slo_colleges.py slo_standing)."},
]


def _json(path):
    with open(path) as f:
        return json.load(f)


def _scheduler(root):
    path = os.path.join(root, "scripts", "next_slo_colleges.py")
    spec = importlib.util.spec_from_file_location("next_slo_colleges_cor", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _census(root):
    rows, _ = _scheduler(root).census(os.path.join(root, "kb"))
    return rows


def fmt(n) -> str:
    return "{:,}".format(n) if isinstance(n, int) else "TBA"


def figures(st) -> str:
    """A row's live figures in words: "SLOs 917 of 1,458 Active; objectives 0"."""
    if st is None:
        return "The live counts hold no Active-program figure for this college."
    if st["prints_none"]:
        return "SLOs: the outline prints none. Objectives: %s of %s Active." % (fmt(st["objectives"]), fmt(st["of"]))
    obj = ("objectives %s of %s Active" % (fmt(st["objectives"]), fmt(st["of"]))) if st["objectives"] else "objectives 0"
    return "SLOs %s of %s Active; %s." % (fmt(st["have"]), fmt(st["of"]), obj)


def gap_words(r) -> str:
    return "%s Active-program course%s still without SLOs." % (fmt(r["gap"]), "" if r["gap"] == 1 else "s")


def _outcomes(root, college, given=None):
    if given is not None:
        return ((given.get(college.get("slug")) or {}).get("courses")) or {}
    rel = college.get("outcomes_file")
    p = os.path.join(root, rel) if rel else None
    if not p or not os.path.exists(p):
        return {}
    return (_json(p).get("courses") or {})


def _read_host(root, oc):
    """The host the college's own outcomes read used: the first read file's "host" (never invented)."""
    for rel in oc.get("sources") or []:
        p = os.path.join(root, rel)
        if os.path.exists(p):
            try:
                d = _json(p)
            except ValueError:
                continue
            if d.get("host"):
                return {"host": d["host"], "system": d.get("system") or ((oc.get("systems") or [None])[0])}
    return None


def status(root: str, colleges: list, live: dict, outcomes: dict | None = None, today=None) -> dict:
    """outcomes: the builder's own outcomes sidecars by slug (so a rebuild never reads a stale committed copy).
    today: the day a curated note's date is judged against (the builder passes its own written_at day)."""
    if isinstance(today, str):
        today = dt.date.fromisoformat(today[:10])
    today = today or dt.datetime.now(dt.timezone.utc).date()
    routes = _json(os.path.join(root, ROUTES))
    SCH = _scheduler(root)
    census, _ = SCH.census(os.path.join(root, "kb"))
    none_printed = SCH.prints_no_slos(os.path.join(root, "kb"))
    L = (live or {}).get("colleges") or {}
    sw = ((live or {}).get("statewide") or {})
    by_name = {c["name"]: c for c in colleges}
    curated = {}
    problems = []
    for g in routes.get("groups") or []:
        for e in g.get("colleges") or []:
            n = e.get("college")
            if n not in by_name:
                problems.append("%s names %r, which is not a college in the universe" % (g["id"], n))
            elif n in curated:
                problems.append("%s names %r, already in %s" % (g["id"], n, curated[n][0]["id"]))
            else:
                curated[n] = (g, e)
    groups = [dict(id=g["id"], letter=g.get("letter"), title=g["title"], next=g.get("next", ""), url=g.get("url"),
                   defined="Named in " + ROUTES + " (" + g.get("colleges", [{}])[0].get("source", "") + ").", colleges=[])
              for g in routes.get("groups") or []]
    groups += [dict(d, url=None, colleges=[]) for d in DERIVED]
    gi = {g["id"]: g for g in groups}
    proposed = list(((routes.get("proposed_registry") or {}).get("rows")) or [])
    found = SF.load(root)   # kb/reference/cor_source_found.json: a source found and not loaded (#4455)
    for c in colleges:
        lv = L.get(str(c["id"])) or {}
        oc = _outcomes(root, c, outcomes)
        st = SCH.slo_standing(lv, none_printed.get(c.get("slug")))
        # The live Active-program counts (misfiled rows left out), never the committed read file's all-course count.
        slo = (st or {}).get("have") or 0
        obj = (st or {}).get("objectives") or 0
        link = bool((lv.get("registry") or {}).get("course_outline_link"))
        cen = census.get(c["name"]) or {}
        access = cen.get("cor_access")
        outline = cen.get("cor_outline")
        row = {"college": c["name"], "id": c["id"], "slug": c.get("slug"),
               "courses": (lv.get("program_courses") or {}).get("active_courses"),
               "slo": slo, "obj": obj, "link": link,
               "system": SYSTEM_WORDS.get(cen.get("cor_system"), None)}
        if st and not st["prints_none"]:
            row["gap"] = st["gap"]
        if c["name"] in curated:
            g, e = curated[c["name"]]
            # A college whose outline prints no SLOs (its page census) leaves a curated group as loaded SLOs do:
            # nothing is needed for SLOs there (S777: Citrus, whose catalog outlines print objectives alone).
            if (not slo and not (st and st["prints_none"])) or g["id"] in KEEP_WHEN_LOADED:
                for k in ("url", "route", "confidence"):
                    if e.get(k) is not None:
                        row[k] = e[k]
                note = LO.note_words(e, today)
                if note:
                    row["note"] = note
                if g["id"] in KEEP_WHEN_LOADED:
                    row["figures"] = figures(st)
                gi[g["id"]]["colleges"].append(row)
                continue
            row["left"] = g["id"]   # loaded SLOs outrank the curated group (S761)
        blocked = next((x for x in (outline, access) if x in BLOCKED), None)
        if st and st["prints_none"]:
            row["note"] = figures(st)
            gi["on_file"]["colleges"].append(row)
        elif slo and not link:
            h = _read_host(root, oc)
            named = next((p for p in proposed if p["college"] == c["name"] and p.get("cor_url")), None)
            if named:   # a person named this college's link (kb/cor_routes.json proposed_registry): theirs stands
                row["url"] = named["cor_url"]
            elif h and str(h["host"]).startswith("handover:"):
                # A hand-over's read names no web address (MPC and Delta, Dec 9: "handover:sam"): nothing to propose
                # for the registry link; the row's "handover" says whose hand-over it was.
                row["handover"] = h["host"].split(":", 1)[1]
            elif h:
                row["url"] = h["host"]
                proposed.append({"college": c["name"], "cor_url": h["host"], "cor_system": h["system"],
                                 "source": "the host of its own outcomes read, " + ((oc.get("sources") or [""])[0])})
            gi["on_file_no_link"]["colleges"].append(row)
        elif slo:
            gi["on_file" if st["done"] else "on_file_gap"]["colleges"].append(row)
        elif c["name"] in found:
            # A source found on a hand-over, a branch or a bot's route, and not loaded: group M, never "none found"
            # (#4455: Monterey Peninsula and Delta read "no source" for days after their hand-overs). Ahead of the
            # census's blocked label: a hand-over answers a sign-in. Loaded SLOs (above) outrank the entry.
            f = found[c["name"]]
            row["url"] = f.get("found")
            row["note"] = "Found%s (%s); not loaded yet." % (" " + f["found_on"] if f.get("found_on") else "",
                                                            (f.get("method") or "a route").replace("_", " "))
            row["evidence"] = f.get("evidence")
            gi["source_found"]["colleges"].append(row)
        elif blocked:
            row["note"] = "Its " + (row["system"] or "curriculum system") + " " + ACCESS_WORDS[blocked] + "."
            row["access"] = blocked
            gi["blocked"]["colleges"].append(row)
        elif link:
            if outline == "outline" or (c.get("slo_queue") or {}).get("state") == "none":
                row["note"] = "The census or a read recorded that its public view prints no SLOs."
            gi["no_slos_link"]["colleges"].append(row)
        elif access == "public" and cen.get("cor_url") and outline not in (None, "none_found", "not_probed"):
            # The census marks the source public: counted as found, never as none_found (S770: Butte's
            # butte.curriqunet.com sat in none_found until a hand-over or a load).
            row["url"] = cen.get("cor_url")
            if cen.get("slo_check") == "objectives_heading":
                row["note"] = "Its outline report prints objectives under an Objectives heading and no SLOs."
            gi["source_found"]["colleges"].append(row)
        else:
            gi["none_found"]["colleges"].append(row)
    proposed.sort(key=lambda r: r["college"])
    for g in groups:
        g["colleges"].sort(key=lambda r: (-(r["courses"] or 0), r["college"]))
        g["count"] = len(g["colleges"])
        g["courses"] = sum(r["courses"] or 0 for r in g["colleges"])
        if g["id"] in ("on_file_no_link", "on_file_gap"):
            for r in g["colleges"]:
                r["note"] = " ".join(x for x in (gap_words(r) if r.get("gap") else "", "" if r["obj"] else "No objectives on file.") if x)
        if g["id"] == "on_file":
            for r in g["colleges"]:
                if not r["obj"] and not r.get("note"):
                    r["note"] = "No objectives on file."
    # A group's next step may name the day its colleges' reads were filed ("{read_filed_on}" in kb/cor_routes.json): the
    # newest "at" of those reads on main, never a typed-in date (S792: Los Rios read "the November 28 read" after the
    # December 10 read was filed).
    reads = ORS.main_reads(root)
    for g in groups:
        if "{read_filed_on}" in (g.get("next") or ""):
            ats = [str(r.get("at") or "") for row in g["colleges"] for r in reads.get(row.get("slug")) or []]
            g["next"] = g["next"].replace("{read_filed_on}", ORS.day_words(max(ats)) if ats else "on a date TBA")
    oc_sw = sw.get("outcomes") or {}
    return {
        "title": "COR still needed",
        "term": "course outline of record (COR)",
        "source": ROUTES + " for the curated groups; the course outline census, each college's outcomes file and the live registry counts for the rest",
        "updated": routes.get("updated"),
        "headline": {"slo_on_active": oc_sw.get("slo_courses_on_active"), "obj_on_active": oc_sw.get("objective_courses_on_active"),
                     "active": (sw.get("program_courses") or {}).get("active_courses"),
                     "slo_colleges": sum(1 for g in groups for r in g["colleges"] if r["slo"]),
                     "obj_colleges": sum(1 for g in groups for r in g["colleges"] if r["obj"]),
                     "colleges": len(colleges)},
        "groups": groups,
        "proposed_registry": proposed,
        "elumen_guest": routes.get("elumen_guest"),
        "problems": problems,
        # Each not-loaded college's reason, and the reads that cover only part of a college's outlines (the Commons
        # Outlines card; kb/_outline_read_state.py).
        "outline_reads": ORS.status(root, colleges, live, groups),
    }


if __name__ == "__main__":
    d = _json(os.path.join(ROOT, "kb", "status", "commons_data.json"))
    out = status(ROOT, d["colleges"], d["live"])
    for g in out["groups"]:
        print("%s %-16s %3d colleges %6d courses  %s" % (g["letter"], g["id"], g["count"], g["courses"], g["title"]))
    print("problems:", out["problems"] or "none")
