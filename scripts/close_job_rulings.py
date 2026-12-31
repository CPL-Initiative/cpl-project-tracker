#!/usr/bin/env python3
"""End each job ruling whose work is done (S778, issue #4309 section 2).

A job ruling is an entry in kb/reference/rulings_waiting.json with field "job_ruling": Sam ruled a Priority List job,
and its work waits on what applies_in names. Before this script, an entry said "waiting on #N" forever. Now, for each
job ruling with no done_at, this script reads every reference in applies_in and decides whether it is done:

  #N          done when a subject line on main ends with "(#N)" (the squash merge's subject; `git log`, no API call);
  claude/...  a branch, done when origin no longer has it (`git ls-remote --heads`);
  hunt-...    a hunt row id, done when no row with that id is in kb/status/collect_hunts.json or the seeds.
  hunt key K  a hunt row's key (kind|college): the entry waits on that college, and is done when the college's course
              outlines are loaded (kb/status/commons_data.json live outcomes: an SLO or an objective on a course of an
              active program), never because the key is missing.

WHY A KEY GONE IS NOT DONE (Sam, Dec 31, 2026: "A ruling Sam already made must stay ruled when its hunt row closes").
kb/_collect_hunts.py keys a row by kind and college, and a load receipt can move a row to another kind for one build. On
Dec 19, 2026 that took outline_source|Pasadena City College off one build; this script read the missing key as closed and
ended his two requests to the college, with nothing loaded. An entry that ended that way is reopened here, on every run.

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
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RULINGS = os.path.join("kb", "reference", "rulings_waiting.json")
HUNTS = os.path.join("kb", "status", "collect_hunts.json")
SEEDS = os.path.join("kb", "reference", "area_hunt_seeds.json")
LIVE = os.path.join("kb", "status", "commons_data.json")
JOB_RULING = "job_ruling"

PR_RE = re.compile(r"#(\d+)\b")
BRANCH_RE = re.compile(r"(?<![\w/-])(claude/[A-Za-z0-9._/-]*[A-Za-z0-9_-])")
HUNT_RE = re.compile(r"(?<![\w/-])(hunt-[a-z0-9][a-z0-9-]*[a-z0-9])")
# A hunt row with no hunt- id is named by its key, after the words "hunt key": "hunt key outline_source|Pasadena City
# College" (COBIx on #4313). The entry waits on that college.
HUNT_KEY_RE = re.compile(r"\bhunt key ([a-z][a-z0-9_]*\|[^;()]*[^;()\s])")
KEY_CLOSED_RE = re.compile(r"^hunt row [a-z][a-z0-9_]*\|(.+) closed$")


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


def loaded_colleges(root):
    """The names of the colleges with an SLO or an objective on a course of an active program, from the live counts;
    None when the file cannot be read."""
    try:
        with open(os.path.join(root, LIVE), encoding="utf-8") as f:
            rows = json.load(f)["live"]["colleges"]
        out = set()
        for r in rows.values():
            o = r.get("outcomes") or {}
            if (o.get("slo_courses_on_active") or 0) > 0 or (o.get("objective_courses_on_active") or 0) > 0:
                out.update(r.get("names") or [])
        return out
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None


def reopen(doc, root):
    """Take done_at and done_in off each job ruling ended because its college's hunt key was missing from a build, while
    the live counts show nothing loaded there. It matches one shape only, "hunt row <kind>|<college> closed"
    (KEY_CLOSED_RE), so an entry that a merged pull request or a person closed stays closed. An unreadable count reopens
    nothing. Returns the entries reopened."""
    loaded, out = None, []
    for e in (doc.get("rulings") or []):
        if not isinstance(e, dict) or e.get("field") != JOB_RULING or not e.get("done_at"):
            continue
        names = [m.group(1) for m in (KEY_CLOSED_RE.match(str(x)) for x in e.get("done_in") or []) if m]
        if not names:
            continue
        if loaded is None:
            loaded = loaded_colleges(root)
            if loaded is None:
                return out
        if any(n not in loaded for n in names):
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
    prs = hunts = loaded = None
    floor = False  # not read yet
    branches = {}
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
                if loaded is None:
                    loaded = loaded_colleges(root) or set()
                ok = v in loaded
                label = "course outlines loaded at " + v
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
        print("close_job_rulings: %s reopened; its college has nothing loaded" % e.get("item_key"))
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
