#!/usr/bin/env python3
"""Guards for kb/_course_outcomes_load.py and course_outcomes_load() (S374; Sam,
Open Asks Sheet 70 card 3).

The load is the one write to course_outcomes. The failure modes these checks pin:
a row for a college the outline does not name, a fingerprint that no longer
matches the outcomes it stands for, a receipt that cannot roll the load back, and
any write path but the insert-only function. Pure-stdlib python.
"""
import glob
import importlib.util
import json
import os
import re
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("load", os.path.join(ROOT, "kb", "_course_outcomes_load.py"))
load = importlib.util.module_from_spec(spec)
spec.loader.exec_module(load)
TRIAL = os.path.join(ROOT, "kb", "course_outcomes", "trial_38317539422", "read.json")
SQL = os.path.join(ROOT, "chatbox", "supabase_course_outcomes.sql")

checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


@check("each course becomes one row per college its outline names (RIV, MOV, NOR), with the outcomes unchanged")
def _():
    rows, skipped = load.rows_from([TRIAL], "rccd")
    rows = [r for r in rows if r["kind"] == "slo"]
    trial = json.load(open(TRIAL))["rows"]
    sister = [r for r in rows if load.SISTER_LISTED in (r.get("flags") or [])]
    rows = [r for r in rows if r not in sister]
    want = sum(len(r["offered_at"]) for r in trial)
    assert len(rows) == want and not skipped, (len(rows), want, skipped)
    assert not any(r.get("flags") or "confidence" in r for r in rows), "a row its own outline names carries no flag"
    by = {(r["college"], r["course_code"]): r for r in rows}
    cis = [r for r in trial if r["code"] == "CIS 11"][0]
    for college in ("Riverside City College", "Moreno Valley College", "Norco College"):
        assert by[(college, "CIS 11")]["outcomes"] == cis["outcomes"], college
    assert ("Moreno Valley College", "ACC 19") not in by, "ACC 19's outline names RIV and NOR only"
    assert not [r for r in sister if r["course_code"] == "ACC 19"], "and Moreno Valley's records do not name it"


@check("GUARD: a district course loads for the sister college whose records name it, flagged and scored: ARA 1's outline "
       "names RIV and NOR, Moreno Valley's records list it, so Moreno Valley gets the same SLOs and objectives under "
       "listed_by_sister_college at confidence 90; a college that neither offers nor lists a course gets no row (S776n)")
def _():
    rows, skipped = load.rows_from([TRIAL], "rccd")
    trial = {r["code"]: r for r in json.load(open(TRIAL))["rows"]}
    sister = [r for r in rows if load.SISTER_LISTED in (r.get("flags") or [])]
    assert {(r["college"], r["course_code"], r["kind"]) for r in sister} == {
        ("Moreno Valley College", "ARA 1", "slo"), ("Moreno Valley College", "ARA 1", "objective")}, sister
    assert all(r["confidence"] == load.SISTER_CONFIDENCE == 90 and r["flags"] == ["listed_by_sister_college"] for r in sister)
    slo = [r for r in sister if r["kind"] == "slo"][0]
    own = [r for r in rows if r["course_code"] == "ARA 1" and r["kind"] == "slo" and r["college"] == "Riverside City College"][0]
    assert slo["outcomes"] == own["outcomes"] == trial["ARA 1"]["outcomes"] and slo["fingerprint"] == own["fingerprint"]
    assert slo["source_url"] == own["source_url"] and "flags" not in own and "confidence" not in own
    # The control: the flag is not a misfiled one, so the row counts as loaded; and one filter removes the batch.
    sys.path.insert(0, os.path.join(ROOT, "kb"))
    import loaded_outranks_notes as LO
    assert LO.counts_toward_loaded(slo["flags"]) and load.SISTER_LISTED not in LO.MISFILED_FLAGS
    # A sister row never stands in for the college's own: slice 1 prints RIV and Moreno Valley's records name ARA 1,
    # slice 2's outline prints MOV. Moreno Valley keeps its own unflagged rows, whichever slice comes first.
    one = json.load(open(TRIAL))
    one["rows"] = [dict(r, offered_at=["RIV"]) for r in one["rows"] if r["code"] == "ARA 1"]
    two = json.load(open(TRIAL))
    two["rows"] = [dict(r, offered_at=["MOV"]) for r in two["rows"] if r["code"] == "ARA 1"]
    files = []
    for part in (one, two):
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
            json.dump(part, f)
        files.append(f.name)
    for order in (files, files[::-1]):
        got, _ = load.rows_from(order, "rccd")
        mov = [r for r in got if r["college"] == "Moreno Valley College"]
        assert len(mov) == 2 and not any(r.get("flags") for r in mov), [(r["kind"], r.get("flags")) for r in mov]
        nor = [r for r in got if r["college"] == "Norco College"]
        assert len(nor) == 2 and all(r["flags"] == [load.SISTER_LISTED] for r in nor), nor
    for f in files:
        os.unlink(f)
    # A single-college host (no OFFERED_AT entry) and an outline that prints no college never take the flag.
    assert load.sister_listed("foothill", {"offered_at": ["RIV"], "named_by": ["moreno_valley"]}, {}) == []
    assert load.sister_listed("rccd", {"offered_at": [], "named_by": ["moreno_valley"]}, {}) == []
    assert load.sister_listed("rccd", {"offered_at": ["RIV"], "named_by": ["riverside_city"]}, {}) == []
    assert load.sister_listed("rccd", {"offered_at": ["RIV"], "named_by": ["norco", "riverside_city"]}, {}) == ["Norco College"]


SD_TRIAL = os.path.join(ROOT, "kb", "course_outcomes", "trial_38350787486", "read.json")


@check("GUARD: a character the database refuses (U+0000, half of a surrogate pair) leaves every text of a row before it is "
       "posted, with each fingerprint taken again and the row named; Mission's load stopped at batch 3 on one (S881)")
def _():
    d = json.load(open(TRIAL))
    cis = [r for r in d["rows"] if r["code"] == "CIS 11"][0]
    assert cis["objectives"] and (cis["outcomes"] or cis["groups"])
    bad = json.loads(json.dumps(cis))
    bad["title"] = "Java\ud83d " + bad["title"]
    blocks = [(bad, "objectives", "objectives_fingerprint")] + (
        [(bad, "outcomes", "fingerprint")] if bad.get("outcomes") else [(g, "outcomes", "fingerprint") for g in bad["groups"]])
    for block, items, fp in blocks:
        block[items][0] = "\x00" + block[items][0]
        block[fp] = load.fingerprint(block[items])   # as the reader files it
    with tempfile.TemporaryDirectory() as tmp:
        def rows_of(row):
            path = os.path.join(tmp, "read.json")
            json.dump(dict(d, rows=[row]), open(path, "w"))
            return load.rows_from([path], "rccd")[0]
        want, got = rows_of(cis), rows_of(bad)
        assert load.TAKEN_OUT == [(cis["code"], "Java " + cis["title"], len(blocks) + 1)], load.TAKEN_OUT
        assert load.taken_out_line()[0].endswith("CIS 11 Java " + cis["title"]), load.taken_out_line()
        assert len(got) == len(want) > 1 and not load.REFUSED.search(json.dumps(got, ensure_ascii=False))
        for g, w in zip(got, want):
            assert (g["outcomes"], g["fingerprint"]) == (w["outcomes"], w["fingerprint"]), "the text changed: %s" % g["outcomes"][:1]
        assert rows_of(cis) == want and load.TAKEN_OUT == [] == load.taken_out_line(), "a clean row was named"
        assert load.storable(cis) is cis, "a clean row was rebuilt"
        try:
            load.storable({**bad, "objectives_fingerprint": "0" * 32})
        except SystemExit as e:
            assert "does not match" in str(e), e
        else:
            raise AssertionError("a list that does not match its filed fingerprint went on")


@check("GUARD: every row a load posts carries a flag and a confidence: 90 where the title the college lists agrees with the "
       "state's, 70 with the reason where it differs or the state's file has none; a row's own marks stay; rows_from, "
       "which the re-key plans and the fixes compare with live rows, adds none (S881)")
def _():
    d = json.load(open(TRIAL))
    cis = [r for r in d["rows"] if r["code"] == "CIS 11"][0]

    def marks(source_kind="course_outline", **over):
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, "read.json")
            json.dump(dict(d, source_kind=source_kind, rows=[dict(cis, **over)]), open(path, "w"))
            rows, _ = load.rows_from([path], "rccd")
        assert "confidence" in over or not any("confidence" in r for r in rows), "rows_from marked a row"
        got = [(r["confidence"], r["flags"]) for r in load.with_marks(rows) if r["college"] == "Riverside City College"]
        assert len(got) == 2 and got[0] == got[1], got   # the SLOs and the objectives of one course are marked alike
        return got[0]
    assert marks() == (90, ["public_outline_read"]), marks()
    assert marks(title="Beginning Welding") == (70, ["public_outline_read", "title_differs"])
    assert marks(title=None) == marks(code="CIS 999") == (70, ["public_outline_read", "title_unchecked"])
    assert marks("catalog") == (90, ["catalog_page_read"])
    assert marks(confidence=45, flags=["one_source"]) == (45, ["one_source"]), "a read's own marks were replaced"
    assert marks(load_flag="objectives_only_slo_link")[1] == ["public_outline_read", "objectives_only_slo_link"], "a flag the read set stays"
    rows = load.with_marks(load.rows_from([TRIAL], "rccd")[0])
    assert all(r["flags"] and 0 <= r["confidence"] <= 100 for r in rows)
    assert {r["confidence"] for r in rows if load.SISTER_LISTED in r["flags"]} == {load.SISTER_CONFIDENCE}
    assert load.confidence_line([{"confidence": 70}, {"confidence": 90}, {"confidence": 90}]) == "confidence: 90 on 2 row(s), 70 on 1 row(s)"
    # The rows a load posts are the marked ones.
    tmp, table = _held_case(), []
    code, rec, text, _ = _held_load(tmp, "11", table)
    assert code == 0 and table and all(r["flags"] == ["public_outline_read", "title_unchecked"] and r["confidence"] == 70 for r in table), table
    assert "confidence: 70 on %d row(s)" % len(table) in text, text


@check("an SDCCD course becomes one row per college group, each with that college's own outcomes")
def _():
    rows, skipped = load.rows_from([SD_TRIAL], "sdccd")
    rows = [r for r in rows if r["kind"] == "slo"]
    trial = json.load(open(SD_TRIAL))["rows"]
    want = sum(1 for r in trial for g in r.get("groups") or [] if g["outcomes"])
    assert len(rows) == want == 16, (len(rows), want)
    by = {(r["college"], r["course_code"]): r for r in rows}
    geog = [r for r in trial if r["code"] == "GEOG 101"][0]["groups"]
    assert by[("San Diego City College", "GEOG 101")]["outcomes"] == geog[1]["outcomes"]
    assert by[("San Diego Miramar College", "GEOG 101")]["outcomes"] == geog[2]["outcomes"]
    assert ("San Diego City College", "ARCH 100") not in by, "ARCH 100 prints Mesa's outcomes only"
    assert {s["course_code"] for s in skipped} == {"AAPI 124", "SDGE 302"}, skipped
    assert all(r["shape"] in ("list", "paragraph") for r in rows)


@check("course objectives load as their own rows (kind objective) for the same colleges, beside the SLOs (Sam, 2026-11-02)")
def _():
    rows, _ = load.rows_from([TRIAL], "rccd")
    trial = {r["code"]: r for r in json.load(open(TRIAL))["rows"]}
    obj = [r for r in rows if r["kind"] == "objective" and load.SISTER_LISTED not in (r.get("flags") or [])]
    assert len(obj) == sum(len(r["offered_at"]) for r in trial.values() if r.get("objectives")), len(obj)
    acc = [r for r in obj if r["course_code"] == "ACC 19"]
    assert {r["college"] for r in acc} == {"Riverside City College", "Norco College"}
    assert acc[0]["outcomes"] == trial["ACC 19"]["objectives"] and acc[0]["heading"] == "Course Objectives"
    assert acc[0]["fingerprint"] == load.fingerprint(acc[0]["outcomes"])
    # SDCCD prints one set for the course: each college whose SLO group it names, even when SLOs are skipped.
    rows, _ = load.rows_from([SD_TRIAL], "sdccd")
    geog = {r["college"] for r in rows if r["kind"] == "objective" and r["course_code"] == "GEOG 101"}
    assert geog >= {"San Diego City College", "San Diego Miramar College"}, geog
    # A college whose own records name the course takes the objectives too, flagged, where the outline prints no SLO for
    # it: HUMA 101, LIBS 101 and MUSI 100 list City under Colleges and print Mesa's and Miramar's SLOs alone (S881).
    trial = {r["code"]: r for r in json.load(open(SD_TRIAL))["rows"]}
    ours = lambda kind, sister: {(r["college"], r["course_code"]) for r in rows if r["kind"] == kind
                                 and (load.SISTER_LISTED in (r.get("flags") or [])) is sister}
    city = {("San Diego City College", c) for c in ("HUMA 101", "LIBS 101", "MUSI 100")}
    assert ours("objective", True) == city, ours("objective", True)
    assert not ours("slo", True) and not city & ours("slo", False), "a sister college's SLOs never stand in for City's"
    assert all(r["confidence"] == load.SISTER_CONFIDENCE and r["outcomes"] == trial[r["course_code"]]["objectives"]
               for r in rows if load.SISTER_LISTED in (r.get("flags") or []))
    assert {c for c, code in ours("objective", False) if code == "ARCH 100"} == {"San Diego Mesa College"}, \
        "no other college's records name ARCH 100"
    row = lambda *groups: {"named_by": ["san_diego_city", "san_diego_mesa"], "groups": [{"group": g} for g in groups]}
    assert load.group_sisters("sdccd", row("Mesa"), {}) == ["San Diego City College"]
    assert load.group_sisters("sdccd", row("Continuing Education"), {}) == [] == load.group_sisters("rccd", row("Mesa"), {})
    state = dict(row("City"), named_by=[], college="San Diego Mesa College", college_from_file=True)
    assert load.group_sisters("sdccd", state, {}) == ["San Diego Mesa College"], "the State's file alone lists the course for Mesa"
    # A read filed before the reader took objectives loads exactly as before.
    old = json.load(open(TRIAL))
    for r in old["rows"]:
        for k in ("objectives", "objectives_heading", "objectives_lead", "objectives_fingerprint"):
            r.pop(k, None)
    import tempfile
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(old, f)
    rows, _ = load.rows_from([f.name], "rccd")
    os.unlink(f.name)
    assert rows and all(r["kind"] == "slo" for r in rows)


@check("a group whose title names no college the host maps is skipped with its reason, never guessed")
def _():
    import tempfile
    d = json.load(open(SD_TRIAL))
    d["rows"] = [r for r in d["rows"] if r["code"] == "PHOT 100"]
    d["rows"][0]["groups"][0]["group"] = "Continuing Education"
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(d, f)
    try:
        rows, skipped = load.rows_from([f.name], "sdccd")
    finally:
        os.unlink(f.name)
    assert rows == [] and skipped[0]["group"] == "Continuing Education" and "no college" in skipped[0]["why"], skipped


IVC_TRIAL = os.path.join(ROOT, "kb", "course_outcomes", "trial_44910471774", "read.json")


@check("Irvine Valley's report 198 files each SLO as an untitled entry: the load joins a page's entries, in order, into "
       "one SLO row for Irvine Valley College, its objectives beside it, and no row for Saddleback (S697)")
def _():
    trial = json.load(open(IVC_TRIAL))["rows"]
    rows, skipped = load.rows_from([IVC_TRIAL], "saddleback")
    assert not skipped, skipped
    assert {r["college"] for r in rows} == {"Irvine Valley College"}, {r["college"] for r in rows}
    slo = {r["course_code"]: r for r in rows if r["kind"] == "slo"}
    obj = {r["course_code"]: r for r in rows if r["kind"] == "objective"}
    assert len(slo) == len(obj) == len(trial) == 12, (len(slo), len(obj))
    for t in trial:
        # The page prints "SLO #1:" or "SLO 1" before some of them; the outcome is filed without its label (S880).
        want = [re.sub(r"^SLO ?#?[0-9]+(?:[:.]| (?=[A-Z])) *", "", o) for g in t["groups"] for o in g["outcomes"]]
        assert slo[t["code"]]["outcomes"] == want and slo[t["code"]]["fingerprint"] == load.fingerprint(want), t["code"]
        assert obj[t["code"]]["outcomes"] == t["objectives"], t["code"]


@check("GUARD: untitled entries join only at a host UNTITLED_GROUPS names; at SDCCD they skip, never guessed (S697)")
def _():
    rows, skipped = load.rows_from([IVC_TRIAL], "sdccd")
    assert rows == [] and skipped and all("no college" in s["why"] for s in skipped), (rows[:1], skipped[:1])
    d = json.load(open(SD_TRIAL))
    assert not any(load.untitled_groups("saddleback", r) for r in d["rows"] if any(g.get("group") for g in r.get("groups") or []))


@check("GUARD: untitled entries join only for the report UNTITLED_GROUPS names (198); the same rows printed by "
       "another report on the folder are skipped (second reader on #3642)")
def _():
    trial = json.load(open(IVC_TRIAL))
    assert all(load.untitled_groups("saddleback", r) for r in trial["rows"])
    moved = [dict(r, report=r["report"].replace("reportId=198", "reportId=201")) for r in trial["rows"]]
    assert not any(load.untitled_groups("saddleback", r) for r in moved)


@check("GUARD: a load from a folder holding two colleges' reads refuses without slugs=, so its receipt's key-scoped "
       "rollback never names the other college's rows (Saddleback's and Irvine Valley's under saddleback; #3642)")
def _():
    import shutil
    import tempfile
    saved = load.OUT_DIR
    tmp = tempfile.mkdtemp()
    try:
        os.makedirs(os.path.join(tmp, "saddleback"))
        base = json.load(open(IVC_TRIAL))
        for run, slugs in (("101", "saddleback"), ("102", "irvine_valley")):
            json.dump(dict(base, at="2026-11-01T00:00:00Z", run=run, slugs=slugs, part=1, of=1, complete=True),
                      open(os.path.join(tmp, "saddleback", "read_%s_p1of1.json" % run), "w"))
        load.OUT_DIR = tmp
        why = load.shared_folder_problem("saddleback", [])
        assert why and "slugs=" in why and "irvine_valley" in why and "saddleback" in why, why
        assert load.shared_folder_problem("saddleback", ["irvine_valley"]) is None
        assert load.main(["--host", "saddleback", "--dry"]) == 2
        assert load.main(["--host", "saddleback", "--dry", "--slugs", "irvine_valley"]) == 0
        os.remove(os.path.join(tmp, "saddleback", "read_101_p1of1.json"))
        assert load.shared_folder_problem("saddleback", []) is None
    finally:
        load.OUT_DIR = saved
        shutil.rmtree(tmp)


IVC_READ = sorted(__import__("glob").glob(os.path.join(ROOT, "kb", "course_outcomes", "saddleback",
                                                       "read_44913397609_p*of2.json")))


@check("GUARD: a filed line with no letter (report 198's '123', a bare '1') never loads: Irvine Valley's 12 rows "
       "that filed one, HLTH 7 and KNES 64 load no SLO row, the other 10 lose only those lines (S697)")
def _():
    filed = {}
    for p in IVC_READ:
        for r in json.load(open(p))["rows"]:
            items = (r.get("outcomes") or []) + [o for g in r.get("groups") or [] for o in g.get("outcomes") or []]
            if any(not re.search(r"[^\W\d_]", o) for o in items):
                filed[r["code"]] = items
    assert len(filed) == 12, sorted(filed)
    rows, skipped = load.rows_from(IVC_READ, "saddleback")
    slo = {r["course_code"]: r for r in rows if r["kind"] == "slo"}
    only_junk = {c for c, items in filed.items() if all(not re.search(r"[^\W\d_]", o) for o in items)}
    assert only_junk == {"HLTH 7", "KNES 64"}, only_junk
    assert not only_junk & set(slo) and only_junk <= {s["course_code"] for s in skipped if "no letter" in s.get("why", "")}
    for code in set(filed) - only_junk:
        want = [o for o in filed[code] if re.search(r"[^\W\d_]", o)]
        assert slo[code]["outcomes"] == want and slo[code]["fingerprint"] == load.fingerprint(want), code
    assert load.DROPPED == {"lines": 15, "rows": 2}, load.DROPPED
    assert all(re.search(r"[^\W\d_]", o) for r in rows for o in r["outcomes"])


SDCCE_TRIAL = os.path.join(ROOT, "kb", "course_outcomes", "trial_45017581874", "read.json")
SDCCE_RECALL = os.path.join(ROOT, "kb", "course_outcomes", "sdcce_recall.json")


@check("San Diego College of Continuing Education's trial loads its objectives as counted from the filed pages, "
       "12 of 12: HMID 535 loads the 11 objectives its Legacy Data paragraph numbers, its only copy, and HSDP 403's "
       "pointer drops (S703; d-legacy-objectives-kept-when-only-copy-s703)")
def _():
    want = json.load(open(SDCCE_RECALL))
    trial = json.load(open(SDCCE_TRIAL))
    assert want["trial"] == str(trial["run"]) and want["parser_fingerprint"] == trial["parser_fingerprint"]
    assert len(want["pages"]) == 12 and all(p["slo"] == 0 and p.get("from") and p.get("at")
                                            for p in want["pages"].values())
    filed = {r["code"]: len(r.get("objectives") or []) for r in trial["rows"]}
    assert {c for c, n in filed.items() if n != want["pages"][c]["objective"]} == {"HMID 535", "HSDP 403"}, filed
    rows, skipped = load.rows_from([SDCCE_TRIAL], "sdccd")
    assert all(r["kind"] == "objective" and r["college"] == "San Diego College of Continuing Education" for r in rows)
    got = {r["course_code"]: len(r["outcomes"]) for r in rows}
    assert got == {c: p["objective"] for c, p in want["pages"].items() if p["objective"]}, got
    assert got["HMID 535"] == 11
    hmid = next(r for r in rows if r["course_code"] == "HMID 535")
    assert hmid["outcomes"][0] == "Adhere to all safety requirements for the upholstery shop." and \
        hmid["outcomes"][-1].startswith("Show ethical standards") and hmid["shape"] == "list" and \
        hmid["fingerprint"] == load.fingerprint(hmid["outcomes"]) and not any(
            "Legacy Data" in o or "Upon successful completion" in o for o in hmid["outcomes"]), hmid
    gone = {s["course_code"]: s["why"] for s in skipped if s.get("kind") == "objective"}
    assert set(gone) == {"HSDP 403"} and "points to another outline" in gone["HSDP 403"], gone
    assert load.DROPPED == {"lines": 2, "rows": 1}, load.DROPPED


@check("a Legacy Data heading after a block's objectives ends it; one that opens the block drops alone and its "
       "paragraph loads, split by its numbers 1, 2, 3 in order; a pointer line drops; an objective naming an outline "
       "stays")
def _():
    block = {"outcomes": ["Apply safety practices.", "See specific course outline.", "Legacy Data", "1. Old text."],
             "maps_to": None, "fingerprint": "x", "shape": "list"}
    got = load.no_letterless(block)
    assert got["outcomes"] == ["Apply safety practices."] and got["shape"] == "paragraph", got
    keep = {"outcomes": ["Write a course outline for a short workshop.", "See the legacy data section in the text."],
            "fingerprint": "f", "shape": "list"}
    assert load.no_letterless(keep) is keep
    only = load.no_letterless({"outcomes": ["Legacy Data", "Upon completion, students can: 1. Apply X. 2. Explain "
                                                "Y."], "maps_to": [[], []], "fingerprint": "x", "shape": "list"})
    assert only["outcomes"] == ["Apply X.", "Explain Y."] and only["maps_to"] is None and \
        only["fingerprint"] == load.fingerprint(only["outcomes"]), only
    loose = load.no_letterless({"outcomes": ["Legacy Data", "Apply X in 2 ways. 4. Explain Y."], "fingerprint": "x"})
    assert loose["outcomes"] == ["Apply X in 2 ways. 4. Explain Y."] and loose["shape"] == "paragraph", loose
    assert load.no_letterless({"outcomes": ["Legacy Data"]}) is None


LAN_READ = sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "lan", "read_45031089800_p*of5.json")))
LAN_PICK = {("AMT 058", "College of Alameda"), ("ARTH C1100", "Laney College"), ("HIST 056", "College of Alameda"),
            ("AFRAM 032", "Laney College"), ("ECT 015", "Laney College"), ("COMM C1004", "Laney College")}


def lan_rows():
    """The six pages of Peralta's full read 45031089800 the label checks read, as filed."""
    out = []
    for p in LAN_READ:
        d = json.load(open(p))
        out += [r for r in d["rows"] if (r["code"], r.get("college_printed")) in LAN_PICK]
    return d, out


@check("GUARD: Peralta's lan load cleans the four label cases off its filed lines (S713; d-peralta-load-cleans-labels-"
       "first-s713): Alameda AMT 058's SCANS lines, Laney ARTH C1100's 'Part 2' heading and AFRAM 032's ': ' drop "
       "or strip, ECT 015 keeps the objectives after its SCANS run, COMM C1004 keeps the text a 'Part 1::' label "
       "heads, and Alameda HIST 056's None-only SLO block loads nothing and is listed as a skip")
def _():
    assert len(LAN_READ) == 5, LAN_READ
    head, picked = lan_rows()
    assert len(picked) == 6, sorted(r["code"] for r in picked)
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "read_45031089800_p1of1.json")
        json.dump({**head, "part": 1, "of": 1, "rows": picked}, open(path, "w"))
        rows, skipped = load.rows_from([path], "lan")
        by = {(r["course_code"], r["kind"]): r for r in rows}
        amt = [o for o in next(r for r in picked if r["code"] == "AMT 058")["objectives"]]
        assert ": SCANS Competencies:" in amt and "Competency #3: Information" in amt and "Skill #1: Basic Skills" in amt
        assert by[("AMT 058", "objective")]["outcomes"] == amt[:9], by[("AMT 058", "objective")]["outcomes"]
        arth = by[("ARTH C1100", "objective")]["outcomes"]
        assert "Part 2" in next(r for r in picked if r["code"] == "ARTH C1100")["objectives"]
        assert len(arth) == 9 and not any(o.lower().startswith("part") for o in arth), arth
        afram = by[("AFRAM 032", "objective")]["outcomes"]
        assert afram[0].startswith("The objective of the course is") and not any(o.startswith(":") for o in afram)
        ect = by[("ECT 015", "objective")]["outcomes"]
        assert ect[-3:][0] == "Explain how evaporation provides a cooling affect" and len(ect) == 9 and \
            not any("SCANS" in o or o.startswith(("Information:", "Technology:", "Basic skills:")) for o in ect), ect
        comm = by[("COMM C1004", "objective")]["outcomes"]
        assert comm[0].startswith("Evaluate and apply research methods") and \
            any(o.startswith("Understand and articulate the foundational principles") for o in comm) and \
            not any(o.lower().startswith("part") for o in comm), comm
        assert ("HIST 056", "slo") not in by and ("HIST 056", "objective") in by
        gone = [s for s in skipped if s["course_code"] == "HIST 056"]
        assert len(gone) == 1 and "an SLO list that held only the page's own words (None)" in gone[0]["why"], skipped
        for r in rows:
            assert r["fingerprint"] == load.fingerprint(r["outcomes"]), r["course_code"]
        assert load.LABEL_CLEANED["rows"] == 0 and load.LABEL_CLEANED["placeholder"] == 0, load.LABEL_CLEANED
    # The full read, pinned after the clean (S713, the second reader on 51bee0ca): a regression in any case fails here.
    # Since S880 the shared rule for an empty field's mark takes 7 of the 8 placeholders first ("None" and "N/A", each
    # the whole of its list), and since S881 the rule for a part's number takes 24 of the 26 Part lines first (the other
    # two carry an objective); the rows the read files did not change.
    rows, skipped = load.rows_from(LAN_READ, "lan")
    assert load.LABEL_CLEANED == {"colon": 233, "scans": 284, "part": 2, "placeholder": 1, "note": 12, "rows": 0}, \
        load.LABEL_CLEANED
    assert load.DROPPED == {"lines": 9, "rows": 0}, load.DROPPED
    per = {}
    for r in rows:
        per[(r["college"], r["kind"])] = per.get((r["college"], r["kind"]), 0) + 1
    assert per == {("Laney College", "slo"): 663, ("Laney College", "objective"): 663,
                   ("Merritt College", "slo"): 463, ("Merritt College", "objective"): 465,
                   ("College of Alameda", "slo"): 365, ("College of Alameda", "objective"): 368,
                   ("Berkeley City College", "slo"): 372, ("Berkeley City College", "objective"): 372}, per
    assert len(skipped) == 7 and all("only the page's own words (N" in s["why"] for s in skipped), skipped
    items = [o.strip() for r in rows for o in r["outcomes"]]
    assert not [o for o in items if o.startswith(":") or load.SCANS_OPEN.match(o) or load.PLACEHOLDER.match(o)
                or load.SYSTEM_NOTE.match(o) or re.match(r"^part\s*\d+\s*:*\s*$", o, re.I)]
    assert not [o for o in items if re.search(r"won['’]?t (allow )?delete|duplicate to be removed", o, re.I)]


@check("CONTROL: the same filed lines at a host LABEL_CLEAN_HOSTS does not name load exactly as filed, SCANS, labeled "
       "Part lines and ': ' alike, and the filed read's own fingerprints stand; a list that says only None, and a line "
       "that says only 'Part 2', load at no host (the shared rule, S880 and S881)")
def _():
    assert load.LABEL_CLEAN_HOSTS == {"lan"}
    head, picked = lan_rows()
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "read_45031089800_p1of1.json")
        json.dump({**head, "part": 1, "of": 1, "rows": picked}, open(path, "w"))
        rows, skipped = load.rows_from([path], "cabrillo")
        by = {(r["course_code"], r["kind"]): r for r in rows}
        for r in picked:
            lines = [x for x in r["objectives"] if x not in ("Part 2", "Part 2:")]
            assert (lines != r["objectives"]) == (r["code"] in ("ARTH C1100", "COMM C1004")), r["code"]
            assert by[(r["code"], "objective")]["outcomes"] == lines, r["code"]
            assert by[(r["code"], "objective")]["fingerprint"] == (
                r["objectives_fingerprint"] if lines == r["objectives"] else load.fingerprint(lines)), r["code"]
            assert r["outcomes"] == ["None"] or by[(r["code"], "slo")]["outcomes"] == r["outcomes"], r["code"]
        assert ("HIST 056", "slo") not in by and [s["course_code"] for s in skipped] == ["HIST 056"], skipped
        assert load.LABEL_CLEANED == {"colon": 0, "scans": 0, "part": 0, "placeholder": 0, "note": 0, "rows": 0}


@check("an outcome that opens with a number ('1. Analyze ...') loads whole; '#1', '.', '•' and '123' drop")
def _():
    block = {"outcomes": ["1. Analyze a balance sheet.", "#1", "2) Explain accruals.", ".", "•", "123"],
             "maps_to": [["a"], [], ["b"], [], [], []], "fingerprint": "x", "shape": "list"}
    got = load.no_letterless(block)
    assert got["outcomes"] == ["1. Analyze a balance sheet.", "2) Explain accruals."], got
    assert got["maps_to"] == [["a"], ["b"]] and got["fingerprint"] == load.fingerprint(got["outcomes"])
    whole = {"outcomes": ["1. Analyze a balance sheet."], "fingerprint": "f", "shape": "paragraph"}
    assert load.no_letterless(whole) is whole and load.no_letterless({"outcomes": ["1", "#2"]}) is None


@check("a filed row whose fingerprint does not match its outcomes stops the load")
def _():
    import tempfile
    d = json.load(open(TRIAL))
    d["rows"][0]["outcomes"] = d["rows"][0]["outcomes"] + ["an added line"]
    with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False) as f:
        json.dump(d, f)
    try:
        load.rows_from([f.name], "rccd")
        raise AssertionError("the load went on")
    except SystemExit as e:
        assert "fingerprint" in str(e), e
    finally:
        os.unlink(f.name)


@check("the receipt names every inserted id and the delete that removes exactly those")
def _():
    results = [{"inserted": 2, "kept": 1, "inserted_keys": [{"id": 11, "college": "Norco College", "course_code": "A 1"},
                                                            {"id": 12, "college": "Norco College", "course_code": "B 2"}]},
               {"inserted": 0, "kept": 3, "inserted_keys": []}]
    r = load.receipt_of("rccd", "123456", [TRIAL], [{}] * 6, [], results, None)
    assert r["inserted"] == 2 and r["kept"] == 4, r
    assert r["rollback"] == "delete from public.course_outcomes where id in (11, 12);", r["rollback"]
    assert load.receipt_of("rccd", "123456", [TRIAL], [], [], [], None)["rollback"] is None


@check("the only write is the insert-only function on the service role: no PATCH, DELETE or table address")
def _():
    src = open(os.path.join(ROOT, "kb", "_course_outcomes_load.py")).read()
    assert re.findall(r'"rpc/[a-z_]+"', src) == ['"rpc/course_outcomes_load"'], "another rpc"
    assert not re.search(r'method="(PATCH|DELETE|PUT)"|/rest/v1/course_outcomes', src), "a direct table write"
    sql = open(SQL).read()
    assert "on conflict (college, course_code, source_url, fingerprint) do nothing" in sql
    assert "if coalesce(auth.role(), '') <> 'service_role'" in sql
    assert re.search(r"revoke all on function public\.course_outcomes_load\(text, jsonb\) from public, anon, authenticated",
                     sql)
    assert re.search(r"revoke insert, update, delete, truncate on public\.course_outcomes from public, anon, authenticated",
                     sql)
    assert not re.search(r"^\s*(update|delete)\b", sql, re.I | re.M), "an update or delete in the SQL"


EL_CAB = os.path.join(ROOT, "kb", "course_outcomes", "trial_38506174617", "read.json")


@check("an eLumen read loads one row per course for the college whose records name it, marked as read from the catalog")
def _():
    rows, skipped = load.rows_from([EL_CAB], "cabrillo")
    trial = json.load(open(EL_CAB))["rows"]
    assert len(rows) == len(trial) and not skipped, (len(rows), skipped)
    assert {r["college"] for r in rows} == {"Cabrillo College"}, {r["college"] for r in rows}
    assert {(r["source_kind"], r["source_system"]) for r in rows} == {("catalog", "elumen")}
    acct = [r for r in rows if r["course_code"] == "ACCT 151A"][0]
    assert len(acct["outcomes"]) == 2 and acct["source_url"].endswith(",course,acct151a?tenant=cabrillo.elumenapp.com"), acct


@check("a host's slices: one per college set and part, and a college re-read in fewer parts drops its older split (S670)")
def _():
    import tempfile
    tmp = tempfile.mkdtemp(prefix="co_slices_")
    os.makedirs(os.path.join(tmp, "h"))
    def put(run, part, of, slugs, complete=True):
        json.dump({"at": "2026-11-01T00:00:00Z", "run": str(run), "part": part, "of": of, "slugs": slugs, "complete": complete, "rows": []},
                  open(os.path.join(tmp, "h", "read_%d_p%dof%d.json" % (run, part, of)), "w"))
    put(100, 1, 3, "a"); put(100, 2, 3, "a"); put(100, 3, 3, "a")  # a's first read, 3 parts
    put(300, 1, 2, "a"); put(300, 2, 2, "a")                        # a re-read in 2 parts
    put(200, 1, 2, "b"); put(200, 2, 2, "b")                        # b, same split as a's newest, older run
    put(400, 1, 2, "b", complete=False); put(400, 2, 2, "b")        # b's newer read failed part 1
    saved = load.OUT_DIR
    load.OUT_DIR = tmp
    try:
        got = sorted(os.path.basename(p) for p in load.read_files("h"))
    finally:
        load.OUT_DIR = saved
    want = ["read_200_p1of2.json", "read_300_p1of2.json", "read_300_p2of2.json", "read_400_p2of2.json"]
    assert got == want, got


@check("a partial later reread (new-only, or a few courses) adds to the whole read before it; a whole reread still replaces it")
def _():
    tmp = tempfile.mkdtemp(prefix="co_partial_")

    def put(host, run, at, part, of, slugs, nrows, new_only=False):
        os.makedirs(os.path.join(tmp, host), exist_ok=True)
        d = {"at": at, "run": str(run), "part": part, "of": of, "slugs": slugs, "complete": True,
             "rows": [{} for _ in range(nrows)]}
        if new_only:
            d["new_only"] = {"asked": nrows}
        json.dump(d, open(os.path.join(tmp, host, "read_%d_p%dof%d.json" % (run, part, of)), "w"))

    # a: a whole read in 2 parts, then a new-only reread of a few courses (Shasta's shape)
    put("a", 100, "2026-11-12T07:00:00Z", 1, 2, "a", 40); put("a", 100, "2026-11-12T07:30:00Z", 2, 2, "a", 40)
    put("a", 300, "2026-12-14T07:00:00Z", 1, 1, "a", 5, new_only=True)
    # b: a whole read in 3 parts, then a targeted read of a few courses with no new_only mark (Citrus's shape)
    for i in (1, 2, 3):
        put("b", 100, "2026-12-08T14:00:00Z", i, 3, "b", 30)
    put("b", 300, "2026-12-08T17:00:00Z", 1, 1, "b", 9)
    # c: a whole read, then a whole reread: the reread replaces it
    put("c", 100, "2026-11-20T14:00:00Z", 1, 2, "c", 30); put("c", 100, "2026-11-20T15:00:00Z", 2, 2, "c", 30)
    for i in (1, 2, 3, 4):
        put("c", 300, "2026-11-23T07:00:00Z", i, 4, "c", 15)
    # d: two new-only reads with no whole read before them (El Camino's shape, S880): the second asked only for the
    #    courses the first left, so both are read
    put("d", 100, "2026-12-29T15:50:00Z", 1, 1, "d", 50, new_only=True)
    put("d", 200, "2026-12-29T16:40:00Z", 1, 1, "d", 11, new_only=True)
    # e: a new-only read, then a whole reread, then two more new-only reads (the first in two parts): the one before
    #    the whole reread stays replaced
    put("e", 100, "2026-11-01T07:00:00Z", 1, 1, "e", 9, new_only=True)
    put("e", 200, "2026-11-10T07:00:00Z", 1, 1, "e", 60)
    put("e", 300, "2026-12-01T07:00:00Z", 1, 2, "e", 5, new_only=True); put("e", 300, "2026-12-01T07:10:00Z", 2, 2, "e", 5, new_only=True)
    put("e", 400, "2026-12-20T07:00:00Z", 1, 1, "e", 4, new_only=True)
    saved = load.OUT_DIR
    load.OUT_DIR = tmp
    try:
        got = {h: sorted(os.path.basename(p) for p in load.read_files(h)) for h in "abcde"}
    finally:
        load.OUT_DIR = saved
    assert got["a"] == ["read_100_p1of2.json", "read_100_p2of2.json", "read_300_p1of1.json"], got["a"]
    assert got["b"] == ["read_100_p1of3.json", "read_100_p2of3.json", "read_100_p3of3.json", "read_300_p1of1.json"], got["b"]
    assert got["c"] == ["read_300_p1of4.json", "read_300_p2of4.json", "read_300_p3of4.json", "read_300_p4of4.json"], got["c"]
    assert got["d"] == ["read_100_p1of1.json", "read_200_p1of1.json"], got["d"]
    assert got["e"] == ["read_200_p1of1.json", "read_300_p1of2.json", "read_300_p2of2.json", "read_400_p1of1.json"], got["e"]


def load_job_steps(wf: str) -> tuple[str, list[str]]:
    """The load job's header (its lines above steps:) and each of its steps as written, one block a step."""
    job = wf[wf.index("\n  load:\n"):]
    head, _, body = job.partition("\n    steps:\n")
    steps, cur = [], []
    for line in body.split("\n"):
        if re.match(r"^  \S", line):  # the next job
            break
        if line.startswith("      - ") and cur:
            steps.append("\n".join(cur))
            cur = []
        cur.append(line)
    if cur:
        steps.append("\n".join(cur))
    return head, steps


def standing_test_gates_load(wf: str) -> str | None:
    """Why the standing test would not stop the load, or None when it does: the test step runs first, neither step
    nor the job carries continue-on-error, the test's command is not softened with || true, and the load step has
    no if: (if: always() or failure() runs it after a red test)."""
    head, steps = load_job_steps(wf)
    test = [i for i, st in enumerate(steps) if "run: python3 tests/course_outcomes_objectives_standing_test.py" in st]
    load_ = [i for i, st in enumerate(steps) if "python3 kb/_course_outcomes_load.py" in st]
    if len(test) != 1 or len(load_) != 1 or test[0] >= load_[0]:
        return "the standing test step must come once, before the load step (%s, %s)" % (test, load_)
    if "continue-on-error" in head:
        return "the load job carries continue-on-error"
    for i in range(test[0], load_[0] + 1):
        if re.search(r"^\s+(?:- )?continue-on-error:", steps[i], re.M):
            return "step %d carries continue-on-error" % i
        if "|| true" in steps[i] or "|| exit 0" in steps[i]:
            return "step %d softens its command" % i
    if re.search(r"^\s+(?:- )?if:", steps[load_[0]], re.M):
        return "the load step carries an if:, which can run it past a red standing test"
    return None


@check("GUARD: the load workflow runs the standing test before the load step, so a red check posts nothing (S691)")
def _():
    wf = open(os.path.join(ROOT, ".github", "workflows", "course-outcomes-load.yml")).read()
    why = standing_test_gates_load(wf)
    assert why is None, why


@check("GUARD: the gate fails continue-on-error above run: on the test step or on the job, if: always() or failure() "
       "on the load step, and || true on the test (S691's second reader)")
def _():
    wf = open(os.path.join(ROOT, ".github", "workflows", "course-outcomes-load.yml")).read()
    test_head = "      - name: The standing test, before anything posts\n"
    load_head = "      - name: Load the filed read, insert-only\n"
    assert test_head in wf and load_head in wf, "the step names moved; update this check"
    mutants = {
        "continue-on-error above run:": wf.replace(test_head, test_head + "        continue-on-error: true\n"),
        "if: always() on the load step": wf.replace(load_head, load_head + "        if: always()\n"),
        "if: failure() on the load step": wf.replace(load_head, load_head + "        if: ${{ failure() }}\n"),
        "|| true on the test": wf.replace("run: python3 tests/course_outcomes_objectives_standing_test.py",
                                          "run: python3 tests/course_outcomes_objectives_standing_test.py || true"),
        "continue-on-error on the job": wf.replace("    timeout-minutes: 20\n",
                                                   "    timeout-minutes: 20\n    continue-on-error: true\n", 1),
    }
    passed = [k for k, v in mutants.items() if v == wf or standing_test_gates_load(v) is None]
    assert not passed, "mutants the gate lets through: %s" % passed


def load_step(wf: str) -> str:
    """The shell of the workflow's load step, as the job runs it."""
    body = wf.split("      - name: Load the filed read, insert-only\n", 1)[1].split("        run: |\n", 1)[1]
    lines = []
    for line in body.split("\n"):
        if line.strip() and not line.startswith(" " * 10):
            break
        lines.append(line[10:])
    return "\n".join(lines)


@check("one push loads several folders, each on its own; one that fails leaves the rest to run and the job red (S881)")
def _():
    step = load_step(open(os.path.join(ROOT, ".github", "workflows", "course-outcomes-load.yml")).read())

    def run(trigger: str, fails: str = "-"):
        """(exit code, the loader's calls) for one .load file, the loader stood in for by a stub that fails on one folder."""
        with tempfile.TemporaryDirectory() as d:
            os.makedirs(os.path.join(d, "kb", "course_outcomes"))
            os.makedirs(os.path.join(d, "bin"))
            with open(os.path.join(d, "kb", "course_outcomes", ".load"), "w") as fh:
                fh.write(trigger)
            stub = os.path.join(d, "bin", "python3")
            with open(stub, "w") as fh:
                fh.write('#!/bin/bash\nprintf "%%s|" "$@" >> "%s/calls"; echo >> "%s/calls"\n[ "$3" != "%s" ]\n' % (d, d, fails))
            os.chmod(stub, 0o755)
            got = subprocess.run(["bash", "-e", "-c", step], cwd=d, capture_output=True, text=True,
                                 env=dict(os.environ, PATH=os.path.join(d, "bin") + os.pathsep + os.environ["PATH"]))
            calls = os.path.join(d, "calls")
            return got.returncode, open(calls).read().split("\n")[:-1] if os.path.exists(calls) else []
    call = "kb/_course_outcomes_load.py|--host|%s|--kind|%s|--slugs|%s|"
    assert run("host=cccd\nkind=missing\nslugs=coastline_community\nrun=x\n") == (
        0, [call % ("cccd", "missing", "coastline_community")])
    assert run("host=rccd\nrun=x\n") == (0, [call % ("rccd", "all", "")]), "one folder loads as it always did"
    three = [call % (h, "missing", "") for h in ("chaffey", "clovis", "cuesta")]
    assert run("host=chaffey,clovis,cuesta\nkind=missing\nslugs=\nrun=x\n") == (0, three)
    code, calls = run("host=chaffey,clovis,cuesta\nkind=missing\nslugs=\nrun=x\n", fails="chaffey")
    assert code == 1 and calls == three, (code, calls)
    assert run("kind=missing\nrun=x\n") == (2, []), "a trigger that names no folder is refused, never a silent green run"


def butte_read(named_by=("butte",), host="butte.curriqunet.com"):
    """A read as the reader files Butte's report 213: Objectives and no SLOs on two courses, neither on a third,
    and a fourth whose outline printed SLOs of its own."""
    def row(code, cid, objectives, outcomes=()):
        objectives, outcomes = list(objectives), list(outcomes)
        return {"code": code, "title": code + " title", "course_id": cid, "named_by": list(named_by),
                "report": "https://%s/DynamicReports/AllFieldsReportByEntity/%d?entityType=Course&reportId=213"
                          % (host, cid),
                "status": 200, "shape": "list" if outcomes else "none", "outcomes": outcomes,
                "heading": "Student Learning Outcomes" if outcomes else None, "lead": None,
                "fingerprint": load.fingerprint(outcomes) if outcomes else None,
                "objectives": objectives, "objectives_heading": "Objectives" if objectives else None,
                "objectives_lead": "Upon successful completion of this course, the student will be able to:"
                                   if objectives else None,
                "objectives_fingerprint": load.fingerprint(objectives) if objectives else None}
    d = {"run": "s788n_fixture", "system": "curriqunet", "rows": [
        row("AB 20", 101, ["Identify sheet metal tools.", "Repair a dented panel."]),
        row("ACCT 2", 102, ["Prepare financial statements."]),
        row("ART 99", 103, []),
        row("BIOL 1", 104, ["Describe cell structure."], ["Explain the cell cycle.", "Use a microscope."])]}
    f = tempfile.NamedTemporaryFile("w", suffix=".json", delete=False)
    json.dump(d, f)
    f.close()
    return f.name


@check("GUARD: Butte College's objectives also load as SLOs (Sam, 2026-12-09, #4476): each course with objectives and "
       "no printed SLOs gives one objective row and one SLO row with the same items, the SLO row alone flagged "
       "source_butte_objectives_as_slos at confidence 80; a course with no objectives gives no SLO row and its skip "
       "notes the gap; a course that printed SLOs keeps them and gets no copy (S788n)")
def _():
    path = butte_read()
    try:
        rows, skipped = load.rows_from([path], "butte")
    finally:
        os.unlink(path)
    flag = "source_butte_objectives_as_slos"
    assert load.OBJECTIVES_AS_SLOS == {"butte": {"college": "Butte College", "flag": flag, "confidence": 80}}
    assert {r["college"] for r in rows} == {"Butte College"}
    by = {}
    for r in rows:
        by.setdefault(r["course_code"], []).append(r)
    for code, n in (("AB 20", 2), ("ACCT 2", 1)):
        kinds = sorted(r["kind"] for r in by[code])
        assert kinds == ["objective", "slo"], (code, kinds)
        obj = [r for r in by[code] if r["kind"] == "objective"][0]
        slo = [r for r in by[code] if r["kind"] == "slo"][0]
        assert slo["outcomes"] == obj["outcomes"] and len(slo["outcomes"]) == n, code
        assert slo["fingerprint"] == obj["fingerprint"] and slo["heading"] == "Objectives", code
        assert slo["flags"] == [flag] and slo["confidence"] == 80, (code, slo.get("flags"), slo.get("confidence"))
        assert "confidence" not in obj and not obj.get("flags"), "the objective row keeps its own confidence and flags"
    assert "ART 99" not in by, "no objectives: no SLO row and no objective row"
    gap = [s for s in skipped if s["course_code"] == "ART 99"]
    assert len(gap) == 1 and gap[0]["gap"] == "no SLOs and no objectives" and gap[0]["course_id"] == 103, skipped
    assert "gap noted: no SLOs and no objectives" in load.skip_lines(gap)[0]
    assert [s["course_code"] for s in skipped] == ["ART 99"], "a course whose objectives were copied is no skip"
    bio = by["BIOL 1"]
    assert sorted(r["kind"] for r in bio) == ["objective", "slo"]
    printed = [r for r in bio if r["kind"] == "slo"][0]
    assert printed["outcomes"] == ["Explain the cell cycle.", "Use a microscope."] and not printed.get("flags") \
        and "confidence" not in printed, "SLOs the outline printed stand, unflagged"
    assert load.COPIED["rows"] == 2 and load.flag_counts(rows) == {flag: 2}


@check("GUARD: the copy is Butte's alone: the same read under another host folder, or for another college on Butte's "
       "host, gives objective rows and no copied SLO row, and its courses with no SLOs stay listed as skips (#4141's "
       "rule, an Objectives heading is not SLOs, stands for every other college)")
def _():
    flag = "source_butte_objectives_as_slos"
    for host, named in (("rccd", ("butte",)), ("shasta", ("butte",)), ("butte", ("shasta",)), ("", ("butte",))):
        path = butte_read(named)
        try:
            rows, skipped = load.rows_from([path], host)
        finally:
            os.unlink(path)
        assert rows, (host, named)
        assert not [r for r in rows if flag in (r.get("flags") or [])], (host, named)
        slos = [(r["course_code"]) for r in rows if r["kind"] == "slo"]
        assert slos == ["BIOL 1"], "only the SLOs the outline printed: %s under %s for %s" % (slos, host, named)
        assert sorted(r["course_code"] for r in rows if r["kind"] == "objective") == ["AB 20", "ACCT 2", "BIOL 1"]
        assert sorted(s["course_code"] for s in skipped) == ["AB 20", "ACCT 2", "ART 99"], (host, skipped)
        assert not [s for s in skipped if s.get("gap")], (host, named)
        assert load.COPIED["rows"] == 0
    assert load.objectives_as_slos("butte", "Butte College") and not load.objectives_as_slos("butte", "Shasta College")
    assert not load.objectives_as_slos("shasta", "Butte College") and not load.objectives_as_slos("butte", None)


@check("a flag the read put on a course rides on every row the course gives (Sequoias' objectives_only_slo_link)")
def _():
    path = os.path.join(ROOT, "kb", "course_outcomes", "cos", "read_48490909051_p1of1.json")
    read = json.load(open(path, encoding="utf-8"))
    flagged = {p["code"]: p["load_flag"] for p in read["rows"] if p.get("load_flag")}
    assert len(flagged) == 25 and set(flagged.values()) == {"objectives_only_slo_link"}, flagged
    rows, _ = load.rows_from([path], "cos")
    theirs = [r for r in rows if r["course_code"] in flagged]
    assert len(theirs) == 25 and {r["kind"] for r in theirs} == {"objective"}, len(theirs)
    for r in theirs:
        assert r["flags"] == [load.PDF_ROAD_FLAG, "objectives_only_slo_link"], (r["course_code"], r["flags"])
        assert r["confidence"] == load.PDF_ROAD_CONFIDENCE
    others = [r for r in rows if r["course_code"] not in flagged]
    assert others and not [r for r in others if "objectives_only_slo_link" in (r.get("flags") or [])]


@check("an objective row whose list repeats the SLOs loads flagged objectives_same_as_slos; the SLO row does not (San Mateo)")
def _():
    paths = sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "san_mateo", "read_49139639721_p*of2.json")))
    assert len(paths) == 2, paths
    same = {p["code"] for path in paths for p in json.load(open(path, encoding="utf-8"))["rows"]
            if p.get("objectives_same_as_slos") is True}
    assert len(same) == 139, len(same)
    rows, _ = load.rows_from(paths, "san_mateo")
    flagged = [r for r in rows if load.SAME_AS_SLOS in (r.get("flags") or [])]
    assert flagged and {r["kind"] for r in flagged} == {"objective"}, {r["kind"] for r in flagged}
    assert {r["course_code"] for r in flagged} <= same
    loaded_obj = {r["course_code"] for r in rows if r["kind"] == "objective"}
    assert {r["course_code"] for r in flagged} == same & loaded_obj, "every loaded objective row of a repeating outline is flagged"
    assert not [r for r in rows if r["kind"] == "slo" and load.SAME_AS_SLOS in (r.get("flags") or [])]
    assert all("source_san_mateo_outline_pdf" in (r.get("flags") or []) and r.get("confidence") == 60 for r in rows)


# ── Re-parsed blocks (S866n, 2026-12-23) ─────────────────────────────────────────────────────────────────────────
# Load 51266654355 posted Orange Coast's Nov 9 read again beside its reread. Five of that read's SLO blocks had been
# cleaned since they loaded, so the insert-only load added each beside the old row under one read run, where neither
# is the current one. The load now reads the table first and holds such a block, named on the receipt.
def _row(code="KIN A206", outcomes=("One.", "Two.", "Three."), run="42585338847", kind="slo",
         college="Orange Coast College"):
    outs = list(outcomes)
    return {"college": college, "course_code": code, "kind": kind, "outcomes": outs, "read_run": run,
            "fingerprint": load.fingerprint(outs), "source_url": "https://catalog.cccd.edu/courses/%s/" % code.lower()}


def _live(*pairs):
    live = {}
    for i, r in enumerate(pairs, 14552):
        live.setdefault(load._block_key(r), {})[r["fingerprint"]] = i
    return live


@check("a block the same read already holds under another fingerprint is held and names the live id; the rest post")
def _():
    old = _row(outcomes=("One.", "Two.", "Three.", "."))
    new, other = _row(), _row(code="KIN A100")
    post, held = load.reparsed_split([new, other], _live(old))
    assert post == [other], post
    assert len(held) == 1 and held[0]["course_code"] == "KIN A206" and held[0]["live_ids"] == [14552], held
    assert held[0]["fingerprint"] == new["fingerprint"] and held[0]["items"] == 3, held


@check("a reread's changed text (a new read run) is never held: it loads beside the old, as the table's rule says")
def _():
    old = _row(outcomes=("One.", "Two.", "Three.", "."))
    reread = _row(run="51263988881")
    post, held = load.reparsed_split([reread], _live(old))
    assert post == [reread] and held == [], (post, held)


@check("a page that prints two blocks, one loaded and one not, is not held; nor is a block live under both texts")
def _():
    a, b = _row(), _row(outcomes=("Another list.",))
    post, held = load.reparsed_split([a, b], _live(a))
    assert post == [a, b] and held == [], held
    old = _row(outcomes=("One.", "Two.", "Three.", "."))
    post, held = load.reparsed_split([a], _live(old, a))   # tonight's five: the function keeps it, nothing new is added
    assert post == [a] and held == [], held
    assert load.reparsed_split([a, _row(kind="objective")], _live(_row(kind="objective", outcomes=("x y",))))[1][0][
        "kind"] == "objective", "the kind is part of the block's key"


@check("the live read takes every page of the read runs and stops on an answer that is not rows")
def _():
    rows = [_row(code="KIN A%d" % i) for i in range(2500)]
    asked = []

    def get(path, key, start):
        asked.append((path, start))
        return [dict(r, id=i) for i, r in enumerate(rows)][start:start + load.LIVE_PAGE]
    live = load.live_blocks(rows[:1], "k", get)
    assert len(live) == 2500 and [s for _, s in asked] == [0, 1000, 2000], asked
    assert "read_run=in.(42585338847)" in asked[0][0] and "order=id" in asked[0][0], asked[0][0]
    for bad in ({"message": "JWT expired"}, [{"id": 1}]):
        try:
            load.live_blocks(rows[:1], "k", lambda p, k, s: bad)
            raise AssertionError("an answer that is not rows was read as an empty table")
        except ValueError:
            pass


@check("a page past the last row (HTTP 416) is an empty page; a 416 on the first page, or any other error, raises")
def _():
    import io
    import urllib.error
    import urllib.request
    asked = []

    def opener(code):
        def urlopen(req, timeout=None):
            asked.append(req.get_header("Range"))
            raise urllib.error.HTTPError(req.full_url, code, "refused", {}, io.BytesIO(b"{}"))
        return urlopen
    saved = urllib.request.urlopen
    try:
        urllib.request.urlopen = opener(416)
        assert load._get_page("course_outcomes?select=id", "k", 1000) == [], "the page after the last row"
        assert asked == ["1000-1999"], asked
        for start, code in ((0, 416), (1000, 401), (1000, 500)):
            urllib.request.urlopen = opener(code)
            try:
                load._get_page("course_outcomes?select=id", "k", start)
                raise AssertionError("HTTP %d at row %d was read as an empty page" % (code, start))
            except urllib.error.HTTPError:
                pass
    finally:
        urllib.request.urlopen = saved
    rows = [_row(code="KIN A%d" % i) for i in range(2000)]   # an exact multiple: the third page is the 416

    def get(path, key, start):
        return [dict(r, id=i) for i, r in enumerate(rows)][start:start + load.LIVE_PAGE]
    assert len(load.live_blocks(rows[:1], "k", get)) == 2000


def _main_with(live_get, argv):
    """load.main against the pinned trial read, a recording post and a given live read: (exit, receipt, posted rows)."""
    saved = (load.read_files, load._rpc, load.RECEIPTS, load._get_page, load._probe,
             os.environ.get("SUPABASE_SERVICE_KEY"))
    tmp, posted = tempfile.mkdtemp(prefix="co_reparsed_"), []

    def rpc(body, key):
        posted.extend(body["p_rows"])
        return {"inserted_keys": [{"id": 9000 + i, "kind": r["kind"], "college": r["college"],
                                   "course_code": r["course_code"]} for i, r in enumerate(body["p_rows"])], "kept": 0}
    load.read_files = lambda host, slugs=None: [TRIAL]
    load._rpc, load.RECEIPTS, load._get_page, load._probe = rpc, tmp, live_get, (lambda path, key: 200)
    os.environ["SUPABASE_SERVICE_KEY"] = "dummy"
    try:
        code = load.main(argv)
    finally:
        load.read_files, load._rpc, load.RECEIPTS, load._get_page, load._probe = saved[:5]
        if saved[5] is None:
            os.environ.pop("SUPABASE_SERVICE_KEY", None)
        else:
            os.environ["SUPABASE_SERVICE_KEY"] = saved[5]
    files = glob.glob(os.path.join(tmp, "*.json"))
    return code, (json.load(open(files[0])) if files else None), posted


@check("main(): a held block is not posted and the receipt names it; a live read that fails posts nothing")
def _():
    rows, _ = load.rows_from([TRIAL], "rccd")
    first = rows[0]
    stale = dict(first, outcomes=first["outcomes"] + ["."], id=14552)
    stale["fingerprint"] = load.fingerprint(stale["outcomes"])
    code, rec, posted = _main_with(lambda p, k, s: [stale] if s == 0 else [], ["--host", "rccd", "--run", "1234567"])
    assert code == 0 and rec, (code, rec)
    assert rec["reparsed_held"] == 1 and rec["reparsed_held_rows"][0]["live_ids"] == [14552], rec["reparsed_held_rows"]
    assert rec["reparsed_held_rows"][0]["course_code"] == first["course_code"]
    assert len(posted) == len(rows) - 1 == rec["posted"], (len(posted), len(rows), rec["posted"])
    assert not any(load._block_key(r) == load._block_key(first) and r["fingerprint"] == first["fingerprint"]
                   for r in posted), "the held block was posted"

    def down(p, k, s):
        raise OSError("network is unreachable")
    code, rec, posted = _main_with(down, ["--host", "rccd", "--run", "1234567"])
    assert code == 2 and rec is None and posted == [], (code, rec, len(posted))
    src = open(os.path.join(ROOT, "kb", "_course_outcomes_load.py")).read()
    body = src[src.index("def main("):]
    assert body.index("reparsed_split(rows, live_blocks(rows, key))") < body.index("_rpc("), "checked after the post"



# ── A block beside another read's row (S872n, 2026-12-24) ────────────────────────────────────────────────────────
# Golden West's load 51527677957 put 22 SLO blocks of the Nov 18 read beside rows of the Nov 2 read, and 2 objective
# blocks of the reread beside the Nov 18 read's. Each is the newer read, so each is rightly the current block; the
# receipt named none of them. The load now names every such block, and holds the other direction: an older read's
# block is never posted on top of a newer read's row, where its fresh loaded_at would make it the current one.
def _when(text):
    from datetime import datetime
    return datetime.fromisoformat(text)


DATES = {"41399075269": (_when("2026-11-02T10:00:00+00:00"), 41399075269),
         "44251936045": (_when("2026-11-18T10:00:00+00:00"), 44251936045),
         "51525361657": (_when("2026-12-24T06:20:00+00:00"), 51525361657)}


def _there(*pairs):
    """(college, course, kind) -> live rows, each pair a (row, id, loaded_at)."""
    live = {}
    for r, i, at in pairs:
        live.setdefault((r["college"], r["course_code"], r["kind"]), []).append(
            {"id": i, "read_run": str(r["read_run"]), "fingerprint": r["fingerprint"],
             "source_url": r.get("source_url"), "loaded_at": at})
    return live


@check("a newer read's block beside an older read's row posts and is named with the live id (Golden West's 24)")
def _():
    gw = "Golden West College"
    old = _row("CHEM G180", ("Course Outcomes", "One.", "Two."), run="41399075269", college=gw)
    new = _row("CHEM G180", ("One.", "Two."), run="44251936045", college=gw)
    first = _row("COUN G100", run="44251936045", college=gw)                      # the course's first SLO block
    post, held, named = load.other_read_split([new, first], _there((old, 7520, "2026-11-02T12:00:00+00:00")), DATES)
    assert post == [new, first] and held == [], (post, held)
    assert len(named) == 1 and named[0]["course_code"] == "CHEM G180" and named[0]["live_ids"] == [7520], named
    assert named[0]["live_read_runs"] == ["41399075269"] and "current" in named[0]["why"], named


@check("an older read's block is held when a newer read's row is live for the course, by filed date or by loaded_at")
def _():
    gw = "Golden West College"
    stale = _row("MATH G115S", ("An older list.",), run="44251936045", kind="objective", college=gw)
    reread = _row("MATH G115S", ("The new list.",), run="51525361657", kind="objective", college=gw)
    post, held, named = load.other_read_split([stale], _there((reread, 171701, "2026-12-24T06:36:47+00:00")), DATES)
    assert post == [] and named == [] and len(held) == 1, (post, held, named)
    assert held[0]["live_ids"] == [171701] and held[0]["live_read_runs"] == ["51525361657"], held
    # a live row of a read this host does not file (a Grok wave, a guest read): its loaded_at stands for its date
    grok = dict(reread, read_run="20261201120000")
    post, held, named = load.other_read_split([stale], _there((grok, 9, "2026-12-01T12:00:00+00:00")), DATES)
    assert post == [] and len(held) == 1 and held[0]["live_ids"] == [9], (post, held)
    post, held, named = load.other_read_split([stale], _there((grok, 9, "2026-11-10T12:00:00+00:00")), DATES)
    assert post == [stale] and held == [] and len(named) == 1, "a row loaded before this block's read is the older one"
    # an SLO row of a newer read never holds an objective block: the kind is part of the key
    slo = dict(reread, kind="slo")
    assert load.other_read_split([stale], _there((slo, 3, "2026-12-24T06:36:47+00:00")), DATES) == ([stale], [], [])


@check("a block that is live already, or beside rows of its own read only, is posted and neither held nor named")
def _():
    a = _row(run="44251936045")
    newer = _row(outcomes=("Other.",), run="51525361657")
    live = _there((a, 5, "2026-11-18T12:00:00+00:00"), (newer, 6, "2026-12-24T06:36:47+00:00"))
    assert load.other_read_split([a], live, DATES) == ([a], [], []), "live already: the function keeps it"
    b = _row(outcomes=("A second block of the page.",), run="44251936045")
    assert load.other_read_split([b], _there((a, 5, "2026-11-18T12:00:00+00:00")), DATES) == ([b], [], [])
    # no filed date for this block's read, or no readable date on the live row: nothing is held, the block is named
    post, held, named = load.other_read_split([b], _there((newer, 6, "2026-12-24T06:36:47+00:00")), {})
    assert post == [b] and held == [] and "not judged" in named[0]["why"], named
    unknown = dict(newer, read_run="777")
    post, held, named = load.other_read_split([b], _there((unknown, 6, None)), DATES)
    assert post == [b] and held == [] and len(named) == 1, (held, named)


@check("a block another read already holds at the same address with the same text is neither named nor held "
       "(Coastline, load 51554374572: 522 named, 16 inserted beside)")
def _():
    cc = "Coastline Community College"
    oct_same = _row("ACCT C100", ("One.", "Two."), run="41399075269", college=cc)
    nov_same = dict(oct_same, read_run="44251936045")                  # the same text at the same address
    oct_old = _row("BIOL C283", ("An older list.",), run="41399075269", college=cc)
    nov_new = _row("BIOL C283", ("The new list.",), run="44251936045", college=cc)
    live = _there((oct_same, 6929, "2026-10-14T12:00:00+00:00"), (oct_old, 6974, "2026-10-14T12:00:00+00:00"))
    post, held, named = load.other_read_split([nov_same, nov_new], live, DATES)
    assert post == [nov_same, nov_new] and held == [], (post, held)
    assert [n["course_code"] for n in named] == ["BIOL C283"] and named[0]["live_ids"] == [6974], named
    # the other direction: an older read's block whose text a newer read holds at the same address is not held
    dec_same = dict(oct_same, read_run="51525361657")
    post, held, named = load.other_read_split([nov_same], _there((dec_same, 9, "2026-12-24T06:36:47+00:00")), DATES)
    assert post == [nov_same] and held == [] and named == [], (held, named)
    # the same text at another address is a block the function would insert: it is still named
    moved = dict(oct_same, source_url=oct_same["source_url"] + "moved/")
    post, held, named = load.other_read_split([nov_same], _there((moved, 6929, "2026-10-14T12:00:00+00:00")), DATES)
    assert post == [nov_same] and len(named) == 1 and named[0]["live_ids"] == [6929], named
    assert "source_url" in load.OTHER_SELECT, "the live read by college must carry the address"


@check("the live read by college takes every page, quotes the college and stops on an answer that is not rows")
def _():
    rows = [_row(code="KIN A%d" % i) for i in range(1500)]
    asked = []

    def get(path, key, start):
        asked.append((path, start))
        return [dict(r, id=i, loaded_at="2026-11-09T00:00:00+00:00") for i, r in enumerate(rows)][start:start + load.LIVE_PAGE]
    live = load.live_courses(rows[:1], "k", get)
    assert len(live) == 1500 and [s for _, s in asked] == [0, 1000], asked
    assert "college=in.(%22Orange%20Coast%20College%22)" in asked[0][0] and "order=id" in asked[0][0], asked[0][0]
    assert live[("Orange Coast College", "KIN A7", "slo")][0]["id"] == 7
    for bad in ({"message": "JWT expired"}, [{"id": 1}]):
        try:
            load.live_courses(rows[:1], "k", lambda p, k, s: bad)
            raise AssertionError("an answer that is not rows was read as an empty table")
        except ValueError:
            pass


@check("main(): an older-read block is not posted, a beside block is, and the receipt names both before any post")
def _():
    rows, _ = load.rows_from([TRIAL], "rccd")
    a, b = rows[0], rows[1]
    saved = load.read_ranks
    mine = _when("2026-11-18T10:00:00+00:00")
    load.read_ranks = lambda heads: {str(a["read_run"]): (mine, 1)}
    live = [dict(a, id=501, read_run="999", fingerprint="other", loaded_at="2026-12-01T00:00:00+00:00"),   # newer
            dict(b, id=502, read_run="998", fingerprint="other", loaded_at="2026-11-02T00:00:00+00:00")]   # older
    try:
        code, rec, posted = _main_with(lambda p, k, s: live if s == 0 and "college=in." in p else [],
                                       ["--host", "rccd", "--run", "1234567"])
    finally:
        load.read_ranks = saved
    assert code == 0 and rec, (code, rec)
    assert rec["older_read_held"] == 1 and rec["older_read_held_rows"][0]["live_ids"] == [501], rec["older_read_held_rows"]
    assert rec["beside_other_read"] == 1 and rec["beside_other_read_rows"][0]["live_ids"] == [502], rec
    assert len(posted) == len(rows) - 1 == rec["posted"], (len(posted), len(rows), rec["posted"])
    assert not any(r["college"] == a["college"] and r["course_code"] == a["course_code"] and r["kind"] == a["kind"]
                   and r["fingerprint"] == a["fingerprint"] for r in posted), "the held block was posted"
    src = open(os.path.join(ROOT, "kb", "_course_outcomes_load.py")).read()
    body = src[src.index("def main("):]
    at = [body.find(x) for x in ("live_courses(rows + held_rows, key)", "other_read_split(rows, live,", "_rpc(")]
    assert -1 not in at and at == sorted(at), "checked after the post, or without the held-back rows' colleges"


# ── The rows a kind= load holds back (S880, 2026-12-29) ─────────────────────────────────────────────────────────
# San Diego City's first read missed CYDA 410; its reread of November 14 found that course's SLOs, and the load of the
# reread took the objectives alone (43585473767, held_back 2382). 2,227 of the 2,382 were live from the first read and
# 155 were live nowhere, and the receipt told neither the count nor the courses. With Las Positas, 400 courses stood
# without SLOs for six weeks while their outcomes were on file.
def _held_case():
    """A folder with that case: read 1 printed SLOs for ART 1 and missed ART 2; read 2, whole and later, printed both
    kinds for both. Load 11 took read 1 whole, load 12 took read 2 with kind=objective."""
    tmp = tempfile.mkdtemp(prefix="co_heldback_")
    host, receipts, records = (os.path.join(tmp, x) for x in ("course_outcomes/hx", "receipts", "program_requirements_college"))
    for d in (host, receipts, os.path.join(records, "hx_college", "records")):
        os.makedirs(d)
    json.dump({"college": "Hx College"}, open(os.path.join(records, "hx_college", "records", "1.json"), "w"))

    def row(code, slos, objectives=()):
        slos, objectives = list(slos), list(objectives)
        return {"code": code, "course_id": code[-1], "status": 200, "named_by": ["hx_college"], "read_at": None,
                "report": "https://hx.curriqunet.com/r/%s" % code[-1], "shape": "list" if len(slos) > 1 else "paragraph" if slos else "none",
                "heading": "Student Learning Outcomes", "lead": None, "maps_to": None, "outcomes": slos,
                "fingerprint": load.fingerprint(slos), "objectives": objectives,
                "objectives_fingerprint": load.fingerprint(objectives) if objectives else None}

    def read(run, at, rows):
        json.dump({"run": run, "at": at, "part": 1, "of": 1, "slugs": "hx_college", "complete": True, "system": "curriqunet",
                   "source_kind": "course_outline", "collects": ["slo", "objective"], "rows": rows},
                  open(os.path.join(host, "read_%s_p1of1.json" % run), "w"))
    read("1", "2026-10-13T00:00:00Z", [row("ART 1", ["Draw a hand."]), row("ART 2", [])])
    read("2", "2026-11-14T00:00:00Z", [row("ART 1", ["Draw a hand."], ["Use charcoal."]),
                                         row("ART 2", ["Mix a gray.", "Paint a sky."], ["Use oils."])])
    return tmp


def _held_load(tmp, run, live_rows, *argv):
    """load.main over that folder, with live_rows as the table: (exit, receipt, printed text). A posted row the table
    holds at the same address and text is kept, as the load function keeps it."""
    import contextlib
    import io
    saved = (load.OUT_DIR, load.RECEIPTS, load.RECORDS, load._rpc, load._get_page, os.environ.get("SUPABASE_SERVICE_KEY"), load._probe)
    load.OUT_DIR, load.RECEIPTS, load.RECORDS = (os.path.join(tmp, x) for x in (
        "course_outcomes", "receipts", "program_requirements_college"))
    same = lambda r: (r["college"], r["course_code"], r["kind"], r["source_url"], r["fingerprint"])

    def rpc(body, key):
        new = [r for r in body["p_rows"] if same(r) not in {same(x) for x in live_rows}]
        for r in new:
            live_rows.append(dict(r, id=len(live_rows) + 1, loaded_at="2026-11-14T0%s:00:00Z" % (len(live_rows) % 9)))
        return {"inserted_keys": [{"id": i, "kind": r["kind"], "college": r["college"], "course_code": r["course_code"]}
                                  for i, r in enumerate(new, 1)], "kept": len(body["p_rows"]) - len(new)}
    load._rpc = rpc
    load._get_page = lambda path, key, start: list(live_rows)[start:start + load.LIVE_PAGE]
    load._probe = lambda path, key: 200           # the table has the confidence and flags columns
    os.environ["SUPABASE_SERVICE_KEY"] = "dummy"
    out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            code = load.main(["--host", "hx", "--run", run, *argv])
        never = getattr(load, "held_back_never_posted", lambda kind: None)("slo")
    finally:
        load.OUT_DIR, load.RECEIPTS, load.RECORDS, load._rpc, load._get_page = saved[:5]
        load._probe = saved[6]
        os.environ.pop("SUPABASE_SERVICE_KEY", None)
        if saved[5] is not None:
            os.environ["SUPABASE_SERVICE_KEY"] = saved[5]
    path = os.path.join(tmp, "receipts", "course_outcomes_hx_%s.json" % run)
    return code, (json.load(open(path)) if os.path.exists(path) else {}), out.getvalue(), never


@check("GUARD: an earlier read missed the course and the later one loads with kind=objective: the load names that course's "
       "SLOs as held back and never posted, on the receipt and in the log, and never the course already live (S880)")
def _():
    tmp, table = _held_case(), []
    first = os.path.join(tmp, "course_outcomes", "hx", "read_2_p1of1.json")
    later = first + ".later"
    os.rename(first, later)                       # load 11 ran before read 2 was filed
    code, rec, _, never = _held_load(tmp, "11", table)
    assert code == 0 and rec["inserted"] == 1 and rec["held_back"] == 0 and not never, (code, rec, never)
    os.rename(later, first)
    code, rec, text, never = _held_load(tmp, "12", table, "--kind", "objective")
    assert code == 0 and rec["inserted"] == 2 and rec["held_back"] == 2, (code, rec)
    assert rec.get("held_back_never_posted") == 1, "the receipt says held back 2 and names no course"
    assert rec["held_back_never_posted_rows"] == [{"college": "Hx College", "course_code": "ART 2", "kind": "slo", "read_run": "2",
                                                   "source_url": "https://hx.curriqunet.com/r/2", "items": 2}], rec
    assert "never posted (the table holds no such row for the course): 1 slo row(s)" in text and "Hx College, 1: ART 2" in text, text
    # The receipts alone say the same, which is what the queue reads.
    assert [(r["college"], r["course_code"], r["host"], r["load_run"]) for r in never] == [("Hx College", "ART 2", "hx", "12")], never
    # The load it names posts that course, keeps the live one, and leaves nothing to name.
    code, rec, text, never = _held_load(tmp, "13", table, "--kind", "slo")
    assert code == 0 and [k["course_code"] for k in rec["inserted_keys"]] == ["ART 2"] and rec["kept"] == 1, rec
    assert rec["held_back"] == 2 and rec["held_back_never_posted"] == 0 and never == [], (rec, never)


def _never_of(tmp, kind):
    """held_back_never_posted(kind) over that folder's receipts and reads."""
    saved = (load.OUT_DIR, load.RECEIPTS, load.RECORDS)
    load.OUT_DIR, load.RECEIPTS, load.RECORDS = (os.path.join(tmp, x) for x in ("course_outcomes", "receipts", "program_requirements_college"))
    try:
        return load.held_back_never_posted(kind)
    finally:
        load.OUT_DIR, load.RECEIPTS, load.RECORDS = saved


def _stand_in(code, at="2026-12-31T12:00:00+00:00", flags=("statewide_template",)):
    """A live objective row that is not the college's own: the statewide outline's text for a common course."""
    return {"id": 900, "college": "Hx College", "course_code": code, "kind": "objective", "read_run": 20261231, "loaded_at": at,
            "source_url": "https://www.cccco.edu/template.pdf", "fingerprint": "statewide", "outcomes": ["x"], "flags": list(flags)}


@check("GUARD: kind=missing posts, of both kinds, only what the college lacks: its first SLOs stay the current ones, and a "
       "statewide substitute, newer than the read, neither counts as its own nor holds its objectives back (S881)")
def _():
    tmp, table = _held_case(), []
    first = os.path.join(tmp, "course_outcomes", "hx", "read_2_p1of1.json")
    os.rename(first, first + ".later")            # load 11 ran before read 2 was filed: ART 1's SLOs alone
    code, rec, _, _ = _held_load(tmp, "11", table)
    assert code == 0 and [(k["course_code"], k["kind"]) for k in rec["inserted_keys"]] == [("ART 1", "slo")], rec
    os.rename(first + ".later", first)
    d = json.load(open(first))                    # read 2 words ART 1's SLO another way, as an outline does beside a catalog
    d["rows"][0]["outcomes"] = ["Draw a hand from life."]
    d["rows"][0]["fingerprint"] = load.fingerprint(d["rows"][0]["outcomes"])
    json.dump(d, open(first, "w"))
    table.append(_stand_in("ART 1"))
    os.environ.pop("SUPABASE_SERVICE_KEY", None)
    code, rec, text, never = _held_load(tmp, "12", table, "--kind", "missing")
    assert code == 0 and sorted((k["course_code"], k["kind"]) for k in rec["inserted_keys"]) == [
        ("ART 1", "objective"), ("ART 2", "objective"), ("ART 2", "slo")], rec["inserted_keys"]
    assert rec["kind"] == "missing" and rec["held_back"] == 1 and rec["older_read_held"] == 0 and rec["beside_other_read"] == 0, rec
    assert "to post, 1 slo, 2 objective row(s); skipped, 1 slo, 0 objective row(s)" in text, text
    # Every course it skips is named with its reason, in the log and on the receipt.
    assert rec["left_rows"] == [{"college": "Hx College", "kind": "slo", "courses": ["ART 1"],
                                 "why": "the college's own SLOs are on file and stay the current ones"}], rec["left_rows"]
    assert "  skipped, the college's own SLOs are on file and stay the current ones: Hx College, 1 course(s): ART 1" in text, text
    # The substitute gives way: named with its live id, still in the table, and older than the college's own block.
    assert rec["statewide_gives_way_rows"] == [{"college": "Hx College", "course_code": "ART 1", "kind": "objective", "live_ids": [900]}], rec
    assert "give way to the college's own (they stay in the table beneath): 1 course(s): ART 1" in text, text
    mine = [r for r in table if r["course_code"] == "ART 1" and r["kind"] == "objective"]
    assert len(mine) == 2 and sorted("statewide_template" in (r.get("flags") or []) for r in mine) == [False, True], mine
    assert never == [], "the rows a kind=missing load leaves are on file already; the queue offers no load of them"
    code, rec, _, _ = _held_load(tmp, "13", table, "--kind", "missing")
    assert code == 0 and rec["posted"] == 0 and rec["inserted"] == 0, "the same load again adds nothing"


@check("GUARD: kind=missing_slo posts the SLOs the college lacks and no objective: each objective it holds back is counted, "
       "and named where the college has none on file (S881; Diablo Valley's INTD 050NC prints a form note in that place)")
def _():
    tmp, table = _held_case(), []
    first = os.path.join(tmp, "course_outcomes", "hx", "read_2_p1of1.json")
    os.rename(first, first + ".later")            # load 11 ran before read 2 was filed: ART 1's SLOs alone
    code, _, _, _ = _held_load(tmp, "11", table)
    os.rename(first + ".later", first)
    assert code == 0 and [(r["course_code"], r["kind"]) for r in table] == [("ART 1", "slo")], table
    code, rec, text, never = _held_load(tmp, "12", table, "--kind", "missing_slo")
    assert code == 0 and [(k["course_code"], k["kind"]) for k in rec["inserted_keys"]] == [("ART 2", "slo")], rec["inserted_keys"]
    assert rec["kind"] == "missing_slo" and rec["held_back"] == 3, "two objective rows and ART 1's SLOs on file: %s" % rec["held_back"]
    assert [(r["course_code"], r["kind"]) for r in rec["held_back_never_posted_rows"]] == [
        ("ART 1", "objective"), ("ART 2", "objective")], rec["held_back_never_posted_rows"]
    assert [(x["kind"], x["courses"]) for x in rec["left_rows"]] == [("slo", ["ART 1"])], rec["left_rows"]
    assert "to post, 1 slo, 0 objective row(s); skipped, 1 slo, 0 objective row(s)" in text, text
    assert "never posted (the table holds no such row for the course): 2 objective row(s)" in text, text
    assert never == [], "its SLOs are posted; the queue offers no load of them"
    assert ("ART 2", "hx") in {(r["course_code"], r["host"]) for r in _never_of(tmp, "objective")}, "the receipt forgets the held objectives"
    code, rec, _, _ = _held_load(tmp, "13", table, "--kind", "missing_slo")
    assert code == 0 and rec["posted"] == 0, "the same load again adds nothing"
    assert "objective" not in rec["rollback_by_key_if_error"] if rec.get("rollback_by_key_if_error") else True


@check("GUARD: a statewide substitute holds no older read's objectives back, and a misfiled row is not the college's own (S881)")
def _():
    row = {"college": "Hx College", "course_code": "ART 1", "kind": "objective", "read_run": "2", "source_url": "u",
           "fingerprint": "own", "outcomes": ["Use charcoal."]}
    dates = {"2": (_when("2026-12-09T00:00:00Z"), 2)}
    key = ("Hx College", "ART 1", "objective")
    assert load.other_read_split([row], {key: [_stand_in("ART 1")]}, dates) == ([row], [], []), "the college's own waits on a substitute"
    held = load.other_read_split([row], {key: [_stand_in("ART 1", flags=())]}, dates)[1]
    assert len(held) == 1, "a newer row of the college's own still holds an older read's block"
    assert load.own_keys({key: [_stand_in("ART 1")]}) == set() == load.own_keys({key: [_stand_in("ART 1", flags=("control_number_conflict",))]})
    for flag in ("one_source", "tenant_college_differs"):   # an outline another college's read files here is this college's own (S881)
        assert load.own_keys({key: [_stand_in("ART 1", flags=(flag,))]}) == {load._posted_key(*key)}, flag
    assert "flags" in load.OTHER_SELECT, "the live read by college must carry the flags"


@check("GUARD: a row whose code a plan moved after it was posted counts as posted under either code (S880)")
def _():
    row = {"college": "De Anza College", "course_code": "ACCT 1A", "kind": "slo", "read_run": "46312672023",
           "source_url": "u", "outcomes": ["x"]}
    saved = load.code_moves
    load.code_moves = lambda host: {"ACCT D001A": {"old_code": "ACCT D001A", "new_code": "ACCT 1A"}}
    try:
        assert load.never_posted([row], "elumen_deanza", {load._posted_key("De Anza College", "ACCT D001A", "slo")}) == []
        assert load.never_posted([row], "elumen_deanza", {load._posted_key("De Anza College", "ACCT D001A", "objective")}), "kinds are apart"
        assert load.never_posted([row], "elumen_deanza", {load._posted_key("Foothill College", "ACCT 1A", "slo")}), "colleges are apart"
        assert load.never_posted([dict(row, course_code="ACCT 001A")], "h", {load._posted_key("De Anza College", "ACCT 1A", None)}) == []
    finally:
        load.code_moves = saved


@check("Las Positas College's 1,526 outline rows link its public outline report (S881): each takes the page, the list and the "
       "run a load files from the read of December 31, 2026, and both SQL files name every row")
def _():
    stem = os.path.join(ROOT, "kb", "migrations", "2026-12-31_s881_outline_links")
    rec = json.load(open(stem + "_receipt.json", encoding="utf-8"))
    run, link = rec["read_run after"], rec["link"].replace("<report>", rec["report"]["after"])
    paths = glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "laspositas", "read_%s_p*.json" % run))
    filed = {(r["course_code"], r["kind"], r["source_url"]): r for r in load.rows_from(paths, "laspositas")[0]}
    changed = [dict(zip(rec["columns"], x)) for x in rec["changed"]]
    assert len(filed) == len(changed) == len({c["id"] for c in changed}) == rec["rows"] == 1526, (len(filed), len(changed))
    for c in changed:
        r = filed.pop((c["course_code"], c["kind"], link.replace("<page>", c["page"])))
        assert (r["fingerprint"], r["read_run"]) == (c["md5 after"], run), c
    assert not filed
    new_text = {c["id"] for c in changed if c["md5 before"] != c["md5 after"]}
    assert new_text == {w["id"] for w in rec["reworded"]} and len(new_text) == 6, new_text
    assert all(load.fingerprint(w[side]["outcomes"]) == w[side]["md5"] for w in rec["reworded"] for side in ("before", "after"))
    for path in (stem + ".sql", stem + "_rollback.sql"):
        said = open(path, encoding="utf-8").read()
        assert "-- declared-rows: public.course_outcomes 1526\n" in said, path
        assert set(map(int, re.findall(r"^  \((\d+), '[0-9a-f]{32}', '", said, re.M))) >= {c["id"] for c in changed}, path


# ── One outline for a family of courses (S881, 2026-12-31) ──────────────────────────────────────────────────
# Chaffey's Active programs list GEOG 16A, GEOG 16B and GEOG 16C, and the college prints one outline for the three, as GEOG
# 16ABC. 104 of its courses stood as lacking SLOs and objectives the college had written.
def _filed(host, code):
    """The rows a load files for one code of a host's filed reads, with their marks."""
    return load.with_marks([r for r in load.rows_from(load.read_files(host), host)[0] if r["course_code"] == code])


@check("⭐ Chaffey's GEOG 16ABC outline also loads for GEOG 16A, 16B and 16C, in its printed words, flagged family_outline at 85")
def _():
    own = _filed("chaffey", "GEOG 16ABC")
    assert sorted(r["kind"] for r in own) == ["objective", "slo"], own
    rows, other = load.family_rows(own)
    assert other == [] and sorted((r["course_code"], r["kind"]) for r in rows) == [
        (c, k) for c in ("GEOG 16A", "GEOG 16B", "GEOG 16C") for k in ("objective", "slo")], (rows, other)
    for r in rows:
        mine = next(x for x in own if x["kind"] == r["kind"])
        assert r["confidence"] == 85 and r["flags"][-1] == load.FAMILY_OUTLINE and not set(r["flags"]) & {
            "title_unchecked", "title_differs", load.NOT_IN_RECORDS}, r
        assert {k: v for k, v in r.items() if k not in ("course_code", "confidence", "flags")} == {
            k: v for k, v in mine.items() if k not in ("course_code", "confidence", "flags")}, "only the code and the marks change"
    slo = next(r for r in rows if (r["course_code"], r["kind"]) == ("GEOG 16B", "slo"))
    assert slo["outcomes"][1] == ("Identify interactions within each of Earth\u2019s spheres and the connections between the "
                                  "spheres.") and len(slo["outcomes"]) == 3, slo["outcomes"]
    assert slo["source_url"].endswith("/8005?entityType=Course&reportId=225") and slo["college"] == "Chaffey College", slo
    assert [r["course_code"] for r in own] == ["GEOG 16ABC"] * 2 and all(load.FAMILY_OUTLINE not in r["flags"] for r in own), own


@check("GUARD: an outline under another title gives the course nothing and the log names it: West Valley's MATH 003BC, a "
       "support course, for MATH 3B, and Marin's PHYS 108BC, a calculus supplement, for PHYS 108B")
def _():
    for host, code, course, title in (
            ("elumen_westvalley", "MATH 003BC", "MATH 003B", "Calculus and Analytical Geometry"),
            ("elumen_marin", "PHYS 108BC", "PHYS 108B", "General Physics II")):
        rows, other = load.family_rows(_filed(host, code))
        assert rows == [] and {(x["course_code"], x["outline"], tuple(x["state_titles"])) for x in other} == {
            (course, code, (title,))}, (rows, other)
        text = "\n".join(load.family_lines([], other))
        assert course in text and code in text and title in text, text


@check("GUARD: one course whose own code ends in a run of letters is no family (El Camino's PE 105ABC and COMS 292ABCD, four "
       "letters), and a misfiled outline is given to no course")
def _():
    active = load._active_titles()["El Camino College"]
    assert "PE105ABC" in active and "COMS292ABCD" in active, "both are courses on an Active program"
    for code in ("PE 105ABC", "COMS 292ABCD"):
        own = _filed("el_camino", code)
        assert own and load.family_rows(own) == ([], []), code
    stray = [dict(r, flags=["control_number_conflict"]) for r in _filed("chaffey", "GEOG 16ABC")]
    assert load.family_rows(stray) == ([], []), "an outline whose control number is another course's"


def _family_case():
    """That folder with a read of one family outline, ART 5ABC, whose three courses are on the college's Active programs."""
    tmp = _held_case()
    path = os.path.join(tmp, "course_outcomes", "hx", "read_2_p1of1.json")
    d = json.load(open(path))
    d["rows"] = [dict(d["rows"][1], code="ART 5ABC", title="Life Drawing")]
    json.dump(d, open(path, "w"))
    os.remove(path.replace("read_2", "read_1"))
    return tmp


@check("GUARD: a course the table holds an outline of its own for keeps it, for every kind= load; the receipt says what the "
       "family gave, what it held, and the undo names every row")
def _():
    saved = load._active_titles
    load._active_titles = lambda: {"Hx College": {"ART5A": {"Life Drawing"}, "ART5B": {"Life Drawing"}, "ART5C": {"Life drawing"}}}
    own = {"id": 700, "college": "Hx College", "course_code": "ART 05B", "kind": "slo", "read_run": "1", "source_url": "u",
           "loaded_at": "2026-10-14T00:00:00+00:00", "fingerprint": "own", "outcomes": ["x"], "flags": []}
    try:
        for argv, objectives in (([], 4), (["--kind", "missing"], 4), (["--kind", "slo"], 0)):
            table = [dict(own)]
            code, rec, text, _ = _held_load(_family_case(), "21", table, *argv)
            got = sorted((k["course_code"], k["kind"]) for k in rec["inserted_keys"])
            assert code == 0 and got == sorted([("ART 5A", "slo"), ("ART 5C", "slo"), ("ART 5ABC", "slo")] + [
                (c, "objective") for c in ("ART 5A", "ART 5B", "ART 5C", "ART 5ABC")[:objectives]]), (argv, got)
            fam = rec["family_outlines"]
            assert fam["posted"] == len(got) - (2 if objectives else 1) and fam["other_title"] == [], (argv, fam)
            assert [(h["course_code"], h["kind"]) for h in fam["held"]] == [("ART 5B", "slo")], (argv, fam)
            assert "family outline held, the course has an outline of its own: Hx College ART 5B (slo)" in text, text
            assert rec["rollback"].count(",") == len(got) - 1, rec["rollback"]
            assert all(r["confidence"] == 85 for r in table if load.FAMILY_OUTLINE in (r.get("flags") or [])), table
    finally:
        load._active_titles = saved


# ── A course the state still lists by an earlier code (S881, 2026-12-31) ───────────────────────────────────
# Moreno Valley's Active programs list ECO 7; its outline prints ECON C2002. The text stood under the new code alone.
@check("⭐ Moreno Valley's ECON C2002 outline also loads for ECO 7, in its printed words, flagged renamed_course at 90, and a "
       "lecture's outline for its laboratory too: Coastline's CHEM C180C for CHEM C180 and CHEM C180L")
def _():
    for host, college, new, olds in (("rccd", "Moreno Valley College", "ECON C2002", ["ECO 7"]),
                                     ("cccd", "Coastline Community College", "CHEM C180C", ["CHEM C180", "CHEM C180L"])):
        own = [r for r in _filed(host, new) if r["college"] == college]
        assert sorted(r["kind"] for r in own) == ["objective", "slo"], own
        rows = load.renamed_rows(own)
        assert sorted((r["course_code"], r["kind"]) for r in rows) == [(c, k) for c in olds for k in ("objective", "slo")], rows
        for r in rows:
            mine = next(x for x in own if x["kind"] == r["kind"])
            assert r["confidence"] == 90 and r["flags"][-1] == load.RENAMED_COURSE and not set(r["flags"]) & {
                "title_unchecked", "title_differs", load.NOT_IN_RECORDS}, r
            assert {k: v for k, v in r.items() if k not in ("course_code", "confidence", "flags")} == {
                k: v for k, v in mine.items() if k not in ("course_code", "confidence", "flags")}, "only the code and the marks change"
        assert all(r["course_code"] == new and load.RENAMED_COURSE not in r["flags"] for r in own), "its own rows stay as they were"
        text = "\n".join(load.renamed_lines(own + rows))
        assert "%d row(s) for %d course(s)" % (len(rows), len(olds)) in text and "%s %s" % (college, olds[0]) in text, text
    assert load.renamed_lines(own) == [], "nothing is said where no course was renamed"


@check("⭐ the State's own renames: Delta's PSYC 7 outline also loads for PSYCH 7, the code the course list shows for the same control "
       "number, and only under a title the State gives that course")
def _():
    own = _filed("san_joaquin_delta_handover", "PSYC 7")
    assert own and {(r["college"], r["course_title"]) for r in own} == {("San Joaquin Delta College", "Abnormal Psychology")}, own
    rows = load.renamed_rows(own)
    assert {(r["course_code"], r["confidence"], r["flags"][-1]) for r in rows} == {("PSYCH 7", 90, load.RENAMED_COURSE)} and len(rows) == len(own), rows
    assert load.renamed_rows([dict(r, course_title="Sport Psychology in Practice") for r in own]) == [], "the code now names another course"
    assert len(load.renamed_rows([dict(r, course_title=None) for r in own])) == len(own), "no title to compare: the control number stands"


@check("GUARD: the old code gets nothing from a misfiled outline, at another college, or where the same read prints an outline "
       "of its own for it")
def _():
    own = [r for r in _filed("rccd", "ECON C2002") if r["college"] == "Moreno Valley College" and r["kind"] == "slo"]
    assert len(load.renamed_rows(own)) == 1
    assert load.renamed_rows([dict(r, flags=["control_number_conflict"]) for r in own]) == []
    assert load.renamed_rows([dict(r, college="Solano Community College") for r in own]) == []
    assert load.renamed_rows(own + [dict(own[0], course_code="ECO-7")]) == []


@check("GUARD: a renamed course the table holds an outline of its own for keeps it; the receipt says what the renamed "
       "courses gave and what was held, and the undo names every row")
def _():
    saved = load.listed_as
    load.listed_as = lambda: {"Hx College": {"ART1": ["DRAW 1", "DRAW 1L"]}}
    own = {"id": 700, "college": "Hx College", "course_code": "DRAW 01", "kind": "slo", "read_run": "1", "source_url": "u",
           "loaded_at": "2026-10-14T00:00:00+00:00", "fingerprint": "own", "outcomes": ["x"], "flags": []}
    try:
        for argv in ([], ["--kind", "missing"]):
            table = [dict(own)]
            code, rec, text, _ = _held_load(_held_case(), "31", table, *argv)
            old = sorted((r["course_code"], r["kind"]) for r in table if load.RENAMED_COURSE in (r.get("flags") or []))
            assert code == 0 and old == [("DRAW 1", "objective"), ("DRAW 1L", "objective"), ("DRAW 1L", "slo")], (argv, old)
            assert rec["renamed_courses"]["posted"] == 3 and rec["family_outlines"]["posted"] == 0, rec["renamed_courses"]
            assert [(h["course_code"], h["kind"]) for h in rec["renamed_courses"]["held"]] == [("DRAW 1", "slo")], (argv, rec)
            assert "renamed course held, the course has an outline of its own: Hx College DRAW 1 (slo)" in text, text
            assert rec["rollback"].count(",") == len(rec["inserted_keys"]) - 1, rec["rollback"]
    finally:
        load.listed_as = saved
    row = {"college": "Hx College", "course_code": "DRAW 1", "kind": "slo", "flags": [load.RENAMED_COURSE]}
    key = ("Hx College", "DRAW 1", "slo")
    assert load.family_split([row], {key: [{"flags": [load.RENAMED_COURSE]}]}) == ([row], []), "a newer read of the same outline"
    assert load.family_split([row], {key: [{"flags": ["statewide_template"]}]}) == ([row], []), "a substitute is not its own"


@check("GUARD: a family's newer read takes the place of its older one; only an outline of the course's own holds it")
def _():
    row = {"college": "Hx College", "course_code": "ART 5A", "kind": "slo", "flags": [load.FAMILY_OUTLINE]}
    key = ("Hx College", "ART 5A", "slo")
    assert load.family_split([row], {key: [{"flags": [load.FAMILY_OUTLINE]}]}) == ([row], []), "the family's older read"
    assert load.family_split([row], {key: [{"flags": []}]}) == ([], [row]), "an outline of its own"
    assert load.family_split([row], {key: [{"flags": ["statewide_template"]}]}) == ([row], []), "a substitute is not its own"
    plain = dict(row, flags=[])
    assert load.family_split([plain], {key: [{"flags": []}]}) == ([plain], []), "only family rows are held here"


@check("GUARD: a page read again gives its newest read's lists alone: Shasta's FIRS 70 loads its own objectives, never the topic an "
       "older read filed; a list found again stays, and a read asked for another college drops nothing")
def _():
    page = "https://shasta.curriqunet.com/DynamicReports/AllFieldsReportByEntity/4659?entityType=Course&reportId=1"
    topic = ["Fire service history", "Station duties"]
    own = ["Recognize the components of career preparation and goal setting.", "Complete a job application."]
    slo = ["Identify fire department resource capabilities.", "Describe the elements of fire protection."]

    def doc(run, at, objectives, outcomes=slo, slugs="shasta", status=200, collects=("slo", "objective")):
        return {"run": run, "at": at, "slugs": slugs, "part": 1, "of": 1, "complete": True, "collects": list(collects), "rows": [
            {"code": "FIRS 70", "title": "Fire Protection Organization", "course_id": 4659, "report": page, "named_by": ["shasta"],
             "status": status, "shape": "list" if outcomes else "none", "heading": "Student Learning Outcomes", "lead": None,
             "outcomes": outcomes, "maps_to": None, "fingerprint": load.fingerprint(outcomes) if outcomes else None,
             "objectives": objectives, "objectives_heading": "Objectives" if objectives else None, "objectives_lead": None,
             "objectives_fingerprint": load.fingerprint(objectives) if objectives else None}]}

    def rows(*docs):
        with tempfile.TemporaryDirectory() as folder:
            paths = []
            for d in docs:
                paths.append(os.path.join(folder, "read_%s_p1of1.json" % d["run"]))
                json.dump(d, open(paths[-1], "w"))
            got, left = load.rows_from(paths, "shasta")
        return sorted((r["kind"], r["outcomes"][0], r["read_run"]) for r in got), [(x.get("kind"), x["why"]) for x in left]
    old = doc("43168135589", "2026-11-11T09:00:00Z", topic)
    new = doc("53046982126", "2026-12-31T22:18:43Z", own)
    again = [("objective", "read 53046982126 opened the page again and holds another list")]
    want = [("objective", own[0], "53046982126"), ("slo", slo[0], "43168135589")]   # a list found twice keeps its first run
    assert rows(old, new) == (want, again), rows(old, new)
    assert rows(new, old)[0][0] == want[0] and rows(new, old)[1] == again, rows(new, old)   # the date decides, not the order
    gone = rows(old, doc("53046982126", "2026-12-31T22:18:43Z", []))
    assert gone == ([want[1]], [("objective", "read 53046982126 opened the page again and finds no list of this kind on it")]), gone
    for newer in (doc("53046982126", "2026-12-31T22:18:43Z", own, slugs="lassen"), doc("53046982126", "2026-12-31T22:18:43Z", [], outcomes=[], status=500)):
        assert ("objective", topic[0], "43168135589") in rows(old, newer)[0], rows(old, newer)
    one = doc("53046982126", "2026-12-31T22:18:43Z", own, outcomes=[], collects=("objective",))
    assert want[1] in rows(old, one)[0], ("a read of objectives alone says nothing of the SLOs", rows(old, one))


TOPIC_ROWS = os.path.join(ROOT, "kb", "migrations", "2026-12-31_s881_own_objectives")


@check("the 28 objective rows that held a topic of the content (S881): each takes the list a load files from the two reads of "
       "its page, no load files the older one, and each SQL file carries the receipt's lists")
def _():
    rec = json.load(open(TOPIC_ROWS + "_receipt.json", encoding="utf-8"))
    changed, gone = rec["updated"], [e["row"] for e in rec["deleted"]]
    assert len(changed) + len(gone) == rec["rows_read"] == 28, (len(changed), len(gone))
    filed = {}
    for college, host in rec["folders"].items():
        runs = {e["before"]["read_run"] for e in changed if e["college"] == college} | {
            str(r["read_run"]) for r in gone if r["college"] == college} | {r["run"] for r in rec["reads"] if r["college"] == college}
        paths = [p for run in sorted(runs) for p in glob.glob(os.path.join(ROOT, "kb", "course_outcomes", host, "read_%s_p*.json" % run))]
        assert len({os.path.basename(p).split("_")[1] for p in paths}) == len(runs), (college, runs)
        for r in load.with_marks([x for x in load.rows_from(paths, host)[0] if x["kind"] == "objective"]):
            filed.setdefault((r["college"], r["course_code"], r["source_url"]), []).append(r)
    for e in changed:
        page = filed.get((e["college"], e["course_code"], e["source_url"])) or []
        assert [{k: r.get(k) for k in e["after"]} for r in page] == [e["after"]], (e["college"], e["course_code"])
        assert e["before"]["fingerprint"] == load.fingerprint(e["before"]["outcomes"]), e["course_code"]
    assert not [r["course_code"] for r in gone if filed.get((r["college"], r["course_code"], r["source_url"]))]
    for path, side, other in ((TOPIC_ROWS + ".sql", "after", "before"), (TOPIC_ROWS + "_rollback.sql", "before", "after")):
        said = open(path, encoding="utf-8").read()
        lists = {r["id"]: r for r in json.loads(said.split("$j$")[1])}
        assert {i: {k: r[k] for k in e[side]} for (i, r), e in zip(sorted(lists.items()), sorted(changed, key=lambda e: e["id"]))} == {
            e["id"]: e[side] for e in changed}, path
        assert all("(%d, " % e["id"] in said and e[other]["fingerprint"] in said for e in changed), path
        assert "-- declared-rows: public.course_outcomes 28\n" in said, path


def main():
    failed = 0
    for i, (name, fn) in enumerate(checks, 1):
        try:
            fn()
            print("  ok   %d %s" % (i, name))
        except AssertionError as e:
            failed += 1
            print("  FAIL %d %s\n       %s" % (i, name, str(e)[:400]))
    print("\ncourse_outcomes_load_test.py: %d/%d checks passed" % (len(checks) - failed, len(checks)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
