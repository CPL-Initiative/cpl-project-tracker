#!/usr/bin/env python3
"""Guards for kb/_mtsac_webcms_convert.py and the loader change it needs (S765; COBIx's load note, 2026-12-02).

The failure modes these checks pin: a course code that keeps the extract's trailing space, a source_url that keeps the
"#slo_course_results" fragment (the SLO rows would not attach), an outline listed twice loading twice, an older outline
loading beside the newest, HTML or a repeated item reaching the table, a blank subject guessed, the committed file or
read drifting from the converter, and the loader dropping a course no program record names without a word.
Fixtures are the note's four example courses, read from the committed extract, and made-up records. Pure-stdlib python.
"""
import gzip
import hashlib
import importlib.util
import json
import os
import re
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _mod(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


conv = _mod("mtsac_webcms_convert", "kb/_mtsac_webcms_convert.py")
load = _mod("course_outcomes_load", "kb/_course_outcomes_load.py")
SOURCE = os.path.join(ROOT, conv.SOURCE)
RUN = "20261202215206"
EXAMPLES = {37605: "AABS 1", 43084: "HIST C1001", 40454: "VOC ADJ01", 37814: "FIRE WF103"}

checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


def record(oid, subject, number, objectives, cn="CCC000000001", date="2024-01-01T00:00:00", link=None):
    return {"OutlineID": oid, "_Subject": subject, "_CourseNumber": number, "CourseTitle": "T %s" % oid,
            "ApprovedDate": date, "ControlNumber_CB00": cn, "_CreditType": "Credit", "CourseObjectives": objectives,
            "_SLOLink": link or "https://www.mtsac.edu/slo/index.html?course=%s%%20%s#slo_course_results"
            % (subject, number)}


def run(records, snapshot=(), codes_by_cn=None, slo_codes=None, record_codes=()):
    return conv.convert(records, set(snapshot), codes_by_cn or {}, slo_codes or {}, set(record_codes))


@check("the committed extract is Pedro's file byte for byte inside its gzip: sha256 and 2,123 records")
def _():
    raw = gzip.open(SOURCE, "rb").read()
    assert hashlib.sha256(raw).hexdigest() == conv.SOURCE_SHA256
    assert len(raw) == 7021337 and b"\r\n" in raw[:20], "CRLF must survive (the gzip keeps every byte)"
    assert len(json.loads(raw.decode("utf-8-sig"))) == conv.SOURCE_RECORDS == 2123


@check("the note's four examples (section 6): outline, control number, date, credit type and item count")
def _():
    records = [r for r in json.loads(gzip.open(SOURCE, "rb").read().decode("utf-8-sig")) if r["OutlineID"] in EXAMPLES]
    rows, facts = run(records, snapshot={"CCC000627831", "CCC000384730", "CCC000408050", "CCC000635540"},
                      codes_by_cn={"CCC000384730": {"HIST7", "HISTC1001"}}, slo_codes={"HIST7": "HIST 7"})
    by = {r["code"]: r for r in rows}
    assert sorted(by) == sorted(EXAMPLES.values()), sorted(by)
    want = {"AABS 1": (37605, "CCC000627831", "2021-12-08", "Credit", 25),
            "HIST C1001": (43084, "CCC000384730", "2026-02-18", "Credit", 25),
            "VOC ADJ01": (40454, "CCC000408050", "2024-04-10", "Noncredit", 23),
            "FIRE WF103": (37814, "CCC000635540", None, None, 27)}
    for code, (oid, cn, date, credit, n) in want.items():
        r = by[code]
        assert r["outline_id"] == oid and r["control_number"] == cn, (code, r["outline_id"], r["control_number"])
        assert len(r["objectives"]) == n, (code, len(r["objectives"]))
        if date:
            assert r["approved_date"].startswith(date) and r["credit_type"] == credit, code
        assert r["confidence"] == 50 and conv.MIXED in r["flags"], code
        assert r["objectives_fingerprint"] == load.fingerprint(r["objectives"]), code
    assert conv.RENAMED in by["HIST C1001"]["flags"] and by["HIST C1001"]["slo_codes"] == ["HIST 7"]
    assert by["AABS 1"]["report"] == "https://www.mtsac.edu/slo/index.html?course=AABS%201"
    fire = by["FIRE WF103"]
    assert fire["subject_from_coci"] and fire["report"] == "https://www.mtsac.edu/slo/index.html?course=FIRE%20WF103"
    assert not any("<" in o or "&nbsp;" in o for r in rows for o in r["objectives"]), "HTML reached an item"


@check("a trailing space is trimmed from the number and the link; the #slo_course_results fragment is cut")
def _():
    rows, _ = run([record(1, "AIRC", "50 ", "Explain lift.",
                          link="https://www.mtsac.edu/slo/index.html?course=AIRC%2050 #slo_course_results")])
    assert rows[0]["code"] == "AIRC 50", repr(rows[0]["code"])
    assert rows[0]["report"] == "https://www.mtsac.edu/slo/index.html?course=AIRC%2050", rows[0]["report"]


@check("items: split on ' | ', tags and style blocks stripped, entities decoded, letterless dropped, repeats kept once")
def _():
    text = ("<p>Explain&nbsp;the <strong>water</strong> cycle.</p> | 123 | explain the water cycle. | "
            "<style>p{color:red}</style>Draw a map &amp; label it | &nbsp; | Draw   a map & label it")
    rows, _ = run([record(1, "GEOG", "1", text)])
    assert rows[0]["objectives"] == ["Explain the water cycle.", "Draw a map & label it"], rows[0]["objectives"]


@check("an outline listed twice is one row with both control numbers; different text under one id stops the run")
def _():
    a = record(7, "BIO", "1", "Name a cell.", cn="CCC000000007")
    b = dict(a, ControlNumber_CB00="CCC000000008")
    rows, facts = run([a, b])
    assert len(rows) == 1 and rows[0]["control_numbers"] == ["CCC000000007", "CCC000000008"]
    assert facts["two_cb00_outlines"] == [{"outline_id": 7, "course_code": "BIO 1",
                                           "control_numbers": ["CCC000000007", "CCC000000008"]}]
    try:
        run([a, dict(b, CourseObjectives="Something else.")])
    except SystemExit:
        pass
    else:
        raise AssertionError("two texts under one outline id must stop the conversion")


@check("a course with two outlines loads the newest ApprovedDate; the older is held in the receipt")
def _():
    old = record(10, "CHEM", "1", "Old item.", date="2020-01-01T00:00:00")
    new = record(11, "CHEM", "1", "New item.", date="2025-06-01T00:00:00")
    rows, facts = run([new, old])
    assert len(rows) == 1 and rows[0]["outline_id"] == 11 and rows[0]["objectives"] == ["New item."]
    assert facts["older_outlines_held"][0]["held_outline_id"] == 10


@check("a blank subject COCI does not resolve is never guessed: a why_none row and a counted skip")
def _():
    rows, facts = run([record(42543, "", "81", "Do work.", cn="CCC000606893")])
    assert [r for r in rows if not r.get("why_none")] == [] and len(facts["skipped"]) == 1
    assert "CCC000606893" in facts["skipped"][0]["why"]


@check("flags: control_number_not_in_snapshot outside both files; not_in_program_records left to the loader")
def _():
    rows, facts = run([record(1, "ART", "1", "Draw.", cn="CCC000000001"), record(2, "ART", "2", "Paint.",
                                                                               cn="CCC000000002")],
                      snapshot={"CCC000000001"}, record_codes={"ART 1"})
    by = {r["code"]: r for r in rows}
    assert conv.NOT_IN_SNAPSHOT not in by["ART 1"]["flags"] and conv.NOT_IN_SNAPSHOT in by["ART 2"]["flags"]
    assert by["ART 1"]["named_by"] == ["mt_san_antonio"] and by["ART 2"]["named_by"] == []
    assert facts["not_in_program_records"] == 1


def _read_dir(rows, collects=("objective",)):
    tmp = tempfile.mkdtemp()
    host = os.path.join(tmp, "hostx")
    os.makedirs(host)
    path = os.path.join(host, "read_20261202000000_p1of1.json")
    json.dump({"run": "20261202000000", "part": 1, "of": 1, "slugs": "mt_san_antonio", "complete": True,
               "at": "2026-12-02T00:00:00Z", "collects": list(collects), "rows": rows}, open(path, "w"))
    return tmp, path


def _row(code, named_by, from_file):
    items = ["Do the thing."]
    r = {"code": code, "title": code, "report": "https://example.edu/%s" % code.replace(" ", "%20"),
         "named_by": named_by, "status": 200, "shape": "none", "outcomes": [], "objectives": items,
         "objectives_fingerprint": load.fingerprint(items), "confidence": 50, "flags": [conv.MIXED]}
    if from_file:
        r.update(college="Mt. San Antonio College", college_from_file=True)
    return r


@check("loader: a course no record names loads for the file's college with not_in_program_records; "
       "with no college either, it is a counted skip with its reason, never a silent drop")
def _():
    tmp, path = _read_dir([_row("ZZ 1", [], True), _row("ZZ 2", ["mt_san_antonio"], True), _row("ZZ 3", [], False)])
    try:
        rows, skipped = load.rows_from([path], "hostx")
    finally:
        shutil.rmtree(tmp)
    by = {r["course_code"]: r for r in rows}
    assert sorted(by) == ["ZZ 1", "ZZ 2"], sorted(by)
    assert all(r["kind"] == "objective" and r["college"] == "Mt. San Antonio College" for r in rows)
    assert load.NOT_IN_RECORDS in by["ZZ 1"]["flags"] and load.NOT_IN_RECORDS not in by["ZZ 2"]["flags"]
    assert by["ZZ 1"]["confidence"] == 50
    assert len(skipped) == 1 and skipped[0]["course_code"] == "ZZ 3", skipped
    assert skipped[0]["why"] in (load.NO_COLLEGE_WHY, "the row names no college"), skipped[0]


@check("loader: an empty colleges_for is a counted skip on an ordinary (no-confidence) read too")
def _():
    r = _row("ZZ 4", [], False)
    del r["confidence"], r["flags"]
    r.update(shape="list", outcomes=["Know it."], fingerprint=load.fingerprint(["Know it."]))
    tmp, path = _read_dir([r], collects=("slo", "objective"))
    try:
        rows, skipped = load.rows_from([path], "hostx")
    finally:
        shutil.rmtree(tmp)
    assert rows == [] and [s.get("why") for s in skipped] == [load.NO_COLLEGE_WHY], skipped


@check("loader: an objectives-only read counts no SLO skip for a row with objectives and no SLO block")
def _():
    tmp, path = _read_dir([_row("ZZ 5", ["mt_san_antonio"], True)])
    try:
        rows, skipped = load.rows_from([path], "hostx")
    finally:
        shutil.rmtree(tmp)
    assert len(rows) == 1 and skipped == [], skipped


@check("the committed read and receipt match the converter, and the dry run reads 2,086 rows, 60,655 items, 1 skip")
def _():
    assert conv.main(["--run", RUN, "--at", "2026-12-02T21:52:06Z", "--check"]) == 0
    paths = load.read_files(conv.HOST)
    assert load.whole_run_problem(conv.HOST, [], paths) is None
    rows, skipped = load.rows_from(paths, conv.HOST)
    rows, held = load.only_kind(rows, "objective")
    assert (len(rows), sum(len(r["outcomes"]) for r in rows), len(skipped), held) == (2086, 60655, 1, 0)
    assert {r["college"] for r in rows} == {"Mt. San Antonio College"}
    assert {r["read_run"] for r in rows} == {RUN}
    assert all(r["source_url"].startswith("https://www.mtsac.edu/slo/index.html?course=") and "#" not in
               r["source_url"] and r["course_code"] == r["course_code"].strip() for r in rows)
    assert all(os.path.getsize(p) < 4_000_000 for p in paths), "each part stays under the 4 MB intake cap"
    receipt = json.load(open(os.path.join(ROOT, "kb", "receipts",
                                          "course_outcomes_%s_convert_%s.json" % (conv.HOST, RUN))))
    assert receipt["counts"]["two_cb00_outlines"] == 19 and receipt["counts"]["older_outlines_held"] == 17
    assert receipt["undo"] == ("delete from public.course_outcomes where kind='objective' and college='Mt. San "
                               "Antonio College' and read_run = %s;" % RUN)


@check("hunt rows tell the current story: the WebCMS ask is retired, Mt. SAC's reread row says its SLO site prints no "
       "page for the rest, the SLO fetch and the compare wait have left, and Mt. SAC has left Sam's group in kb/cor_routes.json")
def _():
    hunts = _mod("collect_hunts", "kb/_collect_hunts.py")
    doc = hunts.build(ROOT)
    keys = {x["key"]: x for x in doc["rows"]}
    also = {a["key"] for x in doc["rows"] for a in x.get("also") or []}
    assert "outline_access_ask|hunt-courses-mtsac-webcms" not in also and "hunt-courses-mtsac-webcms" not in keys
    row = keys["outline_reread|Mt. San Antonio College"]
    # The SLO fetch is loaded and its row closed (S880, load 52563057782); what is left has no page to fetch.
    assert row["reworded_by"] == "hunt-courses-mtsac-no-slo-page-293-s880" and "empty" in row["reason"], row["reason"]
    # A recheck date moves each time a firing rechecks the row, so the checks read that it is a date, never which
    # one: a pinned date turned main red on 2026-12-06 (#4247; COBIx's note 2 there).
    assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", row["recheck_on"]) and row["owner"].startswith("Courses"), row
    assert row["frees"]["n"] > 0, "a reworded row keeps its derived count"
    # The compare wait left on 2026-12-06: compare run 47627262831 read the Mt. SAC objective rows and
    # kb/status/mid_readiness.json reads outcomes_current true with no stale M-ID, so the six AED M-IDs are free.
    assert "hunt-courses-mid-compare-mtsac" not in keys
    assert "hunt-courses-mtsac-no-slo-page-293-s880" not in keys, "a rewording seed is no row of its own"
    assert "hunt-courses-mtsac-slo-fetch" not in keys and "hunt-courses-mtsac-slo-fetch" not in also, "the closed fetch is gone"
    routes = json.load(open(os.path.join(ROOT, "kb", "cor_routes.json")))
    note = [c for g in routes["groups"] for c in g.get("colleges") or [] if c["college"] == "Mt. San Antonio College"]
    assert not note, "group G's rule is met (the extract was the hand-over; the SLO fetch is COBI's): Mt. SAC is derived"


def main():
    failed = 0
    for name, fn in checks:
        try:
            fn()
            print("ok   %s" % name)
        except Exception as exc:  # noqa: BLE001
            failed += 1
            print("FAIL %s: %s" % (name, exc))
    print("%d of %d checks passed" % (len(checks) - failed, len(checks)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
