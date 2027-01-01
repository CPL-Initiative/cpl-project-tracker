#!/usr/bin/env python3
"""LACCD eLumen read: course SLOs and objectives for the Los Angeles district's nine colleges, from the district's
public eLumen outline library.

Sam, 2026-11-28 (cpl_memory r-laccd-outlines-public-elumen-library-sam-2026-11-28, r-cor-lightning-calls-sam-2026-
11-28, r-slo-gates-to-bars-restart-nightly-sam-2026-11-28): the nine colleges hold no course outcome rows; the
district's public library holds 9,867 approved outlines.

  list: GET https://portalapi-laccd.elumenapp.com/public/courses?status=approved&query=&page=<1..>&pageSize=25

The list answers with no token: {"_embedded": {"courses": [...]}, "pagination": {"total", "totalPages", ...}}. Each
item names its college's tenant ("wlac.elumenapp.com") and carries the whole outline as a JSON string in
fullCourseInfo, so paging the list reads every outline (the conductor's live read, 2026-11-29: the host caps pageSize
at 25, 395 pages). This road needs no sign-in and sends no token (JsonReader._guard holds it to the district's
public host).

Road 2 (--road guest, below): the eLumen public view of the other colleges in GUEST_TENANTS, through its guest sign-in,
which Sam authorized as his delegate on 2026-11-29 (r-elumen-guest-access-as-delegate-sam-2026-11-29).

Outline records name curriculum staff (authors[], facultyLoad and others). The reader keeps a whitelist (KEPT):
the course identity (college, subject, number, title, units, id, control number, status, approval date), the
description, the SLOs, the objectives and the source URL. Nothing else is ever filed, a trial included.

No hard gates (r-slo-gates-to-bars-restart-nightly-sam-2026-11-28): every outline is kept, each with a confidence
0-100 and flags (confidence_of). The self-recall gate (rows_recall in kb/_course_outcomes_read.py) is bypassed for
this road by the same ruling: this reader never calls it, and the read's head says so. Hard stops stay only for an
empty record, garbage text (a line with no letter, which the load drops) and the wrong document (an item that is
no course).

Versions: a course can appear more than once (originCourseId, seq). The read keeps one row per tenant and course
(version_key): the newest districtApprovalDate among APPROVED, and counts the rest in `versions`.

Filed as kb/course_outcomes/laccd/read_<run>_p<I>of<N>.json, the shape kb/_course_outcomes_load.py reads; N is set
so each file stays under the repo's 5 MB file cap. Each row names its college's slug in named_by.

Modes (runner, or a sandbox whose network allows the host):
  python3 kb/_laccd_elumen_read.py --trial 2      2 outlines, whitelisted fields and the outline's key names only
  python3 kb/_laccd_elumen_read.py --full         every page of the list, one pass
  python3 kb/_laccd_elumen_read.py --road guest --tenants bakersfield --trial 3
  python3 kb/_laccd_elumen_read.py --road guest --tenants bakersfield,deanza --full
"""
from __future__ import annotations

import argparse
import csv
import glob
import gzip
import hashlib
import html
import importlib.util
import json
import math
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "course_outcomes")
HOST_DIR = "laccd"
API_HOST = "portalapi-laccd.elumenapp.com"
API = "https://%s/public/courses" % API_HOST
LIST_URL = API + "?status=approved&query=&page=%d&pageSize=%d"
OUTLINE_URL = API + "/%s"
PAGE_SIZE = 25           # the host answers limit 25 to a larger pageSize (2026-11-29)
MAX_PAGES = 800          # 395 measured; a list that never ends stops here
FILE_CAP = 4 * 1024 * 1024   # under scripts/repo_size_guard.py's 5 MB file cap


def _load(name: str, file: str):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, file))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


# The census holds the robots rule and the user agent; the outline index holds norm_code; the identity crosswalk
# names each college. One copy of each.
census = _load("program_source_census", "_program_source_census.py")
index_mod = _load("course_outline_index", "_course_outline_index.py")
identity = _load("college_identity_latest", "_college_identity_latest.py")
norm_code = index_mod.norm_code
# The rules every outcomes reader shares (S880): a line that is only a section heading or the page's own word leaves the
# lists.
settle_lists = _load("course_outcomes_headings", "_course_outcomes_headings.py").settle_lists

# Each tenant of the district, and the college's program records folder (kb/program_requirements_college/<slug>).
TENANTS = {"elac": "east_los_angeles", "lacc": "los_angeles_city", "lahc": "los_angeles_harbor",
           "lamission": "los_angeles_mission", "pierce": "los_angeles_pierce", "lasc": "los_angeles_southwest",
           "lattc": "los_angeles_trade_technical", "lavc": "los_angeles_valley", "wlac": "west_los_angeles"}
SLUGS = ",".join(TENANTS.values())

# The Courses bot found that a user agent naming "California Community Colleges CPL Initiative" got a 404 at Los Rios
# hosts; the conductor's read of this host worked with the short one. The reader tries the census's first, falls back
# to the short one on a 403 or 404, and files which it used.
UA_FULL = census.UA_SUFFIX
UA_SHORT = "CPL-Initiative/1.0"

# What a filed row may hold: nothing outside this list is ever written (the conductor, 2026-11-29: whitelist).
KEPT = ("course_id", "origin_course_id", "control_number", "tenant", "subject", "number", "code_printed", "title",
        "short_title", "units", "units_max", "outline_status", "version_status", "approved", "description")
# A key no filed row may carry, whatever the whitelist says (tests/laccd_elumen_read_test.py reads every key).
STAFF_KEY = re.compile(r"name|e-?mail|user|author|contact|originator|faculty|submitter|owner", re.I)
EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")


# ── Text ─────────────────────────────────────────────────────────────────────────────────────────────────────────
TAG = re.compile(r"<[^>]+>")
LETTER = re.compile(r"[^\W\d_]")


def clean(text) -> str:
    """Rendered text: tags out, entities read, whitespace runs as one space, emails redacted."""
    if text is None:
        return ""
    s = html.unescape(TAG.sub(" ", str(text))).replace("\xa0", " ")
    return EMAIL.sub("[email]", re.sub(r"\s+", " ", s).strip())


def slos_of(info: dict) -> list[str]:
    """The course-level SLOs (outcomes[].name; outcomeLevel CSLO, or none printed), as printed."""
    out = []
    for o in info.get("outcomes") or []:
        if not isinstance(o, dict):
            continue
        if o.get("outcomeLevel") not in (None, "", "CSLO"):
            continue
        t = clean(o.get("name"))
        if t and LETTER.search(t):
            out.append(t)
    return out


def objective_text(entry: dict) -> str:
    """objectives[].name with eLumen's "<sequence+1> - " prefix off and the printed numbering kept: "1 - 1. Demonstrate"
    reads "1. Demonstrate", "2 - Recognize" reads "Recognize", "1. Compare" stays. A leading number that is not the
    entry's own place ("3-D models") stays."""
    t = clean(entry.get("name"))
    seq = entry.get("sequence")
    m = re.match(r"^(\d+)\s*-\s*", t)
    if m and isinstance(seq, int) and int(m.group(1)) == seq + 1:
        t = t[m.end():]
    return t


def objectives_of(info: dict) -> list[str]:
    ents = [e for e in info.get("objectives") or [] if isinstance(e, dict)]
    ents.sort(key=lambda e: e.get("sequence") if isinstance(e.get("sequence"), int) else 10 ** 6)
    return [t for t in (objective_text(e) for e in ents) if t and LETTER.search(t)]


def units_of(info: dict) -> tuple:
    """(minimum, maximum) credit from the selected credits-and-hours profile, else the default, else the first."""
    profs = [p for p in info.get("creditsAndHours") or [] if isinstance(p, dict) and not p.get("deleted")]
    pick = (next((p for p in profs if p.get("isSelected")), None) or next((p for p in profs if p.get("isDefault")), None)
            or (profs[0] if profs else {}))
    lo = pick.get("minimumCredit", pick.get("credit"))
    hi = pick.get("maximumCredit", lo)
    return lo, hi


# ── Colleges ─────────────────────────────────────────────────────────────────────────────────────────────────────
def record_college(slug: str) -> str:
    for path in sorted(glob.glob(os.path.join(HERE, "program_requirements_college", slug, "records", "*.json"))):
        name = (json.load(open(path)) or {}).get("college")
        if name:
            return name
    raise SystemExit("no loaded records name the college for %s" % slug)


def district_colleges(crosswalk_path: str | None = None) -> dict[str, dict]:
    """tenant -> {slug, college, college_id}: the name each college's program records carry, and its MAP college_id
    from the newest identity crosswalk."""
    path = crosswalk_path or os.path.join(identity.DIR, identity.latest_crosswalk_date(), "crosswalk.json")
    by_name = {c["college_name"]: c for c in json.load(open(path))["colleges"]}
    out = {}
    for tenant, slug in TENANTS.items():
        name = record_college(slug)
        out[tenant] = {"slug": slug, "college": name, "college_id": (by_name.get(name) or {}).get("college_id")}
    return out


def tenant_of(item: dict) -> str | None:
    """"wlac.elumenapp.com" -> "wlac"."""
    host = str(item.get("tenant") or "").lower().strip()
    t = host.split(".")[0] if host.endswith(".elumenapp.com") else host
    return t or None


# ── The code join ────────────────────────────────────────────────────────────────────────────────────────────────
def join_key(code: str | None) -> str | None:
    """Subject letters with no spaces, then the number without leading zeros: "PLNT SC 710", "A S L001" and "ASL 1"
    read PLNTSC|710, ASL|1, ASL|1. norm_code keeps one word of a subject ("SC 710"), so two subjects can share it;
    this key is tried first, norm_code after it. A hyphen between two digits stands inside the number: the outline's and
    the state list's KIN 386-1 is the program file's KIN3861, and both read KIN|3861 (S881: KIN 386-1 had read KIN|1, so
    358 of the LACCD read's 453 outlines with such a number were filed under another course). So does a point: the program
    file's AED3604 is Cerritos College's AED 36.04, and both read AED|3604 (S881: AED 36.04, AED 41.04 and AED 90.04 had all
    read AED|4, and 99 of its outlines and 46 of West Valley College's stood under another course). Up to four letters after
    the digits are in the number, and a space before them is not: MATH 300PLUS reads MATH|300PLUS, and ANT 001 L is the
    state list's ANT 001L, never ANT 001."""
    up = re.sub(r"(?<=\d)[-.](?=\d)", "", (code or "").upper().strip())
    # The number starts at its first digit, so a letter before it joins the subject on both sides ("A S L001" and
    # "A S L 001" read ASL|1; RCCD's "KIN-A11" reads KINA|11).
    m = re.match(r"^(.*?)[ \-]*(\d{1,5}(?: ?[A-Z]{1,4}\d{0,2})?)$", up)
    if not m or not m.group(1):
        return None
    subj = re.sub(r"[^A-Z]", "", m.group(1))
    num = re.sub(r"^0+(?=\d)", "", m.group(2).replace(" ", ""))
    return "%s|%s" % (subj, num) if subj else None


def hyphen_part(code: str | None) -> str | None:
    """What a hyphenated course number holds after its hyphen: "3" of JOURNAL 219-3, None of JOURNAL 219. norm_code drops
    it, so a join on norm_code asks that it agree (S881: JOURNAL 219-3 had joined JOURNAL 219-1)."""
    m = re.search(r"\d-(\d+[A-Z]*)\s*$", (code or "").upper())
    return m.group(1) if m else None


def drops_a_word(a: str | None, b: str | None) -> bool:
    """Whether one of two codes is the other with a word of its subject left out: SC 710 and ANML SC 710. norm_code keeps
    the last word and the first digits, so it also reads one code in courses that differ: PLNT SC 185 and ANML SC 185,
    Los Angeles Mission's MATH NC 125CE and ESL NC 125CE, Porterville's EL2 P060 and EL2 P90Z (S881). True where a code
    holds no number to compare."""
    ka, kb = join_key(a), join_key(b)
    if not ka or not kb:
        return True
    (sa, na), (sb, nb) = ka.split("|"), kb.split("|")
    return na == nb and (sa.endswith(sb) or sb.endswith(sa))


def sibling_part(a: str | None, b: str | None) -> bool:
    """Two codes that each print a part after the hyphen, and not the same one: JOURNAL 218-3 and JOURNAL 218-1."""
    return bool(hyphen_part(a) and hyphen_part(b) and hyphen_part(a) != hyphen_part(b))


# A college whose eLumen tenant prints a campus letter before a zero-padded number, and a period where the number has
# no letter suffix: De Anza's "ACCT D001A" and "ACCT D052." are the catalog's and the program records' "ACCT 1A" and
# "ACCT 52" (read 46312672023: 853 of its 1,280 no_code_match rows join an Active-program course once it is dropped).
CAMPUS_PREFIX = {"de_anza": "D"}


def campus_key(code: str | None, slug: str) -> str | None:
    """join_key of the code without the college's campus letter, or None when the college has none or the code does
    not carry it. Only a letter standing directly before a digit, after a space, is dropped."""
    letter = CAMPUS_PREFIX.get(slug)
    if not letter:
        return None
    m = re.match(r"^(.*\S)\s+%s(\d.*?)\.?$" % letter, (code or "").upper().strip())
    return join_key("%s %s" % (m.group(1), m.group(2))) if m else None


class Active(dict):
    """slug -> {"by_key": {join_key: record code}, "by_norm": {norm_code: record code}}: every course the loaded
    program records name (the regex index_mod.record_codes reads them with). A slug is read the first time it is
    asked for, so a row routed to another college by its control number finds that college's courses too."""

    def __missing__(self, slug):
        raw = set()
        for path in glob.glob(os.path.join(HERE, "program_requirements_college", slug, "records", "*.json")):
            text = json.dumps((json.load(open(path)) or {}).get("record") or {})
            raw |= set(re.findall(r'"(?:code|course_code|course)"\s*:\s*"([^"]+)"', text))
        by_key, by_norm = {}, {}
        for c in sorted(raw):
            k, n = join_key(c), norm_code(c)
            if k:
                by_key.setdefault(k, c)
            if n:
                by_norm.setdefault(n, c)
        self[slug] = {"by_key": by_key, "by_norm": by_norm}
        return self[slug]


def active_courses(slugs=()) -> Active:
    act = Active()
    for s in slugs:
        act[s]
    return act


PROGRAM_FILE = os.path.join(HERE, "reference", "coci_program_course_file.csv.gz")
COURSE_LIST = os.path.join(HERE, "reference", "coci_course_list.xlsx")


def _crosswalk(path: str | None = None) -> list[dict]:
    path = path or os.path.join(identity.DIR, identity.latest_crosswalk_date(), "crosswalk.json")
    return json.load(open(path))["colleges"]


def record_names() -> dict[str, str]:
    """slug -> the college name its program records carry, for every college with loaded records."""
    out = {}
    for d in sorted(glob.glob(os.path.join(HERE, "program_requirements_college", "*", "records"))):
        slug = os.path.basename(os.path.dirname(d))
        for path in sorted(glob.glob(os.path.join(d, "*.json")))[:3]:
            name = (json.load(open(path)) or {}).get("college")
            if name:
                out[slug] = name
                break
    return out


class CollegeCourses(dict):
    """slug -> {control number: title}: every active COCI course at a college, in an active program or not, read once
    a college from kb/status/subject_courses/<slug>.json, the list the Subjects panel shows."""

    def get(self, slug, default=None):
        if slug not in self:
            out, path = {}, os.path.join(HERE, "status", "subject_courses", "%s.json" % slug)
            if os.path.exists(path):
                doc = json.load(open(path))
                at = {name: i for i, name in enumerate(doc["columns"])}
                for rows in doc["codes"].values():
                    for r in rows:
                        # "Both" is on the state's list and in the catalog (S881: read as neither, such a course scored 30).
                        if r[at["listed"]] in ("COCI", "Both") and r[at["control"]] and r[at["title"]]:
                            out[r[at["control"]].strip().upper()] = r[at["title"]]
            self[slug] = out
        return self[slug]


def coci_reference(program_file: str = PROGRAM_FILE, xlsx: str | None = COURSE_LIST,
                   crosswalk_path: str | None = None) -> dict:
    """What the join reads from COCI (the reviewer of #3979: the program course file, not MAP's May 20 course list,
    which misses 395 active control numbers at the nine LACCD colleges, CCC000602851 at City among them):

      slugs:        slug -> {"titles": {join_key: title}, "controls": {control number: join_key},
                    "program_keys": {join_key}, "program_controls": {control number}}, from the program file's rows
                    whose program and course are both Active
      ctrl_college: control number -> the MIS college code COCI files it under (any row), to route an outline
      named:        control number -> (join_key, title) of the course it names (any row, a closed course too), the second
                    signal a route needs
      slug_of_mis, mis_of_slug, info (slug -> {slug, college, college_id})

    The xlsx course list stands in only for a control number the program file lacks (None skips it: the tests)."""
    xw = _crosswalk(crosswalk_path)
    by_name = {}
    for c in xw:
        for n in [c["college_name"]] + list(c.get("variants") or []):
            by_name.setdefault(n, c)
    names = record_names()
    slug_of_mis, mis_of_slug, info = {}, {}, {}
    for slug, name in names.items():
        c = by_name.get(name) or by_name.get(re.sub(r"\s+Credit$", "", name)) or {}
        mis = c.get("mis_college_code")
        info[slug] = {"slug": slug, "college": name, "college_id": c.get("college_id")}
        if mis:
            mis_of_slug[slug] = mis
            slug_of_mis.setdefault(mis, slug)
    ref = {"slugs": {}, "ctrl_college": {}, "named": {}, "slug_of_mis": slug_of_mis, "mis_of_slug": mis_of_slug,
           "info": info, "courses": CollegeCourses()}

    def put(slug, ctrl, key, title):
        s = ref["slugs"].setdefault(slug, {"titles": {}, "controls": {}})
        if key and title:
            s["titles"].setdefault(key, title)
        if key and ctrl:
            s["controls"].setdefault(ctrl, key)

    if os.path.exists(program_file):
        with gzip.open(program_file, "rt", encoding="utf-8-sig") as fh:
            for r in csv.DictReader(fh):
                ctrl = (r.get("CourseControlNumber") or "").strip().upper()
                mis = (r.get("CollegeCode") or "").strip()
                if not ctrl or not mis:
                    continue
                ref["ctrl_college"].setdefault(ctrl, mis)
                if not (ref["named"].get(ctrl) or (None,))[0]:
                    # A code with no number names no course: the file lists West Los Angeles's VOCED411CE as "VocationalEd"
                    # too, under two other titles, and the outline of VOC ED 412CE prints its number (S881).
                    ref["named"][ctrl] = (join_key(r.get("CrsId")), clean(r.get("Title")))
                slug = slug_of_mis.get(mis)
                if slug and r.get("ProgramStatus") == "Active" and r.get("CourseStatus") == "Active":
                    put(slug, ctrl, join_key(r.get("CrsId")), clean(r.get("Title")))
                    if join_key(r.get("CrsId")):
                        # The courses on the college's Active programs, the set a new-only guest read wants (S856).
                        ref["slugs"][slug].setdefault("program_keys", set()).add(join_key(r.get("CrsId")))
                    ref["slugs"][slug].setdefault("program_controls", set()).add(ctrl)
    if xlsx and os.path.exists(xlsx):
        try:
            import openpyxl  # runner: pip install openpyxl
        except ImportError:
            return ref
        rows = openpyxl.load_workbook(xlsx, read_only=True).active.iter_rows(values_only=True)
        ix = {h: i for i, h in enumerate(next(rows))}
        name_mis = {n: c.get("mis_college_code") for n, c in by_name.items()}
        for r in rows:
            ctrl = str(r[ix["CourseControlNumber"]] or "").strip().upper()
            mis = name_mis.get(str(r[ix["College"]] or "").strip())
            if not ctrl or not mis or ctrl in ref["ctrl_college"]:
                continue
            ref["ctrl_college"][ctrl] = mis
            key, title = join_key("%s %s" % (r[ix["Subject"]] or "", r[ix["Course_Number"]] or "")), clean(r[ix["CourseTitle"]])
            ref["named"][ctrl] = (key, title)
            slug = slug_of_mis.get(mis)
            if slug:
                put(slug, ctrl, key, title)
    return ref


STOPWORDS = {"and", "the", "of", "to", "in", "for", "a", "an", "with", "on"}


def titles_agree(a: str | None, b: str | None) -> bool:
    """Two titles name the same course: one holds the other's words, or they share at least half their words."""
    wa = {w for w in re.findall(r"[a-z0-9]+", (a or "").lower()) if w not in STOPWORDS}
    wb = {w for w in re.findall(r"[a-z0-9]+", (b or "").lower()) if w not in STOPWORDS}
    if not wa or not wb:
        return False
    if wa <= wb or wb <= wa:
        return True
    return len(wa & wb) / len(wa | wb) >= 0.5


# The confidence a row carries (Sam, 2026-11-28: no hard gates, a 0-100 bar; r-slo-gates-to-bars-restart-nightly).
CONF_CONTROL = 95        # the outline's COCI control number is an active-program course at that college
CONF_CONTROL_COCI = 90   # the control number is an active COCI course at that college that our program records do not name
CONF_CODE_TITLE = 90     # the code is an active-program course at that college, and the title agrees with COCI's
CONF_CODE = 70           # the code matches; the title disagrees or could not be checked
CONF_NORM_TITLE = 60     # only norm_code matches (one word of the subject), and the title agrees
CONF_NORM = 45           # only norm_code matches
CONF_NONE = 30           # no active-program course at that college carries the code: kept, flagged no_code_match
CONF_OTHER_COLLEGE = 30  # the code joins here, but COCI files the control number under another college
CONF_NO_CONTROL = 70     # the code and title join, but the control number is absent or unknown to COCI: district
                         # colleges share codes, so code and title alone never reach 90 (#3979's reviewer)


def off_programs(sref: dict, ctrl: str | None = None, key: str | None = None) -> list[str]:
    """The flag outside_active_programs, or none. The state's program file decides, by number or by code, never our own
    program records: those can lack a course the file lists on an Active program (S881: 137 rows at seven colleges)."""
    on = (ctrl and ctrl in (sref.get("program_controls") or ())) or (key and key in (sref.get("program_keys") or ()))
    return [] if on else ["outside_active_programs"]


def confidence_of(code: str | None, title: str | None, control: str | None, slug: str, active: dict,
                  ref: dict) -> dict:
    """The row's match, confidence, flags, and the record code it joins to (None when none). A control number COCI
    files under another college never scores here above CONF_OTHER_COLLEGE (flag control_other_college): the
    LACCD colleges print the same codes, so a code join alone cannot tell them apart (#3979's reviewer)."""
    act = active[slug] if isinstance(active, Active) else (active.get(slug) or {"by_key": {}, "by_norm": {}})
    sref = (ref.get("slugs") or {}).get(slug) or {"titles": {}, "controls": {}}
    ctrl = (control or "").strip().upper()
    c_mis, s_mis = (ref.get("ctrl_college") or {}).get(ctrl), (ref.get("mis_of_slug") or {}).get(slug)
    other = bool(c_mis and s_mis and c_mis != s_mis)
    ck = None if other else sref["controls"].get(ctrl)
    # The state files one number under 218-1 and 218-3 at Los Angeles Harbor College: the part the outline prints decides.
    if ck and ck in act["by_key"] and not sibling_part(code, act["by_key"][ck]):
        return {"match": "control_number", "confidence": CONF_CONTROL, "flags": [], "record_code": act["by_key"][ck],
                "coci_title": sref["titles"].get(ck)}
    flags = ["control_other_college"] if other else []
    # The title of the active COCI course this number names at this college, in an active program or not (S880, COBIx on
    # #5587). The list fills a college at a time, so an empty one is still the list: test for None.
    courses = ref.get("courses")
    theirs = courses.get(slug).get(ctrl) if courses is not None and not other else None
    if not ctrl:
        flags.append("control_number_absent")
    elif not c_mis and not theirs:
        flags.append("control_number_unknown")
    no_control = not ctrl or not (c_mis or theirs)
    k, n, ck2 = join_key(code), norm_code(code or ""), campus_key(code, slug)
    # The state gives the outline's number to the very code it prints, so the outline is that course, in the records or not:
    # norm_code would file College of the Canyons' KPET 212 under its noncredit twin NC.KPET 212, and Glendale's ART 161,
    # Painting II, under the theater's T ART 161 (S881).
    itself = bool(k and not other and ((ref.get("named") or {}).get(ctrl) or (None,))[0] == k)
    if k and k in act["by_key"]:
        matched, how = act["by_key"][k], "code"
    elif ck2 and ck2 in act["by_key"]:
        matched, how = act["by_key"][ck2], "code"
        flags.append("campus_prefix_dropped")
    elif n and n in act["by_norm"] and not itself and hyphen_part(code) == hyphen_part(act["by_norm"][n]) \
            and drops_a_word(code, act["by_norm"][n]):
        matched, how = act["by_norm"][n], "norm_code"
        flags.append("code_norm_only")
    else:
        if theirs:   # an active course our program records do not name: its number names it as surely as a program course's
            return {"match": "control_number_coci", "confidence": CONF_CONTROL_COCI,
                    "flags": off_programs(sref, ctrl), "record_code": None, "coci_title": theirs}
        return {"match": "none", "confidence": CONF_NONE, "flags": flags + ["no_code_match"], "record_code": None,
                "coci_title": None}
    coci_title = sref["titles"].get(join_key(matched) or "") or theirs
    if not coci_title:
        flags.append("title_unchecked")
        agree = False
    else:
        agree = titles_agree(title, coci_title)
        if not agree:
            flags.append("title_differs")
    conf = (CONF_CODE_TITLE if agree else CONF_CODE) if how == "code" else (CONF_NORM_TITLE if agree else CONF_NORM)
    if other:
        conf = min(conf, CONF_OTHER_COLLEGE)
    elif no_control:
        conf = min(conf, CONF_NO_CONTROL)
    return {"match": how + ("_title" if agree else ""), "confidence": conf, "flags": flags, "record_code": matched,
            "coci_title": coci_title}


def route(control: str | None, home: dict, ref: dict) -> tuple[dict, list[str]]:
    """The college a row files under: the one COCI files its control number under when that is a college with loaded
    records and differs from the tenant's (flag tenant_college_differs; the tenant stays on the row), else the
    tenant's own. Sam, 2026-11-29: an LACCD mismatch is an exception to save and flag, never to drop. The number is one
    signal: scored() asks for a second one before an outline leaves the college that published it."""
    c_mis = (ref.get("ctrl_college") or {}).get((control or "").strip().upper())
    h_mis = (ref.get("mis_of_slug") or {}).get(home["slug"])
    target = (ref.get("slug_of_mis") or {}).get(c_mis) if c_mis and c_mis != h_mis else None
    if target and target in (ref.get("info") or {}):
        return ref["info"][target], ["tenant_college_differs"]
    return home, []


# A statewide common number's join key (ENGL C1000 reads ENGLC|1000; the Los Angeles district's MUSIC 341-1 is none). The
# state gave such a course its number and title and left its control number alone, so a printed code and title unlike the
# number's course say nothing against it.
COMMON_NUMBER = re.compile(r"(?!MUSIC)[A-Z]{4}C\|[1-9]\d{3}[A-Z]{0,2}")


def title_words(title: str | None) -> list[str]:
    return re.findall(r"[a-z0-9]+", (title or "").lower())


# What tells the parts of a sequence apart in a title. Futsal I and Futsal 1 are one part, Pathway Part I and Part II two.
ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5", "vi": "6", "vii": "7", "viii": "8"}
PARTS = set(ROMAN.values()) | set("abcd")


def other_part(a: str | None, b: str | None) -> bool:
    """Whether two titles name two parts of one sequence: each holds a part mark the other lacks, and they differ in nothing
    else."""
    wa, wb = ({ROMAN.get(w, w) for w in title_words(t)} for t in (a, b))
    return bool(wa - wb) and bool(wb - wa) and (wa ^ wb) <= PARTS


def neighbors_number(code, title, control, home: dict, ref: dict) -> bool:
    """Whether an outline prints the control number of another course of its own college: its code is not that course's
    and its title is not either, or the state lists the printed code as a course of its own with the outline's very title.
    Cerritos College's ADN 200C, Pharmacology 3, prints the number of ADN 200B, Pharmacology 2, and its AFRS 222, African
    Spirituality, that of AFRS 220, African Gender Systems (S881). A course the college renumbered keeps its title, so its
    number stands, and so does a number whose title the state leaves blank or fills with the code. Two parts of a sequence are
    two courses: Los Angeles Southwest's MATH 228A, Statistics Pathway Part I, prints the number of Part II. But the program
    file gives Los Angeles Harbor's JOURNAL 218-1 a number that the list of active courses titles Practical Editing III, and
    the outline of JOURNAL 218-3 prints both."""
    number = (control or "").strip().upper()
    there = (ref.get("named") or {}).get(number)
    key = join_key(code)
    if not key or not there or not there[0] or there[0] in (key, campus_key(code, home["slug"])) or not title_words(title):
        return False
    if COMMON_NUMBER.fullmatch(key) or COMMON_NUMBER.fullmatch(there[0]):
        return False
    if not title_words(there[1]) or join_key(there[1]) == there[0]:
        return False
    if not titles_agree(title, there[1]):
        return True
    if other_part(title, there[1]):
        listed = ref["courses"].get(home["slug"]).get(number) if ref.get("courses") is not None else None
        return title_words(listed) != title_words(title)
    own = (((ref.get("slugs") or {}).get(home["slug"]) or {}).get("titles") or {}).get(key)
    return title_words(own) == title_words(title) != title_words(there[1])


def number_set_aside(code, title, home: dict, active: dict, ref: dict) -> dict:
    """The score, at the college that published it, of an outline whose printed number names another course, of this
    college (neighbors_number) or of another one.
    That number says nothing here, so the code and the title decide, on an active program or not, and alone they stop at
    CONF_NO_CONTROL."""
    mine = confidence_of(code, title, None, home["slug"], active, ref)
    mine["flags"].remove("control_number_absent")   # it prints a number: another course's
    sref = (ref.get("slugs") or {}).get(home["slug"]) or {}
    own = (sref.get("titles") or {}).get(join_key(code) or "")
    if mine["record_code"] is None and titles_agree(title, own):
        mine = {"match": "code_title", "confidence": CONF_NO_CONTROL, "flags": off_programs(sref, key=join_key(code)),
                "record_code": None, "coci_title": own}
    return mine


def scored(code, title, control, home: dict, active: dict, ref: dict) -> tuple[dict, dict, list[str]]:
    col, flags = route(control, home, ref)
    there = (ref.get("named") or {}).get((control or "").strip().upper())
    if col is not home and there and join_key(code) != there[0] and not titles_agree(title, there[1]):
        # Neither the code nor the title agrees with the course the number names, so the number is the outline's mistake
        # and the college that published it keeps it (S880: Woodland's PE 11MR, Soccer Skills, printed the number of
        # Citrus's PMET 130, Product Design and Development; S881: Modesto's PHYS 113 printed the number of Rio Hondo's
        # AUTO 350, and since that course is on an active program there the outline had gone to Rio Hondo at 95).
        return home, number_set_aside(code, title, home, active, ref), ["coci_control_elsewhere"]
    if col is home and neighbors_number(code, title, control, home, ref):
        return home, number_set_aside(code, title, home, active, ref), ["control_other_course"]
    conf = confidence_of(code, title, control, col["slug"], active, ref)
    if col is not home and conf["record_code"] is None:
        # The routed college's records hold no such code and the tenant's do: the tenant's course, flagged
        # coci_control_elsewhere (S770: Bakersfield's ART B38 filed under Santa Barbara City College, whose codes
        # carry no B; COCI files that control number under SBCC).
        mine = confidence_of(code, title, control, home["slug"], active, ref)
        if mine["record_code"] is not None:
            return home, mine, ["coci_control_elsewhere"]
    return col, conf, flags


# ── One outline ──────────────────────────────────────────────────────────────────────────────────────────────────
def fingerprint(outcomes: list[str]) -> str:
    return hashlib.md5(json.dumps(outcomes, ensure_ascii=False).encode()).hexdigest()


def full_info(item: dict) -> dict | None:
    raw = item.get("fullCourseInfo")
    if isinstance(raw, dict):
        return raw
    try:
        got = json.loads(raw) if isinstance(raw, str) and raw.strip() else None
    except ValueError:
        return None
    return got if isinstance(got, dict) else None


def identity_of(item: dict, info: dict) -> dict:
    """The whitelisted identity (KEPT) of one list item and its outline."""
    subj = info.get("subject")
    subject = clean(subj.get("code") if isinstance(subj, dict) else subj) or clean(item.get("subject"))
    number = clean(info.get("number") or item.get("number"))
    lo, hi = units_of(info)
    return {"course_id": item.get("id"), "origin_course_id": item.get("originCourseId"),
            "control_number": clean(info.get("controlNumber")) or None, "tenant": tenant_of(item),
            "subject": subject or None, "number": number or None,
            "code_printed": ("%s %s" % (subject, number)) if subject and number else (clean(item.get("code")) or None),
            "title": clean(info.get("courseTitle")) or None, "short_title": clean(info.get("shortCourseTitle")) or None,
            "units": lo, "units_max": hi, "outline_status": clean(item.get("status")) or None,
            "version_status": clean(info.get("courseVersionStatus")) or None,
            "approved": clean(item.get("districtApprovalDate")) or None,
            "description": clean(info.get("courseDescription")) or None}


def row_of(item: dict, colleges: dict, active: dict, coci: dict) -> dict:
    """The one row an outline files. Every outline is kept (no hard gates); why_none names the hard stop it met."""
    info = full_info(item) or {}
    ident = identity_of(item, info)
    slos, objs = slos_of(info), objectives_of(info)
    url = OUTLINE_URL % item.get("id")
    row = {**ident, "code": ident["code_printed"], "report": url, "status": 200, "source_kind": "course_outline",
           "heading": "Student Learning Outcomes" if slos else None, "lead": None, "outcomes": slos,
           "shape": ("list" if len(slos) > 1 else "paragraph") if slos else "none",
           "fingerprint": fingerprint(slos) if slos else None, "maps_to": None,
           "objectives": objs, "objectives_heading": "Course Objectives" if objs else None, "objectives_lead": None,
           "objectives_fingerprint": fingerprint(objs) if objs else None}
    row = settle_lists(row)
    slos, objs = row["outcomes"], row["objectives"]
    flags = [f for f, gone in (("missing_slos", not slos), ("missing_objectives", not objs)) if gone]
    why = None
    if not info:
        why = "empty record: no outline in fullCourseInfo"
    elif str(item.get("objectType") or "COURSE").upper() != "COURSE" or not ident["code_printed"]:
        why = "wrong document: no course"
    elif not slos and not objs:
        why = "the outline prints no SLOs and no objectives"
    col = colleges.get(ident["tenant"] or "")
    if not col:
        row.update(named_by=[], college=None, college_id=None, match="none", confidence=0,
                   flags=flags + ["college_unknown"], why_none=why or "the tenant names no district college")
        return row
    col, m, routed = scored(ident["code_printed"], ident["title"], ident["control_number"], col, active, coci)
    row.update(code=m["record_code"] or ident["code_printed"], named_by=[col["slug"]], college=col["college"],
               college_id=col["college_id"], match=m["match"], coci_title=m["coci_title"],
               confidence=0 if why else m["confidence"], flags=flags + routed + m["flags"], why_none=why)
    return row


def version_key(item: dict, colleges: dict, coci: dict) -> tuple:
    """The tenant, and what the versions of one course share on the guest road too (versions_key). Los Angeles City's
    DANCETQ 122 prints the control number of DANCETQ 121, and the read had kept one outline for the two (S881)."""
    me = identity_of(item, full_info(item) or {})
    course = {"code": me["code_printed"], "name": me["title"], "controlNumber": me["control_number"], "uuid": item.get("id")}
    return me["tenant"], versions_key(course, colleges.get(me["tenant"] or "") or {"slug": ""}, coci)


def newest_versions(items: list[dict], colleges: dict, coci: dict) -> list[tuple[dict, int]]:
    """One item per version_key: the newest districtApprovalDate among APPROVED (then seq, then id), with how many
    versions the list held. A group with no APPROVED item keeps its newest."""
    groups: dict[tuple, list[dict]] = {}
    for it in items:
        groups.setdefault(version_key(it, colleges, coci), []).append(it)
    out = []
    for g in groups.values():
        appr = [x for x in g if str(x.get("status") or "").upper() == "APPROVED"] or g
        best = max(appr, key=lambda x: (str(x.get("districtApprovalDate") or ""), x.get("seq") or 0, x.get("id") or 0))
        out.append((best, len(g)))
    return out


# ── HTTP ─────────────────────────────────────────────────────────────────────────────────────────────────────────
class JsonReader:
    """The census's manners for a JSON API: robots.txt first (census.robots_allows; a robots.txt that does not answer
    200 allows, as the census's Reader reads it; this host answers 403), a delay before every call, the census's user
    agent with the short fallback, and no token ever. Retries a 5xx or a dropped call twice."""

    def __init__(self, delay_ms: int, opener=None, sleep=time.sleep):
        self.delay, self.open, self.sleep = delay_ms / 1000.0, opener or self._urlopen, sleep
        self.robots: dict[str, str | None] = {}
        self.ua, self.ua_note, self.calls = UA_FULL, None, 0

    @staticmethod
    def _urlopen(url: str, ua: str, timeout: int = 90):
        req = urllib.request.Request(url, headers={"User-Agent": ua, "Accept": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read() or b""

    @staticmethod
    def _guard(url: str):
        """Only the district's public API host; never a sign-in host, never a token."""
        p = urllib.parse.urlparse(url)
        if p.netloc.lower() != API_HOST or not (p.path.startswith("/public/") or p.path == "/robots.txt"):
            raise SystemExit("refused: %s is not the district's public course API" % url)

    def robots_ok(self, url: str) -> bool:
        root = "https://%s/" % urllib.parse.urlparse(url).netloc
        if root not in self.robots:
            try:
                status, body = self.open(root + "robots.txt", self.ua)
                self.robots[root] = body.decode("utf-8", "replace") if status == 200 else None
            except Exception:
                self.robots[root] = None
        return census.robots_allows(self.robots[root], url)

    def get(self, url: str) -> tuple[int | None, bytes]:
        self._guard(url)
        if not self.robots_ok(url):
            return None, b"robots.txt disallows"
        status, body = None, b""
        for attempt in range(3):
            self.sleep(self.delay * (1 + 2 * attempt))
            self.calls += 1
            try:
                status, body = self.open(url, self.ua)
            except Exception as exc:
                status, body = None, str(exc).encode()[:200]
            if status in (403, 404) and self.ua == UA_FULL and self.ua_note is None:
                s2, b2 = self.open(url, UA_SHORT)
                self.calls += 1
                if s2 == 200:
                    self.ua, self.ua_note = UA_SHORT, "full agent answered %s; short agent kept" % status
                    return s2, b2
                self.ua_note = "full agent answered %s; short agent answered %s" % (status, s2)
            if status is not None and status < 500:
                return status, body
        return status, body

    def get_json(self, url: str):
        status, body = self.get(url)
        try:
            return status, (json.loads(body.decode("utf-8")) if status == 200 else None)
        except ValueError:
            return status, None


def list_items(payload) -> list[dict]:
    if not isinstance(payload, dict):
        return []
    got = (payload.get("_embedded") or {}).get("courses")
    return [x for x in got if isinstance(x, dict)] if isinstance(got, list) else []


def page_list(reader: JsonReader, pages: int | None = None, log=print) -> tuple[list[dict], dict]:
    """Every outline the list holds, in list order, deduplicated by id; and what the paging met. pages caps the
    pages read (a trial)."""
    seen, out = set(), []
    meta = {"pages": 0, "total": None, "total_pages": None, "limit": None, "stopped": None}
    last = min(pages or MAX_PAGES, MAX_PAGES)
    page = 0
    while page < last:
        page += 1
        status, payload = reader.get_json(LIST_URL % (page, PAGE_SIZE))
        meta["pages"] = page
        if status != 200 or payload is None:
            meta["stopped"] = "page %d answered %s" % (page, status)
            break
        pg = payload.get("pagination") or {}
        if meta["total"] is None:
            meta.update(total=pg.get("total"), total_pages=pg.get("totalPages"), limit=pg.get("limit"))
            if isinstance(pg.get("totalPages"), int):
                last = min(last, pg["totalPages"])
        for it in list_items(payload):
            if it.get("id") not in seen:
                seen.add(it.get("id"))
                out.append(it)
        if page % 25 == 0:
            log("list page %d of %s: %d outlines" % (page, meta["total_pages"], len(out)), flush=True)
        if pg.get("isLastPage"):
            meta["stopped"] = "page %d is the last" % page
            break
    return out, meta


# ── Filing ───────────────────────────────────────────────────────────────────────────────────────────────────────
def summarize(rows: list[dict]) -> dict:
    conf, flags, colleges = {}, {}, {}
    for r in rows:
        conf[str(r.get("confidence"))] = conf.get(str(r.get("confidence")), 0) + 1
        for f in r.get("flags") or []:
            flags[f] = flags.get(f, 0) + 1
        colleges[r.get("college") or "none"] = colleges.get(r.get("college") or "none", 0) + 1
    control = {}
    for r in rows:
        for f in ("control_number_absent", "control_number_unknown"):
            if f in (r.get("flags") or []):
                c = control.setdefault(r.get("college") or "none", {"absent": 0, "unknown": 0})
                c[f.rsplit("_", 1)[1]] += 1
    return {"read": len(rows), "with_slos": sum(1 for r in rows if r.get("outcomes")),
            "control_number_absent_unknown": control,
            "with_objectives": sum(1 for r in rows if r.get("objectives")),
            "hard_stops": sum(1 for r in rows if r.get("why_none")), "confidence": conf, "flags": flags,
            "colleges": colleges}


def head_of(run: str, reader: JsonReader, meta: dict, listed: int) -> dict:
    return {"run": run, "road": "laccd_elumen_public", "host": API, "system": "elumen", "source_kind": "course_outline",
            "slugs": SLUGS, "wanted": listed, "collects": ["slo", "objective"], "objectives_printed": True,
            "user_agent": reader.ua, "user_agent_note": reader.ua_note, "list": meta,
            # r-slo-gates-to-bars-restart-nightly-sam-2026-11-28: no hard gates and no self-recall gate on this road.
            "rows_recall": "bypassed (Sam, 2026-11-28, r-slo-gates-to-bars-restart-nightly-sam-2026-11-28)",
            "kept_fields": list(KEPT) + ["outcomes", "objectives", "report"]}


def split_rows(rows: list[dict], cap: int = FILE_CAP) -> list[list[dict]]:
    size = len(json.dumps(rows, ensure_ascii=False, indent=1).encode())
    n = max(1, math.ceil(size / cap))
    return [rows[i::n] for i in range(n)]


def write(path: str, obj: dict):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(obj, f, indent=1, ensure_ascii=False)
        f.write("\n")


def now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def file_read(run: str, rows: list[dict], head: dict, folder: str) -> list[str]:
    parts = split_rows(rows)
    paths = []
    for i, part in enumerate(parts, 1):
        path = os.path.join(folder, "read_%s_p%dof%d.json" % (run, i, len(parts)))
        write(path, {**head, "part": i, "of": len(parts), "slice": len(part), "at": now(), "complete": True,
                     "summary": summarize(part), "rows": part})
        paths.append(path)
    return paths


def build_rows(items: list[dict], colleges: dict, active: dict, coci: dict) -> list[dict]:
    rows = []
    for it, versions in newest_versions(items, colleges, coci):
        r = row_of(it, colleges, active, coci)
        r["versions"] = versions
        rows.append(r)
    rows.sort(key=lambda r: (r.get("college") or "~", r.get("code") or "", r.get("course_id") or 0))
    return rows


def laccd_main(a, run: str) -> int:
    reader = JsonReader(a.delay)
    colleges = district_colleges()
    active = active_courses([c["slug"] for c in colleges.values()])
    coci = coci_reference()
    print("COCI: %d control numbers; active-program courses %s" % (len(coci["ctrl_college"]), {
        c["slug"]: len((coci["slugs"].get(c["slug"]) or {}).get("controls") or {}) for c in colleges.values()}),
          flush=True)
    items, meta = page_list(reader, pages=math.ceil(a.trial / PAGE_SIZE) if a.trial else None)
    print("list: %d outlines; %s; user agent %s (%s)" % (len(items), json.dumps(meta), reader.ua, reader.ua_note),
          flush=True)
    if not items:
        return 1
    if a.trial:
        picks = items[:a.trial]
        out_dir = os.path.join(OUT_DIR, "laccd_trial_%s" % run)
        for it in picks:
            info = full_info(it) or {}
            # Key names only, never their values: the whitelist decides what is filed.
            write(os.path.join(out_dir, "outline_%s.json" % it.get("id")),
                  {"item_keys": sorted(it), "outline_keys": sorted(info),
                   "row": row_of(it, colleges, active, coci)})
        write(os.path.join(out_dir, "index.json"),
              {"run": run, "at": now(), "user_agent": reader.ua, "user_agent_note": reader.ua_note, "list": meta,
               "filed": [it.get("id") for it in picks]})
        print("trial filed %d under %s" % (len(picks), os.path.relpath(out_dir, os.path.dirname(HERE))))
        return 0
    rows = build_rows(items, colleges, active, coci)
    paths = file_read(run, rows, head_of(run, reader, meta, len(items)), os.path.join(OUT_DIR, HOST_DIR))
    print(json.dumps(summarize(rows), indent=1))
    for p in paths:
        print("wrote", os.path.relpath(p, os.path.dirname(HERE)))
    return 0


# ══ Road 2: the eLumen public view, through its guest sign-in ════════════════════════════════════════════════════
# Sam, 2026-11-29 (cpl_memory r-elumen-guest-access-as-delegate-sam-2026-11-29): "go ahead and use the guest access as
# my delegate. this is not a random or commercial use data scraping thing." The public view of each eLumen college
# signs in as the built-in guest; this road does the same, one tenant at a time, at least a second between calls.
#
#   POST /api/authenticate                         {"username": "anonymous", ...} -> {"id_token": ...}
#   GET  /program/api/departments                  X-Elumen-Tenant, Authorization: Bearer
#   GET  /curriculum/api/courses/v2?department=<orgEntityId>&latest=true
#   GET  /curriculum/api/courses/v2/<uuid>         the course as plain JSON: controlNumber, code, name, description,
#                                                  csloList[], courseObjectiveList[], profileList, ... authorList
#
# The token lives in memory only (GuestReader._token): never written to a file, a log or a commit, and never in a
# filed row (tests/laccd_elumen_read_test.py). A 401 signs in again once. A tenant whose sign-in or departments call
# fails is recorded and skipped, never retried in a loop.
#
# These are outline-of-record reads (source_kind course_outline, source_system elumen_public_view), distinct from
# the catalog-printed eLumen SLOs already loaded (source_kind catalog, source_system elumen). The load is insert-only,
# so a course read both ways keeps both rows, each with its provenance; every reader takes the newest read per
# college, course and kind by its date, never by the run number's size (kb/_outcome_read_order.py: loaded_at, the run
# breaking a tie), so the outline of record wins when it loads after the catalog row.
GUEST_API_HOST = "api-prod.elumenapp.com"
GUEST_API = "https://" + GUEST_API_HOST
GUEST_PATHS = ("/api/authenticate", "/program/api/departments", "/curriculum/api/courses/v2", "/robots.txt")
# The public view's built-in guest credential (the eLumen front end ships it; the conductor, 2026-11-29).
GUEST_LOGIN = {"username": "anonymous", "password": "anonymous-enclave", "rememberMe": False, "email": "",
               "lastname": "", "firstname": ""}
GUEST_DELAY_MS = 1200
SYSTEM_GUEST = "elumen_public_view"
# Each tenant, the college's program records folder. The eight answered live on 2026-11-29 first, the rest after.
# westvalley is the West Valley-Mission district's tenant: a course whose control number COCI files under Mission
# College files there (route(), flag tenant_college_differs), the rest under West Valley College.
GUEST_TENANTS = {"bakersfield": "bakersfield", "westvalley": "west_valley", "deanza": "de_anza",
                 "marin": "college_of_marin", "solano": "solano_community", "avc": "antelope_valley",
                 "porterville": "porterville", "westhillslemoore": "lemoore", "cerritos": "cerritos",
                 "mendocino": "mendocino", "barstow": "barstow_community", "wcc": "woodland_community",
                 "westhillscoalinga": "coalinga", "compton": "compton", "glendale": "glendale_community",
                 "mccd": "merced", "calbright": "calbright_credit",
                 # Santiago Canyon (S776n, 2026-12-06): the census names its own eLumen site; the sac.curriqunet.com index
                 # holds Santa Ana's courses (hunt-courses-santiago-canyon-outline-host).
                 "sccollege": "santiago_canyon",
                 # Palo Verde (S880, 2026-12-27): Sam found its public page, pvc.elumenapp.com/public/?orgEntityId=13, on
                 # 2026-12-08; its accreditation page lists outcomes under older codes only.
                 "pvc": "palo_verde",
                 "yc": "yuba", "canyons": "college_of_the_canyons",
                 # The seven whose catalogs print SLOs and no objectives (S881, 2026-12-31, the objectives and SLOs push,
                 # r-objectives-and-slos-next-collect-push-sam-2026-12-31): their loaded SLOs came from the catalog pages of
                 # the same tenants (kb/course_outcomes/<tenant>). The outline in the public view holds both lists.
                 "cabrillo": "cabrillo", "dvc": "diablo_valley", "mjc": "modesto_junior", "mission": "mission",
                 "lmc": "los_medanos", "ltcc": "lake_tahoe_community", "gocolumbia": "columbia",
                 # Four more with SLOs on file and few objectives (S881, 2026-12-31, the same ruling). The first three have
                 # their catalog pages filed from these tenants. Cerro Coso's address is on CSU San Bernardino's list of
                 # course outline sites (docs/reference/data_sources.md), and its trial confirms it.
                 "ccc": "contra_costa", "siskiyous": "college_of_the_siskiyous", "redwoods": "college_of_the_redwoods",
                 "cerrocoso": "cerro_coso_community"}
GUEST_KEPT = ("course_id", "control_number", "tenant", "code_printed", "title", "units", "units_max",
              "credit_status", "start_term", "end_term", "description")


class GuestReader:
    """The guest road's manners: robots.txt first, at least GUEST_DELAY_MS between calls, the short user agent, one
    tenant at a time, and the token in memory only."""

    def __init__(self, delay_ms: int = GUEST_DELAY_MS, opener=None, sleep=time.sleep):
        self.delay = max(delay_ms, 1000) / 1000.0
        self.open, self.sleep = opener or self._urlopen, sleep
        self.ua, self.tenant, self._token, self.calls, self.robots = UA_SHORT, None, None, 0, None

    @staticmethod
    def _urlopen(url: str, headers: dict, body: bytes | None = None, timeout: int = 90):
        req = urllib.request.Request(url, data=body, headers=headers, method="POST" if body is not None else "GET")
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, r.read()
        except urllib.error.HTTPError as e:
            return e.code, e.read() or b""

    @staticmethod
    def _guard(url: str):
        p = urllib.parse.urlparse(url)
        if p.netloc.lower() != GUEST_API_HOST or not p.path.startswith(GUEST_PATHS):
            raise SystemExit("refused: %s is not one of the public view's calls" % url)

    def _call(self, path: str, body: dict | None = None) -> tuple[int | None, bytes]:
        url = GUEST_API + path
        self._guard(url)
        if self.robots is None:
            try:
                st, txt = self.open(GUEST_API + "/robots.txt", {"User-Agent": self.ua})
                self.robots = txt.decode("utf-8", "replace") if st == 200 else ""
            except Exception:
                self.robots = ""
        if not census.robots_allows(self.robots or None, url):
            return None, b"robots.txt disallows"
        headers = {"User-Agent": self.ua, "Accept": "application/json"}
        if body is not None:
            headers["Content-Type"] = "application/json"
        if self._token and body is None:
            headers.update({"Authorization": "Bearer " + self._token, "X-Elumen-Tenant": self.tenant})
        self.sleep(self.delay)
        self.calls += 1
        try:
            return self.open(url, headers, json.dumps(body).encode() if body is not None else None)
        except Exception as exc:
            return None, str(exc).encode()[:200]

    def sign_in(self, tenant_host: str) -> bool:
        self.tenant, self._token = tenant_host, None
        status, body = self._call("/api/authenticate", {**GUEST_LOGIN, "tenantId": tenant_host})
        try:
            self._token = json.loads(body.decode("utf-8")).get("id_token") if status == 200 else None
        except (ValueError, AttributeError):
            self._token = None
        return bool(self._token)

    def get_json(self, path: str):
        status, body = self._call(path)
        if status == 401 and self.tenant and self.sign_in(self.tenant):
            status, body = self._call(path)
        try:
            return status, (json.loads(body.decode("utf-8")) if status == 200 else None)
        except ValueError:
            return status, None

    def forget(self):
        self._token = None


def _term(v) -> str | None:
    if isinstance(v, dict):
        v = v.get("name") or v.get("termName") or v.get("code")
    return clean(v) or None


def guest_units(course: dict) -> tuple:
    profs = course.get("profileList")
    profs = [p for p in (profs if isinstance(profs, list) else [profs] if isinstance(profs, dict) else [])
             if isinstance(p, dict)]
    pick = (next((p for p in profs if p.get("isSelected")), None) or next((p for p in profs if p.get("isDefault")), None)
            or (profs[0] if profs else {}))
    lo = next((pick[k] for k in ("minimumCredit", "minUnits", "minimumUnits", "credit", "units") if k in pick), None)
    hi = next((pick[k] for k in ("maximumCredit", "maxUnits", "maximumUnits") if k in pick), lo)
    return lo, hi


def guest_slos(course: dict) -> list[str]:
    out = []
    for o in course.get("csloList") or []:
        t = clean(o.get("name") if isinstance(o, dict) else o)
        if t and LETTER.search(t):
            out.append(t)
    return out


# Merced's guest view (S836n, 2026-12-18; trial of 60 courses, hunt-courses-elumen-guest-merced). Two things its
# objective list does that the page a person reads does not. (1) An entry that only points at an SLO and says nothing:
# ACTG-04A files "A. SLO A", "B. SLO B" and "C. SLO C" beside A1 to A7, B1 to B9, C1 and C2 (1 course of 60). It is
# left out and the row carries SLO_POINTER_FLAG, so the drop is counted. (2) Entries stored out of their printed
# order: ACTG-04A's run C, A, A1, B7, A4 by seq (4 courses of 60). When every entry carries a printed label (a letter,
# then an optional number, then a period), the list takes the label's order; a list with any unlabeled entry keeps
# eLumen's order.
SLO_POINTER = re.compile(r"^[A-Z]\.\s*SLO\s+[A-Z]\.?$")
SLO_POINTER_FLAG = "objective_slo_pointer_dropped"
PRINTED_LABEL = re.compile(r"^([A-Z])(\d*)\.\s")


def guest_objectives(course: dict, dropped: list | None = None) -> list[str]:
    ents = [e for e in course.get("courseObjectiveList") or [] if isinstance(e, dict)]
    ents.sort(key=lambda e: e.get("seq") if isinstance(e.get("seq"), (int, float)) else 10 ** 6)
    out = []
    for t in (clean(e.get("name")) for e in ents):
        if not t or not LETTER.search(t):
            continue
        if SLO_POINTER.match(t):
            if dropped is not None:
                dropped.append(t)
            continue
        out.append(t)
    labels = [PRINTED_LABEL.match(t) for t in out]
    if out and all(labels):
        order = sorted(range(len(out)), key=lambda i: (labels[i].group(1), int(labels[i].group(2) or 0), i))
        out = [out[i] for i in order]
    return out


def guest_row_of(course: dict, tenant: str, college: dict, active: dict, coci: dict, url: str) -> dict:
    """The one row a course files (whitelist GUEST_KEPT, then the outcomes). Every course is kept."""
    code = clean(course.get("code")) or None
    lo, hi = guest_units(course)
    ident = {"course_id": course.get("uuid") or course.get("id"), "control_number": clean(course.get("controlNumber"))
             or None, "tenant": tenant, "code_printed": code, "title": clean(course.get("name")) or None,
             "units": lo, "units_max": hi, "credit_status": _term(course.get("creditStatus")),
             "start_term": _term(course.get("startTerm")), "end_term": _term(course.get("endTerm")),
             "description": clean(course.get("description")) or None}
    pointers: list = []
    slos, objs = guest_slos(course), guest_objectives(course, pointers)
    row = {**ident, "code": code, "report": url, "status": 200, "source_kind": "course_outline",
           "heading": "Student Learning Outcomes" if slos else None, "lead": None, "outcomes": slos,
           "shape": ("list" if len(slos) > 1 else "paragraph") if slos else "none",
           "fingerprint": fingerprint(slos) if slos else None, "maps_to": None,
           "objectives": objs, "objectives_heading": "Course Objectives" if objs else None, "objectives_lead": None,
           "objectives_fingerprint": fingerprint(objs) if objs else None}
    row = settle_lists(row)
    slos, objs = row["outcomes"], row["objectives"]
    flags = [f for f, gone in (("missing_slos", not slos), ("missing_objectives", not objs),
                               (SLO_POINTER_FLAG, bool(pointers))) if gone]
    why = None
    if not course:
        why = "empty record"
    elif not code:
        why = "wrong document: no course code"
    elif not slos and not objs:
        why = "the outline prints no SLOs and no objectives"
    college, m, routed = scored(code, ident["title"], ident["control_number"], college, active, coci)
    row.update(code=m["record_code"] or code, named_by=[college["slug"]], college=college["college"],
               college_id=college["college_id"], match=m["match"], coci_title=m["coci_title"],
               confidence=0 if why else m["confidence"], flags=flags + routed + m["flags"], why_none=why)
    return row


# What a trial says of the fields the reader does not keep (S881). The first outlines of Diablo Valley and Los Medanos
# filled no courseObjectiveList, and that alone does not say whether the college prints its objectives in another field.
# A record names staff (authorList, stepTemplateList), so a trial files field names and counts: which fields hold
# something, in how many records, and where a line of one is an objectives heading. A heading is a line made only of
# HEADING_WORDS, "objective" among them; any other line that says "objective" is counted by its field and never quoted.
HEADING_WORDS = frozenset(("a able and at be behavioral by class completion content course end following for general in "
                           "instructional lab laboratory learning lecture list major measurable objective objectives of on "
                           "or outcome outcomes performance program specific statement statements student students successful "
                           "successfully the this to topics topical unit upon will with").split())
FIELD_NAME = re.compile(r"^[A-Za-z][A-Za-z0-9_]{0,39}$")
LINE_END = re.compile(r"<[^>]*>|[\r\n]+")


def objective_lines(value, at: str = "", beside=()):
    """(field path, heading or None, the names beside it) for each line of a record's field that says "objective"."""
    if isinstance(value, dict):
        names = tuple(sorted(k for k in value if FIELD_NAME.match(str(k))))
        for k, v in value.items():
            name = k if FIELD_NAME.match(str(k)) else "*"
            yield from objective_lines(v, "%s.%s" % (at, name) if at else name, names)
    elif isinstance(value, list):
        for v in value:
            yield from objective_lines(v, at + "[]", beside)
    elif isinstance(value, str) and "objective" in value.lower():
        for line in LINE_END.split(html.unescape(value)):
            words = re.findall(r"[a-z']+", line.lower())
            if any(w.startswith("objective") for w in words):
                heading = len(words) <= 12 and set(words) <= HEADING_WORDS and not re.search(r"\d", line)
                yield at, " ".join(line.split()) if heading else None, beside


def fields_seen(courses: list) -> dict:
    """What a trial's records hold, by field name (see HEADING_WORDS): "filled", each field that holds something and in
    how many records; "objective_lines", where a line says "objective", with the heading when it is one."""
    filled, lines = {}, {}
    for course, _ in courses:
        for k, v in course.items():
            if FIELD_NAME.match(str(k)) and v not in (None, "", [], {}, False):
                filled[k] = filled.get(k, 0) + 1
        for at, heading, beside in set(objective_lines(course)):
            lines.setdefault((at, heading or "", beside), []).append(1)
    return {"filled": dict(sorted(filled.items())),
            "objective_lines": [{"at": at, "heading": heading or None, "beside": list(beside), "records": len(n)}
                                for (at, heading, beside), n in sorted(lines.items())]}


def guest_colleges(tenants, crosswalk_path: str | None = None) -> dict[str, dict]:
    path = crosswalk_path or os.path.join(identity.DIR, identity.latest_crosswalk_date(), "crosswalk.json")
    by_name = {c["college_name"]: c for c in json.load(open(path))["colleges"]}
    out = {}
    for t in tenants:
        slug = GUEST_TENANTS[t]
        name = record_college(slug)
        out[t] = {"slug": slug, "college": name, "college_id": (by_name.get(name) or {}).get("college_id")}
    return out


def guest_tenant_courses(reader: GuestReader, tenant: str, limit: int | None = None, log=print,
                         skip=None, per_department: int | None = None) -> tuple[list, dict]:
    """Each live course of one tenant, read whole: (course, url) pairs, and what the walk met. skip, when given, is a
    function of a listed course that names why it is not read whole (None: read it); each skip is counted by its
    reason in meta["skipped"], so a new-only read prints what it left (guest_new_only_skip). per_department: the most
    courses a trial opens in one department, so it samples the college and not its first subject (S881: Diablo Valley's
    first three courses were three noncredit courses of one subject)."""
    host = tenant + ".elumenapp.com"
    meta = {"tenant": tenant, "signed_in": False, "departments": 0, "listed": 0, "deactivated": 0, "read": 0,
            "unread": 0, "stopped": None}
    if skip:
        meta["skipped"] = {}
    if not reader.sign_in(host):
        meta["stopped"] = "sign-in failed"
        return [], meta
    meta["signed_in"] = True
    status, deps = reader.get_json("/program/api/departments")
    if status != 200 or not isinstance(deps, list):
        meta["stopped"] = "departments answered %s" % status
        reader.forget()
        return [], meta
    meta["departments"] = len(deps)
    seen, out = set(), []
    for d in deps:
        if limit and len(out) >= limit:
            break
        oid = d.get("orgEntityId") if isinstance(d, dict) else None
        if oid is None:
            continue
        st, listed = reader.get_json("/curriculum/api/courses/v2?department=%s&latest=true"
                                     % urllib.parse.quote(str(oid), safe=""))
        opened = 0
        for c in listed if isinstance(listed, list) else []:
            if per_department and opened >= per_department:
                break
            if not isinstance(c, dict) or not c.get("uuid") or c["uuid"] in seen:
                continue
            seen.add(c["uuid"])
            meta["listed"] += 1
            if c.get("deactivated"):
                meta["deactivated"] += 1
                continue
            if limit and len(out) >= limit:
                break
            why = skip(c) if skip else None
            if why:
                meta["skipped"][why] = meta["skipped"].get(why, 0) + 1
                continue
            path = "/curriculum/api/courses/v2/%s" % urllib.parse.quote(str(c["uuid"]), safe="")
            opened += 1
            st2, course = reader.get_json(path)
            url = GUEST_API + path + "?tenant=" + host
            if st2 == 200 and isinstance(course, dict):
                out.append((course, url))
                meta["read"] += 1
            else:
                meta["unread"] += 1
            if (meta["read"] + meta["unread"]) % 100 == 0:
                log("%s: %d read" % (tenant, meta["read"]), flush=True)
    reader.forget()
    return out, meta


# ── The new-only reread (S856, handoff 856 item 5) ──────────────────────────────────────────────────────────────
# A college the guest road loaded gets no catalog reread (#5230: its catalog prints no SLOs, and its SLOs are filed
# under elumen_<tenant>), and a full guest read asks for the whole tenant again (De Anza 1,786 courses against a gap
# of 60). --new-only lists the tenant as a full read does, which costs one call a department, and reads a course whole
# only when the loaded program records or its Active programs name it and no complete filed guest read holds SLOs for it
# (hunt-courses-guest-loaded-colleges-have-no-new-only-reread-s855).
SKIP_HELD = "a complete filed guest read holds SLOs for it"
SKIP_NOT_WANTED = "neither the loaded program records nor its Active programs name it"


def guest_keys(code: str | None, slug: str) -> set[str]:
    """The join keys a printed or record code reads as at one college: join_key, the campus-letter key (De Anza's
    "ACCT D105." reads ACCT|105) and norm_code, each prefixed so the three never collide."""
    out = {"j:" + k for k in (join_key(code), campus_key(code, slug)) if k}
    n = norm_code(code or "")
    return out | ({"n:" + n} if n else set())


def printed_key(code: str | None) -> str | None:
    """A code as the tenant prints it, upper case with every separator dropped ("APPR B60-11" reads APPRB6011): the
    held test compares the tenant's own spelling with itself, never a folded key, so two courses never share one
    (join_key reads APPR B60-1 and B67-1 alike, norm_code every APPR B60-x; the second reader on S856's PR)."""
    k = re.sub(r"[^A-Z0-9]", "", (code or "").upper())
    return k or None


def held_keys(course: dict) -> set[str]:
    """The keys a listed or filed course is held by: its version id and its printed code."""
    out = set()
    uid = course.get("uuid") or course.get("course_id")
    if uid:
        out.add("u:" + str(uid))
    pk = printed_key(course.get("code_printed") if "code_printed" in course else course.get("code"))
    if pk:
        out.add("p:" + pk)
    return out


def guest_filed_with_outcomes(folder: str, slug: str = "") -> dict[str, str]:
    """held_keys -> the run that read it, for each course a complete filed guest read under folder printed SLOs for,
    by its version id and its printed code (never the record code the join gave it: Marin's COUR 168B was filed under
    COUR 168A). A slice not filed complete counts for nothing, and a course a read answered with no SLOs is asked
    again."""
    out: dict[str, str] = {}
    for path in sorted(glob.glob(os.path.join(folder, "read_*_p*of*.json"))):
        d = json.load(open(path))
        if not d.get("complete"):
            continue
        for r in d.get("rows") or []:
            if r.get("status") == 200 and r.get("outcomes"):
                for k in held_keys(r):
                    out.setdefault(k, str(d.get("run")))
    return out


def guest_filed_controls(folder: str) -> dict[str, str]:
    """printed_key -> the control number a filed guest read recorded for that printed code (any slice): the listing
    carries no control number, so a course read before is matched to its program by the one its outline printed."""
    out: dict[str, str] = {}
    for path in sorted(glob.glob(os.path.join(folder, "read_*_p*of*.json"))):
        for r in json.load(open(path)).get("rows") or []:
            pk, ctrl = printed_key(r.get("code_printed")), clean(r.get("control_number")).upper()
            if pk and ctrl:
                out.setdefault(pk, ctrl)
    return out


def guest_wanted_keys(active_slug: dict, slug: str, program_keys=()) -> set[str]:
    """guest_keys of every course the college's loaded program records name, and the join key of every course on its
    Active programs in the COCI program file (coci_reference's program_keys)."""
    out = {"j:" + k for k in program_keys}
    for code in set(active_slug.get("by_key", {}).values()) | set(active_slug.get("by_norm", {}).values()):
        out |= guest_keys(code, slug)
    return out


def guest_new_only_skip(held: dict, wanted: set, slug: str, controls=(), filed_controls=None):
    """The skip guest_tenant_courses takes on a new-only read: a listed course that neither its code (wanted, from
    guest_wanted_keys) nor its control number (the listing's own, else the one a filed read recorded for its printed
    code) puts on the college's records or Active programs is left; then one a filed read holds SLOs for, by its
    version id or printed code; the rest are read whole. A common-numbered course (Marin's BIOL C1001, COCI BIOL110)
    is wanted by its control number."""
    held_set, controls, filed_controls = set(held), set(controls), filed_controls or {}

    def skip(c: dict):
        code = clean(c.get("code")) or None
        ctrl = clean(c.get("controlNumber")).upper() or filed_controls.get(printed_key(code) or "")
        if not (guest_keys(code, slug) & wanted or (ctrl and ctrl in controls)):
            return SKIP_NOT_WANTED
        if held_keys(c) & held_set:
            return SKIP_HELD
        return None
    return skip


TERM_ORDER = {"winter": 0, "spring": 1, "summer": 2, "fall": 3}


def guest_version_order(course: dict) -> tuple:
    """The newer of two versions sorts later: publishDate, then the committee and review approval dates, then the
    start term ("Fall 2024" after "Summer 2024")."""
    term = _term(course.get("startTerm")) or ""
    m = re.search(r"(winter|spring|summer|fall)\D*(\d{4})", term.lower())
    t = (int(m.group(2)), TERM_ORDER[m.group(1)]) if m else (0, 0)
    return (str(course.get("publishDate") or ""), str(course.get("committeeApprovalDate") or ""),
            str(course.get("reviewApprovalDate") or ""), t)


def versions_key(course: dict, college: dict, coci: dict) -> str:
    """What the versions of one course share: the control number the state's lists give this course, which outlives a new
    number (MATH 110, then STAT C1000); else the number with the printed code, so a number that is another course's, or no
    course's, folds nothing but outlines of one code; else the code alone. Forty-five outlines of Cerritos College print
    twelve Ys where the number belongs, and the read had kept one of them, CA 181's (S881)."""
    number, own = clean(course.get("controlNumber")).upper(), join_key(course.get("code")) or str(course.get("uuid"))
    if not number:
        return own
    courses = coci.get("courses")
    known = number in (coci.get("named") or {}) or (courses is not None and number in courses.get(college["slug"]))
    same = known and not neighbors_number(course.get("code"), clean(course.get("name")), number, college, coci)
    return number if same else "%s %s" % (number, own)


def guest_rows(courses: list, tenant: str, college: dict, active: dict, coci: dict) -> list[dict]:
    """One row per course (versions_key): the newest version (guest_version_order), the others counted in versions."""
    groups: dict[str, list] = {}
    for course, url in courses:
        groups.setdefault(versions_key(course, college, coci), []).append((course, url))
    rows = []
    for g in groups.values():
        course, url = max(g, key=lambda cu: guest_version_order(cu[0]))
        r = guest_row_of(course, tenant, college, active, coci, url)
        r["versions"] = len(g)
        rows.append(r)
    rows.sort(key=lambda r: (r.get("code") or "", str(r.get("course_id"))))
    return rows


# The flags scoring sets, so a settle replaces them and keeps the outline's own (missing_slos and its kind).
SCORING_FLAGS = {"tenant_college_differs", "coci_control_elsewhere", "control_other_college", "control_other_course",
                 "control_number_absent",
                 "control_number_unknown", "campus_prefix_dropped", "code_norm_only", "no_code_match", "title_unchecked",
                 "title_differs", "outside_active_programs"}


def settle_guest(rows: list[dict], colleges: dict, active: dict, coci: dict) -> dict:
    """Scores filed guest rows again by today's rules, in place, with no reread; an outline's own words never change.
    Returns {(old match, old confidence, new match, new confidence): rows} for the rows that moved."""
    moved: dict = {}
    for row in rows:
        college, m, routed = scored(row["code_printed"], row["title"], row["control_number"], colleges[row["tenant"]],
                                    active, coci)
        new = {"code": m["record_code"] or row["code_printed"], "named_by": [college["slug"]],
               "college": college["college"], "college_id": college["college_id"], "match": m["match"],
               "coci_title": m["coci_title"], "confidence": 0 if row.get("why_none") else m["confidence"],
               "flags": [f for f in row["flags"] if f not in SCORING_FLAGS] + routed + m["flags"]}
        if any(row.get(k) != v for k, v in new.items()):
            key = (row["match"], row["confidence"], new["match"], new["confidence"])
            moved[key] = moved.get(key, 0) + 1
            row.update(new)
    return moved


def guest_head(run: str, tenant: str, slug: str, meta: dict) -> dict:
    return {"run": run, "road": "elumen_guest", "host": GUEST_API + " (tenant %s.elumenapp.com)" % tenant,
            "system": SYSTEM_GUEST, "source_kind": "course_outline", "slugs": slug, "wanted": meta.get("listed"),
            "collects": ["slo", "objective"], "objectives_printed": True, "user_agent": UA_SHORT, "walk": meta,
            "ruling": "r-elumen-guest-access-as-delegate-sam-2026-11-29",
            "rows_recall": "bypassed (Sam, 2026-11-28, r-slo-gates-to-bars-restart-nightly-sam-2026-11-28)",
            "kept_fields": list(GUEST_KEPT) + ["outcomes", "objectives", "report"]}


def guest_main(a, run: str) -> int:
    tenants = [t.strip() for t in (a.tenants or ",".join(GUEST_TENANTS)).split(",") if t.strip()]
    unknown = [t for t in tenants if t not in GUEST_TENANTS]
    if unknown:
        raise SystemExit("unknown tenant(s): %s" % ", ".join(unknown))
    if a.trial and len(tenants) != 1:
        raise SystemExit("a guest trial reads one tenant (--tenants bakersfield)")
    if getattr(a, "new_only", False) and a.trial:
        raise SystemExit("--new-only is a full read's mode (--full --new-only)")
    colleges = guest_colleges(tenants)
    active = active_courses([c["slug"] for c in colleges.values()])
    coci = coci_reference()
    reader = GuestReader(a.delay)
    walks = []
    for t in tenants:
        skip, new_only = None, None
        if getattr(a, "new_only", False):
            slug = colleges[t]["slug"]
            folder = os.path.join(OUT_DIR, "elumen_" + t)
            held = guest_filed_with_outcomes(folder, slug)
            if not held:
                print("%s: no complete filed guest read holds SLOs under kb/course_outcomes/elumen_%s; a new-only read "
                      "has nothing to leave out, so read it --full" % (t, t), flush=True)
                walks.append({"tenant": t, "stopped": "new-only: no filed guest read"})
                continue
            ref = coci["slugs"].get(slug) or {}
            wanted = guest_wanted_keys(active[slug], slug, ref.get("program_keys") or ())
            skip = guest_new_only_skip(held, wanted, slug, ref.get("program_controls") or (), guest_filed_controls(folder))
            new_only = {"held_keys": len(held), "wanted_keys": len(wanted),
                        "why": "a new-only read asks only for the courses the loaded program records name that no "
                               "complete filed guest read holds SLOs for"}
        courses, meta = guest_tenant_courses(reader, t, limit=a.trial or None, skip=skip, per_department=1 if a.trial else None)
        if new_only:
            new_only.update(listed=meta["listed"], asked=meta["read"] + meta["unread"], skipped=meta.get("skipped"))
            print("%s new-only: %s" % (t, json.dumps(new_only)), flush=True)
        walks.append(meta)
        print(json.dumps(meta), flush=True)
        if not courses:
            continue
        rows = guest_rows(courses, t, colleges[t], active, coci)
        if a.trial:
            out_dir = os.path.join(OUT_DIR, "elumen_trial_%s_%s" % (t, run))
            write(os.path.join(out_dir, "read.json"),
                  {**guest_head(run, t, colleges[t]["slug"], meta), "at": now(),
                   "course_keys": sorted({k for c, _ in courses for k in c}), "fields_seen": fields_seen(courses), "rows": rows})
            print("trial filed %d under %s" % (len(rows), os.path.relpath(out_dir, os.path.dirname(HERE))))
        else:
            head = guest_head(run, t, colleges[t]["slug"], meta)
            if new_only:
                head["new_only"] = new_only
            paths = file_read(run, rows, head, os.path.join(OUT_DIR, "elumen_" + t))
            print("%s: %s" % (t, json.dumps(summarize(rows))), flush=True)
            for p in paths:
                print("wrote", os.path.relpath(p, os.path.dirname(HERE)))
    # The workflow runs one tenant a job under one run number, so the file names its tenant: a later job's walk no longer
    # lands on an earlier one's (S881). A hand run of several tenants keeps them in one file.
    only = "_" + tenants[0] if len(tenants) == 1 else ""
    write(os.path.join(OUT_DIR, "elumen_walk_%s%s.json" % (run, only)), {"run": run, "at": now(), "tenants": walks})
    # A new-only read that walked the whole listing and found nothing left to ask has done its job; a walk that stopped
    # (sign-in, departments) or listed nothing failed, whatever its mode.
    return 0 if any(w.get("read") or (w.get("skipped") and w.get("signed_in") and not w.get("stopped")
                                      and w.get("listed")) for w in walks) else 1


def main(argv=None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--road", default="laccd", choices=("laccd", "guest"),
                    help="laccd: the district's public outline library; guest: the eLumen public view")
    ap.add_argument("--trial", type=int, default=0, help="N outlines (laccd) or N courses at one tenant (guest)")
    ap.add_argument("--full", action="store_true", help="every outline (laccd) or every course of --tenants (guest)")
    ap.add_argument("--tenants", default="", help="guest: comma list of tenants (default all of GUEST_TENANTS)")
    ap.add_argument("--delay", type=int, default=0, help="ms between calls (laccd 2000, guest 1200; guest never <1000)")
    ap.add_argument("--settle", nargs="+", default=[], metavar="READ",
                    help="score filed guest reads again by today's rules, in place; reads no site")
    ap.add_argument("--matrix", action="store_true", help="print the workflow's job list (JSON) and stop")
    ap.add_argument("--new-only", action="store_true",
                    help="guest --full: read whole only the courses the loaded records name that no filed read holds SLOs for")
    a = ap.parse_args(argv)
    if a.matrix:
        if a.road != "guest":
            print(json.dumps(["laccd"]))
            return 0
        want = [t.strip() for t in a.tenants.split(",") if t.strip()] or list(GUEST_TENANTS)
        unknown = [t for t in want if t not in GUEST_TENANTS]
        if unknown:
            raise SystemExit("unknown tenant(s): %s" % ", ".join(unknown))
        print(json.dumps(want))
        return 0
    if a.settle:
        coci = coci_reference()
        for path in a.settle:
            doc = json.load(open(path))
            colleges = guest_colleges(sorted({r["tenant"] for r in doc["rows"]}))
            moved = settle_guest(doc["rows"], colleges, active_courses(), coci)
            with open(path, "w") as fh:
                json.dump(doc, fh, ensure_ascii=False, indent=1)
                fh.write("\n")
            print("%s: %d rows, %d moved" % (os.path.relpath(path, os.path.dirname(HERE)), len(doc["rows"]), sum(moved.values())))
            for (m0, c0, m1, c1), n in sorted(moved.items(), key=lambda kv: -kv[1]):
                print("  %4d  %s %s -> %s %s" % (n, m0, c0, m1, c1))
        return 0
    if not a.trial and not a.full:
        ap.error("--trial N or --full")
    if a.new_only and a.road != "guest":
        ap.error("--new-only reads the guest road (--road guest)")
    run = os.environ.get("GITHUB_RUN_ID", "local")
    if a.road == "guest":
        a.delay = a.delay or GUEST_DELAY_MS
        return guest_main(a, run)
    a.delay = a.delay or int(os.environ.get("CENSUS_DELAY_MS", "2000"))
    return laccd_main(a, run)


if __name__ == "__main__":
    sys.exit(main())
