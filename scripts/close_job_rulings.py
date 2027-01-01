#!/usr/bin/env python3
"""End each job ruling whose work is done (S778, issue #4309 section 2).

A job ruling is an entry in kb/reference/rulings_waiting.json with field "job_ruling": Sam ruled a Priority List job,
and its work waits on what applies_in names. Before this script, an entry said "waiting on #N" forever. Now, for each
job ruling with no done_at, this script reads every reference in applies_in and decides whether it is done:

  #N          done when a subject line on main ends with "(#N)" (the squash merge's subject; `git log`, no API call);
  claude/...  a branch, done when origin no longer has it (`git ls-remote --heads`);
  hunt-...    a hunt row id, done when no row with that id is in kb/status/collect_hunts.json or the seeds.
  hunt key K  a hunt row's key (kind|college): the entry waits on that college, and is done when the college's own course
              outlines are loaded (outlines_loaded: the load receipts name its outlines, and the live counts show its
              rows), never because the key is missing and never on an SLO report.

WHY A KEY GONE IS NOT DONE (Sam, Dec 31, 2026: "A ruling Sam already made must stay ruled when its hunt row closes").
kb/_collect_hunts.py keys a row by kind and college, and a load receipt can move a row to another kind for one build. On
Dec 19, 2026 that took outline_source|Pasadena City College off one build; this script read the missing key as closed and
ended his two requests to the college, with nothing loaded. An entry that ended that way is reopened here, on every run.

WHY AN SLO REPORT IS NO OUTLINE. On Jan 1, 2027 Cañada College's public SLO report loaded: SLOs for 307 courses, no
outline and no objective. This script took any SLO in the live counts for an outline and ended Sam's Dec 9 request for the
college's outlines. Such a request ends on outlines alone, and one that ended on less is reopened here, on every run.

When every reference is done, the entry gets done_at (UTC, the clock at the run) and done_in (each reference, as
"#4307", "branch claude/x gone", "hunt row hunt-x closed" or "course outlines loaded at Hartnell College"). An entry whose applies_in names none of the three (plain
words, such as a college's reply) stays open: nothing here can tell that it is done. A reference this script cannot
read (a failed ls-remote, an unreadable hunt or data file) counts as not done. Nothing is ever deleted: not an entry, not a
branch. The Priority List counts an ended entry as ruled, and reads "done in <done_in>" (commons_front.js waitsOn and
actWhat); an item comes back to a person only when the file's "questions" holds a new one for it.

commons-data-main.yml runs it on main before the Commons rebuild, and a changed file rides the rebuild's commit.

Usage: python3 scripts/close_job_rulings.py [--root DIR] [--remote origin] [--ref HEAD] [--now ISO] [--dry-run]
"""
import argparse
import datetime as dt
import glob
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
from _collection_paths_from_receipts import MIN_ROWS, RECEIPTS  # noqa: E402

RULINGS = os.path.join("kb", "reference", "rulings_waiting.json")
HUNTS = os.path.join("kb", "status", "collect_hunts.json")
SEEDS = os.path.join("kb", "reference", "area_hunt_seeds.json")
LIVE = os.path.join("kb", "status", "commons_data.json")
JOB_RULING = "job_ruling"
# The systems that print a course's outcomes somewhere other than its outline. A read of one can still be filed as
# course_outline, so the system decides. The pages name the same six (PRINTED in outcome_source_words.js).
NOT_OUTLINES = {"program_page", "simple_syllabus", "slo_report", "slo_spreadsheet_pdf", "oats_xlsx", "ccn_template"}

PR_RE = re.compile(r"#(\d+)\b")
BRANCH_RE = re.compile(r"(?<![\w/-])(claude/[A-Za-z0-9._/-]*[A-Za-z0-9_-])")
HUNT_RE = re.compile(r"(?<![\w/-])(hunt-[a-z0-9][a-z0-9-]*[a-z0-9])")
# A hunt row with no hunt- id is named by its key, after the words "hunt key": "hunt key outline_source|Pasadena City
# College" (COBIx on #4313). The entry waits on that college.
HUNT_KEY_RE = re.compile(r"\bhunt key ([a-z][a-z0-9_]*\|[^;()]*[^;()\s])")
# How done_in names a college: the words in use now, and the older ones (Hartnell's entry of Dec 21, 2026).
LOADED_AT = "course outlines loaded at "
ENDED_AT_RE = re.compile(r"^(?:hunt row [a-z][a-z0-9_]*\|(?P<key>.+) closed|" + LOADED_AT + r"(?P<name>.+))$")


def references(applies_in):
    """The #N, branch and hunt row references applies_in names, in order, each once."""
    s = str(applies_in or "")
    out = []
    for m in PR_RE.finditer(s):
        out.append(("pr", m.group(1)))
    for m in BRANCH_RE.finditer(s):
        out.append(("branch", m.group(1)))
    for m in HUNT_RE.finditer(s):
        out.append(("hunt", m.group(1)))
    for m in HUNT_KEY_RE.finditer(s):
        out.append(("college", m.group(1).split("|", 1)[1]))
    seen, uniq = set(), []
    for r in out:
        if r not in seen:
            seen.add(r)
            uniq.append(r)
    return uniq


def git(root, *args):
    return subprocess.run(["git", "-C", root] + list(args), capture_output=True, text=True)


def merged_prs(root, ref):
    """The PR numbers whose "(#N)" ends a subject line in ref's history; None when git log fails."""
    r = git(root, "log", "--format=%s", ref)
    if r.returncode != 0:
        return None
    out = set()
    for line in r.stdout.splitlines():
        m = re.search(r"\(#(\d+)\)\s*$", line)
        if m:
            out.add(m.group(1))
    return out


def shallow_floor(root, ref):
    """The UTC date (YYYY-MM-DD) of the oldest commit in ref's history when the checkout is shallow; None when the
    history is whole or git cannot tell. commons-data-main.yml checks main out at fetch-depth 100 (about 30 hours of
    main), so a merge older than that floor has no subject line here to find."""
    r = git(root, "rev-parse", "--is-shallow-repository")
    if r.returncode != 0 or r.stdout.strip() != "true":
        return None
    r = git(root, "log", "--format=%ct", ref)
    if r.returncode != 0 or not r.stdout.split():
        return None
    oldest = int(r.stdout.split()[-1])
    return dt.datetime.fromtimestamp(oldest, dt.timezone.utc).strftime("%Y-%m-%d")


def branch_gone(root, remote, branch):
    """True when the remote has no such branch, False when it has it, None when ls-remote could not tell."""
    r = git(root, "ls-remote", "--exit-code", "--heads", remote, "refs/heads/" + branch)
    if r.returncode == 0:
        return False
    if r.returncode == 2:
        return True
    return None


def open_hunts(root):
    """The ids and keys of the hunt rows on file; None when the file cannot be read."""
    try:
        with open(os.path.join(root, HUNTS), encoding="utf-8") as f:
            d = json.load(f)
    except (OSError, ValueError):
        return None
    rows = d.get("rows") if isinstance(d, dict) else None
    if not isinstance(rows, list):
        return None
    # A row seeded in this PR is open before main's rebuild adds it to collect_hunts.json, so the seeds count too.
    try:
        with open(os.path.join(root, SEEDS), encoding="utf-8") as f:
            s = json.load(f)
        seeds = s.get("rows") if isinstance(s, dict) else None
    except (OSError, ValueError):
        seeds = None
    out = set()
    for r in rows + (seeds if isinstance(seeds, list) else []):
        if isinstance(r, dict):
            for k in ("id", "key"):
                if r.get(k):
                    out.add(str(r[k]))
    return out


def read_outlines(root, reads):
    """True when every read a load names took course outlines. A read that names no source_kind is an outline's, as the
    loader files it. A load that names no read copied rows already on file, so it is no load of outlines."""
    for rel in reads or []:
        with open(os.path.join(root, rel), encoding="utf-8") as f:
            d = json.load(f)
        if (d.get("source_kind") or "course_outline") != "course_outline" or d.get("system") in NOT_OUTLINES:
            return False
    return bool(reads)


def outlines_loaded(root, college):
    """True when the college's own course outlines are loaded, False when they are not, None when the files could not tell.

    Two files must agree. The live counts show an SLO or an objective on a course of an active program: a receipt alone
    is no proof, for a load can be rolled back. And the load receipts name outlines for MIN_ROWS or more of the college's
    courses: the live counts alone are no proof, for an SLO report fills them too, and so does one outline found
    elsewhere."""
    try:
        with open(os.path.join(root, LIVE), encoding="utf-8") as f:
            colleges = json.load(f)["live"]["colleges"].values()
        live = [r.get("outcomes") or {} for r in colleges if college in (r.get("names") or [])]
        receipts = glob.glob(os.path.join(root, RECEIPTS))
        if not live or not receipts:
            return None
        if not any(o.get("slo_courses_on_active") or o.get("objective_courses_on_active") for o in live):
            return False
        courses = set()
        for path in receipts:
            with open(path, encoding="utf-8") as f:
                d = json.load(f)
            mine = {k.get("course_code") for k in d.get("inserted_keys") or [] if k.get("college") == college}
            if mine and read_outlines(root, d.get("reads")):
                courses |= mine
        return len(courses) >= MIN_ROWS
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None


def reopen(doc, root):
    """Take done_at and done_in off each job ruling this script ended for a college whose own course outlines are not
    loaded: its hunt key was missing from a build, or an SLO report had loaded. It matches this script's own words alone
    (ENDED_AT_RE), so an entry that a merged pull request or a person closed stays closed. Files that could not tell
    reopen nothing. Returns the entries reopened."""
    out = []
    for e in (doc.get("rulings") or []):
        if not isinstance(e, dict) or e.get("field") != JOB_RULING or not e.get("done_at"):
            continue
        ended = [m for m in (ENDED_AT_RE.match(str(x)) for x in e.get("done_in") or []) if m]
        if any(outlines_loaded(root, m.group("key") or m.group("name")) is False for m in ended):
            e["done_at"] = e["done_in"] = None
            out.append(e)
    return out


def now_iso():
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).strftime("%Y-%m-%dT%H:%M:%SZ")


def close(doc, root, remote="origin", ref="HEAD", now=None, warnings=None):
    """Set done_at and done_in on each open job ruling whose references are all done. Returns the entries ended.

    warnings, a list when given, gets one line for each open entry waiting on a #N the history did not show while a
    shallow history stops on or after the entry's date: that merge may lie below the floor, so the entry may be stuck."""
    now = now or now_iso()
    prs = hunts = None
    floor = False  # not read yet
    branches, colleges = {}, {}
    ended = []
    for e in (doc.get("rulings") or []):
        if not isinstance(e, dict) or e.get("field") != JOB_RULING or e.get("done_at"):
            continue
        refs = references(e.get("applies_in"))
        if not refs:
            continue
        done_in = []
        for kind, v in refs:
            if kind == "pr":
                if prs is None:
                    prs = merged_prs(root, ref)
                ok = prs is not None and v in prs
                label = "#" + v
                if not ok and prs is not None and warnings is not None:
                    if floor is False:
                        floor = shallow_floor(root, ref)
                    if floor and str(e.get("date") or "") <= floor:
                        warnings.append("%s waits on #%s, ruled %s, but the shallow history of %s reaches back only to %s; "
                                        "a merge before then is not seen here. Fetch deeper, or end the entry by hand."
                                        % (e.get("item_key"), v, e.get("date") or "on an unknown date", ref, floor))
            elif kind == "branch":
                if v not in branches:
                    branches[v] = branch_gone(root, remote, v)
                ok = branches[v] is True
                label = "branch " + v + " gone"
            elif kind == "college":
                if v not in colleges:
                    colleges[v] = outlines_loaded(root, v)
                ok = colleges[v] is True
                label = LOADED_AT + v
            else:
                if hunts is None:
                    hunts = open_hunts(root)
                ok = hunts is not None and v not in hunts
                label = "hunt row " + v + " closed"
            if not ok:
                done_in = None
                break
            done_in.append(label)
        if done_in:
            e["done_at"] = now
            e["done_in"] = done_in
            ended.append(e)
    return ended


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--root", default=ROOT, help="the repository checkout (default: this one)")
    ap.add_argument("--remote", default="origin", help="the remote whose branches count (default origin)")
    ap.add_argument("--ref", default="HEAD", help="the history whose subject lines name merged pull requests (default HEAD, main on the runner)")
    ap.add_argument("--now", default=None, help="the UTC time to write as done_at (default: the clock)")
    ap.add_argument("--dry-run", action="store_true", help="say what would end; write nothing")
    a = ap.parse_args(argv)
    path = os.path.join(a.root, RULINGS)
    with open(path, encoding="utf-8") as f:
        doc = json.load(f)
    warnings = []
    again = reopen(doc, a.root)
    for e in again:
        print("close_job_rulings: %s reopened; its college's outlines are not loaded" % e.get("item_key"))
    ended = close(doc, a.root, a.remote, a.ref, a.now, warnings)
    for w in warnings:
        print("::warning file=%s::close_job_rulings: %s" % (RULINGS, w))
    for e in ended:
        print("close_job_rulings: %s ended, done in %s" % (e.get("item_key"), ", ".join(e["done_in"])))
    if not ended:
        print("close_job_rulings: no job ruling ended")
    if (ended or again) and not a.dry_run:
        with open(path, "w", encoding="utf-8") as f:
            f.write(json.dumps(doc, indent=1, ensure_ascii=False) + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
