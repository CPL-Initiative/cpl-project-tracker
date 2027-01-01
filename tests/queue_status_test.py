#!/usr/bin/env python3
"""Guard for kb/status/program-requirements.json and scripts/queue_status.py (S343; the file was
kb/queue_status.json until S419 moved every common reference's status file under kb/status/).

The Progress view on the Program Requirements tab reads the harvest's tables live and
takes what no browser read can know from this file: the session that last worked the
queue, the routine's next firing, the next step, the calls waiting on Sam and what changed. A checkpoint that writes a malformed file
leaves the view saying it could not read it; this guard fails first.

Run from repo root: python3 tests/queue_status_test.py
"""
import copy
import json
import os
import re
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import queue_status as M  # noqa: E402

results = []


def check(name, ok, why=""):
    results.append((name, bool(ok), why))


# ── 1. the committed file is what the view reads ───────────────────────────
with open(M.PATH, encoding="utf-8") as f:
    Q = json.load(f)
bad = M.faults(Q)
check("the committed status file is sound", not bad, "; ".join(bad))
check("it names the handoff of the session that wrote it",
      Q.get("handoff") and os.path.exists(os.path.join(ROOT, Q["handoff"])))
# The unchecked list (S415): no record waits on a person since Sam's 2026-10-17 ruling, and the
# view counts every record itself. At 15,914 rows the list made this file 3.5 MB, read on
# every visit to the tab.
check("the committed file carries no unchecked list and stays small",
      "unchecked" not in Q and os.path.getsize(M.PATH) < 200000, os.path.getsize(M.PATH))
check("the headline's history starts with Sam's ask: 20 of 20,282 on 2026-10-08",
      (Q.get("headline") or [{}])[0] == {"day": "2026-10-08", "active": 20282, "checked": 20, "colleges": 5}, Q.get("headline"))

# ── 2. the parts it may annotate are the view's own ────────────────────────
ids = M.part_ids()
check("the view's eight parts are read from program_requirements.js",
      ids == ["census", "reading", "checks", "maps", "procedures", "addenda", "figures", "sierra"], ids)


def faulted(mut, fragment):
    q = copy.deepcopy(Q)
    mut(q)
    out = M.faults(q)
    return any(fragment in b for b in out), out


cases = [
    ("a missing written_at", lambda q: q.pop("written_at"), "written_at"),
    ("a local time in written_at", lambda q: q.__setitem__("written_at", "2026-10-07T13:15:50-07:00"), "written_at"),
    ("a handoff that does not exist", lambda q: q.__setitem__("handoff", "docs/session_9999_handoff.md"), "handoff"),
    ("an unchecked list that is not a list", lambda q: q.__setitem__("unchecked", "15914"), "unchecked must be a list"),
    ("an unchecked record with no load date", lambda q: q.__setitem__("unchecked", [{"college": "X College", "program": "Y", "control_number": "1"}]), "loaded"),
    ("a note for a part the view does not have", lambda q: q.setdefault("notes", {}).__setitem__("funding", "x"), "names no part"),
    ("a glyph in a call", lambda q: q["calls"].append({"title": "Check ✅", "text": "x"}), "glyph"),
    ("markdown in the next step", lambda q: q["next_step"].__setitem__("text", "**Bold** words"), "markdown"),
    # S764: a typed count in the title ("Name the 4 held titles") read beside the live 7 on the Commons.
    ("a figure in the next step's title", lambda q: q["next_step"].__setitem__("title", "Name the 4 held titles"), "next_step.title carries a figure"),
    ("a change with no time", lambda q: q["changes"].append({"text": "x"}), "changes"),
    ("a link that is not https", lambda q: q["calls"].append({"title": "t", "text": "x", "link": "http://example.org"}), "link"),
    ("a view that is neither https nor a bare tab hash", lambda q: q["calls"].append({"title": "t", "text": "x", "view": {"href": "#tab=x&y", "text": "See it"}}), "view.href"),
    ("a view with no words", lambda q: q["calls"].append({"title": "t", "text": "x", "view": {"href": "#cpl-pathways"}}), "view.text"),
    # A call that names records (S354): the card answers each through the verdict RPC,
    # which takes the college and the control number, so a record missing either fails.
    ("a call's record with no control number", lambda q: q["calls"].append({"title": "t", "text": "x", "records": [{"college": "Cerritos College"}]}), "records[0].control_number"),
    ("a call naming an empty list of records", lambda q: q["calls"].append({"title": "t", "text": "x", "records": []}), "non-empty"),
    # Where Sam answers it (Sam, 2026-10-13): S380's three calls carried no link, so on his
    # phone each card named a question with nowhere to tap.
    ("a call with nowhere to answer it", lambda q: q["calls"].append({"title": "t", "text": "x"}), "needs a place to answer it"),
    ("a call placed on a part the view does not have", lambda q: q["calls"].append({"title": "t", "text": "x", "link": "https://claude.ai/artifact/x", "part": "funding"}), "part names no part"),
    # The headline's history (Sam, 2026-10-08): the pair needs a trend, so a checkpoint
    # that drops the list, repeats a day or writes a count as text fails here.
    ("the headline history left out", lambda q: q.pop("headline"), "headline must be a list"),
    ("a headline count written as text", lambda q: q["headline"].append({"day": "2099-01-01", "active": "20282", "checked": 20, "colleges": 5}), "active must be a whole number"),
    ("more checked than active", lambda q: q["headline"].append({"day": "2099-01-01", "active": 10, "checked": 20, "colleges": 5}), "cannot exceed"),
    ("more complete than active", lambda q: q["headline"].append({"day": "2099-01-01", "active": 10, "complete": 20, "colleges": 5}), "complete cannot exceed"),
    ("an entry that counts neither complete nor checked", lambda q: q["headline"].append({"day": "2099-01-01", "active": 10, "colleges": 5}), "needs complete"),
    ("a day recorded twice", lambda q: q["headline"].append(dict(q["headline"][-1])), "must come after"),
]
q = copy.deepcopy(Q)
q["calls"].append({"title": "t", "text": "x", "link": "https://claude.ai/artifact/x", "link_text": "Answer on Open Asks Sheet 50, card 1",
                   "view": {"href": "#cpl-pathways", "text": "See it on CPL Pathways"}})
check("accepts a call with its sheet link, its words, and a tab to view the item", not M.faults(q), M.faults(q))
q = copy.deepcopy(Q)
q["calls"].append({"title": "t", "text": "x", "records": [{"college": "Cerritos College", "control_number": "02201", "label": "Architectural Technology A.A."}]})
check("accepts a call naming the records it asks about", not M.faults(q), M.faults(q))
q = copy.deepcopy(Q)
q["calls"].append({"title": "t", "text": "x", "link": "https://claude.ai/artifact/x", "part": "checks"})
check("accepts a call placed on one of the view's parts", not M.faults(q), M.faults(q))
check("every call in the committed file says where Sam answers it",
      all(c.get("link") or c.get("view") or c.get("records") for c in Q.get("calls") or []), Q.get("calls"))
for name, mut, frag in cases:
    hit, out = faulted(mut, frag)
    check("refuses " + name, hit, out)

# ── 3. --stamp owns the clock and the routine's next firing ────────────────
with tempfile.TemporaryDirectory() as d:
    p = os.path.join(d, "q.json")
    q = copy.deepcopy(Q)
    q["written_at"] = "2000-01-01T00:00:00Z"
    with open(p, "w", encoding="utf-8") as f:
        json.dump(q, f)
    rc = M.main(["--stamp", "--next-run", "2026-10-09T15:07:00.000+00:00", "--path", p])
    with open(p, encoding="utf-8") as f:
        s = json.load(f)
    check("--stamp exits clean on a sound file", rc == 0, rc)
    check("--stamp sets written_at to now", s["written_at"] > "2026-01-01" and s["written_at"].endswith("Z"), s["written_at"])
    check("--stamp writes the routine's next firing in UTC", s["next_run"]["at"] == "2026-10-09T15:07:00Z", s["next_run"])
    before = len(s["headline"])
    M.main(["--stamp", "--headline", "20282", "21", "5", "--path", p])
    rc = M.main(["--stamp", "--headline", "20282", "22", "6", "--path", p])
    with open(p, encoding="utf-8") as f:
        s = json.load(f)
    today = [e for e in s["headline"] if e["day"] == s["written_at"][:10]]
    check("--headline records today's pair once; a second stamp the same day replaces it",
          rc == 0 and len(today) == 1 and today[0] == dict({"day": s["written_at"][:10], "active": 20282, "complete": 22, "colleges": 6},
                                    **({"gaps_noted": M.census_gaps_noted()} if M.census_gaps_noted() is not None else {}),
                                    **({"set_aside": M.census_set_aside()} if M.census_set_aside() is not None else {}),
                                    **({"duplicate_in_coci": M.census_duplicates()} if M.census_duplicates() is not None else {}),
                                    **({"tail": M.census_tail()} if M.census_tail() is not None else {}))
          and len(s["headline"]) in (before, before + 1), s["headline"])
    # The tail (Sam, 2026-12-13): the census's gap rides on the headline day, and a row whose parts pass active fails.
    check("the headline day carries the census's tail, a whole number, the census's gap",
          M.census_tail() is None or today[0].get("tail") == M.census_tail())
    bad = json.loads(json.dumps(s))
    bad["headline"][-1].update(active=100, complete=60, gaps_noted=30, tail=20)
    check("complete plus gaps_noted plus tail cannot exceed active",
          any("tail cannot exceed active" in e for e in M.faults(bad)), M.faults(bad)[:2])
    check("--headline keeps the earlier days, oldest first",
          s["headline"][0]["day"] == "2026-10-08" and [e["day"] for e in s["headline"]] == sorted(e["day"] for e in s["headline"]), s["headline"])

# The headline's query: complete is a program active in COCI whose record passes the server's own
# reading of the machine checks, the same three the view's machineFails() reads.
check("the headline query counts programs active in COCI whose record passes the machine checks",
      "status = 'Active'" in M.HEADLINE_SQL and "program_record_machine_pass(r.checks)" in M.HEADLINE_SQL
      and " complete" in M.HEADLINE_SQL and "checked" not in M.HEADLINE_SQL, M.HEADLINE_SQL)

# ── 4. the whole-harvest block (Sam, 2026-10-13: "an overall measure ... how far we are
#       through the whole harvest process", the confirm step left out) ────────────────
ROW = {"colleges": 118, "catalog_links": 118, "cms_links": 118, "ppm_links": 112, "active_programs": 20282,
       "roep_programs": 2568, "coci_compared": 2568, "plo_read": 2568, "careers_read": 1518,
       "program_courses": 89192, "slo_courses": 4123}
hb = M.harvest_block(ROW, "2026-10-13", 308)
check("the harvest block holds the five parts the view draws, each a [have, of] pair",
      set(hb["parts"]) == {"links", "roep", "coci", "outcomes", "careers"} and hb["parts"]["links"]["ppm"] == [112, 118]
      and hb["parts"]["outcomes"] == {"slo": [4123, 89192], "plo": [2568, 20282]} and hb["parts"]["careers"] == [1518, 20282], hb)
check("filed gaps count toward ROEP data (a program accounted for), never past the programs active in COCI",
      hb["parts"]["roep"] == [2876, 20282] and M.harvest_block(ROW, "2026-10-13", 99999)["parts"]["roep"] == [20282, 20282], hb["parts"]["roep"])
check("a sound harvest block passes", M.harvest_faults(hb) == [], M.harvest_faults(hb))
bad = copy.deepcopy(hb)
bad["parts"]["coci"] = [30000, 20282]
bad["parts"].pop("careers")
fs = M.harvest_faults(bad)
check("have past of, and a missing part, are named", any("coci" in f for f in fs) and any("careers" in f for f in fs), fs)
check("the query reads every key the block needs, and the programs active in COCI from COCI",
      all(k in M.HARVEST_SQL for k in M.HARVEST_KEYS) and "status = 'Active'" in M.HARVEST_SQL, M.HARVEST_SQL[:80])
# One course key in every place (S761, PR 1, superseding d-course-key-normalized-s648 on purpose): the harvest row,
# the Commons dashboard's live read and the SLO scheduler's gap read kb/course_key.py's key. d-course-key-normalized-s648
# (upper case, spaces and hyphens removed) stays its first step; S761 adds the leading-zero fold, kept only where it is
# unambiguous at the college, because Solano's ACCT 1 (COCI) and ACCT 001 (its outline) read as two courses and about
# 4,700 loaded SLO courses counted as missing (sweep finding 1). A raw-code distinct or match must not return, and a
# misfiled outline row never counts as an SLO.
_hs = re.sub(r"\s+", " ", M.HARVEST_SQL)
check("the harvest row counts a course by the folded key and matches an SLO on it, never on the raw code",
      M.COURSE_KEY_SQL == "regexp_replace(upper(regexp_replace(%s, '[\\s-]+', '', 'g')), '^([A-Z]+)\\.([A-Z]*)\\.?([A-Z]*)\\.?', '\\1\\2\\3')"
      and M.FOLD_SQL == "regexp_replace(%s, '(^|[^0-9.])0+([0-9])', '\\1\\2', 'g')"
      and "select distinct pc.college, " + M.COURSE_KEY_SQL % "pc.course_code" + " raw" in _hs
      and "case when m.f is null then regexp_replace(p.raw, '(^|[^0-9.])0+([0-9])', '\\1\\2', 'g') else p.raw end code_key" in _hs
      and "having count(*) > 1" in _hs
      and "s.code_key = c.code_key" in _hs and "<> ''" in _hs
      and not re.search(r"distinct pc\.college, pc\.course_code\b", _hs)
      and not re.search(r"o\.course_code = c\.course_code", _hs), _hs[:400])
check("⭐ the harvest row joins a listed college's prefixed program codes to their outlines (Palomar's AP, N, NAP), "
      "from the course key's own SQL, and counts SLO courses on the joined keys",
      re.sub(r"\s+", " ", M.CK.PREFIX_SQL) in _hs
      and "pfx(college, pre) as (values ('Palomar College', 'NAP'), ('Palomar College', 'AP'), ('Palomar College', 'N'))" in _hs
      and "from crk c join slo s on s.college = c.college and s.code_key = c.code_key) + (select count(*) from rnc) slo_courses" in _hs
      and "(select count(*) from crs) program_courses" in _hs and "crk as materialized" in _hs
      and "not exists (select 1 from outl o where o.college = c.college and o.code_key = c.code_key)" in _hs
      and "not exists (select 1 from crs c2 where c2.college = c.college" in _hs
      and "order by c.college, c.code_key, length(x.pre) desc" in _hs and "where a2.college = a1.college and a2.rest = a1.rest) = 1" in _hs
      and all("('%s', '%s')" % (c, p) in _hs for c, ps in M.CK.PROGRAM_CODE_PREFIXES.items() for p in ps), _hs[1500:2600])
check("⭐ the harvest row credits a renamed course from the course key's own SQL (Diablo Valley's BIOSC 116, on file as "
      "BIOL 116): the pairs are the file's, an old code with its own SLO row is never credited, and nothing else moves",
      re.sub(r"\s+", " ", M.CK.RENAMED_SQL) in _hs
      and "('Diablo Valley College', 'BIOSC116', 'BIOL116')" in _hs and "('Diablo Valley College', 'ECON220', 'ECONC2002')" in _hs
      and "from crk c join ren r on r.college = c.college and r.old = c.code_key" in _hs
      and "where not exists (select 1 from slo s where s.college = c.college and s.code_key = c.code_key)" in _hs
      and "and exists (select 1 from slo s where s.college = r.college and s.code_key = r.new))" in _hs
      and _hs.index("crk as materialized") < _hs.index("ren(college, old, new)")
      and all("('%s', '%s', '%s')" % (c, o, n) in _hs for c, by in M.CK.renamed_pairs().items() for o, ns in by.items() for n in ns),
      _hs[2600:3400])
check("the harvest row leaves misfiled outline rows, and the statewide outline's, out of the match",
      "not (coalesce(o.flags, '{}'::text[]) && array['control_number_conflict', 'statewide_template']::text[])" in _hs, _hs[:200])
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _commons_data_live as _CDL  # noqa: E402
import course_key as _CK  # noqa: E402
_key = lambda c: re.sub(r"^([A-Z]+)\.([A-Z]*)\.?([A-Z]*)\.?", r"\1\2\3", re.sub(r"[\s-]+", "", c).upper())   # the SQL raw key, in Python
_fold = lambda c: re.sub(M.CK.FOLD_PATTERN, r"\1\2", c)   # the SQL fold, in Python
# A period inside the subject is spelling (San Mateo's MUS.100 is MUS 100); a period in the number is not (S881).
M.DOTTED = [_key(c) for c in ("MUS.100", "P.E. 102", "E.S.L. 006A", "NC.ADMJ 199A", "AQUA 109.1", "E.S.L. 1.5")]
check("the SQL key and the Commons dashboard's key agree on spelling variants and on the fold",
      all(_CDL.code_key(c) == (_key(c) or None) for c in ("ANTH C141", "ANTHC 141", "anth-c 141", " ", "CS/IS 101",
                                                          "MUS.100", "P.E. 102", "E.S.L. 006A", "NC.ADMJ 199A", "AQUA 109.1"))
      and M.DOTTED == ["MUS100", "PE102", "ESL006A", "NCADMJ199A", "AQUA109.1", "ESL1.5"]
      and _CDL.code_key("ANTH C141") == _CDL.code_key("ANTHC 141") and _CDL.code_key(" ") is None
      and all(_CK.fold(_key(c)) == _fold(_key(c)) for c in ("ACCT 001", "ACCT010", "ACCT 100", "MATH 1.05", "A01B02", "ESL 000"))
      and _CK.fold("ACCT001") == _CK.fold("ACCT1") == "ACCT1" and _CK.fold("ACCT010") == "ACCT10", "")
check("the view draws the same five parts the block holds",
      set(re.findall(r'\{ id: "([a-z]+)", title: "[^"]+", note:', open(os.path.join(ROOT, "program_requirements.js"), encoding="utf-8").read()))
      == set(M.WHOLE_PARTS), sorted(M.WHOLE_PARTS))
with tempfile.TemporaryDirectory() as d:
    p = os.path.join(d, "q.json")
    q = copy.deepcopy(Q)
    q["written_at"] = "2000-01-01T00:00:00Z"
    with open(p, "w", encoding="utf-8") as f:
        json.dump(q, f)
    rc = M.main(["--harvest", json.dumps([ROW]), "--path", p])
    with open(p, encoding="utf-8") as f:
        s = json.load(f)
    check("--harvest writes the block from the query's row and never moves written_at",
          rc == 0 and s["written_at"] == "2000-01-01T00:00:00Z" and s["harvest"]["parts"]["coci"] == [2568, 20282]
          and isinstance(s["harvest"]["gaps"], int), (rc, s.get("written_at"), s.get("harvest")))

# S755: the nightly census writes the headline's day, so the Commons clock moves between checkpoints.
with tempfile.TemporaryDirectory() as d:
    cp = os.path.join(d, "census.json")
    hist = [{"day": "2026-11-28", "active": 20282, "complete": 15704, "colleges": 118, "gaps_noted": 696}]
    with open(cp, "w", encoding="utf-8") as f:
        json.dump({"basis": "live", "universe": 20282, "passing": 15710, "written_at": "2026-11-29 07:44Z",
                   "collected_with_gaps": {"programs": 1801}}, f)
    h = M.census_headline(hist, cp)
    check("the census adds its own day: universe, passing, gaps noted, the last day's colleges carried forward",
          h and h[-1] == {"day": "2026-11-29", "active": 20282, "complete": 15710, "colleges": 118, "gaps_noted": 1801}
          and h[0]["day"] == "2026-11-28", h)
    check("a rerun the same night replaces its day, never adds a second", len(M.census_headline(h, cp)) == 2)
    # Sam, 2026-12-09 (#4478, r-set-aside-not-in-catalog-ad-sam-2026-12-09): the day carries the census's set-aside
    # count, which commons_program_records.js takes out of the target.
    with open(cp, "w", encoding="utf-8") as f:
        json.dump({"basis": "live", "universe": 20282, "passing": 15789, "written_at": "2026-12-10 07:44Z",
                   "collected_with_gaps": {"programs": 2208}, "set_aside": {"programs": 161}}, f)
    hs = M.census_headline(hist, cp)
    check("the census's set-aside rides on its day", hs and hs[-1].get("set_aside") == 161 and M.census_set_aside(cp) == 161, hs)
    # A program flagged discontinued is set aside too: main went red when the census's first one was left as work (S881).
    with open(cp, encoding="utf-8") as f:
        gone = json.load(f)
    gone["discontinued"] = {"programs": 2}
    gp = cp + ".gone"
    with open(gp, "w", encoding="utf-8") as f:
        json.dump(gone, f)
    check("and the programs flagged discontinued ride with it", M.census_set_aside(gp) == 163, M.census_set_aside(gp))
    with open(cp, "w", encoding="utf-8") as f:
        json.dump({"basis": "committed", "universe": 20282, "passing": 15710, "written_at": "2026-11-29 07:44Z"}, f)
    check("a census without a live count leaves the headline alone", M.census_headline(hist, cp) is None)

# S778 (#4309 1.c): the Programs job's round of Sam's rulings is hand-kept in this file, and every writer keeps it. The
# Harvest gap census rewrites the file nightly with --headline-from-census; a dropped round would put the programs job
# back on Sam's list with nothing new to rule on.
check("the committed file names the Programs job's round (key and items)",
      isinstance(Q.get("round"), dict) and Q["round"].get("key") and Q["round"].get("items"), Q.get("round"))
for args in (["--headline-from-census"], ["--stamp"], ["--harvest", json.dumps([ROW])]):
    with tempfile.TemporaryDirectory() as d:
        p = os.path.join(d, "q.json")
        q = copy.deepcopy(Q)
        q["round"] = {"key": "sample-round", "items": ["1", "2"]}
        with open(p, "w", encoding="utf-8") as f:
            json.dump(q, f)
        M.main(args + ["--path", p])
        with open(p, encoding="utf-8") as f:
            s = json.load(f)
        check(args[0] + " keeps the round when it rewrites the file", s.get("round") == q["round"], s.get("round"))
for bad_round in ({"key": "", "items": ["1"]}, {"key": "r", "items": []}, {"key": "r", "items": [1]}, ["r"]):
    q = copy.deepcopy(Q)
    q["round"] = bad_round
    check("refuses a malformed round " + json.dumps(bad_round), any("round" in b for b in M.faults(q)), M.faults(q))

# S755 (COBIx's note, 2026-11-29): the committed headline keeps up with the committed census. A census newer than the
# headline's last day, or a last day whose gaps_noted or complete differs from it, is the stale clock of Nov 29.
with open(os.path.join(ROOT, "kb", "status", "harvest_gap_census.json"), encoding="utf-8") as f:
    _C = json.load(f)
with open(os.path.join(ROOT, "kb", "status", "program-requirements.json"), encoding="utf-8") as f:
    _H = (json.load(f).get("headline") or [])[-1]
if _C.get("basis") == "live":
    check("the headline's last day is no older than the committed census",
          str(_H.get("day")) >= str(_C.get("written_at", ""))[:10], (_H.get("day"), _C.get("written_at")))
    if str(_H.get("day")) == str(_C.get("written_at", ""))[:10]:
        check("that day's gaps_noted and complete match the census",
              _H.get("gaps_noted") == (_C.get("collected_with_gaps") or {}).get("programs")
              and _H.get("complete") == _C.get("passing") and _H.get("active") == _C.get("universe"), (_H, _C.get("passing")))

pass_n = sum(1 for r in results if r[1])
for name, ok, why in results:
    print(("  ok  " if ok else "FAIL  ") + name + ("" if ok or not why else "\n        > " + str(why)))
print("\nqueue_status_test.py: %d/%d checks passed" % (pass_n, len(results)))
sys.exit(0 if pass_n == len(results) else 1)
