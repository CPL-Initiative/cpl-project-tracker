#!/usr/bin/env python3
"""Local subject titles, Step b of the Commons' curation order (S694).

Sam, 2026-11-20 (r-subjects-card-on-the-commons-sam-2026-11-20): "don't we need a commons card for subjects to house
the common subjects and local subject titles we'll be establishing from catalog data?" Under his delegation the same
day (d-step-b-owner-courses-bot-2026-11-20) the Courses bot drafts each local subject title from the state subject
code and the catalog's subject heading, and a curator settles the codes that disagree.

Reads (all committed):
  kb/hand_filed_catalogs/courses/index.json and each <slug>.json.gz   the printed catalogs: per row college, subject,
                                                                       sometimes subject_name, code, title.
  coci_lookup_data.js (window.CPL_COCI_LOOKUP)                         the state list: colleges, and rows of
                                                                       [college index, control number, subject, ...].
  kb/reference/subject_discipline_map.json                             local subject code -> MQ discipline.
  kb/discipline_canonical_subj4.json                                   MQ discipline -> its common SUBJ.
Writes kb/status/local_subject_titles.json: per college, each subject code the catalog prints or the state list
carries, the catalog's printed name (the draft local subject title) or null (TBA), the courses it heads on each side,
which side prints it, and the common subject code where the two maps give one. Never from a TOP code (CLAUDE.md
Rule 7). Nothing is written to any table.

Deterministic: no clock is read. A rerun on the same inputs writes the same bytes.

THE DAILY RUN (scripts/daily_build.sh, after the closest M-ID; S695). The file stores a fingerprint of what decides it:
the document less its _sources, whose state_list_built_at is the state list's own stamp and moves whenever that list is
rebuilt, whether or not a subject code moved. With --if-changed a run whose fingerprint matches the file's leaves the
file untouched; --check compares the same fingerprint.

  python3 kb/_build_local_subject_titles.py                write the file
  python3 kb/_build_local_subject_titles.py --if-changed   the daily run: write only when the content changed
  python3 kb/_build_local_subject_titles.py --check        exit 1 if the committed file is behind its inputs
"""
import glob
import gzip
import hashlib
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from subject_title_case import KEPT, SMALL, title_case  # noqa: E402
from _build_noncredit_subject_titles import MQ as NC_MQ  # noqa: E402
import subject_decisions as SD  # noqa: E402
import subject_code_history as SCH  # noqa: E402
import coci_subject_folds as CSF  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SUBJECTS = os.path.join("kb", "hand_filed_catalogs", "subjects")
CATALOGS = os.path.join("kb", "hand_filed_catalogs", "courses")
STATE = "coci_lookup_data.js"
SUBJECT_MAP = os.path.join("kb", "reference", "subject_discipline_map.json")
CANONICAL = os.path.join("kb", "discipline_canonical_subj4.json")
OUT = os.path.join("kb", "status", "local_subject_titles.json")
# A college's own list of its subject codes and their titles, where the college publishes one outside the catalog
# (Cerritos's class schedule names each code's "department"; Sam, 2026-11-22, S705,
# r-college-department-list-is-a-title-source-sam-2026-11-22). kb/reference/college_department_lists/<slug>.json.
DEPARTMENTS = os.path.join("kb", "reference", "college_department_lists")
DEPARTMENT_TITLE = "the college's department list"

COLUMNS = ["code", "printed_name", "catalog_courses", "state_courses", "side", "common", "discipline",
           "title_state", "title_source", "candidate", "address", "credit_courses", "noncredit_courses", "page_codes",
           "noncredit_plain", "noncredit_enhanced", "categories", "common_source", "decision", "noncredit_decisions",
           "renamed_to", "history", "common_confidence", "family", "generated"]
CODE_HISTORY = "the college's code history"
# A state-list subject written as its title and code, "ADAPTED PHYSICAL EDUCATION (APE)" (San Jose City College, S737):
# the label carries the title, so a code the catalog gives none takes it from the label.
STATE_LABEL = "the state list's subject label"
STATE_LABEL_RE = re.compile(r"^([A-Za-z][A-Za-z &,/'-]*[A-Za-z])\s*\(([A-Z0-9][A-Z0-9 &/.-]*)\)$")
# Why a row has no title (Sam, 2026-11-21, #3655: "an indicator (chip) in the row to indicate that the catalog read was
# either blocked, title not in catalog, or not parsed yet"). A state comes from a recorded fact; a row nothing proves
# reads not_read, because calling a title absent when the catalog was never looked at is the worse error.
TITLE_STATES = ("catalog", "person", "not_read", "blocked", "not_in_catalog")
# Where a row's common subject code came from, first that answers (kb/subject_decisions.py resolve): a person's save
# for the college's code and band, a person's statewide filing in the Local subjects List, the subject map.
COMMON_SOURCES = ("person", "family_rule", "cobi", "statewide_filing", "subject_map")
PERSON_TITLE = "a person's save"
# The state list's credit mark for a course (kb/_build_coci_lookup.py credit_char): C credit, N noncredit, E noncredit
# enhanced (Sam, 2026-11-22: "Coci has a credit, noncredit, noncredit enhanced indicator"). Noncredit and credit
# disciplines are separate in the MQs (Sam, 2026-11-21), so a row counts them apart, and N and E apart inside noncredit.
CREDIT_AT, CREDIT, ENHANCED = 6, "C", "E"
CATEGORIES = os.path.join("kb", "status", "noncredit_categories.json")
RULE = ("A catalog's subject code and the state list's are the same code when they are equal after trimming and "
        "upper-casing; nothing looser. A college is the same college when its names are equal after lower-casing and "
        "folding every run of other characters to one space (Los Angeles Trade-Technical College is Los Angeles Trade "
        "Technical College). A local subject title is the catalog's subject heading, saved in Title Case, less a parenthetical that only repeats a subject code: the name its "
        "course pages carry, else the heading filed from the catalog's index or from the lines above the subject's first "
        "course (kb/hand_filed_catalogs/subjects/). A code the catalog's index lists is in the catalog whether or not "
        "its page's courses are filed. A row with no title says why (title_state): not_read where the catalog was not "
        "read for it, blocked where the reader was refused, not_in_catalog where the catalog was read and gives it none. credit_courses and noncredit_courses count the code's courses in the state list apart, and noncredit_plain and noncredit_enhanced split the noncredit ones by the state list's N and E. categories names the COCI noncredit categories of the code's noncredit courses, most courses first (kb/status/noncredit_categories.json). The common subject code is read from the subject map (its keys: upper case, letters and "
        "digits only) and the discipline's canonical SUBJ; where either has nothing, it is blank. A person's saved decision "
        "for the college's code and band wins over the catalog's heading and the subject map, and a person's statewide "
        "filing of the code in the Local subjects List wins over the map (kb/subject_decisions.py). A noncredit decision "
        "(band nc:<category>) touches the code's noncredit courses in that category only: noncredit_decisions lists "
        "each with whether the code still holds courses there, and a code whose courses are all noncredit takes its "
        "title from its dominant category's decision (another category's stands, marked moved) and its common code "
        "from the dominant category's decision. A TOP code is never read.")


def code_key(s):
    return str(s or "").strip().upper()


def college_key(s):
    return re.sub(r"[^a-z0-9]+", " ", str(s or "").lower()).strip()


def map_key(s):
    return re.sub(r"[^A-Z0-9]", "", code_key(s))


def without_code(name, codes):
    """A heading less the parenthetical that repeats a subject code: "Biology (BIOLOGY)" is Biology, "History
    (HIST/HISTORY)" is History, "English (CCN) (ENGL)" is English (S700). A parenthetical that is not a code of the
    college stays ("Basic Skills (Noncredit)"). A heading that was only its code is no heading: None."""
    if not name:
        return name

    def drop(m):
        parts = [map_key(p) for p in re.split(r"[/,]", m.group(1))]
        return " " if parts and all(p and (p in codes or p == "CCN") for p in parts) else m.group(0)

    out = re.sub(r"\s+", " ", re.sub(r"\(([^()]*)\)", drop, name)).strip(" ,-–")
    return out or None


def read_json(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return json.load(f)


def read_subjects(root, slug):
    """A college's filed subject headings (kb/_file_subject_headings.py), keyed by code; {} where none is filed."""
    path = os.path.join(root, SUBJECTS, slug + ".json")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    by = {}
    for r in d.get("rows") or []:
        by.setdefault(code_key(r.get("code")), r)
    return {"by": by, "index": any(r.get("rule") == "index" for r in d.get("rows") or []),
            "blocked": {code_key(c) for c in d.get("blocked") or []}}


def headings_only(root, index):
    """The colleges whose subject headings are filed (kb/hand_filed_catalogs/subjects/) with no printed course list here
    (S730, Sam, 2026-11-25: the title hunt files a catalog's subject index straight into the record). Each is listed by its
    headings alone, so its codes take their titles from the catalog's own index without a full course read."""
    have = {c["slug"] for c in index.get("colleges") or []}
    out = []
    for path in sorted(glob.glob(os.path.join(root, SUBJECTS, "*.json"))):
        slug = os.path.basename(path)[:-5]
        if slug in have:
            continue
        with open(path, encoding="utf-8") as f:
            d = json.load(f)
        if not d.get("college") or not any(r.get("heading") for r in d.get("rows") or []):
            continue
        out.append({"slug": slug, "college": d["college"], "catalog_year": d.get("catalog_year"),
                    "read_at": d.get("read_at"), "file": None, "headings_only": True})
    return out


def read_departments(root, slug):
    """A college's department list, keyed by code; None where none is filed."""
    path = os.path.join(root, DEPARTMENTS, slug + ".json")
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as f:
        d = json.load(f)
    return {code_key(k): v for k, v in (d.get("codes") or {}).items() if v}


def read_state(root):
    src = open(os.path.join(root, STATE), encoding="utf-8").read()
    j = json.loads(src[src.index("{"):src.rindex("}") + 1])
    return j


# ── The generated title (Sam's standing rule, approved with Subjects job 6, Dec 3, 2026, 12:36 PM PT: "give any code
# without a printed heading a generated title on the fly, chipped generated, so those codes never reach the to-check
# queue"). A code with no printed heading, no person's title and no Not a subject takes a generated title in the column
# `generated` ({title, from, why, confidence}); title_source reads GENERATED, printed_name stays null (the catalog
# printed nothing) and title_state keeps the reason it has none. A printed heading or a person's save always wins.
# The title follows, first that answers:
#   derived          the recommender's top title at STANDS (80) or more: the title the Subjects page already let stand;
#   college_pattern  the college's own pattern for a code family, learned from its titled codes (Canyons NC.ART is Art,
#                    so NC.BUS is Business; Santiago Canyon's HS codes read "High School Subjects - <subject>");
#   code_pattern     a family mark the college shows no pattern for, in the plain words for the mark (HS: Adult High
#                    School <subject>; NC or N first: Noncredit <subject>; NC, /N, CE, N or L last: <subject> (Noncredit),
#                    or the college's own noncredit ending where its noncredit titles carry one);
#   recommendation   the recommender's top title below 80;
#   letters          the code's letters run through a title other colleges print, each word starting on the next letter
#                    (HUMREL: Human Relations), most colleges first;
#   discipline       the common subject code's discipline, else the dominant COCI noncredit category;
#   code             the code itself, in Title Case.
# Never from a TOP code, an M-ID or a course title. The recommendations file is read as it was committed: the recommender
# reads printed_name only, so a generated title never feeds back into it.
GENERATED = "generated"
GENERATED_FROM = ("derived", "college_pattern", "code_pattern", "recommendation", "letters", "same_code", "discipline", "code")
STANDS = 80
REC_FILE = os.path.join("kb", "status", "local_subject_recommendations.json")
PREFIX_MARKS = ("NC.", "NC", "HS", "N")
SUFFIX_MARKS = ("/N", "NC", "CE", "N", "L", "W")
NONCREDIT_MARKS = {("p", "NC."), ("p", "NC"), ("p", "N"), ("s", "/N"), ("s", "NC"), ("s", "CE"), ("s", "N"), ("s", "L")}
DEFAULT_AFFIX = {("p", "HS"): ("p", "Adult High School "), ("s", "W"): ("s", " Workforce")}
NC_FORM = re.compile(r"(\s*[-–]\s*|\s+\(|\s+)(noncredit)\)?$", re.I)
WORD_SKIP = SMALL | {"and"}


def _fold(t):
    t = (t or "").lower().replace("&", " and ")
    return re.sub(r"[^a-z0-9]+", " ", t).strip()


def splits(code):
    """(side, mark, stem) for each family mark the code carries: NC.BUS is (p, NC., BUS), READ/N is (s, /N, READ)."""
    out = []
    for m in PREFIX_MARKS:
        stem = code[len(m):].strip(" .-/")
        if code.startswith(m) and len(map_key(stem)) >= (3 if len(m) == 1 else 2):
            out.append(("p", m, stem))
    for m in SUFFIX_MARKS:
        stem = code[:-len(m)].strip(" .-/")
        if code.endswith(m) and len(map_key(stem)) >= (3 if len(m) == 1 else 2):
            out.append(("s", m, stem))
    return out


def letters_fit(code, title, least=4):
    """The code's letters run through the title in order, each word (less the small joining words) starting on the next
    letter: HUMREL fits Human Relations, ECT fits Electronics Technology, BILING fits Bilingual, not Bilingual Education."""
    letters = re.sub(r"[^a-z]", "", code.lower())
    words = [w for w in _fold(title).split() if w not in WORD_SKIP]
    if len(letters) < least or not words:
        return False

    def go(i, j):
        if j == len(words):
            return i == len(letters)
        if i == len(letters) or words[j][0] != letters[i]:
            return False
        w, ends = words[j], []
        pos, k = 1, i + 1
        ends.append(k)
        while k < len(letters):
            p = w.find(letters[k], pos)
            if p < 0:
                break
            pos, k = p + 1, k + 1
            ends.append(k)
        return any(go(e, j + 1) for e in reversed(ends))
    return go(0, 0)


def generate_titles(root, colleges, columns):
    """Fill `generated` on every row with no title, no person's title and no Not a subject; return how many."""
    ci = {c: i for i, c in enumerate(columns)}
    recs = {}
    p = os.path.join(root, REC_FILE)
    if os.path.exists(p):
        for c in read_json(root, REC_FILE).get("colleges") or []:
            for r in c.get("rows") or []:
                t = r.get("title") or {}
                top = (t.get("candidates") or [t])[0] if t.get("title") else None
                if top and top.get("title"):
                    recs[(c["slug"], r["code"])] = top
    else:   # COBIx on #4142: the derived and recommendation tiers drop out without it, so say so
        print("warning: %s is missing, so no generated title comes from the derived or recommendation tier"
              % REC_FILE.replace(os.sep, "/"), file=sys.stderr)
    titled = lambda r: r[ci["printed_name"]] and r[ci["title_state"]] in ("catalog", "person")
    by_code, vocab, local = {}, {}, {}
    for c in colleges:
        local[c["slug"]] = {r[0]: r[ci["printed_name"]] for r in c["rows"] if titled(r)}
        for code, t in local[c["slug"]].items():
            by_code.setdefault(map_key(code), {}).setdefault(_fold(t), {}).setdefault(t, set()).add(c["slug"])
            vocab.setdefault(_fold(t), {}).setdefault(t, set()).add(c["slug"])

    def shown(groups):
        """(title, colleges) of the group most colleges print, in its most printed spelling; ties A to Z."""
        best = sorted(groups.items(), key=lambda kv: (-len(set().union(*kv[1].values())), kv[0]))[0][1]
        t = sorted(best.items(), key=lambda kv: (-len(kv[1]), kv[0]))[0][0]
        return t, len(set().union(*best.values()))

    words = sorted((shown({k: v})[0], shown({k: v})[1]) for k, v in vocab.items())

    def stem_title(slug, stem, expand=True, least=4):
        here = local[slug].get(code_key(stem))
        if here:
            return here, "the college's code %s" % code_key(stem)
        g = by_code.get(map_key(stem)) if len(map_key(stem)) >= 3 else None
        if g:
            t, n = shown(g)
            if n >= 2 or len(g) == 1:
                return t, "code %s at %d other college%s" % (code_key(stem), n, "" if n == 1 else "s")
        if expand:
            fit = sorted((w for w in words if letters_fit(stem, w[0], least)), key=lambda w: (-w[1], len(w[0].split()), w[0]))
            if fit:
                return fit[0][0], "the letters of %s run through %s, printed at %d college%s" % (
                    code_key(stem), fit[0][0], fit[0][1], "" if fit[0][1] == 1 else "s")
        return None, None

    def apply(affix, base):
        side, a = affix
        return title_case((a + base) if side == "p" else (base + a))

    n = 0
    for c in colleges:
        slug, rows = c["slug"], c["rows"]
        # The college's own pattern per family mark: each titled code with a mark whose stem has a title elsewhere.
        learned = {}
        for r in rows:
            if not titled(r):
                continue
            t = r[ci["printed_name"]]
            for side, mark, stem in splits(r[0]):
                base, _ = stem_title(slug, stem, expand=False)
                if not base:
                    continue
                if t.lower().startswith(base.lower()):
                    learned.setdefault((side, mark), {}).setdefault(("s", t[len(base):]), 0)
                    learned[(side, mark)][("s", t[len(base):])] += 1
                elif t.lower().endswith(base.lower()):
                    learned.setdefault((side, mark), {}).setdefault(("p", t[:len(t) - len(base)]), 0)
                    learned[(side, mark)][("p", t[:len(t) - len(base)])] += 1
        # A one-letter mark (READ/N's N, MATHL's L) is a pattern only where two codes show it.
        learned = {k: sorted(v.items(), key=lambda kv: (-kv[1], kv[0]))[0] for k, v in learned.items()}
        learned = {k: a for k, (a, cnt) in learned.items() if len(k[1]) > 1 or cnt >= 2}
        # The college's own noncredit ending ("English-Noncredit"), where most of its titled noncredit-only codes carry one.
        nc_titled = [r[ci["printed_name"]] for r in rows if titled(r) and r[ci["noncredit_courses"]] and not r[ci["credit_courses"]]]
        forms = {}
        for t in nc_titled:
            m = NC_FORM.search(t)
            if m and m.start() > 0:
                f = " (Noncredit)" if "(" in m.group(1) else m.group(1) + "Noncredit"
                forms[f] = forms.get(f, 0) + 1
        nc_form = None
        if forms and sum(forms.values()) >= 2 and 2 * sum(forms.values()) >= len(nc_titled):
            nc_form = ("s", sorted(forms.items(), key=lambda kv: (-kv[1], kv[0]))[0][0])
        for r in rows:
            if r[ci["printed_name"]] or r[ci["title_state"]] in ("person", "not_a_subject"):
                continue
            code, nc_only = r[0], bool(r[ci["noncredit_courses"]]) and not r[ci["credit_courses"]]
            top = recs.get((slug, code))
            got = None
            if top and top.get("confidence") is not None and top["confidence"] >= STANDS:
                got = (top["title"], "derived", "the recommender's top title, at %d of 100" % top["confidence"], top["confidence"])
            # A family stem is short (HSMA's MA), so its letters may run through a title from two letters up; a one-letter
            # mark counts only where the stem is a code of the college itself; a stem the college titles comes first.
            marked = [(side, mark, stem) + stem_title(slug, stem, least=2) for side, mark, stem in splits(code)]
            marked = [m for m in marked if m[3] and (len(m[1]) > 1 or m[4].startswith("the college's code"))]
            marked.sort(key=lambda m: not m[4].startswith("the college's code"))
            for side, mark, stem, base, how in ([] if got else marked):
                aff = learned.get((side, mark))
                if aff is not None:
                    got = (apply(aff, base), "college_pattern", "the college titles its %s codes %s; %s is %s, from %s" % (
                        ("%s-first" if side == "p" else "%s-last") % mark, apply(aff, "<subject>"), code_key(stem), base, how), None)
                    break
            if not got and top:
                got = (top["title"], "recommendation", "the recommender's top title, at %s of 100" % top.get("confidence"), top.get("confidence"))
            for side, mark, stem, base, how in ([] if got else marked):
                if len(mark) == 1 and not how.startswith("the college's code"):
                    continue
                if (side, mark) in NONCREDIT_MARKS:
                    aff = nc_form if (nc_form and side == "s") else (("p", "Noncredit ") if side == "p" else ("s", " (Noncredit)"))
                else:
                    aff = DEFAULT_AFFIX.get((side, mark))
                if aff is None:
                    continue
                got = (apply(aff, base), "code_pattern", "the code reads %s with %s; %s is %s, from %s" % (
                    code_key(stem), mark, code_key(stem), base, how), None)
                break
            if not got:
                base, how = stem_title(slug, code)
                if base:
                    if nc_only and nc_form and "noncredit" not in base.lower():
                        base = apply(nc_form, base)
                    got = (title_case(base), "letters" if how.startswith("the letters") else "same_code", how, None)
            if not got:
                disc = r[ci["discipline"]]
                parts = [p for p in (r[ci["categories"]] or []) if p and p[0] and p[0] != "(no category in the export)"]
                if disc:
                    d = re.sub(r":\s*noncredit$", "", disc, flags=re.I).strip()
                    got = (title_case(d + (" (Noncredit)" if nc_only and d != disc else "")), "discipline",
                           "the discipline of its common subject code %s" % r[ci["common"]], None)
                elif parts:
                    got = (title_case(parts[0][0]), "discipline", "its dominant COCI noncredit category", None)
                else:
                    got = (code, "code", "nothing names it; the code itself", None)
            r[ci["generated"]] = {"title": got[0], "from": got[1], "why": got[2], "confidence": got[3]}
            r[ci["title_source"]] = GENERATED
            n += 1
    return n


def build(root=ROOT):
    index = read_json(root, os.path.join(CATALOGS, "index.json"))
    state = read_state(root)
    smap = read_json(root, SUBJECT_MAP).get("map", {})
    canon_doc = read_json(root, CANONICAL)
    canon = canon_doc.get("disciplines", {})
    dec = SD.load(root, canon_doc)
    hist = SCH.load(root)
    applied, not_applied, nc_why = set(), [], {}
    cats = {}
    cat_path = os.path.join(root, CATEGORIES)
    for cc in (read_json(root, CATEGORIES).get("colleges") or []) if os.path.exists(cat_path) else []:
        for code, _cr, _nc, parts in cc["codes"]:
            cats[(college_key(cc["college"]), code_key(code))] = parts

    state_by_college = {}
    noncredit_by_college = {}
    enhanced_by_college = {}
    names = state.get("colleges") or []
    by_name = {college_key(n): i for i, n in enumerate(names)}
    for r in state.get("rows") or []:
        state_by_college.setdefault(r[0], {})
        k = code_key(r[2])
        if k:
            state_by_college[r[0]][k] = state_by_college[r[0]].get(k, 0) + 1
            if len(r) > CREDIT_AT and r[CREDIT_AT] != CREDIT:
                noncredit_by_college.setdefault(r[0], {})
                noncredit_by_college[r[0]][k] = noncredit_by_college[r[0]].get(k, 0) + 1
                if r[CREDIT_AT] == ENHANCED:
                    enhanced_by_college.setdefault(r[0], {})
                    enhanced_by_college[r[0]][k] = enhanced_by_college[r[0]].get(k, 0) + 1

    def common_of(code):
        disc = smap.get(map_key(code))
        sub = (canon.get(disc) or {}).get("canonical_subj4") if disc else None
        return (sub or None), (disc or None)

    out_colleges = []
    T = {"colleges": 0, "courses": 0, "codes": 0, "catalog_codes": 0, "named": 0, "both": 0, "catalog_only": 0,
         "state_only": 0, "with_common": 0, "not_read": 0, "blocked": 0, "not_in_catalog": 0,
         "noncredit_only": 0, "credit_and_noncredit": 0, "pages_not_read": 0,
         "colleges_named": 0, "colleges_not_in_state_list": 0, "named_by_person": 0, "common_by_person": 0,
         "common_by_statewide_filing": 0, "common_by_cobi": 0, "common_by_family_rule": 0}
    for c in sorted(index.get("colleges") or [], key=lambda x: x["slug"]) + headings_only(root, index):
        if c.get("file"):
            with gzip.open(os.path.join(root, CATALOGS, c["file"]), "rt", encoding="utf-8") as f:
                doc = json.load(f)
        else:
            doc = {}   # a college filed by its subject headings alone (S730): no printed course rows, its titles from its headings
        rows = doc.get("rows") or []
        # The pages that were read, and the codes each page prints its courses under: a subject the index lists as
        # A&P whose page prints AP 120 was read, and its courses sit under the other code (S700).
        pages = [p for key in ("pages", "pages_added") for p in (doc.get(key) or []) if isinstance(p, dict)]
        read_urls = {p.get("url") for p in pages if str(p.get("status")) == "200"}
        codes_at = {}
        for r in rows:
            codes_at.setdefault(r.get("source_url"), set()).add(code_key(r.get("subject")))
        cat = {}
        for r in rows:
            k = code_key(r.get("subject"))
            if not k:
                continue
            e = cat.setdefault(k, {"n": 0, "names": {}})
            e["n"] += 1
            nm = str(r.get("subject_name") or "").strip()
            if nm:
                e["names"][nm] = e["names"].get(nm, 0) + 1
        si = by_name.get(college_key(c["college"]))
        st = state_by_college.get(si, {}) if si is not None else {}
        ncs = noncredit_by_college.get(si, {}) if si is not None else {}
        ens = enhanced_by_college.get(si, {}) if si is not None else {}
        subj = read_subjects(root, c["slug"])
        filed = (subj or {}).get("by") or {}
        listed = {k for k, r in filed.items() if r.get("rule") in ("index", "code_address", "search_page")}   # the codes the catalog prints a page for:
        # its index lists them, or a read at the code's address found a page naming the code (kb/_subject_code_address_probe.py, S718)
        depts = read_departments(root, c["slug"]) or {}
        dept_titles = {title_case(v) for v in depts.values()}
        out = []
        college_codes = {map_key(x) for x in set(cat) | set(st) | listed}
        for k in sorted(set(cat) | set(st) | listed):
            e = cat.get(k)
            in_catalog = bool(e) or k in listed
            # The name the catalog prints most often under the code (ties: A to Z); the files read today print one.
            name, source = None, None
            if e and e["names"]:
                name, source = sorted(e["names"].items(), key=lambda kv: (-kv[1], kv[0]))[0][0], "course pages"
            h = filed.get(k)
            if not name and h and h.get("heading"):
                name, source = h["heading"], {"index": "index", "code_address": "the code's own catalog page", "search_page": "a page a web search found",
                                   "schedule": "the college's class schedule",
                                   "coci": "COBI, from the COCI course list"}.get(h.get("rule"), "heading above the first course")
            name = title_case(without_code(name, college_codes))
            if not name:
                source = None
            # The college's department list (r-college-department-list-is-a-title-source-sam-2026-11-22) titles a code
            # the catalog gives none, and wins where the catalog's name is another code's department title (a heading
            # that names several codes, as Cerritos's "Mathematics (MATH & STAT)" gave STAT the name Mathematics).
            dt = title_case(depts[k]) if k in depts else None
            if dt and (not name or (name != dt and name in dept_titles)):
                name, source = dt, DEPARTMENT_TITLE
            # The college's code history (kb/subject_code_history.py; Sam, 2026-11-23: "it happens all the time"): a code
            # the college renamed takes its subject's current title and names the code it became.
            renamed = SCH.resolve(hist, c["slug"], k)
            renamed_to = renamed if renamed != k else None
            moved = (hist["by_slug"].get(c["slug"]) or {})
            history = [x for x in moved.values() if renamed_to and x["from_code"] == k or x["to_code"] == k]
            history += (hist["titles"].get(c["slug"]) or {}).get(k) or []
            history = [{f: x.get(f) for f in ("from_code", "to_code", "from_title", "to_title", "catalog_year", "source", "recorded_by", "recorded_at")}
                       for x in sorted(history, key=lambda x: (x.get("from_code") or "", x.get("to_code") or ""))] or None
            if renamed_to and not name:
                name, source = title_case(moved[k]["to_title"]), CODE_HISTORY
            if not name:
                m = STATE_LABEL_RE.match(k.strip())
                if m and len(m.group(1)) > len(m.group(2)):
                    name, source = title_case(m.group(1)), STATE_LABEL
            side = "both" if (in_catalog and k in st) else ("catalog" if in_catalog else "state")
            if name:
                state_ = "catalog"
            elif k in ((subj or {}).get("blocked") or ()):
                state_ = "blocked"
            elif not in_catalog and c.get("scope") and st.get(k, 0) > ncs.get(k, 0):
                # A file that holds one section of the catalog (Santa Ana's School of Continuing Education, Mt. San
                # Antonio's noncredit pages; index.json "scope", S700) says nothing of the credit subjects it never read.
                state_ = "not_read"
            elif not in_catalog:
                state_ = "not_in_catalog"      # in the state list and nowhere in the catalog that was read
            elif subj and subj["index"]:
                state_ = "not_in_catalog"      # the index lists every subject, and gives this code no heading
            else:
                state_ = "not_read"            # courses under the code, and no heading read for it yet
            nc_n = ncs.get(k, 0)
            cr_n = st.get(k, 0) - nc_n
            # The noncredit hold (r-noncredit-hold-sam-2026-11-21) lifted on Sam's go of 2026-11-22
            # (r-noncredit-title-list-go-sam-2026-11-22): a noncredit-only row keeps its true reason.
            parts = cats.get((college_key(c["college"]), k)) if nc_n else None
            common, disc = common_of(k)
            common_src = "subject_map" if common else None
            # A person's save wins over the catalog, the subject map and any recommendation
            # (r-subject-save-path-kb-curation-sam-2026-11-22): the college's decision for the code's band, then a
            # person's statewide filing (kb/subject_decisions.py). The row keeps what the files gave in decision.was.
            band = "credit" if cr_n > 0 else ("noncredit" if nc_n > 0 else ("credit" if st.get(k, 0) else "whole"))
            # Sam's rule families (kb/subject_rule_families.py, 2026-11-30) read the row's printed title, its counts and
            # its COCI categories; resolve puts them below a save, Sam's curation and _deliberately_unmapped, above a
            # COBI pick, a statewide filing and the subject map.
            rec, by = dec.resolve(c["slug"], k, band, row={"printed_name": name, "credit_courses": cr_n,
                                                           "noncredit_courses": nc_n, "categories": parts})
            # A noncredit decision (SUBJ:<college>|<code>|nc:<category>, #3655) touches the code's noncredit courses in
            # its category only. A noncredit-only code takes its title from the dominant category's row (another
            # category's stands, marked moved) and its common code from the dominant category's decision; a code with
            # credit courses keeps its title and code on the credit row. Each decision is listed in
            # noncredit_decisions, with whether the code still holds courses in its category (holds).
            ncd, nc_list, t_key = (dec.noncredit_for(c["slug"], k) if nc_n else {}), None, None
            if band == "noncredit" and ncd and not rec:
                dom = SD.dominant(parts)
                dom_slug = dec.slug_of.get(dom) if dom else None
                t_rec = dec.noncredit_title(c["slug"], k, dom_slug)
                c_rec = ncd.get(dom_slug) if dom_slug and (ncd.get(dom_slug) or {}).get("common_code") else None
                if t_rec or c_rec:
                    first = c_rec or t_rec
                    t_key = t_rec["key"] if t_rec else None
                    rec = {"key": first["key"], "from": "subject_decision", "who": first.get("who"), "at": first.get("at"),
                           "band": first["band"], "moved": False,
                           "local_title": t_rec["local_title"] if t_rec else None,
                           "common_code": c_rec["common_code"] if c_rec else None,
                           "discipline": c_rec["discipline"] if c_rec else None,
                           "title_key": t_key, "title_moved": bool(t_rec and t_rec["moved"]),
                           "title_generated": bool(t_rec and t_rec.get("title_generated"))}
                    by = "subject_decision"
            if ncd:
                held = {n for n, cnt in (parts or []) if cnt}
                nc_list = [{"key": r["key"], "category": r["category"], "common_code": r["common_code"],
                            "discipline": r["discipline"], "local_title": r["local_title"], "who": r.get("who"),
                            "at": r.get("at"), "holds": r["category"] in held}
                           for _s, r in sorted(ncd.items())]
                # Applied is only what a built column takes: the row's title and its dominant category's code. Every
                # other noncredit decision is listed with why (no per-course reader takes it yet).
                taken = {rec["key"], t_key} if rec and band == "noncredit" else set()
                for r in nc_list:
                    if r["key"] in taken:
                        continue
                    if not r["holds"]:
                        nc_why[r["key"]] = "saved; COCI lists no noncredit course of %s under %s in %s now" % (c["slug"], k, r["category"])
                    elif r["local_title"] and not r["common_code"]:
                        nc_why[r["key"]] = ("saved; a title on the %s row of %s, whose title lives on its %s row"
                                            % (r["category"], k, "credit" if cr_n else "dominant category's"))
                    else:
                        nc_why[r["key"]] = ("saved; waiting on the per-course reader (kb/subject_decisions.py "
                                            "for_noncredit_course has no caller yet), so no built column takes it")
            decision = None
            common_conf = None
            # COBI's common-subject pick (kb/subject_decisions.py, S749): the common code, its source and confidence;
            # no title and no person's decision, so the page never reads it as a save.
            if rec and by == "cobi_pick":
                common, disc, common_src, common_conf = rec["common_code"], rec["discipline"], "cobi", rec["confidence"]
                rec = None
            # A family rule (Sam, 2026-11-30): the common code at its confidence (90), source family_rule, and no
            # decision, so the page never reads it as a person's save.
            family = None
            if rec and by == "family_rule":
                # What the row held without the family (a COBI pick, a filing, else the subject map), so a reader sees
                # what the rule changed and the Courses flags can be counted.
                base, base_by = dec.resolve(c["slug"], k, band)
                if base and base.get("common_code") and base_by in ("cobi_pick", "local_subjects_list"):
                    was = [base["common_code"], "cobi" if base_by == "cobi_pick" else "statewide_filing"]
                else:
                    was = [common, common_src]
                family = {"name": rec["family"], "was": was[0], "was_source": was[1]}
                common, disc, common_src, common_conf = rec["common_code"], rec["discipline"], "family_rule", rec["confidence"]
                rec = None
            if rec:
                was = {"printed_name": name, "title_state": state_, "title_source": source, "common": common,
                       "discipline": disc, "common_source": common_src}
                took_title = bool(by == "subject_decision" and rec.get("local_title"))
                if took_title:
                    name, state_, source = rec["local_title"], "person", PERSON_TITLE
                if rec.get("common_code"):
                    common, disc = rec["common_code"], rec["discipline"]
                    common_src = "person" if by == "subject_decision" else "statewide_filing"
                decision = {"key": rec["key"], "from": rec["from"], "who": rec.get("who"), "at": rec.get("at"),
                            "title": took_title, "common": bool(rec.get("common_code")), "was": was}
                if took_title and rec.get("title_generated"):
                    # A person saved a generated title (job 6, Dec 3, 2026): the page chips it Generated.
                    decision["title_generated"] = True
                if by == "subject_decision":
                    decision["band"], decision["moved"] = rec["band"], rec["moved"]
                    applied.add(rec["key"])
                    if rec.get("folded_to"):
                        decision["folded_to"] = rec["folded_to"]
                if rec.get("title_key"):
                    decision["title_key"], decision["title_moved"] = rec["title_key"], rec["title_moved"]
                    applied.add(rec["title_key"])
                if rec.get("not_a_subject") and not took_title:
                    state_ = "not_a_subject"
            if state_ != "person" and CSF.is_not_a_subject(c["slug"], k):
                state_ = "not_a_subject"
            addr = (h or {}).get("address")
            page_codes = sorted(codes_at.get(addr) or ()) if addr and not e and addr in read_urls else None
            out.append([k, name, e["n"] if e else 0, st.get(k, 0), side, common, disc, state_, source,
                        (h or {}).get("candidate") if not name else None, addr, cr_n, nc_n, page_codes or None,
                        nc_n - ens.get(k, 0), ens.get(k, 0), parts or None, common_src, decision, nc_list, renamed_to, history,
                        common_conf, family, None])
        n = {"codes": len(out), "catalog_codes": len(set(cat) | listed), "named": sum(1 for r in out if r[1]),
             "both": sum(1 for r in out if r[4] == "both"), "catalog_only": sum(1 for r in out if r[4] == "catalog"),
             "state_only": sum(1 for r in out if r[4] == "state"), "with_common": sum(1 for r in out if r[5]),
             "not_read": sum(1 for r in out if r[7] == "not_read"), "blocked": sum(1 for r in out if r[7] == "blocked"),
             "not_in_catalog": sum(1 for r in out if r[7] == "not_in_catalog"),
             "noncredit_only": sum(1 for r in out if r[12] and not r[11]), "credit_and_noncredit": sum(1 for r in out if r[12] and r[11]),
             "pages_not_read": 0 if c.get("headings_only") else sum(1 for r in out if r[10] and not r[2] and r[10] not in read_urls),
             "named_by_person": sum(1 for r in out if r[7] == "person"),
             "common_by_person": sum(1 for r in out if r[17] == "person"),
             "common_by_statewide_filing": sum(1 for r in out if r[17] == "statewide_filing"),
             "common_by_cobi": sum(1 for r in out if r[17] == "cobi"),
             "common_by_family_rule": sum(1 for r in out if r[17] == "family_rule")}
        out_colleges.append({"slug": c["slug"], "college": c["college"], "catalog_year": c.get("catalog_year"),
                             "read_at": c.get("read_at"), "in_state_list": si is not None,
                             "courses": len(rows), **n, "rows": out})
        T["colleges"] += 1
        T["courses"] += len(rows)
        for k2 in n:
            T[k2] += n[k2]
        T["colleges_named"] += 1 if n["named"] else 0
        T["colleges_not_in_state_list"] += 0 if si is not None else 1

    # The generated titles (Sam's standing rule, job 6): every code still without a title takes one, after every row is
    # built, so a college's own pattern and the other colleges' titles are all in sight.
    T["generated"] = generate_titles(root, out_colleges, COLUMNS)
    gi = COLUMNS.index("generated")
    for c in out_colleges:
        c["generated"] = sum(1 for r in c["rows"] if r[gi])
    T["generated_by_from"] = {k: sum(1 for c in out_colleges for r in c["rows"] if r[gi] and r[gi]["from"] == k)
                              for k in GENERATED_FROM}
    for (slug, code, band), r in sorted(dec.college.items()):
        if r["key"] not in applied:
            not_applied.append({"key": r["key"], "why": "no Subjects row of %s under %s takes it (a noncredit row, or "
                                "a code the catalog and the state list do not print)" % (slug, code)})
    for (slug, code, _cat), r in sorted(dec.noncredit.items()):
        if r["key"] not in applied:
            not_applied.append({"key": r["key"], "why": nc_why.get(r["key"]) or "no Subjects row of %s under %s holds "
                                "a noncredit course" % (slug, code)})
    return {
        "_what": ("Step b of the Commons' curation order: each college's local subject codes, from its printed catalog "
                  "(kb/hand_filed_catalogs/courses/) beside the state list (coci_lookup_data.js). printed_name is the "
                  "catalog's subject heading and the draft local subject title (owner: the Courses bot, state: drafted); "
                  "null reads TBA. side says who prints the code: both, catalog (the catalog only) or state (the state "
                  "list only). The codes on one side only are the curator's list. common is the common subject code "
                  "(Step a) where the subject map and the canonical SUBJ give one. title_state says why a row has no title "
                  "(not_read, blocked, not_in_catalog; catalog where it has one; a college whose file holds one section "
                  "of its catalog, its index entry's scope, leaves the credit codes it never read not_read), "
                  "title_source where the title came from, "
                  "candidate a line for a reviewer where no heading was taken (never a title by itself), and address the "
                  "subject's own page where the catalog's index links one (pages_not_read counts the linked pages that were not read; page_codes names the codes a page that was read "
                  "prints its courses under, where that is not this code). A person's saved decision "
                  "(kb/status/subject_decisions.json) replaces the title and the common code it names: title_state "
                  "person, common_source person or statewide_filing (else subject_map), and decision names the save "
                  "with what the files gave in was. COBI's common-subject pick (kb/subject_title_hunt/*common_picks*.csv) "
                  "sets the common code ahead of a statewide filing and behind a person's save: common_source cobi, "
                  "common_confidence its 0-100 confidence, and no decision. Sam's rule families (kb/reference/subject_rule_families.json, "
                  "2026-11-30) set the common code ahead of a COBI pick and behind a person's save, Sam's curation and the "
                  "subject map's _deliberately_unmapped: common_source family_rule, common_confidence 90, no decision, and family "
                  "naming the rule with the code the row held without it (was, was_source); "
                  "an unmapped code takes no statewide filing. renamed_to names the code a college renamed this one to, from "
                  "its code history (kb/reference/subject_code_history/), which also titles it; history lists each "
                  "change of code or title that names this code, with its source and who recorded it. generated is the "
                  "title COBI generated for a code with no printed heading, no person's title and no Not a subject (Sam's "
                  "standing rule, job 6, 2026-12-03): {title, from, why, confidence}, with title_source generated; "
                  "printed_name stays null and title_state keeps why the catalog gives none, and a person's save replaces "
                  "it. A save of a generated title says so in decision.title_generated. "
                  "Built by kb/_build_local_subject_titles.py; "
                  "no clock is read, so read_at is each catalog's own."),
        "_rule": RULE,
        "_sources": {"catalogs": CATALOGS.replace(os.sep, "/") + "/index.json", "state_list": STATE,
                     "code_history": SCH.DIR.replace(os.sep, "/"),
                     "state_list_built_at": state.get("_built_at"), "subject_map": SUBJECT_MAP.replace(os.sep, "/"),
                     "canonical_subj": CANONICAL.replace(os.sep, "/"), "subject_decisions": SD.STATUS.replace(os.sep, "/"),
                     "department_lists": DEPARTMENTS.replace(os.sep, "/"),
                     "recommendations": REC_FILE.replace(os.sep, "/")},
        # The saved decisions this build honors (kb/subject_decisions.py): how many took a row, and each one refused
        # (never applied) or matched by no row, with the reason.
        "decisions": {"applied": len(applied), "refused": dec.refused, "not_applied": not_applied,
                      "statewide_filings": len(dec.statewide), "statewide_read": bool(dec.doc.get("statewide_read"))},
        "draft": {"owner": "Courses bot", "state": "drafted", "settled_by": "a curator, for the codes that disagree"},
        "totals": T,
        "columns": COLUMNS,
        "colleges": out_colleges,
        # The Subjects page's Edit and Save (S701, r-subject-save-path-kb-curation-sam-2026-11-22) refuses a common code
        # the canonical list does not hold and offers a typed title in Title Case. It reads both from here, so the page
        # carries no copy: each canonical SUBJ with its MQ discipline, and kb/subject_title_case.py's word lists.
        "common_codes": dict(sorted((v.get("canonical_subj4"), d) for d, v in canon.items() if v.get("canonical_subj4"))),
        "title_case": {"small": sorted(SMALL), "kept": sorted(KEPT)},
        # Each COCI noncredit category's noncredit MQ discipline and common subject code, from the one table in
        # kb/_build_noncredit_subject_titles.py (MQ); a category with no code keeps none and shows by name.
        "noncredit_mq": {cat: {"mq_discipline": d, "common_code": k} for cat, (d, k) in NC_MQ.items()},
        # Each COCI noncredit category's slug, the key a noncredit save is filed under (SUBJ:<college>|<code>|nc:<slug>),
        # copied from the one list in kb/status/noncredit_categories.json so the page holds no rule of its own.
        "noncredit_slugs": {cat: s for s, cat in sorted(dec.nc_slugs.items(), key=lambda kv: kv[1])},
    }


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"), sort_keys=False) + "\n"


def fingerprint(doc):
    """sha256 over what decides the file: the document less _sources (the state list's _built_at stamp) and less this
    field. Keys sorted, so a stable order."""
    body = {k: v for k, v in (doc or {}).items() if k not in ("_sources", "fingerprint")}
    return hashlib.sha256(json.dumps(body, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode("utf-8")).hexdigest()


def committed_fingerprint(path):
    """The fingerprint of the file on disk, recomputed from its content (a file written before the field existed
    compares too), or None."""
    try:
        with open(path, encoding="utf-8") as f:
            return fingerprint(json.load(f))
    except (OSError, ValueError):
        return None


def main(argv):
    doc = build(ROOT)
    fp = doc["fingerprint"] = fingerprint(doc)
    text = dump(doc)
    path = os.path.join(ROOT, OUT)
    if "--check" in argv:
        if committed_fingerprint(path) != fp:
            print(OUT + " is behind its inputs: run python3 kb/_build_local_subject_titles.py")
            return 1
        print(OUT + " is current")
        return 0
    if "--if-changed" in argv and committed_fingerprint(path) == fp:
        print("%s: the content is unchanged (fingerprint %s); left as built" % (OUT, fp[:12]))
        return 0
    with open(path, "w", encoding="utf-8") as f:
        f.write(text)
    t = json.loads(text)["totals"]
    print(OUT + ": " + json.dumps(t))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
