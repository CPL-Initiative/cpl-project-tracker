#!/usr/bin/env python3
"""S755: COBIx's live check of the 120 blocked-catalog programs, filed under Sam's calls of 2026-11-28.

    python3 tests/catalog_check_round_test.py

WHY. Sam (2026-11-28, about 4:50 PM PT; order 2026-11-29: "The 59 EXACT and 26 CLOSE pins from the blocked-120 catalog
check come first"): EXACT files with a high bar; CLOSE files with a low bar and the flag "close match, verify", the
catalog's title beside ours, the four COBIx named weakest lowest; the seven IGETC and CSU-GE certificates are retired
for Cal-GETC, never renamed, their old title scored 0; NOT LISTED is treated as the 385 not-in-catalog round (kept
Active, low bar, flagged). kb/_catalog_check_round.py builds the round's file from COBIx's TSV; the capture reads its
pins (site_pin_entries, site_pinned, cd_site_pins), and the bar reads its checks (kb/_program_confidence_bar.py).

THE FAILURE MODES GUARDED.
  1. The round's file drifts from the TSV, or its counts from COBIx's (59 EXACT, 26 CLOSE, 7 retired, 28 NOT LISTED).
  2. A pin on a row the harvest already read from that page (a blind reread), on a retired certificate (a rename), on
     a NOT LISTED row, or on a GE pattern with no course list.
  3. A pin whose heading cannot bind it (it would read no page), or that binds another pinned row's page at the same
     college (the S652 self-recall rule for a new matcher): each pin is tested on every pinned heading at its college.
  4. printed_title loosens a person's hand pin: only the round's pins may name it.
  5. The Coursedog road binds a pin on the program's Requisites tab, never another program's.
  6. The bars: EXACT adds no factor; CLOSE is low and flagged with both titles, the weakest four lower in COBIx's
     order; RETIRED scores 0 and is flagged, never refused (HARD_RULES unchanged); NOT LISTED takes the 385 round's B.
  7. The census: a NOT LISTED row stays in the gap flagged B, and a retired GE-pattern certificate is collected at 0.
  8. A person's pin in the reconcile entry wins over the round's for the same program.
Pure stdlib, no network.
"""
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _catalog_check_round as CR  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _program_requirements_college as C  # noqa: E402
import _harvest_gap_census as G  # noqa: E402

FAILS = []
N = [0]


def check(ok, what):
    N[0] += 1
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


# ── 1. the file and its counts ──
rows = CR.read_tsv()
built = CR.build(rows)
with open(CR.OUT, encoding="utf-8") as fh:
    committed = json.load(fh)
check(committed == built, "the committed round file is the TSV's build (python3 kb/_catalog_check_round.py)")
verdicts = {}
for r in rows:
    verdicts[r["verdict"]] = verdicts.get(r["verdict"], 0) + 1
check(len(rows) == 120 and verdicts == {"EXACT": 59, "CLOSE": 33, "NOT LISTED": 28},
      "the TSV holds COBIx's 120: 59 EXACT, 33 CLOSE (26 and the 7 GE certificates), 28 NOT LISTED: %r" % verdicts)
check(built["totals"] == {"CLOSE": 26, "EXACT": 59, "NOT LISTED": 28, "RETIRED": 7},
      "the round files 59 EXACT, 26 CLOSE, 7 retired and 28 NOT LISTED: %r" % built["totals"])
check(len({(e["slug"], e["cn"]) for e in built["programs"]}) == 120
      and all(os.path.isdir(os.path.join(ROOT, "kb", "program_requirements_college", e["slug"]))
              for e in built["programs"]),
      "one entry per program, each at a harvested college's folder")
check({(e["slug"], e["cn"]) for e in built["programs"] if e["verdict"] == "RETIRED"} == CR.RETIRED
      and all(r["call"].startswith("retired_replaced_cal_getc") for r in rows
              if (CR.COLLEGES[r["college"]][1], r["cn"]) in CR.RETIRED),
      "the seven retired are the rows COBIx called retired_replaced_cal_getc")

# ── 2. which rows pin ──
P = [e for e in built["programs"] if e["action"] == "pin"]
by_action = built["actions"]
check(by_action == {"already_read": 9, "ge_pattern_collected": 2, "not_in_catalog": 28, "pin": 74, "retire": 7},
      "74 pins (49 EXACT, 25 CLOSE); 9 already read from their page, 2 GE patterns, 7 retired, 28 not listed: %r"
      % by_action)
check(sum(1 for e in P if e["verdict"] == "EXACT") == 49 and sum(1 for e in P if e["verdict"] == "CLOSE") == 25,
      "the pins are EXACT and CLOSE rows alone")
check(all(e["url"] and e["url"].startswith(("http://", "https://")) for e in P)
      and all(e["pin"]["round"] == CR.ROUND_ID and e["pin"]["url"] == e["url"] for e in P),
      "each pin names its row's catalog address and the round")
check(all(e["url"].startswith("http://catalog.elcamino.edu/") for e in P if e["slug"] == "el_camino"),
      "El Camino's pins are http (its https certificate is invalid; catoid 13 is 2026-27)")
for slug in ("san_joaquin_delta", "el_camino", "palo_verde"):
    cap = json.load(open(os.path.join(ROOT, "kb", "program_requirements_college", slug, "capture.json")))
    base, cat = (cap.get("acalog") or {}).get("base"), (cap.get("acalog") or {}).get("catoid")
    mine = [e for e in P if e["slug"] == slug]
    check(mine and all(C.ac_pin_in_catalog(e["url"], cat, base) for e in mine),
          "%s: every pin is a program page of the catalog its capture reads (catoid %s)" % (slug, cat))
for e in built["programs"]:
    if e["action"] != "already_read":
        continue
    src = {s["control_number"]: s for s in json.load(open(os.path.join(ROOT, "kb", "program_requirements_college",
                                                                         e["slug"], "sources.json")))}
    s = src.get(e["cn"]) or {}
    u = ((s.get("source") or {}) if isinstance(s.get("source"), dict) else {}).get("url") or ""
    check(u and (e["slug"] == "taft" or u.split("&print")[0].rstrip("/").startswith(e["url"].rstrip("/"))),
          "%s %s is already read from a page (%s): no pin, no blind reread" % (e["slug"], e["cn"], u[:70]))

# ── 3. the heading test, and its self-recall on the pinned headings ──
def page(e, heading=None):
    h = heading or e["catalog_heading"]
    return {"url": e["url"], "h1": h, "title": "", "body": h}


def binds(e, pg):
    pin = e["pin"]
    prog = {"control_number": e["cn"], "title": e["our_title"], "award": e["our_award"]}
    if C.site_heading_names(pg, prog)[0]:
        return True
    if not C.pin_printed(pin):
        return False
    return C.site_heading_names(pg, dict(prog, title=pin["printed_title"],
                                         award=pin.get("printed_award", prog["award"]) or None))[0]


unbound = [e["cn"] for e in P if not binds(e, page(e))]
check(not unbound, "every pin binds on the heading COBIx read on its page: unbound %r" % unbound)
wrong = [(e["cn"], o["cn"]) for e in P for o in P if o is not e and o["slug"] == e["slug"] and binds(e, page(o))]
pairs = sum(1 for e in P for o in P if o is not e and o["slug"] == e["slug"])
check(not wrong, "no pin binds another pinned program's heading at its college: %d wrong of %d pairs %r"
      % (len(wrong), pairs, wrong))
check(all(e.get("printed_title") for e in P if e["verdict"] == "CLOSE" and not binds(dict(e, pin={}), page(e))),
      "a CLOSE pin whose heading misses our title names the catalog's own (printed_title)")

# ── 4. printed_title is the round's alone ──
fit = next(e for e in P if e["cn"] == "21147")
hand = dict(fit["pin"])
hand.pop("round")
check(C.pin_printed(fit["pin"]) and not C.pin_printed(hand),
      "only a pin naming the round reads its printed_title")
CODES = ["KIN 120", "KIN 121", "KIN 130"]
body = "Certificate of Achievement in Fitness Coach\nRequired Courses\n" + "".join(
    "%s Course %d 3\n" % (c, k) for k, c in enumerate(CODES)) + "Total 9\n"
got = {"url": fit["url"], "final_url": fit["url"], "title": "", "h1": fit["catalog_heading"], "body": body,
       "content": body, "links": []}
pg = {"url": fit["url"], "title": "", "h1": fit["catalog_heading"], "body": body, "content": body, "got": got,
      "codes": C.page_net(got)}
prog = {"control_number": "21147", "title": "Coaching", "award": fit["our_award"], "shape": "certificate",
        "status": "Active", "closed_list": [{"code": c} for c in CODES], "load_id": "1"}
bound = C.site_pinned([prog], [pg], {"21147": fit["pin"]})
check("best" in bound.get("21147", {}) and bound["21147"]["best"].get("pinned") is True,
      "the round's CLOSE pin binds Coaching 21147 on the Fitness Coach page it names: %r"
      % {k: v for k, v in bound.get("21147", {}).items() if k != "best"})
refused = C.site_pinned([prog], [pg], {"21147": hand})
check("why" in refused.get("21147", {}) and "heading" in refused["21147"]["why"],
      "the same pin without the round is refused on its heading, as every hand pin is")
given, account = C.with_site_pins({}, bound, {"21147": fit["pin"]})
check(account["21147"]["bound"] is True and given["21147"]["best"]["url"] == fit["url"],
      "the capture's site_pins account names the bound page")

# ── 5. the Coursedog road ──
hart = {e["cn"]: e for e in P if e["slug"] == "hartnell"}
tabs = [{"url": "https://hartnell.catalog.prod.coursedog.com/programs/AS.AGRI/requirements-ipyf8", "code": "AS.AGRI"},
        {"url": "https://hartnell.catalog.prod.coursedog.com/programs/AA.SPA/requirements-ipyf8", "code": "AA.SPA"},
        {"url": "https://hartnell.catalog.prod.coursedog.com/programs/AS.AGRI2/requirements-ipyf8", "code": "AS.AGRI2"}]
cd = C.cd_site_pins({cn: e["pin"] for cn, e in hart.items()}, tabs)
check(cd["12331"]["url"] == tabs[0]["url"] and cd["19518"]["url"] == tabs[1]["url"]
      and cd["18353"]["url"] == hart["18353"]["url"],
      "a Coursedog pin takes its own program's Requisites tab; a program no tab was read for keeps its address "
      "(refused as not read)")
src = open(os.path.join(ROOT, "kb", "_program_requirements_college.py"), encoding="utf-8").read()
check("site_pins = cd_site_pins(site_pin_entries(college), pages)" in src,
      "the capture's Coursedog road reads the college's pins")

# ── 6. the bars ──
SCORE = {"coverage": {"pass": True, "placed": 3, "listed": 3}, "invented": {"pass": True},
         "arithmetic": {"pass": True, "status": "equal"}}


def rec(cn):
    return {"control_number": cn, "record": {"blocks": [], "program": {}}, "score": SCORE}


base = B.assess(rec("21147"), {"control_number": "21147"})
close = B.assess(rec("21147"), {"control_number": "21147"}, college="diablo_valley")
exact = B.assess(rec("05584"), {"control_number": "05584"}, college="san_joaquin_delta")
ret = B.assess(rec("32882"), {"control_number": "32882"}, college="los_medanos")
check(exact[B.BAR] == B.assess(rec("05584"), {"control_number": "05584"})[B.BAR] and exact[B.FLAGS] == [],
      "EXACT adds no factor and no flag: the record's own scores set its high bar")
words = [f["words"] for f in close[B.FLAGS] if f["code"] == B.CLOSE_MATCH]
check(close[B.BAR]["factors"].get("catalog_check") == 30 and close[B.BAR]["value"] == min(30, base[B.BAR]["value"])
      and words and "Fitness Coach" in words[0] and "Coaching" in words[0] and close["refused"] is None,
      "CLOSE: a low catalog_check factor and the close-match flag, the catalog's title beside ours: %r" % words)
w = [CR.WEAKEST[k] for k in (("west_valley", "40773"), ("taft", "46319"), ("hartnell", "30621"),
                              ("diablo_valley", "21147"))]
others = {e["bar"] for e in built["programs"] if e["verdict"] == "CLOSE" and (e["slug"], e["cn"]) not in CR.WEAKEST}
check(w == sorted(w) and max(w) < CR.CLOSE_BAR and others == {CR.CLOSE_BAR} and CR.CLOSE_BAR <= 40,
      "the four COBIx named weakest score lowest, in his order, under every other CLOSE bar: %r" % w)
check(ret[B.BAR]["value"] == 0 and [f["code"] for f in ret[B.FLAGS]][-1:] == [B.RETIRED_CAL_GETC]
      and ret["refused"] is None and "retired" not in " ".join(B.HARD_RULES),
      "RETIRED: the old title scores 0 and is flagged, never refused; HARD_RULES is unchanged")
check(B.retired_record({"verdict": "RETIRED"})[B.BAR]["value"] == 0, "a retired certificate with no record is 0")
NIC = B.not_in_catalog_round()
letters = {}
for v in NIC.values():
    letters[v["recommendation"]] = letters.get(v["recommendation"], 0) + 1
nl = [(e["slug"], e["cn"]) for e in built["programs"] if e["verdict"] == "NOT LISTED"]
check(letters == {"A": 27, "B": 77, "C": 309} and all(NIC[k]["recommendation"] == "B" for k in nl),
      "the rounds hold the 385 (27 A, 49 B, 309 C) and the 28 NOT LISTED as B: %r" % letters)
f = B.not_in_catalog_fields(NIC[nl[0]])
check(f == {"not_in_catalog": "B", "bar": 25, "flags": ["not_in_current_catalog"]},
      "a NOT LISTED row carries the B flag and bar 25, never a status: %r" % f)
r385 = B.not_in_catalog_round(B.NOT_IN_CATALOG_ROUND)
check(len(r385) == 385 and not (set(r385) & set(nl)), "the 385 round reads alone, and shares no program with the 28")


# ── 7. the census ──
def write(base, slug, college, sources):
    d = os.path.join(base, slug)
    os.makedirs(os.path.join(d, "records"))
    json.dump({"college": college, "cost_per_program": 0.1}, open(os.path.join(d, "summary.json"), "w"))
    json.dump({"college": college, "catalog_url": "https://catalog.%s.edu/" % slug},
              open(os.path.join(d, "capture.json"), "w"))
    json.dump(sources, open(os.path.join(d, "sources.json"), "w"))


tmp = tempfile.mkdtemp()
try:
    write(tmp, "los_medanos", "Los Medanos College",
          [{"control_number": "32882", "title": "Intersegmental General Education Transfer Curriculum (IGETC)",
            "method": "no_closed_list", "source": None}])
    write(tmp, "diablo_valley", "Diablo Valley College",
          [{"control_number": "31489", "title": "Steamfitting", "method": "not_found", "source": None}])
    universe = [{"college": "Los Medanos College", "control_number": "32882",
                 "title": "Intersegmental General Education Transfer Curriculum (IGETC)"},
                {"college": "Diablo Valley College", "control_number": "31489", "title": "Steamfitting"}]
    r = G.census(universe, G.read_committed(tmp), None, {}, None, parked={})
    gap = {g["control_number"]: g for g in r["programs"]}
    mem = {m["control_number"]: m for m in r["collected_with_gaps"]["members"]}
    check("31489" in gap and gap["31489"]["flags"] == ["not_in_current_catalog"] and gap["31489"]["bar"] == 25
          and gap["31489"]["not_in_catalog"] == "B" and r["not_in_catalog_round"]["in_gap"] == {"B": 1},
          "a NOT LISTED program stays in the gap and the universe, flagged B with bar 25")
    check("32882" in mem and mem["32882"]["bar"] == 0 and B.RETIRED_CAL_GETC in mem["32882"]["flags"]
          and r["catalog_check"]["retired_collected"] == 1,
          "a retired IGETC certificate is collected at 0 with its flag, never renamed: %r" % mem.get("32882"))
    r0 = G.census(universe, G.read_committed(tmp), None, {}, None, parked={}, not_in_catalog={})
    check([{k: v for k, v in g.items() if k not in ("not_in_catalog", "bar", "flags")} for g in r["programs"]]
          == r0["programs"], "the round changes nothing on a gap row beyond its flag, bar and letter")
finally:
    shutil.rmtree(tmp)

# ── 8. a person's pin wins ──
real = C.site_pin_entries("El Camino College")
import _program_requirements_reconcile as R  # noqa: E402
entry = (R.load_steps().get("El Camino College") or {}).get("site_pages") or {}
check(all(real[cn] == pin for cn, pin in entry.items())
      and all(real[cn]["round"] == CR.ROUND_ID for cn in real if cn not in entry)
      and {e["cn"] for e in P if e["slug"] == "el_camino"} <= set(real),
      "site_pin_entries keeps the entry's pins and adds the round's where the entry names none")

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
