#!/usr/bin/env python3
"""A college's programs and their learning outcomes, read from its public eLumen view (S880, the missing pieces run).

A college on eLumen shows its curriculum to anyone at https://<tenant>.elumenapp.com/public/. That page signs in as
eLumen's built-in guest, lists the departments, and answers each program with its control number, its award and its
learning outcomes. Sam allowed the guest sign-in for course outlines and catalogs (2026-11-29, memory row
r-elumen-guest-access-as-delegate-sam-2026-11-29); kb/_laccd_elumen_read.py reads the courses that way, and this reads
the programs with the same reader: robots.txt first, one tenant at a time, at least 1.2 seconds between calls, and the
token in memory only.

    GET /program/api/departments                                    the departments
    GET /curriculum/api/programs?department=<id>&latest=true        a department's programs, the latest version of each
    GET /curriculum/api/programs/<uuid>                             one program: controlNumber, name, awardType,
                                                                    sloClassList[].sloList[].name, ... authors

Found 2026-12-27 (runs 52159988192 and 52160388336): Santiago Canyon's catalog prints the outcomes of one program of
254, and its public view answers each program with its own.

WHAT IS KEPT. Only the fields KEPT names, then the outcomes. A program's record also carries its authors, its reviewers
and their comments; none of that is read into a row (tests/elumen_guest_programs_test.py). A program with no outcomes is
kept and counted, never dropped.

    python3 kb/_elumen_guest_programs.py --tenant sccollege      # writes kb/program_outcomes_printed/<slug>_public_view.json
Guard: tests/elumen_guest_programs_test.py.
"""
from __future__ import annotations

import argparse
import datetime
import json
import os
import re
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _laccd_elumen_read as L  # noqa: E402

PRINTED = os.path.join(HERE, "program_outcomes_printed")
PROGRAMS = "/curriculum/api/programs"
# The course reader's guest tenants, and the colleges read here for their programs only. A name added here starts no
# course read. Contra Costa's catalog is on ccc.elumenapp.com.
TENANTS = {**L.GUEST_TENANTS, "ccc": "contra_costa"}
KEPT = ("key", "title", "control_number", "award", "award_type", "department", "start_term", "end_term", "status",
        "units_min", "units_max", "published", "address", "page")
HEADING = "Learning Outcomes"


class ProgramReader(L.GuestReader):
    """The guest reader, with the one call more that lists and answers programs."""

    @staticmethod
    def _guard(url: str):
        p = urllib.parse.urlparse(url)
        if p.netloc.lower() == L.GUEST_API_HOST and (p.path == PROGRAMS or p.path.startswith(PROGRAMS + "/")):
            return
        L.GuestReader._guard(url)


def _name(v) -> str | None:
    return L.clean(v.get("name") if isinstance(v, dict) else v) or None


def outcome_sets(program: dict) -> list[dict]:
    """Every outcome set the program carries, in the order the view gives them. A set that uses categories holds its
    outcomes inside them; a retired outcome (any status but Active) is counted and left out."""
    out = []
    for s in program.get("sloClassList") or []:
        if not isinstance(s, dict):
            continue
        items = list(s.get("sloList") or [])
        for c in s.get("sloCategoryList") or []:
            items += (c.get("sloList") or []) if isinstance(c, dict) else []
        kept, retired = [], 0
        for o in items:
            t = L.clean(o.get("name")) if isinstance(o, dict) else L.clean(o)
            if not t or not L.LETTER.search(t):
                continue
            if isinstance(o, dict) and (o.get("status") or "Active") != "Active":
                retired += 1
                continue
            if t not in kept:
                kept.append(t)
        out.append({"name": L.clean(s.get("name")) or None, "general_education": bool(s.get("genEd")),
                    "outside_standard": bool(s.get("thirdPartyStandardSet")),
                    "additional": bool(s.get("additionalPSLOClass")), "retired": retired, "outcomes": kept})
    return out


def own_outcomes(sets: list[dict]) -> list[str]:
    """The program's own outcomes: every set but the college's general education outcomes and an outside standard."""
    out = []
    for s in sets:
        if s["general_education"] or s["outside_standard"]:
            continue
        out += [t for t in s["outcomes"] if t not in out]
    return out


def row_of(program: dict, tenant: str, url: str) -> dict:
    """The one row a program files: the fields KEPT names, then its outcome sets and its own outcomes."""
    dep = program.get("department") if isinstance(program.get("department"), dict) else {}
    term = lambda k: L.clean((program.get(k) or {}).get("name")) or None if isinstance(program.get(k), dict) else None  # noqa: E731
    sets = outcome_sets(program)
    row = {"key": program.get("uuid"), "title": L.clean(program.get("name")) or None,
           "control_number": L.clean(program.get("controlNumber")) or None,
           "award": _name(program.get("studentProgramAward")), "award_type": _name(program.get("awardType")),
           "department": L.clean(dep.get("name")).rstrip("*").strip() or None if dep else None,
           "start_term": term("startTerm"), "end_term": term("endTerm"),
           "status": L.clean(program.get("programVersionStatus")) or None,
           "units_min": program.get("minCredits"), "units_max": program.get("maxCredits"),
           "published": (program.get("publishDate") or "")[:10] or None, "address": url,
           "page": "https://%s.elumenapp.com/public/?orgEntityId=%s" % (tenant, dep["id"]) if dep.get("id") else
                   "https://%s.elumenapp.com/public/" % tenant}
    return {**{k: row[k] for k in KEPT}, "heading": HEADING if own_outcomes(sets) else None,
            "sets": sets, "outcomes": own_outcomes(sets)}


def read_tenant(reader, tenant: str, limit: int | None = None, log=print, save=None,
                title: str | None = None) -> tuple[list[dict], dict]:
    """Every live program of one tenant, read whole (or only those whose listed name matches title): the rows, and what
    the walk met."""
    host = tenant + ".elumenapp.com"
    meta = {"tenant": tenant, "signed_in": False, "departments": 0, "departments_unread": 0, "listed": 0,
            "deactivated": 0, "read": 0, "unread": 0, "stopped": None, "complete": False, "title": title}
    rows: list[dict] = []
    if not reader.sign_in(host):
        meta["stopped"] = "sign-in failed"
        return rows, meta
    meta["signed_in"] = True
    status, deps = reader.get_json("/program/api/departments")
    if status != 200 or not isinstance(deps, list):
        meta["stopped"] = "departments answered %s" % status
        reader.forget()
        return rows, meta
    meta["departments"] = len(deps)
    seen, todo = set(), []
    for d in deps:
        oid = d.get("orgEntityId") if isinstance(d, dict) else None
        if oid is None:
            continue
        st, listed = reader.get_json(PROGRAMS + "?department=%s&latest=true" % urllib.parse.quote(str(oid), safe=""))
        if st != 200 or not isinstance(listed, list):
            meta["departments_unread"] += 1
            continue
        for p in listed:
            if not isinstance(p, dict) or not p.get("uuid") or p["uuid"] in seen:
                continue
            seen.add(p["uuid"])
            meta["listed"] += 1
            if p.get("deactivated"):
                meta["deactivated"] += 1
                continue
            if not title or re.search(title, L.clean(p.get("name")) or "", re.I):
                todo.append(p["uuid"])
    log("%s: %d departments, %d programs listed, %d to read" % (tenant, len(deps), meta["listed"], len(todo)), flush=True)
    for uuid in todo[:limit] if limit else todo:
        path = PROGRAMS + "/" + urllib.parse.quote(str(uuid), safe="")
        st, program = reader.get_json(path)
        if st == 200 and isinstance(program, dict):
            rows.append(row_of(program, tenant, L.GUEST_API + path + "?tenant=" + host))
            meta["read"] += 1
        else:
            meta["unread"] += 1
        if (meta["read"] + meta["unread"]) % 50 == 0:
            log("%s: %d read, %d unread" % (tenant, meta["read"], meta["unread"]), flush=True)
            if save:
                save(rows, meta)
    reader.forget()
    meta["complete"] = not (limit or title or meta["unread"] or meta["departments_unread"])
    return rows, meta


def document(rows: list[dict], meta: dict, slug: str, college: str, when: str) -> dict:
    rows = sorted(rows, key=lambda r: (r["control_number"] or "~", r["title"] or "", r["key"] or ""))
    return {"_readme": "Program outcomes as %s's public eLumen view gives them, read by kb/_elumen_guest_programs.py. One "
                       "row a program, whether or not it holds outcomes. No staff name is kept." % college,
            "college": college, "slug": slug, "road": L.SYSTEM_GUEST, "source": "https://%s.elumenapp.com/public/" % meta["tenant"],
            "read_date": when, "walk": meta,
            "counts": {"programs": len(rows), "with_outcomes": sum(1 for r in rows if r["outcomes"]),
                       "with_control_number": sum(1 for r in rows if r["control_number"]),
                       "outcomes": sum(len(r["outcomes"]) for r in rows)},
            "programs": rows}


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--tenant", required=True, choices=sorted(TENANTS))
    ap.add_argument("--out", help="the file to write (default kb/program_outcomes_printed/<slug>_public_view.json)")
    ap.add_argument("--limit", type=int, help="read this many programs only; the file says it is not complete")
    ap.add_argument("--title", metavar="REGEX", help="read only the programs listed under a name this finds")
    ap.add_argument("--delay", type=int, default=L.GUEST_DELAY_MS, help="milliseconds between calls, never under 1000")
    a = ap.parse_args(argv)
    slug = TENANTS[a.tenant]
    college = L.record_college(slug)
    out = a.out or os.path.join(PRINTED, slug + "_public_view.json")
    when = datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d")
    os.makedirs(os.path.dirname(out), exist_ok=True)

    def save(rows, meta):
        with open(out, "w", encoding="utf-8") as fh:
            fh.write(json.dumps(document(rows, meta, slug, college, when), ensure_ascii=False, indent=1) + "\n")

    rows, meta = read_tenant(ProgramReader(a.delay), a.tenant, limit=a.limit, save=save, title=a.title)
    if meta["stopped"]:
        print("%s: stopped, %s; nothing written" % (a.tenant, meta["stopped"]))
        return 1
    save(rows, meta)
    doc = document(rows, meta, slug, college, when)
    print("%s: %s" % (a.tenant, json.dumps({**doc["counts"], **{k: meta[k] for k in ("listed", "deactivated", "unread",
                                                                                    "departments_unread", "complete")}})))
    print("wrote %s" % out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
