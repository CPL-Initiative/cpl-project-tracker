#!/usr/bin/env python3
"""_collect_hunts.py: every source COBI cannot reach or read by machine, as one dated list of Collect hunt rows.

Sam, 2026-12-02 (relayed by COBIx): 3:31 AM PT, "We don't want any rules that cause sources to go silent or dormant or
on hold and then forgotten"; any wait longer than a few hours needs a visible reason and a recheck date. 4:37 AM:
anything COBI can't reach or read by machine gets a visible hunt row in the Commons sidebar. 4:38 AM: each hunt row is
a Collect item in his Collect, Curate, Connect queue, ranked by how many courses or records it would free, showing the
source, the reason it can't be read, the date found and a recheck date; it leaves only when a read succeeds or he
resolves it, and it counts in the Collect total.

This first build reads two committed sources, so every row is derived, dated and never hand-kept:
  scripts/next_slo_colleges.py   each college the nightly SLO read cannot take: a census skip (dated by the census
                                 file that holds its row), a queue.json verdict (dated by its `on`), a loaded
                                 college with a gap and no reread to offer, and (PR 20) a newest read with a read
                                 fault or three rereads in a row that found nothing new (recheck: the next nightly)
  kb/status/outline_hunt.json    the course outlines worth finding by hand, one row per college
  kb/reference/area_hunt_seeds.json  the area bots' hunt rows (Exhibits, Subjects, Common CRs, Courses, Programs; COBIx,
                                 2026-12-02), each with its own leave rule: a read succeeds or Sam resolves it. A seed
                                 for a college that already has an outline row folds into that row (`also`).
                                 A college's outline row says in awaits_college (slos, objectives) what only the
                                 college can bring: the Priority List counts that gap as the college's (Sam, 2026-12-31),
                                 and says awaits_why beside it; awaits_n gives the college's courses where COBI can
                                 still bring the others.
  kb/_blocked_catalogs.py hunt_rows()  the blocked outline sites the Nov 20 order set aside (Sam, 2026-12-02: none is
                                 held), one row per college, ranked below every catalog and program hunt (LOW_RANK)
  kb/reference/blocked_program_colleges.json  colleges whose program pages the reader cannot reach (S764), each with
                                 the Active programs its committed summary lists as not found; it leaves when none is
  kb/status/college_courses_list.json  one row while the nightly build leaves the College Courses list as it was: its guard
                                 refused, or it failed (COBIx on #6109, S881). The next good night takes the row away
A row's recheck date is RECHECK_DAYS after the date its reason was recorded; the page marks a passed date as due. A row
with no recorded date takes SEED_RECHECK and says so (`recheck_basis`), so no row is ever without a recheck date or an
owner (S764; tests/hunt_owner_recheck_test.py).

Usage:  python3 kb/_collect_hunts.py           write kb/status/collect_hunts.json
        python3 kb/_collect_hunts.py --check   exit 1 if the committed file is behind its inputs
"""
from __future__ import annotations

import datetime as dt
import glob
import importlib.util
import json
import os
import re
import sys
import zoneinfo

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _cor_source_found as SF  # noqa: E402  (a source found, not loaded: #4455)
import courses_list_night  # noqa: E402  (the nights the College Courses list was not rebuilt)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.path.join("kb", "status", "collect_hunts.json")
# The scheduler's skips that are no hunt: each named with its reason, so a skip is a hunt row or is listed here and
# nothing else (tests/collect_hunts_test.py reads next_slo_colleges --all against both).
SKIP_EXEMPT = {
    "North Orange Continuing Education Credit":
        "a label, not a college: it merges with North Orange Continuing Education (Sam, 2026-12-02, 4:23 PM PT, #4105), "
        "whose own row stands",
    "San Diego College of Continuing Education Credit":
        "a label, not a college: it merges with San Diego College of Continuing Education (Sam, 2026-12-02, 4:23 PM PT, "
        "#4105)",
    "California State University Los Angeles":
        "out of scope: not a California community college; it has no program records and none are collected",
}

RECHECK_DAYS = 7
NIGHTLY = 1                 # a read fault or a hunt flag is rechecked by the next nightly read (Sam, 2026-12-02)
# #4478: a row the nightly SLO read cannot run (the scheduler skips it, holds a verdict, or has no reread to offer) never
# names that read as its owner; an outline_source row names its next step from the course SLOs row of
# kb/reference/college_collection_paths.json (PATH_OWNER, by path_state), else the source hunt.
OWNER = {"outline_source": "COBI (the source hunt)", "outline_source_found": "COBI (load PR)", "outline_reread": "COBI (the source hunt)",
         "outline_verdict": "COBI (the source hunt)", "outline_read_fault": "COBI (reader fix)",
         "outline_no_gain": "COBI (the source hunt)", "outline_trial_quiet": "COBI (reader fix)", "outline_trial_blocked": "The CPL curator's lightning round", "outline_by_hand": "The CPL curator's lightning round",
         "outline_index": "COBI (the nightly SLO read)",
         # The host's own list marks no outline report of the college public, so nobody but the college can open one (S881).
         "outline_not_public": "The college (its outline report is not public)"}
PATHS = os.path.join("kb", "reference", "college_collection_paths.json")
PATH_OWNER = {"route_found_not_built": "COBI (build the reader for the route found)",
              "route_known_never_run": "COBI (run the known route)",
              "read_not_loaded": "COBI (load PR)", "handover_not_loaded": "COBI (load PR)",
              "blocked": "COBI (the source hunt: the site blocks our reader)",
              "sam_hunting": "CPL curator (hunting a source)",
              "none_found": "COBI (the source hunt: nothing public found yet)"}


def path_states(root):
    """{college: path_state} from the course SLOs rows of kb/reference/college_collection_paths.json; {} when absent."""
    try:
        with open(os.path.join(root, PATHS), encoding="utf-8") as f:
            recs = json.load(f).get("records") or []
    except (OSError, ValueError):
        return {}
    return {r.get("college"): r.get("path_state") for r in recs if r.get("data_type") == "course SLOs" and r.get("college")}


ACTIONS = ["Paste a URL", "Name a contact", "Needs a sign-in", "No source"]


# A rendered owner names a role, never a person (2026-12-14: public pages show no one's name in an attribution; the
# words are the same for every viewer). Applied in order; the last line catches any other mention.
PERSON_OWNER = [
    (r"^Malone Dunlavy\b", "The MAP team"),
    (r"\bMAP / Pedro\b", "MAP"),
    (r"\bSam/COBIx?\b", "the CPL curator or COBI"),
    (r"^Sam's\b", "The CPL curator's"),
    (r"\bSam's\b", "the CPL curator's"),
    (r"^Sam\b(?= \(|$)", "CPL curator"),
    (r"\bSam (rules|picked|has)\b", r"a curator \1"),
    (r"\bSam\b", "the CPL curator"),
]


def neutral_owner(owner):
    """An owner with every person's name replaced by the role that does the work."""
    s = str(owner or "")
    for a, b in PERSON_OWNER:
        s = re.sub(a, b, s)
    return s


def shown_owner(owner):
    """The owner as a page shows it: "Sky" and "COBIx" are internal names, so a rendered owner says COBI (CLAUDE.md naming;
    COBIx approved "COBI" as the page owner, 2026-12-02, S764). Ids, lanes and handoffs keep both. A person's name
    reads as the role (neutral_owner)."""
    return re.sub(r"\bCOBI (?:or|and) COBI\b", "COBI", neutral_owner(re.sub(r"\bSky\b|\bCOBIx\b", "COBI", str(owner or "")))) or "COBI"


# The words of a row as a page shows them: a reason, a source or a note is written by the run that filed the row, so it can
# name Sky, COBIx or a person and tell the time in UTC. "Sky" and "COBIx" are internal names (CLAUDE.md naming), and an
# internal note on an open page names no person (2026-12-14). The seed files keep the words as they were filed.
SHOWN = ("source", "reason", "note", "if_recheck_fails", "examples_note", "counts_note")
INTERNAL = [(r"(?<!Concentric )\bSky(?:Plover)?\b", "COBI"), (r"\bCOBIx\b", "COBI"), (r"\bCOBI (?:or|and) COBI\b", "COBI"),
            (r"(?:^|(?<=[.!?] ))Sam\b(?='s| )", "The CPL curator"), (r"\b(?:Malone(?: Dunlavy)?|Pedro)\b", "the MAP team")]
PT = zoneinfo.ZoneInfo("America/Los_Angeles")
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
UTC = r"(?<![\d:])([01]\d:\d\d|2[0-3]:\d\d)(?::\d\d)?(?:\.\d+)?Z"   # one clock time, its seconds read and left out


def pacific(s):
    """UTC clock times in a row's words as Pacific ones; a day written beside the time moves with it."""
    def at(day, clock):
        t = dt.datetime.fromisoformat("%sT%s:00+00:00" % (day, clock)).astimezone(PT)
        return t.date().isoformat(), "%d:%02d %s PT" % (t.hour % 12 or 12, t.minute, "AM" if t.hour < 12 else "PM")
    s = re.sub(r"(\d{4}-\d\d-\d\d)T" + UTC, lambda m: ", ".join(at(m[1], m[2])), s)
    s = re.sub(UTC + r" firing of (\d{4}-\d\d-\d\d)", lambda m: "%s run of %s" % at(m[2], m[1])[::-1], s)
    s = re.sub(r"(\d{4}-\d\d-\d\d)((?: \((?:S\d+n?, )?the| \(S\d+n?,|, the|,? about|,? at|) )" + UTC, lambda m: m[2].join(at(m[1], m[3])), s)
    def named(mon, day, clock, year=None):   # "Dec 18" beside a time, in the year written with it or else this one
        n, y = MONTHS.index(mon) + 1, int(year or dt.date.today().year)
        try:
            d, t = at("%d-%02d-%02d" % (y, n, int(day)), clock)
        except ValueError:   # February 29 with no year written
            d, t = at("2024-%02d-%02d" % (n, int(day)), clock)
        return "%s %d" % (MONTHS[int(d[5:7]) - 1], int(d[8:])), t, d[:4]
    def after(m):
        day, t, _ = named(m[3], m[4], m[1])
        return t + m[2] + day
    def before(m):
        day, t, y = named(m[1], m[2], m[5], m[3])
        return day + (", " + y if m[3] else "") + m[4] + t
    s = re.sub(UTC + r"((?: hour| run| firing)?(?: of| on|,)? )(%s) (\d{1,2})\b" % "|".join(MONTHS), after, s)
    s = re.sub(r"\b(%s) (\d{1,2})(?:, (\d{4}))?((?:,| at| about)? )" % "|".join(MONTHS) + UTC, before, s)
    s = re.sub(UTC, lambda m: at("2026-12-01", m[1])[1], s)
    return re.sub(r"( PT) firing\b", r"\1 run", s)


def shown_words(s):
    """A row's words with no internal name, no person's name and no UTC time."""
    for a, b in INTERNAL:
        s = re.sub(a, b, s)
    return pacific(neutral_owner(s))


def _scheduler():
    spec = importlib.util.spec_from_file_location("next_slo_colleges", os.path.join(ROOT, "scripts", "next_slo_colleges.py"))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def census_dates(kb):
    """College name -> the date of the newest census file that holds its row (the row the scheduler reads)."""
    out = {}
    paths = glob.glob(os.path.join(kb, "course_outline_census", "census_*.json"))
    paths.sort(key=lambda p: int("".join(ch for ch in os.path.basename(p) if ch.isdigit()) or 0))
    for p in paths:
        with open(p, encoding="utf-8") as f:
            d = json.load(f)
        for r in d.get("rows") or []:
            out[r.get("college")] = str(d.get("at") or "")[:10]
    return out


def recheck(day, days=RECHECK_DAYS):
    try:
        return (dt.date.fromisoformat(day) + dt.timedelta(days=days)).isoformat()
    except (TypeError, ValueError):
        return None


def outline_rows(kb):
    path = os.path.join(kb, "status", "outline_hunt.json")
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    built = str((d.get("_sources") or {}).get("built_at") or (d.get("_sources") or {}).get("compare_date") or d.get("built_at") or "")[:10] or None
    by = {}
    for c in d.get("courses") or []:
        by.setdefault(c["college"], []).append(c)
    rows = []
    for college, cs in by.items():
        rows.append({"kind": "outline_by_hand", "college": college,
                     "source": "The course outline of record for " + ", ".join(c["code"] for c in cs[:5])
                               + (" and %d more" % (len(cs) - 5) if len(cs) > 5 else ""),
                     "reason": "No machine read reaches these outlines; one more district's outline makes each M-ID "
                               "comparable (" + ", ".join(sorted({c["mid"] for c in cs})[:3]) + ")",
                     "found_on": built, "frees": {"n": len(cs), "what": "courses"},
                     "examples": ["%s (%s)" % (c["code"], c["mid"]) for c in cs[:3]],
                     "from": "kb/status/outline_hunt.json"})
    return rows


def failed_pages(kb, run, slug, n=3):
    """Up to n course codes whose page in this read did not answer HTTP 200, with the status (the read's own rows)."""
    out = []
    for p in sorted(glob.glob(os.path.join(kb, "course_outcomes", "*", "read_%s_p*.json" % run))):
        with open(p, encoding="utf-8") as f:
            d = json.load(f)
        for r in d.get("rows") or []:
            if r.get("status") not in (200, None) and (not r.get("named_by") or slug in r["named_by"]):
                out.append("%s (HTTP %s)" % (r.get("code"), r.get("status")))
                if len(out) >= n:
                    return out
    return out


SEEDS = os.path.join("kb", "reference", "area_hunt_seeds.json")
# More seed files in the same row shape: the Programs lightning round's item 1 hunt rows (S765, kb/_item1_round.py).
MORE_SEEDS = (os.path.join("kb", "reference", "item1_hunt_rows_2026-12-02.json"),)
SEED_RECHECK = "2026-12-09"     # COBIx, 2026-12-02: a seed with no recheck date takes this one
# A recheck that passed with nothing scheduled to make it (COBIx on the Kinesiology doubt page, 2026-12-02: 75 of the
# 86 due rows read 2026-10-19). The row keeps the passed date (`recheck_was`) and says why no outcome was recorded
# (`recheck_cause`). A census row (outline_source, outline_reread) then takes the next weekly census
# (course-outline-census.yml, Sundays about 2 AM PT; Sam, 2026-12-02, 3:43 PM PT): the first Sunday after the newest
# census file, so the date moves when a census lands and --check stays deterministic. A row no census answers
# (a read fault, a verdict) takes RECHECK_FLOOR, which the session that runs the reader fix moves.
RECHECK_FLOOR = "2026-12-09"
CENSUS_WEEKDAY = 6               # Sunday (date.weekday()); the cron in course-outline-census.yml is '13 10 * * 0'
CENSUS_KINDS = ("outline_source", "outline_reread")
STALE_CAUSE = {
    "outline_source": "outcome not recorded: the outline census last covered this college on %s, and the nightly SLO "
                      "read skips a college with no route. The weekly census (course-outline-census.yml, Sundays about "
                      "2 AM PT) next runs on %s, and the recheck reads its result",
    "outline_reread": "outcome not recorded: the nightly SLO read has no reread to offer, and the outline census last "
                      "covered this college on %s. The weekly census (course-outline-census.yml, Sundays about 2 AM PT) "
                      "next runs on %s, and the recheck reads its result",
    "outline_read_fault": "outcome not recorded: no newer read of this college has been filed since the faulted read "
                          "of %s, and the reader fix that read needs is COBI's",
    "outline_verdict": "outcome not recorded: a recorded verdict holds the row and nothing reopens it on a schedule; the "
                       "verdict was recorded on %s",
    # A college the eLumen guest road loaded (its queue row carries `guest`, #5230): no census answers it, since its
    # catalog prints no SLOs; the new-only guest read moves it (S856, handoff 856 item 6).
    "outline_reread_guest": "outcome not recorded: this college's SLOs came by the eLumen guest read of tenant %s, and "
                            "its catalog prints none, so no outline census answers this row. The new-only guest read "
                            "(course-outcomes-read.yml: road guest, mode full, new_only) moves it, by dispatch",
    # A found, unloaded source waits on its load PR, which no schedule opens (COBIx on #4472): the row says so.
    "outline_source_found": "outcome not recorded: a source was found (as of %s) and is not loaded; nothing opens its "
                            "load on a schedule, so COBI's load PR under issue #4455 moves it",
}


def next_census(cdates):
    """The first scheduled census day (Sunday) after the newest census file, or None with no census on file."""
    days = sorted(d for d in cdates.values() if d)
    if not days:
        return None
    last = dt.date.fromisoformat(days[-1])
    return (last + dt.timedelta(days=(CENSUS_WEEKDAY - last.weekday() - 1) % 7 + 1)).isoformat()
AREA_BOT = {"exhibits": "Exhibits area bot", "subjects": "Subjects area bot", "common_crs": "Common CRs area bot",
            "courses": "Courses area bot", "programs": "Programs area bot"}


def seed_rows(root):
    out = []
    for rel in (SEEDS,) + MORE_SEEDS:
        out += _seed_file_rows(root, rel)
    return out


def _seed_file_rows(root, rel):
    path = os.path.join(root, rel)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    out = []
    for r in d.get("rows") or []:
        x = {k: v for k, v in r.items() if k not in ("match", "new_row", "first_match", "mid_links")}
        fr = dict(x.get("frees") or {})
        fr["n"] = fr.get("n") or 0
        fr["what"] = fr.get("what") or "items"
        x["frees"] = fr
        x["owner"] = x.get("owner") or AREA_BOT.get(x.get("area"), "COBI")
        x["recheck_on"] = x.get("recheck_on") or SEED_RECHECK
        x["examples"] = (x.get("examples") or [])[:3]
        # A note says why examples are few, only when they are (COBIx on #4077); a seed's own note keeps its own label.
        if len(x["examples"]) >= 2:
            x.pop("examples_note", None)
        x["key"] = x.get("key") or x.get("id")
        x["college"] = x.get("college") or "Statewide"
        x["from"] = x.get("from") or rel.replace(os.sep, "/")
        out.append(x)
    return out


FALSE_CN_QUEUE = os.path.join("kb", "coci_false_college_rows_dropped.json")


def false_college_rows(root):
    """A Citrus + Desert control number the ingest found but the pinned list does not hold: both rows are kept, and
    COBIx confirms it on live COCI before it is pinned (COBIx's review of #4108). One row per number, dated by the
    queue's first_seen; it leaves when the number is pinned or stops pairing."""
    path = os.path.join(root, FALSE_CN_QUEUE)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        q = json.load(f)
    out = []
    for u in q.get("unlisted_pairs") or []:
        cn = u["control_number"]
        out.append({"area": "skyview", "kind": "coci_false_college_unlisted", "id": "hunt-skyview-unlisted-" + cn,
                    "college": "College of the Desert", "source": "Live COCI, Control Number filter",
                    "reason": "%s is filed under both Citrus College (%s) and College of the Desert (%s) in the COCI list "
                              "export but is not on kb/reference/coci_false_college_rows.json, so both rows are kept"
                              % (cn, ", ".join(u.get("citrus") or []) or "no code", ", ".join(u.get("desert") or []) or "no code"),
                    "found_on": u.get("first_seen"), "recheck_on": recheck(u["first_seen"]) if u.get("first_seen") else None,
                    "owner": "COBIx", "pillar": "Collect", "examples": [cn],
                    "frees": {"n": 1, "what": "control numbers"},
                    "actions": ["Check the number on live COCI", "Desert alone: pin it with its evidence",
                                "Citrus's own course: leave it off the list"],
                    "key": "coci_false_college_unlisted|" + cn, "from": FALSE_CN_QUEUE.replace(os.sep, "/")})
    return out


LOW_RANK = {"outline_blocked_site"}
BLOCKED_PROGRAMS = os.path.join("kb", "reference", "blocked_program_colleges.json")


def blocked_outline_rows(root):
    """kb/_blocked_catalogs.py hunt_rows(): the blocked outline sites, none set aside (Sam, 2026-12-02)."""
    path = os.path.join(root, "kb", "_blocked_catalogs.py")
    if not os.path.exists(path):
        return []
    spec = importlib.util.spec_from_file_location("_blocked_catalogs", path)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod.hunt_rows(root) if hasattr(mod, "hunt_rows") else []


def blocked_program_rows(root):
    """One row per college in kb/reference/blocked_program_colleges.json while its committed summary still lists an
    Active program whose page was not found; the examples are those programs, read here, never typed in."""
    path = os.path.join(root, BLOCKED_PROGRAMS)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    out = []
    for c in d.get("colleges") or []:
        summ = os.path.join(root, "kb", "program_requirements_college", c["slug"], "summary.json")
        try:
            with open(summ, encoding="utf-8") as f:
                nf = json.load(f).get("not_found") or []
        except (OSError, ValueError):
            nf = None
        active = [p for p in (nf or []) if str(p.get("status") or "").startswith("Active")]
        if nf is not None and not active:
            continue   # a read succeeded: no Active program is left without its page
        host = c.get("blocked_host_programs") or {}
        npf = dict(c.get("no_page_found_programs") or {})
        if nf is not None:
            npf["count"] = len(active)   # recounted from the committed summary at every build
        # Two counts of two sets, each with its source (COBIx, 2026-12-02); they reconcile once his CSV is committed.
        counts = [{"label": "Programs on a blocked host", "count": host.get("count"), "source": host.get("source")},
                  {"label": "Active programs with no page found", "count": npf.get("count"), "source": npf.get("source")}]
        out.append({"kind": "programs_blocked_site", "area": "programs", "college": c["college"], "slug": c["slug"],
                    "source": "Program pages in the college's catalog",
                    "reason": c.get("reason") or "the site blocks automated reading",
                    "counts": counts, "counts_note": d.get("_reconcile"),
                    "found_on": c.get("found_on"), "recheck_on": c.get("recheck_on") or SEED_RECHECK,
                    "owner": c.get("owner") or "COBI",
                    "frees": {"n": host.get("count") or len(active), "what": "programs (on a blocked host, COBIx's count)"},
                    "if_recheck_fails": "a hand fetch in Sam's Collect lightning round",
                    "examples": ["%s %s (%s)" % (p.get("control_number"), p.get("title"), p.get("award")) for p in active[:3]],
                    "from": BLOCKED_PROGRAMS.replace(os.sep, "/") + " and kb/program_requirements_college/%s/summary.json" % c["slug"]})
    return out


SUBJECT_TITLES = os.path.join("kb", "status", "local_subject_titles.json")
NOT_READ_RULED = "2026-12-03"   # Sam, 2026-12-03, 2:56 PM PT, item 3 (the not_read reader hunt)
NOT_READ_RECHECK_DAYS = 14


def subject_not_read_rows(root):
    """One Subjects reader hunt row per not_read code in kb/status/local_subject_titles.json: the catalog was never read
    for it (Sam, 2026-12-03, 2:56 PM PT, item 3: "Keep not_read codes counted in a reader hunt row with a recheck date,
    so a reader miss doesn't vanish behind a generated title"). A generated title is for display; the row stays until a
    re-read takes the code's heading or a person saves a title, and the builder then stops calling it not_read."""
    path = os.path.join(root, SUBJECT_TITLES)
    if not os.path.exists(path):
        return []
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    ci = {c: i for i, c in enumerate(d.get("columns") or [])}
    if "title_state" not in ci:
        return []
    val = lambda r, k: r[ci[k]] if k in ci and ci[k] < len(r) else None
    out = []
    for c in d.get("colleges") or []:
        found = max((c.get("read_at") or "")[:10], NOT_READ_RULED)
        for r in c.get("rows") or []:
            if val(r, "title_state") != "not_read":
                continue
            code, gen = r[0], val(r, "generated") or {}
            n = max(val(r, "catalog_courses") or 0, val(r, "state_courses") or 0)
            why = ("The %s catalog read (%s) took no heading for %s, so its title is not read. It stays counted in the "
                   "Subjects to-check queue until a re-read prints its heading or a person saves a title"
                   % (c.get("catalog_year") or "current", (c.get("read_at") or "date not recorded")[:10], code))
            if gen.get("title"):
                why += "; the generated title %s (from %s) is for display only" % (gen["title"], gen.get("from") or "the builder")
            addr = val(r, "address")
            out.append({"area": "subjects", "pillar": "Collect", "kind": "subject_not_read", "college": c.get("college"),
                        "slug": c.get("slug"),
                        "source": "%s catalog %s%s" % (c.get("college"), c.get("catalog_year") or "", (", " + addr) if addr else ""),
                        "reason": why + ".", "found_on": found, "recheck_on": recheck(found, NOT_READ_RECHECK_DAYS),
                        "owner": AREA_BOT["subjects"],
                        "examples": [code + (" (generated: %s)" % gen["title"] if gen.get("title") else "")],
                        "frees": {"n": n, "what": "courses"}, "actions": ACTIONS,
                        "key": "subject_not_read|%s|%s" % (c.get("slug"), code), "from": SUBJECT_TITLES.replace(os.sep, "/")})
    return out


def courses_named(why):
    """How many courses the guard's sentences count (kb/_build_coci_lookup.py refusals()), 0 where none does. "900 of 142,084
    courses would leave" counts the whole list; "X would lose 30 of its 200 courses" counts one college, and colleges add up."""
    counts = lambda words: [int(n.replace(",", "")) for s in why for n in re.findall(words, s)]
    return max([sum(counts(r"([\d,]+) of its [\d,]+ courses"))] + counts(r"([\d,]+) of [\d,]+ courses"))


def courses_list_rows(root):
    """The row of the nights the daily build left the College Courses list as it was (kb/courses_list_night.py): the guard
    refused, or the build failed. A build item for COBI, rechecked by the next night's build, which takes it away when it
    writes the list or finds nothing to write. Its count is the guard's own, the courses at stake. A file that cannot be
    read gives the row too, and never stops the other hunts (COBIx on #6121)."""
    night = courses_list_night.on_file(root)
    if night is None:
        return []
    lost = not night
    if lost:
        day = courses_list_night.today()
        night = {"first_on": day, "last_on": day, "kind": "unreadable", "why": []}
    refused = night["kind"] == "refused"
    row = {"area": "courses", "pillar": "Build", "kind": "college_courses_list_not_rebuilt", "college": "Statewide",
           "id": "hunt-courses-college-courses-list-refused",
           "source": "The College Courses list (coci_lookup_data.js), which the daily build makes",
           "reason": "The daily build of %s %s the College Courses list: %s. The list keeps the courses of the last good build."
                     % (night["last_on"], "refused to write" if refused else "failed to write", "; ".join(w.rstrip(".") for w in night["why"])),
           "examples": [], "examples_note": "the build's log names each college that loses a course" if refused
           else "the build's log holds the whole error",
           "found_on": night["first_on"], "recheck_on": recheck(night["last_on"], NIGHTLY), "owner": "COBI (the nightly build)",
           "frees": {"n": courses_named(night["why"]), "what": "courses"},
           "actions": ["Mend the source that came back short", "Meant: name the export in LOSS_OK (kb/_build_coci_lookup.py)"]
           if refused else ["Fix the error the build stopped on"],
           "leaves_when": "The next nightly build that writes the list, or finds nothing to write, takes this row away.",
           "key": "college_courses_list_not_rebuilt|Statewide", "from": courses_list_night.FILE}
    if lost:
        row.update(reason="The record of the nightly College Courses build cannot be read, so whether the list is up to date is unknown.",
                   examples_note="the build's log says what it did with the list", actions=["Read the last daily build's log"],
                   leaves_when="The next nightly build writes the record new and takes this row away.")
    return [row]


def unit(x):
    """The unit a row's count is in, from the start of its `what`: courses, credentials, CR rows, programs and so on."""
    w = str(x["frees"].get("what") or "").lower()
    for u, words in (("courses", ("course",)), ("credentials", ("credential",)), ("CR rows", ("cr row",)),
                     ("programs", ("program", "no-list program")), ("addenda", ("addend",)), ("colleges", ("college",))):
        if w.startswith(words):
            return u
    return "other"


def by_unit(out):
    t = {}
    for x in out:
        t[unit(x)] = t.get(unit(x), 0) + x["frees"]["n"]
    return dict(sorted(t.items()))


def build(root=ROOT):
    kb = os.path.join(root, "kb")
    S = _scheduler()
    rows, _census = S.queue(kb)
    cen_rows = S.census(kb)[0] if hasattr(S, "census") else {}
    cdates = census_dates(kb)
    census_next = next_census(cdates)
    notes = S.ledger(kb)
    gains = S.reread_gains(kb) if hasattr(S, "reread_gains") else {}
    codes_of = S._record_codes(kb)
    found = SF.load(root)   # a source found and not loaded (#4455); live SLOs outrank it (the queue's skip is no-SLOs)
    paths = path_states(root)
    out = []
    for r in rows:
        name, why, state = r["college"], r.get("why") or "", r["state"]
        g = gains.get(r.get("slug")) or {}
        newest = (g.get("reads") or [{}])[-1]
        if r.get("waits_on") == "college":
            # The scheduler's own word (S881): a report the host marks not public is never asked for, so the row waits on
            # the college, dated by the census, and stands until a public report or an export arrives.
            out.append({"kind": "outline_not_public", "college": name, "source": "Course outlines (SLOs and objectives)",
                        "reason": why.split("no reread to offer: ", 1)[-1], "found_on": cdates.get(name),
                        "frees": {"n": (r.get("gap") if state == "gap" else r.get("courses")) or 0, "what": "courses"},
                        "from": "scripts/next_slo_colleges.py over kb/course_outline_index/"})
            continue
        if state == "trial" and "record a verdict in queue.json" in why:
            out.append({"kind": "outline_trial_quiet", "college": name, "source": "Course outlines, a 12-page trial",
                        "reason": why.replace("; record a verdict in queue.json", "") + ": the pages answer and print no SLOs; "
                                  "read them by eye, then a reader fix or a recorded verdict",
                        "found_on": r.get("trial_at"), "recheck_days": NIGHTLY,
                        "frees": {"n": r.get("courses") or 0, "what": "courses"},
                        "from": "scripts/next_slo_colleges.py, the trial's own rows"})
            continue
        if state == "trial" and r.get("hunt"):
            out.append({"kind": "outline_trial_blocked", "college": name, "source": "Course outlines, its recorded route",
                        "reason": why, "found_on": r.get("trial_at"), "recheck_days": NIGHTLY,
                        "frees": {"n": r.get("courses") or 0, "what": "courses"},
                        "from": "scripts/next_slo_colleges.py, the trial's own rows"})
            continue
        if state in ("index", "reindex"):
            # A public outline site with a route and no course index yet: a row, never silence (S770: Butte had none).
            c = cen_rows.get(name) or {}
            what = ("its outline report prints objectives under an Objectives heading and no SLOs, so the read "
                    "loads objectives and tries the site's other public reports for SLOs"
                    if c.get("slo_check") == "objectives_heading" else "the read loads what its outlines print")
            out.append({"kind": "outline_index", "college": name, "source": "Course outlines, %s" % (c.get("cor_url") or "its public outline site"),
                        "reason": "%s; %s" % (why, what), "found_on": cdates.get(name), "recheck_days": NIGHTLY,
                        "frees": {"n": r.get("courses") or 0, "what": "courses"},
                        "from": "scripts/next_slo_colleges.py, its index step"})
            continue
        if state == "gap" and r.get("trigger") and ("shows a read fault" in why or r.get("hunt")):
            fault = "shows a read fault" in why
            out.append({"kind": "outline_read_fault" if fault else "outline_no_gain", "college": name,
                        "source": "Course outlines, read run %s" % newest.get("run"),
                        "reason": why.split("; ", 1)[-1] if "; " in why else why,
                        "found_on": (newest.get("at") or "")[:10] or None, "recheck_days": NIGHTLY,
                        "frees": {"n": r.get("gap") or 0, "what": "courses"},
                        "from": "scripts/next_slo_colleges.py reread_gains() over the filed reads and load receipts"})
            if fault:
                out[-1]["examples"] = failed_pages(kb, newest.get("run"), r.get("slug"))
            continue
        if state in S.VERDICTS:
            v = notes.get(r["slug"]) or {}
            out.append({"kind": "outline_verdict", "college": name, "source": "Course outlines (SLOs and objectives)",
                        "reason": why, "found_on": str(v.get("on") or "")[:10] or None,
                        "frees": {"n": r.get("courses") or 0, "what": "courses"}, "from": "kb/course_outcomes/queue.json"})
        elif state == "skip" and name in SKIP_EXEMPT:
            continue   # a named exemption, with its reason: never a quiet skip
        elif state == "skip" and name in found:
            # A source found and not loaded (kb/reference/cor_source_found.json, #4455): its own kind, dated by the
            # find, never "no source" (MPC and Delta read "no source" for days after their hand-overs).
            f = found[name]
            out.append({"kind": "outline_source_found", "college": name,
                        "source": "Course outlines, %s" % (f.get("found") or "a source found"),
                        "reason": "a source was found (%s) and is not loaded yet" % (f.get("method") or "a route").replace("_", " "),
                        "found_on": f.get("found_on") or cdates.get(name), "evidence": f.get("evidence"),
                        # The registry dates few finds; the census date stands in, and the row says which it is.
                        "found_on_basis": "found" if f.get("found_on") else "census",
                        "frees": {"n": r.get("courses") or 0, "what": "courses"},
                        "from": "kb/reference/cor_source_found.json (generated from kb/reference/college_collection_paths.json)"})
        elif state == "skip":
            # Every skip is a hunt row (COBIx on #4110: Yuba and Woodland were skipped with none), whatever its reason.
            out.append({"kind": "outline_source", "college": name, "source": "Course outlines (SLOs and objectives)",
                        "reason": why, "found_on": cdates.get(name), "path_state": paths.get(name),
                        "frees": {"n": r.get("courses") or 0, "what": "courses"},
                        "from": "scripts/next_slo_colleges.py over kb/course_outline_census/"})
        elif state == "gap" and not r.get("trigger") and "no reread to offer" in why:
            out.append({"kind": "outline_reread", "college": name, "source": "Course outlines (SLOs and objectives)",
                        # "Loaded" only where the live count holds an SLO: a load receipt can name a college for a
                        # misfiled row alone (S770: SBCC, one Bakersfield course filed under it, 0 live).
                        "reason": ("SLOs are loaded with courses left, and " if r.get("have") else
                                   "no SLO is on an Active-program course yet (a load receipt names it), and ")
                                  + why.split("no reread to offer: ", 1)[-1],
                        "found_on": cdates.get(name), "frees": {"n": r.get("gap") or 0, "what": "courses"},
                        **({"guest": r["guest"]} if r.get("guest") else {}),
                        "from": "scripts/next_slo_colleges.py over kb/status/commons_data.json"})
    out.extend(outline_rows(kb))
    slug_of = {r["college"]: r.get("slug") for r in rows}
    for x in out:
        x["recheck_on"] = recheck(x["found_on"], x.pop("recheck_days", RECHECK_DAYS)) if x["found_on"] else None
        if not x["recheck_on"]:   # no recorded date: the default recheck, said as such (S764)
            x["recheck_on"], x["recheck_basis"] = SEED_RECHECK, "default: no date recorded"
        elif x["kind"] == "outline_reread" and x.get("guest"):
            # The census never answers a guest-loaded college: the row names the guest read from the start, and its
            # date is the later of its recheck and the next census, taken from the files alone so --check stays
            # deterministic; recheck_was only where the date moved (COBIx on #5234; tests/commons_hunts.test.js (1)).
            x["recheck_cause"] = STALE_CAUSE["outline_reread_guest"] % x["guest"]
            if census_next and x["recheck_on"] < census_next:
                x["recheck_was"], x["recheck_on"] = x["recheck_on"], census_next
        elif x["kind"] in CENSUS_KINDS and census_next and x["recheck_on"] < census_next:
            x["recheck_was"], x["recheck_cause"] = x["recheck_on"], STALE_CAUSE[x["kind"]] % (x["found_on"], census_next)
            x["recheck_on"] = census_next
        elif x["kind"] == "outline_source_found":
            # A found, unloaded source waits on a load PR no schedule opens (#4455). Its row says so from the start
            # and takes the first census Sunday after both its find's recheck and the next census: a date taken
            # from the files alone, so --check stays deterministic and the date moves when a census lands (main went
            # red on 2026-12-14 when six finds' 2026-12-13 rechecks passed with no cause and no census had landed).
            # When the census runs on time this lands a week past the next census, on purpose: telling a stale
            # census_next from a current one needs today's date, which --check must not read (COBIx on #4748, S807).
            x["recheck_was"], x["recheck_cause"] = x["recheck_on"], STALE_CAUSE[x["kind"]] % x["found_on"]
            x["recheck_on"] = next_census({"at": max(x["recheck_on"], census_next or "")})
        elif x["kind"] in STALE_CAUSE and x["kind"] not in CENSUS_KINDS and x["recheck_on"] < RECHECK_FLOOR:
            x["recheck_was"], x["recheck_cause"] = x["recheck_on"], STALE_CAUSE[x["kind"]] % x["found_on"]
            x["recheck_on"] = RECHECK_FLOOR
        x["owner"] = (PATH_OWNER.get(x.get("path_state")) if x["kind"] == "outline_source" else None) or OWNER.get(x["kind"], "COBI")
        # A reader bug is Sky's build item, never one of Sam's Collect items (COBIx, 2026-12-02, 6:35 AM PT).
        x["pillar"] = "Build" if x["kind"] in ("outline_read_fault", "outline_trial_quiet") else "Collect"
        if "examples" not in x:
            slug = slug_of.get(x["college"])
            x["examples"] = sorted((codes_of([slug]).get(slug) or []))[:3] if slug else []
        x["actions"] = ACTIONS
        x["key"] = "%s|%s" % (x["kind"], x["college"])
    # The area bots' seeds: a college seed folds into that college's outline row; the rest stand as rows.
    outline_by_college = {}
    for x in out:   # the college's largest outline row takes a folded seed (COBIx on #4077)
        if x["kind"].startswith("outline_") and x["frees"]["n"] >= outline_by_college.get(x["college"], {"frees": {"n": -1}})["frees"]["n"]:
            outline_by_college[x["college"]] = x
    by_key = {x["key"]: x for x in out}
    for sd in seed_rows(root):
        # A seed that names a derived row's key in "rewords" restates that row's wait where the derived reason is
        # stale (Mt. SAC, S765: its census reason predates Pedro's WebCMS extract; COBIx on #4096). It keeps the row's
        # frees and examples, and says which seed reworded it.
        target = by_key.get(sd.get("rewords") or "")
        if target:
            for k in ("source", "reason", "found_on", "owner", "recheck_on", "awaits_college", "awaits_why", "awaits_n"):
                if sd.get(k):
                    target[k] = sd[k]
            target["reworded_by"] = sd["key"]
            target.pop("recheck_basis", None)
            continue
        host = outline_by_college.get(sd["college"]) if sd["kind"].startswith("outline_") else None
        if host:
            host.setdefault("also", []).append({k: sd.get(k) for k in ("key", "source", "reason", "owner", "recheck_on")}
                                               | {k: sd[k] for k in ("awaits_college", "awaits_why", "awaits_n") if sd.get(k)})
            # An earlier seed date never pulls a row back to the recheck it already marked as passed (recheck_was):
            # Foothill's 404 seed (2026-12-04) undid its read fault's floor and left recheck_on == recheck_was (S769).
            # A found source's row is driven by its load PR (COBIx on #4472): a seed keeps its own date in "also".
            if sd["recheck_on"] and (not host.get("recheck_on") or sd["recheck_on"] < host["recheck_on"]) \
                    and sd["recheck_on"] > host.get("recheck_was", "") and host["kind"] != "outline_source_found":
                host["recheck_on"] = sd["recheck_on"]
            continue
        out.append(sd)
    # The blocked outline sites the Nov 20 order set aside, and the colleges whose program pages are blocked (S764).
    # The item 1 sort's row for a college (S765, kb/_item1_round.py) counts the same programs as its blocked-host row
    # (kb/reference/blocked_program_colleges.json: Crafton Hills, Cerro Coso, Clovis), so it folds into that row under
    # "also" and the programs are counted once; the blocked-host row names the sort's programs as its examples, the
    # programs it counts (COBIx on #4089: Crafton Hills' 04823, 04829, 04840, never the Teachout 30347).
    item1 = {x["college"]: x for x in out if x.get("kind") == "programs_item1_page_not_found"}
    for x in blocked_outline_rows(root) + blocked_program_rows(root):
        if x["kind"] == "programs_blocked_site" and x["college"] in item1:
            sd = item1.pop(x["college"])
            out.remove(sd)
            x["examples"] = sd["examples"]
            x["counts_note"] = "%s Reconciled: kb/reference/programs/item1_reconcile.md." % (x.get("counts_note") or "")
            x.setdefault("also", []).append({k: sd.get(k) for k in ("key", "source", "reason", "owner", "recheck_on")})
        if "examples" not in x:
            slug = x.get("slug") or slug_of.get(x["college"])
            x["examples"] = sorted((codes_of([slug]).get(slug) or []))[:3] if slug else []
        x.update(pillar="Collect", actions=ACTIONS, key="%s|%s" % (x["kind"], x["college"]))
        out.append(x)
    out.extend(false_college_rows(root))
    out.extend(subject_not_read_rows(root))
    out.extend(courses_list_rows(root))
    for x in out:
        if len(x.get("examples") or []) < 2 and not x.get("examples_note"):
            x["examples_note"] = "one item" if len(x.get("examples") or []) == 1 else "no examples on file yet"
        for y in [x] + (x.get("also") or []):
            y["owner"] = shown_owner(y.get("owner"))
            y.update({k: shown_words(y[k]) for k in SHOWN if isinstance(y.get(k), str)})
            if isinstance(y.get("examples"), list):
                y["examples"] = [shown_words(e) if isinstance(e, str) else e for e in y["examples"]]
            for z, k in [(y.get("frees"), "what")] + [(c, "source") for c in y.get("counts") or []]:
                if isinstance(z, dict) and isinstance(z.get(k), str):
                    z[k] = shown_words(z[k])
        x["recheck_on"] = x.get("recheck_on") or SEED_RECHECK
    # Ranked by what each frees; a LOW_RANK kind sits below every other row (Sam, 2026-12-02: the blocked outlines rank
    # below the catalog and program hunts).
    out.sort(key=lambda x: (x["kind"] in LOW_RANK, -x["frees"]["n"], x["college"], x["kind"], x["key"]))
    kinds = {}
    for x in out:
        k = kinds.setdefault(x["kind"], {"rows": 0, "frees": 0})
        k["rows"] += 1
        k["frees"] += x["frees"]["n"]
    return {"_what": "Every source COBI cannot reach or read by machine: one Collect hunt row each, with its reason, the "
                     "date the reason was recorded, a recheck date and what it frees (ruling, 2026-12-02, 3:31, 4:37 and "
                     "4:38 AM PT). Written by kb/_collect_hunts.py from committed files; nothing here is hand-kept.",
            "_rule": "A row leaves when a read succeeds (its source stops naming it) or a person resolves it. A recheck "
                     "date is %d days after the reason was recorded; a row with no recorded date says so." % RECHECK_DAYS,
            "totals": {"rows": len(out), "frees": sum(x["frees"]["n"] for x in out if unit(x) == "courses"),
                       "frees_by_unit": by_unit(out), "kinds": kinds},
            "rows": out}


def dump(doc):
    return json.dumps(doc, ensure_ascii=False, indent=1) + "\n"


def main(argv):
    text = dump(build())
    path = os.path.join(ROOT, OUT)
    if "--check" in argv:
        if not os.path.exists(path) or open(path, encoding="utf-8").read() != text:
            print("STALE: %s. Run python3 kb/_collect_hunts.py" % OUT)
            return 1
        print("ok: %s is current" % OUT)
        return 0
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    d = json.loads(text)
    print("%d hunt rows, freeing %d courses; %s" % (d["totals"]["rows"], d["totals"]["frees"], json.dumps(d["totals"]["frees_by_unit"])))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
