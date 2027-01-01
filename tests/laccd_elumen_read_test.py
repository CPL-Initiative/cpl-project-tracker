#!/usr/bin/env python3
"""Guards for kb/_laccd_elumen_read.py: the LACCD public outline library road and the eLumen public view road.

Sam, 2026-11-28 (r-laccd-outlines-public-elumen-library-sam-2026-11-28, r-slo-gates-to-bars-restart-nightly-sam-
2026-11-28) and 2026-11-29 (r-elumen-guest-access-as-delegate-sam-2026-11-29). The failure modes these checks pin: a
staff name, an email, an author list or the guest token reaching a filed row; an outline dropped instead of kept with
its flags; a code join that reads the wrong confidence; two versions of one course filed twice; a call to any host
but the two public APIs; and a read the load cannot take. Every record here is made up. No network. Pure-stdlib
python.
"""
import glob
import importlib.util
import json
import os
import re
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _mod(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


R = _mod("laccd_read", "kb/_laccd_elumen_read.py")
L = _mod("co_load", "kb/_course_outcomes_load.py")
checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


TOKEN = "eyJ.fake-guest-token.sig"


def outline(control, title, subj, num, slos, objs, extra=None):
    info = {"controlNumber": control, "courseTitle": title, "shortCourseTitle": title[:12],
            "subject": {"id": 1, "code": subj}, "number": num, "courseDescription": "<p>A made-up course.</p>",
            "courseVersionStatus": "Approved",
            "outcomes": [{"name": s, "outcomeLevel": "CSLO", "performance": "70.00"} for s in slos],
            "objectives": [{"name": o, "sequence": i} for i, o in enumerate(objs)],
            "creditsAndHours": [{"credit": 3, "minimumCredit": 3, "maximumCredit": 3, "isDefault": True,
                                 "isSelected": True, "facultyLoad": 0.2, "profileName": "Default Profile"}],
            "authors": [{"firstName": "Pat", "lastName": "Example", "email": "pat.example@college.edu"}],
            "intendedCoordinators": [{"userName": "pexample"}],
            "customFields": [{"customFieldID": "contactEmail", "customFieldName": "Contact",
                              "customFieldValue": ["someone@college.edu"]}]}
    info.update(extra or {})
    return info


def item(iid, tenant, subj, num, info, date="2024-01-01T00:00:00.000Z", status="APPROVED", seq=1):
    return {"id": iid, "name": "Pat Example", "tenant": tenant + ".elumenapp.com", "objectType": "COURSE",
            "statusId": 2, "districtApprovalDate": date, "number": num, "subject": subj, "originCourseId": iid,
            "seq": seq, "code": subj + num, "status": status, "fullCourseInfo": json.dumps(info),
            "notesForSubmission": "ask pat.example@college.edu"}


COLLEGES = {"pierce": {"slug": "los_angeles_pierce", "college": "Los Angeles Pierce College", "college_id": 72},
            "wlac": {"slug": "west_los_angeles", "college": "West Los Angeles College", "college_id": 80}}
ACTIVE = {"los_angeles_pierce": {"by_key": {"EGDTEK|101": "EGD TEK 101", "ASL|1": "A S L 001"},
                                 "by_norm": {"TEK 101": "EGD TEK 101", "SC 710": "ANML SC 710"}},
          "west_los_angeles": {"by_key": {}, "by_norm": {}}}
INFO = {"los_angeles_pierce": COLLEGES["pierce"], "west_los_angeles": COLLEGES["wlac"],
        "los_angeles_city": {"slug": "los_angeles_city", "college": "Los Angeles City College", "college_id": 70}}
COCI = {"slugs": {"los_angeles_pierce": {"titles": {"EGDTEK|101": "Engineering Graphics I",
                                                    "ASL|1": "American Sign Language I"},
                                         "controls": {"CCC000000101": "EGDTEK|101"}},
                  "west_los_angeles": {"titles": {}, "controls": {}},
                  "los_angeles_city": {"titles": {"HIST|99": "A History"}, "controls": {"CCC000000007": "HIST|99"}}},
        # CCC000000007 is City's in COCI though WLAC's tenant prints it; CCC000000008 is Valley's, which has no
        # records folder in this fixture, so it cannot route and caps at Pierce.
        "ctrl_college": {"CCC000000101": "744", "CCC000000002": "744", "CCC000000004": "744", "CCC000000005": "749",
                         "CCC000000006": "749", "CCC000000007": "741", "CCC000000008": "747"},
        "slug_of_mis": {"744": "los_angeles_pierce", "749": "west_los_angeles", "741": "los_angeles_city"},
        "mis_of_slug": {"los_angeles_pierce": "744", "west_los_angeles": "749", "los_angeles_city": "741"},
        "info": INFO}
ACTIVE["los_angeles_city"] = {"by_key": {"HIST|99": "HIST 099"}, "by_norm": {}}

ITEMS = [
    # 95: the control number joins EGD TEK 101 at Pierce (title deliberately different).
    item(1, "pierce", "EGD TEK", "101", outline("CCC000000101", "Drafting Basics", "EGD TEK", "101",
                                                 ["Draw a part.", "Read a print."], ["1 - 1. Use the tools."])),
    # 90: code and title; an older version of the same course is listed too.
    item(2, "pierce", "A S L", "001", outline("CCC000000002", "American Sign Language I", "A S L", "001",
                                               ["Sign a greeting."], ["1 - Recognize shapes.", "2 - Produce words."]),
         date="2025-05-01T00:00:00.000Z", seq=3),
    item(3, "pierce", "A S L", "001", outline("CCC000000002", "American Sign Language I", "A S L", "001",
                                               ["An older SLO."], ["1 - Older."]), date="2020-05-01T00:00:00.000Z"),
    # 45: only norm_code matches (the outline leaves out a word of the subject ANML SC); no objectives.
    item(4, "pierce", "SC", "710", outline("CCC000000004", "Animal Care", "SC", "710", ["Feed an animal."], [])),
    # 30: no active-program course carries the code; kept.
    item(5, "wlac", "HIST", "099", outline("CCC000000005", "A History", "HIST", "099", ["Explain an era."],
                                            ["3-D maps of an era."])),
    # A hard stop: no SLOs and no objectives. Kept in the read, loads nothing.
    item(6, "wlac", "MATH", "200", outline("CCC000000006", "Empty Outline", "MATH", "200", [], [])),
    # WLAC's tenant, City's control number: filed at City, flagged, the tenant kept (Sam, 2026-11-29).
    item(7, "wlac", "HIST", "099", outline("CCC000000007", "A History", "HIST", "099", ["Explain an era."], [])),
    # The code and title join at Pierce, but COCI files the control number under Valley: capped at 30.
    item(8, "pierce", "A S L", "001", outline("CCC000000008", "American Sign Language I", "A S L", "001",
                                               ["Sign a word."], [])),
]


def rows():
    return R.build_rows(ITEMS, COLLEGES, ACTIVE, COCI)


def by_id(rs):
    return {r["course_id"]: r for r in rs}


def all_keys(obj, out=None):
    out = set() if out is None else out
    if isinstance(obj, dict):
        for k, v in obj.items():
            out.add(k)
            all_keys(v, out)
    elif isinstance(obj, list):
        for v in obj:
            all_keys(v, out)
    return out


LOADER_KEYS = {"named_by", "user_agent", "user_agent_note"}   # a college slug and our own agent, never a person


def assert_no_staff(filed, where):
    text = json.dumps(filed, ensure_ascii=False)
    assert not re.search(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", text), (where, "an email")
    assert "Pat" not in text and "pexample" not in text and "Example," not in text, (where, "a staff name")
    assert TOKEN not in text and "id_token" not in text and "Bearer" not in text, (where, "the token")
    bad = [k for k in all_keys(filed) if R.STAFF_KEY.search(k) and k not in LOADER_KEYS]
    assert not bad, (where, bad)


@check("a filed LACCD row holds the whitelist only: no author, email, staff name or staff key")
def _():
    rs = rows()
    assert_no_staff(rs, "rows")
    allowed = set(R.KEPT) | {"code", "report", "status", "source_kind", "heading", "lead", "outcomes", "shape",
                             "fingerprint", "maps_to", "objectives", "objectives_heading", "objectives_lead",
                             "objectives_fingerprint", "named_by", "college", "college_id", "match", "coci_title",
                             "confidence", "flags", "why_none", "versions"}
    extra = set().union(*[set(r) for r in rs]) - allowed
    assert not extra, extra
    assert by_id(rs)[1]["description"] == "A made-up course.", by_id(rs)[1]


@check("the SLOs are outcomes[].name; objectives lose eLumen's place prefix and keep their printed numbers")
def _():
    rs = by_id(rows())
    assert rs[1]["outcomes"] == ["Draw a part.", "Read a print."] and rs[1]["shape"] == "list"
    assert rs[1]["objectives"] == ["1. Use the tools."], rs[1]["objectives"]
    assert rs[2]["objectives"] == ["Recognize shapes.", "Produce words."], rs[2]["objectives"]
    assert rs[5]["objectives"] == ["3-D maps of an era."], rs[5]["objectives"]
    assert rs[1]["fingerprint"] == R.fingerprint(rs[1]["outcomes"])
    assert rs[1]["units"] == 3 and rs[1]["units_max"] == 3


@check("the join: control number 95, code and title 90, norm_code only 45, no match 30 and kept")
def _():
    rs = by_id(rows())
    assert (rs[1]["confidence"], rs[1]["match"], rs[1]["code"]) == (95, "control_number", "EGD TEK 101"), rs[1]
    assert (rs[2]["confidence"], rs[2]["match"], rs[2]["code"]) == (90, "code_title", "A S L 001"), rs[2]
    assert rs[4]["confidence"] == 45 and "code_norm_only" in rs[4]["flags"] and "missing_objectives" in rs[4]["flags"]
    assert rs[5]["confidence"] == 30 and "no_code_match" in rs[5]["flags"] and rs[5]["code"] == "HIST 099", rs[5]
    got = R.confidence_of("EGD TEK 101", "Something Else", None, "los_angeles_pierce", ACTIVE, COCI)
    assert got["confidence"] == 70 and "title_differs" in got["flags"], got
    assert R.join_key("PLNT SC 710") == "PLNTSC|710" and R.join_key("A S L001") == R.join_key("ASL 1") == "ASL|1"
    assert R.join_key("ITALIAN 001") == "ITALIAN|1" and R.join_key("ESL NC 016CE") == "ESLNC|16CE"


@check("a control number absent or unknown to COCI caps a code and title join at 70, flagged; the summary counts")
def _():
    gone = R.confidence_of("A S L 001", "American Sign Language I", None, "los_angeles_pierce", ACTIVE, COCI)
    assert gone["confidence"] == 70 and "control_number_absent" in gone["flags"], gone
    odd = R.confidence_of("A S L 001", "American Sign Language I", "CCC999999999", "los_angeles_pierce", ACTIVE, COCI)
    assert odd["confidence"] == 70 and "control_number_unknown" in odd["flags"], odd
    known = R.confidence_of("A S L 001", "American Sign Language I", "CCC000000002", "los_angeles_pierce", ACTIVE, COCI)
    assert known["confidence"] == 90 and not any(f.startswith("control_number_") for f in known["flags"]), known
    summ = R.summarize([{"college": "C", "flags": ["control_number_absent"]},
                        {"college": "C", "flags": ["control_number_unknown"]}, {"college": "C", "flags": []}])
    assert summ["control_number_absent_unknown"] == {"C": {"absent": 1, "unknown": 1}}, summ


@check("a control number COCI files under another district college routes the row there, flagged, tenant kept")
def _():
    rs = by_id(rows())
    hist = rs[7]
    assert (hist["college"], hist["tenant"], hist["confidence"], hist["match"]) == (
        "Los Angeles City College", "wlac", 95, "control_number"), hist
    assert "tenant_college_differs" in hist["flags"], hist["flags"]
    asl = rs[8]
    assert asl["college"] == "Los Angeles Pierce College" and asl["confidence"] == 30, asl
    assert "control_other_college" in asl["flags"] and "tenant_college_differs" not in asl["flags"], asl["flags"]
    # The same code and title with Pierce's own control number scores 90.
    assert rs[2]["confidence"] == 90 and "control_other_college" not in rs[2]["flags"]


@check("a control number COCI files elsewhere yields to the tenant when only the tenant's records carry the code (S770)")
def _():
    active = dict(ACTIVE, west_los_angeles={"by_key": {"ART|38": "ART 038"}, "by_norm": {}})
    coci = dict(COCI, ctrl_college=dict(COCI["ctrl_college"], CCC000000038=COCI["ctrl_college"]["CCC000000007"]))
    col, conf, flags = R.scored("ART 038", "Asian Art", "CCC000000038", COLLEGES["wlac"], active, coci)
    assert col["slug"] == "west_los_angeles" and flags == ["coci_control_elsewhere"], (col, flags)
    assert conf["record_code"] == "ART 038", conf
    # The routed college holding the code keeps the route (row 7, City's HIST 099).
    col, conf, flags = R.scored("HIST 099", "A History", "CCC000000007", COLLEGES["wlac"], ACTIVE, COCI)
    assert col["slug"] == "los_angeles_city" and flags == ["tenant_college_differs"], (col, flags)


@check("no outline is dropped: each course is one row, an older version is counted, a hard stop is kept")
def _():
    rs = rows()
    assert sorted(r["course_id"] for r in rs) == [1, 2, 4, 5, 6, 7, 8], [r["course_id"] for r in rs]
    asl = by_id(rs)[2]
    assert asl["versions"] == 2 and asl["outcomes"] == ["Sign a greeting."], asl
    stop = by_id(rs)[6]
    assert stop["why_none"] and stop["confidence"] == 0 and "missing_slos" in stop["flags"], stop
    assert R.row_of({"id": 9, "tenant": "pierce.elumenapp.com"}, COLLEGES, ACTIVE, COCI)["why_none"].startswith("empty")
    unknown = R.row_of(item(10, "nowhere", "X", "1", outline("C", "T", "X", "1", ["s"], [])), COLLEGES, ACTIVE, COCI)
    assert unknown["named_by"] == [] and "college_unknown" in unknown["flags"], unknown


@check("the load takes the filed read: one row per kind, confidence and flags carried, a hard stop skipped")
def _():
    with tempfile.TemporaryDirectory() as tmp:
        head = R.head_of("123456789", R.JsonReader(0), {"pages": 1}, len(ITEMS))
        paths = R.file_read("123456789", rows(), head, os.path.join(tmp, "laccd"))
        old = L.OUT_DIR
        L.OUT_DIR = tmp
        try:
            files = L.read_files("laccd")
            assert sorted(files) == sorted(paths), (files, paths)
            loaded, skipped = L.rows_from(files, "laccd")
        finally:
            L.OUT_DIR = old
    kinds = sorted((r["course_code"], r["kind"]) for r in loaded)
    assert ("EGD TEK 101", "slo") in kinds and ("EGD TEK 101", "objective") in kinds, kinds
    assert all(isinstance(r["confidence"], int) and isinstance(r["flags"], list) for r in loaded), loaded[0]
    hist = [r for r in loaded if r["course_code"] == "HIST 099" and r["college"] == "West Los Angeles College"]
    assert hist and hist[0]["confidence"] == 30 and "no_code_match" in hist[0]["flags"], hist
    assert any(s.get("course_code") == "MATH 200" for s in skipped), skipped
    assert {r["college"] for r in loaded} == {"Los Angeles Pierce College", "West Los Angeles College",
                                              "Los Angeles City College"}
    assert all(r["source_system"] == "elumen" and r["source_kind"] == "course_outline" for r in loaded)
    assert_no_staff(loaded, "loaded rows")


@check("the read never names the self-recall gate except to say it is bypassed")
def _():
    src = open(os.path.join(ROOT, "kb", "_laccd_elumen_read.py")).read()
    assert "rows_recall(" not in src and "bypassed" in src


@check("the LACCD reader calls only the district's public host; a 404 to the long agent tries the short one")
def _():
    calls = []

    def opener(url, ua):
        calls.append((url, ua))
        if url.endswith("robots.txt"):
            return 403, b""
        if ua == R.UA_FULL:
            return 404, b""
        return 200, json.dumps({"_embedded": {"courses": ITEMS[:2]},
                                "pagination": {"total": 2, "totalPages": 1, "limit": 25, "isLastPage": True}}).encode()
    rd = R.JsonReader(0, opener=opener, sleep=lambda s: None)
    got, meta = R.page_list(rd, log=lambda *a, **k: None)
    assert len(got) == 2 and meta["total"] == 2, meta
    assert rd.ua == R.UA_SHORT and "short agent kept" in rd.ua_note, rd.ua_note
    for bad in ("https://auth-prod.elumenapp.com/api/authenticate", "https://api-prod.elumenapp.com/api/authenticate",
                "https://portalapi-laccd.elumenapp.com/private/x"):
        try:
            rd.get(bad)
            raise AssertionError("called " + bad)
        except SystemExit:
            pass
    assert not any("auth" in u for u, _ in calls), calls


@check("a filed read splits under the repo's file cap")
def _():
    big = [{"outcomes": ["x" * 1000]} for _ in range(50)]
    parts = R.split_rows(big, cap=10000)
    assert len(parts) > 1 and sum(len(p) for p in parts) == 50
    assert all(len(json.dumps(p, indent=1)) < 12000 for p in parts)


@check("the migration adds confidence and flags and the load function reads them, insert-only")
def _():
    sql = open(os.path.join(ROOT, "kb", "migrations", "2026-11-29_course_outcomes_confidence.sql")).read()
    assert "add column if not exists confidence smallint" in sql and "add column if not exists flags text[]" in sql
    assert "r->'confidence'" in sql and "r->'flags'" in sql and "on conflict" in sql
    assert not re.search(r"^\s*(update|delete)\b", sql, re.I | re.M)
    assert "revoke all on function public.course_outcomes_load(text, jsonb) from public, anon, authenticated" in sql
    rb = open(os.path.join(ROOT, "kb", "migrations", "2026-11-29_course_outcomes_confidence_rollback.sql")).read()
    assert "drop column if exists confidence" in rb


# The self-recall (#3979's reviewer): COCI's own active-program rows for the nine LACCD colleges, fed back through
# the matcher at their own college, reach 95; fed in at another district college, none scores above 30. Measured
# on the committed program course file and records, 2026-11-29: 6,015 of 6,567 at 95 (0.916); per college 0.899
# (Southwest) to 0.947 (Valley); WLAC's 661 and ELAC's 828 at City all 30. The floors sit just under the measure.
RECALL_FLOOR_ALL = 0.91
RECALL_FLOOR_EACH = 0.89


@check("a hyphen between two digits stands inside the number: KIN 386-1 is the program file's KIN3861, never KIN 1 (S881)")
def _():
    for a, b in (("KIN 386-1", "KIN3861"), ("CINEMA 009-2", "CINEMA0092"), ("JOURNAL 219-3", "JOURNAL2193")):
        assert R.join_key(a) == R.join_key(b), (a, b, R.join_key(a), R.join_key(b))
    assert len({R.join_key(c) for c in ("KIN 386-1", "KIN 392-1", "KIN 301-1", "KIN 386-2", "KIN 1")}) == 5
    assert (R.join_key("KIN-A11"), R.join_key("PLNT SC 710"), R.join_key("A S L001")) == ("KINA|11", "PLNTSC|710", "ASL|1")
    assert (R.hyphen_part("JOURNAL 219-3"), R.hyphen_part("JOURNAL 219"), R.hyphen_part("KIN-A11")) == ("3", None, None)
    act = {"here": {"by_key": {R.join_key("JOURNAL 219-1"): "JOURNAL 219-1"}, "by_norm": {"JOURNAL 219": "JOURNAL 219-1"}}}
    ref = {"slugs": {"here": {"titles": {}, "controls": {"CCC000000001": R.join_key("JOURNAL 219-1")}}},
           "ctrl_college": {"CCC000000001": "111"}, "mis_of_slug": {"here": "111"}}
    for control in (None, "CCC000000001"):   # norm_code drops the part, and a number may name a sibling part
        m = R.confidence_of("JOURNAL 219-3", "Techniques For Staff Editors III", control, "here", act, ref)
        assert m["record_code"] is None and "no_code_match" in m["flags"], (control, m)
    assert R.confidence_of("JOURNAL 219-1", "Techniques", "CCC000000001", "here", act, ref)["confidence"] == 95


@check("the letters after a number are part of it, four of them or a space before them: ANT 001 L is the lab, never ANT 001 (S881)")
def _():
    assert R.join_key("ANT 001 L") == R.join_key("ANT 001L") == "ANT|1L" and R.join_key("ANT 001") == "ANT|1"
    assert R.join_key("MATH 300PLUS") == R.join_key("MATH300PLUS") == "MATH|300PLUS"
    assert R.join_key("PLNT SC 710") == "PLNTSC|710" and R.join_key("ESL PRON") is None
    act = {"here": {"by_key": {R.join_key(c): c for c in ("ANT 001", "ANT 001L")}, "by_norm": {"ANT 001": "ANT 001"}}}
    ref = {"slugs": {"here": {"titles": {}, "controls": {}}}, "ctrl_college": {}, "mis_of_slug": {"here": "111"}}
    m = R.confidence_of("ANT 001 L", "Biological Anthropology Laboratory", None, "here", act, ref)
    assert m["record_code"] == "ANT 001L" and "code_norm_only" not in m["flags"], m


@check("self-recall: in each filed LACCD read, an outline with a hyphenated number is filed under the code it prints; by code AND "
       "title the state's list names one course for at least 94 in 100 of them, and two for none (S881)")
def _():
    import collections
    import glob
    ref, act = R.coci_reference(xlsx=None), R.active_courses()
    state = collections.defaultdict(list)   # (slug, key) -> the titles of the active courses the state lists there
    for slug in R.TENANTS.values():
        doc = json.load(open(os.path.join(ROOT, "kb", "status", "subject_courses", slug + ".json"), encoding="utf-8"))
        at = {c: i for i, c in enumerate(doc["columns"])}
        for subject, rows in doc["codes"].items():
            for r in rows:
                if r[at["control"]]:
                    state[(slug, R.join_key("%s %s" % (subject, r[at["number"]])))].append(r[at["title"]])
    reads = {}
    for path in sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "laccd", "read_*.json"))):
        n, away = reads.setdefault(os.path.basename(path).split("_")[1], (collections.Counter(), []))
        for row in json.load(open(path, encoding="utf-8"))["rows"]:
            if not re.search(r"\d-\d", row["code_printed"] or ""):
                continue
            home = ref["info"][R.TENANTS[row["tenant"]]]
            col, m, _flags = R.scored(row["code_printed"], row["title"], row["control_number"], home, act, ref)
            if R.join_key(m["record_code"] or row["code_printed"]) != R.join_key(row["code_printed"]):
                away.append((col["slug"], row["code_printed"], m["record_code"]))
            both = [t for t in state[(col["slug"], R.join_key(row["code_printed"]))] if R.titles_agree(row["title"], t)]
            n["own" if len(both) == 1 else "two" if both else "not by both"] += 1
    # Southwest's KIN 217-1, Self Defense Skills I, prints the number of its KIN 217, Self-Defense Skills: the same course.
    assert {"46277024152", "53097304408"} <= set(reads), list(reads)
    for run, (n, away) in reads.items():
        assert away == [("los_angeles_southwest", "KIN 217-1", "KIN 217")], (run, away)
        assert sum(n.values()) >= 450 and n["own"] >= 0.94 * sum(n.values()) and n["two"] == 0, (run, dict(n))


@check("a course in the catalog and on the state's list both is one of the college's own, as one on the list alone is (S881)")
def _():
    doc = json.load(open(os.path.join(ROOT, "kb", "status", "subject_courses", "los_angeles_city.json"), encoding="utf-8"))
    at = {c: i for i, c in enumerate(doc["columns"])}
    listed = {r[at["control"]].strip().upper(): r[at["listed"]] for rows in doc["codes"].values() for r in rows
              if r[at["control"]] and r[at["title"]] and r[at["listed"]] in ("COCI", "Both")}
    assert "Both" in listed.values() and set(R.CollegeCourses().get("los_angeles_city")) == set(listed)


@check("the move of 2026-12-31: 678 rows of the filed read go to the code their outline prints, each to a course and kind of its own, "
       "in one UPDATE, and the undo is the same list backward (S881)")
def _():
    import glob
    base = os.path.join(ROOT, "kb", "migrations", "2026-12-31_s881_hyphen_numbers")
    rec = json.load(open(base + "_receipt.json", encoding="utf-8"))
    there, undo = (open(base + end, encoding="utf-8").read() for end in (".sql", "_rollback.sql"))
    printed = {}
    for path in glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "laccd", "read_46277024152_p*of9.json")):
        for r in json.load(open(path, encoding="utf-8"))["rows"]:
            for kind, fp in (("slo", r["fingerprint"]), ("objective", r["objectives_fingerprint"])):
                printed.setdefault((r["college"], kind, fp, r["title"]), set()).add(r["code_printed"])

    def marks(code, confidence, flags):
        return "'%s', %d, %s" % (code, confidence, "array[%s]::text[]" % ",".join("'%s'" % f for f in flags) if flags else "'{}'::text[]")
    homes = set()
    for i, kind, md5, college, title, code, conf, flags, new, new_conf, new_flags in rec["moved"]:
        before, after = marks(code, conf, flags), marks(new, new_conf, new_flags)
        assert "(%d, '%s', '%s', %s, %s)" % (i, md5, college, before, after) in there, (i, code, new)
        assert "(%d, '%s', '%s', %s, %s)" % (i, md5, college, after, before) in undo, (i, code, new)
        assert R.join_key(new) in {R.join_key(c) for c in printed[(college, kind, md5, title)]}, (i, title, code, new)
        homes.add((college, R.join_key(new), kind))
    assert len(rec["moved"]) == len(homes) == 678, (len(rec["moved"]), len(homes))
    for text in (there, undo):
        assert text.count("update public.course_outcomes") == 1 and "one update from one list" in text.lower(), text[:900]


@check("self-recall: COCI's LACCD rows reach 95 at their own college at the floor, and never pass 30 at City")
def _():
    import csv
    import gzip
    ref = R.coci_reference(xlsx=None)
    act = R.active_courses()
    slugs = list(R.TENANTS.values())
    feed = {s: {} for s in slugs}
    with gzip.open(R.PROGRAM_FILE, "rt", encoding="utf-8-sig") as fh:
        for r in csv.DictReader(fh):
            s = ref["slug_of_mis"].get(r["CollegeCode"])
            if s in feed and r["ProgramStatus"] == "Active" and r["CourseStatus"] == "Active":
                feed[s].setdefault(r["CourseControlNumber"].upper(), (r["CrsId"], R.clean(r["Title"])))
    hit = n = 0
    for s in slugs:
        got = [R.confidence_of(code, t, cn, s, act, ref)["confidence"] for cn, (code, t) in feed[s].items()]
        assert got and sum(1 for c in got if c == 95) / len(got) >= RECALL_FLOOR_EACH, (s, len(got))
        hit += sum(1 for c in got if c == 95)
        n += len(got)
    assert hit / n >= RECALL_FLOOR_ALL, (hit, n)
    for src in ("west_los_angeles", "east_los_angeles"):
        worst = max(R.confidence_of(code, t, cn, "los_angeles_city", act, ref)["confidence"]
                    for cn, (code, t) in feed[src].items())
        assert worst <= 30, (src, worst)
        # With the control number blanked, a shared district code and title never reach 90 at City (the reviewer
        # measured 258 of WLAC's and 282 of ELAC's rows at 90 before the cap).
        blank = [R.confidence_of(code, t, None, "los_angeles_city", act, ref) for cn, (code, t) in feed[src].items()]
        assert max(m["confidence"] for m in blank) <= 70, (src, max(m["confidence"] for m in blank))
        assert all("control_number_absent" in m["flags"] for m in blank), src
    # The control number the May 20 course list lacked (City's ASL 001) is in the program file.
    assert ref["ctrl_college"].get("CCC000602851") == "741"
    assert ref["slugs"]["los_angeles_city"]["controls"].get("CCC000602851") == "ASL|1"


@check("the load refuses rows with confidence and flags until the columns exist, and posts nothing")
def _():
    scored = [{"college": "X", "confidence": 90, "flags": []}]
    plain = [{"college": "X"}]
    assert L.scored_columns_problem(plain, "k", probe=lambda p, k: 400) is None
    assert L.scored_columns_problem(scored, "k", probe=lambda p, k: 200) is None
    why = L.scored_columns_problem(scored, "k", probe=lambda p, k: 400)
    assert why and "2026-11-29_course_outcomes_confidence.sql" in why and "nothing was posted" in why, why

    def boom(p, k):
        raise OSError("no route")
    assert "unreachable" in L.scored_columns_problem(scored, "k", probe=boom)
    src = open(os.path.join(ROOT, "kb", "_course_outcomes_load.py")).read()
    main_src = src.split("def main(", 1)[1]
    assert main_src.index("scored_columns_problem(rows, key)") < main_src.index("= posted(rows, a.run, key)"), "probe after the post"


@check("road 2 keeps the newest version of a course, not the first read")
def _():
    old = {**GUEST_COURSES["u1"], "uuid": "old", "publishDate": "2019-01-01", "csloList": [{"name": "Old SLO."}]}
    new = {**GUEST_COURSES["u1"], "uuid": "new", "publishDate": "2024-06-01"}
    rs = R.guest_rows([(new, "https://x/new"), (old, "https://x/old")][::-1], "bakersfield", G_COLLEGE, G_ACTIVE,
                      G_COCI)
    assert len(rs) == 1 and rs[0]["course_id"] == "new" and rs[0]["versions"] == 2, rs
    a = {"startTerm": {"name": "Summer 2024"}}
    b = {"startTerm": {"name": "Fall 2024"}}
    assert R.guest_version_order(b) > R.guest_version_order(a)


# ── Road 2: the eLumen public view ─────────────────────────────────────────────────────────────────────────────
GUEST_COURSES = {
    "u1": {"uuid": "u1", "code": "BIOL B3A", "name": "General Biology", "controlNumber": "CCC000585427",
           "description": "Cells and more.", "csloList": [{"name": "1. Upon successful completion, explain cells."}],
           "courseObjectiveList": [{"name": "Name organelles.", "seq": 2}, {"name": "Use a microscope.", "seq": 1}],
           "profileList": [{"minimumCredit": 4, "maximumCredit": 4, "isDefault": True, "facultyLoad": 1}],
           "creditStatus": "Credit - Degree Applicable", "startTerm": {"name": "Fall 2024"}, "tenant": "x",
           "authorList": [{"firstName": "Pat", "lastName": "Example", "email": "pat.example@college.edu"}]},
    "u2": {"uuid": "u2", "code": "ART B1", "name": "Drawing", "controlNumber": "CCC000000777",
           "csloList": [], "courseObjectiveList": [], "authorList": [{"userName": "pexample"}]},
}
GUEST_LIST = [{"code": "BIOL B3A", "name": "General Biology", "uuid": "u1", "deactivated": False},
              {"code": "ART B1", "name": "Drawing", "uuid": "u2", "deactivated": False},
              {"code": "OLD B9", "name": "Retired", "uuid": "u3", "deactivated": True}]


class FakeGuest:
    def __init__(self, expire_once=False):
        self.calls, self.expire_once = [], expire_once

    def __call__(self, url, headers, body=None):
        path = url.split("elumenapp.com", 1)[1]
        self.calls.append((path, dict(headers), body))
        if path == "/robots.txt":
            return 404, b""
        if path == "/api/authenticate":
            b = json.loads(body.decode())
            assert b["username"] == "anonymous" and b["tenantId"] == "bakersfield.elumenapp.com", b
            return 200, json.dumps({"id_token": TOKEN}).encode()
        assert headers.get("Authorization") == "Bearer " + TOKEN, headers
        assert headers.get("X-Elumen-Tenant") == "bakersfield.elumenapp.com", headers
        if self.expire_once and path == "/program/api/departments":
            self.expire_once = False
            return 401, b""
        if path == "/program/api/departments":
            return 200, json.dumps([{"orgEntityId": 11, "name": "Biology"}]).encode()
        if path.startswith("/curriculum/api/courses/v2?department=11"):
            return 200, json.dumps(GUEST_LIST).encode()
        uuid = path.rsplit("/", 1)[1]
        return 200, json.dumps(GUEST_COURSES[uuid]).encode()


G_COLLEGE = {"slug": "bakersfield", "college": "Bakersfield College", "college_id": 9}
G_ACTIVE = {"bakersfield": {"by_key": {"BIOLB|3A": "BIOL B3A"}, "by_norm": {}}}
G_COCI = {"slugs": {"bakersfield": {"titles": {"BIOLB|3A": "General Biology"},
                                     "controls": {"CCC000585427": "BIOLB|3A"}}},
          "ctrl_college": {"CCC000585427": "521"}, "slug_of_mis": {"521": "bakersfield"},
          "mis_of_slug": {"bakersfield": "521"}, "info": {"bakersfield": G_COLLEGE}}


def guest_walk(expire_once=False):
    fake = FakeGuest(expire_once)
    rd = R.GuestReader(1000, opener=fake, sleep=lambda s: None)
    courses, meta = R.guest_tenant_courses(rd, "bakersfield", log=lambda *a, **k: None)
    return fake, rd, courses, meta


@check("road 2 signs in as the guest, walks departments and courses, skips and counts a deactivated course")
def _():
    fake, rd, courses, meta = guest_walk()
    assert meta["signed_in"] and meta["departments"] == 1 and meta["read"] == 2 and meta["deactivated"] == 1, meta
    assert not any(p.endswith("/u3") for p, _, _ in fake.calls), "read a deactivated course"
    assert rd._token is None, "the token outlived its tenant"
    assert rd.delay >= 1.0 and R.GuestReader(100).delay == 1.0


@check("road 2 signs in again once on a 401")
def _():
    fake, rd, courses, meta = guest_walk(expire_once=True)
    assert [p for p, _, _ in fake.calls].count("/api/authenticate") == 2 and meta["read"] == 2, meta


@check("a tenant whose sign-in fails is recorded and skipped, never retried")
def _():
    n = []

    def opener(url, headers, body=None):
        n.append(url)
        return (404, b"") if url.endswith("robots.txt") else (500, b"")
    rd = R.GuestReader(1000, opener=opener, sleep=lambda s: None)
    courses, meta = R.guest_tenant_courses(rd, "bakersfield")
    assert courses == [] and meta["stopped"] == "sign-in failed" and len(n) == 2, (meta, n)


@check("road 2's filed rows hold no token, no author and no staff key; the join and the no-drop rule hold")
def _():
    fake, rd, courses, meta = guest_walk()
    rs = R.guest_rows(courses, "bakersfield", G_COLLEGE, G_ACTIVE, G_COCI)
    head = R.guest_head("987654321", "bakersfield", "bakersfield", meta)
    assert_no_staff({"head": head, "rows": rs}, "guest rows")
    bio = [r for r in rs if r["code"] == "BIOL B3A"][0]
    assert bio["confidence"] == 95 and bio["objectives"] == ["Use a microscope.", "Name organelles."], bio
    assert bio["outcomes"] == ["1. Upon successful completion, explain cells."] and bio["units"] == 4
    art = [r for r in rs if r["code_printed"] == "ART B1"][0]
    assert art["why_none"] and "no_code_match" in art["flags"] and art["confidence"] == 0, art
    assert head["system"] == "elumen_public_view" and head["source_kind"] == "course_outline"
    with tempfile.TemporaryDirectory() as tmp:
        R.file_read("987654321", rs, head, os.path.join(tmp, "elumen_bakersfield"))
        old = L.OUT_DIR
        L.OUT_DIR = tmp
        try:
            loaded, skipped = L.rows_from(L.read_files("elumen_bakersfield"), "elumen_bakersfield")
        finally:
            L.OUT_DIR = old
        for root, _, files in os.walk(tmp):
            for f in files:
                assert TOKEN not in open(os.path.join(root, f)).read(), f
    assert {(r["course_code"], r["kind"]) for r in loaded} == {("BIOL B3A", "slo"), ("BIOL B3A", "objective")}
    assert all(r["source_system"] == "elumen_public_view" for r in loaded)
    assert any(s.get("course_code") == "ART B1" for s in skipped), skipped


def filed_guest(tmp, rows, complete=True, run="111"):
    folder = os.path.join(tmp, "elumen_bakersfield")
    os.makedirs(folder, exist_ok=True)
    with open(os.path.join(folder, "read_%s_p1of1.json" % run), "w") as f:
        json.dump({"run": run, "complete": complete, "rows": rows}, f)
    return folder


@check("new-only: a course is held by its version id or its printed code alone; an incomplete slice and a row with no SLOs count for nothing")
def _():
    with tempfile.TemporaryDirectory() as tmp:
        folder = filed_guest(tmp, [
            {"status": 200, "course_id": "v1", "code_printed": "BIOL B3A", "code": "BIOL B3A", "outcomes": ["x"]},
            {"status": 200, "course_id": "v2", "code_printed": "ART B1", "code": "ART B1", "outcomes": []},
            # Marin's COUR 168B, filed under the record code COUR 168A by the join: COUR 168A was never read.
            {"status": 200, "course_id": "v3", "code_printed": "COUR 168B", "code": "COUR 168A", "outcomes": ["z"],
             "control_number": "CCC000000168"},
            {"status": 200, "course_id": "v4", "code_printed": "APPR B60-1", "code": "APPR B60-1", "outcomes": ["a"]}])
        filed_guest(tmp, [{"status": 200, "course_id": "v9", "code_printed": "CHEM B1", "outcomes": ["y"]}],
                    complete=False, run="222")
        held = set(R.guest_filed_with_outcomes(folder))
        ctrls = R.guest_filed_controls(folder)
    is_held = lambda c: bool(R.held_keys(c) & held)
    assert is_held({"code": "BIOL B3A", "uuid": "new-version"}) and is_held({"code": "biol b3a", "uuid": "x"})
    assert is_held({"code": "SOMETHING ELSE", "uuid": "v1"}), "a version read before is held by its id"
    assert not is_held({"code": "ART B1", "uuid": "x"}), "a course answered with no SLOs is asked again"
    assert not is_held({"code": "CHEM B1", "uuid": "x"}), "an incomplete slice counts for nothing"
    assert not is_held({"code": "COUR 168A", "uuid": "x"}), "the record code a join gave is never a held key"
    # Bakersfield: join_key reads APPR B60-1 and B67-1 alike, norm_code every APPR B60-x; the printed code does not.
    for new in ("APPR B60-11", "APPR B67-1", "APPR B60-2"):
        assert not is_held({"code": new, "uuid": "x"}), new
    assert ctrls.get("COUR168B") == "CCC000000168", ctrls


@check("new-only: the walk reads whole only a wanted course no filed read holds SLOs for, and counts each skip by its reason")
def _():
    held = {k: "111" for k in R.held_keys({"code": "BIOL B3A", "uuid": "old"})}
    wanted = R.guest_wanted_keys({"by_key": {"BIOLB|3A": "BIOL B3A"}, "by_norm": {}}, "bakersfield", {"ARTB|1"})
    fake = FakeGuest()
    rd = R.GuestReader(1000, opener=fake, sleep=lambda s: None)
    courses, meta = R.guest_tenant_courses(rd, "bakersfield", log=lambda *a, **k: None,
                                           skip=R.guest_new_only_skip(held, wanted, "bakersfield"))
    read = [p for p, _, _ in fake.calls if p.startswith("/curriculum/api/courses/v2/")]
    assert read == ["/curriculum/api/courses/v2/u2"], read
    assert [c["code"] for c, _ in courses] == ["ART B1"] and meta["read"] == 1, meta
    assert meta["skipped"] == {R.SKIP_HELD: 1} and meta["deactivated"] == 1, meta
    # A course neither the records nor the Active programs name is left, and said so.
    only_bio = R.guest_wanted_keys({"by_key": {"BIOLB|3A": "BIOL B3A"}, "by_norm": {}}, "bakersfield")
    fake = FakeGuest()
    rd = R.GuestReader(1000, opener=fake, sleep=lambda s: None)
    courses, meta = R.guest_tenant_courses(rd, "bakersfield", log=lambda *a, **k: None,
                                           skip=R.guest_new_only_skip(held, only_bio, "bakersfield"))
    assert not courses and meta["skipped"] == {R.SKIP_HELD: 1, R.SKIP_NOT_WANTED: 1}, meta
    # ... unless its control number is on an Active program: the listing's own, or the one a filed read recorded
    # for its printed code (Marin's common-numbered BIOL C1001 is COCI's BIOL110).
    for sk in (R.guest_new_only_skip(held, only_bio, "bakersfield", {"CCC000000777"}, {"ARTB1": "CCC000000777"}),):
        assert sk({"code": "ART B1", "uuid": "u2"}) is None
    assert R.guest_new_only_skip(held, only_bio, "bakersfield", {"CCC1"})(
        {"code": "BIOL C1001", "uuid": "n", "controlNumber": "ccc1"}) is None
    # A full read without the mode reads every live course, as before.
    fake, rd, courses, meta = guest_walk()
    assert meta["read"] == 2 and "skipped" not in meta, meta


@check("new-only: the exit code fails a walk that stopped or listed nothing, and passes one that asked nothing")
def _():
    class A:
        tenants, trial, new_only, delay = "bakersfield", 0, True, 1000
    saved = (R.guest_colleges, R.active_courses, R.coci_reference, R.GuestReader, R.guest_tenant_courses,
             R.guest_filed_with_outcomes, R.guest_filed_controls, R.OUT_DIR, R.write)
    try:
        R.guest_colleges = lambda ts: {t: G_COLLEGE for t in ts}
        R.active_courses = lambda slugs: G_ACTIVE
        R.coci_reference = lambda: G_COCI
        R.GuestReader = lambda delay: None
        R.guest_filed_with_outcomes = lambda folder, slug="": {"p:BIOLB3A": "1"}
        R.guest_filed_controls = lambda folder: {}
        wrote = []
        R.write = lambda path, obj: wrote.append(os.path.basename(path))
        with tempfile.TemporaryDirectory() as tmp:
            R.OUT_DIR = tmp
            for meta, want in ((dict(signed_in=True, stopped="departments answered 500", listed=0, read=0, unread=0,
                                     skipped={}), 1),
                               (dict(signed_in=True, stopped=None, listed=0, read=0, unread=0, skipped={}), 1),
                               (dict(signed_in=False, stopped="sign-in failed", listed=0, read=0, unread=0,
                                     skipped={}), 1),
                               (dict(signed_in=True, stopped=None, listed=3, read=0, unread=0,
                                     skipped={R.SKIP_HELD: 2}), 0)):
                R.guest_tenant_courses = lambda rd, t, limit=None, skip=None, per_department=None, m=meta: ([], dict(m, tenant=t))
                assert R.guest_main(A(), "1") == want, (meta, want)
            assert set(wrote) == {"elumen_walk_1_bakersfield.json"}, "two jobs of one run would file one walk: %s" % wrote
            A.tenants = "bakersfield,cabrillo"
            R.guest_main(A(), "1")
            assert wrote[-1] == "elumen_walk_1.json", wrote[-1]
    finally:
        (R.guest_colleges, R.active_courses, R.coci_reference, R.GuestReader, R.guest_tenant_courses,
         R.guest_filed_with_outcomes, R.guest_filed_controls, R.OUT_DIR, R.write) = saved


@check("new-only is a guest full read's mode: refused with a trial or on the LACCD road; the workflow passes it only then")
def _():
    for argv in (["--road", "guest", "--trial", "2", "--tenants", "bakersfield", "--new-only"],
                 ["--road", "laccd", "--full", "--new-only"]):
        try:
            R.main(argv)
        except SystemExit as e:
            assert e.code, argv
        else:
            raise AssertionError("not refused: %s" % argv)
    wf = open(os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), ".github", "workflows",
                           "course-outcomes-read.yml")).read()
    assert "new_only:" in wf and "type: boolean" in wf.split("new_only:", 1)[1][:300], "the dispatch input"
    assert '[ "$ROAD" = guest ] && [ "$MODE" = full ] && [ "$NEW_ONLY" = true ]; then args+=(--new-only)' in wf


@check("road 2 leaves out an objective that only points at an SLO, flags the row, and takes the printed order")
def _():
    # Merced ACTG-04A as the guest view stores it (trial of 2026-12-18): pointers among the entries, seq out of order.
    names = ["C. SLO C", "A. SLO A", "A1. Examine the purpose of GAAP.", "B7. Distinguish capital expenditures.",
             "A4. Distinguish cash-basis accounting.", "B. SLO B", "A10. Identify ethical implications.",
             "A2. Evaluate the framework."]
    course = {"courseObjectiveList": [{"name": n, "seq": i} for i, n in enumerate(names)]}
    dropped = []
    got = R.guest_objectives(course, dropped)
    assert dropped == ["C. SLO C", "A. SLO A", "B. SLO B"], dropped
    assert [g.split(".")[0] for g in got] == ["A1", "A2", "A4", "A10", "B7"], got
    # A heading that says something stays, ahead of its own items (Merced ACTG-51).
    kept = R.guest_objectives({"courseObjectiveList": [{"name": "A1. Basic financial statements.", "seq": 0},
                                                       {"name": "A. Construct basic statements.", "seq": 1}]})
    assert kept == ["A. Construct basic statements.", "A1. Basic financial statements."], kept
    # One unlabeled entry and the list keeps eLumen's order; an SLO named in a sentence is no pointer.
    mixed = [{"name": "B. Use a ledger.", "seq": 0}, {"name": "Name organelles.", "seq": 1},
             {"name": "A. Assess SLO A against the rubric.", "seq": 2}]
    assert R.guest_objectives({"courseObjectiveList": mixed}) == [m["name"] for m in mixed]
    fake, rd, courses, meta = guest_walk()
    bio = dict([c for c, _ in courses if c.get("code") == "BIOL B3A"][0])
    bio["courseObjectiveList"] = list(bio["courseObjectiveList"]) + [{"name": "A. SLO A", "seq": 99}]
    row = R.guest_rows([(bio, "u")], "bakersfield", G_COLLEGE, G_ACTIVE, G_COCI)[0]
    assert R.SLO_POINTER_FLAG in row["flags"] and "A. SLO A" not in row["objectives"], row
    plain = [r for r in R.guest_rows(courses, "bakersfield", G_COLLEGE, G_ACTIVE, G_COCI) if r["code"] == "BIOL B3A"][0]
    assert R.SLO_POINTER_FLAG not in plain["flags"], plain["flags"]


@check("road 2 calls only the public view's own paths at api-prod, and every guest tenant has program records")
def _():
    rd = R.GuestReader(1000, opener=lambda *a, **k: (200, b"{}"), sleep=lambda s: None)
    for bad in ("https://auth-prod.elumenapp.com/x", "https://api-prod.elumenapp.com/admin/users"):
        try:
            rd._call(bad.split("elumenapp.com", 1)[1]) if "api-prod" in bad else rd._guard(bad)
            raise AssertionError("called " + bad)
        except SystemExit:
            pass
    for t, slug in R.GUEST_TENANTS.items():
        assert os.path.isdir(os.path.join(ROOT, "kb", "program_requirements_college", slug, "records")), (t, slug)
    src = open(os.path.join(ROOT, "kb", "_laccd_elumen_read.py")).read()
    assert not re.search(r"open\([^)]*token|print\([^)]*_token", src), "the token reaches a file or a log"


@check("a guest tenant whose catalog pages are filed is the college those pages belong to (S881, the seven, then three more)")
def _():
    seen = {}
    for t, slug in R.GUEST_TENANTS.items():
        for path in glob.glob(os.path.join(ROOT, "kb", "course_outcomes", t, "read_*_p*of*.json")):
            doc = json.load(open(path))
            assert slug in str(doc["slugs"]).split(","), "%s names %s, and %s holds %s" % (t, slug, path, doc["slugs"])
            asked = {m.group(1) for r in doc["rows"] for m in [re.search(r"[?&]tenant=([^&]+)", r.get("report") or "")] if m}
            assert asked <= {t + ".elumenapp.com"}, (path, asked)
            seen[t] = slug
    assert {"cabrillo", "dvc", "mjc", "mission", "lmc", "ltcc", "gocolumbia", "ccc", "siskiyous", "redwoods"} <= set(seen), sorted(seen)


def _two_colleges():
    """Two made-up colleges, one course on an active program at each, and the state's active course list for both."""
    info = {s: {"slug": s, "college": n, "college_id": i} for s, n, i in (("here", "Here College", 1), ("there", "There College", 2))}
    ref = {"slugs": {"here": {"titles": {}, "controls": {"CCC000000001": R.join_key("WELD 10")}}, "there": {"titles": {}, "controls": {}}},
           "ctrl_college": {"CCC000000001": "111", "CCC000000009": "222"}, "slug_of_mis": {"111": "here", "222": "there"},
           "named": {"CCC000000001": (R.join_key("WELD 10"), "Welding"), "CCC000000009": (R.join_key("PD 9"), "Product Design")},
           "mis_of_slug": {"here": "111", "there": "222"}, "info": info,
           "courses": {"here": {"CCC000000002": "Ethics in Justice", "CCC000000003": "Pipe Welding"}, "there": {"CCC000000009": "Product Design"}}}
    act = {s: {"by_key": {R.join_key(c): c for c in cs}, "by_norm": {}} for s, cs in (("here", ["WELD 10", "WELD 20"]), ("there", []))}
    return info, ref, act


@check("ACTIVE, IN NO PROGRAM: a number on the college's own active list ranks 90, flagged; one on no list stays at 30")
def _():
    info, ref, act = _two_colleges()
    m = R.confidence_of("ADJ 160", "Ethics in Justice", "CCC000000002", "here", act, ref)
    assert (m["match"], m["confidence"], m["flags"], m["record_code"]) == ("control_number_coci", 90, ["outside_active_programs"], None), m
    assert R.confidence_of("ADJ 161", "Ethics", "CCC000000077", "here", act, ref)["confidence"] == 30
    assert R.confidence_of("ADJ 160", "Product Design", "CCC000000009", "here", act, ref)["confidence"] == 30, "another college's number was lifted"
    assert R.confidence_of("ADJ 160", "Ethics in Justice", "CCC000000002", "here", act, {k: v for k, v in ref.items() if k != "courses"})["confidence"] == 30


@check("OUTSIDE ACTIVE PROGRAMS is the state's word: a course its program file lists, by number or by code, never carries the flag")
def _():
    # STMFT 111 at Diablo Valley College: on an Active program in the state's file, on no program record of ours (S881).
    info, ref, act = _two_colleges()
    ref["slugs"]["here"]["program_controls"] = {"CCC000000001", "CCC000000002"}
    m = R.confidence_of("ADJ 160", "Ethics in Justice", "CCC000000002", "here", act, ref)
    assert (m["match"], m["confidence"], m["flags"], m["record_code"]) == ("control_number_coci", 90, [], None), m
    assert R.confidence_of("WELD 30", "Pipe Welding", "CCC000000003", "here", act, ref)["flags"] == ["outside_active_programs"]
    ref["slugs"]["here"]["titles"][R.join_key("PD 9")] = "Product Design"
    assert R.number_set_aside("PD 9", "Product Design", info["here"], act, ref)["flags"] == ["outside_active_programs"]
    ref["slugs"]["here"]["program_keys"] = {R.join_key("PD 9")}
    m = R.number_set_aside("PD 9", "Product Design", info["here"], act, ref)
    assert (m["match"], m["confidence"], m["flags"]) == ("code_title", 70, []), m


@check("A CODE JOIN reads its title from the active list when the program file has none: 90 when they agree, 70 when they differ")
def _():
    info, ref, act = _two_colleges()
    m = R.confidence_of("WELD 20", "Pipe Welding", "CCC000000003", "here", act, ref)
    assert (m["confidence"], m["record_code"], m["flags"]) == (90, "WELD 20", []), m
    m = R.confidence_of("WELD 20", "Floral Arrangement", "CCC000000003", "here", act, ref)
    assert m["confidence"] == 70 and "title_differs" in m["flags"], m


@check("A NUMBER THAT NAMES ANOTHER COURSE elsewhere is the outline's mistake: the college that filed it keeps it")
def _():
    info, ref, act = _two_colleges()
    col, m, flags = R.scored("PE 11MR", "Soccer Skills", "CCC000000009", info["here"], act, ref)
    assert col["slug"] == "here" and flags == ["coci_control_elsewhere"] and m["confidence"] == 30, (col, m, flags)
    col, m, flags = R.scored("PD 1", "Product Design", "CCC000000009", info["here"], act, ref)
    assert col["slug"] == "there" and flags == ["tenant_college_differs"] and m["confidence"] == 90, (col, m, flags)


@check("GUARD: the other college holding the course the number names is no second signal: with neither the title nor the code "
       "agreeing the outline stays with the college that published it, and either one agreeing keeps the route (S881)")
def _():
    info, ref, act = _two_colleges()
    number, auto = "CCC000572195", R.join_key("AUTO 350")   # Rio Hondo's AUTO 350, on an active program there
    ref["slugs"]["there"] = {"titles": {auto: "Selling Cars"}, "controls": {number: auto}}
    ref["ctrl_college"][number], ref["named"][number] = "222", (auto, "Selling Cars")
    act["there"]["by_key"][auto] = "AUTO 350"
    physics = ("PHYS 113", "Problem Solving for Physics 103", number)   # Modesto's outline prints that number
    col, m, flags = R.scored(*physics, info["here"], act, ref)
    assert (col["slug"], flags, m["confidence"], m["flags"]) == ("here", ["coci_control_elsewhere"], 30, ["no_code_match"]), (col, m, flags)
    # The number says nothing about this course, so the code and the title decide, and alone they stop at 70.
    ref["slugs"]["here"]["titles"][R.join_key("PHYS 113")] = "Problem Solving for Physics 103"
    col, m, flags = R.scored(*physics, info["here"], act, ref)
    assert (col["slug"], m["match"], m["confidence"], m["flags"], m["record_code"]) == ("here", "code_title", 70, ["outside_active_programs"], None), m
    act["here"]["by_key"][R.join_key("PHYS 113")] = "PHYS 113"
    col, m, flags = R.scored(*physics, info["here"], act, ref)
    assert (col["slug"], m["record_code"], m["confidence"], m["flags"]) == ("here", "PHYS 113", 70, []), m
    for code, title in (("AUTO 350", "Automotive Sales and Service"), ("AUT 35", "Selling Cars")):
        col, m, flags = R.scored(code, title, number, info["here"], act, ref)
        assert col["slug"] == "there" and flags == ["tenant_college_differs"] and m["record_code"] == "AUTO 350", (code, col, m, flags)
    # A filed read scored again moves the row home and keeps the outline's words.
    row = {"tenant": "t", "code_printed": "PHYS 113", "code": "AUTO 350", "title": physics[1], "control_number": number, "why_none": None,
           "outcomes": ["Solve problems."], "match": "control_number", "confidence": 95, "flags": ["missing_objectives", "tenant_college_differs"],
           "college": "There College", "college_id": 2, "named_by": ["there"], "coci_title": "Selling Cars"}
    assert R.settle_guest([row], {"t": info["here"]}, act, ref) == {("control_number", 95, "code_title", 70): 1}
    assert (row["college"], row["code"], row["named_by"], row["outcomes"]) == ("Here College", "PHYS 113", ["here"], ["Solve problems."]), row
    assert row["flags"] == ["missing_objectives", "coci_control_elsewhere"], row["flags"]


@check("the ten courses live under another college's outline on 2026-12-31: six of the outlines go home, four stay (S881)")
def _():
    # The outline as printed; the course its number names on the state's list (Napa's is a closed one); where it belongs.
    ten = [("PUBSERV 155", "Custodial Report Writing III", "AUTO 205", "General Motors Braking Systems", "home"),
           ("FTVM 49", "Film, Television and Media Arts Independent Study", "HORT 112", "Plant Propagation and Production: Summer and Fall", "home"),
           ("JOURN 106", "Introduction To Broadcast Journalism", "KIN ATH 513", "Intercollegiate Athletics - Swimming and Diving", "home"),
           ("HISTORY 073", "Race & Racism In United States History", "HISTORY 081", "A HISTORY OF WORKING PEOPLE IN THE UNITED STATES I", "home"),
           ("JOURNAL 219-3", "Techniques For Staff Editors III", "MATH 93", "Foundational Mathematics for Statistics", "home"),
           ("BIOL 123H", "Honors Evolution", "PHOT 101", "Film Photography II", "home"),
           ("CHICANO 008", "The Mexican-American In The History Of The United States II", "CHICANO 8", "THE MEXICAN-AMERICAN IN THE HISTORY OF THE UNITED STATES II", "there"),
           ("COMM 122", "Intercultural Communication", "COMM 122", "Intercultural Communication", "there"),
           ("CH DEV 034", "Observing And Recording Children's Behavior", "CH DEV 034", "OBSERVING AND RECORDING CHILDREN'S BEHAVIOR", "there"),
           ("ECOL 10", "Environment-Concepts and Issues", "ECOL 10", "Environment-Concepts and Issues", "there")]
    for code, title, named, named_title, want in ten:
        info, ref, act = _two_colleges()
        ref["ctrl_college"]["CCC000000777"], ref["named"]["CCC000000777"] = "222", (R.join_key(named), named_title)
        col, m, flags = R.scored(code, title, "CCC000000777", info["here"], act, ref)
        assert col["slug"] == {"home": "here", "there": "there"}[want], (code, col, flags)
        assert flags == [{"home": "coci_control_elsewhere", "there": "tenant_college_differs"}[want]], (code, flags)


@check("the move of 2026-12-31: each row's before and after stand in the receipt, the file and its undo alike, and the after is "
       "the reader's own flags and score (S881)")
def _():
    base = os.path.join(ROOT, "kb", "migrations", "2026-12-31_s881_outlines_home")
    rec = json.load(open(base + "_receipt.json", encoding="utf-8"))
    there, undo = (open(base + end, encoding="utf-8").read() for end in (".sql", "_rollback.sql"))

    def held(v):
        return "'%s', '%s', %d, array[%s]::text[]" % (v["college"], v["course_code"], v["confidence"], ",".join("'%s'" % f for f in v["flags"]))
    assert len(rec["moved"]) == 12 and len(rec["outlines"]) == 6, rec["moved"]
    for r in rec["moved"]:
        b, a = held(r["before"]), held(r["after"])
        assert "(%d, '%s', %s, %s)" % (r["id"], r["md5"], b, a) in there and "(%d, '%s', %s, %s)" % (r["id"], r["md5"], a, b) in undo, r
        assert "tenant_college_differs" in r["before"]["flags"] and "tenant_college_differs" not in r["after"]["flags"], r
        assert r["after"]["confidence"] == R.CONF_NO_CONTROL and r["after"]["flags"][0] == "coci_control_elsewhere", r


@check("GUARD: a point stands inside a number. The program file's AED3604 is AED 36.04, and no other AED .04 (S881)")
def _():
    assert R.join_key("AED 36.04") == R.join_key("AED3604") == "AED|3604", R.join_key("AED 36.04")
    printed = ["AED 36.04", "AED 41.04", "AED24.04", "AED 90.04", "AED 4", "KINA 9.62", "KINA 62", "AUTO 53.22", "AUTO 22", "FSAP 72.25"]
    assert len({R.join_key(c) for c in printed}) == len(printed), [R.join_key(c) for c in printed]
    assert R.join_key("ACCT D052.") == "ACCTD|52" or R.join_key("ACCT D052.") is None   # a closing period is no part of a number
    # Three outlines of Cerritos College as printed: under the old key all three joined AED 36.04, the first at 95.
    info, ref, act = _two_colleges()
    titles = {"AED 36.04": ("CCC000497813", "Basic Math Skills for the Building Trades and Construction Industry"),
              "AED 90.04": ("CCC000603321", "Introduction to Automotive Tools and Equipment"),
              "AED 41.04": ("CCC000453029", "IW Architectural III")}
    for code, (number, title) in titles.items():
        ref["ctrl_college"][number], ref["named"][number] = "111", (R.join_key(code), title)
        if code != "AED 41.04":   # on no program
            ref["slugs"]["here"]["controls"][number], act["here"]["by_key"][R.join_key(code)] = R.join_key(code), code
            ref["slugs"]["here"]["titles"][R.join_key(code)] = title
    for code, (number, title) in titles.items():
        m = R.scored(code, title, number, info["here"], act, ref)[1]
        assert (m["record_code"] or code) == code, (code, m)
    # Every filed West Valley outline with a point reads as the course its control number names, save one whose number lost
    # a closing zero in the state's spreadsheet (NCPE 1.30).
    real = R.coci_reference(xlsx=None)["named"]
    rows = json.load(open(os.path.join(ROOT, "kb", "course_outcomes", "elumen_westvalley", "read_46312672023_p1of1.json"), encoding="utf-8"))["rows"]
    asked = [(r["code_printed"], real[r["control_number"]][0]) for r in rows
             if re.search(r"\d\.\d", r["code_printed"] or "") and r["control_number"] in real]
    wrong = [(c, k) for c, k in asked if R.join_key(c) != k]
    assert len(asked) >= 60 and not wrong, (len(asked), wrong[:5])


@check("GUARD: a decimal number keeps its first part. Three West Valley outlines stand under their own course, never under the one whose "
       "number ends the same way (S881)")
def _():
    # As filed before December 31: the reader read KINS 6.07 as KINS 7, and Kickboxing stood on a Pilates course.
    ref, act = R.coci_reference(xlsx=None), R.active_courses()
    path = os.path.join(ROOT, "kb", "course_outcomes", "elumen_westvalley", "read_46312672023_p1of1.json")
    rows = {(r["code_printed"], r["title"]): r for r in json.load(open(path, encoding="utf-8"))["rows"]}
    for code, title, stood in (("KINS 6.07", "Kickboxing", "KINS 11.07"), ("KINS 8.04", "Beginning Basketball", "KINS 11.04"),
                               ("KINS 7.10", "Golf - Beginning", "KINS 11.10")):
        assert R.join_key(code) != R.join_key(stood), (code, stood, R.join_key(code))
        r = rows[(code, title)]
        m = R.scored(code, title, r["control_number"], ref["info"]["west_valley"], act, ref)[1]
        assert R.join_key(m["record_code"]) == R.join_key(r["code"]) == R.join_key(code), (code, title, m, r["code"])
        assert (m["match"], m["confidence"], m["flags"]) == ("control_number", 95, []) and R.titles_agree(title, m["coci_title"]), (code, m)


def _neighbors():
    """Here College with the courses of four outlines whose control number is another course's, and of two whose number is theirs."""
    info, ref, act = _two_colleges()
    state = [("CCC000634701", "ADN 200B", "Pharmacology 2"), ("CCC000634702", "ADN 200C", "Pharmacology 3"),
             ("CCC000647917", "AFRS 220", "African Gender Systems"), ("CCC000647918", "AFRS 222", "African Spirituality"),
             ("CCC000000141", "HIST 141", "World History from 1500 to Present"), ("CCC000000140", "HIST 140", "World History to 1500"),
             ("CCC000000015", "NC.COUN-015", "Upgrade to Good Academic Standing"), ("CCC000000112", "STAT C1000E", "Introduction to Statistics"),
             ("CCC000000104", "PSYCH 104", "Social Psychology"), ("CCC000000200", "EDU 200", "EDU 200"), ("CCC000000181", "CA 181", "Professional Baking and Pastry")]
    for number, code, title in state:
        key = R.join_key(code)
        ref["ctrl_college"][number], ref["named"][number] = "111", (key, title)
        ref["slugs"]["here"]["titles"][key], ref["slugs"]["here"]["controls"][number], act["here"]["by_key"][key] = title, key, code
    return info, ref, act


@check("GUARD: an outline that prints the control number of another course of its own college stands under its own code (S881)")
def _():
    info, ref, act = _neighbors()
    for code, title, number in (("ADN 200C", "Pharmacology 3", "CCC000634701"), ("AFRS 222", "African Spirituality", "CCC000647917"),
                                ("HIST 140", "World History to 1500", "CCC000000141")):
        col, m, flags = R.scored(code, title, number, info["here"], act, ref)
        assert (col["slug"], m["record_code"], m["match"], m["confidence"], flags) == ("here", code, "code_title", 70, ["control_other_course"]), (code, m, flags)
    # Canyons' ECON 291 printed the number of a counseling course, and the college's records name no ECON 291.
    col, m, flags = R.scored("ECON 291", "Statistical Methods in Business and Economics", "CCC000000015", info["here"], act, ref)
    assert (m["record_code"], m["confidence"], flags, m["flags"]) == (None, 30, ["control_other_course"], ["no_code_match"]), (m, flags)
    # The number stands: the state renamed the course (a common number), the college renumbered it under one title, or the
    # state's file holds no title to compare.
    for code, title, number, want in (("MATH 112S", "Enhanced Elementary Statistics", "CCC000000112", "STAT C1000E"),
                                      ("PSYC 104", "Social Psychology", "CCC000000104", "PSYCH 104"),
                                      ("EDU 100", "Introduction to the Teaching Profession", "CCC000000200", "EDU 200")):
        col, m, flags = R.scored(code, title, number, info["here"], act, ref)
        assert (m["record_code"], m["match"], m["confidence"], flags) == (want, "control_number", 95, []), (code, m, flags)
    row = {"tenant": "t", "code_printed": "ADN 200C", "code": "ADN 200B", "title": "Pharmacology 3", "control_number": "CCC000634701", "why_none": None,
           "outcomes": ["Name a drug."], "match": "control_number", "confidence": 95, "flags": [], "college": "Here College", "college_id": 1,
           "named_by": ["here"], "coci_title": "Pharmacology 2"}
    assert R.settle_guest([row], {"t": info["here"]}, act, ref) and (row["code"], row["flags"]) == ("ADN 200C", ["control_other_course"]), row
    assert R.settle_guest([row], {"t": info["here"]}, act, ref) == {} and "control_other_course" in R.SCORING_FLAGS


@check("GUARD: a match on one word of the subject never outranks the outline's own control number, never changes the number and never "
       "trades one subject for another (S881)")
def _():
    info, ref, act = _two_colleges()
    here = act["here"]
    for record, code, title, number in (("NC.KPET-212", "KPET 212", "Sports Medicine Clinical Experience", "CCC000449106"),   # College of the Canyons
                                        ("T ART 161", "ART 161", "Painting II", "CCC000341846")):                             # Glendale
        here["by_key"][R.join_key(record)] = here["by_norm"][R.norm_code(record)] = record
        assert here["by_norm"].get(R.norm_code(code)) == record, (code, "the two no longer share a word and a number")
        ref["ctrl_college"][number], ref["named"][number] = "111", (R.join_key(code), title)
        m = R.scored(code, title, number, info["here"], act, ref)[1]
        assert (m["record_code"], "code_norm_only" in m["flags"]) == (None, False), (code, m)
        m = R.scored(code, title, None, info["here"], act, ref)[1]   # with no number, the word is all there is
        assert (m["record_code"], m["flags"]) == (record, ["control_number_absent", "code_norm_only", "title_unchecked"]), (code, m)
    # Two courses that share the last word and the first digits: Los Angeles Southwest, Pierce and Mission, and Porterville.
    for record, code in (("POL SCI 002", "ENV SCI 002"), ("ANML SC 185", "PLNT SC 185"), ("ESL NC 125CE", "MATH NC 125CE"), ("EL2 P90Z", "EL2 P060")):
        here["by_key"][R.join_key(record)] = here["by_norm"][R.norm_code(record)] = record
        assert R.norm_code(code) == R.norm_code(record), (code, record)
        assert R.confidence_of(code, "A Title", None, "here", act, ref)["record_code"] is None, (code, record)
        assert R.confidence_of(record, "A Title", None, "here", act, ref)["record_code"] == record
    assert R.drops_a_word("SC 710", "ANML SC 710") and R.drops_a_word("ESL PRON", "ESL 1") and not R.drops_a_word("SC 710", "ANML SC 711")


@check("GUARD: two parts of a sequence are two courses, and a code with no number names none (S881)")
def _():
    info, ref, act = _two_colleges()
    for number, code, title in (("CCC000596623", "MATH 228B", "Statistics Pathway Part II"), ("CCC000602087", "VOC ED 411CE", "Vocational English as a Second Language B")):
        key = R.join_key(code)
        ref["ctrl_college"][number], ref["named"][number] = "111", (key, title)
        ref["slugs"]["here"]["controls"][number], act["here"]["by_key"][key] = key, code
    for code, title, number in (("MATH 228A", "Statistics Pathway Part I", "CCC000596623"),                         # Los Angeles Southwest
                                ("VOC ED 412CE", "Vocational English As A Second Language C", "CCC000602087")):     # West Los Angeles
        _col, m, flags = R.scored(code, title, number, info["here"], act, ref)
        assert (m["record_code"], flags) == (None, ["control_other_course"]), (code, m, flags)
    # One part in two styles, and a course renumbered under its own title, keep the number.
    assert not R.other_part("Futsal I", "Futsal 1") and R.other_part("Futsal I", "Futsal 2") and not R.other_part("Jazz Band", "Jazz Band II")
    assert R.scored("MATH 128B", "Statistics Pathway Part 2", "CCC000596623", info["here"], act, ref)[1]["record_code"] == "MATH 228B"
    # Los Angeles Harbor: the program file gives the number to JOURNAL 218-1, the list of active courses titles it as the outline does.
    number = "CCC000598289"
    ref["named"][number], ref["courses"] = (R.join_key("JOURNAL 218-1"), "Practical Editing I"), {"here": {number: "Practical Editing III"}}
    assert not R.neighbors_number("JOURNAL 218-3", "Practical Editing III", number, info["here"], ref)
    assert R.neighbors_number("JOURNAL 218-2", "Practical Editing II", number, info["here"], ref)
    # The state's file lists VOC ED 411CE's number first as "VocationalEd", under two other titles.
    assert R.coci_reference(xlsx=None)["named"]["CCC000602087"] == ("VOCED|411CE", "Vocational English as a Second Language B")


@check("the move of 2026-12-31: 169 rows of 87 outlines at 15 colleges leave another course's page for the course their outline prints; the filed "
       "reads agree, a swap never meets the unique key, and the undo is the same list backward (S881)")
def _():
    import glob
    base = os.path.join(ROOT, "kb", "migrations", "2026-12-31_s881_own_course")
    rec = json.load(open(base + "_receipt.json", encoding="utf-8"))
    there, undo = (open(base + end, encoding="utf-8").read() for end in (".sql", "_rollback.sql"))
    filed, outlines, before, homes, links = {}, set(), set(), set(), set()
    for source in rec["source"]:
        folder, run = source.rstrip(")").split(" (read ")
        for path in glob.glob(os.path.join(ROOT, folder, "read_%s_p*.json" % run)):
            for r in json.load(open(path, encoding="utf-8"))["rows"]:
                for kind, fp in (("slo", r["fingerprint"]), ("objective", r["objectives_fingerprint"])):
                    filed.setdefault((r["college"], r["code"], kind, fp, r["title"]), []).append(r)

    def marks(code, confidence, flags):
        return "'%s', %d, %s" % (code, confidence, "array[%s]::text[]" % ",".join("'%s'" % f for f in flags) if flags else "'{}'::text[]")
    for i, kind, md5, college, title, code, conf, flags, new, new_conf, new_flags in rec["moved"]:
        old, now = marks(code, conf, flags), marks(new, new_conf, new_flags)
        assert "(%d, '%s', '%s', %s, %s)" % (i, md5, college, old, now) in there, (i, code, new)
        assert "(%d, '%s', '%s', %s, %s)" % (i, md5, college, now, old) in undo, (i, code, new)
        assert R.join_key(code) != R.join_key(new), (i, code, new)
        [r] = filed[(college, new, kind, md5, title)]   # a load from the filed read puts the outline where the live row stands
        assert R.join_key(new) == R.join_key(r["code_printed"]) and (r["confidence"], r["flags"]) == (new_conf, new_flags), (i, r["code_printed"], new)
        outlines.add((college, r["course_id"]))
        links.add((r["report"], kind, md5))
        before.add((college, R.join_key(code), kind))
        homes.add((college, R.join_key(new), kind))
    assert (len(rec["moved"]), len(homes), len(outlines)) == (169, 169, 87), (len(rec["moved"]), len(homes), len(outlines))
    # Ten rows take the place another moved row leaves (MUSIC 212 and 213 trade theirs, CIS 193, 192 and 194 pass theirs along).
    # The unique key (college, course_code, source_url, kind, fingerprint) holds each outline's own link, so none meets another on the way.
    assert len(before & homes) == rec["permutation"]["rows_that_take_a_place_another_moved_row_leaves"] == 10, sorted(before & homes)
    assert len(links) == 169, len(links)
    for text in (there, undo):
        assert text.count("update public.course_outcomes") == 1 and "one update from one list" in text.lower() and "o.id = t.id" in text, text[:900]


# Outlines that stand on a code they do not print, under a state title unlike their own, each opened on December 31, 2026 (S881).
# A new read may bring one more: open the outline and the state's line, and add it here when they are one course.
# Most took a statewide common number, which brings its own title: ART 101 and ARTH C1100.
ONE_COURSE_TWO_TITLES = {
    "Cerritos College": "ART 101, HIST 102, HIST 103, MATH 112S, SOC 101, "
                        # Old outlines that print AS before the code and shorten, misspell or leave out the title.
                        "AS ACCT100, AS ACCT 131, AS BA 101, AS CA101, AS LAW 101, AS LIBR 100, AS PHYS201",
    "Cerro Coso Community College": "ENGL C101, HIST C132, MATH C121, MATH C121H, PSYC C101, SPCH C101",
    "Coalinga College": "ART 016A, BIOL C1000",
    "De Anza College": "BUS D050.",   # Nonprofit Organizations and Nonprofit Corporations
    "Glendale Community College": "ARTH C1100, ARTH C1100H, ARTH C1200, ARTH C1200H, ENGL C1002, ENGL C1002H",
    "Lemoore College": "HIST C1001, MATH C2220",
    "Los Angeles Pierce College": "ARTH C1100, ARTH C1200",
    "Los Angeles Southwest College": "ANTH C1001L",   # the number of its ANTHRO 111, Laboratory in Human Biological Evolution
    "Los Angeles Trade Technical College": "ARTH C1100, ARTH C1200, ECON C2001, ECON C2002, ENGL C1000E, HIST C1001, HIST C1002",
    "Mendocino College": "ANTH C1001, ARTH C1100, ASTR C1001L, BIOL C1001, EDU 100",   # the state titles EDU 200 "EDU 200"
    "Merced College": "ART -01, BIOL -01, HIST 17B, HIST 17BH",
    "West Los Angeles College": "ARTH C1200",   # not settled: it prints the number of ART 101, and ARTH C1100 that of ART 102
    "Yuba College": "BIOL C1001L",
}


@check("EVERY filed eLumen outline stands on the code it prints or where today's reader puts it, and on a code it does not print the state's "
       "title is the outline's. A mended reader settles the filed reads (--settle) and moves the live rows in the same change (S881)")
def _():
    import glob
    import openpyxl  # noqa: F401 (the state's whole course list, as a read uses it; the lints job installs it)
    # These two print the number of CDEV 298A and of ATEC 138. The state lists neither printed code, and the college's public view
    # lists no outline of the other course, so the college renumbered and retitled one course.
    stay = {("Santiago Canyon College", "CDEV 298"), ("Solano Community College", "ATEC 131B")}
    known = {(college, code) for college, codes in ONE_COURSE_TWO_TITLES.items() for code in codes.split(", ")} | stay
    ref, act, homes, away, other, n = R.coci_reference(), R.active_courses(), R.district_colleges(), [], [], 0
    homes.update(R.guest_colleges(R.GUEST_TENANTS))
    for path in sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "*", "read_*.json"))):
        folder = os.path.basename(os.path.dirname(path))
        if folder != "laccd" and not folder.startswith("elumen_"):
            continue
        for r in json.load(open(path, encoding="utf-8"))["rows"]:
            n += 1
            col, m, _flags = R.scored(r["code_printed"], r["title"], r["control_number"], homes[r["tenant"]], act, ref)
            me, printed, filed = (r["college"], r["code_printed"]), R.join_key(r["code_printed"]), R.join_key(r["code"])
            line = (folder, r["college"], r["code_printed"], r["title"], "filed under", r["code"], m["coci_title"])
            if (col["college"] != r["college"] or filed not in (printed, R.join_key(m["record_code"] or r["code_printed"]))) and me not in stay:
                away.append(line)
            elif filed != printed and me not in known and (not R.titles_agree(r["title"], m["coci_title"]) or R.other_part(r["title"], m["coci_title"])):
                other.append(line)
    assert n >= 39000 and not away, (n, len(away), away[:5])
    assert not other, (len(other), other[:5])


@check("GUARD: outlines that print one control number are versions of one course only where the number is that course's (S881)")
def _():
    info, ref, act = _neighbors()

    def made(uuid, code, title, number, day):
        return ({"uuid": uuid, "code": code, "name": title, "controlNumber": number, "publishDate": day, "csloList": [{"name": "Do a thing."}],
                 "courseObjectiveList": []}, "https://x.example.edu/" + uuid)
    # The number of CA 181 on its own two versions and on two art courses; ADN 200C's newer outline on ADN 200B's number; the
    # twelve Ys that stand where the number belongs on 45 outlines of Cerritos College.
    rows = R.guest_rows([made("a1", "CA 181", "Professional Baking and Pastry", "CCC000000181", "2019-01-01"),
                         made("a2", "CA 181", "Professional Baking and Pastry", "CCC000000181", "2024-01-01"),
                         made("b1", "ART 10A", "Drawing", "CCC000000181", "2025-01-01"),
                         made("b2", "ART 10B", "Painting", "CCC000000181", "2025-01-01"),
                         made("c1", "ADN 200B", "Pharmacology 2", "CCC000634701", "2022-01-01"),
                         made("c2", "ADN 200C", "Pharmacology 3", "CCC000634701", "2023-01-01"),
                         made("d1", "CA 180", "Introduction to Baking Skills", "YYYYYYYYYYYY", "2023-01-01"),
                         made("d2", "LAW 104", "Advanced Legal Research", "YYYYYYYYYYYY", "2023-01-01"),
                         made("e1", "MATH 112", "Elementary Statistics", "CCC000000112", "2020-01-01"),
                         made("e2", "STAT C1000E", "Introduction to Statistics", "CCC000000112", "2025-01-01")], "t", info["here"], act, ref)
    got = {r["code"]: (r["course_id"], r["versions"]) for r in rows}
    assert got == {"CA 181": ("a2", 2), "ART 10A": ("b1", 1), "ART 10B": ("b2", 1), "ADN 200B": ("c1", 1), "ADN 200C": ("c2", 1),
                   "CA 180": ("d1", 1), "LAW 104": ("d2", 1), "STAT C1000E": ("e2", 2)}, got


@check("GUARD: the district's list keeps the outline of each course where two courses print one control number (S881)")
def _():
    info, ref, act = _neighbors()
    here = {"here": info["here"]}
    for number, code, title in (("CCC000548969", "DANCETQ 121", "Jazz Dance Techniques I"), ("CCC000000227", "STAT C1000", "Introduction to Statistics")):
        ref["ctrl_college"][number], ref["named"][number] = "111", (R.join_key(code), title)

    def made(iid, subj, num, title, number, day, slo, status="APPROVED"):
        return item(iid, "here", subj, num, outline(number, title, subj, num, [slo], []), date=day, status=status)
    # DANCETQ 122's SLO and number are the ones its outline prints (run 46277024152); the outline of 121 is made up.
    jazz = "1. Perform a given elementary jazz dance combination to musical accompaniment."
    rows = R.build_rows([made(1, "DANCETQ", "121", "Jazz Dance Techniques I", "CCC000548969", "2021-01-01", "Made up: name a jazz step."),
                         made(2, "DANCETQ", "122", "Jazz Dance Techniques II", "CCC000548969", "2023-01-01", jazz),
                         made(3, "DANCETQ", "122", "Jazz Dance Techniques II", "CCC000548969", "2018-01-01", "An older outline."),
                         # One course, renumbered: the newest outline alone. A later draft never stands for it.
                         made(4, "MATH", "227", "Statistics", "CCC000000227", "2019-01-01", "An older outline."),
                         made(5, "STAT", "C1000", "Introduction to Statistics", "CCC000000227", "2025-01-01", "Read a graph."),
                         made(6, "STAT", "C1000", "Introduction to Statistics", "CCC000000227", "2026-01-01", "A draft.", "DRAFT"),
                         # No number, and a number the state does not know: the code tells the courses apart.
                         made(7, "KIN", "046-1", "Adapted Strength Training I", "", "2023-01-01", "Lift."),
                         made(8, "KIN", "046-1", "Adapted Strength Training I", "", "2020-01-01", "An older outline."),
                         made(9, "MUSIC", "248", "Music Notation: Sibelius Fundamentals", "CCC00061036", "2023-01-01", "Set a score."),
                         made(10, "MUSIC", "249", "Music Notation: Advanced", "CCC00061036", "2022-01-01", "Arrange a score.")], here, act, ref)
    got = {r["code_printed"]: (r["course_id"], r["versions"], r["outcomes"][0]) for r in rows}
    assert got == {"DANCETQ 121": (1, 1, "Made up: name a jazz step."), "DANCETQ 122": (2, 2, jazz), "STAT C1000": (5, 3, "Read a graph."),
                   "KIN 046-1": (7, 2, "Lift."), "MUSIC 248": (9, 1, "Set a score."), "MUSIC 249": (10, 1, "Arrange a score.")}, got
    assert {r["code_printed"]: r["code"] for r in rows if r["code_printed"].startswith("DANCETQ")} == {"DANCETQ 121": "DANCETQ 121", "DANCETQ 122": "DANCETQ 122"}


@check("SETTLE scores filed rows again in place: its words and its own flags stay, and a second pass moves nothing")
def _():
    info, ref, act = _two_colleges()
    row = {"tenant": "t", "code_printed": "ADJ 160", "code": "ADJ 160", "title": "Ethics in Justice", "control_number": "CCC000000002", "why_none": None,
           "outcomes": ["Explain ethics."], "match": "none", "confidence": 30, "flags": ["missing_objectives", "no_code_match"], "college": "Here College",
           "college_id": 1, "named_by": ["here"], "coci_title": None}
    assert R.settle_guest([row], {"t": info["here"]}, act, ref) == {("none", 30, "control_number_coci", 90): 1}
    assert row["flags"] == ["missing_objectives", "outside_active_programs"] and row["outcomes"] == ["Explain ethics."], row
    assert R.settle_guest([row], {"t": info["here"]}, act, ref) == {}


@check("a heading is never an SLO or an objective, and SLOs filed at the end of the objectives field become the SLOs (S880)")
def _():
    objs = ["1 - Recognize shapes.", "2 - SLOs:", "3 - 1. Sign a greeting.", "4 - 2. Sign a farewell."]
    made = R.row_of(item(21, "pierce", "A S L", "001", outline("CCC000000002", "American Sign Language I", "A S L", "001",
                                                               [], objs)), COLLEGES, ACTIVE, COCI)
    guest = R.guest_row_of({"uuid": "u1", "code": "A S L 001", "name": "American Sign Language I", "csloList": [],
                            "courseObjectiveList": [{"name": o[4:], "seq": i} for i, o in enumerate(objs)]},
                           "pierce", COLLEGES["pierce"], ACTIVE, COCI, "https://x.example.edu/u1")
    for r in (made, guest):
        assert r["outcomes"] == ["1. Sign a greeting.", "2. Sign a farewell."] and r["shape"] == "list", r
        assert r["objectives"] == ["Recognize shapes."] and "missing_slos" not in r["flags"] and not r["why_none"], r
        assert r["fingerprint"] == R.fingerprint(r["outcomes"]) and r["heading_rule"]["after"] == "moved", r
        assert r["objectives_fingerprint"] == R.fingerprint(r["objectives"]), r
    # Pierce HUMAN 185 files eLumen's own label as its one SLO: the row says it has none.
    made = R.row_of(item(22, "pierce", "A S L", "001", outline("CCC000000002", "American Sign Language I", "A S L", "001",
                                                               ["Expected SLO Performance"], ["Recognize shapes."])),
                    COLLEGES, ACTIVE, COCI)
    assert made["outcomes"] == [] and made["shape"] == "none" and made["fingerprint"] is None and made["heading"] is None, made
    assert "missing_slos" in made["flags"] and made["heading_rule"] == {"slo": ["Expected SLO Performance"]}, made


@check("a field that holds only the mark of an empty field is an empty list, flagged as one, on both roads (S880)")
def _():
    # Southwest files "To be determined" as a course's one SLO or one objective.
    made = R.row_of(item(23, "pierce", "A S L", "001", outline("CCC000000002", "American Sign Language I", "A S L", "001",
                                                               ["To be determined"], ["1 - Recognize shapes."])),
                    COLLEGES, ACTIVE, COCI)
    guest = R.guest_row_of({"uuid": "u2", "code": "A S L 001", "name": "American Sign Language I", "csloList": [{"name": "To be determined"}],
                            "courseObjectiveList": [{"name": "Recognize shapes.", "seq": 1}]},
                           "pierce", COLLEGES["pierce"], ACTIVE, COCI, "https://x.example.edu/u2")
    for r in (made, guest):
        assert r["outcomes"] == [] and r["shape"] == "none" and r["fingerprint"] is None and r["heading"] is None, r
        assert r["objectives"] == ["Recognize shapes."] and "missing_slos" in r["flags"] and not r["why_none"], r
        assert r["page_words"] == {"slo": {"empty": ["To be determined"]}} and "missing_objectives" not in r["flags"], r


@check("GUARD: a trial says which fields the records fill and where an objectives heading stands, and quotes no other text (S881)")
def _():
    record = {"uuid": "u1", "code": "ART 003", "csloList": [{"name": "Draw a hand."}], "courseObjectiveList": [], "equipment": "",
              "authorList": [{"firstName": "Pat", "lastName": "Objective-Example", "email": "pat.example@college.edu"}],
              "additionalParts": [{"title": "Course Objectives", "content": "<ol><li>Mix a gray.</li></ol>", "id": 4}],
              "courseOutline": "<b>Course Objectives by Pat Example</b><p>Objectives:</p>1. Paint a sky. Objective tests, 555-555-5555.",
              "genEdStatusMap": {"Pat Example": "Area C objective"}}
    seen = R.fields_seen([(record, "https://x.example.edu/u1"), (dict(record, additionalParts=[]), "https://x.example.edu/u2")])
    assert seen["filled"]["additionalParts"] == 1 and seen["filled"]["csloList"] == 2, seen["filled"]
    assert "courseObjectiveList" not in seen["filled"] and "equipment" not in seen["filled"], seen["filled"]
    said = {(x["at"], x["heading"]): x for x in seen["objective_lines"]}
    assert said[("additionalParts[].title", "Course Objectives")]["records"] == 1, said
    assert said[("additionalParts[].title", "Course Objectives")]["beside"] == ["content", "id", "title"], said
    assert said[("courseOutline", "Objectives:")]["records"] == 2 and said[("courseOutline", None)]["records"] == 2, said
    assert ("genEdStatusMap.*", None) in said and ("authorList[].lastName", None) in said, said
    text = json.dumps(seen)
    for word in ("Pat", "Example", "example", "college.edu", "Mix", "gray", "Paint", "555", "tests", "Area"):
        assert word not in text, "the trial's report quotes %s: %s" % (word, text)


@check("a trial opens one course a department, so it samples the college; a full read opens every course (S881)")
def _():
    listed = {11: ["a", "b", "c"], 12: ["d", "e"], 13: ["f"], 14: ["g"]}

    class Two:
        def __init__(self):
            self.opened = []

        def sign_in(self, host):
            return True

        def forget(self):
            pass

        def get_json(self, path):
            if path.endswith("/departments"):
                return 200, [{"orgEntityId": k} for k in listed]
            if "department=" in path:
                return 200, [{"uuid": u, "deactivated": u == "a"} for u in listed[int(re.search(r"department=(\d+)", path).group(1))]]
            self.opened.append(path.rsplit("/", 1)[1])
            return 200, {"uuid": self.opened[-1], "code": "X " + self.opened[-1]}
    rd = Two()
    _, meta = R.guest_tenant_courses(rd, "t", limit=3, log=lambda *a, **k: None, per_department=1)
    assert rd.opened == ["b", "d", "f"] and meta["read"] == 3 and meta["deactivated"] == 1, (rd.opened, meta)
    rd = Two()
    R.guest_tenant_courses(rd, "t", log=lambda *a, **k: None)
    assert rd.opened == ["b", "c", "d", "e", "f", "g"], rd.opened
    src = open(os.path.join(ROOT, "kb", "_laccd_elumen_read.py"), encoding="utf-8").read()
    assert "per_department=1 if a.trial else None" in src and '"fields_seen": fields_seen(courses)' in src


def main():
    failed = 0
    for name, fn in checks:
        try:
            fn()
            print("ok   " + name)
        except Exception as exc:  # noqa: BLE001
            failed += 1
            print("FAIL " + name + ": " + repr(exc)[:600])
    print("%d of %d passed" % (len(checks) - failed, len(checks)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
