#!/usr/bin/env python3
"""Course objectives are a standing part of every SLO read (S649; Sam, 2026-11-13: "add objectives to the collection
list of data from cors. they should be collected when slos are collected").

The failure modes these checks pin: a read path that files SLOs and passes over the objectives its page prints; an
outline system recorded as printing objectives whose trial pages show otherwise; a filed read that holds SLOs and no
objectives with nothing naming why; an objectives reread that posts SLO rows or loses its order, its hold or its undo.
The pinned fixtures are the filed trial pages under kb/course_outcomes/trial_<run>/. Pure-stdlib python.
"""
import glob
import gzip
import importlib.util
import json
import os
import urllib.parse
import re
import sys
import shutil
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "kb", "course_outcomes")


def _mod(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


read = _mod("course_outcomes_read", "kb/_course_outcomes_read.py")
load = _mod("course_outcomes_load", "kb/_course_outcomes_load.py")
load._state_codes = lambda: {}  # the state's spreadsheet of renamed courses is opened in tests/renamed_outline_test.py
PLAN = json.load(open(os.path.join(OUT, "objectives_reread_plan.json")))

checks = []


def check(name):
    def wrap(fn):
        checks.append((name, fn))
        return fn
    return wrap


def trial_pages(system):
    """(trial, code, parsed) for every filed trial page of one outline system."""
    out = []
    for folder in sorted(glob.glob(os.path.join(OUT, "trial_*"))):
        d = json.load(open(os.path.join(folder, "read.json")))
        for row in d["rows"]:
            sys_ = read.page_system(row.get("report") or "")
            if sys_ != system:
                continue
            stem = re.sub(r"[^A-Za-z0-9]+", "_", row["code"])
            txt, page = os.path.join(folder, stem + ".txt"), os.path.join(folder, stem + ".html.gz")
            if not (os.path.exists(txt) and os.path.exists(page)):
                continue
            got = read.parse_page(gzip.open(page, "rt").read(), open(txt).read(), sys_, row.get("report"))
            # A host whose heading carries its lead-in (Clovis, S821n) files its objectives after the base parse,
            # as the read (settle_row) and a reparse do.
            got = read.host_objectives_inline_head({**got, "report": row.get("report")}, open(txt).read())
            # A host that numbers its sections (Victor Valley, S837) reads its objectives in its own step after it.
            got = read.host_numbered_outline(got, open(txt).read())
            out.append((os.path.basename(folder), row["code"], {**got, "report": row.get("report"), "text": open(txt).read()}))
    return out


def has_slos(got):
    return bool(got.get("outcomes")) or any(g.get("outcomes") for g in got.get("groups") or [])


@check("the reader collects both kinds in the one pass, and every read's head names them")
def _():
    assert tuple(read.COR_COLLECTS) == ("slo", "objective"), read.COR_COLLECTS
    src = open(os.path.join(ROOT, "kb", "_course_outcomes_read.py")).read()
    assert '"collects": list(COR_COLLECTS)' in src, "the read head does not name what it collects"
    assert re.search(r"def parse_page\(.*\n.*\n\s*return \{\*\*_parse_outcomes\(.*\), \*\*objectives_block\(", src), \
        "parse_page no longer files objectives beside the outcomes"


@check("every read path returns the objectives keys, whatever the outline system and whether or not the page prints any")
def _():
    page = "<html><body><h3>Student Learning Outcomes</h3><ol><li>Do a thing.</li></ol></body></html>"
    text = "Student Learning Outcomes\n1. Do a thing.\n"
    for system in ("curriqunet", "courseleaf", "elumen", "other", None):
        got = read.parse_page(page, text, system)
        for k in ("objectives", "objectives_heading", "objectives_lead", "objectives_fingerprint"):
            assert k in got, (system, k)
        assert got["objectives"] == [], (system, got["objectives"])
    text2 = text + "Course Objectives:\n1. Measure a part.\n2. Read a print.\nCourse Content\n"
    got = read.parse_page(page, text2, "elumen")
    assert got["objectives"] == ["Measure a part.", "Read a print."], got["objectives"]


@check("every outline system the census names carries an objectives record, and each says printed True, False or template")
def _():
    for system in ("curriqunet", "courseleaf", "elumen"):
        rec = read.OBJECTIVES_BY_SYSTEM.get(system)
        assert rec and rec.get("printed") in (True, False, "template") and rec.get("evidence"), (system, rec)


@check("curriQunet (pinned trials): every trial page that prints SLOs also files objectives")
def _():
    pages = trial_pages("curriqunet")
    assert len(pages) >= 60, len(pages)
    # A report whose template prints no objectives section is the record's to name (Feather River's 485, S689).
    miss = [(t, c) for t, c, g in pages if has_slos(g) and not g["objectives"] and read._OBJ_RECORD.prints_on_each(g["report"])]
    assert not miss, miss[:6]
    assert read.OBJECTIVES_BY_SYSTEM["curriqunet"]["printed"] is True


@check("Clovis (pinned trial 48545354818): 'Objectives: <lead-in>:' on one line files the objectives under it, on that host alone")
def _():
    pages = {c: g for t, c, g in trial_pages("curriqunet") if t == "trial_48545354818"}
    assert len(pages) == 5, sorted(pages)
    # Counted by eye off the filed pages (S821n): the lines between the heading and "Student Learning Outcomes:".
    want = {"ACCTG 19": 1, "HOSP 20": 4, "COMM 10": 9}
    got = {c: len(pages[c]["objectives"]) for c in want}
    assert got == want, got
    assert all(g["objectives"] and g["objectives_heading"] == "Objectives" for g in pages.values()), \
        [c for c, g in pages.items() if not g["objectives"]]
    hosp = pages["HOSP 20"]
    assert hosp["objectives"][0].startswith("Apply control systems"), hosp["objectives"][0]
    assert hosp["objectives_lead"] == "In the process of completing this course, students will:", hosp["objectives_lead"]
    assert not any(o.lower().startswith("student learning outcomes") for g in pages.values() for o in g["objectives"])
    # Another host's row with the same text comes back as it was, and so does a row that already files objectives.
    row = {"report": "https://sjcc.curriqunet.com/x", "objectives": []}
    assert read.host_objectives_inline_head(row, hosp["text"]) is row
    held = {"report": "https://clovis.curriqunet.com/x", "objectives": ["Kept."]}
    assert read.host_objectives_inline_head(held, hosp["text"]) is held
    assert read.parser_fingerprint("clovis.curriqunet.com") != read.parser_fingerprint(), "the part is not in Clovis's fingerprint"


@check("Clovis's full read hands settle_row the page's text, so the inline objectives heading files on a full read too")
def _():
    # Full read 49955150703 (S826) filed objectives on 2 of 428 pages after #4913: the full read passed the page's
    # text only to outline-reader hosts, so host_objectives_inline_head ran on no text. The trial pages held theirs.
    pages = {c: g for t, c, g in trial_pages("curriqunet") if t == "trial_48545354818"}
    hosp = pages["HOSP 20"]
    report = "https://clovis.curriqunet.com/DynamicReports/AllFieldsReportByEntity/1268?entityType=Course&reportId=362"
    assert read.needs_page_text(report), "a Clovis report must get the page's text on a full read"
    assert not read.needs_page_text("https://www.gavilan.edu/x.pdf"), "a PDF host reads its text another way"
    assert not read.needs_page_text("https://sjcc.curriqunet.com/x"), "only the hosts that need the text get it"
    assert not read.needs_page_text(None)
    base = {"report": report, "objectives": [], "outcomes": hosp["outcomes"], "shape": hosp["shape"]}
    rows = [dict(base)]
    read.settle_row(rows, dict(base))
    assert not rows[-1]["objectives"], "with no text there is nothing to read: the S826 fault"
    rows = [dict(base)]
    read.settle_row(rows, dict(base, _text=hosp["text"]))
    assert len(rows[-1]["objectives"]) == 4, rows[-1]["objectives"]
    src = open(os.path.join(ROOT, "kb", "_course_outcomes_read.py")).read()
    assert 'if needs_page_text(course["report"]) and "_text" not in row:' in src, "the full read's after() must use needs_page_text"


@check("Evergreen Valley heads its SLOs 'Learning Outcomes': both lists file, on that host alone, in either order")
def _():
    # The statements are ACCTG 022's own, as an outside reader filed them on December 5, 2026, under the headings it named.
    path = os.path.join(OUT, "grok_evergreen_valley", "read_20261205122401_p1of1.json")
    filed = next(r for r in json.load(open(path))["rows"] if r["code"] == "ACCTG 022")
    assert (filed["heading"], filed["objectives_heading"]) == ("Learning Outcomes", "Objectives"), filed
    report, slos, objectives = filed["report"], filed["outcomes"], filed["objectives"]
    assert (len(slos), len(objectives)) == (3, 7)

    def page(first, second, number=False):
        out = ["ACCTG 022 Payroll Accounting", "Course Description", "A course in payroll."]
        for head, items in (first, second):
            out += [head] + ["%s%s" % ("%d. " % (i + 1) if number else "", x) for i, x in enumerate(items)]
        return "\n".join(out + ["Course Lecture Content", "Payroll laws", "Course Lab Content", "A payroll cycle",
                                "Methods of Instruction", "Lecture"])

    def read_page(text, url=report, hand=True):
        rows = [{"report": url, "status": 200, **read.parse_page("", text, "curriqunet", url)}]
        read.settle_row(rows, {**rows[0], "_text": text if hand else ""})
        return rows[0]
    two = ("Objectives", objectives), ("Learning Outcomes", slos)
    for text in (page(*two), page(*two[::-1]), page(*two, number=True), page(("Objectives:", objectives), ("LEARNING OUTCOMES:", slos))):
        got = read_page(text)
        assert got["outcomes"] == slos and got["objectives"] == objectives, got
        assert got["heading"].lower() == "learning outcomes" and got["shape"] == "list" and "page_words" not in got, got
    # An outline that leaves its objectives empty files its SLOs alone (253 of the 425 outlines on file), and the lecture
    # and lab content under them stays out of both lists: a first read, not kept, had filed it on 24 outlines of 24.
    for order in ((("Objectives", []), ("Learning Outcomes", slos)), (("Learning Outcomes", slos), ("Objectives", []))):
        alone = read_page(page(*order))
        assert alone["outcomes"] == slos and not alone["objectives"] and alone["objectives_heading"] is None, alone
    # Without the rule the objectives run on into the SLOs. A full read hands the page's text over, so it never does.
    bare = read_page(page(*two), hand=False)
    assert not bare["outcomes"] and bare["objectives"] == objectives + slos, bare
    assert read.needs_page_text(report), "an Evergreen Valley report must get the page's text on a full read"
    # Another host's row, a page that did not answer 200 and a page that never prints the line come back as they were.
    for row in ({"report": "https://sjcc.curriqunet.com/x", "status": 200}, {"report": report, "status": 500}):
        assert read.host_slo_heading(row, page(*two)) is row, row
    row = {"report": report, "status": 200, "outcomes": slos}
    assert read.host_slo_heading(row, "Student Learning Outcomes\nWeld a joint.") is row
    assert read.parser_fingerprint("evc.curriqunet.com") != read.parser_fingerprint(), "the part is not in Evergreen's fingerprint"
    assert read.parser_fingerprint("rccd.curriqunet.com") == read.parser_fingerprint(), "the part reached another host's fingerprint"


@check("CourseLeaf, the Coast district (pinned trial 38508460207): every page that prints SLOs also files objectives")
def _():
    pages = trial_pages("courseleaf")
    assert len(pages) >= 12, len(pages)
    with_slos = [(t, c, g) for t, c, g in pages if has_slos(g)]
    assert len(with_slos) >= 9, len(with_slos)
    # A miss is a page that prints an objectives heading of its own and files none. Long Beach City's COSS 272 and
    # LING 1 (trial 47111209599, #4118) print only the section title "Student Learning Outcomes & Course
    # Objectives" with SLOs under it and no objectives list: nothing to file (S770, fixing main).
    miss = [(t, c) for t, c, g in with_slos if not g["objectives"] and OBJ_HEADING.search(g["text"])]
    assert not miss, miss
    assert sum(1 for t, c, g in with_slos if g["objectives"]) >= 9, "fewer than 9 CourseLeaf pages file objectives"
    assert read.OBJECTIVES_BY_SYSTEM["courseleaf"]["printed"] is True


OBJ_HEADING = re.compile(r"^[ \t]*(course |measurable |specific )*objectives[ \t]*:?[ \t]*$", re.I | re.M)


@check("eLumen (pinned trials): objectives are filed exactly where the visible text prints a heading, never from source")
def _():
    pages = trial_pages("elumen")
    assert len(pages) >= 90, len(pages)
    for folder in sorted(glob.glob(os.path.join(OUT, "trial_*"))):
        d = json.load(open(os.path.join(folder, "read.json")))
        for row in d["rows"]:
            if read.page_system(row.get("report") or "") != "elumen":
                continue
            stem = re.sub(r"[^A-Za-z0-9]+", "_", row["code"])
            txt = os.path.join(folder, stem + ".txt")
            if not os.path.exists(txt):
                continue
            text = open(txt).read()
            page = gzip.open(os.path.join(folder, stem + ".html.gz"), "rt").read()
            got = read.parse_page(page, text, "elumen")
            printed = bool(read.objectives_of(text)["objectives"])
            assert bool(got["objectives"]) == printed, (folder, row["code"])
    assert read.OBJECTIVES_BY_SYSTEM["elumen"]["printed"] == "template"


@check("Contra Costa's commented-out Course Objectives (trial 42346448758) are not read: the page does not print them")
def _():
    folder = os.path.join(OUT, "trial_42346448758")
    page = gzip.open(os.path.join(folder, "BUS_102.html.gz"), "rt").read()
    assert "Course Objectives:" in page and "<!--" in page.split("Course Objectives:")[0][-400:], "fixture moved"
    got = read.parse_page(page, open(os.path.join(folder, "BUS_102.txt")).read(), "elumen")
    assert got["objectives"] == [], got["objectives"]


def newest_reads(out_dir=None):
    """What the load would take for each college: (host, slug) -> the docs of load.read_files(host, [slug]), the
    newest complete slice per part. A reread with an unfinished part keeps the earlier run's slice in view, as the
    load would post it, so the guard sees the courses that slice leaves without objectives."""
    out_dir = out_dir or OUT
    saved = load.OUT_DIR
    load.OUT_DIR = out_dir
    out = {}
    try:
        for host_dir in sorted(glob.glob(os.path.join(out_dir, "*"))):
            host = os.path.basename(host_dir)
            if not os.path.isdir(host_dir) or host.startswith("trial_"):
                continue
            slugs = set()
            for _, d in load._heads(host):
                if d.get("complete"):
                    slugs |= load._slug_set(d)
            for slug in sorted(slugs):
                # A college whose only complete read is in never_load has no loadable read: the load posts nothing
                # for it, so the guards skip it rather than read docs[0] of an empty list (COBIx on #3586, point 2).
                paths = load.read_files(host, [slug])
                if paths:
                    out[(host, slug)] = [json.load(open(p)) for p in paths]
    finally:
        load.OUT_DIR = saved
    return out


@check("a college whose only complete read is never_load has no loadable read, and the guards skip it")
def _():
    tmp = tempfile.mkdtemp(prefix="never_load_")
    try:
        os.makedirs(os.path.join(tmp, "example.edu"))
        head = {"at": "2026-11-01T00:00:00Z", "run": 44535960153, "part": 1, "of": 1, "slugs": "feather_river", "complete": True,
                "system": "elumen", "rows": [{"code": "ADMJ 102", "status": 200, "outcomes": ["x"]}]}
        json.dump(head, open(os.path.join(tmp, "example.edu", "read_44535960153_p1of1.json"), "w"))
        json.dump({"never_load": {"44535960153": "table headers as SLOs"}}, open(os.path.join(tmp, "queue.json"), "w"))
        assert newest_reads(tmp) == {}, newest_reads(tmp)
        os.remove(os.path.join(tmp, "queue.json"))
        assert list(newest_reads(tmp)) == [("example.edu", "feather_river")], newest_reads(tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


def guarded(reads):
    """The reads the two objectives GUARDs hold to their bar: every host but a COR collection wave's grok_<slug>
    folder. A wave is bar-and-flag (Sam, 2026-11-30 afternoon note, Part 1: no hard gates on content), so one college
    whose outlines print few objectives never refuses the wave; its objectives share is reported per college in the
    wave PR's counts table instead (scripts/cor_drop_intake.py counts_md; COBIx on #4013, item 2)."""
    return {k: v for k, v in reads.items() if not k[0].startswith("grok_")}


@check("the objectives GUARDs skip grok_ hosts (a COR wave reports its objectives share, never fails on it)")
def _():
    reads = {("grok_foothill", "foothill"): [], ("rccd", "riverside_city"): []}
    assert list(guarded(reads)) == [("rccd", "riverside_city")], guarded(reads)


@check("GUARD: a filed read that holds SLOs files objectives too, or the reread plan names why none exist")
def _():
    named = {s for step in PLAN["order"] for s in step["slugs"]}
    named |= {r["slug"] for r in PLAN["not_reread"]} | {r["slug"] for r in PLAN["held"]}
    reads = guarded(newest_reads())
    assert len(reads) >= 19, len(reads)
    bad = []
    for (host, slug), docs in sorted(reads.items()):
        rows = [r for d in docs for r in d["rows"]]
        if not any(has_slos(r) for r in rows):
            continue
        filed = any(r.get("objectives") for r in rows)
        system = docs[0].get("system")
        printed = (read.OBJECTIVES_BY_SYSTEM.get(system) or {}).get("printed")
        if filed:
            continue
        if slug in named:
            continue
        if printed is not True and all("objectives" in r for r in rows):
            continue  # the objectives reader ran, and this system's template printed none: the record names why
        if all("objectives" in r for r in rows) and not any(read.prints_objectives(r.get("report"))
                                                             for r in rows if has_slos(r)):
            continue  # the objectives reader ran, and each SLO page's report prints no objectives section (S689)
        bad.append((host, slug, system, printed, "SLOs and no objectives, and the reread plan does not name it"))
    assert not bad, bad


@check("GUARD: a read the objectives reader ran on a system that prints them files objectives on most SLO pages")
def _():
    for (host, slug), docs in sorted(guarded(newest_reads()).items()):
        if read.OBJECTIVES_BY_SYSTEM.get(docs[0].get("system"), {}).get("printed") is not True:
            continue
        rows = [r for d in docs for r in d["rows"]]
        if not all("objectives" in r for r in rows):
            continue  # filed before the reader took objectives: the plan's reread
        slo = [r for r in rows if has_slos(r)]
        # An objectives-only host's outlines print no SLOs (Citrus, S782; read.OBJECTIVES_ONLY_HOSTS): its pages that
        # answered stand in for the SLO pages, so the same bar holds them to objectives on most pages.
        if urllib.parse.urlparse(docs[0].get("host") or "").netloc.lower() in read.OBJECTIVES_ONLY_HOSTS:
            slo = [r for r in rows if r.get("status") == 200]
        # A host folder whose objectives the load also files as SLOs (Butte College, Sam 2026-12-09;
        # load.OBJECTIVES_AS_SLOS) prints no SLOs of its own either: when its read holds no SLO page, the pages that
        # answered stand in the same way, held to objectives on most of them. A page that prints SLOs keeps the bar.
        if not slo and host in load.OBJECTIVES_AS_SLOS:
            slo = [r for r in rows if r.get("status") == 200]
        assert slo, (host, slug, "no SLO pages")
        # A page from a report whose template prints no objectives section is not counted (Feather River's 485, S689), nor
        # one from a report that prints them on some outlines only (San Jose City's 352, S881).
        slo = [r for r in slo if read._OBJ_RECORD.prints_on_each(r.get("report"))]
        if not slo:
            continue
        obj = [r for r in slo if r.get("objectives")]
        assert len(obj) * 2 >= len(slo), (host, slug, len(obj), len(slo))


@check("the reread plan covers every SLO college without objectives (a landed step may stay until it moves to done), "
       "holds De Anza and College of Marin, reads none twice")
def _():
    reads = newest_reads()
    no_obj = {slug for (host, slug), docs in reads.items()
              if any(has_slos(r) for d in docs for r in d["rows"])
              and not all("objectives" in r for d in docs for r in d["rows"])}
    planned = {s for step in PLAN["order"] for s in step["slugs"]}
    skipped = {r["slug"] for r in PLAN["not_reread"] if r["state"] == "none_printed"}
    assert no_obj <= planned | skipped, sorted(no_obj - planned - skipped)
    done = {r["slug"] for r in PLAN["done"]}
    assert not (done & no_obj), sorted(done & no_obj)
    assert not (done & planned), sorted(done & planned)
    assert {"de_anza", "college_of_marin"} <= {r["slug"] for r in PLAN["held"]}
    assert not ({"de_anza", "college_of_marin"} & planned)
    for r in PLAN["not_reread"]:
        if r["state"] == "none_printed":
            assert read.OBJECTIVES_BY_SYSTEM[r["system"]]["printed"] != True, r  # noqa: E712
    assert len(planned) == sum(len(s["slugs"]) for s in PLAN["order"]), "a college in two steps"


@check("the reread plan runs most exhibit articulations first, one host at a time, with trigger lines that resolve")
def _():
    steps = PLAN["order"]
    arts = [s["articulations"] for s in steps]
    assert arts == sorted(arts, reverse=True), arts
    assert [s["step"] for s in steps] == list(range(1, len(steps) + 1))
    for s in steps:
        lines = dict(x.split("=", 1) for x in s["read"])
        assert lines.get("run") == "<today's date>", s["host"]
        assert lines.get("parts", "").isdigit() and int(lines["parts"]) == s["parts"], s["host"]
        if "index" in lines:
            assert os.path.exists(os.path.join(ROOT, lines["index"])), lines["index"]
            assert lines.get("slugs"), s["host"]
        else:
            assert lines.get("catalog") in s["slugs"], s["host"]
        assert s["load"] == ["host=%s" % s["host"], "kind=objective",
                             "slugs=%s" % ",".join(sorted(s["slugs"]))], s["load"]
        assert s["branch"].startswith("claude/slo-objectives-"), s["branch"]
        # The reread repeats the first read's slugs string and part count, so its slices replace that read's.
        first = glob.glob(os.path.join(OUT, s["host"], "read_%s_p1of*.json" % s["first_read"]))
        assert len(first) == 1, (s["host"], s["first_read"])
        fd = json.load(open(first[0]))
        assert lines.get("slugs", lines.get("catalog")) == fd["slugs"], (s["host"], fd["slugs"])
        assert int(lines["parts"]) == fd["of"], (s["host"], lines["parts"], fd["of"])
        assert os.path.isdir(os.path.join(OUT, s["host"])), s["host"]
    cccd = [s for s in steps if s["host"] == "cccd"]
    assert all("after" in s for s in cccd[1:]), "a second read on one host must wait for the first"


@check("the objectives load posts objective rows only, and its receipt names the kind, what it held back and the undo")
def _():
    trial = os.path.join(OUT, "trial_42573515439", "read.json")
    rows, _ = load.rows_from([trial], "cuesta")
    kinds = {r["kind"] for r in rows}
    assert kinds == {"slo", "objective"}, kinds
    only, held = load.only_kind(rows, "objective")
    assert only and {r["kind"] for r in only} == {"objective"} and held == len(rows) - len(only), (len(only), held)
    assert load.only_kind(rows, "all") == (rows, 0)
    res = [{"inserted_keys": [{"id": 7, "college": "Cuesta College", "course_code": "X 1", "kind": "objective"}],
            "kept": 3}]
    rec = load.receipt_of("cuesta", "123456", [trial], only, [], res, None, "objective", held)
    assert rec["kind"] == "objective" and rec["held_back"] == held, rec
    assert rec["rollback"] == "delete from public.course_outcomes where id in (7);", rec["rollback"]
    wf = open(os.path.join(ROOT, ".github", "workflows", "course-outcomes-load.yml")).read()
    assert "s/^kind=//p" in wf and '--kind "${kind:-all}"' in wf, "the load workflow does not pass kind"
    assert "s/^slugs=//p" in wf and '--slugs "$slugs"' in wf, "the load workflow does not pass slugs"


@check("the load stays insert-only with kind in the key, so an objective row never replaces an SLO row")
def _():
    sql = open(os.path.join(ROOT, "kb", "migrations", "2026-11-05_course_outcomes_kind.sql")).read()
    assert "on conflict (college, course_code, source_url, kind, fingerprint) do nothing" in sql
    body = sql.split("create or replace function public.course_outcomes_load", 1)[1]
    assert not re.search(r"^\s*(update|delete)\b", body, re.I | re.M), "an update or delete in the load function"


CUESTA = os.path.join(OUT, "trial_42573515439", "read.json")


@check("read_one, the path a full read takes, files the objectives keys and items from a pinned curriQunet page")
def _():
    folder = os.path.dirname(CUESTA)
    row = json.load(open(CUESTA))["rows"][0]
    stem = re.sub(r"[^A-Za-z0-9]+", "_", row["code"])
    page = {"status": 200, "final_url": row["report"], "title": row["code"],
            "html": gzip.open(os.path.join(folder, stem + ".html.gz"), "rt").read(),
            "body": open(os.path.join(folder, stem + ".txt")).read()}
    saved = read.cor.load_full
    read.cor.load_full = lambda reader, url: page
    try:
        got = read.read_one(None, {"code": row["code"], "report": row["report"]})
    finally:
        read.cor.load_full = saved
    for k in ("objectives", "objectives_heading", "objectives_lead", "objectives_fingerprint"):
        assert k in got, k
    assert got["objectives"] and got["outcomes"], (len(got["objectives"]), len(got["outcomes"]))


class FakeTable:
    """course_outcomes under the migration's unique key; fail_on: the call that commits, then raises."""
    def __init__(self, seed=(), fail_on=None):
        self.rows, self.calls, self.fail_on, self.next_id = {}, 0, fail_on, 1000
        for r in seed:
            self.put(r)

    @staticmethod
    def key(r):
        return (r["college"], r["course_code"], r["source_url"], r.get("kind", "slo"), r["fingerprint"])

    def put(self, r):
        if self.key(r) in self.rows:
            return None
        self.next_id += 1
        self.rows[self.key(r)] = dict(r, id=self.next_id)
        return self.next_id

    def rpc(self, body, key):
        self.calls += 1
        ins, kept = [], 0
        for r in body["p_rows"]:
            new = self.put(r)
            if new is None:
                kept += 1
            else:
                ins.append({"id": new, "college": r["college"], "course_code": r["course_code"],
                            "kind": r.get("kind", "slo")})
        if self.calls == self.fail_on:
            raise TimeoutError("timed out")
        return {"inserted_keys": ins, "kept": kept}

    def page(self, path, key, start):
        """The live read main() makes before it posts (re-parsed blocks, S866n): this table's rows, a page at a time."""
        rows = sorted(self.rows.values(), key=lambda r: r["id"])
        return [dict(r, kind=r.get("kind", "slo")) for r in rows[start:start + load.LIVE_PAGE]]


def run_main(table, argv, batch=None):
    """load.main against the pinned Cuesta read and a fake table, receipts in a temp dir: (exit, receipt)."""
    saved = (load.read_files, load._rpc, load.RECEIPTS, load.BATCH, os.environ.get("SUPABASE_SERVICE_KEY"),
             load.whole_run_problem, load._get_page, load._probe)
    tmp = tempfile.mkdtemp(prefix="co_load_")
    load.read_files = lambda host, slugs=None: [CUESTA]
    load.whole_run_problem = lambda host, slugs, paths: None  # a trial file is no run; the refusal has its own check
    load._rpc = table.rpc
    load._get_page = table.page
    load._probe = lambda path, key: 200   # the table has the confidence and flags columns
    load.RECEIPTS = tmp
    if batch:
        load.BATCH = batch
    os.environ["SUPABASE_SERVICE_KEY"] = "dummy"
    try:
        code = load.main(argv)
    finally:
        load.read_files, load._rpc, load.RECEIPTS, load.BATCH = saved[:4]
        load.whole_run_problem, load._get_page, load._probe = saved[5:8]
        if saved[4] is None:
            os.environ.pop("SUPABASE_SERVICE_KEY", None)
        else:
            os.environ["SUPABASE_SERVICE_KEY"] = saved[4]
    files = glob.glob(os.path.join(tmp, "*.json"))
    rec = json.load(open(files[0])) if files else None
    shutil.rmtree(tmp, ignore_errors=True)
    return code, rec


@check("main() with --kind objective: every posted row an objective, held_back the SLO count, ids exactly the inserts")
def _():
    rows, _ = load.rows_from([CUESTA], "cuesta")
    slo = [r for r in rows if r["kind"] == "slo"]
    obj = [r for r in rows if r["kind"] == "objective"]
    table = FakeTable(seed=slo + obj[:3])  # the SLOs and three objectives already loaded
    before = set(table.rows)
    code, rec = run_main(table, ["--host", "cuesta", "--run", "1234567", "--kind", "objective"])
    assert code == 0 and rec, (code, rec)
    new = [v for k, v in table.rows.items() if k not in before]
    assert all(v["kind"] == "objective" for v in new) and len(new) == len(obj) - 3, len(new)
    assert rec["kind"] == "objective" and rec["held_back"] == len(slo), (rec["held_back"], len(slo))
    assert rec["posted"] == len(obj) and rec["kept"] == 3, (rec["posted"], rec["kept"])
    assert sorted(k["id"] for k in rec["inserted_keys"]) == sorted(v["id"] for v in new)
    assert rec["rollback_by_key_if_error"] is None and rec["error"] is None, "a key-scoped delete on a clean receipt"
    assert all(k["kind"] == "objective" for k in rec["inserted_keys"])


def _apply_delete(table, stmt):
    """A receipt's rollback_by_key, applied to the fake: kind in (...) and (college, read_run) in (...)."""
    head, tail = stmt.split("and (college, read_run) in", 1)
    kinds = set(re.findall(r"'([a-z]+)'", head))
    pairs = {(c.replace("''", "'"), int(run)) for c, run in re.findall(r"\('((?:[^']|'')*)', (\d+)\)", tail)}
    gone = [k for k, v in table.rows.items()
            if v.get("kind", "slo") in kinds and (v["college"], int(v["read_run"])) in pairs]
    for k in gone:
        del table.rows[k]
    return len(gone)


@check("UNDO: a batch that commits and loses its response is covered by the receipt's rollback_by_key")
def _():
    rows, _ = load.rows_from([CUESTA], "cuesta")
    assert len([r for r in rows if r["kind"] == "objective"]) > 10
    table = FakeTable(fail_on=2)
    code, rec = run_main(table, ["--host", "cuesta", "--run", "1234567", "--kind", "objective"], batch=5)
    assert code == 1 and rec["error"].startswith("batch 2"), (code, rec and rec["error"])
    held = len(table.rows)
    assert held == 10 and len(rec["inserted_keys"]) == 5, (held, len(rec["inserted_keys"]))  # 5 rows no id names
    assert rec["posted"] == 10, rec["posted"]  # the batches sent, the failed one included
    assert _apply_delete(table, rec["rollback_by_key_if_error"]) == held and not table.rows, len(table.rows)


@check("rollback_by_key never reaches another kind or another read of the same college, and doubles a quote")
def _():
    rows, _ = load.rows_from([CUESTA], "cuesta")
    slo = [r for r in rows if r["kind"] == "slo"]
    obj = [r for r in rows if r["kind"] == "objective"]
    other = dict(obj[0], read_run="999999999", fingerprint="x" * 32)
    table = FakeTable(seed=slo + obj + [other])
    _apply_delete(table, load.rollback_by_key(obj))
    left = list(table.rows.values())
    assert len(left) == len(slo) + 1, len(left)
    assert {v["kind"] for v in left if v["read_run"] != "999999999"} == {"slo"}
    assert "Jacinto''s" in load.rollback_by_key([dict(obj[0], college="Mt. San Jacinto's")])


@check("a kind= load that finds no rows of that kind fails loudly, so a stale kind= line cannot pass as a load")
def _():
    saved = load.only_kind
    load.only_kind = lambda rows, kind: ([], len(rows))
    table = FakeTable()
    try:
        code, rec = run_main(table, ["--host", "cuesta", "--run", "1234567", "--kind", "objective"])
    finally:
        load.only_kind = saved
    assert code == 1 and rec is None and table.calls == 0, (code, rec, table.calls)


@check("--slugs keeps the Coast district's other colleges out of one college's load")
def _():
    all_ = load.read_files("cccd")
    for slug in ("golden_west", "coastline_community", "orange_coast"):
        only = load.read_files("cccd", [slug])
        assert only and {json.load(open(p))["slugs"] for p in only} == {slug}, slug
    mixed = {json.load(open(p))["slugs"] for p in all_}
    assert {"golden_west", "orange_coast"} <= mixed, mixed  # unfiltered, one college's load reposts the others


@check("the Commons outcomes card counts each slice once, from its newest run, so a reread never doubles it")
def _():
    cs = _mod("commons_status", "kb/_build_commons_status.py")
    tmp = tempfile.mkdtemp(prefix="co_cs_")
    dst = os.path.join(tmp, "kb", "course_outcomes", "laspositas")
    os.makedirs(dst)
    filed = glob.glob(os.path.join(OUT, "laspositas", "read_*.json"))
    # The college's newest filed run alone (S663: Las Positas now holds its first read and the objectives reread).
    newest = max(int(json.load(open(p))["run"]) for p in filed)
    one = [p for p in filed if int(json.load(open(p))["run"]) == newest]
    for p in one:
        d = json.load(open(p))
        json.dump(d, open(os.path.join(dst, os.path.basename(p)), "w"))
        d["run"] = str(int(d["run"]) + 1)
        json.dump(d, open(os.path.join(dst, "read_%s_p%dof%d.json" % (d["run"], d["part"], d["of"])), "w"))
    got = cs.building_outcomes(tmp)
    want = sum(json.load(open(p))["summary"]["outcomes"] for p in one)
    assert got["facts"]["outcomes"] == want and got["facts"]["reads"] == len(one), (got["facts"], want)


def _shasta_with_reread(tmp, part2_complete):
    """Shasta's filed read, plus a reread (a newer run, objectives on every row) whose part 2 may be unfinished."""
    dst = os.path.join(tmp, "shasta")
    os.makedirs(dst)
    # The first filed read alone, its two parts (S808n: a new-only reread of one part sits beside it since Dec 14, and
    # the fixture needs a part 2 to leave unfinished).
    filed = glob.glob(os.path.join(OUT, "shasta", "read_*_p*of*.json"))
    first = min(int(json.load(open(p))["run"]) for p in filed)
    for p in sorted(filed):
        d = json.load(open(p))
        if int(d["run"]) != first:
            continue
        shutil.copy(p, dst)
        d["run"] = str(int(d["run"]) + 1)
        if d["part"] == 2:
            d["complete"] = part2_complete
        json.dump(d, open(os.path.join(dst, "read_%s_p%dof%d.json" % (d["run"], d["part"], d["of"])), "w"))
    return first + 1


@check("PARTIAL REREAD: a kind= load refuses a read whose newest run has an unfinished part, naming it")
def _():
    tmp = tempfile.mkdtemp(prefix="co_part_")
    saved = load.OUT_DIR
    try:
        run = _shasta_with_reread(tmp, part2_complete=False)
        load.OUT_DIR = tmp
        paths = load.read_files("shasta")
        runs = sorted({json.load(open(p))["run"] for p in paths})
        assert len(runs) == 2, runs  # the ordinary selection mixes the two runs
        problem = load.whole_run_problem("shasta", [], paths)
        assert problem and "part 2 of 2 is not complete" in problem and str(run) in problem, problem
        code = load.main(["--host", "shasta", "--kind", "objective", "--dry"])
        assert code == 1, code
        # The guard sees what the load would take: the old part 2 stays in view.
        docs = newest_reads(tmp)[("shasta", "shasta")]
        assert sorted(d["run"] for d in docs) == runs, [d["run"] for d in docs]
        shutil.rmtree(tmp)
        tmp = tempfile.mkdtemp(prefix="co_part_")
        _shasta_with_reread(tmp, part2_complete=True)
        load.OUT_DIR = tmp
        paths = load.read_files("shasta")
        assert len(paths) == 2, paths
        assert load.whole_run_problem("shasta", [], paths) is None
        assert load.main(["--host", "shasta", "--kind", "objective", "--dry"]) == 0
    finally:
        load.OUT_DIR = saved
        shutil.rmtree(tmp, ignore_errors=True)


@check("--slugs: an entry no complete read names fails, naming it, even beside a good one")
def _():
    assert load.unknown_slugs("cccd", ["orange_coast", "golden_wset"]) == ["golden_wset"]
    assert load.unknown_slugs("cccd", ["orange_coast", "golden_west"]) == []
    assert load.main(["--host", "cccd", "--kind", "objective", "--slugs", "orange_coast,golden_wset", "--dry"]) == 2


@check("the full read's loop (read_courses) files every row with the objectives keys")
def _():
    folder = os.path.dirname(CUESTA)
    trial = json.load(open(CUESTA))["rows"][:3]

    def fake(reader, url):
        row = next(r for r in trial if r["report"] == url)
        stem = re.sub(r"[^A-Za-z0-9]+", "_", row["code"])
        return {"status": 200, "final_url": url, "title": row["code"],
                "html": gzip.open(os.path.join(folder, stem + ".html.gz"), "rt").read(),
                "body": open(os.path.join(folder, stem + ".txt")).read()}
    saved = read.cor.load_full
    read.cor.load_full = fake
    seen = []
    try:
        rows = read.read_courses(None, [{"code": r["code"], "report": r["report"]} for r in trial], [],
                                 lambda n, c, row: seen.append(n))
    finally:
        read.cor.load_full = saved
    assert seen == [1, 2, 3] and len(rows) == 3, seen
    assert all("objectives" in r and r["objectives"] for r in rows), [len(r.get("objectives") or []) for r in rows]
    src = open(os.path.join(ROOT, "kb", "_course_outcomes_read.py")).read()
    assert "read_courses(reader, todo, rows, after)" in src, "main() no longer reads through read_courses"


@check("the Commons card counts a reread once whatever its slugs order or part count")
def _():
    cs = _mod("commons_status", "kb/_build_commons_status.py")
    tmp = tempfile.mkdtemp(prefix="co_cs2_")
    try:
        dst = os.path.join(tmp, "kb", "course_outcomes", "rccd")
        os.makedirs(dst)
        old = glob.glob(os.path.join(OUT, "rccd", "read_*.json"))
        for p in old:
            shutil.copy(p, dst)
        d = json.load(open(old[0]))
        # A whole reread: it files every row the reads before it do. One of a few rows adds to them (commons_status_build_test).
        d.update(run="99999999999", at="2099-01-01T00:00:00Z", part=1, of=1, slugs="moreno_valley,norco,riverside_city",
                 summary={"outcomes": 7}, rows=[r for p in old for r in json.load(open(p))["rows"]])
        json.dump(d, open(os.path.join(dst, "read_99999999999_p1of1.json"), "w"))
        got = cs.building_outcomes(tmp)
        assert got["facts"]["outcomes"] == 7 and got["facts"]["reads"] == 1, got["facts"]
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


# Every place that reads the course_outcomes table, and how it names the kind (COBIx on #3263: a reader that keeps
# the newest read_run per course with no kind takes a reread's objectives for SLOs).
READERS = {
    "coci_lookup.js": "kind=eq.slo",
    "cpl_pathways.js": "kind=eq.slo; the course panel kind=in.(slo,objective), each kind under its own heading",
    "commons_data.js": "the SLO panel's subject drill reads kind=in.(slo,objective), each kind under its own heading (#3412)",
    "commons_canonical_lists.js": "kind=eq.slo on Unique SLOs and Course SLOs; objectives are not read",
    "program_requirements.js": "kind=eq.slo",
    "library/adopt/evidence.js": "a request's evidence reads kind=in.(slo,objective), the newest read of each kind apart, each quote and list under its own kind's name",
    "kb/_build_adopt_align.py": "kind=eq.slo",
    "kb/_build_exhibit_slo_neighbors.py": "kind=eq.slo",
    "kb/_mid_outcomes_compare.py": "keys on kind",
    "kb/_commons_data_live.py": "counts by kind",
    "kb/_outcome_form_words_fix.py": "either kind, each row changed under its own kind: a lead-in leaves SLO and objective "
                                     "lists alike, \"Lecture\" and \"Lab\" an SLO list alone (S881)",
    "kb/_outcome_headings_fix.py": "either kind, each row changed under its own kind: a heading leaves SLO and objective "
                                   "lists alike (S880)",
    "kb/_outcome_labels_fix.py": "o.kind = 'slo': a label stands before an outcome alone, never before an objective (S880)",
    "kb/_outcome_letters_fix.py": "either kind, each row changed under its own kind: a broken letter is made whole in SLO "
                                  "and objective lists alike (S880)",
    "kb/_outcome_line_breaks_fix.py": "either kind, each row changed under its own kind: a written-out line break is read in "
                                      "SLO and objective lists alike (S881)",
    "kb/_outcome_page_words_fix.py": "either kind, each row changed under its own kind: a page's own word leaves SLO and "
                                     "objective lists alike (S880)",
    "kb/_outcome_rows_fix.py": "either kind, each row changed under its own kind: Foothill's and Madera's next section "
                               "ends an SLO list alone (S880)",
    "kb/_outcome_reread_fix.py": "either kind, each row changed under its own kind: a newer read's SLO list never takes an "
                                 "objective list's place (S880)",
    "kb/_sister_outcomes.py": "kind = 'slo': a sister college's outcomes, never its objectives, stand in for a gap (S880)",
    "kb/_statewide_objectives.py": "kind = 'objective': only a course with no objectives of its own takes the statewide "
                                   "outline's, filed as objectives (S881)",
    "scripts/queue_status.py": "o.kind = 'slo'",
}
TABLE_READ = re.compile(r"course_outcomes\?|from (public\.)?course_outcomes\b|\"course_outcomes\", OUTCOMES_QS", re.I)


@check("GUARD: every reader of the course_outcomes table names a kind, so objectives never stand in for SLOs")
def _():
    skip = ("tests/", "kb/receipts/", "kb/migrations/", "kb/course_outcomes/", "docs/", "archive/",
            "kb/_course_outcomes_load.py")
    found = {}
    for path in glob.glob(os.path.join(ROOT, "**", "*"), recursive=True):
        rel = os.path.relpath(path, ROOT)
        if (not os.path.isfile(path) or rel.startswith(skip) or "node_modules" in rel
                or not rel.endswith((".py", ".js", ".ts", ".mjs", ".sql"))):
            continue
        try:
            lines = open(path, encoding="utf-8").read().split("\n")
        except (UnicodeDecodeError, OSError):
            continue
        for i, line in enumerate(lines):
            if TABLE_READ.search(line) and not re.match(r"\s*(--|#|//|\*)", line) and "delete from" not in line:
                found.setdefault(rel, []).append("\n".join(lines[max(0, i - 2):i + 4]))
    assert set(found) == set(READERS), (sorted(set(found) - set(READERS)), sorted(set(READERS) - set(found)))
    for rel, windows in found.items():
        for w in windows:
            assert "kind" in w or "OUTCOMES_QS" in w, (rel, w[:300])  # OUTCOMES_QS is held below
    live = open(os.path.join(ROOT, "kb", "_commons_data_live.py")).read()
    assert re.search(r'OUTCOMES_QS = "select=[^"]*\bkind\b', live), "the Commons live read no longer selects kind"


@check("every list of what is collected from course outlines names objectives beside SLOs")
def _():
    docs = {
        "docs/reference/data_dictionary.md": r"### Course SLOs[\s\S]*?### Course objectives",
        "docs/reference/scheduled_sessions.md": r"11\. \*\*The course SLO and objectives read",
        "docs/reference/lanes/program-requirements-harvest.md": r"objectives_reread_plan",
        "kb/course_outcomes/queue.json": r"objective",
    }
    for rel, pat in docs.items():
        assert re.search(pat, open(os.path.join(ROOT, rel)).read(), re.I), rel


def main():
    failed = 0
    for i, (name, fn) in enumerate(checks, 1):
        try:
            fn()
            print("  ok   %d %s" % (i, name))
        except AssertionError as e:
            failed += 1
            print("  FAIL %d %s\n       %s" % (i, name, str(e)[:400]))
        except Exception as e:  # noqa: BLE001
            failed += 1
            print("  FAIL %d %s\n       %s: %s" % (i, name, type(e).__name__, str(e)[:400]))
    print("\ncourse_outcomes_objectives_standing_test.py: %d/%d checks passed" % (len(checks) - failed, len(checks)))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
