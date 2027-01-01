#!/usr/bin/env python3
"""Each college's courses under each local subject code, for the Subjects page's course panel (S700, #3655).

WHY. Sam's brief on #3655, item 3: a local code opens the courses under it at that college: code, number, title,
where the course is listed (the catalog, COCI or both) and its C-ID or CCN. On 2026-11-21 he added that credit and
noncredit courses are shown apart, because the MQs keep their disciplines apart. The state course list
(coci_lookup_data.js) is 17 MB, so the page cannot load it for a panel; this script files one small file per
college, kb/status/subject_courses/<slug>.json, and the panel fetches the one it opens.

WHAT A ROW IS. A course is matched between the catalog (kb/hand_filed_catalogs/courses/<slug>.json.gz) and the
state list when the college, the subject code (trimmed, upper case) and the course number (upper case, spaces
and leading zeros dropped) are equal; nothing looser. The title is the catalog's where the catalog lists the
course, else the state list's. The band is the state list's: C credit, N noncredit, E noncredit enhanced (S701: the panel lists N and E apart),
blank where the course is in the catalog only (the catalog files do not say). C-ID, CCN and M-ID are the state list's columns as they stand.
category is the COCI export's Non_Credit_Category for a noncredit course (kb/reference/coci_course_list.xlsx, joined on
the course control number, or on the college and the code where a course has none), blank for a credit course, a catalog-only course, or where the export cannot be read (S705:
Sam, 2026-11-22, "the appearance makes it seem like I am changing all the listed courses to AED, even though I maybe be
just moving the AED out and associating them with the common subject VOCE"; a noncredit decision touches one category's
courses, so the panel shows each course's category).
control and top are the state list's course control number and TOP code (S756, Sam, 2026-11-29: "add control number and
TOP to the columns"). cip is the course's CIP code where a course-level source carries one; the COCI export carries none
and a program's CIP never labels its courses (CLAUDE.md Rule 7), so it is blank today and the panel shows it only where
a course has one (Sam, 2026-11-29: "include CIP if available").
subject is the code of the common subject the course's common course (mid) is under today, blank where the course sits on
none or that common course has none (COBIx on #6179, 2027-01-01). The letters of an id are the ones it was minted with:
an AGAS card can sit under AGRI, and C-ID AJ 110 sits under CRIM. So the page groups by this column, never by the letters.

EVERY COLLEGE. The colleges are those kb/status/local_subject_titles.json lists (the page's own list, so each slug it
asks for has a file); a college with no catalog on file lists its state-list courses alone (S756: 97 panels had
answered 404).

Each file: {"college", "slug", "columns", "codes": {CODE: [row, ...]}}, rows sorted by number.
No clock is read, so the same inputs write the same bytes.

Usage: python3 kb/_build_subject_courses.py            (write every college's file)
       python3 kb/_build_subject_courses.py --check    (fail if a committed file is stale or missing; see steady)
"""
import gzip
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import course_list  # noqa: E402  (a control number that is not one)

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
CATALOGS = os.path.join("kb", "hand_filed_catalogs", "courses")
STATE = "coci_lookup_data.js"
OUT_DIR = os.path.join("kb", "status", "subject_courses")
COLUMNS = ["number", "title", "band", "listed", "units", "cid", "ccn", "mid", "category", "control", "top", "cip", "subject"]
# Where a common course's subject is read, the last one first: what the Courses list shows, a person's answer, the record
# the M-ID was minted with. The first file carries every C-ID and CCN, and the M-IDs more than one course sits on.
SHOWN = "unified_courses_data.js"
CURATED = os.path.join("kb", "coci_curation.json")
MINTED = [os.path.join("kb", "coci_minted_singletons.json"), os.path.join("kb", "coci_minted_courses.json")]
CANONICAL = os.path.join("kb", "discipline_canonical_subj4.json")
# The colleges the Subjects page lists, by slug (kb/_build_local_subject_titles.py, run before this in
# scripts/daily_build.sh): every college gets its file, so no course panel answers 404 (S756, Sam, 2026-11-29).
TITLES = os.path.join("kb", "status", "local_subject_titles.json")
EXPORT = os.path.join("kb", "reference", "coci_course_list.xlsx")
ADDITIONS = os.path.join("kb", "reference", "course_list_additions.csv")
NO_CAT = "(no category in the export)"   # kb/_build_noncredit_categories.py names a blank category so


def code_key(s):
    return str(s or "").strip().upper()


def college_key(s):
    return re.sub(r"[^a-z0-9]+", " ", str(s or "").lower()).strip()


def num_key(s):
    """A course number for matching: upper case, no spaces, no leading zeros (022A is 22A)."""
    k = re.sub(r"\s+", "", str(s or "").upper())
    return re.sub(r"^0+(?=[0-9A-Z])", "", k)


def sort_key(n):
    m = re.match(r"^([A-Z]*?)(\d+)(.*)$", num_key(n))
    return (m.group(1), int(m.group(2)), m.group(3)) if m else (num_key(n), 0, "")


def catalog_number(row):
    """The number part of a catalog row's code: the code less its subject."""
    code, subj = str(row.get("code") or "").strip(), str(row.get("subject") or "").strip()
    return code[len(subj):].strip() if subj and code.upper().startswith(subj.upper()) else code.split(" ")[-1]


def category_key(college, number, code):
    """How a course finds its category: by its control number, or by its college and code where it has none. Read as a
    number, the word NULL once gave twelve courses one course's category (S881)."""
    return course_list.numbered(number) or "%s|%s" % (college_key(college), course_list.compact(code))


def read_categories(root):
    """{category_key: Non_Credit_Category} for the export's noncredit courses; {} only when no export is filed.
    An export that is filed but cannot be read stops the run (S763, COBIx on run 46872145665): a runner without
    openpyxl read {} here, and kb/_mid_readiness.py moved four ready M-IDs to held with no error."""
    path = os.path.join(root, EXPORT)
    if not os.path.exists(path):
        return {}
    try:
        listed = [r for r, _ in course_list.rows(path, os.path.join(root, ADDITIONS))]
    except ImportError:
        raise SystemExit("%s is filed but openpyxl is not installed (pip install -r requirements.txt): the noncredit "
                         "categories cannot be read, and an empty read would hold courses wrongly." % EXPORT)
    ix = {h: i for i, h in enumerate(course_list.COLUMNS)}
    out = {}
    for r in listed:
        ct = str(r[ix["CreditType"]] or "").strip().lower()
        # As kb/_build_noncredit_categories.py tallies: a credit course and a blank CreditType take no category.
        if not ct or ct == "credit course" or not r[ix["College"]]:
            continue
        key = category_key(r[ix["College"]], r[ix["CourseControlNumber"]], "%s%s" % (r[ix["Subject"]] or "", r[ix["Course_Number"]] or ""))
        out[key] = " ".join(str(r[ix["Non_Credit_Category"]] or "").split()) or NO_CAT
    return out


def top_code(v):
    """The TOP code alone, from the state list's "1701.00: Mathematics, General"."""
    return str(v or "").split(":")[0].strip()


def card_subjects(root):
    """{common course id: the code of the common subject it is under today}. An id whose subject has no code is left out."""
    def read(path):
        with open(os.path.join(root, path), encoding="utf-8") as f:
            return json.load(f)
    under = {}
    for path in MINTED:
        under.update({k: v.get("discipline") for k, v in read(path)["courses"].items()})
    under.update({k: v["discipline"] for k, v in read(CURATED)["curations"].items() if v.get("discipline")})
    under.update({r["id"]: r.get("disc") for r in read_js(root, SHOWN)["rows"]})
    code = {name: e.get("canonical_subj4") for name, e in read(CANONICAL)["disciplines"].items()}
    return {k: code[d] for k, d in under.items() if code.get(d)}


def build_college(college, slug, catalog_rows, state_rows, cats=None, subjects=None):
    """state_rows: the state list's rows for this college (index, control, subj, number, title, units, band, top,
    cid, ccn, mid). subjects: card_subjects()."""
    codes = {}
    for r in state_rows:
        k = (code_key(r[2]), num_key(r[3]))
        e = codes.setdefault(k[0], {}).setdefault(k[1], {"number": str(r[3]).strip(), "listed": "COCI"})
        # C credit, N noncredit, E noncredit enhanced (Sam, 2026-11-22, f-coci-credit-status-three-values-sam-2026-11-22:
        # "Coci has a credit, noncredit, noncredit enhanced indicator"); any other mark reads N, a noncredit course.
        band = r[6] if r[6] in ("C", "N", "E") else ("N" if r[6] else "")
        if "band" in e:        # a second state row for one number: the first row stands; credit wins a mixed pair
            if band == "C":
                e["band"] = "C"
            continue
        e.update({"title": str(r[4]).strip(), "band": band, "units": r[5], "cid": r[8] or "", "ccn": r[9] or "",
                  "mid": r[10] or "", "subject": (subjects or {}).get(r[10], ""), "control": course_list.numbered(r[1]), "top": top_code(r[7]),
                  "category": (cats or {}).get(category_key(college, r[1], "%s%s" % (r[2], r[3])), "") if band in ("N", "E") else ""})
    for r in catalog_rows:
        subj, num = code_key(r.get("subject")), catalog_number(r)
        if not subj or not num:
            continue
        e = codes.setdefault(subj, {}).get(num_key(num))
        if e is None:
            e = codes[subj][num_key(num)] = {"number": num, "listed": "Catalog", "band": "", "units": r.get("units") or "",
                                             "cid": "", "ccn": "", "mid": ""}
        elif e["listed"] == "COCI":
            e["listed"] = "Both"
        if r.get("title"):
            e["title"] = str(r["title"]).strip()
    out = {}
    for code in sorted(codes):
        rows = sorted(codes[code].values(), key=lambda e: sort_key(e["number"]))
        out[code] = [[e.get(c, "") for c in COLUMNS] for e in rows]
    return {"college": college, "slug": slug, "columns": COLUMNS, "codes": out}


def read_js(root, path):
    with open(os.path.join(root, path), encoding="utf-8") as f:
        src = f.read()
    return json.loads(src[src.index("{"):src.rindex("}") + 1])


def read_state(root):
    return read_js(root, STATE)


def build(root=ROOT):
    index = json.load(open(os.path.join(root, CATALOGS, "index.json"), encoding="utf-8"))
    catalogs = {c["slug"]: c for c in index["colleges"]}
    listed = json.load(open(os.path.join(root, TITLES), encoding="utf-8")).get("colleges") or []
    state = read_state(root)
    by_name = {college_key(n): i for i, n in enumerate(state["colleges"])}
    by_college = {}
    for r in state["rows"]:
        by_college.setdefault(r[0], []).append(r)
    docs, cats, subjects = {}, read_categories(root), card_subjects(root)
    # Every college the page lists, plus any catalog it does not (a catalog is never dropped).
    colleges = {c["slug"]: c["college"] for c in listed}
    colleges.update({s: c["college"] for s, c in catalogs.items() if s not in colleges})
    for slug in sorted(colleges):
        rows = []
        if slug in catalogs:
            with gzip.open(os.path.join(root, CATALOGS, catalogs[slug]["file"]), "rt", encoding="utf-8") as f:
                rows = json.load(f).get("rows") or []
        docs[slug] = build_college(colleges[slug], slug, rows, by_college.get(by_name.get(college_key(colleges[slug])), []), cats, subjects)
    return docs


def dump(doc):
    return json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n"


def steady(doc):
    """A file as --check compares it: less the subject column's values. One re-mint or one moved subject can change them at
    every college, and the daily build writes them after it, so the pull request that moves a subject commits no file here."""
    if "subject" not in doc["columns"]:
        return doc
    at = doc["columns"].index("subject")
    return dict(doc, codes={c: [r[:at] + r[at + 1:] for r in rows] for c, rows in doc["codes"].items()})


def current(path, doc):
    """Whether the file on disk is the one the build would write, the subject column's values aside."""
    if not os.path.exists(path):
        return False
    with open(path, encoding="utf-8") as f:
        return dump(steady(json.load(f))) == dump(steady(doc))


def main(argv):
    docs = build()
    stale = []
    os.makedirs(os.path.join(ROOT, OUT_DIR), exist_ok=True)
    for slug, doc in docs.items():
        path, text = os.path.join(ROOT, OUT_DIR, slug + ".json"), dump(doc)
        if "--check" in argv:
            if not current(path, doc):
                stale.append(slug)
            continue
        with open(path, "w", encoding="utf-8") as f:
            f.write(text)
    if "--check" in argv:
        if stale:
            print("STALE: %s under %s. Run python3 kb/_build_subject_courses.py" % (", ".join(stale), OUT_DIR))
            return 1
        print("ok: %d files under %s are current" % (len(docs), OUT_DIR))
        return 0
    print("wrote %d files under %s: %d courses" % (len(docs), OUT_DIR, sum(len(v) for d in docs.values() for v in d["codes"].values())))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
