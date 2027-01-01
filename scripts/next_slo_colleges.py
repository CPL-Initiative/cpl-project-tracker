#!/usr/bin/env python3
"""next_slo_colleges.py: which college's course SLOs the nightly read takes next.

Sam, 2026-11-01, in chat: "yes to SLO hints and the nightly harvest" (cpl_memory
sam-slo-hints-and-nightly-harvest-2026-11-01): read course SLOs nightly as a CPL queue
step, the colleges that articulate the most exhibits first. Step 11 of
docs/reference/scheduled_sessions.md runs this script and does what it prints.

It reads committed files only, so it runs offline in a session:

  kb/exhibits_adoption.json            articulations: a college's count is the canonical
                                       credentials whose `a` names it
  kb/program_requirements_college/     each college's slug, catalog host and loaded records
                                       (the read takes its course codes from the records)
  kb/course_outline_census/            each college's row from the newest census that holds
                                       one: its outline system, access and what one outline
                                       printed
  kb/course_outline_index/index_*.json curriQunet course indexes, by host
  kb/course_outcomes/                  filed reads and trials; queue.json, the verdicts the
                                       nightly step records (a host that prints none)
  kb/receipts/course_outcomes_*.json   loads: a college a receipt names has rows loaded
  kb/status/commons_data.json          the live counts: SLO courses on Active programs of the
                                       courses on Active programs, misfiled rows left out, on
                                       kb/course_key.py's key (the "live" block)
  kb/course_outcomes/*_recall.json     a page census whose every page prints no SLO heading
                                       (SDCCE's): the outline prints none

LOADED OUTRANKS A NOTE (S761; Sam, 2026-12-01: "Load, don't hold"). A load receipt means done
only when the live Active-program gap is 0, or the census says the outline prints no SLOs
(slo_standing(), which kb/_cor_still_needed.py imports for its "Nothing needed for SLOs now"
group, so the page and the scheduler share one definition). A receipt with a gap lists the
college in state gap with its gap, the gaps ranked largest first after the colleges with no
rows yet; --next still takes one college a night. A queue.json verdict holds a college only
when no read of it is filed: once a read is filed, the files outrank the note.

A REREAD THAT FOUND NOTHING NEW RANKS LOWER, AND NEVER WAITS (PR 20 of COBIx's plan, S763; Sam, 2026-12-02:
"We don't want any rules that cause sources to go silent or dormant or on hold and then forgotten"). A loaded college
with a gap keeps its nightly reread offer. reread_gains() reads each college's own rows (named_by) in its complete
reads, each read's stored summary (pages read, pages not HTTP 200) and the load receipts that name it: a course counts
once per kind (SLO, objective) on kb/course_key.py's key, and a zero read is confirmed only once a receipt loaded it.
A route recorded in kb/cor_routes.json, or a census row, dated after the newest read resets the rank. When the newest healthy reread found no (course, kind) its earlier reads lacked, the college
ranks behind the gap colleges whose last reread found something, and its row says so with the runs and counts. Three
such rereads in a row add "a source hunt is due". A read with pages not HTTP 200, no pages, or nothing parsed is a read
fault: its row says so, and it is never ranked lower. Nothing here holds a college or sets a date.

ONLY A REPORT THE HOST MARKS PUBLIC IS ASKED FOR (S881; kb/public_outline_reports.py). A curriQunet or CurricUNET host's
own list marks each report of a course public or not. Every index here passes through that rule first, so a report
marked otherwise is never offered, whatever its title. Where a college's index lists an outline report and none is
public, its row waits on the college (waits_on "college") and says so. An index filed before the rule holds the marks
of its first row alone: where no filed index of the host marks a report, the row offers a fresh index, which files
them. A run that asked for another report and found it not public never stands in for the index that lists a public one.

ONLY A COLLEGE'S OWN ROWS OF A SHARED LIST ARE ASKED FOR (S881; kb/outline_colleges.py). One host can list two colleges'
outlines and name the college on each row. The queue counts the college's own rows alone, and a list that names two
colleges apart takes a read each. Where an index does not say whose a row is, its row offers a fresh index, never a read.

THE QUEUE COUNTS A REREAD BEFORE IT OFFERS ONE (S854; hunt-courses-census-outline-verdict-withholds-reread-s852). On
an indexed host, reread_asks() counts the courses a new-only reread would ask for with the reader's own functions
(the record courses the filed index holds an outline for, less those a complete filed read already printed SLOs for).
Rereads rank by that count. On a catalog route (S855) the count is the same rule over the index the read builds from
the records (catalog_index), and a reread that would ask for nothing is not offered; a college whose SLOs an eLumen
guest read loaded (its complete reads are filed under elumen_<tenant> alone) is offered no catalog reread, since the
read would look under the catalog host's folder, find nothing held and ask for the whole catalog: its row names the
guest read and the tenant a full guest read would take. On an indexed host a reread that would ask for nothing is
not offered: the row offers a fresh index instead (prep, the night's preparation run), built with the filed index's
report, status and client, and --next prints it beside the read. The files outrank the census: a college whose own
complete read is filed under an indexed curriQunet or CurricUNET host, with SLOs for at least half the courses it
would ask for, reads from that host whatever the census verdict. Under half, the outline there prints few SLOs or
none, no reread is offered from it, and the row says the counts. Each college's own newest index on a host is used
(index_for), since one host can hold several colleges' indexes.

A REREAD OF OUTLINES ALREADY OPENED RANKS LOWER (S880). When every course a reread would ask for has an outline that a
complete read opened (HTTP 200) after the index was filed, and that outline printed no SLO for the college, the reread
keeps its offer and ranks behind the colleges with an outline nobody has opened; its row says the counts and the runs.
San Diego City led the queue this way on 2026-12-29: 284 courses to ask for, all 284 opened by the read of November 14,
each printing SLOs for the district's other colleges or for none. A newer index starts the count again.

A PAGE TODAY'S PARSER OPENED AND FOUND NOTHING ON IS NOT ASKED AGAIN FOR 30 DAYS (S882n). The read's own rule
(opened_with_nothing in kb/_course_outcomes_read.py, counted here through new_only): a course whose newest complete read
answered HTTP 200 or 404, by the parser as it stands, within SETTLED_DAYS, leaves the reread's list, and the row says
how many and by which run. Foothill's reread of 2026-12-31 asked 126 pages to find 4 with outcomes; the other 122 were
94 pages that print objectives alone and 28 that answer 404. A parser change, a failed page or the 30 days reopen it.

ONE SAMPLED PAGE NEVER CLOSES A HOST (S881; hunt-courses-census-outline-verdict-withholds-reread-s852). The weekly
census opens one outline of a curriQunet or CurricUNET host. Where that page printed no SLO heading, every loaded college
there read "no reread to offer": Fresno City, Chaffey, Evergreen Valley, Madera and Imperial Valley, 524 courses, on the
word of one page each, often the first record in the system. A loaded college with courses left now gets a new host's
steps instead (sampled_steps): the index of its outlines, a 12-page trial where no read of its own came from that host,
then the new-only reread where the trial parsed SLOs. A trial that parsed few leaves the census's verdict standing, and
the row says both. A college's own read counts for the host it asked (own_index_host), so an outside reader's folder
counts too (grok_evergreen_valley, read from evc.curriqunet.com).

A READ OF A FILED INDEX NAMES EVERY COLLEGE THE INDEX LISTS (S881). One index can hold several colleges' outlines:
Peralta's four on lan.curriqunet.com; San Diego City, Mesa and Miramar; Riverside City, Moreno Valley and Norco. The
queue printed the row's own college alone. At Peralta's host the reader refused that line, since its recall file counts
the four together. At the other two a read of one college files a second set of colleges in the host's folder, and every
later load there must name its colleges. The slugs line now comes from the index (index_slugs), and the parts count the
courses of all its colleges. A row's own count and rank stay its college's, and --skip passes over every college the same
run names. Colleges indexed apart on one host (Saddleback and Irvine Valley, Santa Ana and Santiago Canyon) keep a read
each.

Each college gets one state, in this order: done, gap (loaded, Active courses left), a verdict
from queue.json (no read filed), load (a complete read is filed and not loaded), reading (part
of a read is filed), reindex, read, trial, index, or skip with the census's reason. The read
is pages only: no model call, no cost beyond a runner's minutes.

Usage, from the repo root:
  python3 scripts/next_slo_colleges.py            the queue, most articulations first
  python3 scripts/next_slo_colleges.py --next     the next college and its trigger file
  python3 scripts/next_slo_colleges.py --college SLUG   one college's state and trigger file
  python3 scripts/next_slo_colleges.py --next --skip a,b   pass over colleges with an open claude/slo- PR
  python3 scripts/next_slo_colleges.py --all      every college with its state and reason
  python3 scripts/next_slo_colleges.py --json     the same, as JSON
"""
from __future__ import annotations

import argparse
import functools
import glob
import importlib.util
import json
import math
import os
import re
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KB = os.path.join(ROOT, "kb")
PAGES_PER_PART = 400        # a slice of about 40 minutes at the census's 3 s between loads
TRIAL_PAGES = 12
ACTIONS = ("load", "reading", "reindex", "read", "trial", "index", "gap")
VERDICTS = {"none", "held", "parser"}
HUNT_AFTER = 3              # rereads in a row that found nothing new before the row asks for a source hunt
CCCD = "catalog.cccd.edu"


_spec = importlib.util.spec_from_file_location("public_outline_reports", os.path.join(KB, "public_outline_reports.py"))
PUBLIC = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(PUBLIC)
_spec = importlib.util.spec_from_file_location("outline_colleges", os.path.join(KB, "outline_colleges.py"))
WHOSE = importlib.util.module_from_spec(_spec)      # whose outline a row of a shared list is (S881)
_spec.loader.exec_module(WHOSE)


def _json(path):
    with open(path) as f:
        return json.load(f)


def _record_codes(root=KB):
    """The read's own record_codes (one copy), pointed at root's harvest folders."""
    spec = importlib.util.spec_from_file_location("course_outline_index", os.path.join(KB, "_course_outline_index.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.HERE = root
    return mod.record_codes


def _run_of(path):
    m = re.search(r"_(\d+)\.json$", path)
    return int(m.group(1)) if m else 0


def articulations(root=KB):
    """College name -> the canonical credentials it has articulated."""
    d = _json(os.path.join(root, "exhibits_adoption.json"))
    names = d["colleges"]
    out = {n: 0 for n in names}
    for cred in d["credentials"].values():
        for i in cred.get("a") or {}:
            out[names[int(i)]] += 1
    return out


def colleges(root=KB):
    """College name -> its harvest folder: slug, catalog host, eLumen catalog."""
    out = {}
    for cap_path in sorted(glob.glob(os.path.join(root, "program_requirements_college", "*", "capture.json"))):
        slug = os.path.basename(os.path.dirname(cap_path))
        cap = _json(cap_path)
        host = urllib.parse.urlparse(cap.get("catalog_url") or "").netloc
        out[cap.get("college") or slug] = {"slug": slug, "catalog_host": host,
                                          "elumen": (cap.get("elumen") or {}).get("catalog")}
    return out


def census(root=KB):
    """College name -> its row in the newest census file that holds one, and the newest file.

    A recheck census covers a few colleges (S683's had 6 of 118), so a later file replaces only
    the rows it holds; a college it leaves out keeps its row from the earlier census. Reading the
    newest file alone dropped every other college to "the census has no row for it" (S685)."""
    paths = sorted(glob.glob(os.path.join(root, "course_outline_census", "census_*.json")), key=_run_of)
    if not paths:
        return {}, None
    rows = {}
    for path in paths:
        rows.update({r["college"]: r for r in _json(path)["rows"]})
    # A stored row whose SLO snippet is an Objectives heading and its lead-in printed no SLOs (S770: Butte's
    # report 213). The flag reads false; the outline verdict, and so the read route for objectives, stands.
    lead_in = _census_mod().objectives_lead_in
    for r in rows.values():
        if r.get("cor_prints_slos") and lead_in(r.get("cor_slo")):
            rows[r["college"]] = dict(r, cor_prints_slos=False, slo_check="objectives_heading")
    return rows, os.path.relpath(paths[-1], os.path.dirname(root))


def _census_mod():
    spec = importlib.util.spec_from_file_location("course_outline_census_nsc", os.path.join(os.path.dirname(os.path.dirname(os.path.realpath(__file__))), "kb", "_course_outline_census.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# One row that another college's read files here, right or wrong, is no load of this college (S847n), so this list keeps
# tenant_college_differs where the live counts dropped it (S881, kb/loaded_outranks_notes.py): it judges a receipt.
NO_LOAD_FLAGS = ("tenant_college_differs", "control_number_conflict")


def _misfiled(receipt, root=KB):
    """(college, course code) pairs a receipt's reads flag as no load. A read files a course under another college
    when the course's control number belongs there; the row loads, kept and flagged, and is no load of that college
    (S847n: Glendale's read filed one course each under Diablo Valley, East Los Angeles and Pasadena City, and
    Pasadena City, which has no source, read as loaded). A read file that is not on disk names none."""
    out = set()
    for rel in receipt.get("reads") or []:
        parts = str(rel).split("/")   # a receipt names its reads from the repo root: kb/course_outcomes/<host>/<file>
        path = os.path.join(root, *(parts[1:] if parts[0] == "kb" else parts))
        if not os.path.exists(path):
            continue
        for row in _json(path).get("rows") or []:
            if set(row.get("flags") or ()) & set(NO_LOAD_FLAGS):
                out.add((row.get("college"), row.get("code")))
    return out


def loaded(root=KB):
    """College names a load receipt inserted, and the host folders a load proved. A college a receipt names for
    misfiled rows alone is not named: the reads are opened only for a receipt that names more than one college."""
    names, hosts = set(), set()
    for path in glob.glob(os.path.join(root, "receipts", "course_outcomes_*.json")):
        r = _json(path)
        keys = r.get("inserted_keys") or []
        if len({k.get("college") for k in keys if k.get("college")}) > 1:
            bad = _misfiled(r, root)
            keys_named = [k for k in keys if (k.get("college"), k.get("course_code")) not in bad]
        else:
            keys_named = keys
        names |= {k.get("college") for k in keys_named if k.get("college")}
        if keys:
            hosts.add(r.get("host"))
    return names, hosts


def never_load(root=KB):
    """Run id -> why, for each filed read queue.json says never loads (a read whose filed rows a reader fix cannot
    reach: a full read files no pages, so it cannot be reparsed)."""
    path = os.path.join(root, "course_outcomes", "queue.json")
    return (_json(path).get("never_load") or {}) if os.path.exists(path) else {}


def read_host(d):
    """The host a filed read or trial asked, from its own head ("https://evc.curriqunet.com/"); "" where it names none."""
    return urllib.parse.urlparse(str(d.get("host") or "")).netloc.lower()


def filed(root=KB):
    """Reads (by slug: run -> parts) and trials (by slug: newest trial) filed under kb/course_outcomes/. A full read
    queue.json's never_load names is passed over, so the queue never names it for a load (S689: Feather River's read
    44535960153 filed the "Learning Outcomes" header as 336 SLOs and no page to reparse)."""
    reads, trials = {}, {}
    void = {str(k) for k in never_load(root)}
    for path in glob.glob(os.path.join(root, "course_outcomes", "*", "read*.json")):
        d = _json(path)
        slugs = [s for s in str(d.get("slugs") or "").split(",") if s]
        if os.path.basename(os.path.dirname(path)).startswith("trial_"):
            for s in slugs:
                if s not in trials or int(d.get("run") or 0) > int(trials[s].get("run") or 0):
                    trials[s] = {k: d.get(k) for k in ("run", "index", "summary", "complete", "wanted", "at")}
                    trials[s]["rows"] = [{"status": r.get("status"), "shape": r.get("shape")} for r in d.get("rows") or []]
                    trials[s]["host"] = read_host(d)
            continue
        if str(d.get("run")) in void:
            continue
        for s in slugs:
            run = reads.setdefault(s, {}).setdefault(str(d.get("run")), {"of": d.get("of"), "complete": set(), "host": read_host(d),
                                                                           "folder": os.path.basename(os.path.dirname(path))})
            if d.get("complete"):
                run["complete"].add(d.get("part"))
    return reads, trials


def _course_key_mod():
    spec = importlib.util.spec_from_file_location("course_key", os.path.join(KB, "course_key.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _loader(root=KB):
    """kb/_course_outcomes_load.py with its folders pointed at root: one copy of the rows a filed read loads, of the
    rows a load has posted, and of the group each college's SLOs carry on a district's outlines."""
    spec = importlib.util.spec_from_file_location("course_outcomes_load_nsc", os.path.join(KB, "_course_outcomes_load.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.OUT_DIR = os.path.join(root, "course_outcomes")
    mod.RECEIPTS = os.path.join(root, "receipts")
    mod.RECORDS = os.path.join(root, "program_requirements_college")
    return mod


def held_back(root=KB):
    """College name -> {host, run, load, courses}: the courses whose SLOs stand in a filed read that a load took for its
    objectives alone, and that no load has posted since (S880: 400 courses at San Diego City, Mesa, Miramar and Las
    Positas, for six weeks). Their load needs no page read, so the queue offers it before any reread."""
    out = {}
    for r in _loader(root).held_back_never_posted("slo"):
        c = out.setdefault(r["college"], {"host": r["host"], "run": r["read_run"], "load": r["load_run"], "courses": []})
        c["courses"].append(r["course_code"])
    return out


def reread_gains(root=KB):
    """Slug -> what its complete reads found, newest last: {reads: [{run, at, pages, not_200, found, new}], zero_streak,
    fault}. found counts the (course key, kind) pairs the slug's own rows (named_by, or every row when a read names no
    college per row) printed SLOs or objectives for; new counts those no earlier complete read of the slug printed.
    pages and not_200 come from each part's stored summary. zero_streak counts the newest healthy rereads in a row that
    found nothing new; fault names what is wrong with the newest read, or None. Read from the filed reads, never from a
    list kept here; trials and queue.json's never_load runs are left out."""
    ck = _course_key_mod()
    void = {str(k) for k in never_load(root)}
    runs = {}
    for path in glob.glob(os.path.join(root, "course_outcomes", "*", "read_*.json")):
        if os.path.basename(os.path.dirname(path)).startswith("trial_"):
            continue
        d = _json(path)
        run = str(d.get("run"))
        if run in void:
            continue
        r = runs.setdefault(run, {"slugs": set(), "rows": [], "at": d.get("at") or "", "of": d.get("of"), "done": set(),
                                  "pages": 0, "not_200": 0, "host": os.path.basename(os.path.dirname(path))})
        r["slugs"].update(x.strip() for x in str(d.get("slugs") or "").split(",") if x.strip())
        if d.get("at") and (not r["at"] or d["at"] < r["at"]):
            r["at"] = d["at"]
        if d.get("complete"):
            r["done"].add(d.get("part"))
        sm = d.get("summary") or {}
        r["pages"] += int(sm.get("read") or 0)
        r["not_200"] += int(sm.get("status_not_200") or 0)
        r["rows"].extend(d.get("rows") or [])
    loads = {}
    for path in glob.glob(os.path.join(root, "receipts", "course_outcomes_*.json")):
        rc = _json(path)
        for rp in rc.get("reads") or []:
            m = re.search(r"read_(\d+)_p", str(rp))
            if m:
                loads.setdefault(m.group(1), []).append({k: rc.get(k) for k in ("load_run", "posted", "inserted", "kept", "skipped")})
    by_slug = {}
    for run, r in runs.items():
        if r["of"] and len(r["done"]) == r["of"]:
            for s in r["slugs"]:
                by_slug.setdefault(s, []).append((r["at"], run))
    out, loader = {}, _loader(root)
    for s, lst in by_slug.items():
        lst.sort()
        mine = {}
        for _at, run in lst:
            mine[run] = [row for row in runs[run]["rows"]
                         if not row.get("named_by") or s in (row.get("named_by") or [])]
        keyer = ck.Keyer({ck.raw_key(row.get("code")) for rows in mine.values() for row in rows})
        seen, reads = set(), []
        for at, run in lst:
            found = set()
            title = loader.group_titles(runs[run]["host"], [s]).get(s)   # the college's own group on a district outline
            for row in mine[run]:
                k = keyer.key(ck.raw_key(row.get("code")))
                if not k:
                    continue
                if row.get("outcomes") or any(g.get("outcomes") and (g.get("group") or None) in (None, title)
                                              for g in row.get("groups") or []):
                    found.add((k, "slo"))
                if row.get("objectives"):
                    found.add((k, "objective"))
            new = found - seen
            seen |= found
            reads.append({"run": run, "at": at, "pages": runs[run]["pages"], "not_200": runs[run]["not_200"],
                          "found": len(found), "new": len(new), "loads": loads.get(run) or []})
        newest = reads[-1]
        fault = ("%d pages not HTTP 200" % newest["not_200"] if newest["not_200"]
                 else "no pages read" if not newest["pages"]
                 else "no SLO or objective parsed from %d pages" % newest["pages"] if not newest["found"] else None)
        streak = 0
        for x in reversed(reads[1:]):
            # A zero read is confirmed only when a load receipt names the read (COBIx on #4072: the receipts' counts).
            if x["new"] or x["not_200"] or not x["pages"] or not x["found"] or not x["loads"]:
                break
            streak += 1
        out[s] = {"reads": reads, "zero_streak": streak, "fault": fault}
    return out


def changed_since(root=KB):
    """College name -> the newest date (YYYY-MM-DD) a person recorded a route for it in kb/cor_routes.json, or a census
    file holding its row was written. A date after a college's newest read resets its rank (COBIx on #4072). It reads
    every dated entry, templated or not, so it reads the file itself; kb/cor_route_templates.py reads only templates."""
    out = {}

    def bump(name, day):
        if name and day and day > out.get(name, ""):
            out[name] = day
    path = os.path.join(root, "cor_routes.json")
    if os.path.exists(path):
        for g in _json(path).get("groups") or []:
            for c in g.get("colleges") or []:
                bump(c.get("college"), str(c.get("on") or "")[:10])
    for p in glob.glob(os.path.join(root, "course_outline_census", "census_*.json")):
        d = _json(p)
        for r in d.get("rows") or []:
            bump(r.get("college"), str(d.get("at") or "")[:10])
    return out


def reread_note(g, changed=None):
    """(rank_lower, hunt, words) for a gap college with a reread to offer, from reread_gains(); None when nothing to say.
    changed: the date a newer route or census row was recorded for the college (changed_since()), which resets it."""
    if not g:
        return None
    n = g["reads"][-1]
    if g["fault"]:
        return False, False, "its newest read (run %s) shows a read fault, %s: look at the read; it is not ranked lower" % (
            n["run"], g["fault"])
    if not g["zero_streak"]:
        return None
    if changed and changed > (n["at"] or "")[:10]:
        return False, False, ("a route or census row recorded %s, after its newest read (run %s), resets its rank"
                              % (changed, n["run"]))
    z = g["zero_streak"]
    ld = n["loads"][-1]
    words = ("its last %s found nothing new (newest run %s, %s: SLOs or objectives on %d of its course kinds, all in "
             "earlier reads; load %s kept %s rows, inserted %s); it ranks behind the colleges whose last reread found "
             "something" % ("reread" if z == 1 else "%d rereads" % z, n["run"], (n["at"] or "undated")[:10], n["found"],
                            ld.get("load_run"), ld.get("kept"), ld.get("inserted")))
    if z >= HUNT_AFTER:
        words += "; a source hunt is due (%d rereads in a row found nothing new)" % z
    return True, z >= HUNT_AFTER, words


def indexes(root=KB):
    """curriQunet host -> its newest index file (path, coverage, report titles), and under "by_slug" each college's
    newest index on that host. One host can hold several colleges' indexes, each built with its own client and report
    (saddleback.curriqunet.com: Saddleback's and Irvine Valley's; sac.curriqunet.com: Santa Ana's and Santiago
    Canyon's), so the host's newest file alone hid the colleges it does not name (S854). Each entry keeps what a fresh
    index of it needs: the report pattern, the status words and the client it was built with. Each entry counts its
    course codes by what the host lets anyone read (PUBLIC.standing: public, not_public, no_mark), and an index that
    asked for a report the host marks not public never replaces one that lists a public report. slugs: the line a read or a
    trial of it carries (index_slugs); in by_slug, for the colleges one read serves with that one: a list that names two
    colleges apart takes a read each (WHOSE). whose: {slug: why the index does not say which outlines are its own}."""
    out, filed = {}, {}
    paths = sorted(glob.glob(os.path.join(root, "course_outline_index", "index_*.json")), key=_run_of)
    docs = [(path, _json(path)) for path in paths]
    for _path, d in docs:
        filed.setdefault(PUBLIC.host_of(d), []).append(d)
    for path, d in docs:
        host = urllib.parse.urlparse(d.get("url") or "").netloc
        one = {"path": os.path.relpath(path, os.path.dirname(root)), "coverage": d.get("coverage") or {},
               "report_titles": d.get("report_titles") or [],
               "wanted_with_outline": d.get("wanted_with_outline"), "run": str(d.get("run") or _run_of(path)),
               "at": d.get("at") or "", "report_title": d.get("report_title"), "status": d.get("status_keep"),
               "client": d.get("client"), "marks": PUBLIC.marks_of(d), "slugs": index_slugs(host, d.get("coverage") or {}),
               "whose": {s: why for s in d.get("coverage") or {} for why in [WHOSE.why_not(d, [s], filed[PUBLIC.host_of(d)])] if why},
               **PUBLIC.standing(PUBLIC.public_only(d, filed[PUBLIC.host_of(d)]))}
        by_slug = dict((out.get(host) or {}).get("by_slug") or {})
        for s in one["coverage"]:
            if one["not_public"] and not one["public"] and (by_slug.get(s) or {}).get("public"):
                continue
            by_slug[s] = dict(one, slugs=index_slugs(host, [t for t in one["coverage"] if t == s or not WHOSE.why_not(
                d, [s, t], filed[PUBLIC.host_of(d)])]))
        out[host] = dict(one, by_slug=by_slug)
    return out


@functools.lru_cache(maxsize=1)
def _recall_path():
    """The reader's own table of the recall file that opens a host's full read, read once a run."""
    return _reader().recall_path


def index_slugs(host, listed):
    """The slugs= line of a read or a trial that serves these colleges of an index: all of them in one read. Where the
    host's recall file counts them, its own line: the reader's gate compares the two lines as written and refuses any
    other, and the recall file's trial must name the same colleges (S881: a read of Laney alone)."""
    line = ",".join(listed)
    path = _recall_path()(host, line)
    counted = str(_json(path).get("slugs") or "") if path and os.path.exists(path) else ""
    return counted if set(listed) <= set(counted.split(",")) else line


def index_for(idx, host, slug):
    """The newest filed index on host that names slug, or None."""
    return ((idx.get(host) or {}).get("by_slug") or {}).get(slug)


def own_index_host(slug, runs, idx):
    """The curriQunet or CurricUNET host whose filed index names slug and which a complete filed read of slug asked, or
    None: the host its own read came from, whatever the census says of it. A read counts by the host its head names, or by
    its folder's name (S881: Evergreen Valley's read of evc.curriqunet.com is filed under grok_evergreen_valley)."""
    whole = [r for r in (runs or {}).values() if r["of"] and len(r["complete"]) >= r["of"]]
    folders, hosts = {r["folder"] for r in whole}, {r.get("host") for r in whole}
    for host in sorted(idx):
        if (host.endswith(".curriqunet.com") or host.endswith(".curricunet.com")) and index_for(idx, host, slug) \
                and (host.split(".")[0].lower() in folders or host.lower() in hosts):
            return host
    return None


def sampled_host(row):
    """The public curriQunet or CurricUNET host where the census opened one outline and saw no SLO heading on it, or
    None. One page does not say what a college's other outlines print, so it never closes the host (sampled_steps)."""
    host = urllib.parse.urlparse((row or {}).get("cor_url") or "").netloc.lower()
    public = (row or {}).get("cor_access") == "public" and (row or {}).get("cor_outline") == "outline"
    return host if public and (host.endswith(".curriqunet.com") or host.endswith(".curricunet.com")) else None


def sampled_steps(row, slug, host, have, trial, census_says, asks):
    """The next step of a loaded college with courses left, on a host where the census sampled one page and no read of
    its own is filed: the index, then a trial, then the new-only reread. Edits the row. have: the host's index that names
    it, or None; trial: its newest trial of that host, or None."""
    def offer(step, lines, **more):
        row.update(trigger=lines, census_set_aside=census_says, **more)
        row["why"] += "; " + step
    if not have:
        offer("an index of its outlines at %s first (the preparation run), then the reread: %s, and one page does not say "
              "what the others print" % (host, census_says), trigger("index", slug, 0, host=host), prep=True)
        return
    if not trial:
        offer("a trial of %d pages first (the preparation run), then the reread: no filed read of the college asked %s, "
              "and %s on the one page it opened" % (TRIAL_PAGES, host, census_says),
              trigger("trial", slug, row["courses"], index=have, trial=True), prep=True)
        return
    verdict, hits, pages = trial_verdict(trial)
    found = "trial %s parsed SLOs on %d of the %d pages that answered, %d asked" % (
        trial.get("run"), hits, pages, len(trial.get("rows") or []))
    a = asks(slug, have["path"]) if verdict == "pass" else None
    if a and a["asks"]:
        lines, shared = index_reread(slug, have, asks)
        offer("a new-only reread asks for %d courses (%s, so the trial outranks the census here)%s" % (a["asks"], found, shared),
              lines, asks=a["asks"])
    elif a:
        row["why"] += "; no reread to offer: a new-only reread would ask for 0 courses (%s)" % found
    else:
        row["why"] += "; no reread to offer: %s; %s" % (found, census_says)


def index_reread(slug, have, asks):
    """(the trigger of a new-only reread of a filed index, its words for the row): for every college one read of it
    serves, in parts for the courses of them all. No words where it serves one college."""
    whole, n = asks(have["slugs"], have["path"])["asks"], have["slugs"].count(",") + 1
    return (trigger("read", slug, whole, index=have, new_only=True),
            "; the read serves the %d colleges of that index and asks for %d courses in all" % (n, whole) if n > 1 else "")


def _reader(root=KB):
    """The read's own module, its records pointed at root: one copy of wanted_courses, filed_with_outcomes and
    new_only, so the queue counts a reread's courses the way the read will ask for them."""
    spec = importlib.util.spec_from_file_location("course_outcomes_read", os.path.join(KB, "_course_outcomes_read.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.index_mod.HERE = root
    # catalog_index reads each capture and the recorded routes: both from root, as the queue reads them.
    mod.HERE = root
    templates = mod.routes_mod.templates
    mod.routes_mod.templates = lambda path=os.path.join(root, "cor_routes.json"): templates(path)
    loader = _loader(root)
    mod.college_groups, mod._loader = loader.group_titles, lambda: loader     # its receipts from root too (both_loaded)
    return mod


def aside_words(a):
    """The words for the courses a new-only reread leaves out because their newest read found nothing ("" for none)."""
    if not a.get("aside"):
        return ""
    return ("; %d more are not asked again for now: a read by today's parser opened each page and found no outcome for "
            "the college, or no page (%s)" % (a["aside"], ", ".join("run %s: %d" % x for x in sorted(a["aside_runs"].items()))))


def opened_since(root, folder, slugs, since, void):
    """{outline address: run} of the outlines a complete read of one of these colleges, filed under the host's folder after
    `since` (the filed index's own date), opened with HTTP 200."""
    out = {}
    for path in sorted(glob.glob(os.path.join(root, "course_outcomes", folder, "read_*.json"))):
        d = _json(path)
        named = {x.strip() for x in str(d.get("slugs") or "").split(",")}
        if d.get("complete") and named & set(slugs) and str(d.get("run")) not in void and since and (d.get("at") or "") > since:
            out.update({r["report"]: str(d["run"]) for r in d.get("rows") or [] if r.get("status") == 200 and r.get("report")})
    return out


def reread_asks(root=KB):
    """A function (slug, index path) -> {wanted, held, asks, opened}: the courses a new-only reread of slug on that filed index
    would ask for, counted by the reader's own rule. slug is one college, or the whole slugs line of an index several
    colleges share. wanted: the courses the loaded records name that the index holds a public outline for; held: those a
    complete filed read under the host's folder already printed SLOs for; asks: the rest. A reread that asks 0 reads
    nothing (S854: Palomar led the queue with 0 to ask, the night after read 50750366432 took its last 10), so the queue
    offers a fresh index instead. opened: {run: how many of the asks a complete read has opened since the index was
    filed}, empty on a catalog route, which has no filed index.
    unmarked and closed appear only where the public rule leaves out courses that hold no SLOs yet: unmarked, those
    whose outline report no filed index marks; closed, those whose outline report the host marks not public."""
    state, cache = {}, {}

    def host_indexes(host):
        """Every filed index of a host, read once."""
        if "filed" not in state:
            state["filed"] = {}
            for d in PUBLIC.filed_indexes(os.path.join(root, "course_outline_index")):
                state["filed"].setdefault(PUBLIC.host_of(d), []).append(d)
        return state["filed"].get(host, [])

    def asks(slug, index_rel=None):
        """index_rel None: a catalog route, counted over the index the read builds from the records (S855)."""
        if (slug, index_rel) not in cache:
            rd = state.get("rd") or state.setdefault("rd", _reader(root))
            filed_index = rd.catalog_index(slug) if index_rel is None else _json(os.path.join(os.path.dirname(root), index_rel))
            slugs, there = slug.split(","), host_indexes(PUBLIC.host_of(filed_index)) if index_rel else []
            # The rows the list names for these colleges alone, as the read takes them; none where it refuses the index.
            filed_index, whose = WHOSE.own(filed_index, slugs, there) if index_rel else (filed_index, None)
            if whose:
                filed_index = dict(filed_index, index={}, courses=[])
            index = PUBLIC.public_only(filed_index, there) if index_rel else filed_index
            courses = rd.wanted_courses(index, slugs)
            folder, void = index.get("host") or rd.host_slug(index["url"]), {str(k) for k in never_load(root)}
            have = rd.held_outcomes(os.path.join(root, "course_outcomes"), folder, index.get("url") or "", slugs, void)
            # The read's own rule, with the read's own second list: the courses its newest read opened and found
            # nothing for (opened_with_nothing), which a new-only reread leaves out.
            aside = rd.opened_with_nothing(os.path.join(root, "course_outcomes", folder),
                                           rd.parser_fingerprint(index.get("url") or ""), void=void,
                                           only=rd.page_slugs(index.get("url") or "", slugs))
            loaded = rd.both_loaded(slugs)        # SLOs and objectives both loaded, from whatever page (S881)
            left, n = rd.new_only(courses, have, aside, loaded)
            seen = opened_since(root, folder, slugs, index.get("at"), void) if index_rel else {}
            opened = {}
            for c in left:
                if c["report"] in seen:
                    opened[seen[c["report"]]] = opened.get(seen[c["report"]], 0) + 1
            cache[(slug, index_rel)] = {"wanted": n["wanted_all"], "held": n["already_read"], "asks": n["asked"],
                                        "folder": folder, "opened": opened, "aside": n["opened_with_nothing"],
                                        "aside_runs": n["opened_runs"]}
            if index is not filed_index:
                # The courses the public rule leaves out, less those that hold SLOs already.
                why = {x["code"]: x["why"] for x in rd.not_public_unread(index, slugs) + rd.state_listed(index, slugs)[1]}
                listed = rd.wanted_courses(filed_index, slugs)
                for name, words in (("closed", PUBLIC.WHYS[0]), ("unmarked", PUBLIC.WHYS[1])):
                    short = len(rd.new_only([c for c in listed if why.get(c["code"]) == words], have, aside, loaded)[0])
                    if short:
                        cache[(slug, index_rel)][name] = short
        return cache[(slug, index_rel)]
    return asks


GUEST_FOLDER = "elumen_"    # kb/_laccd_elumen_read.py files a tenant's guest read under kb/course_outcomes/elumen_<tenant>


def guest_read(runs):
    """(run, folder) of the newest complete read when every complete filed read of a college sits under an eLumen
    guest folder, else None: its SLOs came by the guest road, and the catalog read holds none of them."""
    whole = {run: r for run, r in (runs or {}).items() if r["of"] and len(r["complete"]) >= r["of"]}
    if not whole or not all(r["folder"].startswith(GUEST_FOLDER) for r in whole.values()):
        return None
    run = max(whole, key=lambda k: (int(k) if k.isdigit() else -1, k))
    return run, whole[run]["folder"]


def live_counts(root=KB):
    """Harvest slug -> the college's live counts (kb/status/commons_data.json's "live" block), and the read time."""
    path = os.path.join(root, "status", "commons_data.json")
    if not os.path.exists(path):
        return {}, None
    d = _json(path)
    live = d.get("live") or {}
    lc = live.get("colleges") or {}
    out = {}
    for c in d.get("colleges") or []:
        if c.get("slug") and str(c.get("id")) in lc:
            out[c["slug"]] = lc[str(c["id"])]
    return out, live.get("read_at")


def prints_no_slos(root=KB):
    """Slug -> the page census (kb/course_outcomes/*_recall.json) whose every page prints no SLO: the outline prints
    none (SDCCE: none of 12 pages prints an SLO heading). Read from the census, never a list kept here."""
    out = {}
    for path in sorted(glob.glob(os.path.join(root, "course_outcomes", "*_recall.json"))):
        d = _json(path)
        pages = [v for v in (d.get("pages") or {}).values() if isinstance(v, dict)]
        if pages and all(v.get("slo") == 0 for v in pages):
            for s in str(d.get("slugs") or "").split(","):
                if s.strip():
                    out[s.strip()] = os.path.relpath(path, os.path.dirname(root))
    return out


def slo_standing(lv, prints_none=None):
    """One college's SLO standing from its live counts block: have (SLO courses on Active programs), of (courses on
    Active programs), gap, objectives, prints_none (the census file, or None) and done: the gap is 0, or the outline
    prints no SLOs. None when the block holds no count. The scheduler and the COR still needed page share this."""
    pc, oc = (lv or {}).get("program_courses") or {}, (lv or {}).get("outcomes") or {}
    of, have = pc.get("active_courses"), oc.get("slo_courses_on_active")
    if of is None or have is None:
        return None
    gap = max(0, of - have)
    return {"have": have, "of": of, "gap": gap, "objectives": oc.get("objective_courses_on_active") or 0,
            "prints_none": prints_none, "done": gap == 0 or bool(prints_none)}


def ledger(root=KB):
    path = os.path.join(root, "course_outcomes", "queue.json")
    return (_json(path).get("colleges") or {}) if os.path.exists(path) else {}


def trial_verdict(trial):
    """pass: half or more of the pages that answered print outcomes the reader parsed;
    none: no page did; partial: some did (read the filed pages before the full read)."""
    rows = [r for r in trial.get("rows") or [] if r.get("status") == 200]
    hits = sum(1 for r in rows if r.get("shape") in ("list", "paragraph", "groups"))
    if not rows or not hits:
        return "none", hits, len(rows)
    return ("pass" if hits * 2 >= len(rows) else "partial"), hits, len(rows)


def recorded_routes(root=KB):
    """College name -> the route a person recorded in kb/cor_routes.json that addresses each course by code
    (kb/cor_route_templates.py, the one reader of that file's templates for this script and the read)."""
    spec = importlib.util.spec_from_file_location("cor_route_templates", os.path.join(KB, "cor_route_templates.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.templates(os.path.join(root, "cor_routes.json"))


def route_of(name, folder, cen, routes=None):
    """How the read reaches a college's course pages: ("catalog", host folder) for a catalog
    that addresses each course by code (eLumen, the Coast district, or a route a person recorded in
    kb/cor_routes.json: audit fix 2(b), Sam 2026-12-02, which outranks the census), ("index", host) for a
    curriQunet dashboard or a CurricUNET host whose search answers anonymous requests (City College
    of San Francisco's ccsf.curricunet.com, S689), else (None, the reason)."""
    host = (folder or {}).get("catalog_host") or ""
    if host == CCCD:
        return "catalog", "cccd"
    if host.endswith("elumenapp.com") and (folder or {}).get("elumen"):
        return "catalog", host.split(".")[0].lower()
    rt = (routes or {}).get(name)
    if rt:
        return "catalog", rt["folder"]
    row = cen.get(name) or {}
    system, access, outline = row.get("cor_system"), row.get("cor_access"), row.get("cor_outline")
    cq = urllib.parse.urlparse(row.get("cor_url") or "").netloc.lower()
    governet = cq.endswith(".curriqunet.com") or cq.endswith(".curricunet.com")
    if governet and access == "public" and outline in ("outline_with_slos", "list_only"):
        return "index", cq
    if not row:
        return None, "the census has no row for it"
    if system == "none_found":
        return None, "the census found no course outline system"
    if governet and outline == "outline":
        return None, "the census's %s outline printed no SLO heading" % cq
    if system == "elumen":
        return None, "its eLumen catalog is not the catalog its harvest capture names"
    if outline in ("sign_in", "refused", "unreached") or access in ("sign_in", "refused", "unreached"):
        return None, "the census recorded %s at %s" % (outline or access, cq or system)
    return None, "the read has no reader for %s (%s)" % (system, outline)


def waits_words(host, have):
    """The words of a college whose host marks no outline report public: its outlines wait on the college."""
    return ("waits on the college: %s marks no outline report public (index %s of %s: %d courses list one, none public), "
            "and a report marked otherwise is never asked for" % (
                host, have["run"], (have["at"] or "undated")[:10], have["not_public"]))


def public_words(a):
    """The words for the courses the public rule leaves out of a reread ("" for none)."""
    return "".join("; %d more %s" % (a[k], w) for k, w in (
        ("closed", "wait on the college: the host marks no outline report of theirs public"),
        ("unmarked", "list an outline report no filed index marks public, and a fresh index files the mark")) if a.get(k))


def title_pattern(title):
    """A report title as the index's report= pattern: regex characters escaped, spaces kept."""
    return re.sub(r"([.^$*+?{}\[\]\\|()])", r"\\\1", title)


def report_id(url):
    m = re.search(r"reportId=(\d+)", url or "")
    return int(m.group(1)) if m else None


def trigger(kind, slug, codes, host=None, index=None, trial=False, report=None, new_only=False, status=None, client=None,
            only=None):
    """The lines of the trigger file a session writes and pushes on its claude/ branch. new_only: the reread of a loaded
    college, which asks only for the courses no filed read holds SLOs for (the reader's --new-only); codes is then the
    courses it asks for, counted by the reader's rule (reread_asks). index: the filed index's entry for the college
    (indexes()); its read or trial names every college it serves, whichever college's row prints the line, so codes counts
    the courses of them all."""
    if kind == "index":
        lines = ["run=<today's date>", "discover=", "index=https://" + host + "/", "slugs=%s" % slug,
                 "report=%s" % (report or "")]
        # status= and client= as the filed index was built (Saddleback and Irvine Valley share one host, S691).
        lines += ["%s=%s" % (k, v) for k, v in (("status", status), ("client", client)) if v]
        return "kb/course_outline_index/.run", lines
    if kind == "load":
        # only: one kind of row, for this college alone (the SLOs an objectives load held back).
        return "kb/course_outcomes/.load", ["host=%s" % host] + (["kind=%s" % only, "slugs=%s" % slug] if only else [])
    lines = ["catalog=%s" % slug] if index is None else ["index=%s" % index["path"], "slugs=%s" % index["slugs"]]
    lines.append("trial=%d" % TRIAL_PAGES if trial else "parts=%d" % max(1, math.ceil(codes / PAGES_PER_PART)))
    if new_only and not trial:
        lines.append("new_only=1")
    return "kb/course_outcomes/.run", lines


def queue(root=KB):
    arts = articulations(root)
    folders = colleges(root)
    cen, census_file = census(root)
    done, proven = loaded(root)
    reads, trials = filed(root)
    idx = indexes(root)
    notes = ledger(root)
    record_codes = _record_codes(root)
    live, read_at = live_counts(root)
    none_printed = prints_no_slos(root)
    routes = recorded_routes(root)
    gains = reread_gains(root)
    changed = changed_since(root)
    asks = reread_asks(root)
    waiting = held_back(root)
    out = []
    for name, n in arts.items():
        folder = folders.get(name)
        slug = (folder or {}).get("slug")
        row = {"college": name, "slug": slug, "articulations": n, "state": "skip", "why": None,
               "courses": len(record_codes([slug])[slug]) if slug else 0, "trigger": None}
        out.append(row)
        if name in done:
            st = slo_standing(live.get(slug), none_printed.get(slug))
            if st is None:
                row.update(state="done", why="course_outcomes holds its rows (a load receipt names it); the live "
                           "counts hold no Active-program figure to test its gap")
            elif st["done"]:
                row.update(state="done", why=("course_outcomes holds its rows; the outline prints no SLOs (%s); "
                                              "objectives on %d of %d Active-program courses" % (st["prints_none"], st["objectives"], st["of"]))
                           if st["prints_none"] else "course_outcomes holds SLOs on all %d Active-program courses" % st["of"])
            else:
                row.update(state="gap", gap=st["gap"], have=st["have"], trigger=None,
                           why="loaded: SLOs on %d of %d Active-program courses, %d left (live count %s)"
                           % (st["have"], st["of"], st["gap"], read_at or "undated"))
                kind, where = route_of(name, folder, cen, routes) if folder and row["courses"] else (None, "no course codes")
                again = None    # why the reread ranks lower, when a read has opened every outline it would ask for
                # On an indexed host the queue counts the reread by the reader's own rule (reread_asks) before it offers
                # one. The files outrank the census (Sam, 2026-12-01: "Load, don't hold"): a college whose own complete
                # read is filed under an indexed host, with SLOs for at least half the courses it would ask for, reads
                # from that host whatever the census verdict (S852: ten colleges with SLOs loaded got no reread because
                # the census's three sampled outlines printed no SLO heading). Under half, the outline there prints few
                # SLOs or none and no reread is offered from it (Butte's report prints objectives only, Irvine Valley's
                # prints SLOs on 18 of 877 courses, the San Diego colleges' on none): the row says the counts.
                census_says = sampled = None
                if kind is None and folder and row["courses"]:
                    own = own_index_host(slug, reads.get(slug), idx)
                    # One page the census sampled never closes a host no read of its own asked (S881, sampled_steps).
                    sampled = None if own else sampled_host(cen.get(name))
                    if own or sampled:
                        census_says, kind, where = where, "index", own or sampled
                have = index_for(idx, where, slug) if kind == "index" else None
                guest = guest_read(reads.get(slug)) if kind == "catalog" else None
                if guest:
                    # Its SLOs came by the eLumen guest road. A catalog reread would look under the catalog host's
                    # folder, find none held and ask for every record course (S854: De Anza 1,346 pages against a gap
                    # of 60), and the catalog verdicts on file for these colleges read "prints none". The guest road
                    # reads a whole tenant, by dispatch (course-outcomes-read.yml, road guest).
                    row["guest"] = guest[1][len(GUEST_FOLDER):]
                    v = notes.get(slug) or {}
                    row["why"] += ("; no reread to offer: its SLOs came from the eLumen guest read %s (kb/course_outcomes/%s), "
                                   "which a catalog reread does not count, so it would ask for all %d record courses%s; "
                                   "the reread is a full guest read of tenant %s (course-outcomes-read.yml, road guest)" % (
                                       guest[0], guest[1], row["courses"],
                                       "; the catalog's recorded verdict is %s (%s, %s)" % (v.get("state"), v.get("by"), v.get("on")) if v else "",
                                       row["guest"]))
                elif sampled and (not have or have.get("public") != 0):
                    # public, where an index counts it: its courses with an outline report the host marks public. With
                    # none, the branches below say what the college waits on.
                    tried = trials.get(slug)
                    sampled_steps(row, slug, where, have, tried if tried and tried["host"] == where else None, census_says, asks)
                elif kind == "catalog":
                    # Counted by the reader's own rule over the index the read builds from the records (S855); the
                    # live gap was the estimate before (Diablo Valley: gap 102, 39 to ask).
                    try:
                        a = asks(slug)
                    except (SystemExit, OSError, KeyError, ValueError) as e:
                        a = None
                        row["asks"] = st["gap"]
                        row["trigger"] = trigger("read", slug, st["gap"], new_only=True)
                        row["why"] += "; the reread could not be counted (%s): the live gap is the estimate" % str(e)[:120]
                    if a:
                        said = "the records name %d courses and the filed reads under kb/course_outcomes/%s hold SLOs for %d" % (
                            a["wanted"], a["folder"], a["held"]) + aside_words(a)
                        if a["asks"]:
                            row["asks"] = a["asks"]
                            row["trigger"] = trigger("read", slug, a["asks"], new_only=True)
                            row["why"] += "; a new-only reread asks for %d courses (%s)" % (a["asks"], said)
                        elif a["aside"]:
                            row["why"] += "; no reread to offer: a new-only reread would ask for 0 courses (%s)" % said
                        else:
                            row["why"] += ("; no reread to offer: a new-only reread would ask for 0 courses (%s); the gap "
                                           "is courses the records do not name or a code the two spell apart" % said)
                elif have and have["whose"].get(slug):
                    # The reader refuses this index: it does not say which outlines of a shared list are the college's.
                    row["why"] += "; no reread to offer: index %s: %s" % (have["run"], have["whose"][slug])
                    if WHOSE.FRESH in have["whose"][slug]:
                        row.update(prep=True, index_lacks=(have["coverage"].get(slug) or {}).get("with_outline") or 0,
                                   trigger=trigger("index", slug, 0, host=where, report=have["report_title"], client=have["client"],
                                                   status=have["status"] if have["status"] != "Active" else None))
                elif have and have["not_public"] and not have["public"]:
                    row["waits_on"] = "college"
                    row["why"] += "; no reread to offer: " + waits_words(where, have)
                elif have and have["no_mark"] and not have["public"]:
                    # Filed before an index kept the host's marks: one page load and its search file them.
                    row["prep"] = True
                    row["index_lacks"] = asks(slug, have["path"]).get("unmarked", 0)
                    row["trigger"] = trigger("index", ",".join(sorted(have["coverage"])), 0, host=where,
                                             report=have["report_title"], client=have["client"],
                                             status=have["status"] if have["status"] != "Active" else None)
                    row["why"] += ("; a fresh index first (the preparation run), then the reread: index %s of %s was filed "
                                   "before an index kept the host's marks, so it does not say which outline reports %s "
                                   "marks public (%d of its record courses hold no SLOs yet)" % (
                                       have["run"], (have["at"] or "undated")[:10], where, row["index_lacks"]))
                    if census_says:
                        row["census_set_aside"] = census_says
                elif have:
                    a = asks(slug, have["path"])
                    newest = ((gains.get(slug) or {}).get("reads") or [{}])[-1]
                    said = "index %s of %s holds an outline for %d of its record courses and the filed reads from %s hold SLOs for %d" % (
                        have["run"], (have["at"] or "undated")[:10], a["wanted"], where, a["held"])
                    under_half = a["held"] * 2 < a["wanted"] or not a["wanted"]
                    if not under_half:
                        said += aside_words(a) + public_words(a)
                    if under_half:
                        row["why"] += "; no reread to offer: %s%s, under half, so a reread there would find few SLOs" % (
                            census_says + "; " if census_says else "", said)
                    elif a["asks"]:
                        row["asks"] = a["asks"]
                        row["trigger"], shared = index_reread(slug, have, asks)
                        row["why"] += "; a new-only reread asks for %d courses (%s)%s" % (a["asks"], said, shared)
                        if sum(a["opened"].values()) == a["asks"]:
                            again = ("a read has opened every one of those outlines since the index was filed, and none "
                                     "printed an SLO for the college (%s); it ranks behind the colleges with an outline "
                                     "not opened yet" % ", ".join("run %s: %d" % x for x in sorted(a["opened"].items())))
                    elif a["aside"] and a["held"] + a["aside"] == a["wanted"] and not a.get("unmarked"):
                        # Every course left was opened by today's parser and printed none: a fresh index adds nothing
                        # to that, so no preparation run is offered for it either.
                        row["why"] += "; no reread to offer: a new-only reread would ask for 0 courses (%s)" % said
                    elif have["at"] and newest.get("at") and have["at"] > newest["at"] and not a.get("unmarked"):
                        row["why"] += ("; no reread to offer: %s, and the index is newer than the newest read (run %s), so "
                                       "a fresh index has nothing to add yet" % (said, newest.get("run")))
                    else:
                        # A reread on this index reads nothing: the night's preparation run builds a fresh index, as
                        # this one was built, and the reread follows it (handoff 854, item 4).
                        row["prep"] = True
                        # What a fresh index can add: the record courses the filed index holds no outline for. The
                        # live gap does not measure it (second reader on #5227: San Jose City's gap of 327 is a
                        # spelling mismatch in its program-course rows, and its index lacks 45).
                        cov = have["coverage"].get(slug) or {}
                        row["index_lacks"] = (max(0, int(cov.get("courses") or 0) - int(cov.get("with_outline") or 0))
                                              + a.get("unmarked", 0))
                        row["trigger"] = trigger("index", ",".join(sorted(have["coverage"])), 0, host=where,
                                                 report=have["report_title"], client=have["client"],
                                                 status=have["status"] if have["status"] != "Active" else None)
                        row["why"] += ("; a new-only reread would ask for 0 courses (%s): a fresh index first (the "
                                       "preparation run; the filed index holds no public outline for %d of its record "
                                       "courses), then the reread" % (said, row["index_lacks"]))
                    if census_says and row["trigger"]:
                        row["census_set_aside"] = census_says
                        row["why"] += "; the filed reads outrank the census here (%s)" % census_says
                else:
                    row["why"] += "; no reread to offer: " + (where if kind is None else "no course index for %s names it" % where)
                note = reread_note(gains.get(slug), changed.get(name)) if row["trigger"] else None
                if again and not (note and note[0]):
                    note = True, False, again
                if note:
                    row.update(nothing_new=note[0], hunt=note[1])
                    row["why"] += "; " + note[2]
                w = waiting.get(name)
                if w and slug:
                    # Before any page read: a load of what is filed. The row keeps the reread's words for after it.
                    row.update(load_first=len(w["courses"]), trigger=trigger("load", slug, 0, host=w["host"], only="slo"))
                    for k in ("prep", "nothing_new", "hunt"):
                        row.pop(k, None)
                    row["why"] += ("; first a load, with no page read: read %s holds SLOs for %d courses no load has "
                                   "posted (load %s took its objectives alone): %s%s" % (
                                       w["run"], len(w["courses"]), w["load"], ", ".join(w["courses"][:3]),
                                       " and %d more" % (len(w["courses"]) - 3) if len(w["courses"]) > 3 else ""))
            continue
        rt = routes.get(name)
        if slug in notes and not reads.get(slug) and not (rt and rt["on"] > str(notes[slug].get("on") or "")):
            v = notes[slug]
            row.update(state=v.get("state"), why="%s (%s, %s)" % (v.get("why"), v.get("by"), v.get("on")))
            continue
        if not folder:
            row["why"] = "no harvest folder: no loaded program records to take course codes from"
            continue
        if not row["courses"]:
            row["why"] = "its loaded records name no course code"
            continue
        kind, where = route_of(name, folder, cen, routes)
        if kind is None:
            row["why"] = where
            continue
        filed_runs = reads.get(slug) or {}
        if filed_runs:
            run = max(filed_runs, key=int)
            r = filed_runs[run]
            got = len(r["complete"])
            if r["of"] and got >= r["of"]:
                row.update(state="load", why="read %s filed complete (%d of %d slices)" % (run, got, r["of"]),
                           trigger=trigger("load", slug, 0, host=r["folder"]))
            else:
                row.update(state="reading", why="read %s: %d of %s slices filed complete" % (run, got, r["of"]))
            continue
        index = None
        if kind == "index":
            have = index_for(idx, where, slug)
            if not have:
                row.update(state="index", why="no course index for %s names it" % where,
                           trigger=trigger("index", slug, 0, host=where))
                continue
            if have["whose"].get(slug):
                row["why"] = "index %s: %s" % (have["run"], have["whose"][slug])
                if WHOSE.FRESH in row["why"]:
                    row.update(state="reindex", trigger=trigger("index", slug, 0, host=where, report=have["report_title"]))
                continue
            if have["not_public"] and not have["public"]:
                # No trial, no read and no other report: the row waits on the college, and the hunt list shows it.
                row.update(waits_on="college", why=waits_words(where, have))
                continue
            if have["no_mark"] and not have["public"]:
                row.update(state="reindex", why="index %s of %s was filed before an index kept the host's marks, so it does "
                           "not say which outline reports %s marks public" % (have["run"], (have["at"] or "undated")[:10], where),
                           trigger=trigger("index", ",".join(sorted(have["coverage"])), 0, host=where,
                                           report=have["report_title"], client=have["client"],
                                           status=have["status"] if have["status"] != "Active" else None))
                continue
            index = have
            want = report_id((cen.get(name) or {}).get("cor_outline_url"))
            chosen = [t for t in have["report_titles"] if t.get("read")]
            listed = [t for t in have["report_titles"] if t.get("id") == want and not t.get("comparison")
                      and have["marks"].get(want) is not False]
            if want and listed and want not in [t.get("id") for t in chosen]:
                row.update(state="reindex", why="the index read report %s; the census found SLOs on report %s (%s)"
                           % ([t.get("id") for t in chosen], want, listed[0].get("title")),
                           trigger=trigger("index", slug, 0, host=where, report="^%s$" % title_pattern(listed[0]["title"])))
                continue
        folder_name = where if kind == "catalog" else where.split(".")[0].lower()
        trial = trials.get(slug)
        if folder_name in proven or (trial and trial_verdict(trial)[0] == "pass"):
            why = "host %s proved by a load" % folder_name if folder_name in proven else \
                "trial %s parsed %d of %d pages" % ((trial or {}).get("run"), *trial_verdict(trial)[1:])
            # A read of a shared index asks for the courses of every college it serves.
            pages = asks(index["slugs"], index["path"])["wanted"] if index and "," in index["slugs"] else row["courses"]
            row.update(state="read", why=why, trigger=trigger("read", slug, pages, index=index))
            continue
        if trial:
            verdict, hits, pages = trial_verdict(trial)
            codes = {}
            for r in trial.get("rows") or []:
                codes[r.get("status")] = codes.get(r.get("status"), 0) + 1
            blocked = sum(n for st, n in codes.items() if st != 200)
            if verdict == "none" and blocked * 2 > sum(codes.values()):
                # Most pages did not answer (a WAF challenge, a refusal): a hunt row, never a verdict to record and never
                # routed around; the trial is offered again each night at the back of the line (Sam, 2026-12-02;
                # COBIx on #4074: Long Beach City's route answers HTTP 202 with an AWS WAF challenge).
                row.update(state="trial", hunt=True, trial_at=str(trial.get("at") or "")[:10] or None, trigger=trigger("trial", slug, row["courses"], index=index, trial=True),
                           why="trial %s: %d of %d pages did not answer HTTP 200 (%s): a hunt row; the trial is offered "
                               "again each night, behind the other work" % (trial.get("run"), blocked, sum(codes.values()),
                               ", ".join("HTTP %s: %d" % (k, v) for k, v in sorted(codes.items(), key=lambda kv: str(kv[0])))))
                continue
            row.update(state="trial", trial_at=str(trial.get("at") or "")[:10] or None,
                       why="trial %s: %s, %d of %d pages parsed; record a verdict in queue.json"
                       % (trial.get("run"), verdict, hits, pages))
            continue
        row.update(state="trial", why="host %s unproven: 12 pages first" % folder_name,
                   trigger=trigger("trial", slug, row["courses"], index=index, trial=True))
    out.sort(key=lambda r: (-r["articulations"], r["college"]))
    return out, census_file


def run_slugs(row):
    """The colleges a row's trigger file names on its slugs line: none for a catalog read, which names its own college."""
    return [s for lines in (row.get("trigger") or ())[1:] for line in lines if line.startswith("slugs=")
            for s in line[len("slugs="):].split(",") if s]


def todo(rows, skip=()):
    """The actions, in order: the colleges with no rows yet by articulations (Sam, 2026-11-01), then the loaded
    colleges with a gap, largest gap first: those with filed SLOs no load has posted (S880: a load, no page read), those
    with a reread to offer, then those whose last reread found nothing new (PR 20: lower, never held), then those with
    no reread to offer. skip: the colleges with an open pull request, and with them every college whose own run names one
    of them: one read serves every college an index lists, so a second copy would only open the same outlines (S881)."""
    act = [r for r in rows if r["state"] in ACTIONS and not {r["slug"], *run_slugs(r)} & set(skip)]
    first = [r for r in act if r["state"] != "gap" and not r.get("hunt")]
    hunts = [r for r in act if r["state"] != "gap" and r.get("hunt")]
    # A reread ranks by the courses it asks for (asks: counted by the reader's rule on an indexed host and a catalog route),
    # so a reread with nothing to ask never leads the line (S854); a fresh index (prep) is the night's other run and
    # ranks after the rereads, by the record courses its filed index holds no outline for (index_lacks).
    gaps = sorted((r for r in act if r["state"] == "gap"),
                  key=lambda r: (-(r.get("load_first") or 0), r["trigger"] is None, bool(r.get("prep")), bool(r.get("nothing_new")),
                                 -(r.get("index_lacks", r["gap"]) if r.get("prep") else r.get("asks", r["gap"])),
                                 -r["gap"], r["college"]))
    return first + gaps + hunts


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--all", action="store_true", help="every college, with its state and reason")
    ap.add_argument("--next", action="store_true", help="the next college and its trigger file")
    ap.add_argument("--college", default="", help="one college (its harvest slug): state and trigger file")
    ap.add_argument("--skip", default="", help="slugs to pass over, comma-separated (an open claude/slo-<slug> PR)")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--top", type=int, default=12)
    a = ap.parse_args(argv)
    rows, census_file = queue()
    skip = {x.strip() for x in a.skip.split(",") if x.strip()}
    todo_rows = todo(rows, skip)
    if a.json:
        print(json.dumps({"census": census_file, "queue": todo_rows, "all": rows if a.all else None}, indent=1))
        return 0
    if a.next or a.college:
        pick = [r for r in rows if r["slug"] == a.college] if a.college else todo_rows[:1]
        if not pick:
            print("no harvest folder is named %s" % a.college if a.college else
                  "The queue is empty: every college is done, has a verdict, or has no route (step 11's stop rule).")
            return 0 if a.next else 1
        r = pick[0]
        print("%s (%s): %d articulations, %d course codes in its loaded records" % (r["college"], r["slug"], r["articulations"], r["courses"]))
        print("state: %s; %s" % (r["state"], r["why"]))
        if r["trigger"]:
            path, lines = r["trigger"]
            print("write %s:" % path)
            for line in lines:
                print("  " + line)
        prep = [x for x in todo_rows if x.get("prep")]
        if a.next and prep and not r.get("prep"):
            path, lines = prep[0]["trigger"]
            print("\nthe night's preparation run: %s (%s), a fresh index\nwrite %s:" % (prep[0]["college"], prep[0]["slug"], path))
            for line in lines:
                print("  " + line)
        return 0
    show = rows if a.all else todo_rows[:a.top]
    for i, r in enumerate(show, 1):
        print("%3d. %-36s %4d  %-8s %s" % (i, r["college"][:36], r["articulations"], r["state"], r["why"] or ""))
    counts = {}
    for r in rows:
        counts[r["state"]] = counts.get(r["state"], 0) + 1
    print("\n%d colleges: %s. Census: %s" % (len(rows), ", ".join("%s %d" % kv for kv in sorted(counts.items())), census_file))
    return 0


if __name__ == "__main__":
    sys.exit(main())
