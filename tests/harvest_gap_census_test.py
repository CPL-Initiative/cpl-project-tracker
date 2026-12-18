#!/usr/bin/env python3
"""The harvest gap census gives each program one cause and one lever, and its counts add up.

WHY. kb/_harvest_gap_census.py ranks the changes that would move the most active programs to a
passing record (Sam, 2026-11-12: "we need to increase our throughput"). A census whose causes
overlap, or whose lever counts are not their members, ranks the wrong lever first and sends a
session to the wrong college. Pinned here on a small fixture built in a scratch directory, never on
the committed or live files:

  * every program outside the passing set takes exactly one cause from the closed list;
  * the causes and the passing count sum to the universe;
  * a lever's count equals its members, and the levers' members partition the gap;
  * passing and places-none are the scorer's own (passes_live, places_none), read through the live
    row's flat checks;
  * a live row decides before the filed record, a parked college keeps its own cause (S752: a spend hold), and
    a paid lever's estimate is its count times the college's cost per program.

Run from repo root: python3 tests/harvest_gap_census_test.py
"""
import json
import os
import shutil
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _harvest_gap_census as G  # noqa: E402

checks, failures = [0], []


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)


def score(cov=True, inv=True, arith="equal", placed=3, listed=3, why=None, measure="units"):
    return {"measure": measure, "coverage": {"pass": cov, "placed": placed, "listed": listed},
            "invented": {"pass": inv}, "arithmetic": {"status": arith, "why": why or []}}


def write(base, slug, college, sources, records, cost=0.1, capture=True):
    d = os.path.join(base, slug)
    os.makedirs(os.path.join(d, "records"))
    json.dump({"college": college, "cost_per_program": cost}, open(os.path.join(d, "summary.json"), "w"))
    acct = {"college": college, "catalog_url": "https://catalog.%s.edu/" % slug}
    json.dump(acct, open(os.path.join(d, "capture.json" if capture else "capture_preview.json"), "w"))
    if capture:
        json.dump([{"control_number": cn, "title": cn, "method": m} for cn, m in sources.items()],
                  open(os.path.join(d, "sources.json"), "w"))
    for cn, sc in records.items():
        json.dump({"control_number": cn, "score": sc}, open(os.path.join(d, "records", cn + ".json"), "w"))


tmp = tempfile.mkdtemp()
try:
    write(tmp, "alpha", "Alpha College", {
        "A1": "sitemap_page",    # live passes
        "A2": "sitemap_page",    # live fails coverage
        "A3": "sitemap_page",    # live fails a course added
        "A4": "sitemap_page",    # live unequal; filed record passes -> reread
        "A5": "sitemap_page",    # filed passes, never loaded
        "A6": "sitemap_page",    # filed places none
        "A7": "no_closed_list",
        "A8": "not_found",
        "A9": "page_claimed",
        "A10": "pdf_pages",      # found, never extracted
        "A11": "sitemap_page",   # live incomplete; filed names a GE pattern with no units
        "A12": "sitemap_page",   # filed record, error (no score)
        "A14": "no_closed_list",  # the file now lists its courses
        "A15": "sitemap_page",   # live unstated: the tab counts it passing
        "A16": "sitemap_page",   # live unstated, coverage fails
        "A17": "sitemap_page",   # live unstated; the filed score's own unstated test failed
    }, {
        "A1": score(), "A2": score(cov=False), "A3": score(inv=False), "A4": score(),
        "A5": score(), "A6": score(cov=False, placed=0),
        "A11": score(arith="incomplete", why=["the record names the degree total and the X pattern, but no units for it"]),
        "A12": None,
        "A15": score(arith="unstated", measure="hours"), "A16": score(cov=False, arith="unstated", measure="hours"),
        "A17": dict(score(arith="unstated", measure="hours"),
                    arithmetic={"status": "unstated", "pass": False,
                                "why": ["the record states no figure, but the catalog text names 1.5 HOURS"]}),
    }, cost=0.2)
    write(tmp, "beta", "Beta College", {"B1": "sitemap_page"}, {"B1": score(arith="unequal")})
    write(tmp, "gamma", "Gamma College", {}, {}, capture=False)   # a preview found no pages
    committed = G.read_committed(tmp)

    universe = [{"college": "Alpha College", "control_number": c} for c in
                ["A1", "A2", "A3", "A4", "A5", "A6", "A7", "A8", "A9", "A10", "A11", "A12", "A13", "A14",
                 "A15", "A16", "A17"]]
    universe += [{"college": "Beta College", "control_number": "B1"},
                 {"college": "Gamma College", "control_number": "G1"},
                 {"college": "Delta College", "control_number": "D1"}]
    live = {
        "A1": {"checks": {"coverage": True, "invented": True, "arithmetic": "equal"}},
        "A2": {"checks": {"coverage": False, "invented": True, "arithmetic": "equal"}},
        "A3": {"checks": {"coverage": True, "invented": False, "arithmetic": "equal"}},
        "A4": {"checks": {"coverage": True, "invented": True, "arithmetic": "unequal"}},
        "A11": {"checks": {"coverage": True, "invented": True, "arithmetic": "incomplete"}},
        "A15": {"checks": {"coverage": True, "invented": True, "arithmetic": "unstated"}},
        "A16": {"checks": {"coverage": False, "invented": True, "arithmetic": "unstated"}},
        "A17": {"checks": {"coverage": True, "invented": True, "arithmetic": "unstated"}},
        "B1": {"checks": {"coverage": True, "invented": True, "arithmetic": "unequal"}},
    }
    registry = {"Delta College": "https://www.delta.edu/catalog", "Gamma College": "https://gamma.edu/c"}
    closed_now = {"A7": False, "A14": True}
    r = G.census(universe, committed, live, registry, closed_now, parked={"Beta College": "fixture"})
    by = {p["control_number"]: p for p in r["programs"]}

    # S752 (Sam, 2026-11-28, r-no-hard-gates-confidence-bars-sam-2026-11-28): a live row whose units alone fail is
    # collected with the generic units gap and its bar (conversion 1), A4, A11 and B1 among them; it leaves the gap.
    # Conversion 3: a live row whose coverage fails on a share of the list is collected too (A2, A16).
    # Conversion 12: a live row with a course added is collected too (A3).
    want = {"A5": "not_loaded",
            "A6": "places_none", "A7": "no_closed_list", "A8": "page_not_found", "A9": "page_not_found",
            "A10": "found_not_extracted", "A12": "extraction_error",
            "A13": "not_in_capture", "A14": "no_closed_list",
            "G1": "college_never_read", "D1": "college_never_read"}
    for cn, cause in want.items():
        check(by.get(cn, {}).get("cause") == cause, "%s takes %s, got %s" % (cn, cause, by.get(cn, {}).get("cause")))
    check("A1" not in by and "A15" not in by and "A17" not in by and r["passing"] == 3,
          "passing is the tab's count: an equal row and two unstated ones")
    check([m["control_number"] for m in r["tab_only"]["members"]] == ["A17"] and r["tab_only"]["programs"] == 1
          and r["tab_only"]["what"] == "counts as passing on the tab; the scorer's own test fails",
          "the unstated row whose filed score fails its own test is listed apart, and no gap: %r" % r["tab_only"])
    check("counts as passing on the tab; the scorer's own test fails" in G.render_md(r, "now"),
          "the report names the listed rows")
    check(not any(p["cause"] == "units_unstated" for p in r["programs"]),
          "'live, no figure stated' holds no row the tab counts passing")
    check(len(by) == len(r["programs"]), "no program appears twice in the gap")
    check(all(p["cause"] in G.CAUSE_IDS for p in r["programs"]), "every cause is on the closed list")
    check(r["passing"] + sum(r["statewide_by_cause"].values()) + r["collected_with_gaps"]["programs"]
          == r["universe"] == len(universe), "passing, the collected and the causes sum to the universe")
    check(sum(sum(v.values()) for v in r["per_college"].values()) == r["gap"],
          "the per-college counts sum to the gap")
    for lv in r["levers"]:
        check(lv["programs"] == len(lv["members"]), "lever %s at %s counts its members" % (lv["lever"], lv["scope"]))
    members = [m for lv in r["levers"] for m in lv["members"]]
    check(sorted(members) == sorted(by), "the levers' members partition the gap")
    check([lv["programs"] for lv in r["levers"]] == sorted((lv["programs"] for lv in r["levers"]), reverse=True),
          "levers rank by programs moved")

    lev = {cn: p["lever"] for cn, p in by.items()}
    col = {m["control_number"]: m for m in r["collected_with_gaps"]["members"]}
    lev.update({cn: m.get("lever") for cn, m in col.items()})
    by.update({cn: m for cn, m in col.items() if cn in ("A4", "A11", "B1")})
    check(all(cn in col and "list_incomplete" in col[cn]["flags"] and col[cn]["cause"] == "coverage_fails"
              for cn in ("A2", "A16")),
          "a live row whose coverage fails on a share of the list is collected, flagged list_incomplete")
    check("A3" in col and "course_added" in col["A3"]["flags"] and col["A3"]["cause"] == "course_added",
          "a live row with a course added is collected, flagged course_added")
    check(all(cn in col and "units_dont_add_up" in col[cn]["flags"] and 20 <= col[cn]["bar"] <= 50
              for cn in ("A4", "A11", "B1")),
          "a live row whose units alone fail is collected with the generic units gap, its bar 20-50: %r"
          % {cn: col.get(cn) for cn in ("A4", "A11", "B1")})
    check(lev["A4"] == "reread" and by["A4"]["sub"].startswith("filed record passes"),
          "a live failure whose filed record passes is a free reread")
    check(lev["A5"] == "load", "a filed pass never loaded is a free load")
    check(lev["A11"] == "ge_units_steps" and by["A11"]["sub"] == "ge_pattern_no_units",
          "the scorer's GE-pattern reason names the statewide lever")
    # S811: a no-closed-list program is read by title first; A7's capture ran no title lookup, so a fresh capture.
    check(lev["A7"] == "capture_title_lookup" and by["A7"]["sub"] == "no_lookup"
          and lev["A14"] == "capture_rerun_closed_list_now_filed",
          "a closed list missing from the file is read by title (a fresh capture); one now filed is a capture")
    # S752, conversion 14: parking is a spend hold only; a parked college's row is counted (collected) like any.
    check(by["B1"]["cause"] == "units_unequal" and "units_dont_add_up" in by["B1"]["flags"],
          "a parked college's live row keeps its own cause and is collected, never held by the park")
    check(by["G1"]["sub"] == "capture found no pages", "a preview-only college is never read, its capture named")
    paid = [lv for lv in r["levers"] if lv["lever"] == "paid_read" and lv["scope"] == "Alpha College"][0]
    check(paid["estimate_usd"] == round(paid["programs"] * 0.2, 2) and paid["kind"] == "paid",
          "a paid lever's estimate is its count times the college's cost per program")
    first = [lv for lv in r["levers"] if lv["lever"] == "first_read" and lv["scope"] == "Delta College"][0]
    check(first["estimate_usd"] == round(G.statistics.median([0.2, 0.1, 0.1]), 4), "an unread college is priced at the median")
    hosts = [w["host"] for w in r["next_wave"]]
    check(len(hosts) == len(set(hosts)), "the next wave names one college per host")
    check("delta.edu" in hosts, "the next wave reads the host from the registry, without www")

    # The live row's flat checks go through the scorer's own passes_live.
    check(G.S.passes_live(G.live_score({"coverage": True, "invented": True, "arithmetic": "equal"})),
          "flat passing checks pass")
    check(not G.S.passes_live(G.live_score({"coverage": True, "invented": True, "arithmetic": "unstated"})),
          "passes_live stays equal-only (S641 review, call 3)")
    check(G.S.counts_passing_on_tab({"coverage": True, "invented": True, "arithmetic": "unstated"})
          and not G.S.counts_passing_on_tab({"coverage": False, "invented": True, "arithmetic": "unstated"}),
          "the census counts an unstated row passing as the tab does, and not one whose coverage fails")

    # With no live read: the committed files decide, and loaded state is unknown.
    # Sam's ruling (relayed by COBIx on #3111, 2026-11-12; sam-glendale-unpark-2026-11-12): Glendale is read again,
    # so the default list parks it no longer, and its programs take the causes their own records carry.
    check("Glendale Community College" not in G.PARKED, "Glendale is unparked (Sam, 2026-11-12)")
    # Sam unparked Los Angeles Valley and Monterey Peninsula, and the census still tagged 16 and 19 of their programs
    # parked until S752 (r-unpark-lavc-monterey-sam-2026-11-28); Los Medanos left the list the same day. Each is
    # pinned by name, and the default census marks no program of theirs parked. (Ported from 579a3a24, S757 night.)
    for unparked in ("Los Angeles Valley College", "Monterey Peninsula College", "Los Medanos College"):
        check(unparked not in G.PARKED, "%s is unparked (Sam, 2026-11-28)" % unparked)
        ru = G.census(universe + [{"college": unparked, "control_number": "UP1"}], committed, live, registry,
                      closed_now)
        up1 = next((p for p in ru["programs"] if p["control_number"] == "UP1"), {})
        check(bool(up1) and "parked" not in up1 and up1.get("cause") != "parked_college",
              "on the default list a %s program carries no parked tag" % unparked)
    # The check that would have caught the stale tag: a park is a to-do on the status file (its todo_id carries
    # "-parked-"), and Sam's answer on that to-do ("keep going") ends the park. A college whose park to-do carries an
    # answer is never on the list, and the to-do's title says so: the Commons decision record prints the title
    # beside his answer, and "is parked" there read as a college still held (S759).
    status_path = os.path.join(ROOT, "kb", "status", "program-requirements.json")
    answered = []
    if os.path.exists(status_path):
        with open(status_path, encoding="utf-8") as fh:
            for call in json.load(fh).get("calls") or []:
                title = call.get("title") or ""
                if "-parked-" in (call.get("todo_id") or "") and call.get("answer"):
                    answered.append(title)
    check(len(answered) >= 3, "the status file keeps the three answered park to-dos (%d)" % len(answered))
    for title in answered:
        check(" is parked" not in title and " was parked" in title,
              "an answered park to-do's title is in the past tense: %r" % title[:60])
        name = title.split(" was parked")[0].split(" is parked")[0]
        check(not [c for c in G.PARKED if c.startswith(name)],
              "%s's park to-do is answered, so the census parks it no longer" % name)
    r3 = G.census(universe + [{"college": "Glendale Community College", "control_number": "GL1"}],
                  committed, live, registry, closed_now)
    gl1 = next((p for p in r3["programs"] if p["control_number"] == "GL1"), {})
    check(gl1.get("cause") == "college_never_read" and gl1.get("lever") == "first_read",
          "on the default list a Glendale program takes its own cause, never the parked one")
    r2 = G.census(G.universe_from_committed(committed), committed, None, {}, None, parked={})
    by2 = {p["control_number"]: p for p in r2["programs"]}
    col2 = {m["control_number"]: m for m in r2["collected_with_gaps"]["members"]}
    check("A2" not in by2 and col2.get("A2", {}).get("cause") == "unknown_without_live"
          and col2["A2"]["sub"] == "coverage_fails" and "list_incomplete" in col2["A2"]["flags"],
          "without live a failing filed record is collected with its bar (S752), its cause and failing check kept")
    check(by2["A7"]["lever"] == "capture_title_lookup",
          "without the file's rows a no-closed-list program is still read by title first (S811)")
    check(r2["passing"] + r2["gap"] + r2["collected_with_gaps"]["programs"] == r2["universe"],
          "the committed-only view sums too (S752: the collected leave the gap)")
    back = json.loads(G.dumps(r))
    check("programs" not in back and sum(len(v) for v in back["programs_by_college"].values()) == r["gap"],
          "the committed JSON keeps every gap program, by college")
    md = G.render_md(r, "fixture")
    check("| Cause | Programs |" in md and "Next wave" in md, "the table a person reads carries causes and the wave")

    # Sam, 2026-12-09, 5:31 PM PT (#4478, r-set-aside-not-in-catalog-ad-sam-2026-12-09, amending
    # r-not-in-catalog-abc-sam-2026-11-28): the rounds' letters A and D leave the gap, set aside for the college to
    # confirm, with their flag; B and C stay in the gap with theirs.
    B = G.B
    nic = {(G.C.slug_of("Delta College"), "D1"): {"recommendation": "D", "code": "coci_only_not_in_catalog", "bar": 20, "college_can_correct": False},
           (G.C.slug_of("Gamma College"), "G1"): {"recommendation": "B", "code": "not_in_current_catalog", "bar": 25, "college_can_correct": False}}
    rs = G.census(universe, committed, live, registry, closed_now, parked={"Beta College": "fixture"}, not_in_catalog=nic)
    bys = {p["control_number"]: p for p in rs["programs"]}
    sa = rs["set_aside"]
    check("D1" not in bys and rs["gap"] == r["gap"] - 1 and sa["programs"] == 1 and sa["by_letter"] == {"D": 1}
          and sa["members"][0]["control_number"] == "D1" and sa["members"][0]["flags"] == ["coci_only_not_in_catalog"]
          and sa["by_college"] == {"Delta College": 1},
          "letter D leaves the gap, set aside with its flag and college: %r" % (sa,))
    check(bys.get("G1", {}).get("not_in_catalog") == "B" and rs["not_in_catalog_round"]["in_gap"] == {"B": 1}
          and rs["not_in_catalog_round"]["set_aside"] == {"D": 1},
          "letter B stays in the gap with its flag; the round counts each apart")
    check(sa["ruling"] == B.SET_ASIDE_RULING == "r-set-aside-not-in-catalog-ad-sam-2026-12-09" and sa["amends"] == B.NOT_IN_CATALOG_RULING
          and sa["words"] == "set aside, college to confirm" and tuple(sa["letters"]) == B.SET_ASIDE_LETTERS == ("A", "D", "E")
          and sa["duplicate_in_coci"] == 0 and sa["not_in_catalog"] == sa["programs"],
          "the block names Sam's ruling, the one it amends, its words and its letters")
    check(rs["universe"] == rs["passing"] + rs["gap"] + rs["collected_with_gaps"]["programs"] + rs["discontinued"]["programs"]
          + sa["programs"], "universe = passing + gap + collected with gaps + discontinued + set aside")
    check("set aside, college to confirm" in G.render_md(rs, "fixture") and "set_aside" in json.loads(G.dumps(rs)),
          "the files a person reads carry the set-aside")
finally:
    shutil.rmtree(tmp)

# The live read by key (S836n): its own file, run here so the step that names this test runs both.
import subprocess  # noqa: E402
keyset = subprocess.run([sys.executable, os.path.join(os.path.dirname(os.path.abspath(__file__)),
                                                      "harvest_gap_census_keyset_test.py")])
check(keyset.returncode == 0, "tests/harvest_gap_census_keyset_test.py passes")

if failures:
    print("FAIL: harvest gap census (%d of %d)" % (len(failures), checks[0]))
    for f in failures:
        print("  -", f)
    sys.exit(1)
print("%d/%d checks passed: harvest gap census" % (checks[0], checks[0]))
