#!/usr/bin/env python3
"""Build each harvested program's display facts: one build, two readers.

Sam, 2026-10-04 (~17:20Z, vault braindump 2026-10-04 17:20): the harvest tab runs
the reading, and CPL Pathways shows the ROEP record "graphically to the colleges
and public". His sheet 32 (17:33Z): a program shows "up to" (the CPL course taken
in every choice), plus the recommended path's figure where a map is read, and each
course carries CPL in three kinds. Then, of Sierra: "make sure she's wired to
understand all the included data and considerations".

Sierra and the page must say the same thing, so neither computes its own: this
builder writes the facts once, to
  cpl_pathways_roep_data.js                       (window.CPL_PATHWAYS_ROEP, the page)
  kb/receipts/program_requirement_records_display_<date>_<build>.sql.gz
                                                  (the `display` column Sierra reads)
and every program's facts carry the same `build` stamp in both. The table takes only the
programs whose facts changed (S880), so a row left alone keeps the stamp of the build that
last changed it.
tests/roep_display_test.py fails when the two disagree.

THE RECEIPT IS NOT COMMITTED (S680, #3476; Sam, 2026-11-17: "Let's move the bloated
data out first thing and make sure we don't allow to go beyond a limit."). Git ignores
it: a session commits the page alone. The display job of
program-requirements-college.yml rebuilds the receipt on the runner from the branch's
committed records (--receipt-only), which refuses a build other than the page's, so
the stored receipt and the page agree by construction; kb/_receipt_store.py stores it
in the private cpl-receipts bucket and names it, with its sha256, in
kb/receipts/index/ before the apply.

THE THREE KINDS OF CPL ON A COURSE (DEFINITIONS below say them in full):
  here      MAP holds a credit recommendation this college articulated to the course
            (kb/program_requirements_pilot/map_cr_by_course.json, a dated read of
            map_college_cr_unit: counts and exhibit titles, never a student column),
            or MAP's articulated-exhibit feed names the course at this college
            (kb/coci_articulations.json: industry certifications, credit by exam),
            or MAP's live view as the Exhibits tab reads it every morning
            (kb/exhibits_adoption.json, adoption_index; S746: apprenticeships, AP).
  adopt     another college articulated a credential to a course of the same
            identity, and this college has not articulated that credential to it.
            Never across a cross-disciplinary identity (the minted record's
            `cross_disciplinary`, e.g. WEXP M1001 Work Experience Education, one
            outline under 717 subjects): a peer's Police Work Experience is no lead
            for Cerritos's community health worker work experience.
  consider  a credential whose statewide credit recommendation names the course's
            C-ID (kb/_build_credential_recs.py statewide_sets, the Fact Sheet's own
            parse), not articulated here. The CER lists 384 credentials with no
            articulation; none of them names a course yet (measured 2026-10-04), so
            the statewide C-ID lines are the only source today.

IDENTITY never compares a stored id. A course's identity is what the Common Course
Reference shows for it today: unified_courses_members.js (rebuilt every morning) by
control number where the state's file names one, else by college and code, with the
kind and title from unified_courses_index.js. An articulation's identity is the
membership of the course it names at the college that articulated it, so no alias
chain applies (CLAUDE.md Rule 7): nothing here reads an id out of a stored file and
looks it up in the live set. Until S332 this read kb/coci_minted_memberships.json,
which holds only identities with two or more members: every stand-alone course and
every C-ID or Common Course Numbering identity read as none. Build bbbbfb611f15 named
an identity for 149 of the pilot's 289 course entries and 81691460ba18 for 285; could
adopt rose from 53 entries to 133 (Cerritos's IWAP 40.63 and 41.07 gained American
River's Iron Workers apprenticeship articulations) and for consideration from 0 to 15.
A course can sit under several ids (1,066 control numbers carry a C-ID and its CCN
id): it shows the strongest (CCN, then C-ID, then the CCR id) and could-adopt reads
across all of them.

THE FIGURE is the mock-up's plan() ported line for line
(docs/visuals/2026-10-04-cpl-pathways-roep-mockup.html): inside every choice take
the course with CPL first; among whole options take the one with more CPL. Only
the "here" kind counts toward it: it is what a learner could clear at this college
today.

A RECORD FILED BY HAND UNDER THE CONFIDENCE LINE OF 80 SHOWS (S880, 2026-12-28). Sam chose "Every record, from the
table" on October 12, 2026 and ruled on November 28, 2026 that no hard gate keeps data out, each gate being a 0 to 100
confidence bar and a flag, so such a record is built like any other, with its reader's confidence as its bar and the
flag hand_filed_low_confidence, and only known-wrong data (another program's page), empty text, privacy and legal limits
still stop a row. It lifts the hold of December 14, 2026 (S811), which Sam's words of December 16, 2026 kept ("the 193
below 80 load held"), so a build with these records is applied on his yes.

    python3 kb/_build_roep_display.py                 # write both outputs
    python3 kb/_build_roep_display.py --print         # summary only, write nothing
    python3 kb/_build_roep_display.py --receipt-only  # the runner: the page's receipt, nothing else
"""
from __future__ import annotations

import argparse
import csv
import glob
import gzip
import hashlib
import json
import os
import re
import subprocess
import sys
from collections import Counter, OrderedDict, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(ROOT, "scripts"))

import _program_requirements_load as loader  # noqa: E402  (checked logic, one place)
from _program_requirements_score import degree_reading, places_none  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
from _program_requirements_college import file_code  # noqa: E402  (the one rewrite of a stored code)
from _exhibit_title_spacing import find_title, title_lookup  # noqa: E402  (the one lookup of a MAP title)
from reader_notes import beside_outcomes  # noqa: E402  (what a reader's note says beside a record's outcomes)
from pg_jsonb_md5 import jsonb_text  # noqa: E402,F401  (a JSON value as Postgres prints it; the loader takes it from here)

PILOT = os.path.join(HERE, "program_requirements_pilot")
MAP_READ = os.path.join(PILOT, "map_cr_by_course.json")
REGISTRY_READ = os.path.join(PILOT, "registry_read.json")
SEQUENCES = os.path.join(PILOT, "sequences")
# records/ holds the records the table holds; records_maps/ holds records filed
# unchecked whose live write waits on Sam's go (S338). The page shows both, and
# the receipt's insert-select skips a key the table does not hold yet.
RECORD_FOLDERS = ("records", "records_maps")
# Phase 2 (S353 on): every program at a college, filed by kb/_program_requirements_college.py
# under program_requirements_college/<slug>/records/. Their facts go to the display column
# (the tab and Sierra read it); CPL Pathways keeps the pilot's programs until its file
# splits per college (366 KB for 22 programs would reach megabytes).
COLLEGE_RECORDS = os.path.join(HERE, "program_requirements_college")
ARTICS = os.path.join(HERE, "coci_articulations.json")
LIVE_MEMBERS = os.path.join(ROOT, "unified_courses_members.js")
LIVE_INDEX = os.path.join(ROOT, "unified_courses_index.js")
MINTED = os.path.join(HERE, "coci_minted_courses.json")
UNIFIED = os.path.join(HERE, "unified_titles.json")
CER = os.path.join(ROOT, "credential_reference_data.js")
OUT_JS = os.path.join(ROOT, "cpl_pathways_roep_data.js")
RECEIPTS = os.path.join(HERE, "receipts")

SHAPE_VERSION = 1

PLATFORM = {"courseleaf": "CourseLeaf", "curriqunet": "CurriQunet META", "elumen": "eLumen",
            "acalog": "Acalog", "pdf": "PDF catalog", "custom_html": "college's own catalog pages",
            "smartcatalog": "SmartCatalog", "coursedog": "Coursedog"}

# Said once, here; the page shows them and Sierra's rules quote them.
DEFINITIONS = OrderedDict([
    ("here", "Articulated here: the college has articulated CPL to this course. MAP holds a credit "
             "recommendation for it at this college (military, industry or exam credit), or MAP's "
             "articulated-exhibit feed names the course at this college."),
    ("adopt", "Could adopt: another college has articulated this credential to a course of the same "
              "identity (its C-ID, Common Course Numbering id or Common Course Reference id), and this "
              "college has not. The college decides; the listing is a lead for its faculty."),
    ("consider", "For consideration: a credential whose statewide credit recommendation names this "
                 "course's C-ID, which this college has not articulated. No articulation exists until "
                 "the college's faculty approve one."),
    ("up_to", "Up to: the most units (hours, for a noncredit program) of the program a learner could "
              "meet through CPL this college has articulated, taking the CPL course in every choice and "
              "the option with more CPL. It counts only the first kind. Where the catalog prints no minimum "
              "for a choice and the college's map prints one, the choice counts at the map's least, through "
              "a CPL course where it holds one."),
    ("path", "Along the college's map: the same count, following the college's term-by-term map. A "
             "course the map names inside a choice counts in place of the CPL course, and a choice the map "
             "leaves open counts as the up-to figure counts it. Shown only where the map is read."),
])

GENERIC_TITLES = {"credit by exam"}
STALL = loader.STALL


# ── course keys ─────────────────────────────────────────────────────────────────
def ck(code: str) -> str:
    """'IWAP 40.5' and 'IWAP 40.50' are one course (harvest lesson 23); the mock-up's ck().
    A hyphen reads as a space: Riverside's catalog prints 'ADJ-1' where MAP prints 'ADJ 1'.
    Leading zeros drop: West LA's catalog prints 'ANATOMY 001' where the state's file
    lists 'ANATOMY 1' (16 West LA courses lost their title and identity without it).
    A code the state's file stores under its subject's name reads as the catalog prints it:
    San Jose City's 'Accounting (ACCTG) 20' is the page's 'ACCTG 020' (file_code(), S644)."""
    s = re.sub(r"\s+", " ", str(file_code(code) or "").upper().replace("-", " ")).strip()
    m = re.match(r"^(.*?)\s*([0-9]+)(\.([0-9]+))?([A-Z]*)$", s)
    if not m:
        return s.replace(" ", "")
    dec = "" if m.group(4) is None else "." + (m.group(4) + "0" if len(m.group(4)) == 1 else m.group(4))
    return m.group(1).replace(" ", "") + (m.group(2).lstrip("0") or "0") + dec + m.group(5)


def norm_college(c: str) -> str:
    return re.sub(r"\s+", " ", str(c or "")).strip().upper()


def _clean(v) -> str:
    v = "" if v is None else str(v).strip()
    return "" if v.lower() in {"", "none", "nan", "n/a", "na", "null", "0", "tbd", "pending"} else v


# ── sources ─────────────────────────────────────────────────────────────────────
def load_js_object(path: str, var: str) -> dict:
    out = subprocess.run(
        ["node", "-e", "global.window={};require(process.argv[1]);"
                       "process.stdout.write(JSON.stringify(window[process.argv[2]]))", path, var],
        check=True, capture_output=True, text=True)
    return json.loads(out.stdout)


class Identity:
    """A course's ids in the Common Course Reference as it stands today (the live
    members and index files), with the minted record's C-ID and CCN beside a CCR id.
    Pass `members` and `index` (the two payloads) to build one from a fixture."""

    KIND_ORDER = {"CCN-ID": 0, "C-ID": 1, "Course": 2, "Stand-Alone": 3}

    def __init__(self, members: dict | None = None, index: list | None = None, minted: dict | None = None):
        mem = members if members is not None else load_js_object(LIVE_MEMBERS, "CPL_UC_MEMBERS")
        idx = index if index is not None else load_js_object(LIVE_INDEX, "CPL_UC_INDEX")
        self.generated_at = mem.get("generated_at")
        self.live = {r[0]: {"title": r[1], "kind": r[3]} for r in idx}
        self.minted = minted if minted is not None else json.load(open(MINTED))["courses"]
        self.by_control: dict[str, set] = defaultdict(set)
        self.by_code: dict[tuple, set] = defaultdict(set)
        cols = mem["colleges"]
        for mid, members_ in mem["members"].items():
            for m in members_:
                if m.get("cn"):
                    self.by_control[str(m["cn"])].add(mid)
                self.by_code[(norm_college(cols[m["c"]]), ck(m["n"]))].add(mid)
        self.common = self._common_numbers()

    def _common_numbers(self) -> dict[str, list[str]]:
        """A common course number's key to its ids: the number itself, then the C-ID that at least two of its own
        members hold and more than half of those that hold any. A member with no C-ID says nothing either way: a
        college that takes up the common number often leaves the C-ID blank. The number names one course at every
        college, so a catalog that prints it needs no row in the course list: San Diego Mesa's 'STAT C1000' reached
        no card while 109 colleges' did (S880)."""
        held: dict[str, Counter] = defaultdict(Counter)
        size: Counter = Counter()                      # the members that hold a C-ID
        for ids in list(self.by_control.values()):
            cids = [j for j in ids if (self.live.get(j) or {}).get("kind") == "C-ID"]
            for i in ids:
                size[i] += bool(cids)
                held[i].update(cids)
        out = {}
        for i, live in self.live.items():
            if live.get("kind") == "CCN-ID":
                out[ck(i)] = [i] + [j for j, n in held[i].most_common(1) if n > 1 and 2 * n > size[i]]
        return out

    def _order(self, ids) -> list[str]:
        return sorted(ids, key=lambda i: (self.KIND_ORDER.get((self.live.get(i) or {}).get("kind"), 9), i))

    def ids(self, college: str, code: str, control: str | None = None) -> list[str]:
        """Every id the course holds, strongest first: by its control number, by the college's own code, and a
        common course number by itself (_common_numbers)."""
        if control and control in self.by_control:
            return self._order(self._with_cid(self.by_control[control]))
        own = self.by_code.get((norm_college(college), ck(code)))
        return self._order(self._with_cid(own)) if own else list(self.common.get(ck(code)) or ())

    def _with_cid(self, ids) -> set:
        """A common course number brings its C-ID along whichever way its card was found, since a college that takes up
        the number often leaves the C-ID blank. A course that claims a C-ID of its own keeps that one alone."""
        if any((self.live.get(i) or {}).get("kind") == "C-ID" for i in ids):
            return set(ids)
        return set(ids).union(*((self.common.get(ck(i)) or [i])[1:] for i in ids))

    def mid(self, college: str, code: str, control: str | None = None) -> str | None:
        ids = self.ids(college, code, control)
        return ids[0] if ids else None

    SHOW_KIND = {"CCN-ID": "CCN", "C-ID": "C-ID", "Course": "M-ID", "Stand-Alone": "M-ID"}
    SHOW_ORDER = {"CCN": 0, "C-ID": 1, "M-ID": 2}

    def all_ids(self, ids, cid=None) -> list[dict]:
        """Every number a course carries, each with its title (Sam, 2026-10-10: "If there is
        a CID, CCN, MID, show those numbers on the blocks as well with a hover over for their
        titles"): the ids the course sits under, the C-ID and CCN its minted record names, and
        the C-ID the state's course list gives it."""
        out, seen = [], set()

        def add(kind, i, title):
            i = _clean(i)
            if kind and i and i.upper() not in seen:
                seen.add(i.upper())
                out.append({"kind": kind, "id": i, "title": _clean(title) or None})
        for i in ids:
            live = self.live.get(i) or {}
            add(self.SHOW_KIND.get(live.get("kind")), i, live.get("title"))
            rec = self.minted.get(i) or {}
            common = _clean(rec.get("common_title")) or live.get("title")
            add("CCN", rec.get("ccn_id"), (self.live.get(_clean(rec.get("ccn_id"))) or {}).get("title") or common)
            add("C-ID", rec.get("c_id"), (self.live.get(_clean(rec.get("c_id"))) or {}).get("title") or common)
        if cid:
            c = re.sub(r"\s+", " ", str(cid)).strip().upper()
            add("C-ID", c, (self.live.get(c) or {}).get("title"))
        return sorted(out, key=lambda r: self.SHOW_ORDER.get(r["kind"], 9))

    def cross_disciplinary(self, mid: str | None) -> bool:
        return bool((self.minted.get(mid) or {}).get("cross_disciplinary")) if mid else False

    def ref(self, mid: str | None, also=()) -> dict | None:
        """The shown identity. `also` is every id the course holds, so a CCN id
        carries the C-ID beside it."""
        if not mid:
            return None
        live = self.live.get(mid) or {}
        kind = live.get("kind")
        cid_also = next((i for i in also if (self.live.get(i) or {}).get("kind") == "C-ID"), None)
        if kind == "CCN-ID":
            return {"kind": "CCN", "id": mid, "title": live.get("title"), "ccr": mid, "cid": cid_also}
        if kind == "C-ID":
            return {"kind": "C-ID", "id": mid, "title": live.get("title"), "ccr": mid, "cid": mid}
        rec = self.minted.get(mid) or {}
        ccn, cid = _clean(rec.get("ccn_id")), _clean(rec.get("c_id"))
        title = shown_title(_clean(rec.get("common_title")), live.get("title"))
        cid = cid or cid_also
        if ccn:
            return {"kind": "CCN", "id": ccn, "title": title, "ccr": mid, "cid": cid or None}
        if cid:
            return {"kind": "C-ID", "id": cid, "title": title, "ccr": mid, "cid": cid}
        if not rec and not live:
            return None
        return {"kind": "CCR", "id": mid, "title": title, "ccr": mid, "cid": None}


# An Honors marker at the end of a minted common title ("Media & Information Literacy (Honors)", "X: Honors", "X - Honors").
HONORS_TAIL = re.compile(r"\s*(?:\(\s*honou?rs\s*\)|[-\u2013\u2014:,]+\s*honou?rs)\s*$", re.I)


def shown_title(common: str, live: str | None) -> str | None:
    """The identity's title: the minted common title, except where it is the live (curated) title plus an Honors
    marker the curation dropped. S652 retitled LIBR M1040 "Media & Information Literacy" (kb_curation unified_title),
    and the minted file kept "(Honors)", so Cerro Coso 18917's LIBR C111 showed an Honors identity over a base course
    beside an ids title without it (build 58b763170559; S657, S659). Any other difference between the two titles stays
    as built: the minted common title is the identity's title by design."""
    if common and live and HONORS_TAIL.search(common) and not HONORS_TAIL.search(live) \
            and HONORS_TAIL.sub("", common).strip().lower() == live.strip().lower():
        return live
    return common or live


_ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5"}


def fold_label(t):
    """A credential label for an already-held check: case folded and a standalone Roman numeral read as its digit,
    so Firefighter I and Firefighter 1 are one title (COBIx's spot-check on #3429, Miramar FIPT 101)."""
    return " ".join(_ROMAN.get(w, w) for w in re.split(r"\s+", str(t or "").strip().lower()))


def cbe_umbrellas(articulations, min_subjects=3):
    """MAP credit-by-exam exhibits (ids MAPCBE...) that articulate courses in min_subjects or more subjects under one
    title: Saddleback's Plant Propagation (28 subjects), Mesa's Basic Computer Keyboarding (16), San Diego City's
    Basic Refrigeration & AC Lab (14). The title names none of those courses, so it never becomes another college's
    could-adopt credential (COBIx's spot-check on #3429: RCC CIS-26A and CIS-30A took it). Other multi-subject
    exhibits (POST Basic Academy, CompTIA Security+) name a real credential and stay."""
    subj = defaultdict(set)
    for a in articulations:
        eid = _clean(a.get("exhibit_id"))
        if eid.upper().startswith("MAPCBE"):
            for lc in a.get("local_courses") or []:
                if str(lc.get("subject", "")).strip():
                    subj[eid].add(str(lc["subject"]).strip().upper())
    return {e for e, s in subj.items() if len(s) >= min_subjects}


def articulation_index(ident: Identity):
    """From MAP's articulated-exhibit feed: what each college articulated to each of
    its courses, and, per identity, which colleges articulated which credentials."""
    feed = json.load(open(ARTICS))
    here = defaultdict(OrderedDict)                      # (college, ck) -> {label: True}
    detail = defaultdict(list)                           # (college, ck) -> [exhibit facts]
    by_identity = defaultdict(lambda: defaultdict(set))  # mid -> label -> {college}
    umbrellas = cbe_umbrellas(feed["articulations"])
    for a in feed["articulations"]:
        cols = [c for c in (a.get("earned_by_colleges") or []) if _clean(c)]
        if not cols:
            continue
        ut = _clean(a.get("unified_title"))
        label = "Credit by exam" if ut.lower() in GENERIC_TITLES else (ut or _clean(a.get("exhibit_title")))
        if not label:
            continue
        for lc in a.get("local_courses") or []:
            subj, num = str(lc.get("subject", "")).strip(), str(lc.get("number", "")).strip()
            if not subj or not num:
                continue
            code = "%s %s" % (subj, num)
            for col in cols:
                here[(norm_college(col), ck(code))].setdefault(label, True)
                detail[(norm_college(col), ck(code))].append(OrderedDict([
                    ("exhibit", _clean(a.get("exhibit_id")) or None), ("title", _clean(a.get("exhibit_title")) or None),
                    ("credential", label), ("type", _clean(a.get("cpl_type_description")) or None),
                    ("recs", [r for r in (a.get("credit_recommendations") or []) if _clean(r)][:6])]))
                if _clean(a.get("exhibit_id")) in umbrellas:
                    continue  # its own course still shows it as articulated here; no other college adopts the title
                for mid in ident.ids(col, code):
                    by_identity[mid][label].add(col)
    stamp = feed.get("_authority_recode_applied_at") or feed.get("_generated_by")
    return here, by_identity, stamp, detail


ADOPTION = os.path.join(HERE, "exhibits_adoption.json")
ADOPT_PAGE = os.path.join(ROOT, "library", "adopt", "adopt_data.json")
EXHIBIT_CODE = re.compile(r"^[A-Za-z0-9]+(?:-[A-Za-z0-9]+){2,}$")


def adopt_page_codes():
    """From the adoption page (library/adopt/adopt_data.json): each credential's CPL types in words, and per
    (credential, college) the MAP exhibit codes that college holds under it. ({title: types}, {(title, COLLEGE): [codes]})."""
    kinds, codes_at = {}, defaultdict(list)
    try:
        page = json.load(open(ADOPT_PAGE, encoding="utf-8"))
    except (OSError, ValueError):
        return kinds, codes_at
    types = page.get("types") or []
    pnames = [c[0] for c in page.get("colleges") or []]
    for cr in page.get("credentials") or []:
        t = cr.get("t")
        kinds[t] = ", ".join(types[i] for i in (cr.get("y") or []) if isinstance(i, int) and 0 <= i < len(types))
        for m in cr.get("m") or []:
            xid = str(m[0] or "").strip()
            if len(m) > 1 and isinstance(m[1], int) and 0 <= m[1] < len(pnames) and EXHIBIT_CODE.match(xid):
                key = (t, norm_college(pnames[m[1]]))
                if xid not in codes_at[key]:
                    codes_at[key].append(xid)
    return kinds, codes_at


def adoption_index():
    """What each college articulated to each of its courses, from MAP's live view as the Exhibits tab reads it every
    morning (kb/exhibits_adoption.json: per credential, each articulating college's [course, recommendation] lines),
    with the credential's CPL type and this college's exhibit codes from the adoption page (library/adopt/
    adopt_data.json). The articulation feed above is a dated snapshot (2026-09-03): it carries Cerritos's
    credit-by-exam exhibits and none of its Ironworker apprenticeship exhibits, so the Field Ironworkers A.S. read 15
    of 24 courses with CPL where MAP articulates all 24 (f-cerritos-ironworkers-all-24-cpl-s744). This read adds
    a credential to a course only where neither the feed nor MAP's credit-recommendation read already names it
    (S746). Returns ({(college, ck): [label]}, {(college, ck): [exhibit facts]}, the file's written_at)."""
    try:
        adoption = json.load(open(ADOPTION, encoding="utf-8"))
    except (OSError, ValueError):
        return {}, {}, None
    names = adoption.get("colleges") or []
    kinds, codes_at = adopt_page_codes()
    here, detail = defaultdict(list), defaultdict(list)
    for ut, e in sorted((adoption.get("credentials") or {}).items()):
        for k, v in sorted((e.get("a") or {}).items(), key=lambda kv: int(kv[0])):
            try:
                college = names[int(k)]
            except (ValueError, IndexError):
                continue
            lines = v[1] if isinstance(v, list) and len(v) > 1 and isinstance(v[1], list) else []
            nc = norm_college(college)
            recs_by = defaultdict(list)
            for row in lines:
                if not row or not row[0]:
                    continue
                code = file_code(str(row[0]).strip())
                if not code or not re.search(r"\d", code):
                    continue
                rec = _clean(row[1]) if len(row) > 1 else ""
                if rec and rec not in recs_by[ck(code)]:
                    recs_by[ck(code)].append(rec)
                elif not rec:
                    recs_by.setdefault(ck(code), [])
            exhibits = codes_at.get((ut, nc)) or []
            for c, recs in recs_by.items():
                if ut not in here[(nc, c)]:
                    here[(nc, c)].append(ut)
                    detail[(nc, c)].append(OrderedDict([
                        ("exhibit", exhibits[0] if len(exhibits) == 1 else None), ("title", ut), ("credential", ut),
                        ("type", kinds.get(ut) or None), ("recs", recs[:6])]))
    return here, detail, adoption.get("written_at")


# ── the credit version of a noncredit course (PR B of the noncredit mirror chip) ─────────────────────────────────
# Sam approved Dec 3, 2026, 1:26 PM PT (docs/notes/noncredit-mirror-chip-2026-12-03.md, section B). On Dec 2, with
# Cabrillo's noncredit lead, he asked that a noncredit course with the same title as a credit course show the credit
# course's Credit-by-Exam and noncredit-sourced exhibits: Cabrillo ACCT 151A shows MAPCBEN-ITAB-1-001 on Payroll
# Accounting (40585) and ACCT 451A, the same title, showed nothing on Accounting for Payroll (42431). MAP does not yet
# store the noncredit course as evidence, so each copy is an inferred link, flagged through_credit_version with the
# credit course's code. Courses owns the pair table (kb/noncredit_mirror_pairs.json, PR A); this build reads it.
MIRROR_PAIRS = os.path.join(HERE, "noncredit_mirror_pairs.json")
STATEWIDE = os.path.join(ROOT, "statewide_data.js")
# A pair loads only when its titles match (the page says "the same title as"). The table matches description_exact
# and crnc_only pairs on something other than the title; those are the note's number-only, title-differs exception.
TITLE_BASES = ("map_evidence", "sam_curated", "title_exact", "title_normalized", "title_stopwords", "title_fuzzy")
CREDIT_BY_EXAM = "credit by exam"
# The id letter is the fallback only where MAP's CPL Mode of Learning is blank: MAPCBEN, MAPCXN, MAPICN, MAPON, MAPPRN.
# It disagreed with the official mode on 138 exhibits (Addendum 2, Dec 2): never a seventh MAP type.
MODE_N_ID = re.compile(r"^MAP[A-Z]*N-", re.I)
MODE_CODE = re.compile(r"\(([A-Z])\)\s*$")


def learning_mode(v) -> str | None:
    """MAP's CPL Mode of Learning as its one-letter code: 'N' or 'Noncredit, community education, and contract
    education coursework (N)' read N; blank reads None."""
    s = _clean(v)
    if not s:
        return None
    if len(s) == 1 and s.isalpha():
        return s.upper()
    m = MODE_CODE.search(s.upper())
    return m.group(1) if m else None


def exhibit_facts(statewide: dict) -> dict:
    """Per MAP exhibit id (upper case): its official CPL type (View_ArticulatedMAPExhibits' CPL Type Description, the
    group key of statewide_data.js), its exhibit title, and its CPL Mode of Learning where the record carries one
    (`mode` or `learning_mode` on exhibit_records; blank today, so the id letter decides until it lands)."""
    out = {}
    for g in statewide.get("exhibits") or []:
        recs = {str(r.get("id") or "").strip().upper(): r for r in g.get("exhibit_records") or [] if isinstance(r, dict)}
        for i in g.get("exhibit_ids") or []:
            xid = str(i or "").strip()
            r = recs.get(xid.upper()) or {}
            out.setdefault(xid.upper(), {"exhibit": xid, "type": _clean(g.get("cpl_type")) or None,
                                         "title": _clean(r.get("title")) or _clean(g.get("title")) or None,
                                         "credential": _clean(g.get("unified_title")) or _clean(g.get("title")) or None,
                                         "mode": learning_mode(r.get("mode") or r.get("learning_mode"))})
    return out


def in_scope(fact: dict):
    """Why an exhibit copies onto the noncredit course, and on what: ('credit_by_exam', 'type') for the official type
    Credit By Exam; ('mode_of_learning_n', 'field') where MAP's mode is N; ('mode_of_learning_n', 'id_letter') where the
    mode is blank and the id carries the trailing N (every candidate id, where MAP's view cannot tell them apart).
    (None, basis) otherwise."""
    if str(fact.get("type") or "").strip().lower() == CREDIT_BY_EXAM:
        return "credit_by_exam", "type"
    if fact.get("mode"):
        return ("mode_of_learning_n" if fact["mode"] == "N" else None), "field"
    ids = [fact["exhibit"]] if fact.get("exhibit") else list(fact.get("candidates") or [])
    return ("mode_of_learning_n" if ids and all(MODE_N_ID.match(str(i)) for i in ids) else None), "id_letter"


def copy_key(fact: dict) -> str:
    """One exhibit, once: its id, or for an exhibit whose id MAP's view cannot tell apart, its credential."""
    return str(fact.get("exhibit") or "").upper() or "~" + fold_label(fact.get("credential") or fact.get("title") or "")


def exhibit_course_index(statewide: dict, codes_at: dict, feed_detail: dict, facts: dict):
    """The exhibits MAP articulated to each course at each college, joined by ExhibitID (never by a title). The dated
    articulation feed (kb/coci_articulations.json) names exhibit, college and course on one row. MAP's live view
    (statewide_data.js: each exhibit group's credit_recs and, per college, the lines it articulated) gives the course
    for the group's only id, or the one id the adoption page names for that college under the credential. Where a
    group holds several ids and nothing names the college's, the course still loads (load, don't hold), its id left
    blank with the candidates beside it and the flag exhibit_id_not_told_apart; the Get credit bar then opens the
    landing page alone. Returns ({(COLLEGE, ck): [fact]}, that count of (group, college) rows)."""
    idx, seen, unresolved = defaultdict(list), defaultdict(set), 0

    def add(key, f, recs):
        if not f or copy_key(f) in seen[key]:
            return
        seen[key].add(copy_key(f))
        row = dict(f)
        row["recs"] = [x for x in recs if x][:6]
        idx[key].append(row)

    for key, rows in sorted(feed_detail.items()):
        for d in rows:
            xid = str(d.get("exhibit") or "").strip()
            if not xid:
                continue
            f = facts.get(xid.upper()) or {"exhibit": xid, "type": d.get("type"), "title": d.get("title"),
                                           "credential": d.get("credential"), "mode": None}
            add(key, f, d.get("recs") or [])
    for g in statewide.get("exhibits") or []:
        ids = [str(i).strip() for i in g.get("exhibit_ids") or [] if str(i or "").strip()]
        recs = g.get("credit_recs") or []
        for college, ix in sorted((g.get("adopter_rec_idx") or {}).items()):
            nc = norm_college(college)
            if len(ids) == 1:
                own = ids
            else:
                named = {x.upper() for x in codes_at.get((g.get("unified_title"), nc)) or []}
                own = [i for i in ids if i.upper() in named]
            by_course = defaultdict(list)
            for i in ix:
                if isinstance(i, int) and 0 <= i < len(recs):
                    code = file_code(str(recs[i].get("course") or "").strip())
                    if code and re.search(r"\d", code):
                        by_course[ck(code)].append(_clean(recs[i].get("credit")))
            if len(own) == 1:
                for c, lines in sorted(by_course.items()):
                    add((nc, c), facts.get(own[0].upper()), lines)
                continue
            unresolved += 1
            cands = own or ids
            modes = {(facts.get(i.upper()) or {}).get("mode") for i in cands}
            blank = OrderedDict([("exhibit", None), ("type", _clean(g.get("cpl_type")) or None),
                                 ("title", _clean(g.get("title")) or None),
                                 ("credential", _clean(g.get("unified_title")) or _clean(g.get("title")) or None),
                                 ("mode", modes.pop() if len(modes) == 1 else None), ("candidates", cands)])
            for c, lines in sorted(by_course.items()):
                if any(i.upper() in seen[(nc, c)] for i in cands):
                    continue  # the feed already names which of them this course holds
                add((nc, c), blank, lines)
    return idx, unresolved


def load_band_flags(score) -> list:
    """The chip's load bands (note, section B): 90+ loads as it is; 70-89 loads with a flag; below 70 loads with the
    low-confidence flag. Nothing is held."""
    s = score or 0
    return [] if s >= 90 else ["match_score_70_89"] if s >= 70 else ["low_confidence"]


def mirror_copies(pairs: list, idx: dict):
    """Per noncredit course (COLLEGE, ck): the credit version's in-scope exhibits, each once. Pairs are read best
    score first, so an exhibit two credit courses share copies through the stronger pair. Returns (copies, skipped:
    {reason: pairs}) where a skipped pair is one whose credit course holds an in-scope exhibit."""
    out, seen, skipped = defaultdict(list), defaultdict(set), defaultdict(int)
    for r in sorted(pairs, key=lambda r: (-(r.get("score") or 0), r.get("pair_id") or "")):
        credit = idx.get((norm_college(r.get("college")), ck(r.get("credit_code") or ""))) or []
        scoped = [(f, in_scope(f)) for f in credit]
        scoped = [(f, why) for f, why in scoped if why[0]]
        if not scoped:
            continue
        if r.get("match_basis") not in TITLE_BASES:
            skipped[r.get("match_basis") or "no_basis"] += 1
            continue
        key = (norm_college(r.get("college")), ck(r.get("nc_code") or ""))
        for f, (why, basis) in scoped:
            if copy_key(f) in seen[key]:
                continue
            seen[key].add(copy_key(f))
            flags = ["through_credit_version"] + load_band_flags(r.get("score"))
            if not f.get("exhibit"):
                flags.append("exhibit_id_not_told_apart")
            row = OrderedDict([
                ("exhibit", f.get("exhibit")), ("title", f.get("title")),
                ("credential", f.get("credential") or f.get("title")),
                ("type", f.get("type")), ("recs", f.get("recs") or []),
                ("flags", flags + list(r.get("flags") or [])),
                ("credit_course", r.get("credit_code")), ("credit_title", r.get("credit_title")),
                ("pair_id", r.get("pair_id")), ("pair_score", r.get("score")), ("match_basis", r.get("match_basis")),
                ("copied_because", why), ("mode_from", basis)])
            if f.get("candidates"):
                row["candidates"] = list(f["candidates"])
            out[key].append(row)
    return out, dict(skipped)


def merge_copies(exhibits: list, labels: dict, here_set: set, copies: list) -> list:
    """Put the credit version's exhibits after the course's own, once each: an exhibit the course already holds (by id,
    by any candidate id, or by its credential) is never counted again. Returns the copies added."""
    held = {str(d.get("exhibit") or "").upper() for d in exhibits if d.get("exhibit")}
    added = []
    for c in copies:
        ids = [c["exhibit"]] if c.get("exhibit") else list(c.get("candidates") or [])
        if any(str(i).upper() in held for i in ids) or fold_label(c.get("credential") or "") in here_set:
            continue
        held.update(str(i).upper() for i in ids)
        exhibits.append(c)
        labels.setdefault(c.get("credential") or c.get("title") or c.get("exhibit"), True)
        added.append(c)
    return added


def mirror_index(feed_detail: dict):
    """Read the pair table and MAP's live exhibits, and return (copies by noncredit course, the inputs stamp, the
    counts the receipt reports)."""
    # Both are committed inputs on main: a missing or unreadable one fails the build, never an empty chip set.
    try:
        table = json.load(open(MIRROR_PAIRS, encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise RuntimeError("the credit-version pair table %s is missing or unreadable (%s)"
                           % (os.path.relpath(MIRROR_PAIRS, ROOT), exc))
    if not os.path.exists(STATEWIDE):
        raise RuntimeError("MAP's exhibits %s are missing; the credit-version copies need them"
                           % os.path.relpath(STATEWIDE, ROOT))
    statewide = load_js_object(STATEWIDE, "CPL_STATEWIDE")
    facts = exhibit_facts(statewide)
    _, codes_at = adopt_page_codes()
    idx, unresolved = exhibit_course_index(statewide, codes_at, feed_detail, facts)
    copies, skipped = mirror_copies(table.get("rows") or [], idx)
    stamp = "pairs v%s (COCI %s); exhibits %s" % (table.get("version"), table.get("coci_snapshot"),
                                                 statewide.get("generated_at"))
    return copies, stamp, {"exhibit_rows_unresolved": unresolved, "pairs_skipped_title_differs": skipped}


# Words a recommendation and a course title share by field, never by form.
SHARED_STOP = set("with from into introduction intro basic advanced fundamentals principles applied general "
                  "level course courses training lower upper division baccalaureate vocational certificate "
                  "certification technology technician systems system skills elective electives credit hours "
                  "hour semester quarter units unit studies study program programs related other theory "
                  "practice practices part".split())


def _stems(text) -> set:
    t = re.sub(r"^\s*[0-9.\-–]+\s+(semester\s+|quarter\s+)?(hours?|units?|credits?)\s+(in|of)\s+", "",
               str(text or "").lower())
    return {w[:5] for w in re.findall(r"[a-z]+", t) if len(w) >= 4 and w not in SHARED_STOP}


def second_courses() -> dict:
    """(college, ck) -> the articulations MAP's feed places on a course the recommendation
    does not name, beside the course it does name at the same college (S335).

    Miramar's EMT Certification recommendation reads "0.3 hours in Perilaryngeal Airway
    Adjuncts/Defibrillation Training"; MAP lists it on EMGM 106, which carries that title,
    and on AUTO 156G Engine and Related Systems. The feed shows it through, as it should;
    this names it for the college. Four conditions, each measured against the whole feed:
    the record is the college's alone (a merged record carries other colleges' codes), the
    course title shares no word with any recommendation on it, another course at the same
    college for the same exhibit does, and that course sits in another subject (inside one
    subject, welding's blueprint reading for printreading, the words differ and the course
    is right)."""
    feed = json.load(open(ARTICS))
    by_exhibit = defaultdict(list)
    for a in feed["articulations"]:
        cols = [c for c in (a.get("earned_by_colleges") or []) if _clean(c)]
        if len(cols) != 1:
            continue
        label = _clean(a.get("unified_title")) or _clean(a.get("exhibit_title"))
        recs = [r for r in (a.get("credit_recommendations") or []) if _clean(r)]
        for lc in a.get("local_courses") or []:
            subj, num = str(lc.get("subject", "")).strip(), str(lc.get("number", "")).strip()
            if subj and num and _clean(lc.get("title")):
                by_exhibit[(norm_college(cols[0]), a.get("exhibit_id"))].append(
                    {"code": "%s %s" % (subj, num), "subject": subj.upper(), "title": _clean(lc["title"]),
                     "recs": recs, "label": label})
    out = defaultdict(list)
    for (college, exhibit), rows in sorted(by_exhibit.items()):
        for r in rows:
            rs = set().union(*[_stems(x) for x in r["recs"]]) if r["recs"] else set()
            if not rs or rs & _stems(r["title"]):
                continue
            beside = sorted({p["code"] for p in rows
                             if ck(p["code"]) != ck(r["code"]) and _stems(p["title"]) & rs})
            subjects = {p["subject"] for p in rows if p["code"] in beside}
            if beside and r["subject"] not in subjects:
                out[(college, ck(r["code"]))].append(
                    {"exhibit": exhibit, "credential": r["label"], "code": r["code"], "title": r["title"],
                     "recommendation": sorted(r["recs"])[0], "beside": beside})
    return out


def statewide_cid_index():
    """C-ID -> the statewide credentials whose recommendation names it, from the
    Fact Sheet's own parse (kb/_build_credential_recs.py, imported, never re-parsed)."""
    import _build_credential_recs as cr
    sets = cr.statewide_sets(cr.load_artifact())
    out = defaultdict(list)
    for ut, rows in sets.items():
        for r in rows:
            for cid in re.split(r"\s*,\s*", r.get("cid") or ""):
                cid = re.sub(r"\s+", " ", cid).strip().upper()
                if cid:
                    out[cid].append({"credential": ut, "credit": r.get("credit")})
    return out


def cer_adopters() -> tuple[dict, str | None]:
    """unified title -> how many colleges have articulated it (the CER, rebuilt daily)."""
    cer = load_js_object(CER, "CPL_CREDENTIAL_REFERENCE")
    n = {}
    for u in cer.get("unified_titles") or []:
        cols = set()
        for a in u.get("articulations") or []:
            for lc in a.get("local") or []:
                cols.update(lc.get("colleges") or [])
        n[u["ut"]] = len(cols)
    return n, cer.get("_generated_at")


def state_lists(colleges) -> tuple[dict, dict, dict]:
    """The state's Program Course File for these colleges, assembled the way
    coci_program_courses is (chatbox/build_program_courses.py, imported, never re-made), so
    a full-college record's closed list carries the codes, titles, control numbers and C-IDs
    the pilot's sources carry. Returns (college, program) -> closed list, (college, ck)
    -> the course, which titles a course the catalog prints off the list, and the COCI
    facts coci_facts() reads: each course's status on its program under every status, and
    the course list's current version of each code."""
    want = {norm_college(c) for c in colleges}
    if not want:
        return {}, {}, {"on_program": {}, "current": {}}
    sys.path.insert(0, os.path.join(ROOT, "chatbox"))
    import build_program_courses as bpc
    courses = bpc.load_courses()
    resolve = bpc.make_college_resolver(sorted({c["college"] for v in courses.values() for c in v}))
    prog_path = sorted(glob.glob(bpc.PROG_GLOB))[-1]
    mem = bpc.load_membership()
    xwalk, _ = bpc.college_crosswalk(mem, bpc.load_program_colleges(prog_path, resolve),
                                     {k: {c["college"] for c in v} for k, v in courses.items()})
    rows, _ = bpc.assemble(mem, xwalk, bpc.program_keys(resolve, prog_path), courses, bpc.load_mis_owner())
    by_program, by_code = defaultdict(list), {}
    for r in rows:
        col = norm_college(r["college"])
        if col not in want:
            continue
        e = {"ccn": r["course_control_number"], "code": r["course_code"], "title": r["course_title"],
             "units": r["units"], "cid": r["cid"], "course_college": r["course_college"]}
        by_program[(col, r["program_control_number"])].append(e)
        by_code.setdefault((col, ck(r["course_code"])), e)
    # Every status the file gives a course on a kept program (Sam, 2026-10-11, reading the Mt.
    # San Antonio sample: "find the 2 courses in COCI with a different status ... list them
    # with a chip noting the Coci status so the college can follow up if needed. Make this a
    # rule for all such courses."). assemble() keeps three statuses, so a course the catalog
    # prints can read as off the list while the program carries it Inactive under an older
    # control number (EMS 80, AGAG 1, KIN 24, CISP 71 and ID 12 at Mt. San Antonio). A kept
    # status wins over a retired one: the program then lists a version a student can take.
    on_program = {}
    for r in mem:
        college = xwalk.get(r["CollegeCode"])
        if not college or norm_college(college) not in want or r["ProgramControlNumber"] in ("", "NULL"):
            continue
        if r["ProgramStatus"] not in bpc.KEEP_STATUS:
            continue
        k = (norm_college(college), r["ProgramControlNumber"], ck(r["CrsId"]))
        cur = on_program.get(k)
        if cur is None or (cur["status"] not in bpc.KEEP_STATUS and r["CourseStatus"] in bpc.KEEP_STATUS):
            on_program[k] = {"status": r["CourseStatus"], "ccn": r["CourseControlNumber"]}
    # COCI's course list: the current version of each code at the college, for its control
    # number and its units (Sam, same sample: "State the units from COCI when the program at
    # the college does not").
    current = {}
    for ctl, versions in courses.items():
        for c in versions:
            col = norm_college(c["college"])
            if col in want and c.get("code"):
                current.setdefault((col, ck(c["code"])), {"ccn": ctl, "units": c.get("units")})
    # Each course version's status, from any program that carries it (a kept status wins), so
    # coci_facts() can say whether the current version is one a student can take.
    status_of = {}
    for r in mem:
        ctl, st = r["CourseControlNumber"], r["CourseStatus"]
        if ctl and ctl != "NULL" and (ctl not in status_of or (status_of[ctl] not in bpc.KEEP_STATUS and st in bpc.KEEP_STATUS)):
            status_of[ctl] = st
    # A current version on no program has no status in that file; the college's Fall 2025
    # course basic report (MIS CB) names the versions it offered that term.
    offered = set()
    with open(bpc.CB_MASTER, encoding="utf-8-sig", newline="") as fh:
        for r in csv.DictReader(fh):
            offered.add((r.get("CB_CONTROL_NUMBER") or "").strip())
    return by_program, by_code, {"on_program": on_program, "current": current, "status_of": status_of,
                                 "offered": offered, "keep": tuple(bpc.KEEP_STATUS)}


def coci_facts(coci: dict, college: str, control: str, code: str) -> dict | None:
    """What COCI says of a course on a program: its status there, the control number the
    program points at, and the current version's when it differs. None when the program
    carries the course under no status."""
    st = coci["on_program"].get((norm_college(college), control, ck(code)))
    if not st:
        return None
    cur = (coci["current"].get((norm_college(college), ck(code))) or {}).get("ccn")
    f = OrderedDict([("status", st["status"]), ("program_ccn", st["ccn"]),
                     ("current_ccn", cur if cur and cur != st["ccn"] else None)])
    # A program that points at a retired version of a course the college still offers lists
    # that course (Sam, 2026-10-11, Cerritos 02226's ENGT 116 and 117: "If the Program Course
    # file has 116 and 117 as active, it shouldn't matter that they have older inactive
    # versions"; then "go"). It counts as on the program's list, and placed, with no flag;
    # the chip stays so the college can update the pointer in COCI.
    # The current version is one the college offers when the Program Course File gives it a
    # kept status, or, where it sits on no program there, the Fall 2025 course basic report
    # carries it. A status the file does give wins: it is COCI's word as of the file's date.
    keep = coci.get("keep") or ()
    cur_status = (coci.get("status_of") or {}).get(f["current_ccn"]) if f["current_ccn"] else None
    offered = cur_status in keep if cur_status is not None else f["current_ccn"] in (coci.get("offered") or ())
    if f["current_ccn"] and st["status"] not in keep and offered:
        f["listed"] = True
    return f


def coci_words(code: str, f: dict) -> str:
    """The facts in a sentence, for the gap the college reads."""
    s = "the program points at %s %s, %s in COCI" % (code, f["program_ccn"], f["status"] or "with no status")
    return s + ("; COCI's current %s is %s" % (code, f["current_ccn"]) if f.get("current_ccn") else "")


def college_records(pilot_keys: set) -> list[tuple]:
    """Every full-college record a program the pilot did not file: (key, path, filed, capture). A record filed by hand
    is one of them whatever its reader's confidence (hand_filed.public false included): bar_of_filed() shows it."""
    out = []
    for cap_path in sorted(glob.glob(os.path.join(COLLEGE_RECORDS, "*", "capture.json"))):
        folder = os.path.dirname(cap_path)
        cap = json.load(open(cap_path))
        for path in sorted(glob.glob(os.path.join(folder, "records", "*.json"))):
            filed = json.load(open(path))
            if filed.get("error") or not filed.get("record") or \
                    (filed["college"], filed["control_number"]) in pilot_keys:
                continue
            if places_none(filed.get("score")) and B.refusal(filed, source_of(path, filed), holders_of(path)):
                # another program's page: Sam, Open Asks Sheet 62 card 1 ("remove them"). Since S752 (conversion 8)
                # one whose page names the program's title and award shows, flagged places_none_of_list.
                continue
            out.append(("%s_%s" % (os.path.basename(folder), filed["control_number"]), path, filed, cap))
    return out


# ── the figure: the mock-up's plan(), ported ────────────────────────────────────
def course_id_printed(score: dict | None) -> set:
    """The printed codes the scorer met to a listed code by the Program Course File id (coverage.course_id): those
    courses are on the program's state list under another code (a CCN renumber such as Riverside City HIST-C1001 for
    HIST 1, or a prefix id), so they are never catalog additions on the display (f-ccn-renumber-shows-as-catalog-
    addition-s673; S678: 617 course mentions at 15 colleges read as off the list before this)."""
    return {ck(m.get("printed")) for m in ((score or {}).get("coverage") or {}).get("course_id") or [] if m.get("printed")}


def tag_course_id(courses: dict, score: dict | None) -> dict:
    """Each display course the scorer met to its listed code by the Program Course File id names that route
    ("matched_by": "course_id", "listed_as": the listed code), from coverage.course_id on the filed score, so
    the matches nothing on file confirms can be picked out later (S653 review of #3312)."""
    for m in ((score or {}).get("coverage") or {}).get("course_id") or []:
        for code, e in courses.items():
            if ck(code) == ck(m.get("printed")):
                e["matched_by"], e["listed_as"] = "course_id", m.get("listed")
    return courses


def courses_of(block):
    return block.get("courses") or []


# Estimated equivalent units for a noncredit program's hours (Sam, 2026-10-11): "apply a carnegy unit
# conversion to list equivalent units and note they are equivalent, not awarded units", then "Let's use
# lecture rate just for simplicity's sake. It will be handy when comparing mirrored courses (which are the
# same contact hours CR/NC) and for funding based on equivalent FTES. We can do our best to note they are
# for estimating purposes only." His bands: lecture 16-18 hours = 1.0, 32-36 = 2.0, 48-54 = 3.0 (Title 5
# section 55002.5). The hours divided by 16, rounded down to the half unit, keep every band whole: 54 hours
# is 3.0, and the next half unit starts at 56. Pages only; Sierra never cites them (Sam, same day).
LECTURE_HOURS_PER_UNIT = (16, 18)


def within_total(value, total):
    """A program never shows more credit than it holds (S880). Its lists can add past the total it prints: a general
    education pattern prints the least units of its areas (34) while the courses add to 37, a prerequisite list stands
    beside the program's own 40 units, and a choice of two options reads as both. The figure stops at the total."""
    cap = (total or {}).get("max") or (total or {}).get("min")
    return cap if cap and value is not None and value > cap else value


def equivalent_units(hours):
    """Hours as estimated equivalent units at the lecture rate, in half units; None where no hours are printed."""
    if hours is None:
        return None
    try:
        return int(float(hours) * 2 // LECTURE_HOURS_PER_UNIT[0]) / 2
    except (TypeError, ValueError):
        return None


def least(units) -> float | None:
    """The least a map prints for an item: "1-4" is 1, "3" is 3, nothing is None."""
    m = re.match(r"\s*(\d+(?:\.\d+)?)", str(units or ""))
    return float(m.group(1)) if m else None


def map_hints(m) -> dict:
    """What a read map adds to plan() (Sam, open-asks sheet 47 card 9, 2026-10-07, as proposed:
    "Count the least the map prints"). `named`: the courses it prints on their own line, its
    picks. `choices`: each choice it prints whole (two or more courses on one line) and the
    least units it prints for it, such as Santa Monica's Salon Experience, COSM 95A-95D, 1-4 units."""
    named, choices = set(), []
    if not m or m.get("status") != "read":
        return {"named": named, "choices": choices}
    for t in m.get("terms") or []:
        for it in t.get("items") or []:
            codes = [ck(c) for c in it.get("codes") or []]
            if it.get("kind") == "course" and len(codes) == 1:
                named.add(codes[0])
            elif len(codes) > 1 and least(it.get("units")):
                choices.append({"codes": set(codes), "least": least(it.get("units"))})
    return {"named": named, "choices": choices}


def plan(blocks: list, has, units_of=None, hints=None, path=False) -> dict:
    """The CPL figure over a record's blocks. `hints` (map_hints) carry a read map: where the
    catalog prints no minimum for a choice and the map prints a least for it, the choice takes
    the map's least, through a CPL course where the choice holds one. With `path`, the figure
    follows the map: a course the map names inside a choice counts in place of the CPL course,
    and a choice the map leaves open counts as the up-to figure counts it."""
    hints = hints or {"named": set(), "choices": []}
    named = hints["named"] if path else set()

    def units(c):
        if units_of:
            return units_of(c)
        try:
            return float(c.get("units") or 0)
        except (TypeError, ValueError):
            return 0.0

    # A course counts once (S340). A program can name one course in two blocks:
    # Irvine Valley's Art A.A. requires ART 85 and lists it again among its electives,
    # and Santa Monica's Barbering A.S. prints COSM 11C in Level 1 and Level 4. A course
    # already counted adds nothing where it appears again, and a choice never picks it
    # a second time; before this the figure counted ART 85's 3 units twice.
    taken = set()

    def fresh(p):
        return has(p) and ck(p["code"]) not in taken

    def best(c):
        opts = [c] + list(c.get("alternatives") or [])
        picked = [o for o in opts if ck(o["code"]) in named and ck(o["code"]) not in taken] if len(opts) > 1 else []
        if picked:
            return picked[0]
        with_cpl = [o for o in opts if fresh(o)]
        return with_cpl[0] if with_cpl else c

    def map_least(b):
        codes = {ck(x["code"]) for c in courses_of(b) for x in [c] + list(c.get("alternatives") or [])}
        return sum(ch["least"] for ch in hints["choices"] if ch["codes"] & codes)

    def block_plan(b):
        picks, cpl, req, counted = [], 0.0, 0.0, []
        if b.get("rule") == "all":
            for c in courses_of(b):
                p = best(c)
                picks.append(p)
                req += units(p)
                if fresh(p) and ck(p["code"]) not in {ck(x["code"]) for x in counted}:
                    cpl += units(p)
                    counted.append(p)
        else:
            ranked = sorted((best(c) for c in courses_of(b) if ck(best(c)["code"]) not in taken),
                            key=lambda p: (-(1 if ck(p["code"]) in named else 0), -(1 if has(p) else 0), -units(p)))
            if b.get("rule") == "choose_courses":
                for p in ranked[: (b.get("minimum") or 1)]:
                    picks.append(p)
                    req += units(p)
                    if has(p):
                        cpl += units(p)
                        counted.append(p)
            else:
                need = float(b.get("minimum") or 0) or float(((b.get("stated") or {}).get("min")) or 0) \
                    or float(map_least(b) or 0)
                got = 0.0
                for p in ranked:
                    if got >= need:
                        break
                    picks.append(p)
                    got += units(p)
                    if has(p):
                        cpl += min(units(p), need - (got - units(p)))
                        counted.append(p)
                req += need or got
        return {"picks": picks, "cpl": cpl, "req": req, "counted": counted}

    total, seen, pick_codes = 0.0, set(), []
    for b in blocks:
        # Courses the catalog recommends count toward nothing (Sam's rule 4, 2026-10-11).
        if b.get("rule") == "recommended":
            continue
        g = b.get("option_group")
        if g:
            if g in seen:
                continue
            seen.add(g)
            lanes = [block_plan(x) for x in blocks if x.get("option_group") == g]
            lanes.sort(key=lambda lp: (-sum(1 for p in lp["picks"] if ck(p["code"]) in named), -lp["cpl"]))
            chosen = lanes[0]
        else:
            chosen = block_plan(b)
        total += chosen["cpl"]
        pick_codes.extend(p["code"] for p in chosen["counted"])
        taken |= {ck(p["code"]) for p in chosen["picks"]}
    return {"cpl": round(total, 2), "picks": pick_codes}


# ── gaps: the mock-up's gapsFor(), ported ───────────────────────────────────────
def gaps_for(college: str, platform: str, award: str, measure: str, filed: dict, verdict: str | None,
             total: dict, seconds: list | None = None, coci_of=None) -> list:
    rec, score = filed["record"], filed.get("score") or {}
    proc = "%s's %s reading procedure" % (college, PLATFORM.get(platform, platform or "catalog"))
    state = "%s's program record in the state's curriculum inventory" % college
    g = []
    for s in seconds or []:
        g.append({"kind": "MAP names a second course", "owner": "college",
                  "where": "%s's articulations in MAP" % college,
                  "text": "MAP lists %s %s on the %s articulation (%s) beside %s, the %s the recommendation names."
                          % (s["code"], s["title"], s["credential"], s["recommendation"],
                             " and ".join(s["beside"]), "course" if len(s["beside"]) == 1 else "courses")})
    coci_of = coci_of or (lambda code: None)
    for m in rec.get("missing_explained") or []:
        f = coci_of(m["code"])
        gap = {"kind": "Catalog and state file differ", "owner": "college", "where": state,
               "text": "The state's Program Course File lists %s; the reader found it %s.%s"
                       % (m["code"], m["why"], " " + coci_words(m["code"], f)[0].upper() + coci_words(m["code"], f)[1:] + "." if f else "")}
        if f:
            gap["coci"] = [OrderedDict([("code", m["code"])] + list(f.items()))]
        g.append(gap)
    # A course printed in two blocks is one course off the list (Irvine Valley's Art
    # A.A. prints ARTH 4, 25 and 26 in both elective lists): name each once. One the
    # program carries under another status gets its own gap, naming that status.
    by_id = course_id_printed(score)
    adds = list(OrderedDict.fromkeys(x["code"] for b in rec["blocks"] for c in courses_of(b)
                                     for x in [c] + list(c.get("alternatives") or [])
                                     if x.get("catalog_addition") and ck(x["code"]) not in by_id))
    unlisted = [a for a in adds if not coci_of(a)]
    for a in adds:
        f = coci_of(a)
        if f and f.get("listed"):
            continue
        if f:
            g.append({"kind": "Catalog and state file differ", "owner": "college", "where": state,
                      "text": "The catalog prints %s for this program, and the state's Program Course File carries it "
                              "there: %s." % (a, coci_words(a, f)),
                      "coci": [OrderedDict([("code", a)] + list(f.items()))]})
    if unlisted:
        g.append({"kind": "Catalog and state file differ", "owner": "college", "where": state,
                  "text": "The catalog prints %s for this program; the state's Program Course File does not list %s."
                          % (", ".join(unlisted), "it" if len(unlisted) == 1 else "them")})
    arith = score.get("arithmetic") or {}
    degree = (rec.get("program") or {}).get("degree_total") or {}
    if arith.get("against") == "degree" and arith.get("status") != "equal":
        # Record shape 5 (Sam, Open Asks Sheet 78 card 2): the page prints the degree total with
        # general education and no major total, and the check adds the blocks and the GE to it.
        comp = arith.get("computed") or [None, None]
        printed = amount(degree.get("min"), degree.get("max"), measure)
        g.append({"kind": "Check not met", "owner": "procedure", "where": proc,
                  "text": ("The blocks and general education add to %s; the catalog prints %s for the degree."
                           % (amount(comp[0], comp[1], measure), printed)) if arith["status"] == "unequal" else
                          ("The catalog prints %s for the degree with general education, and the blocks could "
                           "not be added to it: %s." % (printed, "; ".join(arith.get("why") or [])))})
    elif arith.get("status") and arith["status"] != "equal":
        if total.get("min") is not None:
            comp = arith.get("computed") or [None, None]
            g.append({"kind": "Check not met", "owner": "procedure", "where": proc,
                      "text": "The blocks add to %s; the catalog prints %s."
                              % (amount(comp[0], comp[1], measure), amount(total["min"], total.get("max"), measure))})
        else:
            g.append({"kind": "No printed total", "owner": "procedure", "where": proc,
                      "text": "The catalog prints no program total, so the units cannot be checked against one."})
    # An associate degree whose record holds the major alone (Sam, 2026-10-14, Cabrillo Biology
    # 06328): the reading procedure's gap, found without a person reading the record.
    if degree_reading(rec, award)["status"] == "major only":
        g += major_only_gap(rec, total, measure, proc)
    if re.search(r"noncredit", award or "", re.I) and measure != "hours":
        g.append({"kind": "Possible misread", "owner": "procedure", "where": proc,
                  "text": "A noncredit program recorded in %s; noncredit programs count hours." % measure})
    if verdict == "fix":
        g.append({"kind": "Fixed by a rerun", "owner": "procedure", "where": proc,
                  "text": "A person's reading found a misread; the fix went into the procedure, and the rerun's record is the one shown."})
    # A record that holds outcomes shows no note that its page prints none (S881, American River 04536).
    # Nor, once its list was completed, a note that the list is cut off.
    outcomes = (rec.get("program") or {}).get("outcomes")
    answered = (filed.get("plo_handover") or {}).get("notes_answered")
    for n in rec.get("notes") or []:
        said = beside_outcomes(n, answered) if outcomes else n
        if said:
            g.append({"kind": "Reader's note", "owner": "procedure", "where": proc, "text": said})
    return g


GE_WORDS = re.compile(r"general\s+education|\bGE\s+area", re.I)


def major_only_gap(rec: dict, total: dict, measure: str, proc: str) -> list:
    """The Major only gap, unless the printed total already reaches an associate degree's 60 units (S678, #3461 page
    finding 7: Chaffey's Physical Therapist Assistant, 42987, prints 65 units with general education inside its
    "Required Prerequisites and General Education" block, and the gap said general education was not in the record).
    There, a record whose blocks or notes name general education gets the gap that is true of it: the catalog's
    general education area lines are not kept as courses. A total of 60 or more with no such words raises nothing."""
    lo = (total or {}).get("min")
    if lo is None or lo < 60:
        return [{"kind": "Major only", "owner": "procedure", "where": proc,
                 "text": "The record holds the major's requirements. The degree's general education and "
                         "electives, which bring an associate degree to at least 60 units, are not in it."}]
    said = [b.get("name") or "" for b in rec.get("blocks") or []] + list(rec.get("notes") or [])
    if not any(GE_WORDS.search(t) for t in said):
        return []
    return [{"kind": "General education lines", "owner": "procedure", "where": proc,
             "text": "The catalog's total of %s includes general education. The record keeps the courses the "
                     "catalog names; a line that asks for one course from a general education area is not kept "
                     "as a course, so its units are not in the blocks."
                     % amount(lo, total.get("max"), measure)}]


def units_differ(arith: dict, total: dict) -> dict | None:
    """The blocks' sum beside the printed total, both as the catalog prints them, where they
    differ (Sam, 2026-10-11, Agricultural Science and Technology: "Preserve the unit difference
    and highlight with a chip"). A degree total the blocks and general education miss gets the
    same chip, its sum with the GE in it (Sam, 2026-10-14: "Highlight the mismatches in units in
    the summary row")."""
    comp = arith.get("computed") or [None, None]
    if arith.get("status") != "unequal" or comp[0] is None:
        return None
    blocks = [comp[0], comp[1] if comp[1] is not None else comp[0]]
    if arith.get("against") in (None, "program") and total.get("min") is not None:
        return {"blocks": blocks, "printed": [total["min"], total["max"] if total.get("max") is not None else total["min"]]}
    st = arith.get("stated") or [None, None]
    if arith.get("against") == "degree" and st[0] is not None:
        return {"blocks": blocks, "printed": [st[0], st[1] if st[1] is not None else st[0]], "against": "degree"}
    return None


def amount(lo, hi, unit) -> str:
    if lo is None:
        return ""
    f = lambda n: str(int(n)) if float(n).is_integer() else str(round(float(n), 2))
    return f(lo) + ("-%s" % f(hi) if hi is not None and hi != lo else "") + " " + unit


# ── the map's status: the registry's sequence columns ───────────────────────────
def term_map(key: str, college: str, codes: list) -> dict | None:
    """The college's term-by-term map for this program, where one is read and accepted
    (kb/_program_map_parse.py, kb/program_requirements_pilot/sequences/<key>.json).
    Carries the terms as the map prints them, and the term each of the record's courses
    sits in: a course the map names, alone or inside a choice, is placed there; a course
    it never names stays unplaced. The catalog keeps the rule; the map names the pick."""
    path = os.path.join(SEQUENCES, key + ".json")
    if not os.path.exists(path):
        return None
    seq = json.load(open(path))
    if not seq.get("accepted"):
        return None
    src = seq.get("source") or {}
    host = re.sub(r"^https?://([^/]+).*$", r"\1", src.get("final_url") or src.get("url") or "") or None
    terms = [{"label": t["label"], "units": t.get("units"),
              "items": [dict({"kind": i["kind"], "codes": list(i.get("codes") or []), "units": i.get("units"),
                              "text": i["text"]},
                             # sheet 50 card 4: a course the program does not list, named by the
                             # map, shows as the college's recommendation outside the program
                             **({"off_list": list(i["off_list"])} if i.get("off_list") else {}))
                        for i in t.get("items") or []]}
             for t in seq.get("terms") or []]
    on = {}
    for n, t in enumerate(terms):
        for i in t["items"]:
            for c in i["codes"]:
                on.setdefault(ck(c), n)
    placed = OrderedDict((c, on[ck(c)]) for c in codes if ck(c) in on)
    named = "%s (%s)" % (seq.get("map_title") or seq.get("title"), seq["pattern"]) if seq.get("pattern") \
        else (seq.get("map_title") or seq.get("title") or "this program")
    return {"status": "read", "host": host, "url": src.get("final_url") or src.get("url"),
            "checked_run": src.get("run"), "read_on": src.get("read_on"),
            "text": "%s publishes a term-by-term map for %s, read %s (%s)."
                    % (college, named, src.get("read_on"), src.get("run")),
            "terms": terms, "notes": list(seq.get("notes") or []), "placed": placed,
            "not_placed": [c for c in codes if c not in placed]}


def map_status(college: str, reg: dict) -> dict:
    access, src = reg.get("sequence_access"), reg.get("sequence_source")
    base = {"host": reg.get("sequence_host"), "url": reg.get("sequence_url"),
            "checked_run": reg.get("sequence_checked_run") or reg.get("census_run_id")}
    if access in ("refused", "not_read", "open"):
        return dict(base, status=access, text=reg.get("sequence_note") or "")
    if src and src != "none_found":
        return dict(base, status="not_read", text="The census recorded a map source (%s) that has not been read." % src)
    return dict(base, status="none",
                text="The weekly census found no published term-by-term program map on %s's site (census run %s)."
                     % (college, reg.get("census_run_id")))


def state_blocks(blocks, closed_list) -> list:
    """The state's own course list for a program whose record holds no course, as one block for display only (Sam,
    2026-12-30, on Citrus College's Cal-GETC, where the reader opened the wrong catalog page and placed none of 235
    courses: "shouldn't we list the course cards from coci but note that they aren't matched with the catalog yet?").
    The filed record never takes it, and no figure is worked out from it: the state's file gives a program's courses,
    never which of them are required or how many to choose. [] where the record holds a course, or the state lists none."""
    if any(courses_of(b) for b in blocks or []):
        return []
    codes = OrderedDict()
    for c in closed_list or []:
        if c.get("code"):
            codes.setdefault(ck(c["code"]), c["code"])
    natural = lambda code: [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", code.upper())]
    return [OrderedDict([("name", "Courses on the state's list"), ("kind", "state_list"), ("rule", None),
                         ("courses", [{"code": c, "units": None} for c in sorted(codes.values(), key=natural)])])] if codes else []


def no_state_list(score) -> bool:
    """A record filed for a program the state lists no courses for. Two marks say so: its score's coverage basis is
    "no_state_list" (S668's #3414, behind NCL_EXTRACT), or its coverage carries no_list (S750: the scorer's mark on a
    record scored against zero listed courses, a found page's read, kb/_program_requirements_score.py NO_LIST_GAP).
    Sam, 2026-11-28 (r-no-hard-gates-confidence-bars-sam-2026-11-28), conversion 2: such a record is displayed with
    its flag (no_state_course_list) and its bar, never held back; this reads the mark."""
    cov = (score or {}).get("coverage") or {}
    return cov.get("basis") == "no_state_list" or bool(cov.get("no_list"))


def displayed(work: list) -> list:
    """The records the build displays: every filed one (conversion 2: a no_state_list record shows, flagged)."""
    return list(work)


_SOURCES_CACHE: dict = {}
_HOLDERS_CACHE: dict = {}


def source_of(path: str, filed: dict) -> dict | None:
    """The record's entry in its college's sources.json (records/<cn>.json sits one folder below it), or None."""
    folder = os.path.dirname(os.path.dirname(path))
    if folder not in _SOURCES_CACHE:
        try:
            with open(os.path.join(folder, "sources.json")) as fh:
                _SOURCES_CACHE[folder] = {str(e.get("control_number")): e for e in json.load(fh) if isinstance(e, dict)}
        except (OSError, ValueError):
            _SOURCES_CACHE[folder] = {}
    return _SOURCES_CACHE[folder].get(str(filed.get("control_number")))


def holders_of(path: str) -> dict:
    """{url: control numbers} of the record's college (kb/_program_confidence_bar.py url_holders), from the same
    cached sources.json: a page another program was read from is that program's page (S753, finding 1)."""
    folder = os.path.dirname(os.path.dirname(path))
    if folder not in _HOLDERS_CACHE:
        source_of(path, {})
        _HOLDERS_CACHE[folder] = B.url_holders(list(_SOURCES_CACHE.get(folder, {}).values()))
    return _HOLDERS_CACHE[folder]


def bar_of_filed(path: str, filed: dict, row: dict | None = None) -> dict:
    """The record's confidence bar and flags (kb/_program_confidence_bar.py assess), from its sources.json entry. A
    record filed by hand shows its reader's own confidence (S880; B.with_reader). A person's confirm on its row raises
    the bar and its absence never lowers it (S758; B.confirm_of, no address)."""
    bar = B.assess(filed, source_of(path, filed), holders=holders_of(path),
                   college=os.path.basename(os.path.dirname(os.path.dirname(path))))
    return B.with_confirm(B.with_reader(bar, filed), B.confirm_of(row))


def common_names(titles: dict, labels) -> set[str]:
    """The names the CER gives these MAP titles, folded to compare. `titles` is title_lookup()'s."""
    found = (find_title(titles, t) for t in labels)
    return {fold_label(e["unified_title"]) for e in found if isinstance(e, dict) and e.get("unified_title")}


def named_title(t: dict, fed, titles: dict) -> OrderedDict:
    """One of MAP's credit recommendations by title, as the page lists it: under the credential's common name, with the
    exhibit's number and kind where the feed carries the same title on this course. A bare title stood beside the common
    name as a second credential: Chaffey's CJ 51 listed POST Basic Academy and Peace Officer Standards and Training
    Basic Academy Certificate (POST), one certificate, and a program counted only the courses under the first (Sam,
    2026-12-29: "see also the duplicates on the cpl chip"). A title nothing names keeps its own words alone."""
    out = OrderedDict([("title", t["title"]), ("source", t.get("source")), ("recs_n", t.get("recs"))])
    if fed:
        for key in ("exhibit", "credential", "type", "recs"):
            if fed.get(key):
                out[key] = fed[key]
    if not out.get("credential"):
        e = find_title(titles, t["title"])
        if isinstance(e, dict) and e.get("unified_title"):
            out["credential"] = e["unified_title"]
    if str(out.get("credential") or "").lower() in GENERIC_TITLES:
        del out["credential"]   # "Credit by exam" says less than the title it would stand in for
    return out


# ── assemble ─────────────────────────────────────────────────────────────────────
# A program with no catalog record at all (Sam, 2026-12-30, on Citrus College's Cal-GETC: "shouldn't we list the course cards
# from coci but note that they aren't matched with the catalog yet?"). It holds no filed record and takes no row in
# program_requirement_records, where it would count as a catalog record and hold the place of the real one.
# kb/_build_state_list_programs.py writes these into the files CPL Pathways reads; the display receipt never holds one.
STATE_FOLDER = "state_list"
STATE_BAR = {"value": 40, "factors": {"state_list": 40}, "formula": "the state's list alone, before a catalog is read"}
STATE_WORDS = "The courses are the state's list for this program. They are not matched with the college's catalog yet."


def state_programs(filed: set) -> list[dict]:
    """The state's Active programs that hold no filed record, in college and number order: college, control_number, title and
    award as the state writes them. filed: (norm_college(college), control_number) of every filed record."""
    sys.path.insert(0, os.path.join(ROOT, "chatbox"))
    import build_program_courses as bpc
    path = sorted(glob.glob(bpc.PROG_GLOB))[-1]
    with open(path, encoding="utf-8-sig", newline="") as fh:
        rows = list(csv.DictReader(fh))
    resolve = bpc.make_college_resolver(sorted({c["college"] for v in bpc.load_courses().values() for c in v}))
    out = {}
    for r in rows:
        control, college = (r.get("CONTROL NUMBER") or "").strip(), resolve(r.get("COLLEGE", ""))
        if (r.get("STATUS") or "").strip() != "Active" or not college or not control:
            continue
        if (norm_college(college), control) not in filed:
            out.setdefault((college, control), {"college": college, "control_number": control,
                                                "title": bpc.fix_moji((r.get("TITLE") or "").strip()),
                                                "award": (r.get("AWARD") or "").strip() or None})
    return [out[k] for k in sorted(out)]


def state_work(filed: set) -> tuple[list, set]:
    """state_programs() as the build's work items, each with no block, and the colleges they are at."""
    items = []
    for t in state_programs(filed):
        record = {"program": {"measure": "units"}, "blocks": []}
        items.append((t["college"], t["control_number"],
                      {"college": t["college"], "control_number": t["control_number"], "record": record, "score": {}},
                      {"program_title": t["title"], "award": t["award"], "catalog_year": None, "source_url": None,
                       "checked": None, "record": record}))
    return items, {i[0] for i in items}


def build(state_only: bool = False) -> dict:
    map_read = json.load(open(MAP_READ))
    registry = json.load(open(REGISTRY_READ))
    ident = Identity()
    # MAP's credit recommendations carry the title a college typed; the feed and the
    # statewide lines carry the CER's unified title. "Already here" compares both, or
    # Riverside's "CompTIA Security+ (CIS-27)" left CompTIA Security+ "for consideration"
    # on the course that holds it (S332). A title whose spacing was corrected in MAP is still
    # its table entry's title, so it is looked up as every other reader does (S880).
    titles, _ = title_lookup(json.load(open(UNIFIED)))
    feed_here, by_identity, feed_stamp, feed_detail = articulation_index(ident)
    adopt_here, adopt_detail, adoption_at = adoption_index()
    mirror, mirror_at, mirror_counts = mirror_index(feed_detail)
    second = second_courses()
    statewide = statewide_cid_index()
    adopters, cer_at = cer_adopters()
    review = json.load(open(loader.REVIEW))
    verdicts = review.get("verdicts") or {}
    loaded = {(r["college"], r["control_number"]): r for f in RECORD_FOLDERS for r in loader.rows(f)}

    work = []
    for path in sorted(p for f in RECORD_FOLDERS for p in glob.glob(os.path.join(PILOT, f, "*.json"))):
        filed = json.load(open(path))
        work.append((os.path.splitext(os.path.basename(path))[0], os.path.basename(os.path.dirname(path)), path,
                     filed, json.load(open(os.path.join(ROOT, filed["source_file"]))),
                     loaded[(filed["college"], filed["control_number"])]))
    phase2 = college_records(set(loaded))
    if state_only:
        items, at = state_work({(norm_college(c), n) for c, n in loaded}
                               | {(norm_college(f["college"]), f["control_number"]) for _, _, f, _ in phase2})
        lists, by_code, coci = state_lists(at)
        work, phase2 = [("%s_%s" % (norm_college(c), n), STATE_FOLDER, None, filed,
                         {"closed_list": lists.get((norm_college(c), n), [])}, row) for c, n, filed, row in items], []
    else:
        lists, by_code, coci = state_lists({w[3]["college"] for w in work} | {c[2]["college"] for c in phase2})
    for key, path, filed, cap in phase2:
        work.append((key, "college", path, filed,
                     {"closed_list": lists.get((norm_college(filed["college"]), filed["control_number"]), []),
                      "platform": cap.get("platform")},
                     {"program_title": filed["title"], "award": filed.get("award"), "catalog_year": cap.get("catalog_year"),
                      "source_url": filed.get("source_url"), "checked": None, "record": filed["record"]}))

    programs = []
    for key, folder, path, filed, src, row in displayed(work):
        college, control = filed["college"], filed["control_number"]
        reg = registry["colleges"].get(college) or {}
        listed = {ck(c["code"]): c for c in src.get("closed_list") or []}
        crs = map_read["colleges"].get(college) or {}
        crs = {ck(k): v for k, v in crs.items()}
        program, blocks = filed["record"]["program"], filed["record"]["blocks"]
        measure = program.get("measure") or "units"
        drawn = state_blocks(blocks, src.get("closed_list"))

        courses = OrderedDict()
        for b in blocks + drawn:
            for c in courses_of(b):
                for x in [c] + list(c.get("alternatives") or []):
                    k = ck(x["code"])
                    if x["code"] in courses:
                        continue
                    lc = listed.get(k) or {}
                    off = by_code.get((norm_college(college), k)) or {}
                    ids = ident.ids(college, x["code"], lc.get("ccn") or off.get("ccn"))
                    mid = ids[0] if ids else None
                    ref = ident.ref(mid, ids)
                    entry = OrderedDict()
                    # a course the catalog prints off the program's list keeps the title the
                    # state's file gives it elsewhere at the college (Sam, 2026-10-10)
                    entry["title"] = lc.get("title") or off.get("title")
                    # units where the catalog prints none: the program's list, else COCI's current
                    # version of the course (Sam, 2026-10-11: "State the units from COCI")
                    cur = coci["current"].get((norm_college(college), k)) or {}
                    if x.get("units") is None and lc.get("units") is not None:
                        entry["units_from_state_file"] = lc["units"]
                    elif x.get("units") is None and cur.get("units") is not None:
                        entry["units_from_state_file"] = cur["units"]
                    # a course the catalog prints off the list that the program carries under
                    # another status: the chip the college follows up on
                    if x.get("catalog_addition"):
                        f = coci_facts(coci, college, control, x["code"])
                        if f:
                            entry["coci"] = f
                    entry["identity"] = {k2: v for k2, v in (ref or {}).items() if k2 in ("kind", "id", "title")} or None
                    numbers = ident.all_ids(ids, lc.get("cid") or off.get("cid"))
                    if numbers:
                        entry["ids"] = numbers
                    # here
                    mr = crs.get(k) or {}
                    labels = OrderedDict()
                    for t in mr.get("titles") or []:
                        labels.setdefault(t["title"], True)
                    for t in feed_here.get((norm_college(college), k), {}):
                        labels.setdefault(t, True)
                    # MAP's live view, where neither MAP's read nor the feed names the credential (S746).
                    have = {fold_label(t) for t in labels} | common_names(titles, labels)
                    added = [t for t in adopt_here.get((norm_college(college), k), []) if fold_label(t) not in have]
                    for t in added:
                        labels.setdefault(t, True)
                    here_set = {fold_label(t) for t in labels} | common_names(titles, labels)
                    # The credit version's exhibits (PR B): a credential the course already holds keeps its own line.
                    copies = [c for c in mirror.get((norm_college(college), k), [])
                              if fold_label(c["credential"]) not in here_set]
                    if mr.get("recs") or labels or copies:
                        # The exhibits articulated here, for the CPL count and its drill-down (Sam,
                        # 2026-10-10: "the number should be the count of exhibits articulated to the
                        # course"): MAP's credit recommendations by title, then the feed's exhibits
                        # whose title MAP's list does not already carry.
                        exhibits, titled = [], set()
                        by_title = {}
                        for d in feed_detail.get((norm_college(college), k), []):
                            by_title.setdefault(str(d["title"] or "").lower(), d)
                        for t in mr.get("titles") or []:
                            low = str(t["title"]).lower()
                            titled.add(low)
                            exhibits.append(named_title(t, by_title.get(low), titles))
                        fed, seen_ex = 0, set()
                        for d in feed_detail.get((norm_college(college), k), []):
                            tag = d["exhibit"] or d["title"] or d["credential"]
                            if tag in seen_ex or str(d["title"] or "").lower() in titled:
                                continue
                            seen_ex.add(tag)
                            fed += 1
                            exhibits.append(d)
                        for d in adopt_detail.get((norm_college(college), k), []):
                            if d["credential"] in added:
                                fed += 1
                                exhibits.append(d)
                        # MAP's untitled rows (its "Default Credit" for basic military service) are
                        # the feed's named exhibits more often than not: Cerritos's HED 100 carries
                        # one of each for Basic Military Training. They count only past the feed's.
                        untitled = max(0, (mr.get("untitled_exhibits") or 0) - fed)
                        copies = merge_copies(exhibits, labels, here_set, copies)
                        if exhibits or untitled or mr.get("recs") or labels:
                            entry["here"] = {"recs": mr.get("recs") or 0, "credentials_n": len(labels),
                                             "credentials": list(labels)[:4],
                                             "exhibits_n": len(exhibits) + untitled,
                                             "untitled_n": untitled,
                                             "exhibits": exhibits[:40]}
                            if copies:
                                entry["here"]["through_credit_version_n"] = len(copies)
                    # could adopt
                    pooled, shown = defaultdict(set), {}
                    for i in ids:
                        if not ident.cross_disciplinary(i):
                            for label, cols in by_identity.get(i, {}).items():
                                # One entry per folded title (Firefighter I and Firefighter 1 are one), its colleges
                                # merged; the shown label is the first spelling in sorted order (COBIx on #3429).
                                fkey = fold_label(label)
                                if fkey not in shown or label < shown[fkey]:
                                    shown[fkey] = label
                                pooled[fkey] |= cols
                    if pooled:
                        adopt = []
                        for label, cols in sorted((shown[k], c) for k, c in pooled.items()):
                            others = sorted(c for c in cols if norm_college(c) != norm_college(college))
                            if others and fold_label(label) not in here_set:
                                adopt.append({"credential": label, "colleges": others})
                        adopt.sort(key=lambda a: (-len(a["colleges"]), a["credential"]))
                        if adopt:
                            peer_set = sorted({c for a in adopt for c in a["colleges"]})
                            entry["adopt"] = {"credentials_n": len(adopt), "colleges_n": len(peer_set),
                                              "credentials": adopt}
                    # for consideration
                    cids = {re.sub(r"\s+", " ", v).strip().upper() for v in
                            (lc.get("cid"), (ref or {}).get("cid")) if v}
                    # One entry per folded title (Fire Inspector I and Fire Inspector 1 are one): the spelling with
                    # the most adopting colleges is shown, and its count (COBIx on #3429, FIPT 103 and FIRE 3).
                    consider, seen_c = [], {}
                    for cid in sorted(cids):
                        for s in statewide.get(cid, []):
                            fk = fold_label(s["credential"])
                            if fk in here_set:
                                continue
                            crow = {"credential": s["credential"], "credit": s["credit"], "cid": cid,
                                   "colleges_n": adopters.get(s["credential"], 0)}
                            if fk not in seen_c:
                                seen_c[fk] = len(consider)
                                consider.append(crow)
                            elif crow["colleges_n"] > consider[seen_c[fk]]["colleges_n"]:
                                consider[seen_c[fk]] = crow
                    if consider:
                        entry["consider"] = consider
                    courses[x["code"]] = entry
        tag_course_id(courses, filed.get("score"))

        def has(c):
            e = courses.get(c["code"]) or {}
            return bool(e.get("here"))

        def units_of(c):
            """The catalog's units; where it prints none beside a course, COCI's (the course entry's
            units_from_state_file: the program's list, else the course's current version)."""
            if c.get("units") is not None:
                return float(c["units"])
            return float((courses.get(c["code"]) or {}).get("units_from_state_file") or 0)

        seq = term_map(key, college, list(courses))
        hints = map_hints(seq)
        pl = plan(blocks, has, units_of, hints)
        along = plan(blocks, has, units_of, hints, path=True) if seq else None
        total = {"min": program.get("total_units", {}).get("min") if program.get("total_units") else None,
                 "max": program.get("total_units", {}).get("max") if program.get("total_units") else None}
        verdict = (verdicts.get(key) or {}).get("v")
        score = filed.get("score") or {}
        cov = score.get("coverage") or {}
        # A course the program lists through a retired version is on its list (coci_facts):
        # it leaves the additions and joins the listed and placed counts, once per code.
        by_id = course_id_printed(filed.get("score"))
        adds = sum(1 for b in blocks for c in courses_of(b) for x in [c] + list(c.get("alternatives") or [])
                   if x.get("catalog_addition") and not ((courses.get(x["code"]) or {}).get("coci") or {}).get("listed")
                   and ck(x["code"]) not in by_id)
        relisted = len({ck(code) for code, e in courses.items() if (e.get("coci") or {}).get("listed")})
        display = OrderedDict()
        display["v"] = SHAPE_VERSION
        up_to = within_total(pl["cpl"], total)
        display["figure"] = {"up_to": up_to, "measure": measure, "total": total, "picks": pl["picks"],
                             "path": within_total(along["cpl"], total) if along else None,
                             "path_picks": along["picks"] if along else [],
                             "path_why": None if along else "No pathway map has been read for this program."}
        if up_to != pl["cpl"]:
            display["figure"]["lists_add_to"] = pl["cpl"]
        if measure == "hours":
            display["equivalent_units"] = {"rate": "lecture", "hours_per_unit": list(LECTURE_HOURS_PER_UNIT),
                                           "total": {"min": equivalent_units(total["min"]),
                                                     "max": equivalent_units(total["max"])},
                                           "up_to": equivalent_units(up_to)}
            for b in blocks:
                for c in courses_of(b):
                    for x in [c] + list(c.get("alternatives") or []):
                        e = courses.get(x.get("code"))
                        if e is not None and x.get("units") is not None and "equivalent_units" not in e:
                            e["equivalent_units"] = [equivalent_units(x["units"]),
                                                     equivalent_units(x.get("units_max"))]
        display["counts"] = {"courses": len(courses),
                             "here": sum(1 for e in courses.values() if e.get("here")),
                             "adopt": sum(1 for e in courses.values() if e.get("adopt")),
                             "consider": sum(1 for e in courses.values() if e.get("consider"))}
        display["courses"] = courses
        if drawn:
            display["state_blocks"] = drawn
        seconds = [s for code in courses for s in second.get((norm_college(college), ck(code)), [])]
        display["gaps"] = [] if folder == STATE_FOLDER else gaps_for(college, reg.get("catalog_platform") or src.get("platform"), row.get("award") or "",
                                   measure, filed, verdict, total, seconds,
                                   lambda code: coci_facts(coci, college, control, code))
        display["map"] = seq or map_status(college, reg)
        placed_n, listed_n = cov.get("placed"), cov.get("listed")
        if relisted and placed_n is not None and listed_n is not None:
            placed_n, listed_n = placed_n + relisted, listed_n + relisted
        display["checks"] = {"checked": row["checked"], "coverage": {"placed": placed_n, "listed": listed_n},
                             "additions": adds, "arithmetic": (score.get("arithmetic") or {}).get("status"),
                             "reviewer": verdict}
        # One 0-100 bar and its public flags (Sam, 2026-11-28; r-no-hard-gates-confidence-bars-sam-2026-11-28):
        # kb/_program_confidence_bar.py names both fields; the Commons and CPL Pathways read them here.
        display["checks"].update({B.BAR: STATE_BAR, B.FLAGS: [B.flag("state_list_only", STATE_WORDS)]} if folder == STATE_FOLDER
                                 else B.checks_fields(bar_of_filed(path, filed, row)))
        # The degree total a page prints with general education, where it prints no major total
        # (record shape 5, Sam's Open Asks Sheet 78 card 2): the page names it and adds nothing.
        deg = program.get("degree_total") or {}
        if total.get("min") is None and deg.get("min") is not None:
            ge = program.get("ge_units") or {}
            display["figure"]["degree"] = {"total": {"min": deg.get("min"), "max": deg.get("max")},
                                           "ge": ({"min": ge.get("min"), "max": ge.get("max")}
                                                  if ge.get("min") is not None else None),
                                           "ge_pattern": program.get("ge_pattern"),
                                           "electives_fill": bool(program.get("electives_fill_degree"))}
            display["checks"]["against"] = (score.get("arithmetic") or {}).get("against")
        # A unit difference kept and chipped (Sam, 2026-10-11, Agricultural Science and
        # Technology: "Preserve the unit difference and highlight with a chip").
        differ = units_differ(score.get("arithmetic") or {}, total)
        if differ:
            display["checks"]["units_differ"] = differ
        programs.append(OrderedDict([
            ("key", key), ("filed", folder),
            ("college", college), ("control_number", control),
            ("title", row["program_title"]), ("award", row["award"]), ("catalog_year", row["catalog_year"]),
            ("source_url", row["source_url"]), ("platform", reg.get("catalog_platform") or src.get("platform")),
            ("measure", measure), ("record", row["record"]), ("display", display)]))

    inputs = OrderedDict([
        ("records", len(programs)),
        ("map_read_at", map_read.get("_read_at")),
        ("registry_read_at", registry.get("_read_at")),
        ("articulations", feed_stamp),
        ("adoption", adoption_at),
        ("credit_version", mirror_at),
        # what the copies left unresolved or unloaded, so a display run can be checked against the receipt
        ("credit_version_counts", mirror_counts),
        ("memberships", ident.generated_at),
        ("cer", cer_at),
    ])
    stamp = hashlib.sha256(json.dumps([p["display"] for p in programs], sort_keys=True,
                                      ensure_ascii=False).encode()).hexdigest()[:12]
    built = max(d for d in (map_read.get("_read_at"), registry.get("_read_at")) if d)
    for p in programs:
        p["display"]["build"] = stamp
        p["display"]["built"] = built
    return {"build": stamp, "built": built, "inputs": inputs, "programs": programs}


def js_text(b: dict) -> str:
    payload = OrderedDict([
        ("_generated_by", "kb/_build_roep_display.py"),
        ("_note", "Each harvested program's catalog record and its display facts: CPL in three kinds per "
                  "course, the up-to figure, the gaps and the map's status. The same facts sit in "
                  "program_requirement_records.display, where Sierra reads them; both carry this build stamp. "
                  "Do not edit; rerun the builder."),
        ("build", b["build"]), ("built", b["built"]), ("inputs", b["inputs"]),
        ("definitions", DEFINITIONS), ("programs", [p for p in b["programs"] if p.get("filed") in RECORD_FOLDERS])])
    return "window.CPL_PATHWAYS_ROEP = " + json.dumps(payload, ensure_ascii=False, indent=1) + ";\n"


def q(v) -> str:
    return loader.q(v)


def unstalled(json_text: str) -> str:
    """A display's JSON with each word STALL names spelled with its last letter as a JSON
    escape ("drop" as "dro\\u0070"), so the receipt names no word the Supabase connector
    holds. jsonb and json.loads both read the escape back, so the stored display and its
    md5 are unchanged. Long Beach City 37305's careers note (2026-10-11) says "a reviewer
    may choose to drop it", and the guard refused the whole build over it."""
    return STALL.sub(lambda m: m.group(0)[:-1] + "\\u%04x" % ord(m.group(0)[-1]), json_text)


RUNNER_NOTE = ("-- Built on the display job's runner from the branch's committed records; the stored receipt is "
               "named with its sha256 in kb/receipts/index/. Its rollback is the applied record the job files "
               "beside it (each row's before-build).")


def sql_text(b: dict, prior: str | None = None, note: str | None = None) -> str:
    """One statement per program, in the form the load used (S326): an insert that
    conflicts on the key and sets only `display`. A bare UPDATE is held by the
    Supabase connector for a confirmation a remote session cannot answer, and times
    out writing nothing (measured 2026-10-04, twice). The insert selects the row it
    updates, so it never adds a program the load did not."""
    lines = ["-- Generated by kb/_build_roep_display.py (build %s, built %s). Do not edit; rerun the builder."
             % (b["build"], b["built"]),
             "-- Writes program_requirement_records.display for %d programs." % len(b["programs"])]
    if note:
        lines.append(note)
    elif prior:
        lines.append("-- It replaces the build in %s: re-applying that receipt rolls this one back." % prior)
    else:
        lines.append("-- The column was added empty, so setting display back to null for these keys rolls this back.")
    lines.append("-- The page reads the same facts from cpl_pathways_roep_data.js (same build stamp).")
    waiting = [p["key"] for p in b["programs"] if p.get("filed") == "records_maps"]
    if waiting:
        lines.append("-- %d of them (%s) are filed in records_maps/ and are not in the table: their statements "
                     "select no row and change nothing until the load adds them on Sam's go."
                     % (len(waiting), ", ".join(waiting)))
    for p in b["programs"]:
        lines.append(
            "insert into public.program_requirement_records (college, control_number, program_title, measure, record, checks, display) "
            "select r.college, r.control_number, r.program_title, r.measure, r.record, r.checks, %s::jsonb "
            "from public.program_requirement_records r where r.college = %s and r.control_number = %s "
            "on conflict (college, control_number) do update set display = excluded.display;"
            % (q(unstalled(json.dumps(p["display"], ensure_ascii=False, sort_keys=True, separators=(",", ":")))),
               q(p["college"]), q(p["control_number"])))
    return "\n".join(lines) + "\n"


def verify_sql(b: dict) -> str:
    """The query that proves the table holds this build's facts, whatever build each row names: it compares the
    fingerprint stored beside each display (display_facts_md5, S880), so it opens none."""
    import _program_requirements_display_apply as A
    rows = ",\n  ".join("(%s, %s, %s)" % (q(p["college"]), q(p["control_number"]), q(A.facts_md5(p["display"])))
                        for p in b["programs"])
    return ("-- Read-only. Every row must say match; a row that says differs or missing holds other facts, or none.\n"
            "select v.college, v.control_number, case when r.display_facts_md5 is null then 'missing' "
            "when r.display_facts_md5 = v.md5 then 'match' else 'differs' end as state\n"
            "from (values\n  %s\n) v(college, control_number, md5)\n"
            "left join public.program_requirement_records r using (college, control_number)\n"
            "order by 3, 1, 2;\n" % rows)


def receipt_path(b: dict) -> str:
    """Dated, and named by build from S332: two builds on one read date each keep their
    receipt, so the earlier one stays the later one's rollback. Gzipped from S398: build
    fa8ee2a84935's 8,070 statements ran 72.7 MB of SQL, and GitHub refuses a file over
    100 MB, so plain text would have stopped a push about 3,000 records later. Gzipped it is
    about a ninth (66b50c86891e: 64.8 MB to 7.2 MB). A build written before keeps its
    plain .sql, which this still finds, so it stays the next build's rollback."""
    stem = os.path.join(RECEIPTS, "program_requirement_records_display_%s_%s.sql" % (b["built"], b["build"]))
    first = os.path.join(RECEIPTS, "program_requirement_records_display_%s.sql" % b["built"])
    if os.path.exists(stem):
        return stem
    if not os.path.exists(stem + ".gz") and os.path.exists(first) and ("build %s," % b["build"]) in open(first).readline():
        return first
    return stem + ".gz"


def read_receipt(path: str) -> str:
    """A receipt's text, gzipped or plain (zcat reads a .gz one by hand)."""
    if path.endswith(".gz"):
        with gzip.open(path, "rt", encoding="utf-8") as fh:
            return fh.read()
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def write_receipt(path: str, sql: str) -> None:
    """mtime 0, so the same SQL always gzips to the same bytes."""
    if not path.endswith(".gz"):
        with open(path, "w", encoding="utf-8") as fh:
            fh.write(sql)
        return
    with open(path, "wb") as raw, gzip.GzipFile(filename="", mode="wb", fileobj=raw, mtime=0, compresslevel=9) as gz:
        gz.write(sql.encode("utf-8"))


def receipt_only(page_src: str | None = None, build_fn=None, log=print, ignore_index: bool = False) -> int:
    """The display job's first step (S680). 0 when the index already names the page's
    build, when the receipt of the page's build is on disk, or when it is written; 3 when the committed
    records build another than the page carries (inputs moved after the page was built:
    rebuild the page on the branch, push it, dispatch again)."""
    import _program_requirements_display_apply as A
    import _receipt_store as S
    page = A.page_build(page_src)
    entry = None if ignore_index else S.display_entry(page)
    if entry:
        log("build %s is indexed (%s, sha256 %s); nothing to build" % (page, entry["object"], entry["sha256"]))
        return 0
    try:
        # An older build's committed receipt is the reviewed artifact: it is stored as it is.
        held = A.receipt_for(page, RECEIPTS)
        log("the receipt of build %s is on disk (%s); kept" % (page, os.path.relpath(held, ROOT)))
        return 0
    except SystemExit as exc:
        if not str(exc).startswith("0 full receipts"):
            log("REFUSING: %s" % exc)
            return 1
    b = (build_fn or build)()
    if b["build"] != page:
        log("REFUSING: the committed records build %s and the page carries %s. Rebuild the page on this branch "
            "(python3 kb/_build_roep_display.py), push it, and dispatch step=display again." % (b["build"], page))
        return 3
    path = receipt_path(b)
    sql = sql_text(b, note=RUNNER_NOTE)
    hit = STALL.search(sql)
    if hit:
        log("REFUSING: the display SQL names %r, which stalls the Supabase connector." % hit.group(0))
        return 2
    write_receipt(path, sql)
    log("wrote %s (build %s, %d statements)" % (os.path.relpath(path, ROOT), b["build"], len(b["programs"])))
    return 0


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--print", action="store_true", help="print the summary; write nothing")
    ap.add_argument("--verify-sql", action="store_true",
                    help="print a read-only query proving the table holds this build's facts; write nothing")
    ap.add_argument("--receipt-only", action="store_true",
                    help="the display job: write the receipt of the build the page carries, refused when the "
                         "committed records build another; the page is left as it is")
    ap.add_argument("--ignore-index", action="store_true",
                    help="with --receipt-only: build even when the index names the page's build (a supersede)")
    args = ap.parse_args(argv)
    if args.receipt_only:
        return receipt_only(ignore_index=args.ignore_index)
    b = build()
    if args.verify_sql:
        print(verify_sql(b), end="")
        return 0
    for p in b["programs"]:
        d = p["display"]
        print("%-16s %-44s up to %-6s of %-11s here %2d adopt %2d consider %2d gaps %2d map %s"
              % (p["key"], p["title"][:44], d["figure"]["up_to"],
                 amount(d["figure"]["total"]["min"], d["figure"]["total"]["max"], p["measure"]) or "no total",
                 d["counts"]["here"], d["counts"]["adopt"], d["counts"]["consider"], len(d["gaps"]),
                 d["map"]["status"]))
    print("build %s, built %s" % (b["build"], b["built"]))
    if args.print:
        return 0
    prior = None
    same_build = False
    if os.path.exists(OUT_JS):
        was = load_js_object(OUT_JS, "CPL_PATHWAYS_ROEP")
        same_build = was.get("build") == b["build"] and os.path.exists(receipt_path(b))
        if was.get("build") != b["build"] and os.path.exists(receipt_path(was)):
            prior = os.path.relpath(receipt_path(was), ROOT)
        elif was.get("build") != b["build"]:
            # From S680 the prior build's receipt is stored, not committed: name its index entry.
            import _receipt_store as S
            held = S.display_entry(was.get("build") or "")
            if held:
                prior = "%s/%s (kb/receipts/index/%s.json)" % (held["bucket"], held["object"], held["name"])
    sql = sql_text(b, prior)
    hit = STALL.search(sql)
    if hit:
        print("REFUSING: the display SQL names %r, which stalls the Supabase connector." % hit.group(0))
        return 2
    open(OUT_JS, "w").write(js_text(b))
    if same_build:
        # The display is unchanged (a record gained outcomes, say): its receipt
        # already holds this build and names its rollback, so it stays as written.
        print("wrote %s; build %s unchanged, its receipt %s kept" % (
            os.path.relpath(OUT_JS, ROOT), b["build"], os.path.relpath(receipt_path(b), ROOT)))
        return 0
    write_receipt(receipt_path(b), sql)
    print("wrote %s and %s" % (os.path.relpath(OUT_JS, ROOT), os.path.relpath(receipt_path(b), ROOT)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
