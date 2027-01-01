#!/usr/bin/env python3
"""kb/_collect_hunts.py on a stubbed scheduler (S763; Sam, 2026-12-02: every source COBI cannot read gets a dated
hunt row, with a reason, examples, the date found, an owner and a recheck date).

WHAT THIS GUARDS:
  (1) a gap college whose row carries hunt: true (three rereads in a row found nothing new, PR 20) reaches the file
      as an outline_no_gain row, rechecked the next nightly, still counted by what it frees;
  (2) a read fault reaches it as outline_read_fault with the read's run and date;
  (3) a census skip carries its census date and a recheck date RECHECK_DAYS later; a verdict carries its `on`;
  (4) every row names an owner and carries at most three examples, and the rows rank by what they free;
  (5) a quiet trial (pages answer, print nothing) is a hunt row for COBI (reader fix), rechecked the next nightly;
  (9) the words of a row (its source, reason and notes) name no person and neither internal name, and tell the time in
      Pacific, since the Collect bar and AI Assist print them on an open page. The seed files keep them as they were filed.

Run from repo root: python3 tests/collect_hunts_test.py
"""
import importlib.util
import json
import os
import re
import sys
import tempfile
import types

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("collect_hunts", os.path.join(ROOT, "kb", "_collect_hunts.py"))
H = importlib.util.module_from_spec(spec)
spec.loader.exec_module(H)
FAILS = []


def check(name, ok, got=None):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got: %r" % (got,)))
    if not ok:
        FAILS.append(name)


root = tempfile.mkdtemp()
kb = os.path.join(root, "kb")
os.makedirs(os.path.join(kb, "course_outline_census"))
os.makedirs(os.path.join(kb, "status"))
json.dump({"at": "2026-10-12T00:00:00Z", "rows": [{"college": "Skip C"}]},
          open(os.path.join(kb, "course_outline_census", "census_1.json"), "w"))
# A later partial census that covers another college: the next weekly census is the Sunday after it (2026-12-06).
json.dump({"at": "2026-12-02T03:00:00Z", "rows": [{"college": "Other C"}]},
          open(os.path.join(kb, "course_outline_census", "census_2.json"), "w"))
ROWS = [
    {"college": "Hunt C", "slug": "hunt_c", "state": "gap", "gap": 40, "trigger": ("read",), "hunt": True, "nothing_new": True,
     "why": "loaded: SLOs on 1 of 41; its last 3 rereads found nothing new (newest run 9); a source hunt is due (3 rereads in a row found nothing new)"},
    {"college": "Fault C", "slug": "fault_c", "state": "gap", "gap": 30, "trigger": ("read",),
     "why": "loaded: SLOs on 1 of 31; its newest read (run 8) shows a read fault, 5 pages not HTTP 200: look at the read"},
    {"college": "Skip C", "slug": "skip_c", "state": "skip", "courses": 100, "trigger": None,
     "why": "the census found no course outline system"},
    {"college": "Verdict C", "slug": "verdict_c", "state": "none", "courses": 50, "trigger": None, "why": "prints none (S1, 2026-11-01)"},
    {"college": "Fine C", "slug": "fine_c", "state": "gap", "gap": 10, "trigger": ("read",), "why": "loaded: SLOs on 1 of 11"},
    {"college": "Quiet C", "slug": "quiet_c", "state": "trial", "courses": 5, "trigger": None, "trial_at": "2026-11-30",
     "why": "trial 7: none, 0 of 12 pages parsed; record a verdict in queue.json"},
]
stub = types.SimpleNamespace(
    VERDICTS={"none", "held", "parser"},
    queue=lambda kbdir: (ROWS, "census_1.json"),
    ledger=lambda kbdir: {"verdict_c": {"on": "2026-11-01"}},
    reread_gains=lambda kbdir: {"hunt_c": {"reads": [{"run": "9", "at": "2026-11-20T00:00:00Z"}]},
                                "fault_c": {"reads": [{"run": "8", "at": "2026-11-21T00:00:00Z"}]}},
    _record_codes=lambda kbdir: (lambda slugs: {s: ["ABC 1", "ABC 2", "ABC 3", "ABC 4"] for s in slugs}))
H._scheduler = lambda: stub
doc = H.build(root)
by = {r["college"]: r for r in doc["rows"]}
h = by.get("Hunt C") or {}
check("(1) a hunt: true row reaches the file, rechecked the next nightly", h.get("kind") == "outline_no_gain"
      and h.get("found_on") == "2026-11-20" and h.get("recheck_on") == "2026-11-21" and h["frees"]["n"] == 40, h)
f = by.get("Fault C") or {}
check("(2) a read fault reaches it with the read's run and date", f.get("kind") == "outline_read_fault"
      and f.get("source") == "Course outlines, read run 8" and f.get("recheck_was") == "2026-11-22"
      and f.get("recheck_on") == H.RECHECK_FLOOR and "faulted read of 2026-11-21" in f.get("recheck_cause", ""), f)
# A recheck that passed with nothing scheduled to make it keeps that date as recheck_was and names its cause; a census
# row then takes the next weekly census, the Sunday after the newest census file (Sam, 2026-12-02, 3:43 PM PT).
check("(3) a census skip carries its census date; its passed recheck 7 days later is kept, with a cause naming the "
      "schedule, and it takes the next weekly census",
      by["Skip C"]["found_on"] == "2026-10-12" and by["Skip C"]["recheck_was"] == "2026-10-19"
      and by["Skip C"]["recheck_on"] == "2026-12-06" and "Sundays about 2 AM PT" in by["Skip C"]["recheck_cause"]
      and "next runs on 2026-12-06" in by["Skip C"]["recheck_cause"]
      and "2026-10-12" in by["Skip C"]["recheck_cause"], by["Skip C"])
check("(6) the next census is the Sunday after the newest census file, never that day itself",
      H.next_census({"a": "2026-11-20", "b": "2026-10-12"}) == "2026-11-22"
      and H.next_census({"a": "2026-12-06"}) == "2026-12-13" and H.next_census({"a": None}) is None)
_wf = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".github", "workflows",
                        "course-outline-census.yml"), encoding="utf-8").read()
check("(6) the census workflow runs weekly on the day next_census names, and on a dispatch",
      "cron: '13 10 * * 0'" in _wf and "workflow_dispatch:" in _wf and H.CENSUS_WEEKDAY == 6
      and "kb/_collect_hunts.py" in _wf)
check("(6) a rejected census push takes the branch as it stands and rebuilds the hunts, never a rebase (run 49192627748)",
      "pull --rebase" not in _wf and 'git reset -q --hard "origin/${{ github.ref_name }}"' in _wf
      and 'git checkout "$census" -- kb/course_outline_census/' in _wf and _wf.count("stage\n") >= 2)
check("(3) a verdict carries its own date, and its passed recheck its cause",
      by["Verdict C"]["found_on"] == "2026-11-01" and by["Verdict C"]["recheck_was"] == "2026-11-08"
      and by["Verdict C"]["recheck_on"] == H.RECHECK_FLOOR and by["Verdict C"]["recheck_cause"].startswith("outcome not recorded"), by["Verdict C"])
check("(3) a gap college with a reread to offer and nothing to say is no hunt row", "Fine C" not in by)
q = by.get("Quiet C") or {}
check("(5) a quiet trial is a hunt row for COBI (reader fix), rechecked the next nightly, never an undated verdict ask (COBIx on #4077)",
      q.get("kind") == "outline_trial_quiet" and q.get("owner") == "COBI (reader fix)" and q.get("recheck_on") == "2026-12-01"
      and "queue.json" not in q.get("reason", ""), q)
check("(4) every row names an owner and at most three examples",
      all(r["owner"] and len(r["examples"]) <= 3 for r in doc["rows"]), [(r["college"], r["owner"], r["examples"]) for r in doc["rows"]])
check("(4) ranked by what they free", [r["college"] for r in doc["rows"]] == ["Skip C", "Verdict C", "Hunt C", "Fault C", "Quiet C"],
      [r["college"] for r in doc["rows"]])
# (7) On the committed files: every college next_slo_colleges --all skips is a hunt row or a named exemption (COBIx
# on #4110: Yuba and Woodland were skipped with no row).
import json as _json  # noqa: E402
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "scripts"))
import next_slo_colleges as _N  # noqa: E402
_queue = _N.queue()[0]
_skips = [r for r in _queue if r.get("state") == "skip"]
_built = _json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "kb", "status",
                                      "collect_hunts.json"), encoding="utf-8"))
_hunted = {r.get("college") for r in _built["rows"] if str(r.get("kind") or "").startswith("outline_")}
_quiet = sorted(r["college"] for r in _skips if r["college"] not in _hunted and r["college"] not in H.SKIP_EXEMPT)
# The guard against an empty read is the queue's size, never a count of skips: a skip leaves as its college's
# outlines load, so the count falls as collection works (34 on 2026-12-12, after #4625 put the nine COR wave
# receipts on main; the old floor of 40 skips turned main red, S796n).
check("(7) every skip in the outline queue is a hunt row or a named exemption", len(_queue) >= 100 and not _quiet,
      (len(_queue), len(_skips), _quiet))
check("(7) Yuba and Woodland, skipped for a catalog mismatch, each hold a row with an owner and a recheck date",
      all(any(r.get("college") == c and r.get("owner") and r.get("recheck_on") and r.get("examples")
              for r in _built["rows"]) for c in ("Yuba College", "Woodland Community College")))
check("(7) an exemption states its reason and is a college the queue really skips",
      all(len(v) > 30 for v in H.SKIP_EXEMPT.values()) and set(H.SKIP_EXEMPT) <= {r["college"] for r in _skips},
      sorted(set(H.SKIP_EXEMPT) - {r["college"] for r in _skips}))
# (8) #4478 (Sam, 2026-12-09): a college the nightly SLO read cannot run is never owned by "the nightly SLO read"; a skipped
# outline_source row takes its next step from its course SLOs path_state in kb/reference/college_collection_paths.json.
_root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
_spec8 = importlib.util.spec_from_file_location("collect_hunts_8", os.path.join(ROOT, "kb", "_collect_hunts.py"))
H8 = importlib.util.module_from_spec(_spec8)
_spec8.loader.exec_module(H8)   # a fresh copy: the checks above patch H's scheduler with fixtures
_fresh = H8.build(_root)["rows"]
_src = [r for r in _fresh if r.get("kind") == "outline_source"]
check("(8) no unreadable college's row names the nightly SLO read as its owner",
      _src and not [r["college"] for r in _src if "nightly SLO read" in r["owner"]], [(r["college"], r["owner"]) for r in _src][:4])
_ps = H8.path_states(_root)
check("(8) the owner follows the path state: blocked, route found not built, and Sam hunting",
      all(r["owner"] == H8.PATH_OWNER[_ps[r["college"]]] for r in _src if _ps.get(r["college"]) in H8.PATH_OWNER)
      and {_ps.get(r["college"]) for r in _src} & {"route_found_not_built", "blocked", "sam_hunting", "none_found"}, sorted({_ps.get(r["college"]) for r in _src}, key=str))
check("(8) a college with no path state falls to the source hunt, never the nightly read",
      H.OWNER["outline_source"] == "COBI (the source hunt)" and H.OWNER["outline_reread"] == "COBI (the source hunt)")
_name = re.compile(r"COBIx|(?<!Concentric )\bSky\b|\bSam\b|\bMalone\b|\bPedro\b|\d\d:\d\d(?::\d\d)?Z")
_words = [(y.get("key") or r["key"], k, y[k]) for r in _fresh for y in [r] + (r.get("also") or []) for k in H8.SHOWN + ("owner",) if isinstance(y.get(k), str)]
_words += [(y.get("key") or r["key"], "examples", e) for r in _fresh for y in [r] + (r.get("also") or []) for e in y.get("examples") or [] if isinstance(e, str)]
_words += [(y.get("key") or r["key"], k, z[f]) for r in _fresh for y in [r] + (r.get("also") or [])
           for k, f, zs in [("frees", "what", [y.get("frees")]), ("counts", "source", y.get("counts") or [])] for z in zs if isinstance(z, dict) and isinstance(z.get(f), str)]
_seen = [(key, k, _name.search(v).group(0)) for key, k, v in _words if _name.search(v)]
check("(9) no row's words name a person, Sky or COBIx, or tell the time in UTC", len(_words) > 600 and {k for _, k, _w in _words} >= {"reason", "owner", "examples", "frees", "counts"} and not _seen, _seen[:4])
_half = [(key, k, v[:90]) for key, k, v in _words if re.search(r"\d:\d{1,2}(?::\d\d)? (?:AM|PM) PT", re.sub(r"(?<![\d:])\d{1,2}:\d\d (?:AM|PM) PT", "", v))]
check("(9) no clock time is half changed: 07:03:15Z once read 07:7:15 PM PT (COBIx on #5505)", not _half, _half[:3])
_seeds = json.dumps([H8.seed_rows(_root)])
check("(9) the seeds still hold the words as they were filed, so the check above has something to clean", bool(_name.search(_seeds)))
for _said, _want in [
        ("Read again at 2026-12-06T06:30Z. Sam said yes.", "Read again at 2026-12-05, 10:30 PM PT. The CPL curator said yes."),
        ("the 06:12Z firing of 2026-12-09", "the 10:12 PM PT run of 2026-12-08"), ("2026-12-06 (S776n, the 10:12Z firing): read", "2026-12-06 (S776n, the 2:12 AM PT run): read"),
        ("live at 18:47Z Dec 13", "live at 10:47 AM PT Dec 13"), ("Sky asks COBIx; Sam's list, with Malone", "COBI asks COBI; the CPL curator's list, with the MAP team"),
        ("Concentric Sky hosts it; Skyline College", "Concentric Sky hosts it; Skyline College"),
        ("2026-12-06 (S776n, 06:12Z firing)", "2026-12-05 (S776n, 10:12 PM PT run)"), ("07:03Z Dec 18: eight reads", "11:03 PM PT Dec 17: eight reads"),
        ("the 00:00Z hour of Jan 1", "the 4:00 PM PT hour of Dec 31"), ("Jan 1, 2027, 02:10Z", "Dec 31, 2026, 6:10 PM PT"), ("Mar 1, 2026 at 02:10Z", "Feb 28, 2026 at 6:10 PM PT"),
        ("16:20Z Dec 17", "8:20 AM PT Dec 17"), ("200 at 07:03:15Z, then 503", "200 at 11:03 PM PT, then 503"), ("07:03:15.221Z Dec 18", "11:03 PM PT Dec 17"),
        ("2026-12-06 07:03:15Z", "2026-12-05 11:03 PM PT"), ("the 06:12:10Z firing of 2026-12-09", "the 10:12 PM PT run of 2026-12-08")]:
    check("(9) %s" % _said, H8.shown_words(_said) == _want, H8.shown_words(_said))
check("(9) an owner says COBI for either internal name, and the role for a person", [H8.shown_owner(x) for x in ("Sam/COBIx", "COBIx or Sky", "Sky (Programs)", "")]
      == ["the CPL curator or COBI", "COBI", "COBI (Programs)", "COBI"], [H8.shown_owner(x) for x in ("Sam/COBIx", "COBIx or Sky", "Sky (Programs)", "")])
# (10) What only a college can bring (Sam, 2026-12-31: "Label work that waits on colleges"). The Priority List reads awaits_college from the
# built file, so a seed's word must reach it on all three roads: a row of its own, a row it restates, a row it folds under.
os.makedirs(os.path.join(kb, "reference"), exist_ok=True)
_seed = lambda c, **more: dict({"area": "courses", "id": "s-" + c, "kind": "outline_no_objectives", "college": c, "source": "s", "reason": "r", "owner": "The college (Sky rechecks)",
                                "found_on": "2026-12-31", "recheck_on": "2027-01-28", "frees": {"n": 1, "what": "courses"}, "examples": []}, **more)
json.dump({"rows": [_seed("Alone C", awaits_college=["objectives"]), _seed("Skip C", awaits_college=["objectives", "slos"], awaits_why="outlines closed to automated reading", awaits_n={"slos": 2}, rewords="outline_source|Skip C"),
                    _seed("Verdict C", awaits_college=["slos"]), _seed("Hunt C")]}, open(os.path.join(kb, "reference", "area_hunt_seeds.json"), "w"))
_ten = {r["college"]: r for r in H.build(root)["rows"]}
_also = lambda c: [a.get("awaits_college") for a in _ten[c].get("also") or []]
check("(10) awaits_college reaches the file on a row of its own, on the row it restates and on the row it folds under",
      _ten["Alone C"].get("awaits_college") == ["objectives"] and _ten["Skip C"].get("awaits_college") == ["objectives", "slos"] and _ten["Skip C"].get("owner") == "The college (COBI rechecks)" and _also("Verdict C") == [["slos"]],
      [_ten["Alone C"].get("awaits_college"), _ten["Skip C"].get("awaits_college"), _also("Verdict C")])
check("(10) its reason and its number come with it", (_ten["Skip C"].get("awaits_why"), _ten["Skip C"].get("awaits_n")) == ("outlines closed to automated reading", {"slos": 2})
      and not {"awaits_why", "awaits_n"} & set(_ten["Alone C"]), _ten["Skip C"])
check("(10) a row that says no such thing carries no such word", _also("Hunt C") == [None] and all("awaits_college" not in a for a in _ten["Hunt C"]["also"]) and "awaits_college" not in _ten["Fault C"], _ten["Hunt C"].get("also"))
_says = [r for r in H.seed_rows(ROOT) if r.get("awaits_college")]
_shared = lambda r: bool(r.get("awaits_n")) and set(r["awaits_n"]) <= set(r["awaits_college"]) and all(isinstance(n, int) and n > 0 for n in r["awaits_n"].values())
_off = [(r["key"], r["owner"], r["awaits_college"], r.get("awaits_n")) for r in _says if not (str(r["owner"]).startswith("The college") or _shared(r)) or not set(r["awaits_college"]) <= {"slos", "objectives"}]
check("(10) a row that says it is the college's is the college's own, or says how many of the courses are; it names slos or objectives and no other field", not _off, _off[:3])
# A number with no reason printed "outlines print none" beside Cerritos, whose 38 high school courses have no outline at all (COBIx on #6085).
_mute = lambda rows: [r["key"] for r in rows if r.get("awaits_n") and not str(r.get("awaits_why") or "").strip()]
check("(10) a row that says how many of the courses are the college's says why", not _mute(_says) and sum(1 for r in _says if r.get("awaits_n")) > 1
      and _mute([_seed("Mute C", key="m", awaits_n={"slos": 2}), _seed("Said C", key="s", awaits_n={"slos": 2}, awaits_why="outlines missing or incomplete")]) == ["m"], _mute(_says)[:3])
print("\n" + ("%d FAILED" % len(FAILS) if FAILS else "all passed"))
sys.exit(1 if FAILS else 0)
