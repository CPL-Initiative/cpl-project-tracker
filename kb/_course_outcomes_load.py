#!/usr/bin/env python3
"""Course outcomes load: the filed read into course_outcomes, insert-only, with a receipt.

Sam, Open Asks Sheet 70 card 3 (2026-10-12 20:42Z): "Every course in the loaded
records", SLOs kept by college and course. kb/_course_outcomes_read.py files what
each outline prints (kb/course_outcomes/<host>/read_<run>_p<i>of<n>.json); this
script turns each course into one row per college whose loaded program records
name it, and posts them a batch at a time to course_outcomes_load()
(chatbox/supabase_course_outcomes.sql), which inserts a block the table does not
hold and touches nothing already there. The service key is the only key it takes.

The receipt (kb/receipts/course_outcomes_<host>_<load run>.json) files every id
the load inserted and the statement that deletes them, so a load rolls back from
its receipt (Rule 10 a2).

--kind objective posts the objective rows only (the objectives reread, S649): the reread's SLO rows are held back
and counted in the receipt (held_back), so an SLO block that changed since its first load is never posted beside
the loaded one by an objectives load. The load is insert-only either way: an objective row never replaces an SLO row.
A kind= load also names, by college, each row it holds back for a course the table holds no row of that kind for
(held_back_never_posted_rows, S880). A later read can hold SLOs the first read missed: the objectives loads of November
2026 held back the only SLOs on file for 400 courses at four colleges (San Diego City, Mesa and Miramar, Las Positas),
and their receipts gave one count that did not tell them from rows already live.

--kind missing posts, of both kinds, only the rows of a course the table holds no row of that kind for (S881; the lead,
2026-12-31: objectives and SLOs next, first at the 18 colleges that hold SLOs and no objectives of their own). An
outline read prints both kinds for every course, and a block posted today ranks as the current one, so an ordinary
load would put a second SLO block over each one the college already holds. This one adds what is missing and leaves
the rest: the log and the receipt name every course it skips, by kind, with the reason (left_rows), and the queue never
offers them again.

--kind missing_slo is the same load for SLOs alone, for a college whose outlines print SLOs and no list of objectives
(Diablo Valley). What one prints in that place, a form note, is held back and named on the receipt.

A statewide substitute (STAND_IN_FLAGS, kb/loaded_outranks_notes.py) is the Chancellor's Office's own text for a common
course, filed where a college had none. It is never the college's row: it holds no load back, and the college's own
block, a row of its own with its own source, is the newer one, so every page and count shows it from then on. The log
and the receipt name each course whose substitute gives way (statewide_gives_way_rows). The substitute stays in the
table beneath, so the undo line brings it back to the page (S881).

One outline for a family of courses (Chaffey's GEOG 16ABC) also loads under each course it is for, GEOG 16A, 16B and 16C,
flagged family_outline (family_rows, S881). A course with an outline of its own keeps that one. The receipt's
family_outlines says how many rows this gave, which ones were held, and which courses stand under another title.

A course its college renamed takes the outline on file under the newer code (renamed_rows, S881): Riverside City College's
HIS 2 from HIST 2, flagged renamed_outline. Every load does it for the courses of its own rows, once the table has said which
courses hold an outline of their own; host=renamed_outlines does it once for every outline already on file, and reads no page.
The undo, for every such row: select public.course_outcomes_delete_by_flag('renamed_outline', false).

A course that lacks SLOs or objectives takes them from its college's outline of the same title under another code
(same_title_rows, S881): San Joaquin Delta's ELECT 112, noncredit, from ELECT 12. kb/course_key.py holds the rule and the
measure behind its confidence. host=same_title_outlines does it once, from the table, and no other load does.
The courses it asks for are the Active list's: those on a program the state holds as Active, Approved or Active - Teachout Only
(KEEP_STATUS, chatbox/build_program_courses.py), so Las Positas's KIN AF1, on Approved programs alone, takes AF 1's lists. An
outline filed with no title is known by the state's title for its code. A plan for this load is its own --dry, or the log of a
run its ceiling refused: a query written beside it asked for Active programs and printed titles alone, and gave 513 rows of 856.
The undo, for every such row: select public.course_outcomes_delete_by_flag('same_title_outline', false).

Before it posts, the load reads the table for the read runs it carries and holds a re-parsed block: one whose
college, course, kind, page and read run are live under another text that this load no longer files (S866n,
2026-12-23). The receipt names each one with the live ids (reparsed_held_rows); replacing the old text is a guarded
change through a reviewed PR, never this load's. If the table cannot be read, nothing is posted.

It then reads the table by college and looks at each block the table lacks whose course and kind are live from
another read run (S872n, 2026-12-24). A block posted today ranks as the current one (readers rank a row by its
loaded_at), so an older read's block is held when a newer read's row is live (older_read_held_rows), and a newer
read's block is posted and named with the row it now stands beside (beside_other_read_rows).

Usage (runner): python3 kb/_course_outcomes_load.py --host rccd
                python3 kb/_course_outcomes_load.py --host rccd --dry   (counts, no post)
                python3 kb/_course_outcomes_load.py --host rccd --kind objective   (the objectives reread)
                python3 kb/_course_outcomes_load.py --host elumen_cabrillo --kind missing   (what the college lacks)
                python3 kb/_course_outcomes_load.py --host elumen_dvc --kind missing_slo   (the SLOs it lacks, alone)
                python3 kb/_course_outcomes_load.py --host renamed_outlines   (renamed courses, from the outlines on file)
                python3 kb/_course_outcomes_load.py --host same_title_outlines   (one title under two codes, the same way)
"""
from __future__ import annotations

import argparse
import collections
import csv
import functools
import glob
import gzip
import hashlib
import importlib.util
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _course_outcomes_headings import (AFTER_WORDS, MOVED, OTHER_COURSE_FLAG, PAGE_WORDS_WHY, SHORT, TOPIC,  # noqa: E402
                                       other_course_marks, settle_lists, slos_from_list_marks)
from _outcome_read_order import _NEVER, _run, _when, newest_runs, read_ranks  # noqa: E402
from course_key import (BOTH_NONCREDIT, COLLEGE_PAGE, COMMON_NUMBER, CONTROL_NUMBER, CREDIT_AND_NONCREDIT,  # noqa: E402
                        LEVELS, MIS_FILE, OTHER_SUBJECT, SAME_SUBJECT, SAME_TITLE_PAIRS, SAME_UNITS, TITLE_AND_NUMBER,
                        UNITS_UNKNOWN, family_members, family_names, fold, prefixes_for, raw_key, renamed_names, renumbered,
                        same_title_class, same_title_confidence, same_title_percent, state_spelling, subject_and_number,
                        title_words)
from loaded_outranks_notes import STAND_IN_FLAGS, counts_toward_loaded  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "course_outcomes")
RECEIPTS = os.path.join(HERE, "receipts")
RECORDS = os.path.join(HERE, "program_requirements_college")
SUPABASE_URL = os.environ.get("SUPABASE_URL", "https://hvuwhnbuahrtptokpqfh.supabase.co").rstrip("/")
LOAD_RPC = "rpc/course_outcomes_load"
# The college codes an integrated outline prints under College:, by host. A course
# is kept for each college its outline names; an outline that names none is kept
# for the colleges whose loaded records name it.
OFFERED_AT = {"rccd": {"RIV": "Riverside City College", "MOV": "Moreno Valley College",
                       "NOR": "Norco College"}}
# The colleges an All Fields report names as its outcome groups, by host (SDCCD keeps
# each college's SLOs under its own Group Title; trial 38350787486). A group whose
# title is not here is skipped with its reason, never guessed.
GROUPS = {"sdccd": {"City": "San Diego City College", "Mesa": "San Diego Mesa College",
                    "Miramar": "San Diego Miramar College"}}
# A host folder whose outline report prints each SLO as its own untitled entry in an All Fields-style list: the reader
# files each entry as a group with no title (groups_from_html), and the load joins a page's untitled entries, in the
# order printed, into the one SLO block of the colleges whose records name the course, its objectives beside them.
# Irvine Valley's Official Course Outline of Record (198) on Saddleback's host (trial 44910471774, 12 of 12; S697). A
# page that carries one titled group keeps the GROUPS rule.
UNTITLED_GROUPS = {"saddleback": {"198"}}
BATCH = 200


def group_titles(host: str, slugs) -> dict[str, str]:
    """{slug: the title its SLO group carries on this host's outlines} for the slugs GROUPS names; {} on a host whose
    outlines print one list for every college. The new-only read and the queue count a district outline by it, so
    Mesa's SLOs never stand in for City's."""
    titles = {college: title for title, college in (GROUPS.get(host) or {}).items()}
    named = {slug: college_of(slug) for slug in slugs} if titles else {}
    return {slug: titles[college] for slug, college in named.items() if college in titles}


def untitled_groups(host: str, row: dict) -> bool:
    """Whether the load joins this row's groups into one block for the colleges its records name: a report
    UNTITLED_GROUPS names at this host folder, every group untitled."""
    groups = row.get("groups") or []
    rid = (urllib.parse.parse_qs(urllib.parse.urlparse(row.get("report") or "").query).get("reportId") or [""])[0]
    return rid in UNTITLED_GROUPS.get(host, set()) and bool(groups) and not any(g.get("group") for g in groups)


# A filed SLO or objective with no letter in it is no outcome: report 198's pages that print no Outcome Text entry
# file the summary table's "123" (12 of Irvine Valley's 866 SLO rows, read 44913397609), and Saddleback's ARCH 10 a
# "#1" (S691). The load drops such a line, and a row left with none, and counts both (DROPPED, logged per load); the
# filed read stays as read, so no parser change and no recall gate moves (the conductor, S697).
LETTER = re.compile(r"[^\W\d_]")
DROPPED = {"lines": 0, "rows": 0}
ROWS_IN = {"rows": 0}  # the read rows rows_from saw, for --dry's rows in / filed / skipped line
# A line that is only a section heading ("Course Outcomes", "SLO:") or the page's own word (its button "Toggle", another
# section's lines, an empty field's "N/A") is no outcome (S880), and neither is the outline form's own (its help text, a
# lead-in, "PART 2:"; S881). The readers drop it by the rules in
# kb/_course_outcomes_headings.py; the load runs the same rules on the reads filed before them, which stay as read.
# HEADINGS: {(college, kind, what became of the lines after it): [lists, heading lines, other lines that left with
# them]}; PAGE_WORDS: {(college, kind, why): [lists, lines]}; ENDS_JOINED, the ends of sentences a page broke in two,
# joined to the line above: {(college, kind): [lists, lines]}. All print per load; a list left empty is a skip with its
# reason.
HEADINGS: dict[tuple, list[int]] = {}
PAGE_WORDS: dict[tuple, list[int]] = {}
ENDS_JOINED: dict[tuple, list[int]] = {}
LABELS_OFF: dict[str, list[int]] = {}   # {college: [lists, labels]} taken from before an outcome (_labels_off)
# Two more cases from San Diego College of Continuing Education's All Fields report (4), trial 45017581874 (S703).
# Its Student Learning Objectives field lists each objective under an "Objective Text" label, and the field's Legacy
# Data subfield follows: on most pages (AUTO 411, HLTH 605) a numbered paragraph repeating the objectives above it,
# so a block whose objectives come first ends at the Legacy Data heading (that line and every line after it). Where
# the field prints no Objective Text entry (HMID 535) the paragraph is the page's only copy of its objectives
# (d-legacy-objectives-kept-when-only-copy-s703): the load drops the heading alone and loads the paragraph, one
# objective per number where it numbers them 1, 2, 3 in order, the lead-in before "1." left out. And HSDP 403's one
# entry reads "See specific course outline.": a line that only points to another outline drops. The filed read stays
# as read, so no parser change and no recall gate moves (as d-outline-load-strips-letterless-lines-s697).
FIELD_END = re.compile(r"^\s*legacy data\s*:?\s*$", re.I)
POINTER = re.compile(r"^\s*see (the )?(specific |individual )?course outlines?\.?\s*$", re.I)
NUMBERED = re.compile(r"(?:^|(?<=\s))(\d{1,2})[.)]\s+")
# Five label cases on Peralta's lan.curriqunet.com, full read 45031089800 (S713; d-peralta-load-cleans-labels-first-
# s713). The load cleans them at the lan folder only (LABEL_CLEAN_HOSTS), so no other host's load or re-post changes;
# the filed read stays as read, so no parser change and no recall gate or fingerprint moves (as
# d-outline-load-strips-letterless-lines-s697). (1) A leading ": " the Exit Skills field prints before an item is
# stripped (233 lines). (2) The SCANS framework a page appends to its objectives (284 lines in 38 blocks; College
# of Alameda AMT 058: "SCANS Competencies:", "Competency #3: Information", "Skill #1: Basic Skills"): a SCANS heading,
# a "Competency #N" or "Skill #N" line, or a "Scans competency No. N" line opens a run; it and every line after it that
# begins with a SCANS framework term drop, and the run ends at the first line that does not (Laney ECT 015 keeps the
# three objectives printed after its SCANS lines). A line that only names SCANS inside an objective ("Utilize and
# incorporate SCANS Competencies into the occupational learning experience:") stays. (3) A line that is only a "Part
# N" heading (Laney ARTH C1100 "Part 2", the trial's one wrong row) drops; "Part 1:: <text>" (COMM C1004) loses the
# label and keeps its text, which is the objective (26 lines; since S881 every host's bare "Part N" leaves first, by the
# shared rule, which takes 24 of them). (4) A line that is only a placeholder ("None", "N/A", "y") drops (8 lines; since
# S880 every host's "None" and "N/A" leave first, by the shared rule, which takes 7 of them). (5) A line that is only a
# curriculum system's note to its editors drops (12 lines: College of
# Alameda ENGL C1001 "Won't delete", Laney COSM 223 "META won't allow delete.", COSM 220L "duplicate to be removed").
# A block left with nothing loads nothing and is listed as a skip (7 blocks).
LABEL_CLEAN_HOSTS = {"lan"}
LABEL_CLEANED = {"colon": 0, "scans": 0, "part": 0, "placeholder": 0, "note": 0, "rows": 0}
LEAD_COLON = re.compile(r"^\s*:+\s*")
SCANS_OPEN = re.compile(r"^(scans\s+competenc\w*\s*:?\s*(competency\s*#\s*\d+.*)?|(competency|skill)\s*#\s*\d+\s*:?.*|"
                        r"scans\s+(competency\s+)?(no\.?\s*)?\d+\b.*)$", re.I)
SCANS_TERM = re.compile(
    r"^(information|interpersonal|technology|resources|systems|basic skills|thinking skills|personal qualities|"
    r"knowledge of industry|works with|acquires? and|organizes? and|interprets? and|uses? computers|selects? "
    r"technology|appl(y|ies) technology|maintains? and troubleshoots?|understands? systems|monitors? and corrects?|"
    r"improves? or designs?|participates? as|teaches? others|serves? clients|exercises? leadership|negotiates?|time|"
    r"money|materials?|human resources|reading|writing|arithmetic|mathematics|listening|speaking|creative thinking|"
    r"decision[- ]making|problem solving|seeing things|knowing how to learn|reasoning|responsibility|self-esteem|"
    r"sociability|self-management|integrity|displays? responsibility)\b", re.I)
PART_LABEL = re.compile(r"^part\s*\d+\s*:*\s*", re.I)
PLACEHOLDER = re.compile(r"^(none|n/?a|not applicable|tba|tbd|[a-z])\.?$", re.I)
SYSTEM_NOTE = re.compile(r"^((meta )?won['’]?t (allow )?delete|duplicate to be removed)\.?$", re.I)


def label_clean(block: dict) -> dict | None:
    """The block with the five lan label cases cleaned (LABEL_CLEAN_HOSTS): a leading ": " stripped, a SCANS run, a
    bare "Part N" heading, a placeholder line and a system note dropped, a "Part N:" label stripped from the text it heads. Its
    fingerprint and shape are taken from what is left; the block itself when nothing changes; None when no line is
    left (counted in LABEL_CLEANED["rows"])."""
    items = block.get("outcomes") or []
    maps = block.get("maps_to")
    aligned = isinstance(maps, list) and len(maps) == len(items)
    outs, kept_maps, in_scans, changed = [], [], False, False
    for i, raw in enumerate(items):
        text = raw or ""
        if LEAD_COLON.match(text):
            text = LEAD_COLON.sub("", text)
            LABEL_CLEANED["colon"] += 1
        bare = text.strip()
        if SCANS_OPEN.match(bare) or (in_scans and SCANS_TERM.match(bare)):
            in_scans = True
            LABEL_CLEANED["scans"] += 1
            changed = True
            continue
        in_scans = False
        if PART_LABEL.match(bare):
            rest = PART_LABEL.sub("", bare)
            LABEL_CLEANED["part"] += 1
            changed = True
            if not rest:
                continue
            text = rest
        if SYSTEM_NOTE.match(bare):
            LABEL_CLEANED["note"] += 1
            changed = True
            continue
        if PLACEHOLDER.match(bare):
            LABEL_CLEANED["placeholder"] += 1
            changed = True
            continue
        changed = changed or text != raw
        outs.append(text)
        if aligned:
            kept_maps.append(maps[i])
    if not changed:
        return block
    if not outs:
        LABEL_CLEANED["rows"] += 1
        return None
    return {**block, "outcomes": outs, "maps_to": kept_maps if aligned else maps, "fingerprint": fingerprint(outs),
            "shape": "list" if len(outs) > 1 else "paragraph"}


def numbered_items(text: str) -> list[str] | None:
    """A paragraph's numbered objectives ("... to: 1. Adhere ... 2. Sew ..."), each without its number, when it
    numbers two or more of them 1, 2, 3 in order; None otherwise, and the paragraph loads whole."""
    marks = list(NUMBERED.finditer(text or ""))
    if len(marks) < 2 or [int(m.group(1)) for m in marks] != list(range(1, len(marks) + 1)):
        return None
    ends = [m.start() for m in marks[1:]] + [len(text)]
    out = [text[m.end():e].strip() for m, e in zip(marks, ends)]
    return out if all(LETTER.search(o) for o in out) else None


def no_letterless(block: dict) -> dict | None:
    """The block with every line that holds no letter dropped, and a line that only points to another outline
    (POINTER), its maps_to entries with each; a Legacy Data heading after the block's objectives ends it, and one
    that opens the block is dropped alone, its paragraph split by its numbers (FIELD_END, numbered_items; S703).
    Its fingerprint and shape are taken from what is left; the block itself when none drops; None when no line is
    left."""
    items = block.get("outcomes") or []
    if items and FIELD_END.match(items[0] or ""):
        legacy = []
        for o in items[1:]:
            legacy += numbered_items(o) or [o]
        DROPPED["lines"] += 1
        if not legacy:
            return None
        return no_letterless({**block, "outcomes": legacy, "maps_to": None, "fingerprint": fingerprint(legacy),
                              "shape": "list" if len(legacy) > 1 else "paragraph"})
    end = next((i for i, o in enumerate(items) if FIELD_END.match(o or "")), len(items))
    keep = [i for i, o in enumerate(items[:end]) if LETTER.search(o or "") and not POINTER.match(o or "")]
    if len(keep) == len(items):
        return block
    DROPPED["lines"] += len(items) - len(keep)
    if not keep:
        return None
    outs = [items[i] for i in keep]
    maps = block.get("maps_to")
    if isinstance(maps, list) and len(maps) == len(items):
        maps = [maps[i] for i in keep]
    return {**block, "outcomes": outs, "maps_to": maps, "fingerprint": fingerprint(outs),
            "shape": "list" if len(outs) > 1 else "paragraph"}


def why_all_dropped(block: dict) -> str:
    """Why the load dropped every line of a filed block: a bare number (the S697 reason), or a field heading and
    what follows it, or a pointer to another outline (S703)."""
    items = block.get("outcomes") or []
    if not any(LETTER.search(o or "") for o in items):
        return "every filed line holds no letter (a bare number)"
    return "every filed line holds no letter, is a Legacy Data heading or a line after it, or points to another outline"


def shared_folder_problem(host: str, slugs: list[str]) -> str | None:
    """Why a load names too few colleges: a host folder holding complete reads of two or more college sets
    (Saddleback's and Irvine Valley's under saddleback, the Coast district's under cccd) loads only with slugs=, or
    its receipt's key-scoped rollback would name every college's rows in the folder (second reader on #3642)."""
    sets = {_slug_set(d) for _, d in _heads(host) if d.get("complete")}
    if not slugs and len(sets) > 1:
        return ("%s holds the reads of %s: name the college with slugs=" % (host, "; ".join(
            sorted(",".join(sorted(s)) for s in sets))))
    return None
ONE_KIND = ("slo", "objective")     # a load of one kind: a later load can post the rows it holds back
MISSING = ("missing", "missing_slo")  # a load of only what the college lacks: both kinds, or its SLOs alone
KINDS = ("all",) + ONE_KIND + MISSING
KEEPS = {**{k: k for k in ONE_KIND}, "missing_slo": "slo"}   # a load that posts one kind -> that kind


def only_kind(rows: list[dict], kind: str) -> tuple[list[dict], int]:
    """The rows of the kind a load keeps ("all" and "missing" keep every row), and how many were held back."""
    if kind not in KEEPS:
        return rows, 0
    kept = [r for r in rows if r["kind"] == KEEPS[kind]]
    return kept, len(rows) - len(kept)


def _posted_key(college, code, kind) -> tuple:
    return (college, fold(raw_key(code) or ""), kind or "slo")


def posted_on_receipts() -> tuple[set, list[dict]]:
    """({(college, course key, kind)} of every row a filed load receipt inserted, the receipts). It needs no table read.
    A load rolled back later still counts here, so the load itself asks the table (never_posted with its live rows)."""
    posted, receipts = set(), []
    for path in sorted(glob.glob(os.path.join(RECEIPTS, "course_outcomes_*.json"))):
        d = json.load(open(path))
        if not isinstance(d, dict):
            continue
        receipts.append(d)
        posted |= {_posted_key(k.get("college"), k.get("course_code"), k.get("kind")) for k in d.get("inserted_keys") or []}
    return posted, receipts


def never_posted(rows: list[dict], host: str, posted: set) -> list[dict]:
    """Of the rows a kind= load holds back, those whose college, course and kind are not in posted, each named once. A
    plan can have moved a row's code after it was posted (code_moves), so a row counts as posted under either code."""
    before: dict[str, set] = {}
    for old, p in code_moves(host).items():
        before.setdefault(p["new_code"], set()).add(old)
    out, seen = [], set()
    for r in rows:
        codes = {r["course_code"]} | before.get(r["course_code"], set())
        if (r["college"], r["course_code"], r["kind"]) in seen or any(
                _posted_key(r["college"], c, r["kind"]) in posted for c in codes):
            continue
        seen.add((r["college"], r["course_code"], r["kind"]))
        out.append({"college": r["college"], "course_code": r["course_code"], "kind": r["kind"],
                    "read_run": str(r["read_run"]), "source_url": r["source_url"], "items": len(r["outcomes"])})
    return out


def own_keys(live: dict[tuple, list[dict]]) -> set:
    """The (college, course key, kind) of each course the table holds a row of the college's own for, from
    live_courses(). A misfiled row and a statewide substitute are not one (kb/loaded_outranks_notes.py)."""
    return {_posted_key(*k) for k, there in live.items() if any(counts_toward_loaded(x.get("flags")) for x in there)}


def missing_only(rows: list[dict], host: str, held: set) -> tuple[list[dict], list[dict]]:
    """(the rows a kind=missing load posts, the rows it leaves): posted are those of a course and kind not in held."""
    lacks = {(x["college"], x["course_code"], x["kind"]) for x in never_posted(rows, host, held)}
    post, left = [], []
    for r in rows:
        (post if (r["college"], r["course_code"], r["kind"]) in lacks else left).append(r)
    return post, left


WHY_LEFT = {"slo": "the college's own SLOs are on file and stay the current ones",
            "objective": "the college's own objectives are on file and stay the current ones"}


def left_rows(left: list[dict]) -> list[dict]:
    """Every course a kind=missing load skips, by college and kind, with the reason: for the log and the receipt."""
    codes: dict[tuple, set] = {}
    for r in left:
        codes.setdefault((r["college"], r["kind"]), set()).add(r["course_code"])
    return [{"college": c, "kind": k, "why": WHY_LEFT[k], "courses": sorted(got)} for (c, k), got in sorted(codes.items())]


def missing_lines(post: list[dict], left: list[dict], by: str) -> list[str]:
    """What a kind=missing load says of its rows, every skipped course named; by: what was asked, the table or the
    receipts."""
    def n(rows):
        return ", ".join("%d %s" % (sum(1 for r in rows if r["kind"] == k), k) for k in ONE_KIND)
    return (["kind missing (%s): to post, %s row(s); skipped, %s row(s)" % (by, n(post), n(left))]
            + ["  skipped, %s: %s, %d course(s): %s" % (g["why"], g["college"], len(g["courses"]), ", ".join(g["courses"]))
               for g in left_rows(left)])


def stand_ins_under(rows: list[dict], live: dict[tuple, list[dict]]) -> list[dict]:
    """The courses whose statewide substitute gives way to a row this load posts, each with the substitute's live ids."""
    under: dict[tuple, list] = {}
    for k, there in live.items():
        under.setdefault(_posted_key(*k), []).extend(x["id"] for x in there if set(x.get("flags") or ()) & set(STAND_IN_FLAGS))
    out = {}
    for r in rows:
        ids = under.get(_posted_key(r["college"], r["course_code"], r["kind"]))
        if ids:
            out[(r["college"], r["course_code"], r["kind"])] = sorted(ids)
    return [{"college": c, "course_code": code, "kind": kind, "live_ids": ids} for (c, code, kind), ids in sorted(out.items())]


def stand_in_lines(under: list[dict]) -> list[str]:
    """What a load says of the statewide substitutes its rows take the place of."""
    if not under:
        return []
    return ["statewide substitutes that give way to the college's own (they stay in the table beneath): %d course(s): %s"
            % (len(under), ", ".join(u["course_code"] for u in under))]


def never_posted_lines(rows: list[dict], kind: str, by: str) -> list[str]:
    """What a kind= load says of the rows it holds back that no load has posted; by: what was asked, the table or the
    receipts."""
    other = "objective" if kind == "slo" else "slo"
    if not rows:
        return ["held back and never posted (%s): 0" % by]
    codes: dict[str, list] = {}
    for r in rows:
        codes.setdefault(r["college"], []).append(r["course_code"])
    return (["held back and never posted (%s): %d %s row(s). A load of the same reads with kind=%s posts them; it needs "
             "no page read" % (by, len(rows), other, other)]
            + ["  %s, %d: %s%s" % (college, len(c), ", ".join(c[:40]), " and %d more" % (len(c) - 40) if len(c) > 40 else "")
               for college, c in sorted(codes.items())])


def held_back_never_posted(kind: str = "slo") -> list[dict]:
    """Every row of one kind that a load of the other kind held back and no filed receipt has posted since, from the
    receipts and the reads they name: never_posted()'s entries with the load's host and run. The queue
    (scripts/next_slo_colleges.py) offers their load before any page read. A read file no longer on disk names none."""
    posted, receipts = posted_on_receipts()
    out, seen = [], set()
    for d in receipts:
        if KEEPS.get(d.get("kind")) in (None, kind) or not d.get("held_back"):
            continue
        host = d.get("host") or ""
        paths = [os.path.join(OUT_DIR, host, os.path.basename(str(p))) for p in d.get("reads") or []]
        rows, _ = rows_from([p for p in paths if os.path.exists(p)], host)
        for r in never_posted([r for r in rows if r["kind"] == kind], host, posted):
            if (r["college"], r["course_code"]) not in seen:
                seen.add((r["college"], r["course_code"]))
                out.append(dict(r, host=host, load_run=str(d.get("load_run"))))
    return out


def flag_counts(rows: list[dict]) -> dict:
    """{flag: rows carrying it} among the rows to post; the entry that names an outline's code (OUTLINE_OF) is no flag."""
    out: dict[str, int] = {}
    for r in rows:
        for f in r.get("flags") or []:
            if f.startswith(OUTLINE_OF):
                continue
            out[f] = out.get(f, 0) + 1
    return out


def college_of(slug: str) -> str:
    """The registry name a college's loaded records carry."""
    for path in sorted(glob.glob(os.path.join(RECORDS, slug, "records", "*.json"))):
        name = (json.load(open(path)) or {}).get("college")
        if name:
            return name
    raise SystemExit("no loaded records name the college for %s" % slug)


# A page read on the public roads (the .run reader's outlines and catalog pages) went into the table with no flag and no
# confidence until S881, though every loaded row carries both (docs/reference/collection_rules.md). with_marks sets them on
# the rows a load posts, never in rows_from: the re-key plans and the outcome fixes compare its rows with live ones.
PAGE_ROAD_FLAGS = {"course_outline": "public_outline_read", "catalog": "catalog_page_read"}


@functools.lru_cache(maxsize=None)
def _state_file():
    """(the guest road's module, for its title rule and its scale; what it reads from the state's program file). That file
    alone; _state_codes opens the course list too."""
    spec = importlib.util.spec_from_file_location("_laccd_elumen_read_for_load", os.path.join(HERE, "_laccd_elumen_read.py"))
    road = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(road)
    return road, road.coci_reference(xlsx=None)


@functools.lru_cache(maxsize=None)
def _state_titles():
    """(the guest road's module; {college: {course key: the state's title}}, the courses on each college's Active
    programs)."""
    road, ref = _state_file()
    return road, {ref["info"][slug]["college"]: s["titles"] for slug, s in ref["slugs"].items()}


@functools.lru_cache(maxsize=None)
def _active_titles() -> dict:
    """{college: {course key: the state's titles}} for the same courses, keyed as the counts key them (kb/course_key.py):
    the guest road's own key takes no code of four letters, and a family's code can end in four (COMS 292ABCD)."""
    road, ref = _state_file()
    out: dict[str, dict[str, set]] = {}
    with gzip.open(road.PROGRAM_FILE, "rt", encoding="utf-8-sig") as fh:
        for r in csv.DictReader(fh):
            slug = ref["slug_of_mis"].get((r.get("CollegeCode") or "").strip())
            key = fold(raw_key(r.get("CrsId")))
            if slug and key and r.get("ProgramStatus") == "Active" and r.get("CourseStatus") == "Active":
                out.setdefault(ref["info"][slug]["college"], {}).setdefault(key, set()).add((r.get("Title") or "").strip())
    return out


def with_marks(rows: list[dict]) -> list[dict]:
    """The rows as a load posts them, each with a flag and a 0-100 confidence. A row whose read or road set a confidence
    keeps its own marks. Any other row takes its road's flag, and 90 where the title the college lists for the course
    agrees with the state's, or 70 where it differs or the state's file has none to compare, flagged so: the guest road's
    scale (kb/_laccd_elumen_read.py, CONF_CODE_TITLE and CONF_CODE)."""
    for r in rows:
        if r.get("confidence") is not None:
            continue
        road, titles = _state_titles()
        listed, theirs = r.get("course_title"), (titles.get(r["college"]) or {}).get(road.join_key(r["course_code"]) or "")
        agrees = bool(theirs) and road.titles_agree(listed, theirs)
        flags = [PAGE_ROAD_FLAGS.get(r.get("source_kind"), "public_page_read")] + list(r.get("flags") or [])
        r.update(confidence=road.CONF_CODE_TITLE if agrees else road.CONF_CODE,
                 flags=flags if agrees else flags + ["title_differs" if theirs and listed else "title_unchecked"])
    return rows


def confidence_line(rows: list[dict]) -> str:
    """How many rows stand at each confidence, highest first, for the log."""
    n = collections.Counter(r["confidence"] for r in rows)
    return "confidence: " + (", ".join("%d on %d row(s)" % (c, n[c]) for c in sorted(n, reverse=True)) or "no row")


# One outline for a family of courses (S881, 2026-12-31). Chaffey College wrote one outline for GEOG 16A, GEOG 16B and GEOG
# 16C and prints it as GEOG 16ABC. It loaded under that code, which no Active program lists, so the three courses stood as
# lacking the SLOs and objectives the college had written for them. The outline loads under its own code as before, and
# also under each course it is for (family_names in kb/course_key.py holds the rule). The flag names the batch, so one
# filter removes it. 85: the words and the title are the college's own; the one doubt is that one text serves several
# courses. A course with an outline of its own keeps that one (family_split).
FAMILY_OUTLINE = "family_outline"
FAMILY_CONFIDENCE = 85

# A college renamed the course (S881, 2027-01-01): Riverside City College's Active programs list HIS 2 and its outline is on
# file as HIST 2. The outline's rows load under HIS 2 too (renamed_rows; renamed_evidence in kb/course_key.py holds the rule),
# with its own link, source and read. 90 where the state's control number says it is one course; 80 where the state's files do
# not know the new code yet and the title, the number and the subject say it (right 6 times in 7 where a control number
# could check it, and never filed where one contradicts it; tests/renamed_outline_test.py holds the count).
# Three proofs more, asked only of a pair those two leave, at 90 each (renamed_otherwise): the state's two files hold the course
# under a statewide common number, a public page of the college shows the rename, or the fall 2025 MIS course file does. Each
# has its own flag, so public.course_outcomes_delete_by_flag() takes one proof's rows back and leaves the others.
RENAMED_OUTLINE = "renamed_outline"
RENAMED_CONFIDENCE = {CONTROL_NUMBER: 90, TITLE_AND_NUMBER: 80, COMMON_NUMBER: 90, COLLEGE_PAGE: 90, MIS_FILE: 90}
RENAMED_BY = {CONTROL_NUMBER: "renamed_by_control_number", TITLE_AND_NUMBER: "renamed_by_title_and_number",
              COMMON_NUMBER: "renamed_to_common_number", COLLEGE_PAGE: "renamed_by_college_page",
              MIS_FILE: "renamed_by_mis_course_file"}
# The renames a public page of the college shows, each row with its page: Riverside's district and Reedley, and Coastline.
RENAME_FILES = ("renamed_course_codes_rccd_reedley.json", "renamed_course_codes_coastline.json")
# One title under two codes (S881, 2027-01-01): a course that lacks a list takes its college's outline of the same title
# (same_title_rows; the rule and the measure are in kb/course_key.py, *One title, two courses*). One flag for the batch, one
# for the class, and one where the two numbers differ, for those pairs agree less often.
SAME_TITLE_OUTLINE = "same_title_outline"
SAME_TITLE_BY = {
    (OTHER_SUBJECT, SAME_UNITS): "same_title_other_subject",
    (OTHER_SUBJECT, CREDIT_AND_NONCREDIT): "same_title_other_subject_credit_and_noncredit",
    (OTHER_SUBJECT, BOTH_NONCREDIT): "same_title_other_subject_noncredit",
    (OTHER_SUBJECT, UNITS_UNKNOWN): "same_title_other_subject_units_not_on_file",
    (SAME_SUBJECT, CREDIT_AND_NONCREDIT): "same_title_credit_and_noncredit",
    LEVELS: "same_title_renumbered_in_catalog"}
OTHER_NUMBER = "same_title_other_number"
RENUMBERED_CONFIDENCE = 80      # as TITLE_AND_NUMBER: the title, the subject, the units and the college's own catalog say it
# A title that names a form of study and no subject (Work Experience, Independent Study) is each department's own course under
# another subject: 11 of SAME_TITLE_PAIRS' pairs carry one, and none of the 11 prints one list. Coastline's Work
# Based Learning is one too: its management course, EMGT C283, is no copy of its accounting course, ACCT C283.
FORM_TITLE = re.compile(r"((cooperative|occupational|general|advanced|vocational) )*(work (experience|based learning)|"
                        r"(independent|directed|individual|special) (study|studies|topics|projects?|problems)|internship|practicum|"
                        r"field (work|experience)|seminar|orientation)( education)?( [0-9a-z]{1,3})?")
# A row filed under a course its outline does not name. An outline of the course's own always outranks one.
SHARED_FLAGS = (FAMILY_OUTLINE, RENAMED_OUTLINE, SAME_TITLE_OUTLINE)
# An outline that names another course, by its own labels or by the control number it prints, is nobody's renamed outline.
ANOTHER_COURSES = (OTHER_COURSE_FLAG, "control_other_course")
# The code the outline itself prints, on a row filed under another one, so a page can say "As printed for HIST 2": one entry
# of flags, this word and the code as the outline's own row spells it. Every reader of flags asks whether one is in the list.
OUTLINE_OF = "outline_of:"


def outline_of(flags) -> str | None:
    """The code the outline prints, for a row filed under another course's code; None for a course's own outline."""
    return next((f[len(OUTLINE_OF):] for f in flags or () if f.startswith(OUTLINE_OF)), None)


def family_rows(rows: list[dict]) -> tuple[list[dict], list[dict]]:
    """(a row for each course a family outline in `rows` is for, the courses it names whose title is another one). Asked
    after with_marks, on the rows a load posts, and never in rows_from, for the reason above PAGE_ROAD_FLAGS. A course
    with a row of its own in the same read gets none, and neither does any course from a misfiled outline."""
    own = {_posted_key(r["college"], r["course_code"], r["kind"]) for r in rows if counts_toward_loaded(r.get("flags"))}
    out, other = [], []
    for r in rows:
        if not family_members(r["course_code"]) or not counts_toward_loaded(r.get("flags")):
            continue
        active = _active_titles().get(r["college"]) or {}
        same, differ = family_names(r["course_code"], r.get("course_title"), active)
        about_the_code = _state_file()[0].SCORING_FLAGS | {NOT_IN_RECORDS}   # what is said of GEOG 16ABC, not of GEOG 16A
        for code in same:
            key = _posted_key(r["college"], code, r["kind"])
            if key not in own:
                own.add(key)
                out.append(dict(r, course_code=code, confidence=FAMILY_CONFIDENCE, flags=[
                    f for f in r.get("flags") or [] if f not in about_the_code] + [FAMILY_OUTLINE, OUTLINE_OF + r["course_code"]]))
        other += [{"college": r["college"], "outline": r["course_code"], "outline_title": r.get("course_title"),
                   "kind": r["kind"], "course_code": code, "state_titles": sorted(active[fold(raw_key(code))]),
                   "why": "the outline names the course and its title is another one"} for code in differ]
    return out, other


def own_outlines(live: dict[tuple, list[dict]], but=SHARED_FLAGS) -> set:
    """The (college, course key, kind) of each course the table holds an outline of its own for: a row that counts and
    carries none of `but`."""
    return {_posted_key(*k) for k, there in live.items() if any(
        counts_toward_loaded(x.get("flags")) and not set(x.get("flags") or ()) & set(but) for x in there)}


def family_split(rows: list[dict], live: dict[tuple, list[dict]]) -> tuple[list[dict], list[dict]]:
    """(the rows to post, the family rows held): a course the table holds an outline of its own for keeps that one. A
    live family row is not one, so a family's newer read takes the place of its older one like any other read's."""
    own = own_outlines(live)
    post, held = [], []
    for r in rows:
        keeps = FAMILY_OUTLINE in (r.get("flags") or []) and _posted_key(r["college"], r["course_code"], r["kind"]) in own
        (held if keeps else post).append(r)
    return post, held


def family_lines(rows: list[dict], other: list[dict]) -> list[str]:
    """What the log says of the family outlines among the rows: what they add, and each course they name and are not for."""
    mine = [r for r in rows if FAMILY_OUTLINE in (r.get("flags") or [])]
    if not mine and not other:
        return []
    return ["family outlines: %d row(s) for %d course(s) that share one outline with others (flag %s, confidence %d)"
            % (len(mine), len({(r["college"], r["course_code"]) for r in mine}), FAMILY_OUTLINE, FAMILY_CONFIDENCE)] + [
        "  not for %s %s (%s): the state's title is %s, and %s is %s" % (
            x["college"], x["course_code"], x["kind"], " or ".join(x["state_titles"]), x["outline"], x["outline_title"])
        for x in other]


@functools.lru_cache(maxsize=None)
def _state_lists() -> tuple:
    """(the Active list's builder, the course list, the Program Course File, {its college code: college}, the Active list's
    rows): the state's files, opened once for _state_codes() and _course_units()."""
    chatbox = os.path.join(os.path.dirname(HERE), "chatbox")
    if chatbox not in sys.path:
        sys.path.insert(0, chatbox)
    import build_program_courses as build
    courses, members = build.load_courses(), build.load_membership()
    resolve = build.make_college_resolver(sorted({c["college"] for v in courses.values() for c in v}))
    programs = sorted(glob.glob(build.PROG_GLOB))[-1]
    of_code, _ = build.college_crosswalk(members, build.load_program_colleges(programs, resolve),
                                         {k: {c["college"] for c in v} for k, v in courses.items()})
    live, _ = build.assemble(members, of_code, build.program_keys(resolve, programs), courses, build.load_mis_owner())
    return build, courses, members, of_code, live


@functools.lru_cache(maxsize=None)
def _state_codes() -> dict:
    """{college: the state files' view of its courses and the renames its pages show, as the rule in kb/course_key.py reads
    them}. The Active list is built by the code that fills the live one (chatbox/build_program_courses.py), so a course is
    asked under the very code the counts look for. It opens the course list, a spreadsheet: the load job installs openpyxl."""
    build, courses, members, of_code, live = _state_lists()
    return state_codes(live, [(of_code.get(r["CollegeCode"]), r["CourseControlNumber"], r["CrsId"], r["Title"],
                               r["CourseStatus"] in build.KEEP_STATUS) for r in members],
                       [(c["college"], control, c["code"], c["title"]) for control, v in courses.items() for c in v],
                       _reported_courses(build, of_code), renamed_on_pages())


def _reported_courses(build, of_code: dict) -> list[tuple]:
    """(college, control number, code, title) of each course the colleges reported to the state for fall 2025 (the MIS course
    file). San Jose City is left out: its program file cuts 24 codes short (AccountingAC), and its own load carries them."""
    with open(build.CB_MASTER, encoding="utf-8-sig", newline="") as f:
        rows = [(of_code.get(build.clean(r["CB_COLLEGE_ID"])), build.clean(r["CB_CONTROL_NUMBER"]),
                 build.clean(r["CB_COURSE_ID"]), build.clean(r["CB_TITLE"])) for r in csv.DictReader(f)]
    return [r for r in rows if r[0] and r[1] and r[0] != "San Jose City College"]


def renamed_on_pages() -> list[tuple]:
    """(college, old code, new code, the new code's title) of each rename a public page of the college shows
    (RENAME_FILES). A row that names no page gives none; a file that does not parse fails here."""
    out = []
    for name in RENAME_FILES:
        with open(os.path.join(HERE, "reference", name), encoding="utf-8") as f:
            out += [(r["college"], r["old_code"], r["new_code"], r["new_title"]) for r in json.load(f)["rows"]
                    if r["status"] == "matched" and r["source_url"]]
    return out


@functools.lru_cache(maxsize=None)
def common_numbers() -> dict[str, str]:
    """{code: title} of the statewide common course numbers (AB 1111), from the state's own list, each code as state_spelling()
    gives it. A pattern will not do: MUSIC 2161 reads as MUSI C2161, and CCNC 7107 is a noncredit course of Allan Hancock's."""
    with open(os.path.join(HERE, "reference", "ccn_courses.json"), encoding="utf-8") as f:
        d = json.load(f)
    return {state_spelling(c["ccn"]): c["title"] for c in d["courses"] + d["templates_only"]}


def state_codes(live: list[dict], newer: list[tuple], listed: list[tuple], reported=(), pages=()) -> dict:
    """{college: state} from the Active list's rows, the Program Course File's (college, control number, code, title, whether
    the course is taught) and the course list's (college, control number, code, title), which holds taught courses alone.
    reported: the MIS course file's in that last form (_reported_courses). pages: renamed_on_pages()."""
    out: dict[str, dict] = {}

    def at(college):
        return out.setdefault(college, {"active": {}, "printed": {}, "stands": {}, "exact": {}, "moves": {}, "twins": set(),
                                        "reported": {}, "pages": {}, "common": common_numbers()})
    for r in live:
        key = fold(raw_key(r["course_code"]))
        if key:
            s = at(r["college"])
            s["active"].setdefault(key, {})[r["course_control_number"]] = r["course_title"]
            s["printed"].setdefault(key, r["course_code"])
    side: dict[tuple, dict] = {}

    def stands(college, control, code, title, taught):
        at(college)["stands"].setdefault(state_spelling(code), {}).setdefault(control, title)
        subject, number = subject_and_number(code)
        if number and taught:
            side.setdefault((college, number, title_words(title)), {}).setdefault(subject, set()).add(control)
        return subject, number
    for college, control, code, title in listed:
        stands(college, control, code, title, True)
        at(college)["exact"].setdefault(fold(raw_key(code)), set()).add(control)
    now: dict[tuple, set] = {}
    for college, control, code, title, taught in newer:
        if college and control:
            now.setdefault((college, control), set()).add(stands(college, control, code, title, taught))
    for college, control, code, title in reported:      # the oldest of the three files: asked about a code the two lack
        if college in out and state_spelling(code) not in out[college]["stands"]:
            out[college]["reported"].setdefault(state_spelling(code), {}).setdefault(control, title)
    for college, old, new, title in pages:
        at(college)["pages"][(fold(raw_key(old)), state_spelling(new))] = title or ""
    for college, s in out.items():
        for key, mine in s["active"].items():
            subject, number = subject_and_number(key)
            for control in mine:
                for a, n in now.get((college, control), ()):
                    if a != subject and n == number and n:
                        s["moves"].setdefault((subject, a), set()).add(control)
    for (college, _, title), subjects in side.items():
        for a in subjects if title else ():
            for b in subjects:
                if a < b and not subjects[a] & subjects[b]:
                    out[college]["twins"].add(frozenset((a, b)))
    return out


def renamed_rows(rows: list[dict], live: dict[tuple, list[dict]]) -> tuple[list[dict], list[dict]]:
    """(a row for each Active-program course whose college renamed it, from the outline in `rows` that is its own; the pairs
    of one title left out, each with its reason). Asked after with_marks, like family_rows, on the rows a load posts.

    live: what the table holds (live_courses). A course with an outline of its own, there or in this load, gets none, by kind;
    neither does any course from an outline flagged misfiled, a statewide substitute, or a row itself filed under another
    course's code. The outlines on file are the ones two of which may fit one course, so they are read with the load's own."""
    def outline(flags):
        return counts_toward_loaded(flags) and not set(flags or ()) & set(SHARED_FLAGS + ANOTHER_COURSES)
    own = own_outlines(live, (RENAMED_OUTLINE, SAME_TITLE_OUTLINE)) | {
        _posted_key(r["college"], r["course_code"], r["kind"]) for r in rows if counts_toward_loaded(r.get("flags"))}
    give = [r for r in rows if outline(r.get("flags"))]
    on_file: dict[str, dict] = {}
    for college, code, title in [(r["college"], r["course_code"], r.get("course_title")) for r in give] + [
            (k[0], k[1], x.get("course_title")) for k, there in live.items() for x in there if outline(x.get("flags"))]:
        on_file.setdefault(college, {})[(code, title)] = True
    takes: dict[tuple, set] = {}        # (college, course) -> the outlines an earlier load gave it by this rule
    for (college, code, _), there in live.items():
        for x in there:
            if RENAMED_OUTLINE in (x.get("flags") or []):
                takes.setdefault((college, fold(raw_key(code))), set()).add(fold(raw_key(outline_of(x["flags"]) or "")))
    about_the_code = _state_file()[0].SCORING_FLAGS | {NOT_IN_RECORDS} if give else set()
    out, no = [], []
    for college in sorted({r["college"] for r in give}):
        state = _state_codes().get(college)
        if not state:
            continue
        for kind in ONE_KIND:
            have = {k for c, k, what in own if c == college and what == kind}
            names, left = renamed_names(list(on_file[college]), have, state, prefixes_for([college]))
            # One code is on file in two spellings (Cabrillo's ECONC2002 and ECONC 2002, an objectives read and an SLO
            # read): what one of them proves files the rows of both, and a page that stands under both (Diablo Valley's
            # BIOL C1001 and BIOLC 1001) gives the course one. A course an earlier load gave an outline keeps that one, for
            # both kinds: the three proofs after the first two put no other beside it.
            of: dict[str, list] = {}
            for course, code, how in names:
                held = takes.get((college, fold(raw_key(course))))
                if held and how in (COMMON_NUMBER, COLLEGE_PAGE, MIS_FILE) and fold(raw_key(code)) not in held:
                    left.append((course, code, "an earlier load gave the course another outline"))
                else:
                    of.setdefault(fold(raw_key(code)), []).append((course, how))
            mine, given = [r for r in give if r["college"] == college and r["kind"] == kind], set()
            for r in sorted(mine, key=lambda r: r["course_code"]):
                for course, how in of.get(fold(raw_key(r["course_code"])), ()):
                    page = (course, r["source_url"], r["fingerprint"])
                    if page in given:
                        continue
                    given.add(page)
                    out.append(dict(r, course_code=course, confidence=RENAMED_CONFIDENCE[how], flags=[
                        f for f in r.get("flags") or [] if f not in about_the_code] + [
                            RENAMED_OUTLINE, RENAMED_BY[how], OUTLINE_OF + r["course_code"]]))
            codes = {fold(raw_key(r["course_code"])) for r in mine}
            no += [{"college": college, "course_code": course, "kind": kind, "outline": code, "why": why}
                   for course, code, why in left if fold(raw_key(code)) in codes]
    return out, no


def renamed_lines(rows: list[dict], left: list[dict]) -> list[str]:
    """What the log says of the renamed courses: what was filed, by evidence, and each pair of one title left out."""
    mine = [r for r in rows if RENAMED_OUTLINE in (r.get("flags") or [])]
    if not mine and not left:
        return []
    out = ["renamed courses: %d row(s) for %d course(s) under the code the Active programs still list (flag %s)"
           % (len(mine), len({(r["college"], r["course_code"]) for r in mine}), RENAMED_OUTLINE)]
    for how, flag in RENAMED_BY.items():
        by = [r for r in mine if flag in r["flags"]]
        out.append("  by %s, confidence %d: %s" % (how, RENAMED_CONFIDENCE[how], ", ".join(
            "%d %s" % (sum(1 for r in by if r["kind"] == k), k) for k in ONE_KIND)))
    out += ["  %s %s (%s) from %s" % (r["college"], r["course_code"], r["kind"], outline_of(r["flags"])) for r in mine]
    why = collections.Counter(x["why"] for x in left)
    return out + ["  left out, %s: %d" % (w, n) for w, n in why.most_common()]


@functools.lru_cache(maxsize=None)
def catalog_pages() -> dict:
    """{college: [(the course keys a program's page prints, with their units; the keys the state lists on that program and the
    page does not print)]}, from the program pages on file (kb/program_requirements_college), each read from the college's
    current catalog."""
    def printed(block, out):
        if isinstance(block, list):
            for x in block:
                printed(x, out)
        elif isinstance(block, dict):
            if "code" in block and "units" in block:
                out.setdefault(fold(raw_key(block["code"])), set()).add(None if block.get("units_max") else block["units"])
            for x in block.values():
                printed(x, out)
    pages: dict[str, list] = {}
    for path in glob.glob(os.path.join(RECORDS, "*", "records", "*.json")):
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
        on_page: dict = {}
        printed((d.get("record") or {}).get("blocks"), on_page)
        lacks = ((d.get("score") or {}).get("coverage") or {}).get("missing") or []
        pages.setdefault(d.get("college"), []).append((on_page, {fold(raw_key(c)) for c in lacks}))
    return pages


@functools.lru_cache(maxsize=None)
def _course_units():
    """units(college, code): a course's units, 0 where it is noncredit, None where no file says or one file says two. The Active
    list speaks first, then the state's course list, the fall 2025 MIS course file and the college's program pages."""
    build, courses, _, of_code, live = _state_lists()
    sides: list[dict] = [{}, {}, {}, {}, {}]

    def says(side, college, key, units):
        if units is not None and key:
            sides[side].setdefault((college, key), set()).add(float(units))
    for r in live:
        says(0, r["college"], fold(raw_key(r["course_code"])), r["units"])
    for rows in courses.values():
        for c in rows:
            says(1, c["college"], fold(raw_key(c["code"])), c["units"])
            says(2, c["college"], state_spelling(c["code"]), c["units"])
    with open(build.CB_MASTER, encoding="utf-8-sig", newline="") as f:
        for r in csv.DictReader(f):
            noncredit = build.clean(r["CB_CREDIT_STATUS"]) == "N"
            says(3, of_code.get(build.clean(r["CB_COLLEGE_ID"])), state_spelling(r["CB_COURSE_ID"]),
                 0 if noncredit else build.clean(r["CB_UNITS_MAXIMUM"]) or None)
    for college, pages in catalog_pages().items():
        for on_page, _ in pages:
            for key, units in on_page.items():
                for u in units:
                    says(4, college, key, u)

    def of(college, code):
        key, spelled = fold(raw_key(code)), state_spelling(code)
        for side, k in zip(sides, (key, key, spelled, spelled, key)):
            there = side.get((college, k)) or ()
            if len(there) == 1:
                return next(iter(there))
        return None
    return of


def same_title_rows(rows: list[dict], live: dict[tuple, list[dict]]) -> tuple[list[dict], list[dict]]:
    """(a row for each Active-program course and kind that lacks a list and whose college has one outline of its title under
    another code, the courses left out, each with its reason). rows: the current rows on file (current_rows); live: all of them.

    The one outline, or several whose lists are word for word the same. Never a row that is itself filed from another course's
    outline, the state's own text, or an outline that names another course. A course with any list of the kind keeps it, the
    state's too, but for one case: where the college's catalog has the outline's number in the old one's place and the old
    one shows a dated report's SLOs alone, the current outline's SLOs are filed above them."""
    def outline(flags):
        return counts_toward_loaded(flags) and not set(flags or ()) & set(SHARED_FLAGS + ANOTHER_COURSES)
    shown: dict[tuple, list] = {}       # what a course's page shows: every row but a misfiled one
    for k, there in live.items():
        shown.setdefault(_posted_key(*k), []).extend(
            x for x in there if counts_toward_loaded(set(x.get("flags") or ()) - set(STAND_IN_FLAGS)))
    by_college: dict[tuple, list] = {}
    for r in rows:
        by_college.setdefault((r["college"], r["kind"]), []).append(r)
    about_the_code = (_state_file()[0].SCORING_FLAGS | {NOT_IN_RECORDS}) if rows else set()
    out, no = [], []
    for (college, kind), mine in sorted(by_college.items()):
        state = _state_codes().get(college)
        if not state:
            continue
        by_title: dict[str, dict] = {}      # {a title's words: {course key: its rows}}
        for r in mine:
            key, titles = fold(raw_key(r["course_code"])), [r.get("course_title")]
            if not title_words(titles[0]):
                titles = (state["stands"].get(state_spelling(r["course_code"])) or {}).values()
            for words in {title_words(t) for t in titles} - {""}:
                by_title.setdefault(words, {}).setdefault(key, []).append(r)
        prefixes, takes = prefixes_for([college]), []
        for key, titles in sorted(state["active"].items()):
            course, words = state["printed"][key], {title_words(t) for t in titles.values()} - {""}
            there = shown.get(_posted_key(college, course, kind)) or []
            reports = bool(there) and kind == "slo" and all(x.get("source_system") == "slo_report" for x in there)
            twins: dict[str, list] = {}
            for w in words:
                twins.update({k: v for k, v in by_title.get(w, {}).items() if k != key})
            if there and not reports or not twins:
                continue
            why, pair = None, None
            good = {k: [r for r in v if outline(r.get("flags"))] for k, v in twins.items()}
            good = {k: v for k, v in good.items() if v}
            if not good:
                why = "the only list of the title is a copy, or its outline names another course"
            elif state_spelling(course) in state["common"]:
                why = "a statewide common course number, whose outline is newer than the local course's"
            elif any(key.startswith(p) for p in prefixes):
                why = "a prefixed code is the code without its prefix, and no other"
            elif len(words) > 1 or re.search("[a-z]", course):
                why = "the state's file cuts the code short, or gives it several titles"
            elif len({frozenset(r["fingerprint"] for r in v) for v in good.values()}) > 1:
                why = "several outlines of the title, and their lists differ"
            else:
                pair = max((_same_title_pair(college, course, v[0]["course_code"], state["common"]) + (k,) for k, v in good.items()),
                           key=lambda x: (x[0] or 0, x[-1]))
                confidence, found, k = pair
                if confidence is None:
                    why = ("one subject and the same units, and the catalog on file does not show the one number in the other's "
                           "place" if found[:2] == LEVELS else "a class that loads nothing: %s, %s" % found[:2])
                elif found[0] == OTHER_SUBJECT and all(FORM_TITLE.fullmatch(w) for w in words):
                    why = "a title that names a form of study, under another subject"
                elif reports and found[:2] != LEVELS:
                    continue            # it has SLOs, and only a renumbered course's outline stands above a dated report's
            if why is None:
                takes.append((course, good[pair[2]], pair[0], pair[1]))
            elif not reports:
                no.append({"college": college, "course_code": course, "kind": kind, "why": why, "outline": min(
                    r["course_code"] for v in (good or twins).values() for r in v)})
        for course, give, confidence, found in takes:
            # MATH 3A and MATH 3B are both gone from Saddleback's catalog, and MATH 3C's outline is not both.
            if found[:2] == LEVELS and sum(1 for c, g, _, f in takes if f[:2] == LEVELS and g[0] is give[0]) > 1:
                no.append({"college": college, "course_code": course, "kind": kind, "outline": give[0]["course_code"],
                           "why": "two courses of one subject and title fit the outline"})
                continue
            marks = [SAME_TITLE_OUTLINE, SAME_TITLE_BY[found[:2]]] + (
                [OTHER_NUMBER] if found[0] == OTHER_SUBJECT and not found[2] else [])
            out += [dict(r, course_code=course, confidence=confidence if r.get("confidence") is None else min(
                confidence, r["confidence"]), flags=[f for f in r.get("flags") or [] if f not in about_the_code] + marks + [
                    OUTLINE_OF + r["course_code"]]) for r in give]
    return out, no


def _same_title_pair(college, course, outline, common) -> tuple[int | None, tuple]:
    """(the confidence of a course's pair with an outline of its title, or None where it does not load; its class)."""
    units = _course_units()
    found = same_title_class(course, outline, units(college, course), units(college, outline), common)
    if found[:2] == LEVELS:
        return (RENUMBERED_CONFIDENCE if renumbered(course, outline, catalog_pages().get(college, ())) else None), found
    return same_title_confidence(*found), found


def same_title_lines(rows: list[dict], left: list[dict]) -> list[str]:
    """What the log says of the lists taken from another code of the same title: each class, each row, and what was left out."""
    out = ["one title under two codes: %d row(s) for %d course(s) (flag %s)"
           % (len(rows), len({(r["college"], r["course_code"]) for r in rows}), SAME_TITLE_OUTLINE)]
    for flag in list(SAME_TITLE_BY.values()) + [OTHER_NUMBER]:
        by = [r for r in rows if flag in r["flags"]]
        out.append("  %s: %s" % (flag, ", ".join("%d %s" % (sum(1 for r in by if r["kind"] == k), k) for k in ONE_KIND)))
    out += ["  %s %s (%s) from %s, %d" % (r["college"], r["course_code"], r["kind"], outline_of(r["flags"]), r["confidence"])
            for r in rows]
    return out + ["  left out, %s: %d course(s)" % (x["why"], x["courses"]) for x in same_title_left(left)]


def same_title_left(left: list[dict]) -> list[dict]:
    """The courses left out, by reason: how many courses and lists, and three of them."""
    by: dict[str, list] = {}
    for x in left:
        by.setdefault(x["why"], []).append(x)
    return [{"why": why, "courses": len({(x["college"], x["course_code"]) for x in v}), "lists": len(v),
             "examples": sorted({"%s %s, %s" % (x["college"], x["course_code"], x["outline"]) for x in v})[:3]}
            for why, v in sorted(by.items(), key=lambda y: (-len(y[1]), y[0]))]


def same_title_measure() -> list[dict]:
    """The measure the confidence rests on, a line for each class, for the receipt."""
    out = []
    for subject, units in sorted({k[:2] for k in SAME_TITLE_PAIRS}, reverse=True):
        cells = {e: SAME_TITLE_PAIRS.get((subject, units, e), ((0, 0), (0, 0))) for e in (True, False)}
        both = lambda i, e=(True, False): [sum(cells[x][i][j] for x in e) for j in (0, 1)]  # noqa: E731
        out.append({"subject": subject, "units": units, "slo_lists_near_equal_of": both(0), "objective_lists_near_equal_of": both(1),
                    "percent": round(same_title_percent(subject, units), 1),
                    "equal_numbers_near_equal_of": [sum(x) for x in zip(both(0, [True]), both(1, [True]))],
                    "other_numbers_near_equal_of": [sum(x) for x in zip(both(0, [False]), both(1, [False]))],
                    "confidence_equal_and_other_numbers": [same_title_confidence(subject, units, e) for e in (True, False)]})
    return out


def fingerprint(outcomes: list[str]) -> str:
    return hashlib.md5(json.dumps(outcomes, ensure_ascii=False).encode()).hexdigest()


def read_files(host: str, slugs: list[str] | None = None) -> list[str]:
    """The newest complete read of each slice (a college set's part of a read): a later run's slice replaces an
    earlier one of the same colleges. With slugs, only the
    reads whose slugs name one of them (the Coast district files three colleges under cccd: an objectives reread of
    one college must not repost the others)."""
    best: dict[tuple, tuple] = {}
    want = set(slugs or [])
    # A read queue.json's never_load names is never posted, nor stands in for a slice (S689: Feather River's
    # 44535960153 and Mt. San Antonio's 44695707506 filed table headers and a course listing as SLOs).
    queue = os.path.join(OUT_DIR, "queue.json")
    void = {str(k) for k in (json.load(open(queue)).get("never_load") or {})} if os.path.exists(queue) else set()
    ranks = read_ranks(_heads(host))
    for path in glob.glob(os.path.join(OUT_DIR, host, "read_*_p*of*.json")):
        d = json.load(open(path))
        if not d.get("complete") or str(d.get("run")) in void:
            continue
        if want and not (want & set(str(d.get("slugs") or "").split(","))):
            continue
        # A slice is one college set's part of one read: the Coast district files three colleges under cccd, so a
        # newer Coastline slice must never stand in for Golden West's (S670).
        # The newer read wins by its date (`at`), never by the run number's size: a 14-digit Grok run must not
        # outrank a later tracker reread (Sam, 2026-11-30; kb/_outcome_read_order.py).
        key = (_slug_set(d), d["part"], d["of"])
        rank = ranks[str(d["run"])]
        if key not in best or rank > best[key][0]:
            best[key] = (rank, path)
    # A college set re-read in a different number of parts: its newest read's split is the one that counts, so an
    # older split's parts never stand beside the new ones (COBIx on #3420, S670).
    newest_of: dict[frozenset, tuple] = {}
    for (sset, _part, of), (rank, _path) in best.items():
        if sset not in newest_of or rank > newest_of[sset][0]:
            newest_of[sset] = (rank, of)
    best = {k: v for k, v in best.items() if k[2] == newest_of[k[0]][1]}
    chosen = [p for _, p in sorted(best.values(), key=lambda x: x[1])]
    return _with_reads_a_partial_reread_superseded(host, chosen, void, ranks)


def _with_reads_a_partial_reread_superseded(host, chosen, void, ranks):
    """A partial later read adds to the whole read before it and never replaces it, the rule
    kb/_build_commons_status.py already applies to the outcomes card (COBIx on #4770).

    A new-only reread (its head carries "new_only") asked only for the courses no filed read held SLOs for, and a
    targeted read of a few courses (Citrus College's 29 common course numbers, read 48120213385, after the full read
    48075657356 of 1,029) holds part of the college too. Picked as the newest read, either one dropped every course
    of the whole read before it from the committed reads: 7 new-only rereads (Shasta, Allan Hancock, Cuesta, City
    College of San Francisco, Long Beach City College, Diablo Valley, Foothill) and Citrus. Here the newest earlier
    whole read of the same colleges is read beside such a partial read, its own parts only. A whole reread still
    replaces the read before it.

    So is every partial read filed between the two: each asked only for some of the courses, so the newest one holds
    none of theirs. El Camino College's outlines came in two new-only reads on 2026-12-29 with no whole read before
    (52555058458 filled 393 courses and 52564981940 asked for the 115 left), and the newest alone was read: the first
    read on file is the whole one.

    A short read is never that whole one (S881). Rio Hondo College's full read of 946 courses (44893126504) is followed by
    a read of 1 course and a read of 36. The 36 were measured against the 1, so they stood for the college."""
    if not chosen:
        return chosen
    heads = []
    for path, d in _heads(host):
        if d.get("complete") and str(d.get("run")) not in void:
            heads.append((path, json.load(open(path))))
    by_set: dict[frozenset, list] = {}
    for path in chosen:
        d = json.load(open(path))
        by_set.setdefault(_slug_set(d), []).append((path, d))

    def rows_of(docs):
        return sum(len(d.get("rows") or []) for _, d in docs)

    def partial(docs, whole):
        return bool(whole) and (any(d.get("new_only") for _, d in docs) or rows_of(docs) * 2 < rows_of(whole))

    extra = []
    for sset, docs in by_set.items():
        top = max(ranks[str(d["run"])] for _, d in docs)
        runs: dict[str, list] = {}
        for path, d in heads:
            if _slug_set(d) == sset and ranks[str(d["run"])] < top:
                runs.setdefault(str(d["run"]), []).append((path, d))
        whole, beside = [], []      # the newest whole read before this one, and the partial reads filed after it
        for run in sorted(runs, key=lambda r: ranks[r]):
            if partial(runs[run], whole):
                beside.append(runs[run])
            else:
                whole, beside = runs[run], []
        if partial(docs, whole):
            for of_run in [whole] + beside:
                # the earlier read's own split: its newest part count, as the newest read's split counts above
                extra.extend(path for path, d in of_run if d["of"] == of_run[0][1]["of"])
    return sorted(set(chosen) | set(extra))


def _heads(host: str) -> list[tuple[str, dict]]:
    """Every slice file a host holds, complete or not, with its head (no rows)."""
    out = []
    for path in glob.glob(os.path.join(OUT_DIR, host, "read_*_p*of*.json")):
        d = json.load(open(path))
        out.append((path, {k: d.get(k) for k in ("run", "part", "of", "slugs", "complete", "at")}))
    return out


def _slug_set(d: dict) -> frozenset:
    return frozenset(x for x in str(d.get("slugs") or "").split(",") if x)


def unknown_slugs(host: str, slugs: list[str]) -> list[str]:
    """The --slugs entries no complete read of the host names (a typo must fail, never load the rest quietly)."""
    named = set().union(*[_slug_set(d) for _, d in _heads(host) if d.get("complete")] or [set()])
    return [s for s in slugs if s not in named]


def whole_run_problem(host: str, slugs: list[str] | None, paths: list[str]) -> str | None:
    """For a kind= load (the objectives reread): each read's newest run must be filed whole, every part 1..of
    complete, and every chosen slice must come from it. Otherwise read_files would fall back to an earlier run's
    slice for an unfinished part, and the load would post objectives for only some of the courses."""
    want = set(slugs or [])
    newest: dict[frozenset, tuple] = {}
    heads = _heads(host)
    ranks = read_ranks(heads)
    for path, d in heads:
        key = _slug_set(d)
        if want and not (want & key):
            continue
        # The newest read by its date, as read_files ranks it (kb/_outcome_read_order.py).
        rank = ranks[str(d["run"])]
        if key not in newest or rank > newest[key][0]:
            newest[key] = (rank, int(d["of"]), {})
        if rank == newest[key][0]:
            newest[key][2][int(d["part"])] = (bool(d.get("complete")), int(d["of"]), path)
    chosen = {os.path.abspath(p) for p in paths}
    for key, (rank, of, parts) in sorted(newest.items(), key=lambda kv: sorted(kv[0])):
        run = rank[1]
        for i in range(1, of + 1):
            got = parts.get(i)
            if not got or not got[0] or got[1] != of:
                return ("read %s (%s): part %d of %d is %s; a kind= load takes one whole read run, never an earlier "
                        "run's slice in its place" % (run, ",".join(sorted(key)), i, of,
                                                      "not complete" if got else "not filed"))
            if os.path.abspath(got[2]) not in chosen:
                return "read %s part %d of %d is not among the chosen slices" % (run, i, of)
    return None


# Hosts where one course code holds several colleges' outlines and each page prints its own college (Peralta's four
# on lan.curriqunet.com, read into kb/course_outcomes/lan; the reader files college_printed). The page decides: a
# row is kept for the college it prints when that college's records name the code, and for no other; a page that
# prints no college, or one whose college's records do not name the code, loads nothing (S703).
PAGE_COLLEGE_HOSTS = {"lan"}


def page_college_problem(host: str, row: dict, names: dict) -> str | None:
    """Why a shared-code host's row loads for no college; None when it loads for the one its page prints."""
    if host not in PAGE_COLLEGE_HOSTS:
        return None
    printed = row.get("college_printed")
    if not printed:
        return "the page prints no college"
    named = [names.setdefault(slug, college_of(slug)) for slug in row.get("named_by") or []]
    if printed not in named:
        return "the page prints %s, whose records do not name the code" % printed
    return None


# A read whose source file names its college (Pedro's Mt. SAC WebCMS extract, S765) files each row with
# college_from_file and the college: the row loads for that college whether or not a loaded program record names the
# course, and one no record names carries NOT_IN_RECORDS (COBIx's load note, 2026-12-02: before this, colleges_for
# returned [] for such a course and the row was dropped without a word).
NOT_IN_RECORDS = "not_in_program_records"
SAME_AS_SLOS = "objectives_same_as_slos"   # an objective row whose list is the outline's SLO list again
NO_COLLEGE_WHY = "no loaded program record names the course, and the read names no college"


def college_from_file(row: dict) -> bool:
    return bool(row.get("college_from_file") and row.get("college"))


def colleges_for(host: str, row: dict, names: dict) -> list[str]:
    if host in PAGE_COLLEGE_HOSTS:
        return [] if page_college_problem(host, row, names) else [row["college_printed"]]
    codes = OFFERED_AT.get(host) or {}
    printed = [codes[c] for c in row.get("offered_at") or [] if c in codes]
    if printed:
        return printed
    named = [names.setdefault(slug, college_of(slug)) for slug in row.get("named_by") or []]
    if not named and college_from_file(row):
        return [row["college"]]
    return named


# One district, one course record (chatbox/build_program_courses.py: the Riverside district's programs list their
# sister colleges' courses, and coci_program_courses.course_college names the owner). An integrated outline that
# prints its colleges under College: was kept for those colleges alone, so a Moreno Valley or Norco program that
# lists a Riverside City course showed no outcomes for it: on 2026-12-05, 717 of the district's 836 Active-program
# courses without SLOs had them on file at the sister college (S776n). The same outline now also loads for each
# college whose loaded program records name the course, under SISTER_LISTED and SISTER_CONFIDENCE (Sam, 2026-12-01,
# "Load, don't hold": a flag and a 0-100 confidence, so one filter on the flag removes the batch). A college whose
# records do not name the course still gets no row.
# The San Diego district's outline prints one list of objectives for the course and the SLOs college by college, so its
# objectives were kept for the colleges whose SLO group it prints: 206 courses City's own records name, 17 of Mesa's and
# 9 of Miramar's held neither kind while read 43566273142 held their objectives (S881). They load for each college whose
# records name the course, under the same flag. The SLOs stay each college's own. On all 12 pages of trial 38350787486
# the outline's Colleges list names every college whose records name the course; on HUMA 101, LIBS 101 and MUSI 100 it
# names City and prints no City SLO.
SISTER_LISTED = "listed_by_sister_college"
# The text is the district outline's own, as printed; the one doubt is that the outline names another college.
SISTER_CONFIDENCE = 90
# The PDF outline road (Gavilan College, S777; kb/_course_outcomes_read.py PDF_HOSTS) carries a flag and a 0-100
# confidence as the no-gate roads do (Sam, 2026-12-01, "Load, don't hold"; S778), set here from the row's
# parsed_from so the filed reads and the parser fingerprint stay as counted. The flag names the batch, so one filter
# removes every PDF-read row. 90: each PDF is the college's own course outline of record at its public address, its
# code taken from the file name and joined to the college's loaded program records (not_in_program_records flags one
# that is not), and the parse matched the by-eye count on 11 of 12 trial pages (gavilan_recall.json); the title is not
# printed in a form the read checks, so the bar stays below the no-gate road's 95 for a control-number join.
PDF_ROAD_FLAG = "pdf_outline_read"
PDF_ROAD_CONFIDENCE = 90
# The second reader on #4307: Gavilan prints its content table under "CONTENT, STUDENT PERFORMANCE OBJECTIVES,
# OUT-OF-CLASS ASSIGNMENTS" (commas, no colon), which the reader of full read 47839879771 took for no heading, so the
# last SLO or objective before it carried the whole table (JLE 144's last SLO: 14,761 characters), and an SLO filed its
# "Measure of assessment ... Year assessed" trailer. That read filed no page text, so a reparse cannot mend it: the
# load cuts each PDF row's items with the reader's own pdf_items_cut (the same cut its parser now makes: the item the
# table's heading falls in is cut there and every item after it, the table's own units, drops; an item's assessment
# trailer is cut), and counts both (PDF_CUT, printed per load). The filed read stays as read.
PDF_CUT = {"items": 0, "dropped": 0}
# Butte College alone: its course outline objectives also load as SLOs (Sam, 2026-12-09 4:44 PM PT, relayed by COBIx
# on #4476: "go ahead and count their objectives as outcomes as well"; Butte's SLO Committee defines a course's SLOs
# as its outline objectives). Each Butte course whose outline printed objectives and no SLOs gets its objective row
# as every college does, and a copy of the same items as an SLO row under OBJECTIVES_AS_SLOS's flag and confidence,
# so one filter on the flag removes the batch; the objective row keeps its own confidence and flags. Keyed by the
# read's host folder and the college the row is for: no other college's Objectives heading reads as SLOs (S771's
# objectives_lead_in, #4141, stands everywhere else). A course with no objectives gets no SLO row and its skip
# says so (OBJECTIVES_AS_SLOS_GAP): the record stays, its gap noted.
OBJECTIVES_AS_SLOS = {"butte": {"college": "Butte College", "flag": "source_butte_objectives_as_slos",
                                "confidence": 80}}
OBJECTIVES_AS_SLOS_GAP = "no SLOs and no objectives"
COPIED = {"rows": 0}


def objectives_as_slos(host: str, college: str | None) -> dict | None:
    """The copy rule for this read's host and this college, or None: Butte College's rows from Butte's host only."""
    rule = OBJECTIVES_AS_SLOS.get(host)
    return rule if rule and college == rule["college"] else None


def prints_slos(r: dict) -> bool:
    """True when the outline printed SLOs of its own, which stand: objectives are copied only where it printed none."""
    return bool(r.get("outcomes") or any(g.get("outcomes") for g in r.get("groups") or []))


# A character the database refuses in any text: U+0000, and half of a surrogate pair. One U+0000 in Mission College's
# read stopped its load at the third batch on 2026-12-31, with 400 rows in and 840 out (S881).
REFUSED = re.compile("[\x00\ud800-\udfff]")
TAKEN_OUT: list[tuple] = []   # (code, title, characters) of each row that held one, printed per load


def storable(r: dict) -> dict:
    """The row with every character the database refuses out of its texts, each filed fingerprint of a changed row
    checked first and taken again after; any other row as filed."""
    found = [0]

    def clean(x):
        if isinstance(x, str):
            x, n = REFUSED.subn("", x)
            found[0] += n
            return x
        if isinstance(x, dict):
            return {k: clean(v) for k, v in x.items()}
        return [clean(v) for v in x] if isinstance(x, list) else x

    out = clean(r)
    if not found[0]:
        return r
    blocks = [(r, out, "outcomes", "fingerprint"), (r, out, "objectives", "objectives_fingerprint")]
    blocks += [(g, o, "outcomes", "fingerprint") for g, o in zip(r.get("groups") or [], out.get("groups") or [])]
    for filed, now, items, fp in blocks:
        if filed.get(items):
            if filed.get(fp) != fingerprint(filed[items]):
                raise SystemExit("%s: the filed %s does not match its %s" % (r.get("code"), fp, items))
            now[fp] = fingerprint(now[items])
    TAKEN_OUT.append((out.get("code"), out.get("title"), found[0]))
    return out


def taken_out_line() -> list[str]:
    """One printed line of the characters the database refuses (TAKEN_OUT), naming each row that held one."""
    return ["characters the database refuses, taken out: %d in %d row(s): %s"
            % (sum(n for _, _, n in TAKEN_OUT), len(TAKEN_OUT),
               "; ".join("%s %s" % (code, title) for code, title, _ in TAKEN_OUT))] if TAKEN_OUT else []


def pdf_cut(r: dict) -> dict:
    """A PDF-road row (parsed_from pdf) with its SLOs and objectives cut by the reader's pdf_items_cut, each filed
    fingerprint checked first and recomputed after; any other row as filed."""
    if r.get("parsed_from") != "pdf":
        return r
    from _course_outcomes_pdf_cut import pdf_items_cut
    out = dict(r)
    for items_key, fp_key in (("outcomes", "fingerprint"), ("objectives", "objectives_fingerprint")):
        items = r.get(items_key) or []
        if not items:
            continue
        if r.get(fp_key) != fingerprint(items):
            raise SystemExit("%s: the filed %s does not match its %s" % (r.get("code"), fp_key, items_key))
        cut = pdf_items_cut(items)
        kept = set(cut)
        PDF_CUT["items"] += sum(1 for a in items if a not in kept)
        PDF_CUT["dropped"] += len(items) - len(cut)
        out[items_key] = cut
        out[fp_key] = fingerprint(cut) if cut else None
    if r.get("outcomes") and r.get("shape") in ("list", "paragraph"):
        n = len(out["outcomes"])
        out["shape"] = "list" if n > 1 else ("paragraph" if n else "none")
        if not n:
            out["cut_empty"] = True   # no_slo_why names the cut, never "parsed no SLO"
    return out


def settled(r: dict, slo_read: bool = True) -> dict:
    """The row with every heading-only line and every page's own word out of its SLOs and objectives, and the end of a
    broken sentence joined to it, each filed fingerprint checked first and taken again after; any other row as filed."""
    out = settle_lists(r, slo_read)
    if out is not r:
        blocks = [(r, "outcomes", "fingerprint"), (r, "objectives", "objectives_fingerprint")]
        for block, items, fp in blocks + [(g, "outcomes", "fingerprint") for g in r.get("groups") or []]:
            if block.get(items) and block.get(fp) != fingerprint(block[items]):
                raise SystemExit("%s: the filed %s does not match its %s" % (r.get("code"), fp, items))
    return out


def heading_lines() -> list[str]:
    """One printed line per college, kind and outcome of the heading rule (HEADINGS)."""
    return ["headings dropped, %s: %d line(s) from %d %s list(s)%s"
            % (college, lines, lists, "SLO" if kind == "slo" else kind,
               "; %s%s" % (AFTER_WORDS[after], " (%d line(s))" % others if others else "") if after else "")
            for (college, kind, after), (lists, lines, others) in sorted(HEADINGS.items(), key=str)]


def page_word_lines() -> list[str]:
    """One printed line per college, kind and why of the page's own words (PAGE_WORDS)."""
    return ["page words dropped, %s: %d line(s) from %d %s list(s): %s"
            % (college, lines, lists, "SLO" if kind == "slo" else kind, PAGE_WORDS_WHY[why])
            for (college, kind, why), (lists, lines) in sorted(PAGE_WORDS.items())]


def ends_joined_lines() -> list[str]:
    """One printed line per college and kind of the sentence ends joined to the line above (ENDS_JOINED)."""
    return ["sentence ends joined, %s: %d line(s) in %d %s list(s), each to the line it finishes"
            % (college, lines, lists, "SLO" if kind == "slo" else kind)
            for (college, kind), (lists, lines) in sorted(ENDS_JOINED.items())]


def labels_off_lines() -> list[str]:
    """One printed line per college of the labels taken from before its outcomes (LABELS_OFF)."""
    return ["labels taken off, %s: %d in %d SLO list(s); the outcome's own words stay" % (college, labels, lists)
            for college, (lists, labels) in sorted(LABELS_OFF.items())]


def held_only(block: dict, kind: str) -> str | None:
    """What a list the rules emptied held, in words; None when none took a line from it. Madera's lists held a
    form of 125 lines, so a long list shows its first lines and the count of the rest."""
    words = (block.get("page_words") or {}).get(kind) or {}
    held = (("its heading", (block.get("heading_rule") or {}).get(kind) or []),
            ("a topic of the course content", words.get(TOPIC) or []),
            ("lines that stop before the outline's next section", words.get(SHORT) or []),
            ("the page's own words", [x for why, lines in words.items() if why not in (TOPIC, SHORT) for x in lines]))

    def shown(lines, most=4, wide=80):
        first = ", ".join(x if len(x) <= wide else x[:wide].rstrip() + " ..." for x in lines[:most])
        return first + (", and %d more line(s)" % (len(lines) - most) if len(lines) > most else "")
    return " and ".join("%s (%s)" % (what, shown(lines)) for what, lines in held if lines) or None


def sister_listed(host: str, row: dict, names: dict) -> list[str]:
    """The colleges whose loaded records name a course its integrated outline prints for a sister college only."""
    codes = OFFERED_AT.get(host) or {}
    printed = [codes[c] for c in row.get("offered_at") or [] if c in codes]
    if not printed:
        return []
    named = [names.setdefault(slug, college_of(slug)) for slug in row.get("named_by") or []]
    return [c for c in dict.fromkeys(named) if c and c not in printed]


def group_sisters(host: str, row: dict, names: dict) -> list[str]:
    """The district's colleges whose loaded records name the course, or the one the State's file lists it for where no record
    does, and whose SLO group its outline does not print; none where no group names a college GROUPS maps, so an outline the
    load cannot place is never guessed at."""
    maps = GROUPS.get(host) or {}
    printed = {maps[g["group"]] for g in row.get("groups") or [] if g.get("group") in maps}
    named = ([names.setdefault(slug, college_of(slug)) for slug in row.get("named_by") or []]
             or ([row["college"]] if college_from_file(row) else [])) if printed else []
    return [c for c in dict.fromkeys(named) if c in maps.values() and c not in printed]


def no_slo_why(r: dict) -> str:
    """Why a read row gives no SLO row, in words, so every skip prints its reason (Sam's rule, 2026-12-01: nothing
    drops silently; S778): the page did not answer, or it answered and the reader parsed no SLO from it."""
    if r.get("status") != 200:
        return "the outline answered HTTP %s, so nothing was read" % (r.get("status") if r.get("status") is not None
                                                                      else "nothing")
    if r.get("parsed_from") == "word" and r.get("why_none"):
        return "the Word file answered 200 and gives no list: %s" % r["why_none"]
    what = "no SLO (shape %s)" % (r.get("shape") or "none")
    if r.get("cut_empty"):
        what = ("SLO text that was all content-table heading or assessment trailer, cut by the load (pdf_items_cut), "
                "so no SLO")
    only = held_only(r, "slo")
    if only and not r.get("outcomes"):
        what = "an SLO list that held only %s, so no SLO" % only
    if r.get("objectives"):
        return "the outline answered 200 and the reader parsed %s; its %d objective(s) load as their own row" % (
            what, len(r["objectives"]))
    return "the outline answered 200 and the reader parsed %s and no objective" % what


def skip_lines(skipped: list[dict]) -> list[str]:
    """One printed line per skipped course, each with its reason, in a dry run and a live one alike (S778): a skip
    that carries no reason still prints, as one, never silently. The course id prints where the read row carries one;
    a read that files none (Gavilan's PDF index names no id) says so in words."""
    out = []
    for s in skipped:
        where = "".join(" %s" % x for x in (s.get("kind"), s.get("group") and "group %s" % s["group"]) if x)
        cid = s.get("course_id")
        out.append("  skipped %s (%s)%s: %s" % (s.get("course_code") or "-",
                                                "course id %s" % cid if cid else "no course id in the read", where,
                                                s.get("why") or "no reason recorded (status %s, shape %s)"
                                                % (s.get("status"), s.get("shape")))
                   + ("; gap noted: %s" % s["gap"] if s.get("gap") else ""))
    return out


def code_moves(host: str) -> dict[str, dict]:
    """{code as the filed read spells it: the plan's entry} from kb/course_outcomes/<host>/code_rekey_plan_*.json.

    A plan files a course-code move already made on the live rows (De Anza, S781n: "ACCT D001A" to "ACCT 1A", 1,705
    rows). The filed read keeps the printed code, and course_outcomes_load() keys on the code, so a load that posted
    the filed spelling inserted all 1,705 a second time (load 50891171230, 2026-12-21, rolled back the same day).
    Two plans that move one code to two codes stop the load."""
    out: dict[str, dict] = {}
    for path in sorted(glob.glob(os.path.join(OUT_DIR, host, "code_rekey_plan_*.json"))) if host else []:
        for p in json.load(open(path)).get("plan") or []:
            if out.setdefault(p["old_code"], p)["new_code"] != p["new_code"]:
                raise SystemExit("%s: two code plans move %s to different codes" % (host, p["old_code"]))
    return out


def moved(r: dict, moves: dict[str, dict]) -> dict:
    """The filed row under the code, confidence and flags its live rows carry; a row no plan names is unchanged. A
    plan that moves the code alone (City College of San Francisco, S866n: "SC 106" to "F SC 106") names no confidence,
    and the row keeps its own."""
    p = moves.get(r.get("code"))
    # A cut code two courses share moves for the one the plan names (Chabot, S866n: FT 1 is Intercollegiate Football,
    # outline 7150, and Fire Technology's Principles of Emergency Services, outline 8924; only 7150 is ATHL FT1).
    if not p or ("only_course_id" in p and str(r.get("course_id")) != str(p["only_course_id"])):
        return r
    if "confidence" not in p:
        return dict(r, code=p["new_code"])
    return dict(r, code=p["new_code"], confidence=p["confidence"], flags=list(p["flags"]))


# A page read again speaks through its newest read (S881). A reread of a few courses stands beside the whole read before
# it (_with_reads_a_partial_reread_superseded), so one page can stand in both. The older read of Shasta's FIRS 70 filed
# 173 lines of the course content as objectives, and a load of both reads would post them beside the course's own. A
# whole reread already replaces the read before it; this is the same rule for one page. A read speaks for the colleges
# it was asked for alone: Coastline's read of the Coast district's shared catalog also opened Orange Coast's ANTH A190.
def superseded(rows: list[dict], asked: dict, found: dict, reads: dict) -> tuple[list[dict], list[dict]]:
    """(the rows that stand, a skip with its reason for each list the page's newest read does not find again).
    asked: {(code, page): {run: the kinds it collects}}, each read that opened the page and gave its rows; found:
    {(college, code, page, kind, fingerprint): the runs that found this list}; reads: {run: (its date, the colleges it
    was asked for)}."""
    stand, left = [], []
    for r in rows:
        opened = asked.get((r["course_code"], r["source_url"])) or {}
        runs = [run for run, kinds in opened.items()
                if r["kind"] in kinds and reads[run][1] == reads[r["read_run"]][1]] or [r["read_run"]]
        newest = max(runs, key=lambda run: (reads[run][0], run))
        page = (r["college"], r["course_code"], r["source_url"], r["kind"])
        if newest == r["read_run"] or newest in found[page + (r["fingerprint"],)]:
            stand.append(r)
            continue
        other = any(newest in by for key, by in found.items() if key[:4] == page)
        left.append({"course_code": r["course_code"], "status": 200, "shape": r["shape"], "kind": r["kind"],
                     "college": r["college"], "why": "read %s opened the page again and %s" % (
                         newest, "holds another list" if other else "finds no list of this kind on it")})
    return stand, left


def rows_from(paths: list[str], host: str = "") -> tuple[list[dict], list[dict]]:
    """One row per college and course; a course whose outline printed no outcomes is
    skipped with its reason. A course read as groups (SDCCD) gives one row per group,
    for the college its title names."""
    names: dict[str, str] = {}
    moves = code_moves(host)
    rows, skipped, seen = [], [], set()
    asked: dict[tuple, dict] = {}   # which reads opened each page, and which lists each found there (superseded)
    found: dict[tuple, set] = {}
    reads: dict[str, tuple] = {}
    later: list[tuple] = []   # sister-college rows, added after every printed row (below)
    DROPPED.update(lines=0, rows=0)
    ROWS_IN.update(rows=0)
    PDF_CUT.update(items=0, dropped=0)
    COPIED.update(rows=0)
    HEADINGS.clear()
    PAGE_WORDS.clear()
    ENDS_JOINED.clear()
    LABELS_OFF.clear()
    TAKEN_OUT.clear()
    LABEL_CLEANED.update(colon=0, scans=0, part=0, placeholder=0, note=0, rows=0)

    def add(college, r, block, d, kind="slo", sister=False, copied=None):
        if host in LABEL_CLEAN_HOSTS:
            cleaned = label_clean(block)
            if cleaned is None:
                skipped.append({"course_code": r.get("code"), "status": r.get("status"), "shape": "none", "kind": kind,
                                "course_id": r.get("course_id"), "college": college, "why": "every filed line is a placeholder, a system note or a "
                                                           "label (None, N/A, a Part heading, the SCANS framework)"})
                return
            block = cleaned
        filed, block = block, no_letterless(block)
        if block is None:
            # Every line the page filed here holds no letter: nothing to load, and the row says why.
            DROPPED["rows"] += 1
            skipped.append({"course_code": r.get("code"), "status": r.get("status"), "shape": "none", "kind": kind,
                            "course_id": r.get("course_id"), "college": college, "why": why_all_dropped(filed)})
            return
        marks = block if kind == "slo" else r
        rule = marks.get("heading_rule") or {}
        for why, lines in ((marks.get("page_words") or {}).get(kind) or {}).items():
            count = PAGE_WORDS.setdefault((college, kind, why), [0, 0])
            count[0] += 1
            count[1] += len(lines)
        ends = (marks.get("ends_joined") or {}).get(kind)
        if ends:
            count = ENDS_JOINED.setdefault((college, kind), [0, 0])
            count[0] += 1
            count[1] += len(ends)
        labels = (marks.get("labels_off") or {}).get("slo") if kind == "slo" else None
        if labels:
            count = LABELS_OFF.setdefault(college, [0, 0])
            count[0] += 1
            count[1] += len(labels)
        if rule.get(kind):
            after = rule.get("after") if kind == "objective" else None
            count = HEADINGS.setdefault((college, kind, after), [0, 0, 0])
            for i, n in enumerate((1, len(rule[kind]), rule.get("lines", 0) if after else 0)):
                count[i] += n
        key = (college, r["code"], r["report"], kind, block["fingerprint"])
        found.setdefault(key, set()).add(str(d["run"]))
        if key in seen:
            return
        seen.add(key)
        rows.append({"college": college, "course_code": r["code"], "course_title": r.get("title"), "kind": kind,
                     "heading": block.get("heading"), "lead": block.get("lead"), "outcomes": block["outcomes"],
                     "maps_to": block.get("maps_to"),
                     "shape": block["shape"], "fingerprint": block["fingerprint"], "source_url": r["report"],
                     "source_kind": d.get("source_kind", "course_outline"), "source_system": d.get("system", "curriqunet"),
                     "read_run": str(d["run"])})
        if "confidence" in r:
            # The no-gate roads (kb/_laccd_elumen_read.py; Sam, 2026-11-28, r-slo-gates-to-bars-restart-nightly-sam-
            # 2026-11-28): each row carries its 0-100 confidence and its flags into the table.
            rows[-1].update(confidence=r.get("confidence"), flags=list(r.get("flags") or []))
        elif r.get("parsed_from") == "pdf":
            rows[-1].update(confidence=PDF_ROAD_CONFIDENCE, flags=[PDF_ROAD_FLAG])
        elif r.get("parsed_from") == "word":
            # Grossmont's Word outlines (S881): the marks the read of December 10 gave the same archive.
            import _course_outcomes_word
            rows[-1].update(_course_outcomes_word.marks(r, _state_file()[0].titles_agree))
        if kind == "slo" and r.get("other_course_labels"):
            confidence, flags = other_course_marks(rows[-1].get("confidence"), rows[-1].get("flags"))
            rows[-1].update(confidence=confidence, flags=flags)
        if r.get("load_flag"):
            # A flag the read itself put on the course (Sequoias' objectives_only_slo_link, an older outline that
            # prints a link where its SLOs would be) rides on every row the course gives, so one filter on the
            # flag finds the batch (hunt-courses-load-drops-read-load-flag: 25 rows loaded without it, #4488).
            flags = list(rows[-1].get("flags") or [])
            rows[-1]["flags"] = flags + ([r["load_flag"]] if r["load_flag"] not in flags else [])
        if kind == "objective" and r.get("objectives_same_as_slos") is True:
            # The outline's objectives repeat its SLO list word for word (College of San Mateo: 139 of the 418
            # outlines read on 2026-12-13; COBIx on #4449). The objective row loads, flagged, so one filter tells
            # a repeated list from objectives the college wrote apart; the SLO row is not flagged.
            flags = list(rows[-1].get("flags") or [])
            rows[-1]["flags"] = flags + ([SAME_AS_SLOS] if SAME_AS_SLOS not in flags else [])
        if college_from_file(r) and not r.get("named_by"):
            flags = list(rows[-1].get("flags") or [])
            rows[-1]["flags"] = flags + ([NOT_IN_RECORDS] if NOT_IN_RECORDS not in flags else [])
        if sister:
            flags = list(rows[-1].get("flags") or [])
            rows[-1].update(confidence=SISTER_CONFIDENCE,
                            flags=flags + ([SISTER_LISTED] if SISTER_LISTED not in flags else []))
        if copied:
            # The SLO row copied from the objectives (OBJECTIVES_AS_SLOS): its own flag and confidence.
            flags = list(rows[-1].get("flags") or [])
            rows[-1].update(confidence=copied["confidence"],
                            flags=flags + ([copied["flag"]] if copied["flag"] not in flags else []))
            COPIED["rows"] += 1
        if kind == "slo" and rule.get("after") == MOVED:
            # SLOs that came out of the outline's objective list (the heading rule): their own flag and confidence cap.
            confidence, flags = slos_from_list_marks(rows[-1].get("confidence"), rows[-1].get("flags"))
            rows[-1].update(confidence=confidence, flags=flags)

    def add_objectives(colleges, r, d):
        """The course objectives a page printed (Sam, 2026-11-02), one row per college beside its SLOs; a read
        filed before the reader took them carries none and adds nothing."""
        items = r.get("objectives") or []
        if r.get("status") != 200 or not items:
            return
        if r.get("objectives_fingerprint") != fingerprint(items):
            raise SystemExit("%s: the filed objectives fingerprint does not match its objectives" % r.get("code"))
        block = {"heading": r.get("objectives_heading"), "lead": r.get("objectives_lead"), "outcomes": items,
                 "maps_to": None, "shape": "list" if len(items) > 1 else "paragraph", "fingerprint": fingerprint(items)}
        for college in colleges:
            add(college, r, block, d, kind="objective")
            rule = objectives_as_slos(host, college)
            if rule and not prints_slos(r):
                add(college, r, block, d, kind="slo", copied=rule)
        for college in sister_listed(host, r, names) if r.get("shape") != "groups" else group_sisters(host, r, names):
            later.append((college, r, block, d, "objective"))

    for path in paths:
        d = json.load(open(path))
        # A read that collects objectives alone (the WebCMS extract prints no SLO text) files no SLO, so a row's
        # empty SLO block is no skip; its SLOs come from another read.
        slo_read = "slo" in (d.get("collects") or ["slo"])
        # A read's date is its first slice's, as read_ranks takes it.
        day = _when(d.get("at")) or _NEVER
        reads[str(d["run"])] = (min(reads.get(str(d["run"]), (day,))[0], day), _slug_set(d))
        for r in d["rows"]:
            ROWS_IN["rows"] += 1
            r = moved(settled(pdf_cut(storable(r)), slo_read), moves)
            why = page_college_problem(host, r, names) if r.get("status") == 200 else None
            if "confidence" in r and (r.get("why_none") or not (r.get("named_by") or college_from_file(r))):
                # A no-gate road keeps every outline in its read; one that met a hard stop (an empty record, the
                # wrong document, no SLOs and no objectives) or names no college loads nothing and is listed here.
                why = r.get("why_none") or "the row names no college"
            if not why and r.get("status") == 200 and r.get("shape") != "groups" and not colleges_for(host, r, names):
                # A course no loaded record names and no college the read names: a counted skip with its reason,
                # never a silent drop (COBIx's load note, 2026-12-02).
                why = NO_COLLEGE_WHY
            if why:
                skipped.append({"course_code": r.get("code"), "status": r.get("status"), "shape": r.get("shape"),
                                "course_id": r.get("course_id"), "why": why})
                continue
            if r.get("status") == 200:
                kinds = set(d.get("collects") or ["slo"]) | ({"objective"} if "objectives" in r else set())
                asked.setdefault((r["code"], r["report"]), {})[str(d["run"])] = kinds
            only = held_only(r, "objective")
            if only and not r.get("objectives"):
                skipped.append({"course_code": r.get("code"), "status": r.get("status"), "shape": "none",
                                "kind": "objective", "course_id": r.get("course_id"),
                                "why": "the objective list held only %s" % only})
            if r.get("status") == 200 and r.get("shape") == "groups" and untitled_groups(host, r):
                for g in r["groups"]:
                    if g.get("outcomes") and g.get("fingerprint") != fingerprint(g["outcomes"]):
                        raise SystemExit("%s: the filed fingerprint does not match its outcomes" % r.get("code"))
                items = [o for g in r["groups"] for o in g.get("outcomes") or []]
                colleges = colleges_for(host, r, names)
                add_objectives(colleges, r, d)
                if not items:
                    skipped.append({"course_code": r.get("code"), "status": r.get("status"), "shape": "groups",
                                    "course_id": r.get("course_id"), "why": "no untitled entry printed an outcome"})
                    continue
                words: dict[str, list] = {}
                for g in r["groups"]:
                    for why, lines in ((g.get("page_words") or {}).get("slo") or {}).items():
                        words.setdefault(why, []).extend(lines)
                block = {"heading": r.get("heading") or "Student Learning Outcomes",
                         "lead": next((g["lead"] for g in r["groups"] if g.get("lead")), None), "outcomes": items,
                         "maps_to": None, "shape": "list" if len(items) > 1 else "paragraph",
                         "fingerprint": fingerprint(items), "page_words": {"slo": words}, "ends_joined": {
                             "slo": [x for g in r["groups"] for x in (g.get("ends_joined") or {}).get("slo") or []]},
                         "labels_off": {
                             "slo": [x for g in r["groups"] for x in (g.get("labels_off") or {}).get("slo") or []]},
                         "heading_rule": {
                             "slo": [x for g in r["groups"] for x in (g.get("heading_rule") or {}).get("slo") or []]}}
                for college in colleges:
                    add(college, r, block, d)
                continue
            if r.get("status") == 200 and r.get("objectives"):
                if r.get("shape") == "groups":
                    # A district report prints one set of objectives for the course: each college whose group it names,
                    # and, flagged, each other college whose records name the course (add_objectives).
                    cols = [(GROUPS.get(host) or {}).get(g.get("group") or "") for g in r.get("groups") or []]
                    add_objectives([c for c in dict.fromkeys(cols) if c], r, d)
                else:
                    add_objectives(colleges_for(host, r, names), r, d)
            if r.get("status") == 200 and r.get("shape") == "groups":
                for g in r.get("groups") or []:
                    if not g.get("outcomes"):
                        if held_only(g, "slo"):
                            skipped.append({"course_code": r.get("code"), "status": r.get("status"), "shape": "groups",
                                            "group": g.get("group"), "course_id": r.get("course_id"),
                                            "why": "the group's SLO list held only %s" % held_only(g, "slo")})
                        continue
                    if g.get("fingerprint") != fingerprint(g["outcomes"]):
                        raise SystemExit("%s (%s): the filed fingerprint does not match its outcomes"
                                         % (r.get("code"), g.get("group")))
                    college = (GROUPS.get(host) or {}).get(g.get("group") or "")
                    if not college:
                        skipped.append({"course_code": r.get("code"), "status": r.get("status"),
                                        "shape": "groups", "group": g.get("group"), "course_id": r.get("course_id"),
                                        "why": "the group names no college this host maps"})
                        continue
                    add(college, r, g, d)
                continue
            if not slo_read and r.get("status") == 200:
                continue
            if r.get("status") != 200 or r.get("shape") not in ("list", "paragraph") or not r.get("outcomes"):
                copy_to = [c for c in (colleges_for(host, r, names) if r.get("status") == 200 else [])
                           if objectives_as_slos(host, c)]
                if copy_to and r.get("objectives"):
                    continue   # its objectives loaded as the SLO row too (add_objectives): no skip
                skip = {"course_code": r.get("code"), "status": r.get("status"), "shape": r.get("shape"),
                        "course_id": r.get("course_id"), "why": no_slo_why(r)}
                if copy_to:
                    skip["gap"] = OBJECTIVES_AS_SLOS_GAP
                skipped.append(skip)
                continue
            if r.get("fingerprint") != fingerprint(r["outcomes"]):
                raise SystemExit("%s: the filed fingerprint does not match its outcomes" % r.get("code"))
            for college in colleges_for(host, r, names):
                add(college, r, r, d)
            for college in sister_listed(host, r, names):
                later.append((college, r, r, d, "slo"))
    # The sister rows go in last, after every slice's own rows, and never where the college already has its own row
    # for the course and kind: a flagged row must not stand in for one the outline prints for that college, or the
    # flag's delete would take a real row (the second reader's finding on #4218).
    own = {(x["college"], x["course_code"], x["kind"]) for x in rows}
    for college, r, block, d, kind in later:
        if (college, r["code"], kind) not in own:
            add(college, r, block, d, kind=kind, sister=True)
    if len(reads) > 1:
        rows, again = superseded(rows, asked, found, reads)
        skipped += again
    return rows, skipped


SCORED_COLUMNS = "course_outcomes?select=confidence,flags&limit=1"
SCORED_MIGRATION = "kb/migrations/2026-11-29_course_outcomes_confidence.sql"


def _probe(path: str, key: str) -> int:
    """The HTTP status of one PostgREST read (a read of a column the table lacks answers 400)."""
    req = urllib.request.Request(SUPABASE_URL + "/rest/v1/" + path,
                                 headers={"apikey": key, "Authorization": "Bearer " + key})
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return resp.status
    except urllib.error.HTTPError as exc:
        return exc.code


def scored_columns_problem(rows: list[dict], key: str, probe=None) -> str | None:
    """Why a load of rows that carry confidence or flags (the no-gate roads) must not post: the table lacks the
    columns, and the load function from before the migration would drop both keys without a word (#3979's
    reviewer). None when no row carries them or the columns answer."""
    if not any("confidence" in r or "flags" in r for r in rows):
        return None
    try:
        status = (probe or _probe)(SCORED_COLUMNS, key)
    except Exception as exc:  # unreachable: refuse rather than guess
        status = "unreachable (%s)" % (str(exc).splitlines() or [type(exc).__name__])[0][:120]
    if status == 200:
        return None
    return ("load refused: these rows carry confidence and flags, and course_outcomes.confidence/flags answered %s. "
            "Apply %s first (kb/migrations/.apply), then load again; nothing was posted." % (status, SCORED_MIGRATION))


def _rpc(body: dict, key: str) -> dict:
    req = urllib.request.Request(
        SUPABASE_URL + "/rest/v1/" + LOAD_RPC, data=json.dumps(body).encode(),
        headers={"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json"},
        method="POST")
    with urllib.request.urlopen(req, timeout=120) as resp:
        return json.loads(resp.read().decode() or "{}")


def _lit(v) -> str:
    return "'%s'" % str(v).replace("'", "''")


def rollback_by_key(sent: list[dict]) -> str | None:
    """The delete that holds when a batch's response is lost (S649 review of #3263): every row this load could have
    inserted carries one of the sent rows' (college, read_run) pairs and kinds. read_run is a column of
    course_outcomes (chatbox/supabase_course_outcomes.sql), filed from the read, so a reread's fresh run scopes it
    exactly. It also takes rows an earlier load of the same read inserted, so run it only to undo every load of
    that read."""
    sent = [r for r in sent if r.get("college") and str(r.get("read_run") or "").isdigit()]
    if not sent:
        return None
    kinds = sorted({r.get("kind") or "slo" for r in sent})
    pairs = sorted({(r["college"], str(r["read_run"])) for r in sent})
    return ("-- also removes rows an earlier load of these read runs inserted\n"
            "delete from public.course_outcomes where kind in (%s) and (college, read_run) in (%s);"
            % (", ".join(_lit(k) for k in kinds), ", ".join("(%s, %s)" % (_lit(c), int(run)) for c, run in pairs)))


LIVE_PAGE = 1000
LIVE_SELECT = "course_outcomes?select=id,college,course_code,kind,source_url,fingerprint,read_run&order=id&read_run=in.(%s)"


def _block_key(r: dict) -> tuple:
    return (r["college"], r["course_code"], r.get("kind") or "slo", r["source_url"], str(r["read_run"]))


def _get_page(path: str, key: str, start: int) -> list[dict]:
    """One Range page of a PostgREST read (Rule 10 b: a read of this table is paginated, never one capped call).
    When the live rows are an exact multiple of LIVE_PAGE, the page after the last answers HTTP 416; that page is
    empty. A 416 on the first page is not that case and raises, so the load stops."""
    req = urllib.request.Request(SUPABASE_URL + "/rest/v1/" + path,
                                 headers={"apikey": key, "Authorization": "Bearer " + key, "Range-Unit": "items",
                                          "Range": "%d-%d" % (start, start + LIVE_PAGE - 1)})
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            return json.loads(resp.read().decode() or "[]")
    except urllib.error.HTTPError as e:
        if e.code == 416 and start > 0:  # the range starts past the last row: the read is complete (#5334)
            return []
        raise


def live_blocks(rows: list[dict], key: str, get=None) -> dict[tuple, dict[str, int]]:
    """The live blocks of the read runs these rows carry: (college, course, kind, source, read run) -> {fingerprint:
    id}. Every page is read; an answer that is not a list of rows raises, so the load stops rather than guess."""
    runs = sorted({str(r["read_run"]) for r in rows if str(r.get("read_run") or "").isdigit()}, key=int)
    live: dict[tuple, dict[str, int]] = {}
    for i in range(0, len(runs), 40):
        path, start = LIVE_SELECT % ",".join(runs[i:i + 40]), 0
        while True:
            page = (get or _get_page)(path, key, start)
            if not isinstance(page, list) or any(not isinstance(x, dict) or "fingerprint" not in x for x in page):
                raise ValueError("the live read of course_outcomes did not answer with rows")
            for x in page:
                live.setdefault(_block_key(x), {})[x["fingerprint"]] = x["id"]
            if len(page) < LIVE_PAGE:
                break
            start += LIVE_PAGE
    return live


def reparsed_split(rows: list[dict], live: dict[tuple, dict[str, int]]) -> tuple[list[dict], list[dict]]:
    """(rows to post, re-parsed blocks held). A block is held when the table already holds, from the same read run of
    the same page, a block for its college, course and kind that this load no longer files, and does not hold this
    one: the filed read was parsed or cleaned again after it loaded, and an insert-only load would add the new text
    beside the old under one read run, where neither is the current one (Orange Coast, load 51266654355: five SLO
    blocks of read 42585338847 live twice; hunt-courses-orange-coast-five-slo-blocks-live-twice-s866n). A reread
    carries a new read run and is never held: its changed text loads beside the old, as the table's rule says. A
    page that prints two blocks, one loaded and one not, is not held either: the loaded one is still filed."""
    filed: dict[tuple, set] = {}
    for r in rows:
        filed.setdefault(_block_key(r), set()).add(r["fingerprint"])
    post, held = [], []
    for r in rows:
        there = live.get(_block_key(r)) or {}
        gone = sorted(i for fp, i in there.items() if fp not in filed[_block_key(r)])
        if gone and r["fingerprint"] not in there:
            held.append({"college": r["college"], "course_code": r["course_code"], "kind": r.get("kind") or "slo",
                         "read_run": str(r["read_run"]), "source_url": r["source_url"],
                         "fingerprint": r["fingerprint"], "items": len(r["outcomes"]), "live_ids": gone,
                         "why": "the same read's block is live under another fingerprint; not added beside it"})
        else:
            post.append(r)
    return post, held


OTHER_SELECT = ("course_outcomes?select=id,college,course_code,course_title,kind,source_url,fingerprint,read_run,loaded_at,flags,"
                "confidence,source_system&order=id&college=in.(%s)")


def live_courses(rows: list[dict], key: str, get=None) -> dict[tuple, list[dict]]:
    """Every live row of the colleges these rows name: (college, course, kind) -> [{id, read_run, fingerprint,
    loaded_at, flags, course_title}]. Read by college, every page (Rule 10 b); an answer that is not rows raises, so the load stops."""
    colleges = sorted({r["college"] for r in rows if r.get("college")})
    live: dict[tuple, list[dict]] = {}
    for i in range(0, len(colleges), 10):
        names = ",".join(urllib.parse.quote('"%s"' % c.replace('"', "")) for c in colleges[i:i + 10])
        path, start = OTHER_SELECT % names, 0
        while True:
            page = (get or _get_page)(path, key, start)
            if not isinstance(page, list) or any(not isinstance(x, dict) or "fingerprint" not in x for x in page):
                raise ValueError("the live read of course_outcomes did not answer with rows")
            for x in page:
                live.setdefault((x.get("college"), x.get("course_code"), x.get("kind") or "slo"), []).append(
                    {"id": x.get("id"), "read_run": str(x.get("read_run")), "fingerprint": x["fingerprint"],
                     "source_url": x.get("source_url"), "loaded_at": x.get("loaded_at"), "flags": x.get("flags") or [],
                     "course_title": x.get("course_title"), "confidence": x.get("confidence"),
                     "source_system": x.get("source_system")})
            if len(page) < LIVE_PAGE:
                break
            start += LIVE_PAGE
    return live


def other_read_split(rows: list[dict], live: dict[tuple, list[dict]],
                     read_dates: dict) -> tuple[list[dict], list[dict], list[dict]]:
    """(rows to post, blocks held, blocks named). It looks at a block the table lacks whose college, course and kind
    are already live from another read run.

    The table's rule is that the newest read per college, course and kind is current, and each reader ranks a row
    by its loaded_at (kb/_outcome_read_order.py: the table keeps no read date). A block posted today is therefore
    the current one tomorrow, whatever the age of its read. Golden West, load 51527677957: 22 SLO blocks of the Nov
    18 read went in beside rows of the Nov 2 read and 2 objective blocks of the reread beside the Nov 18 read's,
    each the newer read, so each is rightly current (live read 2026-12-24, about 08:20Z, 24 of 24). Those are NAMED on the
    receipt (`beside_other_read_rows`), so a receipt says which courses changed their current block.

    HELD is the other direction: the live row comes from a read newer than this block's read, so posting would put
    the older read's text on top of it. The live row's date is its read's filed date when this host files that read,
    else its loaded_at. A date that cannot be read holds nothing: the block posts and is named.

    A block whose text is already live at its own address, from any read, is left out of both lists: the load
    function keeps the live row, so nothing is posted beside anything.

    A statewide substitute is not a read of the college, so it holds nothing and names nothing, whatever its date
    (S881: the 898 filed on 2026-12-31 are newer than every read on file that day). Neither does a row filed from another
    course's outline (SHARED_FLAGS) against the course's own."""
    post, held, named = [], [], []
    for r in rows:
        yields = set(STAND_IN_FLAGS) | (set() if set(r.get("flags") or ()) & set(SHARED_FLAGS) else set(SHARED_FLAGS))
        there = [x for x in live.get((r["college"], r["course_code"], r.get("kind") or "slo")) or []
                 if not set(x.get("flags") or ()) & yields]
        run = str(r["read_run"])
        if not there or any(x["fingerprint"] == r["fingerprint"]
                            and (x["read_run"] == run or x.get("source_url") == r["source_url"]) for x in there):
            # Nothing live for the course, or this block is live already: from this read, or from another read at
            # the same address with the same text. The table's key is (college, course, address, kind,
            # fingerprint), so the function keeps the live row and inserts nothing; such a block is neither named
            # nor held (Coastline, load 51554374572: 522 named where 16 were inserted beside an older row).
            post.append(r)
            continue
        others = [x for x in there if x["read_run"] != run]
        if not others:
            post.append(r)
            continue
        mine = (read_dates.get(run) or (None,))[0]
        newer = []
        for x in others:
            when = (read_dates.get(x["read_run"]) or (None,))[0] or _when(x.get("loaded_at"))
            if mine is not None and when is not None and when > mine:
                newer.append(x)
        entry = {"college": r["college"], "course_code": r["course_code"], "kind": r.get("kind") or "slo",
                 "read_run": run, "fingerprint": r["fingerprint"], "items": len(r["outcomes"]),
                 "live_ids": sorted(x["id"] for x in (newer or others)),
                 "live_read_runs": sorted({x["read_run"] for x in (newer or others)})}
        if newer:
            held.append(dict(entry, why="a newer read's block is live for the course; an older read's block is not "
                                        "posted on top of it"))
        else:
            named.append(dict(entry, why="posted beside an older read's row; this block is the current one"
                              if mine is not None else "posted beside another read's row; this read's date is not "
                                                       "filed, so which is newer was not judged"))
            post.append(r)
    return post, held, named


def other_read_lines(held: list[dict], named: list[dict]) -> list[str]:
    out = ["older-read blocks held, not posted: %d" % len(held)]
    for h in held:
        out.append("  held: %s %s (%s), read %s: %d item(s) filed; live id(s) %s come from newer read(s) %s"
                   % (h["college"], h["course_code"], h["kind"], h["read_run"], h["items"],
                      ", ".join(map(str, h["live_ids"])), ", ".join(h["live_read_runs"])))
    out.append("blocks posted beside another read's row (named on the receipt): %d" % len(named))
    for h in named[:40]:
        out.append("  beside: %s %s (%s), read %s; live id(s) %s of read(s) %s"
                   % (h["college"], h["course_code"], h["kind"], h["read_run"],
                      ", ".join(map(str, h["live_ids"])), ", ".join(h["live_read_runs"])))
    if len(named) > 40:
        out.append("  ... and %d more, each on the receipt" % (len(named) - 40))
    return out


def reparsed_lines(held: list[dict]) -> list[str]:
    out = ["re-parsed blocks held, not posted: %d" % len(held)]
    for h in held:
        out.append("  held: %s %s (%s), read %s: %d item(s) filed; live id(s) %s hold another text"
                   % (h["college"], h["course_code"], h["kind"], h["read_run"], h["items"],
                      ", ".join(map(str, h["live_ids"]))))
    return out


def receipt_of(host: str, run: str, paths: list[str], rows: list[dict], skipped: list[dict],
               results: list[dict], error: str | None, kind: str = "all", held_back: int = 0,
               sent: list[dict] | None = None, reparsed: list[dict] | None = None,
               older_held: list[dict] | None = None, beside: list[dict] | None = None,
               unposted: list[dict] | None = None, left: list[dict] | None = None,
               under: list[dict] | None = None, family: dict | None = None, renamed: dict | None = None,
               same_title: dict | None = None) -> dict:
    """sent: the rows in batches actually posted (a batch that raised is counted: it may have committed).
    Default every row. reparsed: the blocks reparsed_split held, each named with the live ids it would have stood
    beside. unposted: the held-back rows for a course the table holds no row of that kind for (never_posted). left:
    the rows a kind=missing load skipped (missing_only). under: the statewide substitutes its rows take the place of.
    family: the rows family outlines gave the courses they are for, the ones held, and the courses under another title.
    renamed: the rows renamed courses took from their outline under its newer code, and the pairs left out, by reason.
    same_title: what same_title_on() says, on the receipt of host=same_title_outlines alone."""
    sent = rows if sent is None else sent
    ids = [k["id"] for res in results for k in res.get("inserted_keys") or []]
    return {
        "what": "course_outcomes_load: course SLOs as printed, by college and course (Sheet 70 card 3)",
        "host": host, "load_run": run, "reads": [os.path.relpath(p, os.path.dirname(HERE)) for p in paths],
        "kind": kind, "held_back": held_back,
        "held_back_never_posted": len(unposted or []), "held_back_never_posted_rows": unposted or [],
        # A kind=missing load names every course it skipped, by college and kind, with the reason.
        "left_rows": left_rows(left or []),
        "statewide_gives_way": len(under or []), "statewide_gives_way_rows": under or [],
        "family_outlines": family or {"posted": 0, "held": [], "other_title": []},
        "renamed_outlines": renamed or {"posted": 0, "left_out": []},
        **({"same_title_outlines": same_title} if same_title else {}),
        "reparsed_held": len(reparsed or []), "reparsed_held_rows": reparsed or [],
        # other_read_split: a block of an older read not posted on top of a newer read's row, and each block posted
        # beside another read's row (it becomes the course's current block).
        "older_read_held": len(older_held or []), "older_read_held_rows": older_held or [],
        "beside_other_read": len(beside or []), "beside_other_read_rows": beside or [],
        "posted": len(sent), "inserted": len(ids), "kept": sum(res.get("kept", 0) for res in results),
        "skipped": len(skipped), "skipped_rows": skipped, "error": error,
        "inserted_keys": [k for res in results for k in res.get("inserted_keys") or []],
        "rollback": ("delete from public.course_outcomes where id in (%s);" % ", ".join(map(str, ids)))
                    if ids else None,
        # Only when a batch failed: its response may be lost though it committed. On a clean load the ids are
        # the whole record, and a key-scoped delete would also take rows an earlier load of the same read inserted.
        "rollback_by_key_if_error": rollback_by_key(sent) if error else None,
        "rollback_note": ("rollback deletes the ids the responses named. rollback_by_key_if_error is filed only "
                          "when error is set: a batch may have committed without its response. It takes every "
                          "row of the sent kinds and (college, read_run) pairs, including any an earlier load "
                          "of the same read inserted."),
    }


def posted(rows: list[dict], run: str, key: str) -> tuple[list[dict], str | None, list[dict]]:
    """(each batch's answer, the error that stopped the load or None, the rows in the batches sent)."""
    results, sent = [], []
    for i in range(0, len(rows), BATCH):
        batch = rows[i:i + BATCH]
        sent.extend(batch)  # counted before the call: a batch that raises may still have committed
        try:
            results.append(_rpc({"p_run": run, "p_rows": batch}, key))
        except Exception as exc:  # the receipt still files what loaded before it
            return results, "batch %d: %s" % (i // BATCH + 1, (str(exc).splitlines() or [type(exc).__name__])[0][:300]), sent
    return results, None, sent


def file_receipt(receipt: dict) -> str:
    os.makedirs(RECEIPTS, exist_ok=True)
    path = os.path.join(RECEIPTS, "course_outcomes_%s_%s.json" % (receipt["host"], receipt["load_run"]))
    with open(path, "w") as f:
        json.dump(receipt, f, ensure_ascii=False, indent=1)
        f.write("\n")
    return path


def renamed_on(sent: list[dict], left: list[dict]) -> dict:
    """What a receipt says of the renamed courses among the rows sent."""
    return {"posted": sum(1 for r in sent if RENAMED_OUTLINE in (r.get("flags") or [])), "left_out": left}


# The one load of outlines already on file (host=renamed_outlines in kb/course_outcomes/.load): it reads no page and no filed
# read, only the table, and adds the rows renamed_rows() gives. slugs= keeps the colleges named; none means every college.
RENAMED_HOST = "renamed_outlines"
RENAMED_CEILING = 1250   # the live plan read on December 31, 2026: 1,139 rows for 616 courses; a wider rule files none until its plan is read
ROW_SELECT = ("course_outcomes?select=id,college,course_code,course_title,kind,heading,lead,outcomes,maps_to,shape,fingerprint,"
              "source_url,source_kind,source_system,read_run&order=id&id=in.(%s)")


def current_rows(live: dict[tuple, list[dict]]) -> list[dict]:
    """The rows of each course's current read, by kind, as a page shows them: its newest read on file (row_rank), however
    each read spells the code."""
    rows = [dict(x, college=c, course_code=code, kind=kind) for (c, code, kind), there in live.items() for x in there
            if counts_toward_loaded(x.get("flags"))]
    course = lambda r: _posted_key(r["college"], r["course_code"], r["kind"])  # noqa: E731
    newest = newest_runs(rows, course)
    return [r for r in rows if _run(r["read_run"]) == newest[course(r)]]


def file_renamed(run: str, slugs: list[str], dry: bool) -> int:
    """host=renamed_outlines."""
    def plan(rows, live):
        light, left = renamed_rows(rows, live)
        return light, left, renamed_lines(light, left) or ["renamed courses: none to file"]
    return file_from_table(RENAMED_HOST, RENAMED_OUTLINE, RENAMED_CEILING, plan, lambda sent, left: {
        "renamed": renamed_on(sent, left)}, run, slugs, dry)


# The same kind of load for one title under two codes (same_title_rows), run once.
SAME_TITLE_HOST = "same_title_outlines"
SAME_TITLE_CEILING = 919
# The plan of January 1, 2027, and five percent: 876 rows for 505 courses at 73 colleges. It is the load's own log of the live table
# (run 53178740938, 18:14 UTC; 855 of its 856 rows stand under FORM_TITLE) with seven reads loaded after it, each by kind=missing:
# Santa Ana 53167730136, Cuesta 53168752047, Rio Hondo 53170464280, San Joaquin Delta 53171400591, Saddleback 53172416829, and San
# Bernardino Valley 53168039907 and 53175995400. A wider rule files none until its plan is read.


def same_title_on(sent: list[dict], left: list[dict]) -> dict:
    """What the receipt says of the rows sent: by class and college, what was left out, and the measure behind the confidence."""
    def n(rows):
        return {"courses": len({(r["college"], r["course_code"]) for r in rows}), **{
            k: sum(1 for r in rows if r["kind"] == k) for k in ONE_KIND}}
    return {"posted": len(sent), **n(sent),
            "by_class": {f: n([r for r in sent if f in r["flags"]]) for f in [*SAME_TITLE_BY.values(), OTHER_NUMBER]},
            "by_college": {c: n([r for r in sent if r["college"] == c]) for c in sorted({r["college"] for r in sent})},
            "left_out": same_title_left(left), "measure": same_title_measure()}


def file_same_title(run: str, slugs: list[str], dry: bool) -> int:
    """host=same_title_outlines."""
    def plan(rows, live):
        light, left = same_title_rows(rows, live)
        return light, left, same_title_lines(light, left)
    return file_from_table(SAME_TITLE_HOST, SAME_TITLE_OUTLINE, SAME_TITLE_CEILING, plan, lambda sent, left: {
        "same_title": same_title_on(sent, left)}, run, slugs, dry)


def file_from_table(host: str, flag: str, ceiling: int, plan, said, run: str, slugs: list[str], dry: bool) -> int:
    """A load of outlines already on file under other courses' codes. plan(the current rows, all of them): (the rows to file,
    what was left out, the log's lines); said(the rows sent, what was left out): what receipt_of() takes for them."""
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if not key:
        print("SUPABASE_SERVICE_KEY is not set; the load of %s reads the table and posts with it." % host)
        return 2
    if not run.isdigit() and not dry:
        print("a numeric run id is required (--run, or GITHUB_RUN_ID)")
        return 2
    colleges = [{"college": college_of(s)} for s in slugs] or [{"college": c} for c in sorted(_state_codes())]
    live = live_courses(colleges, key)
    light, left, lines = plan(current_rows(live), live)
    for line in lines:
        print(line)
    if len(light) > ceiling:
        print("load refused: %d rows, and the plan that was read allows %d; nothing was posted." % (len(light), ceiling))
        return 2
    if dry or not light:
        return 0
    whole: dict[int, dict] = {}
    ids = sorted({r["id"] for r in light})
    for i in range(0, len(ids), 100):
        for x in _get_page(ROW_SELECT % ",".join(map(str, ids[i:i + 100])), key, 0):
            whole[x.pop("id")] = x
    if set(ids) - set(whole):
        print("load refused: %d of the %d outline rows could not be read again; nothing was posted."
              % (len(set(ids) - set(whole)), len(ids)))
        return 2
    rows = [dict(whole[r["id"]], read_run=str(whole[r["id"]]["read_run"]), **{k: r[k] for k in (
        "course_code", "confidence", "flags")}) for r in light]
    problem = scored_columns_problem(rows, key)
    if problem:
        print(problem)
        return 2
    under = stand_ins_under(rows, live)
    for line in stand_in_lines(under):
        print(line)
    results, error, sent = posted(rows, run, key)
    receipt = receipt_of(host, run, [], rows, [], results, error, sent=sent, under=under, **said(sent, left))
    # rollback_by_key_if_error names read runs the outlines' own rows carry, so this load's undo is by flag instead.
    receipt["rollback_by_key_if_error"] = (
        "select public.course_outcomes_delete_by_flag('%s', false);" % flag) if error else None
    path = file_receipt(receipt)
    print("load: %d posted, %d inserted, %d kept%s; receipt %s" % (
        receipt["posted"], receipt["inserted"], receipt["kept"], "; STOPPED at " + error if error else "",
        os.path.relpath(path, os.path.dirname(HERE))))
    return 1 if error else 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", required=True, help="the read's host folder, e.g. rccd")
    ap.add_argument("--run", default=os.environ.get("GITHUB_RUN_ID", ""))
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--kind", default="all", choices=KINDS,
                    help="objective: post the objective rows only (the objectives reread); missing: post, of both "
                         "kinds, only the rows of a course the table holds none of that kind for; missing_slo: the "
                         "same, SLO rows only; default every row")
    ap.add_argument("--slugs", default="", help="only the reads whose slugs name one of these (comma list)")
    a = ap.parse_args(argv)
    slugs = [x.strip() for x in a.slugs.split(",") if x.strip()]
    if a.host == RENAMED_HOST:
        return file_renamed(a.run, slugs, a.dry)
    if a.host == SAME_TITLE_HOST:
        return file_same_title(a.run, slugs, a.dry)
    shared = shared_folder_problem(a.host, slugs)
    if shared:
        print("load refused: %s" % shared)
        return 2
    missing = unknown_slugs(a.host, slugs)
    if missing:
        print("--slugs names %s, which no complete read of %s names" % (", ".join(missing), a.host))
        return 2
    paths = read_files(a.host, slugs)
    if not paths:
        print("no complete read filed for %s" % a.host)
        return 2
    if a.kind != "all":
        problem = whole_run_problem(a.host, slugs, paths)
        if problem:
            print("kind=%s load refused: %s" % (a.kind, problem))
            return 1
    every, skipped = rows_from(paths, a.host)
    rows, held_back = only_kind(every, a.kind)
    with_marks(rows)
    family, other_title = family_rows(rows)
    rows = rows + family
    held_rows = [r for r in every if a.kind in ONE_KIND and r["kind"] != a.kind]
    if a.kind != "all" and not rows:
        # A kind= line left in .load must never turn a later ordinary load into a silent no-op.
        print("kind=%s found no %s rows in the reads of %s: nothing to load. A stale kind= line in "
              "kb/course_outcomes/.load? Remove it for an ordinary load." % (a.kind, KEEPS.get(a.kind, a.kind), a.host))
        return 1
    if a.kind in MISSING:   # "missing" keeps every row; "missing_slo" holds the objective rows back
        held_rows = [r for r in every if r["kind"] != KEEPS.get(a.kind, r["kind"])]
    colleges: dict[str, int] = {}
    for r in rows:
        colleges[r["college"]] = colleges.get(r["college"], 0) + 1
    print("reads: %d (%s)" % (len(paths), ", ".join(re.sub(r"^read_|\.json$", "", os.path.basename(p)) for p in paths)))
    print("reads: %d; rows: %d (%s); skipped courses: %d; kind %s, held back %d"
          % (len(paths), len(rows), ", ".join("%s %d" % kv for kv in sorted(colleges.items())), len(skipped),
             a.kind, held_back))
    print("dropped as holding no letter: %d line(s); %d row(s) left with none" % (DROPPED["lines"], DROPPED["rows"]))
    print("rows in: %d; rows filed: %d (%d items); rows skipped: %d%s"
          % (ROWS_IN["rows"], len(rows), sum(len(r["outcomes"]) for r in rows), len(skipped),
             "".join("; %s %d" % (f, n) for f, n in sorted(flag_counts(rows).items()))))
    print(confidence_line(rows))
    for line in family_lines(rows, other_title):
        print(line)
    if COPIED["rows"]:
        print("SLO rows copied from the outline's objectives (%s): %d"
              % (OBJECTIVES_AS_SLOS[a.host]["flag"] if a.host in OBJECTIVES_AS_SLOS else "objectives as SLOs",
                 COPIED["rows"]))
    if PDF_CUT["items"]:
        print("PDF items changed by the cut at the content table or the assessment trailer: %(items)d; of them "
              "dropped (the table's own units, or left empty): %(dropped)d" % PDF_CUT)
    for line in (taken_out_line() + heading_lines() + page_word_lines() + ends_joined_lines() + labels_off_lines()
                 + skip_lines(skipped)):
        print(line)
    if a.host in LABEL_CLEAN_HOSTS:
        print("labels cleaned: %(colon)d leading colon(s) stripped; %(scans)d SCANS line(s), %(part)d Part heading(s), "
              "%(placeholder)d placeholder(s) and %(note)d system note(s) dropped; %(rows)d block(s) left with none"
              % LABEL_CLEANED)
    key = os.environ.get("SUPABASE_SERVICE_KEY")
    if a.dry and not key:
        print("re-parsed blocks: not checked (no SUPABASE_SERVICE_KEY, so the table was not read)")
        print("renamed courses: not checked, for the same reason (the table says which courses hold an outline of their own)")
        by = "by the load receipts; the table was not read"
        if a.kind in KEEPS:
            for line in never_posted_lines(never_posted(held_rows, a.host, posted_on_receipts()[0]), KEEPS[a.kind], by):
                print(line)
        if a.kind in MISSING:
            for line in missing_lines(*missing_only(rows, a.host, posted_on_receipts()[0]), by):
                print(line)
        return 0
    if not key:
        print("SUPABASE_SERVICE_KEY is not set; the load function takes only the service role.")
        return 2
    try:
        blocks = live_blocks(rows, key)
        rows, reparsed = reparsed_split(rows, blocks)
    except Exception as exc:  # the check could not read the table: stop, never post unchecked
        print("load refused: the table could not be read for re-parsed blocks (%s); nothing was posted."
              % (str(exc).splitlines() or [type(exc).__name__])[0][:200])
        return 2
    for line in reparsed_lines(reparsed):
        print(line)
    try:
        live = live_courses(rows + held_rows, key)
        rows, family_held = family_split(rows, live)
        for r in family_held:
            print("  family outline held, the course has an outline of its own: %s %s (%s)"
                  % (r["college"], r["course_code"], r["kind"]))
        # Asked of every row a newer read does not outrank, the ones a kind=missing load leaves too: HIST 2's SLOs can be on
        # file and HIS 2's missing.
        renamed, not_renamed = renamed_rows(other_read_split(rows, live, read_ranks(_heads(a.host)))[0], live)
        for line in renamed_lines(renamed, not_renamed):
            print(line)
        rows = rows + reparsed_split(renamed, blocks)[0]
        left = []
        if a.kind in MISSING:
            # A row filed from another course's outline holds no place against the course's own.
            by = {True: [], False: []}
            for r in rows:
                by[bool(set(r.get("flags") or ()) & set(SHARED_FLAGS))].append(r)
            rows, left = missing_only(by[False], a.host, own_outlines(live))
            more, left_too = missing_only(by[True], a.host, own_keys(live))
            rows, left = rows + more, left + left_too
            held_back += len(left)
            for line in missing_lines(rows, left, "the table was read"):
                print(line)
        rows, older_held, beside = other_read_split(rows, live, read_ranks(_heads(a.host)))
        under = stand_ins_under(rows, live)
        for line in stand_in_lines(under):
            print(line)
    except Exception as exc:  # the same stop: a table that cannot be read is never posted to unchecked
        print("load refused: the table could not be read for other reads' rows (%s); nothing was posted."
              % (str(exc).splitlines() or [type(exc).__name__])[0][:200])
        return 2
    for line in other_read_lines(older_held, beside):
        print(line)
    unposted = never_posted(held_rows, a.host, own_keys(live))
    if a.kind in KEEPS:
        for line in never_posted_lines(unposted, KEEPS[a.kind], "the table holds no such row for the course"):
            print(line)
    if a.dry:
        return 0
    if not a.run.isdigit():
        print("a numeric run id is required (--run, or GITHUB_RUN_ID)")
        return 2
    problem = scored_columns_problem(rows, key)
    if problem:
        print(problem)
        return 2
    results, error, sent = posted(rows, a.run, key)
    receipt = receipt_of(a.host, a.run, paths, rows, skipped, results, error, a.kind, held_back, sent, reparsed,
                         older_held, beside, unposted, left, under, {
                             "posted": sum(1 for r in sent if FAMILY_OUTLINE in (r.get("flags") or [])),
                             "held": [{k: r[k] for k in ("college", "course_code", "kind", "source_url")} for r in family_held],
                             "other_title": other_title}, renamed_on(sent, not_renamed))
    path = file_receipt(receipt)
    print("load: %d posted, %d inserted, %d kept, %d re-parsed held, %d older-read held, %d beside another read%s; "
          "receipt %s"
          % (receipt["posted"], receipt["inserted"], receipt["kept"], receipt["reparsed_held"],
             receipt["older_read_held"], receipt["beside_other_read"],
             "; STOPPED at " + error if error else "",
             os.path.relpath(path, os.path.dirname(HERE))))
    return 1 if error else 0


if __name__ == "__main__":
    sys.exit(main())
