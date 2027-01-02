#!/usr/bin/env python3
"""The Commons tab's builder (kb/_build_commons_status.py) reads every row from the committed
files, and a figure it cannot read is null beside its error, never a zero.

Sam, 2026-10-18 20:10Z: "Build it as a tab now." The tab (commons.js) draws whatever this
builder writes to kb/status/commons.json, so the contract guarded here is the file's shape:
five rows in the mock-up's order, each with a complete pair, its tests, known issues naming an
owner, settled procedures and a machine stamp; and the S343 rule that a failed read says so.

Run from the repo root: python3 tests/commons_status_build_test.py
"""
import importlib.util
import json
import re
import os
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("build_commons", os.path.join(ROOT, "kb", "_build_commons_status.py"))
B = importlib.util.module_from_spec(spec)
spec.loader.exec_module(B)

results = []


def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + ((" — " + str(detail)) if (detail and not cond) else ""))


# ── the file, as the daily run writes it ──
with tempfile.TemporaryDirectory() as tmp:
    out = os.path.join(tmp, "commons.json")
    r = subprocess.run([sys.executable, os.path.join(ROOT, "kb", "_build_commons_status.py"), "--root", ROOT, "--out", out, "--quiet"],
                       capture_output=True, text=True, timeout=300)
    check("the builder exits 0 on the repo", r.returncode == 0, r.stderr[-400:])
    with open(out, encoding="utf-8") as f:
        data = json.load(f)

check("schema 1 with a written_at stamp", data.get("schema") == 1 and str(data.get("written_at", "")).endswith("Z"))
rows = data.get("rows", [])
check("five rows in the mock-up's order", [r.get("key") for r in rows] == ["requirements", "exhibit", "course", "cr", "subjects"])
for r in rows:
    key = r.get("key")
    pair = r.get("pair") or []
    # A link to the home or to one of its routes (a card may open a view inside its tab).
    check(key + ": a title, a home (a tab hash or SkyView's page) and a link to it", r.get("title")
          and (str(r.get("tab", "")).startswith("#") or str(r.get("tab", "")).endswith("/prototype/skyview.html"))
          and any(l.get("href") == r.get("tab") or str(l.get("href", "")).startswith(str(r.get("tab")) + "/")
                  for l in r.get("links", [])))
    check(key + ": the row read without an error", not r.get("error"), r.get("error"))
    check(key + ": the complete pair is two whole numbers with the count inside the universe",
          pair and isinstance(pair[0].get("n"), int) and isinstance(pair[0].get("of"), int) and 0 <= pair[0]["n"] <= pair[0]["of"],
          pair[:1])
    # The Commons' step 3 (S425): a count may open a list under its tab (#canonical-subj4/progress).
    check(key + ": the pair opens the tab", pair and str(pair[0].get("open") or "").startswith(r.get("tab") or "~"))
    check(key + ": at least one test behind the count", isinstance(r.get("tests"), list) and len(r["tests"]) >= 1)
    check(key + ": every known issue carries a count, words and an owner",
          all(isinstance(i.get("n"), int) and i.get("words") and i.get("owner") for i in r.get("issues", [])),
          [i for i in r.get("issues", []) if not (isinstance(i.get("n"), int) and i.get("words") and i.get("owner"))])
    check(key + ": at least one known issue and one settled procedure", len(r.get("issues", [])) >= 1 and len(r.get("procedures", [])) >= 1)
    m = r.get("machine") or {}
    check(key + ": a machine stamp with what and when", m.get("what") and m.get("at"), m)
    check(key + ": the sources it read are named", isinstance(r.get("sources"), list) and len(r["sources"]) >= 1)
    check(key + ": no figure is a bare zero", all(i.get("n") != 0 for i in r.get("issues", [])) and pair[0].get("n") != 0)

req = rows[0]
f = req.get("facts") or {}
# Every Commons action opens the reference's List (Sam, 2026-11-03), on the filter a count names where the List has one.
check("Programs: the card and its counts open CPL Pathways' List, the issues its Fail and Not read yet filters",
      req["links"][0]["href"] == "#program-requirements/list" and all(p_["open"] == "#program-requirements/list" for p_ in req["pair"])
      and [i["open"] for i in req["issues"] if i["open"] != "#commons/data"] == ["#program-requirements/list/fail", "#program-requirements/list/unread"][:len([i for i in req["issues"] if i["open"] != "#commons/data"])],
      (req["links"], [p_["open"] for p_ in req["pair"]], [i["open"] for i in req["issues"]]))
_ex = [r for r in rows if r["key"] == "exhibit"][0]
_ns = [i for i in _ex["issues"] if i.get("open") == "#commons/lists/exhibits/job/nosubj"]
# The committed worklist read 0 once the Exhibit common subjects loaded (ba684f89), and a row drops an issue whose n is 0,
# so the committed build holds the issue only while the count is above 0. The test's own worklist (S779) keeps the
# routine count, its carry and its history key under test whatever the committed count reads.
_wl_n = json.load(open(os.path.join(ROOT, "kb", "exhibit_subject_out", "worklist.json")))["no_subject"]
check("Exhibits: on the committed worklist, the no-subject issue shows its count while above 0 and drops at 0",
      (len(_ns) == 1 and _ns[0]["n"] == _wl_n) if _wl_n else not _ns, (_wl_n, _ns))
_real_load = B.load_json
B.load_json = lambda root, rel: ({"no_subject": 3, "left_exhibits": 5, "items": [{"title": "T%d" % k} for k in range(3)]}
                                 if rel == "kb/exhibit_subject_out/worklist.json" else _real_load(root, rel))
try:
    _exf = B.row_exhibit(ROOT)
finally:
    B.load_json = _real_load
_nsf = [i for i in _exf["issues"] if i.get("open") == "#commons/lists/exhibits/job/nosubj"]
check("Exhibits: credentials with no Common SUBJ is a routine count from the subject fill's worklist (S638), so the day history carries its trend",
      len(_nsf) == 1 and isinstance(_nsf[0]["n"], int) and _nsf[0]["carry"] == "routine" and _nsf[0]["n"] == 3
      and B.routine_readings([_exf]).get(B.issue_key("exhibit", _nsf[0])) == 3,
      _nsf)
# The exhibit universe counts the titles MAP carries with no entry yet (S662): a procedure that classifies a backlog
# title writes it already stamped, so a universe of the reference's keys alone grew by exactly the day's stamps.
ex_ = [r for r in rows if r.get("key") == "exhibit"][0]
_f = ex_.get("facts") or {}
_audit = json.load(open(os.path.join(ROOT, "kb", "exhibit_audit", "latest.json"), encoding="utf-8"))["stats"]
check("Exhibits: the universe is the larger of the reference's titles and the audit's titles plus its backlog, never their sum",
      _f.get("backlog") == (_audit.get("unclassified_in_map") or 0)
      and ex_["pair"][0]["of"] == max(_f["titles"], (_audit.get("total_raw_titles") or 0) + _f["backlog"]),
      (_f.get("titles"), _f.get("backlog"), ex_["pair"][0]["of"]))
import re as _re
sys.path.insert(0, os.path.join(ROOT, "kb")); import retired_titles as _RT  # noqa: E402,E702


def _pairs_floor_breaches(root):
    """The days whose exhibit universe in kb/status/commons_history.json falls below that day's audit report (its titles
    plus its backlog) less the titles a committed retire receipt had removed by that day. A title leaves the reference
    only through a retire receipt (#4519/#4544, read through kb/retired_titles.py), so a universe that shrinks any other
    way is a lost read."""
    hist = json.load(open(os.path.join(root, "kb", "status", "commons_history.json"), encoding="utf-8")).get("pairs", {})
    bad = []
    for d, x in sorted(hist.items()):
        md = os.path.join(root, "kb", "exhibit_audit", d + ".md")
        if not x.get("exhibit") or not os.path.exists(md):
            continue
        t = open(md, encoding="utf-8").read()
        k = _re.search(r"\*\*(\d+)\*\* raw exhibit titles in KB", t)
        m = _re.search(r"\*\*(\d+)\*\* raw titles in current MAP", t)
        if k and m and x["exhibit"][1] < int(k.group(1)) + int(m.group(1)) - len(_RT.retired(root, through=d)):
            bad.append(d)
    return bad


_bad = _pairs_floor_breaches(ROOT)
check("Exhibits: every day of the pairs series counts at least that day's titles plus its unclassified backlog, "
      "less the titles retired by a receipt on or before that day", not _bad, _bad)
# The guard on a fixture: a report of 100 titles and 5 backlog, a universe of 95. With no receipt the shrink is a lost
# read; a receipt dated that day removing 10 titles allows it; the same receipt dated the next day does not.
with tempfile.TemporaryDirectory() as _fx:
    for _sub in ("status", "exhibit_audit", "stale_title_retires"):
        os.makedirs(os.path.join(_fx, "kb", _sub))
    json.dump({"pairs": {"2026-12-10": {"exhibit": [50, 95, None]}}}, open(os.path.join(_fx, "kb", "status", "commons_history.json"), "w"))
    open(os.path.join(_fx, "kb", "exhibit_audit", "2026-12-10.md"), "w").write(
        "- **100** raw exhibit titles in KB\n- **5** raw titles in current MAP data but **NOT** in KB\n")
    _no_receipt = _pairs_floor_breaches(_fx)
    _rc = {"removed": {"old %d" % k: {} for k in range(10)}}
    json.dump(_rc, open(os.path.join(_fx, "kb", "stale_title_retires", "receipt_2026-12-10.json"), "w"))
    _same_day = _pairs_floor_breaches(_fx)
    os.rename(os.path.join(_fx, "kb", "stale_title_retires", "receipt_2026-12-10.json"),
              os.path.join(_fx, "kb", "stale_title_retires", "receipt_2026-12-11.json"))
    _next_day = _pairs_floor_breaches(_fx)
check("Exhibits: a universe that shrinks with no retire receipt by that day fails the pairs floor; one a receipt explains passes",
      _no_receipt == ["2026-12-10"] and _same_day == [] and _next_day == ["2026-12-10"], (_no_receipt, _same_day, _next_day))
check("Exhibits: the card and its counts open the Exhibits list of College Collections; held titles and conflicts open the Commons Exhibits list; the procedures open Rules, never the retired CER",
      _ex["links"][0]["href"] == "#commons/lists/exhibits" and all(p_["open"] == "#commons/lists/exhibits" for p_ in _ex["pair"])
      # Item 12: the titles MAP stopped listing open nothing (Sam kept them all, 2026-12-15); no Common SUBJ opens its round.
      # S643: the renamed titles on the review list and the unacknowledged returned titles open the Review view's list.
      # Wave 3 item 11: the held titles and the conflicts are worked on the Commons Exhibits list.
      and all(i["open"] in ("#commons/lists/exhibits/titles", None, "#commons/lists/exhibits/job/nosubj",
                            "#commons/lists/exhibits/renamed") for i in _ex["issues"])
      and _ex["procedures"][0]["open"] == "#exhibits/rules",
      (_ex["links"], [p_["open"] for p_ in _ex["pair"]], [i["open"] for i in _ex["issues"]], _ex["procedures"][0].get("open")))
check("Exhibits: the held titles and the conflicts keep their old history keys, so a stall keeps its first day (Wave 3 item 11)",
      B.issue_key("exhibit", {"open": "#commons/lists/exhibits/titles", "words": "titles held for a person"}) == "exhibit|#exhibits/held|titles held for a person"
      and B.issue_key("exhibit", {"open": "#commons/lists/exhibits/titles", "words": "saved assignments the fold holds"})
      == "exhibit|#exhibits/conflict|saved assignments the fold holds")
building = data.get("building", [])
check("the three building references follow the rows (S552): credentials, outcomes, skills",
      [b.get("key") for b in building] == ["credentials", "outcomes", "skills"])
for b in building:
    bp = (b.get("pair") or [{}])[0]
    check(b.get("key", "?") + ": a count with no universe, its words, and a machine stamp, read without an error",
          isinstance(bp.get("n"), int) and bp.get("n") > 0 and bp.get("of") is None and bp.get("words")
          and (b.get("machine") or {}).get("at") and not b.get("error"), b.get("error") or bp)
check("credentials: the catalog's own counts", (building[0].get("facts") or {}).get("issuers") and "issuers" in building[0]["pair"][0]["words"])
check("outcomes: counted from the committed reads, colleges by the courses' named_by",
      isinstance((building[1].get("facts") or {}).get("colleges"), list) and len(building[1]["facts"]["colleges"]) >= 1
      and building[1]["facts"].get("reads", 0) >= 1)
with tempfile.TemporaryDirectory() as _tmp:
    os.makedirs(os.path.join(_tmp, "kb", "course_outcomes", "x"))
    with open(os.path.join(_tmp, "kb", "course_outcomes", "x", "read_1_p1of1.json"), "w") as _f:
        json.dump({"run": "1", "slugs": "a,b", "summary": {"outcomes": 3}, "rows": [
            {"outcomes": ["o"], "named_by": ["a"]},
            {"outcomes": [], "groups": [{"group": None, "outcomes": ["g1", "g2"]}], "named_by": ["b"]},
            {"outcomes": [], "groups": [{"group": None, "outcomes": []}], "named_by": ["c"]}]}, _f)
    _bo = B.building_outcomes(_tmp)["facts"]
check("outcomes: a page read as groups (SDCCD's colleges, Irvine Valley's untitled entries) counts as a course; one "
      "whose groups hold none does not (second reader on #3642)",
      _bo["courses"] == 2 and _bo["colleges"] == ["a", "b"], _bo)

# COBIx on #4770: a new-only reread holds only the courses it asked for, so it adds to the whole read and never replaces it.
with tempfile.TemporaryDirectory() as _tmp:
    _d = os.path.join(_tmp, "kb", "course_outcomes", "x")
    os.makedirs(_d)
    def _w(name, doc):
        with open(os.path.join(_d, name), "w") as _f:
            json.dump(doc, _f)
    _row = lambda code, out=("o",): {"code": code, "course_id": code, "outcomes": list(out), "named_by": ["a"]}
    _w("read_1_p1of2.json", {"run": "1", "slugs": "a", "summary": {"outcomes": 2}, "rows": [_row("A 1"), _row("A 2")]})
    _w("read_1_p2of2.json", {"run": "1", "slugs": "a", "summary": {"outcomes": 1}, "rows": [_row("A 3"), _row("A 4", ())]})
    _whole = B.building_outcomes(_tmp)["facts"]
    # The new-only slice's summary counts all three of its rows, A 1 among them, which the whole read already holds.
    _w("read_2_p1of1.json", {"run": "2", "slugs": "a", "summary": {"outcomes": 3}, "new_only": {"asked": 2},
                             "rows": [_row("A 4"), _row("A 5"), _row("A 1")]})
    _added = B.building_outcomes(_tmp)["facts"]
    _w("read_3_p1of1.json", {"run": "3", "slugs": "a", "summary": {"outcomes": 9}, "rows": [_row("A 1"), _row("A 9")]})
    _reread = B.building_outcomes(_tmp)["facts"]
check("outcomes: a new-only reread beside a whole read adds its new courses and the count never falls; a course both "
      "hold is counted once, its outcomes too (COBIx on #4770)",
      _whole["courses"] == 3 and _added["courses"] == 5 and _added["reads"] == 3 and _added["outcomes"] == 5, (_whole, _added))
check("outcomes: a later whole reread still supersedes the reads before it, the new-only one included",
      _reread["courses"] == 2 and _reread["reads"] == 1 and _reread["outcomes"] == 9, _reread)

# S881: a read of a few named courses stood for the whole college on the card (Saddleback's 11 courses for its 1,301, and
# San Joaquin Delta's 2 for its 977). It adds to the whole read, as the load reads it (_with_reads_a_partial_reread_superseded).
with tempfile.TemporaryDirectory() as _tmp:
    _d = os.path.join(_tmp, "kb", "course_outcomes", "x")
    os.makedirs(_d)
    def _w(run, slugs, codes, lines=1, **head):
        with open(os.path.join(_d, "read_%s_p1of1.json" % run), "w") as _f:
            json.dump(dict(head, run=str(run), slugs=slugs, summary={"outcomes": lines * len(codes)},
                           rows=[{"code": c, "course_id": c, "outcomes": ["o"] * lines, "named_by": slugs.split(",")} for c in codes]), _f)
        return {k: v for k, v in B.building_outcomes(_tmp)["facts"].items() if k != "colleges"}
    _full = _w(1, "a,b", ["A %d" % i for i in range(1, 11)])
    _short = _w(2, "a,b", ["A 1", "A 2"], lines=5)
    _again = _w(3, "a,b", ["A 11"])
    _one = _w(4, "b", ["A 3", "A 12"])
    _late = _w(5, "b,a", ["A %d" % i for i in range(1, 7)], lines=2)
    _next = _w(6, "b", ["A 13"])
    # A college whose first read asked only for the courses it lacked (El Camino, Fresno City and Santa Rosa stand so).
    _only = _w(20, "z", ["Z %d" % i for i in range(1, 11)], new_only={"asked": 10})
    _beside = _w(21, "z", ["Z 11"])
check("outcomes: a read of a few named courses never stands for a college that has a full read on file: it adds the courses "
      "the full read lacks, each course counted once (S881: Saddleback's 11 courses stood for its 1,301)",
      _full == {"outcomes": 10, "courses": 10, "reads": 1} and _short == {"outcomes": 10, "courses": 10, "reads": 2}, (_full, _short))
check("outcomes: two such reads in a row still leave the full read counted", _again == {"outcomes": 11, "courses": 11, "reads": 3}, _again)
check("outcomes: a read of one college of a district adds to the district's full read, and the district's next full read takes the place "
      "of both (S881: Riverside City's 42 courses)",
      _one == {"outcomes": 12, "courses": 12, "reads": 4} and _late == {"outcomes": 12, "courses": 6, "reads": 1}
      and _next == {"outcomes": 13, "courses": 7, "reads": 2}, (_one, _late, _next))
check("outcomes: a new-only read that is a college's first stays counted beside the short read after it",
      _only == {"outcomes": 23, "courses": 17, "reads": 3} and _beside == {"outcomes": 24, "courses": 18, "reads": 4}, (_only, _beside))

check("Program Requirements: complete + failing + unread = the active universe",
      f.get("complete") + f.get("failing") + f.get("unread") == f.get("active") == req["pair"][0]["of"], f)
check("Program Requirements: its run log is named (kb/status/program-requirements.json)",
      req.get("status_file") == "kb/status/program-requirements.json")
# S678 (#3464 item 8): beside them, Sam's blocked-catalog hunt, from the one source the College Data Collection page reads,
# until every college is filed.
sys.path.insert(0, os.path.join(ROOT, "kb")); import _blocked_catalogs as _BC  # noqa: E402,E702
check("Program Requirements: the issues are the failing and the unread counts, then the blocked-catalog hunt while it is open",
      [i["n"] for i in req["issues"]] == [f.get("failing"), f.get("unread")] + ([_BC.queue_issue(ROOT)["n"]] if _BC.queue_issue(ROOT) else []))
ex = rows[1].get("facts") or {}
check("Exhibit: a person's and a cohort's stamps sum to the stamped titles", ex.get("person") + ex.get("cohort") == ex.get("stamped"))
# Ruling D13: the pair is the review-stamp measure, an AI-checked stamp counted at the one partial-credit weight.
check("Exhibit: the pair credits each AI-checked stamp at its weight and every other stamp in full",
      rows[1]["pair"][0]["n"] == ex.get("credited")
      == ex.get("stamped") - ex.get("ai_checked") + int(round(ex.get("ai_checked") * ex.get("ai_checked_weight"))),
      (rows[1]["pair"][0]["n"], ex.get("credited"), ex.get("stamped"), ex.get("ai_checked")))
# Sam, 2026-12-26, on 3D Animation 1: a save on a credential is the review of every title under it. Counted here from the two files, each
# title once and at its strongest: a person's save, then a batch's, then COBI's own check.
_saver = {t["ut"]: t.get("curated_by") for t in B.js_object(ROOT, "credential_reference_data.js")["unified_titles"]}
_seen = {"person": 0, "batch": 0, "ai": 0}
for _v in B.load_json(ROOT, "kb/unified_titles.json").values():
    _marks = [m for m in (_saver.get(_v.get("unified_title")), _v.get("reviewed_at") and (_v.get("reviewed_by") or "a person")) if m]
    if _marks:
        _seen["person" if any(not m.endswith("@bot") for m in _marks) else "ai" if len(_marks) == 1 and _v.get("review_kind") == "ai_checked" else "batch"] += 1
check("Exhibit: a save on a credential counts for every title under it, a person's over a batch's over COBI's own check",
      (ex.get("person"), ex.get("cohort"), ex.get("ai_checked")) == (_seen["person"], _seen["batch"] + _seen["ai"], _seen["ai"]) and all(_seen.values()), (ex.get("person"), ex.get("cohort"), ex.get("ai_checked"), _seen))
co = rows[2]
check("Course: the Courses List is the row's home and its pair opens it, SkyView the second word, Progress the third "
      "(Sam, 2026-11-04: \"I want to be able to use list or skyview. Skyview is still too buggy to make the main workspace\"); "
      "each issue opens its job's List filter (S574)",
      co["tab"] == "#coci-lookup/courses"
      and co["links"] == [{"href": "#coci-lookup/courses", "text": "Open the Courses List"},
                          {"href": "https://cpl-initiative.github.io/cpl-project-tracker/prototype/skyview.html", "text": "Open SkyView"},
                          {"href": "#coci-lookup/progress", "text": "Open Progress"}]
      and all(p.get("open") == co["tab"] for p in co["pair"])
      and all((i.get("open") or "").startswith("#coci-lookup/list/") for i in co["issues"]))
cr = rows[3]
crf = cr.get("facts") or {}
# S437 (the CR Progress view; Open Asks Sheet 108 card 5): one pair, the wordings that resolve to a
# settled reference of every wording, a rule's placements and a curator's beyond them summing to it.
check("CR: settled wordings of every wording first, opening the List (Sam, 2026-11-03)",
      cr["pair"][0]["n"] == crf.get("settled") and cr["pair"][0]["of"] == crf.get("wordings")
      and cr["pair"][0]["open"] == "#commons/lists/crs" and cr["links"][0]["href"] == "#commons/lists/crs" and cr["tests"] == ["rule-settled", "curator-decided"])
check("CR: a rule's wordings and a curator's beyond them sum to the settled count, the rest unsettled",
      crf.get("rule_wordings") + crf.get("curator_only") == crf.get("settled")
      and crf.get("settled") + crf.get("unsettled") == crf.get("wordings")
      and crf.get("settled_rows") + crf.get("unsettled_rows") == crf.get("rows"))
check("CR: the head bands nest (top 50, 100, 250) and none settles more than it holds",
      all(crf["head"][k]["settled"] <= crf["head"][k]["of"] for k in ("50", "100", "250"))
      and crf["head"]["50"]["settled"] <= crf["head"]["100"]["settled"] <= crf["head"]["250"]["settled"])
check("CR: every count opens a filter of the tab",
      all(i["open"] in ("#commons/lists/crs/open", "#commons/lists/crs/names") for i in cr["issues"]) and cr["procedures"][0]["open"] == "#commons/lists/crs/auto")
check("CR: history keys keep the old Common CR Reference opens so a stall keeps its first day",
      B.issue_key("cr", {"open": "#commons/lists/crs/open", "words": "wordings no rule places and no curator has decided, where a curator judges across groups"})
      == "cr|#cr-reference/open|wordings no rule places and no curator has decided, where a curator judges across groups"
      and B.issue_key("cr", {"open": "#commons/lists/crs/names", "words": "groups an official number reaches whose title shares no word with the wordings, held for a check"})
      == "cr|#cr-reference/names|groups an official number reaches whose title shares no word with the wordings, held for a check")
# The settling rule on a fixture: a confirmed decision settles its members less the ones it split out,
# a folded wording settles though its own group carries no decision, and a deferred decision settles nothing.
with tempfile.TemporaryDirectory() as fx:
    os.makedirs(os.path.join(fx, "kb", "receipts"))
    def grp(key, recs, auto=False, rows=1):
        return {"key": key, "acts_automatically": auto, "wordings": len(recs), "members": [{"rec": r, "rows": rows} for r in recs]}
    with open(os.path.join(fx, "kb", "cr_reference_worklist.json"), "w") as f:
        json.dump({"_stats": {"auto_groups": 1, "rung_5_groups": 4, "total_rows": 13},
                   "groups": [grp("a", ["a1", "a2"], auto=True, rows=5), grp("b", ["b1", "b2"]), grp("c", ["c1"]), grp("d", ["d1"]), grp("e", ["e1"])]}, f)
    with open(os.path.join(fx, "kb", "receipts", "cr_reference_decisions_2026-10-20_fixture.json"), "w") as f:
        json.dump({"items": [], "rows": [
            {"group_key": "b", "decision": "confirmed", "members": ["b1", "b2", "c1"], "excluded": ["b2"]},
            {"group_key": "d", "decision": "deferred", "members": ["d1"], "excluded": []}]}, f)
    fxr = B.row_cr(fx)["facts"]
    check("CR fixture: a rule settles a1 and a2; a decision b1 and the folded c1, not the split-out b2 or the deferred d1",
          fxr["rule_wordings"] == 2 and fxr["curator_only"] == 2 and fxr["settled"] == 4 and fxr["unsettled"] == 3, fxr)
    fxw = B.row_cr(fx)
    notes = lambda r: " ".join(w.get("words") or "" for w in r["procedures"])
    check("CR fixture ⭐: with no live sync committed, the card's method note says which saves it counts, in words (#3510 B4; S758)",
          fxw["facts"]["decisions_through"] == "Oct 20, 2026" and "saved through Oct 20, 2026" in notes(fxw), notes(fxw))
    # #3447 item 2 (#3510 B4): a decision saved on the tab lands in the live table only; its synced row moves the count.
    os.makedirs(os.path.join(fx, "kb", "status"), exist_ok=True)
    with open(os.path.join(fx, B.CR_LIVE), "w") as f:
        json.dump({"read_at": "2026-11-18T10:00:00Z", "rows": [
            {"group_key": "e", "decision": "confirmed", "members": ["e1"], "excluded": [], "updated_at": "2026-11-17T20:00:00Z"},
            {"group_key": "d", "decision": "confirmed", "members": ["d1"], "excluded": [], "updated_at": "2026-11-16T20:00:00Z"}]}, f)
    live = B.row_cr(fx)
    check("CR fixture ⭐: a live decision synced from cr_reference_decisions settles its wordings and moves the unsettled count (3 to 1)",
          live["facts"]["settled"] == 6 and live["facts"]["unsettled"] == 1 and live["issues"][0]["n"] == 1, live["facts"])
    check("CR fixture: once the live rows are synced, the 'saved through' words leave the card",
          live["facts"]["decisions_through"] is None and "saved through" not in live["pair"][0]["words"] + notes(live), notes(live))
    check("CR fixture: the row names the synced file among its sources", B.CR_LIVE in (live.get("sources") or []), live.get("sources"))
    # COBIx on #3517 finding 3: the sync keeps only its allowlisted columns; a row carrying who saved it fails the read.
    with open(os.path.join(fx, B.CR_LIVE), "w") as f:
        json.dump({"rows": [{"group_key": "e", "decision": "confirmed", "members": ["e1"], "excluded": [],
                             "updated_at": "2026-11-17T20:00:00Z", "updated_by": "someone@example.edu"}]}, f)
    try:
        B.live_cr_rows(fx)
        refused = None
    except ValueError as e:
        refused = str(e)
    check("CR fixture ⭐: a synced row naming who saved it (updated_by) fails the read, never reaches the card",
          refused is not None and "updated_by" in refused, refused)
sub = rows[4].get("facts") or {}
check("Subjects: a person's and a cohort's confirmations sum to the confirmed count", sub.get("person") + sub.get("cohort") == sub.get("confirmed"))
# S425: the pair is the settled count (confirmed, on the authority rule, in no collision), never above the confirmed count,
# and its words say MQ discipline (Sam, 2026-10-19).
check("Subjects: settled is the confirmed count less the collisions, and the pair carries it",
      sub.get("settled") == rows[4]["pair"][0]["n"] and sub.get("settled") <= sub.get("confirmed") and rows[4]["pair"][0]["of"] == sub.get("disciplines"))
check("Subjects: the pair's words say MQ disciplines and name the three tests", "MQ disciplines" in rows[4]["pair"][0]["words"]
      and rows[4]["tests"] == ["confirmed", "authority rule", "collision-free"])
check("Subjects: the card and its counts open #commons/lists/subjects (Wave 2 PR 7), every issue that list or the Courses List",
      rows[4]["links"][0]["href"] == "#commons/lists/subjects" and rows[4]["pair"][0]["open"] == "#commons/lists/subjects"
      and len(rows[4]["pair"]) == 1
      # S574: an issue opens its job filtered; the stray identity codes are courses' identities, so the Courses List's.
      and all((i.get("open") or "") == "#commons/lists/subjects" or i.get("open") == "#coci-lookup/list/stray" for i in rows[4]["issues"]))
# A collision issue is listed only while a collision exists (the AGAB re-key of 2026-10-19 closed the one, S427):
# a known issue with nothing in it is not an issue, and facts.shared keeps the measure.
# The unconfirmed issue leaves the list at zero too (every MQ discipline confirmed, 2026-11-04, S566).
collision_issues = [i for i in rows[4]["issues"] if "two MQ disciplines" in i.get("words", "")]
modal_issues = [i for i in rows[4]["issues"] if "modal code, unconfirmed" in i.get("words", "")]
check("Subjects: the unconfirmed issue, when listed, opens the Subjects list, and a collision issue, when one is listed, the same list",
      all(i["open"] == "#commons/lists/subjects" for i in modal_issues) and bool(sub.get("modal")) == bool(modal_issues)
      and all(i["open"] == "#commons/lists/subjects" for i in collision_issues)
      and bool(sub.get("shared")) == bool(collision_issues))
if os.path.exists(os.path.join(ROOT, "kb", "csr_out", "latest.json")):
    with open(os.path.join(ROOT, "kb", "csr_out", "latest.json"), encoding="utf-8") as fh:
        _scan0 = json.load(fh)
    _anch = sum(1 for f in _scan0.get("findings") or [] if f.get("rule") in ("cs9_anchor_subj_diverge", "cs9_anchor_dead_format"))
    check("Subjects: with the daily scan's file, the stray codes and the anchor entries are re-key issues with an owner",
          all(i.get("owner") for i in rows[4]["issues"]) and sub.get("scanned_at")
          and any("identity codes" in i.get("words", "") and i.get("carry") == "reaches" for i in rows[4]["issues"])
          and [i["n"] for i in rows[4]["issues"] if "curated anchor entries" in i.get("words", "")] == ([_anch] if _anch else [])
          and all(i.get("carry") == "reaches" for i in rows[4]["issues"] if "curated anchor entries" in i.get("words", "")))
if os.path.exists(os.path.join(ROOT, "kb", "csr_out", "latest.json")):
    # The card's findings count is the Subjects page's (S561): judgment findings less the ones another item counts.
    with open(os.path.join(ROOT, "kb", "csr_out", "latest.json"), encoding="utf-8") as fh:
        _scan = json.load(fh)
    _want = sum(1 for f in _scan.get("findings") or [] if f.get("needs_judgment")
                and f.get("rule") not in ("cs7_unreviewed", "cs4_aligned", "cs4_missed_alignment", "cs2_dup",
                                          "cs9_anchor_subj_diverge", "cs9_anchor_dead_format"))
    _got = [i["n"] for i in rows[4]["issues"] if "to confirm or note" in i.get("words", "")]
    # A zero leaves the list (SkyBeacon, 2026-11-06: Sam noted all nine weak mnemonics and the card kept asking).
    check("Subjects: the scan-findings issue counts what the tab's opened page counts (S561), and leaves at zero", _got == ([_want] if _want else []))
    check("Subjects: the skip list keeps the scan rules the retired tab used, the anchor rules included",
          set(B.CSR_ASK_SKIP) == {"cs7_unreviewed", "cs4_aligned", "cs4_missed_alignment", "cs2_dup", "cs9_anchor_subj_diverge", "cs9_anchor_dead_format"})
    check("Subjects: history keys keep the old CSR opens so a stall keeps its first day",
          B.issue_key("subjects", {"open": "#commons/lists/subjects", "words": "scan findings to confirm or note (a modal choice without a note)"})
          == "subjects|#canonical-subj4/list/scan|scan findings to confirm or note (a modal choice without a note)")
if os.path.exists(os.path.join(ROOT, "kb", "csr_procedures.json")):
    with open(os.path.join(ROOT, "kb", "csr_procedures.json"), encoding="utf-8") as f:
        store = json.load(f)
    on = [p for p in store["procedures"] if p.get("on")]
    check("Subjects: the procedures cell counts the store's procedures in force and names the rules",
          rows[4]["procedures"][0]["n"] == len(on) and sub.get("procedures_on") == len(on)
          and all(any(p["name"] == w["words"] for p in on) for w in rows[4]["procedures"][1:]
                  if not w["words"].startswith("Counted from"))  # the timing line (S561) names no procedure
          and rows[4]["procedures"][-1]["words"].startswith("Counted from the picks"))

# ── One pair per row (Sam, 2026-11-30, 6:45 AM PT ruling; S758): a person's confirm is a back-end score input ──
check("S758: every row writes its first pair alone; no pair or test counts a person's confirmations",
      all(len(r["pair"]) == 1 and "confirmed by a person" not in r["tests"]
          and not re.search(r"by a person|a person's|a cohort's|session cohort", r["pair"][0].get("words") or "") for r in rows),
      [(r["key"], r["pair"]) for r in rows])
check("S758: the confirmed counts stay in facts for the score",
      cr["facts"].get("confirmed") == crf.get("curator_wordings") and rows[4]["facts"]["person"] + rows[4]["facts"]["cohort"] == rows[4]["facts"]["confirmed"]
      and "person" in rows[1]["facts"] and "confirmed" in rows[0]["facts"])
check("S758: the CR's rule and curator split sits in a method note, never the big figure's words",
      "by a curator" not in cr["pair"][0]["words"]
      and any(("%s more by a curator" % format(crf.get("curator_only"), ",")) in (w.get("words") or "") for w in cr["procedures"]),
      (cr["pair"][0]["words"], cr["procedures"]))
with tempfile.TemporaryDirectory() as tmp:
    os.makedirs(os.path.join(tmp, "kb"))
    with open(os.path.join(tmp, "kb", "coci_curation.json"), "w") as f:
        json.dump({"curations": {
            "ART M1001": {"unified_title": "Drawing", "reviewed_by": "map@rccd.edu"},
            "ART M10AA": {"merge_into": "ART M1002", "reviewed_by": "MAP@rccd.edu"},
            "ART M1003": {"unified_title": "Painting", "reviewed_by": "automerge-v1@bot"},
            "ART M9999": {"discipline": "Art", "reviewed_by": "map@rccd.edu"}}}, f)
    cf = B.confirmed_cards(tmp, {"rows": [{"id": "ART M1001", "k": "X", "fr": "ready"}, {"id": "ART M1001", "k": "C", "fr": "needs_review"},
                                          {"id": "ART M1002", "k": "C", "fr": "needs_review"}, {"id": "ART M10AA", "k": "C", "fr": "ready", "nc": 1, "fl": ["merged"]},
                                          {"id": "ART M1003", "k": "C", "fr": "ready"}]})
    # Distinct cards a course flag leaves in (Sam, 2026-11-17: flag the record, never delete it): a merge target's C and
    # X rows count once, ready when either is; the merged card itself (nc) counts on its target.
    check("confirmed: Course counts the card a save is keyed on and the card it places a course into, once per card, "
          "a flagged card and a cohort never", cf == {"confirmed": 2, "ready": 1, "kept": {"merged": 1}}, cf)
import importlib.util as _iu
_sp = _iu.spec_from_file_location("sync_checked", os.path.join(ROOT, "kb", "_sync_program_checked.py"))
SC = _iu.module_from_spec(_sp); _sp.loader.exec_module(SC)
check("Pathways sync: a person's checks only, no address, college and number and day in a stable order",
      SC.shape([{"college": "B", "control_number": 2, "checked_by": "slee@cccco.edu", "checked_at": "2026-10-04T01:02:03Z"},
                {"college": "A", "control_number": "01", "checked_by": "Sam", "checked_at": "2026-10-10T00:00:00Z"},
                {"college": "C", "control_number": "9", "checked_by": "trial@bot", "checked_at": None}])
      == [["A", "01", "2026-10-10"], ["B", "2", "2026-10-04"]])
req = rows[0]
check("Pathways: facts read the synced checks, and the complete share is a subset (no pair carries them, S758)",
      req["facts"]["confirmed"] is not None and req["facts"]["confirmed_complete"] <= req["facts"]["confirmed"] and len(req["pair"]) == 1)

# ── the S343 rule: a source that cannot be read is null with its error, never a zero ──
with tempfile.TemporaryDirectory() as empty:
    bare = B.build(empty)
    check("an empty root still writes five rows", [r["key"] for r in bare["rows"]] == ["requirements", "exhibit", "course", "cr", "subjects"])
    check("every row of an empty root carries its error and a null pair",
          all(r.get("error") and r["pair"][0]["n"] is None and r["pair"][0]["of"] is None for r in bare["rows"]),
          [(r["key"], r.get("error")) for r in bare["rows"]])
    check("an unread row draws no zero anywhere", all(i.get("n") != 0 for r in bare["rows"] for i in r.get("issues", [])))

# ── the one queue (Sam, 2026-11-04, S573): every issue names who carries it, and the queue groups the person items ──
allissues = [(r["key"], i) for r in data["rows"] for i in r.get("issues", [])]
check("every known issue names who carries it: a routine or one of the four reasons",
      all(i.get("carry") in B.CARRY_KEYS for _, i in allissues), [(k, i.get("words")) for k, i in allissues if i.get("carry") not in B.CARRY_KEYS])
q = data.get("queue") or {}
check("the status file carries the queue, its four reasons in order",
      [g["key"] for g in q.get("reasons", [])] == ["no_procedure", "unsure", "reaches", "keep_call"])
check("the queue leaves nothing unsorted on the repo", not q.get("unsorted"), q.get("unsorted"))
person = sum(len(g["items"]) for g in q.get("reasons", []))
check("every issue lands once: the person items and the carried ones add up to the issues",
      person + len(q.get("carried", [])) == len(allissues), (person, len(q.get("carried", [])), len(allissues)))
check("a routine's issue never reaches a person's queue",
      all(i["words"] not in [x["words"] for g in q.get("reasons", []) for x in g["items"]]
          for _, i in allissues if i.get("carry") == "routine"))
probe = B.build_queue([{"key": "x", "title": "X", "issues": [{"n": 3, "words": "a new issue", "owner": "someone"},
                                                             {"n": None, "words": "an unread one", "carry": "unsure", "error": "E"}]}])
check("an issue that names no reason lands under unsorted, so it cannot hide",
      [i["words"] for i in probe.get("unsorted", [])] == ["a new issue"])
check("an unread issue keeps its null and its error in the queue",
      probe["reasons"][1]["items"] == [{"ref": "x", "title": "X", "n": None, "words": "an unread one", "owner": None, "open": None, "error": "E"}])

# ── a stalled routine (S624): a stamp past its cadence, or a routine's backlog as large as a week before ──
check("the queue carries the stalled list, and it names only the two measured kinds",
      isinstance(q.get("stalled"), list) and all(x.get("kind") in ("stopped", "not_shrinking") for x in q["stalled"]), q.get("stalled"))
srows = [{"key": "course", "title": "C", "tab": "#c", "machine": {"what": "the auditor", "at": "2026-11-08T00:00:00Z", "every_hours": 24},
          "issues": [{"n": 50, "words": "flat ones", "carry": "routine", "open": "#c/flat"},
                     {"n": 40, "words": "shrinking ones", "carry": "routine", "open": "#c/down"},
                     {"n": 9, "words": "grown ones on 12 cards", "carry": "routine", "open": "#c/up"},
                     {"n": 70, "words": "a person's", "carry": "unsure", "open": "#c/p"},
                     {"n": 5, "words": "new today", "carry": "routine", "open": "#c/new"}]},
         {"key": "cr", "title": "R", "tab": "#r", "machine": {"what": "on dispatch", "at": "2026-01-01T00:00:00Z", "every_hours": None}, "issues": []}]
shist = {"schema": 1, "days": {
    "2026-11-01": {"course|#c/flat|flat ones": 50, "course|#c/down|shrinking ones": 60, "course|#c/up|grown ones on # cards": 7, "course|#c/p|a person's": 70},
    "2026-11-06": {"course|#c/flat|flat ones": 49, "course|#c/down|shrinking ones": 30, "course|#c/up|grown ones on # cards": 99}}}
st = B.build_stalled(srows, shist, "2026-11-08T12:00:00Z")
check("a routine within its cadence and slack is not stopped; a routine on dispatch never is", [x for x in st if x["kind"] == "stopped"] == [], st)
st2 = B.build_stalled(srows, shist, "2026-11-09T12:30:00Z")
check("a stamp older than 1.5 cadences reads stopped, with what stopped, since when, its cadence and where it opens",
      [x for x in st2 if x["kind"] == "stopped"] == [{"ref": "course", "title": "C", "kind": "stopped", "what": "the auditor",
                                                     "since": "2026-11-08T00:00:00Z", "every_hours": 24, "open": "#c"}], st2)
ns = {x["words"]: x for x in st if x["kind"] == "not_shrinking"}
check("a backlog as large as seven days before stalls; a smaller one, a person's item and one with no reading that old do not",
      sorted(ns) == ["flat ones", "grown ones on 12 cards"], sorted(ns))
check("the comparison is the latest reading at least seven days old, never a nearer one, and a figure in the words does not break the key",
      ns.get("flat ones", {}).get("was") == 50 and ns["flat ones"]["since"] == "2026-11-01" and ns.get("grown ones on 12 cards", {}).get("was") == 7, ns)
check("a build with no history says nothing has stopped shrinking", [x for x in B.build_stalled(srows, {"days": {}}, "2026-11-08T12:00:00Z") if x["kind"] == "not_shrinking"] == [])
rh = B.record_history({"days": {"2026-%02d-%02d" % (m, d): {} for m in (8, 9, 10) for d in range(1, 29)}}, "2026-11-08", B.routine_readings(srows))
check("the history keeps one entry a day, the routines' counts alone, and the last %d days" % B.HISTORY_KEEP_DAYS,
      len(rh["days"]) == B.HISTORY_KEEP_DAYS and max(rh["days"]) == "2026-11-08" and "course|#c/p|a person's" not in rh["days"]["2026-11-08"]
      and rh["days"]["2026-11-08"]["course|#c/up|grown ones on # cards"] == 9, sorted(rh["days"])[-2:])
hist_file = json.load(open(os.path.join(ROOT, B.HISTORY), encoding="utf-8")) if os.path.exists(os.path.join(ROOT, B.HISTORY)) else None
check("the committed history is the builder's shape: day keys, and whole-number counts",
      hist_file and all(re.match(r"^\d{4}-\d{2}-\d{2}$", d) and all(isinstance(v, int) for v in r.values()) for d, r in hist_file["days"].items()))

# ── the confidence count (Sam, 2026-11-04, S573): what a person did with each procedure's work afterward ──
conf = {c.get("ref"): c for c in data.get("confidence", [])}
check("the status file carries the confidence count for Exhibits, Subjects and the CR rule rungs", set(conf) == {"exhibit", "subjects", "cr"}, list(conf))
with tempfile.TemporaryDirectory() as cx:
    os.makedirs(os.path.join(cx, "kb/receipts"))
    def _g(key, rung, auto, recs):
        return {"key": key, "rung": rung, "acts_automatically": auto, "members": [{"rec": w, "rows": 1} for w in recs]}
    json.dump({"groups": [_g("a", 1, True, ["a1", "a2"]), _g("b", 1, True, ["b1"]), _g("c", 2, True, ["c1", "c2"]),
                          _g("d", 2, True, ["d1"]), _g("e", 3, True, ["e1"]), _g("f", 5, False, ["f1"]), _g("h", 4, True, ["h1", "h2"])]},
              open(os.path.join(cx, "kb/cr_reference_worklist.json"), "w"))
    json.dump({"rows": [{"group_key": "a", "decision": "confirmed", "members": ["a1", "a2", "a3"], "excluded": []},
                        {"group_key": "c", "decision": "confirmed", "members": ["c1"], "excluded": ["c2"]},
                        {"group_key": "d", "decision": "not_a_topic", "members": ["d1"]},
                        {"group_key": "e", "decision": "deferred"},
                        {"group_key": "h", "decision": "not_a_topic", "members": ["h1", "h2"]},
                        {"group_key": "f", "decision": "confirmed", "members": ["f1"]}], "written_at": "2026-01-01T00:00Z"},
              open(os.path.join(cx, "kb/receipts/cr_reference_decisions_2026-01-01_x.json"), "w"))
    # a later receipt whose name sorts first: its row for h stands, by the receipt's own time
    json.dump({"rows": [{"group_key": "h", "decision": "confirmed", "members": ["h1", "h2"], "excluded": []}], "written_at": "2026-02-01T00:00Z"},
              open(os.path.join(cx, "kb/receipts/cr_reference_decisions_2025-12-31_a.json"), "w"))
    cc = B.confidence_cr(cx)
    pr = {p["name"]: p for p in cc["procedures"]}
    check("CR confidence counts only the groups a rule folded, one line a rung, in groups",
          cc["unit"] == "groups" and sorted(pr) == ["rung 1", "rung 2", "rung 3", "rung 4"] and cc["total"]["placed"] == 6, cc)
    check("a confirmed group the person added a wording to is widened, never plain kept; one never decided is not looked at",
          (pr["rung 1"]["widened"], pr["rung 1"]["kept"], pr["rung 1"]["untouched"], pr["rung 1"]["looked"]) == (1, 0, 1, 1), pr["rung 1"])
    check("a group confirmed with the rule's own wordings is kept, and the latest receipt by its own time stands, whatever its name",
          (pr["rung 4"]["kept"], pr["rung 4"]["moved"], pr["rung 4"]["widened"]) == (1, 0, 0), pr["rung 4"])
    bad = json.load(open(os.path.join(cx, "kb/cr_reference_worklist.json")))
    bad["groups"].append(_g("z", 5, True, ["z1"]))
    json.dump(bad, open(os.path.join(cx, "kb/cr_reference_worklist.json"), "w"))
    try:
        B.confidence_cr(cx); raised = False
    except ValueError:
        raised = True
    check("a group that acts automatically outside rungs 1 to 4 stops the count, so the tab's words cannot go wrong quietly", raised)
    check("a group with a rule's wording set aside, or read not a topic, is moved",
          (pr["rung 2"]["moved"], pr["rung 2"]["kept"]) == (2, 0), pr["rung 2"])
    check("a deferred decision settles nothing: the group stays not looked at", pr["rung 3"]["untouched"] == 1 and pr["rung 3"]["looked"] == 0, pr["rung 3"])
for ref, c in conf.items():
    t = c.get("total") or {}
    check("confidence %s: every placed item lands in exactly one state" % ref,
          not c.get("error") and t.get("placed") == sum(t.get(k, 0) for k in ("untouched", "kept", "widened", "renamed", "moved", "by_procedure", "left")), c.get("error") or t)
    check("confidence %s: looked is kept plus renamed plus moved" % ref, t.get("looked") == t.get("kept", 0) + t.get("widened", 0) + t.get("renamed", 0) + t.get("moved", 0))
with tempfile.TemporaryDirectory() as fx:
    os.makedirs(os.path.join(fx, "kb", "cer_procedures_out", "saved"))
    rows = [  # the procedure's saves: (raw title, the common title it placed)
        ("A1", "Alpha"), ("B1", "Beta"), ("B2", "Beta"), ("C1", "Gamma"), ("D1", "Delta"), ("D2", "Delta"), ("E1", "Eps"), ("F1", "Phi")]
    with open(os.path.join(fx, "kb", "cer_procedures_out", "saved", "saved_2026-11-01T00-00-00Z.json"), "w") as f:
        json.dump({"at": "2026-11-01", "rows": [{"course_id": "_UNCLASSIFIED::" + k, "field": "unified_title_assignment", "value": v,
                                                 "reviewer_email": "cer-procedure-p1@bot", "procedure": "p1"} for k, v in rows]}, f)
    now = {
        "A1": {"unified_title": "Alpha", "reviewed_by": "cer-procedure-p1@bot"},          # untouched
        "B1": {"unified_title": "Beta Two", "reviewed_by": "map@rccd.edu"},               # Beta renamed: both moved together
        "B2": {"unified_title": "Beta Two", "reviewed_by": "map@rccd.edu"},
        "C1": {"unified_title": "Gamma", "reviewed_by": "map@rccd.edu"},                  # kept
        "D1": {"unified_title": "Delta One", "reviewed_by": "map@rccd.edu"},              # Delta split: one moved away
        "D2": {"unified_title": "Delta", "reviewed_by": "map@rccd.edu"},
        "E1": {"unified_title": "Eps", "reviewed_by": "cer-procedure-p2@bot"},            # revised by another procedure
        "X9": {"unified_title": "Delta", "reviewed_by": "map@rccd.edu"},
    }                                                                                    # F1 left the reference
    with open(os.path.join(fx, "kb", "unified_titles.json"), "w") as f:
        json.dump(now, f)
    ce = B.confidence_exhibits(fx)["total"]
    check("confidence fixture: untouched, kept, renamed with the family, a split one moved, another procedure, left",
          (ce["untouched"], ce["kept"], ce["renamed"], ce["moved"], ce["by_procedure"], ce["left"]) == (1, 2, 2, 1, 1, 1), ce)
    check("confidence fixture: a split counts the one that left its family as moved, never as renamed",
          ce["moved"] == 1 and ce["looked"] == 5)
    bare = B.build_confidence(os.path.join(fx, "nowhere"))
    check("an unreadable confidence source carries its error, never a zero", all(c.get("error") and "total" not in c for c in bare), bare)

# ── the next batch (Sam's Commons rulings, 2026-11-08, #2921): Another look's open cards, six at most ──
import json as _json, tempfile as _tf, os as _os
nb = data.get("next_batch")
# next_batch is the batches list's first (the Docket, step 1): Another look's six when any card is open, else an open
# case or call, else one of Sam's jobs. With every case done (S621), a job leads, and that is right.
check("the status file carries next_batch, or none when no card is open",
      nb is None or (nb == (data.get("batches") or [None])[0] and (nb.get("open") != "#commons/lists/exhibits/look" or nb.get("n", 0) <= 6)), nb)
with _tf.TemporaryDirectory() as td:
    _os.makedirs(_os.path.join(td, "kb"))
    with open(_os.path.join(td, "kb", "exhibits_sweep.json"), "w") as f:
        _json.dump({"generated_at": "2026-11-08T00:00:00Z", "cards": [{"rules": ["fold"]}] * 9}, f)
    b9 = B.next_batch(td)
    check("a batch is six at most and keeps the open count", b9["n"] == 6 and b9["of"] == 9 and b9["title"] == "Another look at 6 exhibit titles", b9)
    with open(_os.path.join(td, "kb", "exhibits_sweep.json"), "w") as f:
        _json.dump({"cards": []}, f)
    check("no open card, no batch", B.next_batch(td) is None)
check("an unreadable sweep carries its error, never a batch of zero", "error" in B._safe(lambda r: 1 / 0, "."))

# ── the ordered batches (#2963 step 1; COBIx on #2921, 2026-11-09): Another look, open decisions, Sam's jobs ──
bl = data.get("batches")
check("the status file carries an ordered batches list", isinstance(bl, list), type(bl))
check("next_batch is the list's first batch", not bl or data.get("next_batch") == next((b for b in bl if not b.get("error")), None))
# Wave 1 item 5: the builder stops emitting #commons/case/<id>; a case opens the decision record.
_built = json.dumps(data)
_builder_src = open(os.path.join(ROOT, "kb", "_build_commons_status.py"), encoding="utf-8").read()
check("the status builder emits no #commons/case/ address",
      "#commons/case/" not in _built and "#commons/case/" not in _builder_src)
_case_opens = [b.get("open") for b in (bl or []) if isinstance(b, dict) and b.get("kind") == "case"]
check("every case batch opens the decision record",
      all(isinstance(o, str) and o.startswith("#commons/details/decisions/") for o in _case_opens), _case_opens)
with _tf.TemporaryDirectory() as td:
    _os.makedirs(_os.path.join(td, "kb", "status"))
    with open(_os.path.join(td, "kb", "exhibits_sweep.json"), "w") as f:
        _json.dump({"generated_at": "2026-11-08T00:00:00Z", "cards": [
            {"id": "c%d" % i, "current": "T%d" % i, "rules": ["fold"], "locals": [{"raw": "local %d" % i}, {"raw": ""}]} for i in range(8)]}, f)
    with open(_os.path.join(td, "kb", "status", "course.json"), "w") as f:
        _json.dump({"calls": [{"title": "Answered", "answer": {"words": "confirm"}, "link": "https://x"},
                              {"title": "Open one", "text": "Why", "link": "https://claude.ai/artifact/abc"}]}, f)
    with open(_os.path.join(td, "kb", "status", "cr.json"), "w") as f:
        f.write("{not json")
    q = {"reasons": [{"key": "no_procedure", "items": [{"ref": "course", "n": 14523, "words": "seedless", "owner": "the Common Subjects reference", "open": "#a"}]},
                     {"key": "unsure", "items": [{"ref": "course", "title": "Common Course Reference", "n": 8, "words": "in doubt", "owner": "Sam (rule on each)", "open": "#coci-lookup/list/doubt"},
                                                 {"ref": "cr", "n": None, "owner": "Sam", "open": "#b", "error": "x"}]}]}
    got = B.batches(td, q)
    kinds = [b["kind"] for b in got]
    check("batches run Another look, then the open decisions, then Sam's jobs", kinds[0] == "another-look" and kinds[-1] == "job"
          and kinds.index("job") > max(i for i, k in enumerate(kinds) if k == "decision"), kinds)
    a = got[0]
    check("Another look names its six cards with the keys a decision saves under", len(a["cards"]) == 6
          and a["cards"][0] == {"id": "c0", "current": "T0", "keys": ["_UNCLASSIFIED::local 0"]} and a["at"] == "2026-11-08T00:00:00Z", a["cards"][:1])
    dec = [b for b in got if b["kind"] == "decision" and not b.get("error")]
    check("an answered call is no batch; an open one opens its sheet", [d["title"] for d in dec] == ["Open one"]
          and dec[0]["open"] == "https://claude.ai/artifact/abc" and dec[0]["project"] == "course", dec)
    bad = [b for b in got if b.get("error")]
    check("an unreadable run log is named, never read as holding nothing", "cr" in [b["project"] for b in bad]
          and all(b["project"] != "course" for b in bad) and any("JSONDecodeError" in b["error"] for b in bad), bad)
    jobs = [b for b in got if b["kind"] == "job"]
    check("only a job Sam carries, counted and readable, is a batch", len(jobs) == 1 and jobs[0]["n"] == 8 and jobs[0]["open"] == "#coci-lookup/list/doubt", jobs)

# ── the small helpers ──
check("receipt_time turns 2026-10-18T17-37-29Z into ISO", B.receipt_time("2026-10-18T17-37-29Z") == "2026-10-18T17:37:29Z")
check("receipt_time leaves an ISO stamp alone", B.receipt_time("2026-10-18T17:37:29Z") == "2026-10-18T17:37:29Z")
check("a reviewer ending in @bot is a cohort; a person is the rest",
      B.is_cohort("cer-procedure-course-identity@bot") and B.is_cohort("preseed-v1@bot") and not B.is_cohort("map@rccd.edu") and not B.is_cohort(None))
check("figure() carries an error, never a zero", B.figure(lambda: 1 / 0)["n"] is None and "ZeroDivisionError" in B.figure(lambda: 1 / 0)["error"])

# ── a failed extraction call is no record (S647: run 43384599013 filed 121 HTTP 401 stubs) ──
with tempfile.TemporaryDirectory() as td:
    with open(os.path.join(td, "coci_programs_data.js"), "w") as fh:
        fh.write("window.X = " + json.dumps({"colleges": ["GLENDALE"], "statuses": ["Active"],
                                             "rows": [[0, cn, 0, 0, 0, 0, 0] for cn in ("1", "2", "3")]}) + ";")
    rd = os.path.join(td, "kb", "program_requirements_college", "glendale", "records")
    os.makedirs(rd)
    passing = {"coverage": {"pass": True}, "invented": {"pass": True}, "arithmetic": {"status": "equal"}}
    for cn, body in (("1", {"record": {"blocks": []}, "score": passing}),
                     ("2", {"record": None, "score": None, "error": "HTTP 401: {\"error\":\"unauthorized\"}"}),
                     ("3", {"record": {"blocks": []}, "score": dict(passing, arithmetic={"status": "unequal"})})):
        with open(os.path.join(rd, cn + ".json"), "w") as fh:
            json.dump(dict(body, college="Glendale Community College", control_number=cn), fh)
    facts = B.row_requirements(td)["facts"]
    check("an error stub counts as unread, never as a failing record",
          (facts["complete"], facts["failing"], facts["unread"], facts["records"]) == (1, 1, 1, 2), facts)

# ── S755: the Commons front page's figures follow their files, never a constant ──
CL = data.get("credential_list") or {}
_crd = B.js_object(ROOT, "credential_reference_data.js")
_rec = B.load_json(ROOT, "kb/exhibits_adoption.json")
_map = _rec["credentials"]
# Cal State LA is on MAP and is not a community college, so no count of colleges holds it.
_out = {str(_rec["colleges"].index(x["name"])) for x in B.load_json(ROOT, "kb/non_ccc_institutions.json")["institutions"]
        if x["name"] in _rec["colleges"]}
_sizes = [n for n in (len(set((_map.get(_t["ut"]) or {}).get("a") or {}) - _out) for _t in _crd["unified_titles"]) if n]
check("the credential list's titles and lines are the reference's, and its colleges are MAP's: with credit, by college count",
      CL.get("of") == _crd["_stats"]["unified_titles"] and CL.get("credit") == len(_sizes) and CL.get("colleges_from") == "kb/exhibits_adoption.json"
      and CL.get("one") == _sizes.count(1) and CL.get("eleven") == sum(1 for n in _sizes if n >= 11) and CL.get("max") == max(_sizes)
      and CL.get("one") + CL.get("two5") + CL.get("six10") + CL.get("eleven") == CL.get("credit")
      and CL.get("lines") == _crd["_stats"]["total_articulation_lines"], CL)
MB = data.get("membership") or {}
_courses = B.load_json(ROOT, "kb/coci_minted_courses.json")["courses"]
_mem = B.load_json(ROOT, "kb/coci_minted_memberships.json")
_mem = _mem.get("memberships", _mem)
check("the membership gap is the minted cards with no published membership",
      MB.get("missing") == sum(1 for k in _courses if not k.startswith("_") and not _mem.get(k)), MB)
# Until 2026-12-26 the count and the list behind it read the reference's own lines, which know only the credit tied to a common
# course: "No college gives credit yet" held 1,457 titles whose details named a college. The three readers share one rule now.
import _build_commons_filters as _F  # noqa: E402
from credential_key import credential_key  # noqa: E402
_none = _F.build(ROOT)["exhibits"]["nocredit"]
check("the list of titles no college gives credit for is the count's own remainder, and MAP names a college for none of them",
      len(_none) == CL.get("of") - CL.get("credit") > 0 and not any((_map.get(t) or {}).get("a") for t in _none), len(_none))
with tempfile.TemporaryDirectory() as _nd:
    for _p, _v in (("kb/exhibits_adoption.json", {"colleges": ["College %d" % n for n in range(10)], "credentials": {"Tied": {"a": {"4": [3, [["WELD 1", "3 hours"]]]}}, "Local only": {"a": {"4": [3, [["CADD 14", "3 hours"]]], "9": [2, []]}}, "Listed": {"a": {}, "c": {"4": []}}}}),):
        os.makedirs(os.path.dirname(os.path.join(_nd, _p)), exist_ok=True)
        json.dump(_v, open(os.path.join(_nd, _p), "w"))
    _line = [{"cid": "WELD M1000", "local": [{"colleges": ["One College"]}]}]
    open(os.path.join(_nd, "credential_reference_data.js"), "w").write("window.CPL_CREDENTIAL_REFERENCE = " + json.dumps({"unified_titles": [
        {"ut": "Tied", "n_articulation_lines": 1, "articulations": _line, "ccc_rec": "3 hours"},
        {"ut": "Local only", "n_articulation_lines": 0, "articulations": []},
        {"ut": "Left MAP", "n_articulation_lines": 1, "articulations": _line, "ccc_rec": "3 hours"}, {"ut": "Listed", "n_articulation_lines": 0}]}) + ";")
    _g = B.credential_list(_nd)
    check("a college's credit counts whether or not its course is in a common course, and a title MAP lists no more has none",
          (_g["of"], _g["credit"], _g["one"], _g["two5"], _g["rec_only"], _g["potential"]) == (4, 2, 1, 1, 1, 1), _g)
_cat = B.load_json(ROOT, "kb/it_ai_credential_catalog.json")["_stats"]
check("the CTID count is the credential catalog's own", [b for b in data["building"] if b["key"] == "credentials"][0]["facts"].get("with_ctid") == _cat.get("with_ctid"))
# ── The Credentials card's measures (Sam, 2026-12-16): counted from each list's own rows, never typed in ──
_cf = [b for b in data["building"] if b["key"] == "credentials"][0]["facts"]
_rows = B.load_json(ROOT, "kb/it_ai_credential_catalog.json")["credentials"]
check("the industry measures are the catalog's rows: issuer, CIP, the CTID in MAP, and the three credit statuses",
      _cf.get("with_issuer") == sum(1 for r in _rows if str(r.get("issuer") or "").strip())
      and _cf.get("with_cip") == sum(1 for r in _rows if (r.get("cip") or {}).get("code"))
      and _cf.get("in_map_with_ctid") == sum(1 for r in _rows if r.get("ctid") and r["map_status"] != "not in MAP")
      and _cf.get("articulated") + _cf.get("exhibit_not_articulated") + _cf.get("not_in_map") == len(_rows) == _cf.get("credentials"), _cf)
check("the CPL list's measures are its titles: issuer, and three credit statuses that add to the titles",
      CL.get("with_issuer") == sum(1 for t in _crd["unified_titles"] if str(t.get("issuer") or "").strip())
      and CL.get("credit") + CL.get("rec_only") + CL.get("potential") == len(_crd["unified_titles"]) == CL.get("of"), CL)
with tempfile.TemporaryDirectory() as _td:
    os.makedirs(os.path.join(_td, "kb"))
    _row = {"id": "X1", "issuer": "An Issuer", "name": "A", "map_status": "articulated", "ctid": "ce-1", "cip": {"code": "11.0101"},
            "ctdl": {"occupation_type": [{"framework": "Standard Occupational Classification", "code": "15-1232.00"}]}}
    _two = {"id": "X2", "issuer": " ", "name": "B", "map_status": "not in MAP", "cip": {"code": None}}
    with open(os.path.join(_td, "kb", "it_ai_credential_catalog.json"), "w", encoding="utf-8") as _fh:
        json.dump({"_stats": {"credentials": 2}, "credentials": [_row, dict(_row), _two]}, _fh)
    _f = B.building_credentials(_td)["facts"]
    check("a catalog row listed twice is counted once in every measure (fixture)",
          (_f["with_issuer"], _f["with_cip"], _f["with_soc"], _f["in_map_with_ctid"], _f["exhibit_not_articulated"], _f["not_in_map"]) == (1, 1, 1, 1, 0, 1), _f)
    with open(os.path.join(_td, "kb", "it_ai_credential_catalog.json"), "w", encoding="utf-8") as _fh:
        json.dump({"_stats": {"credentials": 2}}, _fh)
    _f = B.building_credentials(_td)["facts"]
    check("a catalog with no row list leaves each measure null, never a zero (fixture)",
          all(_f[k] is None for k in ("with_issuer", "with_cip", "with_soc", "in_map_with_ctid", "exhibit_not_articulated", "not_in_map")), _f)
    check("and leaves its skills count unread too (fixture)", _f["with_issuer_skills"] is None and _f["in_map_with_issuer_skills"] is None, _f)
    # Skills the issuer publishes sit in two files, and both count (S879): 64 credentials had theirs only in the panel's file, so the
    # goal read 7,270 left while the list a person opens from it held 7,206.
    _sk = [{"id": "S%d" % i, "issuer": "Org", "name": n, "map_status": m, "skills": k} for i, (n, m, k) in enumerate((
        ("Own", "not in MAP", ["a skill"]), ("Statements", "articulated", None), ("Areas", "exhibit, not yet articulated", []),
        ("Framework only", "not in MAP", None), ("Empty", "not in MAP", None), ("None", "not in MAP", None)))]
    with open(os.path.join(_td, "kb", "it_ai_credential_catalog.json"), "w", encoding="utf-8") as _fh:
        json.dump({"_stats": {"with_issuer_skills": 1}, "credentials": _sk + [dict(_sk[1])]}, _fh)
    _got = lambda: tuple(B.building_credentials(_td)["facts"][k] for k in ("with_issuer_skills", "in_map_with_issuer_skills")) + (B.building_skills(_td)["facts"]["with_issuer_skills"],)
    check("with no panel file the catalog's own skills count alone (fixture)", _got() == (1, 0, 1), _got())
    os.makedirs(os.path.join(_td, "library", "adopt"))
    with open(os.path.join(_td, "library", "adopt", "credential_skills.json"), "w", encoding="utf-8") as _fh:
        json.dump({"skills": {"org|statements": {"t": "A", "s": [["x", "statement", ""]]}, "org|areas": {"t": "B", "s": [["y", "domain", ""]]},
                              "org|framework only": {"t": "C", "s": [["z", "domain", ""]]}, "org|empty": {"t": "A", "s": []}}}, _fh)
    check("the issuer's statements and exam areas count, once a row; a framework link and an empty entry never do (fixture)", _got() == (3, 2, 3), _got())
_sp = B.load_json(ROOT, "library/adopt/credential_skills.json")["skills"]
_own = {r["id"] for r in _rows if r.get("skills") or (_sp.get(credential_key(r.get("issuer"), r.get("name"))) or {}).get("t") in ("A", "B")}
check("the skills goal counts the credentials the Credentials list shows skills for", _cf.get("with_issuer_skills") == len(_own) > 252, (_cf.get("with_issuer_skills"), len(_own)))
_r = B.outcomes_reading(ROOT)
_cd = B.load_json(ROOT, B.COMMONS_DATA)["live"]
check("the day's SLO and objective reading is the live read's, keyed by its read day",
      _r and _r[0] == _cd["read_at"][:10] and _r[1] == [_cd["statewide"]["outcomes"]["slo_courses_on_active"],
                                                       _cd["statewide"]["outcomes"]["objective_courses_on_active"], _cd["statewide"]["program_courses"]["active_courses"]], _r)
_h = B.record_history({"days": {}, "outcomes": {"2026-11-01": [1, 2, 3]}}, "2026-11-02", {})
_h = B.record_outcomes(_h, ("2026-11-02", [4, 5, 6]))
check("the outcomes series survives the day's history and gains one entry a read day",
      _h["outcomes"] == {"2026-11-01": [1, 2, 3], "2026-11-02": [4, 5, 6]} and B.record_outcomes(_h, None)["outcomes"] == _h["outcomes"], _h)
check("the committed history carries the outcomes series, whole numbers by day",
      hist_file and isinstance(hist_file.get("outcomes"), dict) and len(hist_file["outcomes"]) >= 8
      and all(re.match(r"^\d{4}-\d{2}-\d{2}$", d) and len(v) == 3 and all(isinstance(x, int) for x in v) for d, v in hist_file["outcomes"].items()))

# ── COB-30 item 4: the pairs are stamped on the Pacific day of the build ──
check("a 10:26 PM PT build is the Pacific day it ran, never the next UTC day",
      B.pt_day("2026-11-30T06:26:00Z") == "2026-11-29" and B.pt_day("2026-11-30T16:00:00Z") == "2026-11-30"
      and B.pt_day("2026-11-27T15:02:58.") == "2026-11-27" and B.pt_day("not a stamp") is None)
_ph = B.record_history({"days": {}}, "2026-11-30", {}, {"exhibit": [1, 2, None]}, pair_day="2026-11-29")
check("record_history files the routines under the UTC day and the pairs under the Pacific day",
      list(_ph["days"]) == ["2026-11-30"] and list(_ph["pairs"]) == ["2026-11-29"], _ph)
_d0, _h0 = B.build_with_history(ROOT, now="2026-11-30T06:26:00Z")
check("a build at 10:26 PM PT on Nov 29 writes the Nov 29 pairs row and no Nov 30 row it did not already hold",
      "2026-11-29" in _h0["pairs"] and {k: v for k, v in (_h0["pairs"].get("2026-11-30") or {}).items() if k != "subject_work"}
      == {k: v for k, v in ((hist_file or {}).get("pairs", {}).get("2026-11-30") or {}).items() if k != "subject_work"}, sorted(_h0["pairs"])[-3:])

# ── COB-30 item 3: subject work after common subjects reached 247/247, credited on the save's own day ──
_sp = {"2026-11-26": {"subjects": [151, 246, 1]}, "2026-11-27": {"subjects": [151, 246, 1]}, "2026-11-28": {"subjects": [247, 247, 1]},
       "2026-11-29": {"subjects": [247, 247, 1]}, "2026-11-30": {"subjects": [247, 247, 1], "subject_work": [0, 57, None]}}
check("the completion day is the start of the run at 247/247, never an earlier completion at a smaller universe",
      B.subjects_done_day(dict(_sp, **{"2026-11-01": {"subjects": [147, 147, 1]}, "2026-11-02": {"subjects": [147, 247, 1]}})) == "2026-11-28"
      and B.subjects_done_day({"2026-11-01": {"subjects": [1, 2, 0]}}) is None)
_sw = B.stamp_subject_work(_sp, ["2026-11-24", "2026-11-27", "2026-11-29", "2026-11-29", "2026-11-30"], 50, "2026-12-01")
check("a save counts on its own day after completion; saves before completion (the 247/247 work) never do",
      [(_sw[d].get("subject_work") or [None])[0] for d in sorted(_sw)] == [None, None, 0, 2, 3], {d: _sw[d].get("subject_work") for d in sorted(_sw)})
check("a past day keeps the waiting count its build recorded; the remaining work is the held courses still waiting",
      _sw["2026-11-30"]["subject_work"] == [3, 60, None] and _sw["2026-11-29"]["subject_work"] == [2, 52, None], _sw["2026-11-30"])
_sw2 = B.stamp_subject_work(dict(_sw, **{"2026-12-01": {"subjects": [247, 247, 1]}}), ["2026-11-29", "2026-12-01"], 40, "2026-12-01")
check("a freed held course is credited the day the build sees it freed: the universe falls on that day alone",
      _sw2["2026-12-01"]["subject_work"] == [2, 42, None] and _sw2["2026-11-30"]["subject_work"][1] - _sw2["2026-11-30"]["subject_work"][0] == 57, _sw2["2026-12-01"])
# COBIx on #4015: saves on the completion day count when stamped after the filing that made 247/247.
_cd = [("2026-11-28", "2026-11-28T17:00:00Z", "decisions"),    # before the 247th filing: part of reaching 247
       ("2026-11-28", "2026-11-28T18:00:00Z", "statewide"),    # the 247th filing
       ("2026-11-28", "2026-11-28T19:30:00Z", "decisions"),    # after it: subject work
       ("2026-11-28", "2026-11-28T20:00:00Z", "courses"),      # after it: subject work
       ("2026-11-29", "2026-11-29T18:00:00Z", "statewide")]    # the next day: subject work, filing or not
_swc = B.stamp_subject_work(_sp, _cd, 57, "2026-11-30")
check("on the completion day only the saves stamped after the 247th count; the next day's all count",
      B.completion_moment(_cd, "2026-11-28") == "2026-11-28T18:00:00Z"
      and [_swc[d]["subject_work"][0] for d in ("2026-11-28", "2026-11-29", "2026-11-30")] == [2, 3, 3],
      {d: _swc[d].get("subject_work") for d in sorted(_swc)})
_swn = B.stamp_subject_work(_sp, [("2026-11-28", "2026-11-28T19:30:00Z", "decisions")], 57, "2026-11-30")
check("with no filing on the completion day to place the 247th, that day's saves all count",
      B.completion_moment([("2026-11-28", "2026-11-28T19:30:00Z", "decisions")], "2026-11-28") is None and _swn["2026-11-28"]["subject_work"][0] == 1)
_four = ("exhibit", "course", "cr", "subjects")
_hp = (hist_file or {}).get("pairs") or {}
_st = B.stamp_subject_work(_hp, B.subject_saves(ROOT), B.held_waiting(ROOT), "2026-11-30")
check("stamping subject_work leaves the four references' pairs unchanged on every day",
      set(_st) == set(_hp) and all({k: (_st[d] or {}).get(k) for k in _four} == {k: (_hp[d] or {}).get(k) for k in _four} for d in _hp)
      and all(set(_st[d]) - set(_hp[d]) <= {"subject_work"} for d in _hp))
check("the builder says the unit is credit only, out of the Curate date",
      "CREDIT ONLY" in open(os.path.join(ROOT, "kb", "_build_commons_status.py"), encoding="utf-8").read())
check("the waiting count leaves out the shell titles no decision releases",
      B.held_waiting(ROOT) == sum(v for k, v in (json.load(open(os.path.join(ROOT, B.HELD_SUBJECT_CODES), encoding="utf-8"))["totals"]["by_reason"]).items() if k != "shell_title_no_convention"))
check("the unit's third place stays empty: no person-confirmed count rides on it",
      all(v.get("subject_work") is None or v["subject_work"][2] is None for v in _h0["pairs"].values()))

# ── Disciplines to confirm (Sam, 2026-12-16): the Courses row's facts.to_confirm, kb/_disciplines_to_confirm.py ──
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _disciplines_to_confirm as DC  # noqa: E402

_crow = [r for r in data["rows"] if r["key"] == "course"][0]
_cf = _crow["facts"]
_tc = _cf.get("to_confirm") or {}
_audit = json.load(open(os.path.join(ROOT, "kb", "row_audit", "latest.json"), encoding="utf-8"))
check("to confirm: the Courses row carries the block, read without an error", isinstance(_cf.get("to_confirm"), dict) and _cf.get("to_confirm_error") is None,
      _cf.get("to_confirm_error"))
check("to confirm: its cards, with the ones a person ruled on, are the auditor's own count of the seed-untouched tag, never a typed figure",
      _tc.get("cards", 0) + _tc.get("ruled_elsewhere", 0) + _tc.get("ruled_here", 0) == _audit["stats"]["tag_counts"].get("seed_untouched_discipline", 0) == _cf["tags"]["seed_untouched_discipline"],
      (_tc.get("cards"), _audit["stats"]["tag_counts"].get("seed_untouched_discipline")))
check("to confirm: every card sits under one common subject, and the list opens the seedless filter",
      sum(r["cards"] for r in _tc.get("by_discipline") or []) == _tc.get("cards") and _tc.get("disciplines") == len(_tc.get("by_discipline") or [])
      and _tc.get("open") == "#coci-lookup/list/seedless" and all(0 <= r["pending"] <= r["cards"] and 0 <= r["batch1"] <= r["cards"] for r in _tc["by_discipline"]))
check("to confirm: common subjects rank by their batch-1 cards, then by their cards",
      [(-r["batch1"], -r["cards"]) for r in _tc["by_discipline"]] == sorted((-r["batch1"], -r["cards"]) for r in _tc["by_discipline"]))
_cs = {r["discipline"]: [re.fullmatch(r"(.+):(\d{1,3})(w?)", x) for x in r["courses"].split(";")] for r in _tc["by_discipline"]}
check("to confirm: each common subject names its courses with a 0 to 100 score, one entry a card, and as many waiting as it counts",
      all(len(_cs[r["discipline"]]) == r["cards"] and all(m and int(m[2]) <= 100 for m in _cs[r["discipline"]])
          and sum(1 for m in _cs[r["discipline"]] if m[3]) == r["pending"] for r in _tc["by_discipline"]))
check("to confirm: every tagged card is named once, and batch 1 leads its common subject",
      len({m[1] for ms in _cs.values() for m in ms}) == _tc["cards"]
      and all({m[1] for m in _cs[r["discipline"]][:r["batch1"]]} <= set(_tc["batch1_ids"] or []) for r in _tc["by_discipline"]))
_bl = json.load(open(os.path.join(ROOT, DC.BATCH_LIST), encoding="utf-8"))
check("to confirm: the batch 1 list names the commit and file it was copied from, and its count is its own",
      _bl["count"] == len(_bl["mids"]) == len(set(_bl["mids"])) and re.match(r"[0-9a-f]{40}$", _bl["source"]["commit"]) and _bl["source"]["file"] == DC.BATCH
      and _bl["source"]["key"] == "mids", _bl.get("source"))
check("to confirm: batch 1 is read from the remint's own file when it is in the tree, else from the committed list, and the block says which",
      _tc.get("batch_source") == (DC.BATCH if os.path.exists(os.path.join(ROOT, DC.BATCH)) else DC.BATCH_LIST)
      and _tc.get("batch1") == len(_tc.get("batch1_ids") or []), _tc.get("batch_source"))
# The Disciplines goal is met at 0 left, so a batch that reads as empty would read as a goal met. Batch 1 is found in the
# audit whatever is left of it, and what is left is counted here again: its cards that still carry the auditor's tag.
_seen = [r for r in _audit["rows"] if not r.get("nc")]
_minted = json.load(open(os.path.join(ROOT, DC.COURSES), encoding="utf-8"))["courses"]
_live_ruled = set(DC.rulings(ROOT, _minted))
_ev = json.load(open(os.path.join(ROOT, _tc.get("batch_source") or DC.BATCH), encoding="utf-8"))
_b1 = DC._batch_now(_ev["mids"], _ev.get("date"), _minted)
_b1_left = {r["id"] for r in _seen if r["id"] in _b1 and DC.TAG in (r.get("tags") or [])} - _live_ruled
check("to confirm ⭐: batch 1 is found in the audit, those left are its cards still tagged, 0 once each is confirmed, and its overlap fits the Dec 16 list only when that list is the source",
      0 < (_tc.get("batch1_of") or 0) == len(_b1 & {r["id"] for r in _seen}) and set(_tc.get("batch1_ids") or []) == _b1_left and _tc.get("batch1") == len(_b1_left)
      and (_tc.get("batch_source") != DC.BATCH_LIST or _tc["batch1_of"] <= _bl["count"]),
      (_tc.get("batch1"), len(_b1_left), _tc.get("batch1_of"), _bl["count"], _tc.get("batch_source")))
check("to confirm: KIN to KINE, ART to ARTS and CHICANO to ETHN are rulings made with the statewide filing owed, each with its owner, its recheck date and its cards counted from the data",
      [(r["local_code"], r["common_code"], r["common_subject"]) for r in _tc.get("filings_owed") or []][:3] == [("KIN", "KINE", "Kinesiology"), ("ART", "ARTS", "Art"), ("CHICANO", "ETHN", "Ethnic Studies")]
      and all(isinstance(r["cards"], int) and r["cards"] >= r["to_confirm"] >= 0 for r in _tc["filings_owed"])
      and all(r["ruled_by"] == "Sam" and r["ruled_on"] in ("2026-12-15", "2026-12-16") and r["filing_owed_by"] == "COBI" and re.match(r"\d{4}-\d\d-\d\d$", r["recheck_on"] or "")
              for r in _tc["filings_owed"][:3]), _tc.get("filings_owed"))
check("to confirm: its sources are named on the row", all(x in _crow["sources"] for x in (DC.COURSES, DC.OWED, DC.DECISIONS)))
check("to confirm: TOP never decides a common subject: the module reads no TOP field",
      not re.search(r"top_code|top_discipline|\[\"p\"\]|\.get\(\"top", open(os.path.join(ROOT, "kb", "_disciplines_to_confirm.py"), encoding="utf-8").read()))
check("to confirm: a local subject code is its leading letters", DC.local_subject("kin 101a") == "KIN" and DC.local_subject("ART") == "ART" and DC.local_subject(None) == "")


def _confirm_fixture(batch=True, filed=None, plan=True, confirmed=()):
    """A small tree: six tagged cards under three common subjects, one flagged out, one untagged; `confirmed` lose the tag."""
    tmp = tempfile.mkdtemp()

    def w(rel, doc, js=None):
        p = os.path.join(tmp, rel)
        os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8") as f:
            f.write((js or "") + json.dumps(doc) + (";" if js else ""))
    tag = ["seed_untouched_discipline"]
    w("kb/row_audit/latest.json", {"_faculty_weights": {"discipline": 0.3}, "_field_state_score": {"seed-untouched": 0.3}, "rows": [
        {"id": "ARTS M1", "fts": 0.79, "tags": tag}, {"id": "ARTS M2", "fts": 0.60, "tags": tag}, {"id": "ARTS M3", "fts": 0.70, "tags": tag},
        {"id": "BUSI M1", "fts": 0.72, "tags": tag}, {"id": "BUSI M2", "fts": 0.90, "tags": tag}, {"id": "KINE M1", "fts": 0.74, "tags": tag},
        {"id": "KINE M9", "fts": 0.74, "tags": tag, "nc": 1}, {"id": "ENGL M1", "fts": 0.95, "tags": []}]})
    if confirmed:
        A = json.load(open(os.path.join(tmp, DC.AUDIT), encoding="utf-8"))
        w(DC.AUDIT, dict(A, rows=[dict(r, tags=[]) if r["id"] in confirmed else r for r in A["rows"]]))
    w("kb/coci_minted_courses.json", {"courses": {"ARTS M1": {"discipline": "Art"}, "ARTS M2": {"discipline": "Art"}, "ARTS M3": {"discipline": "Art"},
                                                   "BUSI M1": {"discipline": "Business"}, "BUSI M2": {"discipline": "Business"},
                                                   "KINE M1": {"discipline": "Kinesiology"}, "KINE M9": {"discipline": "Kinesiology"}, "ENGL M1": {"discipline": "English"}}})
    w("kb/coci_minted_memberships.json", {"memberships": {"ARTS M1": [{"subject": "ART"}], "ARTS M2": [{"subject": "ARTS"}], "KINE M1": [{"subject": "KINE"}],
                                                           "ENGL M1": [{"subject": "KIN"}]}})
    w("unified_courses_members.js", {"members": {"KINE M1": [{"n": "KIN 12"}], "ARTS M3": [{"n": "ARTH 1"}]}}, js="window.CPL_UC_MEMBERS = ")
    w("kb/discipline_canonical_subj4.json", {"disciplines": {"Art": {"canonical_subj4": "ARTS"}, "Business": {"canonical_subj4": "BUSI"}, "Kinesiology": {"canonical_subj4": "KINE"}}})
    _owed = {"ruled_by": "Sam", "ruled_on": "2026-12-16", "filing_owed_by": "COBI", "recheck_on": "2026-12-18"}
    w("kb/reference/subject_filings_owed.json", {"rulings": [dict(_owed, local_code="KIN", common_code="KINE", common_subject="Kinesiology"),
                                                             dict(_owed, local_code="ART", common_code="ARTS", common_subject="Art")]})
    w("kb/status/subject_decisions.json", {"statewide": filed or []})
    if batch == "list" or batch == "both":
        w("kb/reference/remint_batch1_mids.json", {"count": 1, "mids": ["KINE M1"]})
    if batch is True or batch == "both":
        w("kb/status/remint_evidence.json", {"mids": {"BUSI M1": {}, "ENGL M1": {}, "KINE M9": {}}})
    if plan:
        w("kb/content_remint_out/2026-12-15/plan.json", {"batch_rule": {"pending_subject_ids": ["ZZZZ M1"]}})
        w("kb/content_remint_out/2026-12-16/plan.json", {"batch_rule": {"pending_subject_ids": ["ARTS M1", "KINE M1", "ENGL M1", "CHIC M1"]}})
    return tmp


_fx = DC.build(_confirm_fixture())
_rt = _confirm_fixture()


def _ruled(rows):
    with open(os.path.join(_rt, DC.MISFILED), "w", encoding="utf-8") as fh:
        json.dump({"rulings": rows}, fh)
    x = DC.build(_rt)
    return {c.split(":")[0] for r in x["by_discipline"] for c in r["courses"].split(";")}, x["cards"], x["ruled_elsewhere"], x["ruled_here"], x["batch1_ids"]


_mv = {"mid": "ARTS M1", "ruling": "move", "to": "Film and Media Studies", "at": "2026-12-22T06:00:00-08:00"}
_all6 = {"ARTS M1", "ARTS M2", "ARTS M3", "BUSI M1", "BUSI M2", "KINE M1"}
_r1 = _ruled([_mv, {"mid": "ARTS M2", "ruling": "keep", "to": None}, {"mid": "ARTS M3", "ruling": "crosslist", "to": ["Business"]},
              {"mid": "BUSI M1", "ruling": "split", "parts": [{"subject": "Business", "keeps_number": True}, {"subject": "Art", "keeps_number": False}]},
              {"mid": "BUSI M2", "ruling": "split", "parts": [{"subject": "Business", "keeps_number": False}, {"subject": "Law", "keeps_number": True}]},
              {"mid": "KINE M1", "ruling": "move", "to": "Kinesiology"}])
check("to confirm (fixture) ⭐: no course a person ruled on is offered: not one moved, or split with its number leaving, and not one kept, listed twice, split with its number kept, or already moved (Sam, 2026-12-31)",
      _r1 == (set(), 0, 2, 4, []), _r1)
_r2 = _ruled([dict(_mv, ruling="keep", to=None, at="2026-12-24T06:00:00-08:00"), _mv])
check("to confirm (fixture): the newest ruling on a course stands, whatever its place in the file", _r2[:4] == (_all6 - {"ARTS M1"}, 5, 0, 1), _r2)
_was = DC.current_map
DC.current_map = lambda ids, live, when=None: {i: {"ARTS M0": "ARTS M1"}.get(i, i) for i in ids}   # ARTS M0 became ARTS M1 at a re-mint
_r3 = _ruled([dict(_mv, mid="ARTS M0"), dict(_mv, ruling="keep", to=None, at="2026-12-24T06:00:00-08:00")])
check("to confirm (fixture) ⭐: a newer keep under a course's new number stands over an older move under its old one (COBIx on #5538)", _r3[:4] == (_all6 - {"ARTS M1"}, 5, 0, 1), _r3)
_r4 = _ruled([dict(_mv, mid="ARTS M0", at="2026-12-24T06:00:00-08:00"), dict(_mv, ruling="keep", to=None)])
check("to confirm (fixture): and a newer move under the old number stands over an older keep", _r4[:4] == (_all6 - {"ARTS M1"}, 5, 1, 0), _r4)
DC.current_map = _was
check("to confirm ⭐: no list offers a course a person has ruled on",
      not {m[1] for ms in _cs.values() for m in ms} & _live_ruled, sorted({m[1] for ms in _cs.values() for m in ms} & _live_ruled)[:5])
check("to confirm (fixture): the counted, tagged cards alone: 6 under 3 common subjects; a flagged card and an untagged one stay out",
      _fx["cards"] == 6 and _fx["disciplines"] == 3, (_fx["cards"], _fx["disciplines"]))
check("to confirm (fixture): batch 1 ranks first: Business (1 in batch 1) leads Art (3 cards, none), then Kinesiology",
      [r["discipline"] for r in _fx["by_discipline"]] == ["Business", "Art", "Kinesiology"] and _fx["by_discipline"][0]["first"] == "BUSI M1"
      and _fx["batch1"] == 1 and _fx["batch1_ids"] == ["BUSI M1"] and _fx["batch1_of"] == 2 and _fx["batch_source"] == DC.BATCH, _fx["by_discipline"])
_dn = DC.build(_confirm_fixture(confirmed=("BUSI M1",)))
check("to confirm (fixture) ⭐: with batch 1 confirmed in full it reads 0 of its 2 cards and an empty list, never unknown, and the rest rank by their cards",
      (_dn["batch1"], _dn["batch1_ids"], _dn["batch1_of"], _dn["batch_source"]) == (0, [], 2, DC.BATCH) and _dn["cards"] == 5
      and [(r["discipline"], r["batch1"]) for r in _dn["by_discipline"]] == [("Art", 0), ("Business", 0), ("Kinesiology", 0)],
      (_dn["batch1"], _dn["batch1_ids"], _dn["batch1_of"], _dn["batch_source"], _dn["by_discipline"]))
check("to confirm (fixture): each row carries its common subject code", [r["code"] for r in _fx["by_discipline"]] == ["BUSI", "ARTS", "KINE"])
check("to confirm (fixture): a card holding a course under a local subject code whose statewide filing is owed waits: ART by its membership, KIN by today's List; ARTH and ARTS are other codes",
      {r["discipline"]: r["pending"] for r in _fx["by_discipline"]} == {"Business": 0, "Art": 1, "Kinesiology": 1} and _fx["pending"] == 2)
check("to confirm (fixture): a confirm lifts a card by the auditor's own weight, counted only where it crosses ready",
      _fx["lift"] == 0.21 and _fx["lifts_to_ready"] == 4, (_fx["lift"], _fx["lifts_to_ready"]))
check("to confirm (fixture): each ruling counts its cards and, from the newest remint plan, the held groups it holds",
      [(r["local_code"], r["cards"], r["to_confirm"], r["remint_held"]) for r in _fx["filings_owed"]] == [("KIN", 2, 1, 2), ("ART", 1, 1, 1)]
      and all(r["filing_owed_by"] == "COBI" and r["recheck_on"] == "2026-12-18" and r["ruled_on"] == "2026-12-16" for r in _fx["filings_owed"])
      and _fx["remint_held"] == 4 and _fx["remint_held_source"] == "kb/content_remint_out/2026-12-16/plan.json", _fx["filings_owed"])
_nb = DC.build(_confirm_fixture(batch=False, plan=False))
check("to confirm (fixture): without the batch file or a plan nothing is ranked as batch 1 and no held group is claimed",
      _nb["batch1"] is None and _nb["batch1_ids"] is None and _nb["batch_source"] is None and _nb["remint_held"] is None
      and all(r["remint_held"] is None for r in _nb["filings_owed"]) and [r["discipline"] for r in _nb["by_discipline"]] == ["Art", "Business", "Kinesiology"])
_ls = DC.build(_confirm_fixture(batch="list", plan=False))
check("to confirm (fixture): with the committed list alone, batch 1 is the list's cards and the block names the list",
      _ls["batch_source"] == DC.BATCH_LIST and _ls["batch1_ids"] == ["KINE M1"] and _ls["batch1"] == 1 and _ls["by_discipline"][0]["discipline"] == "Kinesiology", (_ls["batch_source"], _ls["batch1_ids"]))
_bo = DC.build(_confirm_fixture(batch="both", plan=False))
check("to confirm (fixture): the remint's own file wins over the committed list, so it takes over when it lands",
      _bo["batch_source"] == DC.BATCH and _bo["batch1_ids"] == ["BUSI M1"], (_bo["batch_source"], _bo["batch1_ids"]))
check("to confirm: a stored batch id that is no longer a card resolves through kb/alias_chain.py, never a copy of the chain",
      "alias_chain.resolve_id" in open(os.path.join(ROOT, "kb", "_disciplines_to_confirm.py"), encoding="utf-8").read()
      and DC._batch_now({"KINE M1"}, None, {"KINE M1": {}}) == {"KINE M1"})
_st = DC.build(_confirm_fixture(filed=[{"code": "KIN", "discipline": "Kinesiology", "at": "2026-12-17T10:00:00"}]))
check("to confirm (fixture): the statewide filing settles its row, and its cards stop waiting",
      [(r["local_code"], bool(r["settled"])) for r in _st["filings_owed"]] == [("KIN", True), ("ART", False)]
      and {r["discipline"]: r["pending"] for r in _st["by_discipline"]}["Kinesiology"] == 0 and _st["pending"] == 1)

failed = [n for n, ok in results if not ok]
print("\n%d/%d checks passed" % (len(results) - len(failed), len(results)))
sys.exit(1 if failed else 0)
