#!/usr/bin/env python3
"""_cor_still_needed.py: every college by what its course outline of record (COR) still needs.

Sam, 2026-11-29 (S755; cpl_memory r-cor-wording-and-cor-still-needed-sam-2026-11-29): rebuild
#collect/outlines-blocked as "COR still needed", every college listed by what is actually needed,
computed from the registry's COR fields and the course outcomes on file, not from the public-view
link alone. kb/_build_commons_data_status.py calls status() and writes the result as the
"cor_needed" key of kb/status/commons_data.json; commons_data.js draws the view from it.

WHAT IT READS, committed files only:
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

THE GROUPS, first match wins, so every college sits in exactly one:
  the curated groups of kb/cor_routes.json, in file order (G, B, C, D, E, F)
  H  blocked: the census recorded sign_in, refused or unreached for its outline or access
  A  course SLOs on file and no course outline link in the registry
  K  course SLOs on file and a link in the registry: no COR needed for SLOs now
  J  a link in the registry and no course SLOs on file
  I  no COR source found: no link and no course SLOs on file
"""
from __future__ import annotations

import importlib.util
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
ROUTES = "kb/cor_routes.json"
BLOCKED = ("sign_in", "refused", "unreached")
ACCESS_WORDS = {"sign_in": "behind a sign-in", "refused": "refused automated reading", "unreached": "did not answer"}
SYSTEM_WORDS = {"curriqunet": "CurrIQunet", "curricunet": "CurricUNET", "elumen": "eLumen", "coursedog": "Coursedog",
                "courseleaf_cim": "CourseLeaf CIM", "courseleaf": "CourseLeaf", "kuali": "Kuali", "webcms": "WebCMS"}

DERIVED = [
    {"id": "blocked", "letter": "H", "title": "Behind a sign-in, refused, or unreachable",
     "next": "Whether to ask these colleges is Sam's call. Nobody emails them; they show as blocked.",
     "defined": "The course outline census recorded a sign-in, a refusal or no answer at the college's curriculum system."},
    {"id": "on_file_no_link", "letter": "A", "title": "Course SLOs on file, registry link empty",
     "next": "Fill the registry's COR link from the host the college's own outcomes read used. These do not count as missing.",
     "defined": "Course SLOs are in the college's outcomes file and the registry holds no course outline link."},
    {"id": "no_slos_link", "letter": "J", "title": "COR source known, no course SLOs loaded",
     "next": "Read the source where it prints SLOs; where the census says it prints none, it stays here until a COR that does is found.",
     "defined": "The registry holds a course outline link and the college's outcomes file holds no course SLOs."},
    {"id": "none_found", "letter": "I", "title": "No COR source found yet",
     "next": "COBI scouts each college for a public COR. Hand over a COR file or link if you have one.",
     "defined": "No course outline link in the registry and no course SLOs on file."},
    {"id": "on_file", "letter": "K", "title": "Course SLOs on file with a COR link",
     "next": "Nothing needed for SLOs now. A college with no objectives on file still needs a COR that prints them.",
     "defined": "Course SLOs are in the college's outcomes file and the registry holds a course outline link."},
]


def _json(path):
    with open(path) as f:
        return json.load(f)


def _census(root):
    path = os.path.join(root, "scripts", "next_slo_colleges.py")
    spec = importlib.util.spec_from_file_location("next_slo_colleges_cor", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    rows, _ = mod.census(os.path.join(root, "kb"))
    return rows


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


def status(root: str, colleges: list, live: dict, outcomes: dict | None = None) -> dict:
    """outcomes: the builder's own outcomes sidecars by slug (so a rebuild never reads a stale committed copy)."""
    routes = _json(os.path.join(root, ROUTES))
    census = _census(root)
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
    for c in colleges:
        lv = L.get(str(c["id"])) or {}
        oc = _outcomes(root, c, outcomes)
        lo = lv.get("outcomes") or {}
        slo = oc.get("slo_courses") if oc.get("slo_courses") is not None else lo.get("slo_courses")
        obj = oc.get("objective_courses") if oc.get("objective_courses") is not None else lo.get("objective_courses")
        link = bool((lv.get("registry") or {}).get("course_outline_link"))
        cen = census.get(c["name"]) or {}
        access = cen.get("cor_access")
        outline = cen.get("cor_outline")
        row = {"college": c["name"], "id": c["id"], "slug": c.get("slug"),
               "courses": (lv.get("program_courses") or {}).get("active_courses"),
               "slo": slo or 0, "obj": obj or 0, "link": link,
               "system": SYSTEM_WORDS.get(cen.get("cor_system"), None)}
        if c["name"] in curated:
            g, e = curated[c["name"]]
            for k in ("note", "url", "route", "confidence"):
                if e.get(k) is not None:
                    row[k] = e[k]
            gi[g["id"]]["colleges"].append(row)
            continue
        blocked = next((x for x in (outline, access) if x in BLOCKED), None)
        if blocked:
            row["note"] = "Its " + (row["system"] or "curriculum system") + " " + ACCESS_WORDS[blocked] + "."
            row["access"] = blocked
            gi["blocked"]["colleges"].append(row)
        elif slo and not link:
            h = _read_host(root, oc)
            if h:
                row["url"] = h["host"]
                proposed.append({"college": c["name"], "cor_url": h["host"], "cor_system": h["system"],
                                 "source": "the host of its own outcomes read, " + ((oc.get("sources") or [""])[0])})
            gi["on_file_no_link"]["colleges"].append(row)
        elif slo:
            gi["on_file"]["colleges"].append(row)
        elif link:
            if outline == "outline" or (c.get("slo_queue") or {}).get("state") == "none":
                row["note"] = "The census or a read recorded that its public view prints no SLOs."
            gi["no_slos_link"]["colleges"].append(row)
        else:
            gi["none_found"]["colleges"].append(row)
    proposed.sort(key=lambda r: r["college"])
    for g in groups:
        g["colleges"].sort(key=lambda r: (-(r["courses"] or 0), r["college"]))
        g["count"] = len(g["colleges"])
        g["courses"] = sum(r["courses"] or 0 for r in g["colleges"])
        if g["id"] == "on_file_no_link":
            for r in g["colleges"]:
                if r["courses"] and r["slo"] < r["courses"] / 2:
                    r["note"] = "Its SLO count is well below its course count."
                elif not r["obj"]:
                    r["note"] = "SLOs on file and no objectives."
        if g["id"] == "on_file":
            for r in g["colleges"]:
                if not r["obj"]:
                    r["note"] = "No objectives on file."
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
    }


if __name__ == "__main__":
    d = _json(os.path.join(ROOT, "kb", "status", "commons_data.json"))
    out = status(ROOT, d["colleges"], d["live"])
    for g in out["groups"]:
        print("%s %-16s %3d colleges %6d courses  %s" % (g["letter"], g["id"], g["count"], g["courses"], g["title"]))
    print("problems:", out["problems"] or "none")
