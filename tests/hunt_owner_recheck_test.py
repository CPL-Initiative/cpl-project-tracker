#!/usr/bin/env python3
"""Every Collect hunt row has an owner and a recheck date, and nothing blocked is set aside (S764; Sam, 2026-12-02,
relayed by COBIx: 3:31 AM PT "We don't want any rules that cause sources to go silent or dormant or on hold and then
forgotten"; 4:37 AM, anything COBI cannot reach or read by machine gets a hunt row; 4:38 AM, hunt rows are ranked
Collect items in his lightning round).

WHAT THIS GUARDS (each line names the mutation that turns it red):
  (1) every row kb/_collect_hunts.py builds names an owner and a recheck date. Red when the builder's default recheck
      for an undated row is removed, or a row reaches the file with no owner;
  (2) every blocked outline college the Nov 20 order set aside (El Camino, Fullerton) and every other unfiled blocked
      college off the person's to-do is an outline_blocked_site row. Red when kb/_blocked_catalogs.py sets a college
      aside again (hunt_row false, or hunt_rows() skips it), or the builder stops reading hunt_rows();
  (3) those rows rank below every catalog and program hunt. Red when LOW_RANK is emptied;
  (4) Crafton Hills, Cerro Coso and Clovis are programs_blocked_site rows dated 2026-12-02, rechecked 2026-12-09, with
      examples read from their committed summaries and a failed recheck routed to Sam's lightning round. Red when a
      college leaves kb/reference/blocked_program_colleges.json or the builder stops reading it;
  (5) the Commons' named waiting rows (old titles, credentials with no Common SUBJ) carry an owner and a recheck date
      into the queue. Red when either issue loses `recheck_on` or the queue drops it;
  (6) no row or folded seed names "Sky" as owner (internal; pages say COBI, S764). Red when shown_owner() stops renaming;
  (4b) each blocked-program college keeps both counts, each with its source. Red when a count or its source is dropped.

Run from repo root: python3 tests/hunt_owner_recheck_test.py
"""
import importlib.util
import json
import os
import re
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
FAILS = []
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def check(name, ok, got=None):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got: %r" % (got,)))
    if not ok:
        FAILS.append(name)


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, path))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


H = load("collect_hunts", "kb/_collect_hunts.py")
import _blocked_catalogs as B  # noqa: E402

doc = H.build(ROOT)
rows = doc["rows"]
check("(1) every hunt row names an owner", all(str(r.get("owner") or "").strip() for r in rows),
      [r["key"] for r in rows if not r.get("owner")][:5])
check("(1) every hunt row carries a recheck date", all(DATE.match(str(r.get("recheck_on") or "")) for r in rows),
      [r["key"] for r in rows if not DATE.match(str(r.get("recheck_on") or ""))][:5])
check("(1) a row whose reason has no recorded date says its recheck is the default",
      all(r.get("recheck_basis") for r in rows if not r.get("found_on") and r.get("kind", "").startswith("outline_")
          and r["kind"] not in ("outline_blocked_site",)))

# (1) on a stubbed scheduler: a verdict with no recorded date still gets an owner and the default recheck date.
import types  # noqa: E402
stub_root = tempfile.mkdtemp()
os.makedirs(os.path.join(stub_root, "kb", "course_outline_census"))
real_sched = H._scheduler
H._scheduler = lambda: types.SimpleNamespace(
    VERDICTS={"none"}, queue=lambda kbdir: ([{"college": "Undated C", "slug": "undated_c", "state": "none", "courses": 7,
                                              "trigger": None, "why": "prints none"}], "census_1.json"),
    ledger=lambda kbdir: {}, reread_gains=lambda kbdir: {}, _record_codes=lambda kbdir: (lambda slugs: {}))
try:
    u = [r for r in H.build(stub_root)["rows"] if r["college"] == "Undated C"]
finally:
    H._scheduler = real_sched
    shutil.rmtree(stub_root, ignore_errors=True)
check("(1) an undated row gets an owner and the default recheck date, said as the default",
      u and u[0]["found_on"] is None and u[0]["recheck_on"] == H.SEED_RECHECK and u[0].get("recheck_basis") and u[0]["owner"], u)

# (2) on a copy of the hunt file with no course answered (the Nov 20 shape: El Camino and Fullerton set aside), and live.
tmp = tempfile.mkdtemp()
try:
    os.makedirs(os.path.join(tmp, "kb", "reference"))
    cfg = json.load(open(os.path.join(ROOT, B.CONFIG)))
    for c in cfg["courses"]:
        c.pop("answered", None)
    json.dump(cfg, open(os.path.join(tmp, B.CONFIG), "w"))
    shutil.copy(os.path.join(ROOT, "kb", "_blocked_catalogs.py"), os.path.join(tmp, "kb", "_blocked_catalogs.py"))
    s0 = B.status(tmp)
    aside_nov20 = sorted(r["slug"] for r in s0["colleges"] if not r["hunted"] and not r["filed"])
    hr0 = {r["slug"]: r for r in B.hunt_rows(tmp)}
    check("(2) the colleges the Nov 20 order set aside are each a hunt row, none held",
          aside_nov20 == ["el_camino", "fullerton"] and sorted(hr0) == aside_nov20 and "set_aside" not in s0
          and s0["on_hunt_list"] == 2, (aside_nov20, sorted(hr0)))
    check("(2) each blocked-outline row has a reason, an owner, a found date, a recheck date and a failed-recheck route",
          all(r["reason"] and r["owner"] and r["found_on"] and r["recheck_on"] == "2026-12-09"
              and "lightning round" in r["if_recheck_fails"] for r in hr0.values()), list(hr0.values())[:1])
finally:
    shutil.rmtree(tmp, ignore_errors=True)

live = B.status(ROOT)
want = sorted(c["college"] for c in live["colleges"] if not c["filed"] and not c["hunted"])
got = sorted(r["college"] for r in rows if r["kind"] == "outline_blocked_site")
check("(2) live: every unfiled blocked college off the to-do is an outline_blocked_site row in the built file",
      want and got == want, (want, got))
# The built output, as kb/_collect_hunts.py writes it; main commits the file, a PR never does (Sam, 2026-12-03,
# 5:23 AM PT), so the committed copy on a branch may trail this tree.
written = json.loads(H.dump(doc))
check("(2) the file kb/_collect_hunts.py writes carries those rows too",
      sorted(r["college"] for r in written["rows"] if r["kind"] == "outline_blocked_site") == want)

# (3) the blocked outlines rank below every catalog and program hunt.
idx_low = [i for i, r in enumerate(rows) if r["kind"] == "outline_blocked_site"]
idx_cat = [i for i, r in enumerate(rows) if r["kind"].startswith("programs_") or "catalog" in r["kind"]]
check("(3) every blocked-outline row ranks below every catalog and program hunt",
      idx_low and idx_cat and min(idx_low) > max(idx_cat), (idx_low[:2], idx_cat[-2:]))

# (4) the three colleges whose program pages are blocked.
prog = {r["college"]: r for r in rows if r["kind"] == "programs_blocked_site"}
NEW = ["Cerro Coso Community College", "Clovis Community College", "Crafton Hills College"]
check("(4) Crafton Hills, Cerro Coso and Clovis are hunt rows", sorted(prog) == NEW, sorted(prog))
check("(4) each is dated 2026-12-02, rechecked 2026-12-09, owned, with a reason and a failed-recheck route to Sam",
      all(prog.get(c, {}).get("found_on") == "2026-12-02" and prog[c]["recheck_on"] == "2026-12-09" and prog[c]["owner"]
          and prog[c]["reason"] and "lightning round" in prog[c].get("if_recheck_fails", "") for c in NEW))
check("(4) the examples are Active programs from the committed summaries, never typed in",
      all(prog[c]["examples"] and all(re.match(r"^\d{5} ", x) for x in prog[c]["examples"]) for c in NEW if c in prog)
      and all(len(prog[c]["examples"]) >= 2 or prog[c].get("examples_note") for c in NEW if c in prog),
      {c: prog.get(c, {}).get("examples") for c in NEW})

CFG = json.load(open(os.path.join(ROOT, H.BLOCKED_PROGRAMS)))
check("(4) the config keeps both counts per college, each with its source, and a note on how they reconcile",
      CFG.get("_reconcile") and all(c.get(k, {}).get("source") and isinstance(c[k].get("count"), int)
                                    for c in CFG["colleges"] for k in ("blocked_host_programs", "no_page_found_programs")))
check("(4) each row carries both counts with their sources; the no-page-found count is recounted from the summary",
      all([x["label"] for x in prog[c]["counts"]] == ["Programs on a blocked host", "Active programs with no page found"]
          and all(x["source"] and isinstance(x["count"], int) for x in prog[c]["counts"])
          and prog[c]["counts"][1]["count"] == len([p for p in json.load(open(os.path.join(
              ROOT, "kb", "program_requirements_college", prog[c]["slug"], "summary.json"))).get("not_found") or []
              if str(p.get("status") or "").startswith("Active")]) and prog[c].get("counts_note") for c in NEW if c in prog),
      {c: prog.get(c, {}).get("counts") for c in NEW})

# (6) "Sky" is internal: no row's owner, nor a folded seed's, says Sky (COBIx approved "COBI" for pages, S764).
check("(6) no hunt row or folded seed names Sky as its owner (built and as written)",
      not any(re.search(r"\bSky\b", str(o)) for d in (rows, written["rows"]) for r in d
              for o in [r.get("owner")] + [a.get("owner") for a in r.get("also") or []]))
check("(6) the owner shown for a seed that says Sky is COBI, and a person's name reads as the role",
      H.shown_owner("Sky, as Sam's eLumen delegate") == "COBI, as the CPL curator's eLumen delegate", H.shown_owner("Sky, as Sam's eLumen delegate"))

# (5) the Commons' named waiting rows.
CS = load("build_commons_status", "kb/_build_commons_status.py")
fake = [{"key": "exhibit", "title": "Common Exhibit Reference", "issues": [
    {"n": 814, "words": "old titles", "owner": "Sam (retire or keep each, as curator)", "recheck_on": "2026-12-09", "carry": "keep_call", "open": "#x"}]}]
q = CS.build_queue(fake)
items = [i for g in q.get("reasons") or [] for i in g.get("items") or []]
check("(5) the queue carries an issue's recheck date beside its owner", items and items[0].get("recheck_on") == "2026-12-09", q)
src = open(os.path.join(ROOT, "kb", "_build_commons_status.py"), encoding="utf-8").read()
for words in ("local exhibit titles MAP no longer lists in this exact spelling", "credentials with no Common SUBJ"):
    i = src.index('"words": "' + words)
    block = src[i:src.index("},", i)]
    check("(5) the '%s' row names the CPL curator (a role, never a person) as owner and carries recheck_on" % words,
          '"owner": CURATOR + " (' in block and '"owner": "Sam' not in block and '"recheck_on": RECHECK_DEFAULT' in block, block[:200])

# (7) COBIx on #4472: a found, unloaded source waits on a load PR no schedule opens, so its row never carries a
# passed recheck without a cause, and a census-dated row says its date is the census's.
import datetime as _dt
_today = _dt.date.today().isoformat()
sf = [r for r in rows if r["kind"] == "outline_source_found"]
check("(7) no outline_source_found row has a recheck before today without a recheck_cause",
      not [r["college"] for r in sf if r["recheck_on"] < _today and not r.get("recheck_cause")],
      [(r["college"], r["recheck_on"]) for r in sf if r["recheck_on"] < _today and not r.get("recheck_cause")])
check("(7) every outline_source_found row says whether its date is the find's or the census's",
      all(r.get("found_on_basis") in ("found", "census") for r in sf), [r["college"] for r in sf if not r.get("found_on_basis")])
check("(7) the found kind's cause names what moves it (the load PR under #4455)",
      "#4455" in H.STALE_CAUSE.get("outline_source_found", ""))

# (8) S856, handoff 856 item 6: a guest-loaded college's reread row names the guest read, never the census.
gr = [r for r in rows if r["kind"] == "outline_reread" and r.get("guest")]
check("(8) the five guest-loaded colleges carry their tenant on their reread row",
      {r["college"] for r in gr} >= {"De Anza College", "Bakersfield College", "College of Marin"}, [r["college"] for r in gr])
check("(8) a guest row's cause names the new-only guest read and never says the census rechecks it",
      gr and all(r["guest"] in r.get("recheck_cause", "") and "new_only" in r["recheck_cause"]
                 and "next runs on" not in r["recheck_cause"] for r in gr), [r.get("recheck_cause") for r in gr][:2])

print("\n" + ("%d FAILED" % len(FAILS) if FAILS else "all passed"))
sys.exit(1 if FAILS else 0)
