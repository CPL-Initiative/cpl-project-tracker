#!/usr/bin/env python3
"""The missing-records round (S880): City College of San Francisco's 92 and Skyline's 50 active programs with no record.

Sam, 2026-12-26: "I would like to make another run at the missing pieces of our college collections next." Each of the
142 has one verdict from its college's 2026-27 catalog (kb/reference/programs/catalog_check_round_s880_2026-12-28.json),
and the eight the catalog prints have a record ready to load (kb/program_requirements_college/
hand_filed_20261228_missing.json).

WHAT GOES RED HERE.
  1. a verdict that loses its evidence, date, reader, catalog year, page or run, or takes a letter its answer does not
     carry; a program named twice; a count that is not its rows' (problems(), which is also run on spoiled copies)
  2. a letter or verdict the bar does not read, or an earlier round's that outlives this read
  3. a program the census counts twice or not at all, a printed one it sets aside, an empty page it counts as collected
  4. a program whose own page is pinned, at any college, that a round sets aside: how three printed San Francisco
     programs came to be called not in the catalog
  5. a record of the batch that does not post, or one the display build leaves out

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import collections
import copy
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _harvest_gap_census as G  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _program_requirements_college as C  # noqa: E402
import _program_requirements_hand_filed as HF  # noqa: E402
import _program_requirements_reconcile as R  # noqa: E402

FAILS, N = [], [0]


def check(ok, what):
    N[0] += 1
    print(("ok    " if ok else "FAIL  ") + what)
    if not ok:
        FAILS.append(what)


COLLEGE_DIR = os.path.join("kb", "program_requirements_college")
DAY = re.compile(r"^20\d\d-\d\d-\d\d$")
SOURCE = {   # what a verdict at each college rests on, in the words its evidence must carry
    "city_of_san_francisco": re.compile(r"\b[Pp]p?\.\d"),
    "skyline": re.compile(r"list of 111 programs|comparison of catalog years|under another title"),
}
OWN = G.college_named_gaps()   # {(college, control number): reason} from each college's own gap file


def record_on_file(slug, cn):
    path = os.path.join(COLLEGE_DIR, slug, "records", "%s.json" % cn)
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as fh:
        filed = json.load(fh)
    return filed if filed.get("record") else None


def totals(rows):
    count = collections.Counter
    return {"programs": len(rows), "answers": dict(sorted(count(r.get("answer") for r in rows).items(), key=str)),
            "verdicts": dict(sorted(count(r.get("verdict") for r in rows).items(), key=str)),
            "letters": dict(sorted(count(r.get("recommendation") or "none" for r in rows).items())),
            "records_filed": sum(1 for r in rows if r.get("record")),
            "held_by_ruling": sum(1 for r in rows if r.get("held")),
            "found_page_empty": sum(1 for r in rows if r.get("found_page_empty"))}


def problems(d):
    """Every way the round's file could stop being able to answer for its counts."""
    out, rows = [], d.get("programs") or []
    for key, n in collections.Counter((r.get("slug"), r.get("cn")) for r in rows).items():
        if n > 1:
            out.append("%s %s is named %d times" % (key + (n,)))
    for r in rows:
        who, say = "%s %s" % (r.get("slug"), r.get("cn")), out.append
        ev = r.get("evidence") or ""
        if r.get("college") not in d["colleges"] or d["colleges"][r["college"]]["slug"] != r.get("slug"):
            say("%s: its college is not one of the round's" % who)
        if len(ev) < 60 or not SOURCE.get(r.get("slug"), re.compile("$^")).search(ev):
            say("%s: no evidence that names the pages or the list read" % who)
        if not DAY.match(r.get("read_on") or ""):
            say("%s: no date" % who)
        if not r.get("reader") or "@" in r["reader"]:
            say("%s: no reader" % who)
        if r.get("catalog_year") != "2026-2027":
            say("%s: no catalog year" % who)
        if not str(r.get("url") or "").startswith("https://"):
            say("%s: no address" % who)
        if not set(re.findall(r"\d+", r.get("run") or "")) & {x["run"] for x in d["reads"]}:
            say("%s: no page read behind it" % who)
        conf = r.get("confidence")
        if not isinstance(conf, int) or not 0 <= conf <= 100:
            say("%s: no 0-100 confidence" % who)
        if r.get("holder"):
            say("%s: a holder would count it as listed twice; a (b) names printed_under" % who)
        answer, verdict, letter = r.get("answer"), r.get("verdict"), r.get("recommendation")
        if answer not in d["answers"]:
            say("%s: its answer is not one of a, b, c, d" % who)
        # one program, one label: a gap the college's own file names is counted there and carries no letter here
        own = OWN.get((r.get("college"), r.get("cn")))
        if (r.get("counted_by") or {}).get("reason") != own:
            say("%s: its college's own gap file says %r, and counted_by says %r" % (who, own, r.get("counted_by")))
        # the letter and the flag its verdict carries
        want = (None, B.RETIRED_CAL_GETC, 0) if verdict == "RETIRED" else (None, None, None)
        if verdict == "CLOSE":
            want = ("R", B.CLOSE_MATCH, r.get("bar") if (r.get("bar") or 99) <= 40 else 40)
        elif verdict == "NOT LISTED" and not own:
            want = (letter if letter in B.SET_ASIDE_LETTERS else "D",) + B.NOT_IN_CATALOG.get(letter, (None, None))
        if (letter, r.get("flag"), r.get("bar")) != want:
            say("%s: %s carries letter, flag and bar %r" % (who, verdict, (letter, r.get("flag"), r.get("bar"))))
        # what each answer has to name
        rec, held, under = r.get("record"), r.get("held"), r.get("printed_under")
        if answer == "a":
            if verdict not in ("EXACT", "CLOSE") or bool(rec) == bool(held):
                say("%s: a printed program has a record on file or a ruling that holds it" % who)
            if rec and ((record_on_file(r["slug"], r["cn"]) or {}).get("hand_filed") or {}).get("batch") != rec["batch"]:
                say("%s: its record is not on file" % who)
            if held and not (held.get("ruling") and held.get("hunt_row")):
                say("%s: a hold names its ruling and its tracked row" % who)
        elif rec or held:
            say("%s: only a printed program has a record or a hold" % who)
        if answer == "b":
            if not under or any(u["cn"] == r["cn"] or not record_on_file(r["slug"], u["cn"]) for u in under):
                say("%s: printed_under names no other program with a record here" % who)
        elif under:
            say("%s: only a (b) names printed_under" % who)
        if answer == "c" and verdict == "NOT LISTED" and "'%s'" % " ".join(r["title"].split()) not in ev:
            say("%s: its evidence does not name the title it looked for" % who)
        if answer == "d" and not r.get("why"):
            say("%s: it does not say why the catalog could not be read" % who)
        for x in r.get("pages") or []:
            if isinstance(x, dict) and not (x.get("url") and x.get("status")):
                say("%s: a page with no address or status" % who)
        if r.get("found_page_empty") and "empty page" not in ev and "is empty" not in ev:
            say("%s: found_page_empty with no word of the empty page" % who)
    want = dict(totals(rows), colleges={c: totals([r for r in rows if r.get("college") == c]) for c in d["colleges"]})
    if d.get("totals") != want:
        out.append("the totals are not the rows' own: %r" % (want,))
    return out


# ── 1. the file, and that each guard can fail ──
with open(B.MISSING_RECORDS_ROUND, encoding="utf-8") as fh:
    D = json.load(fh)
P = {(r["slug"], r["cn"]): r for r in D["programs"]}
bad = problems(D)
check(not bad, "every verdict keeps its evidence, date, reader, year, page and run: %r" % bad[:3])
check(len(P) == len(D["programs"]) == 142 and D["totals"]["answers"] == {"a": 10, "b": 3, "c": 129}
      and {c: v["programs"] for c, v in D["totals"]["colleges"].items()}
      == {"City College of San Francisco": 92, "Skyline College": 50},
      "142 programs, each once: San Francisco 92 and Skyline 50; 10 printed, 3 printed under another number, 129 not")
check(all(C.slug_of(r["college"]) == r["slug"] for r in D["programs"]), "each college's slug is the harvest's own")


def spoiled(what, says, change):
    """The guard answers a spoiled copy with the sentence that names what was lost, not with any other complaint."""
    copy_ = copy.deepcopy(D)
    change(copy_["programs"])
    check(any(says in x for x in problems(copy_)), "red on %s" % what)


def pick(rows, **want):
    """The first row whose fields hold what is asked; True asks for any value."""
    return next(r for r in rows if all(r.get(k) and (v is True or r[k] == v) for k, v in want.items()))


LETTER_D = dict(recommendation="D", flag=B.NOT_IN_CATALOG["D"][0], bar=B.NOT_IN_CATALOG["D"][1])
for field, says in (("evidence", "no evidence"), ("read_on", "no date"), ("reader", "no reader"), ("run", "no page read"),
                    ("catalog_year", "no catalog year"), ("url", "no address"), ("confidence", "no 0-100 confidence")):
    spoiled("a verdict that loses its %s" % field, says, lambda rows, f=field: pick(rows, answer="c").pop(f))
spoiled("evidence that names no page", "no evidence", lambda rows: rows[0].update(evidence="It is not printed there. " * 4))
spoiled("evidence for another title", "does not name the title",
        lambda rows: pick(rows, answer="c", verdict="NOT LISTED").update(title="Another Program"))
spoiled("a program named twice", "is named 2 times", lambda rows: rows.append(dict(rows[0])))
spoiled("a program that drops out of the counts", "not the rows' own", lambda rows: rows.pop())
spoiled("a (b) whose other number holds no record", "names no other program",
        lambda rows: pick(rows, answer="b")["printed_under"][0].update(cn="99999"))
for field in ("record", "held"):
    spoiled("a printed program that loses its %s" % field, "a record on file or a ruling",
            lambda rows, f=field: pick(rows, **{f: True}).pop(f))
spoiled("a printed program called not in the catalog", "EXACT carries letter",
        lambda rows: pick(rows, verdict="EXACT").update(LETTER_D))
spoiled("a second label on a program its college's own gap file counts", "NOT LISTED carries letter",
        lambda rows: pick(rows, counted_by=True).update(LETTER_D))

# ── 2. the bar reads it first ──
from_here = B.NOT_IN_CATALOG_ROUNDS[B.NOT_IN_CATALOG_ROUNDS.index(B.MISSING_RECORDS_ROUND):]   # a newer round may precede
nic, checks_ = B.not_in_catalog_round(from_here), B.catalog_checks()
older = B.not_in_catalog_round(from_here[1:], prints=None)
check(set(from_here[1:]) >= {B.INVENTORY_ONLY_ROUND, B.CALBRIGHT_ROUND, B.NOT_IN_CATALOG_ROUND, B.CATALOG_CHECK_ROUND,
                             B.ITEM1_ROUND_B}
      and all((nic.get(k) or {}).get("recommendation") == r["recommendation"] for k, r in P.items()),
      "each program carries this round's letter, or none, over every earlier round's")
printed = [k for k, r in P.items() if r["answer"] == "a"]
check(all((nic.get(k) or {}).get("recommendation") not in B.SET_ASIDE_LETTERS for k in printed)
      and [k[1] for k in printed if k in older] == ["31602", "36964", "42318", "07692", "22988", "31587"],
      "no printed program is set aside, and six of the ten were until this read")
check(all((checks_.get(k) or {}).get("verdict") == (r["verdict"] if r["verdict"] != "NOT LISTED" else None)
          and (checks_.get(k) or {}).get("round") != "item1" for k, r in P.items()),
      "an earlier candidate page gives way to this read, and leaves with a program the catalog does not list")
check(all(bool((nic.get(k) or {}).get("found_page_empty")) == bool(r.get("found_page_empty"))
          for k, r in P.items() if r["recommendation"]), "the empty pages reach the census with their letter")

# ── 3. the census counts each once ──
cols = {s: G.read_college_dir(os.path.join(COLLEGE_DIR, s)) for s in ("city_of_san_francisco", "skyline")}
universe = [{"college": r["college"], "control_number": r["cn"], "title": r["title"]} for r in D["programs"]]


def census(records):
    c = G.census(universe, cols, records, {}, parked={}, college_named=OWN, not_in_catalog=nic)
    seen = collections.defaultdict(list)
    for where, members in (("gap", c["programs"]), ("collected", c["collected_with_gaps"]["members"]),
                           ("set aside", c["set_aside"]["members"])):
        for m in members:
            seen[(C.slug_of(m["college"]), m["control_number"])].append((where, m))
    return c, seen


c0, seen = census({})
check(set(seen) == set(P) and all(len(v) == 1 for v in seen.values()) and c0["universe"] == 142
      and c0["gap"] + c0["collected_with_gaps"]["programs"] + c0["set_aside"]["programs"] == 142 and not c0["passing"],
      "the census lands each of the 142 in one place, once")
place = {k: v[0][0] for k, v in seen.items() if v}
member = {k: v[0][1] for k, v in seen.items() if v}
check(all(place[k] == "set aside" for k, r in P.items() if r["recommendation"] in B.SET_ASIDE_LETTERS)
      and [k for k in P if member[k].get("college_named")] == [k for k, r in P.items() if r.get("counted_by")]
      == [("skyline", "32964")],
      "a program not in the current catalog is set aside; the one Skyline's own gap file names is counted by that file")
everywhere = B.not_in_catalog_round()
two = [k for k in ((C.slug_of(c), cn) for c, cn in OWN) if k in everywhere]
check(OWN and not two,
      "statewide, no program a college's own gap file names is in a not-in-catalog round too (%d named): %r"
      % (len(OWN), two[:5]))
check(all(place[k] == "gap" and (member[k]["cause"] == "not_loaded") == bool(P[k].get("record")) for k in printed),
      "a printed program waits in the gap: eight to load, two under Sam's ruling")
check(all(place[k] == "collected" and member[k]["bar"] == 0 and B.RETIRED_CAL_GETC in member[k]["flags"]
          for k, r in P.items() if r["verdict"] == "RETIRED"), "a certificate retired for Cal-GETC scores 0 and says so")
check(not [k for k in P if member[k].get("named_gap") == G.NCL_PAGE_FOUND],
      "no empty page is counted as a page that prints the program (%d answer with no course)"
      % D["totals"]["found_page_empty"])
# One made-up program whose title lookup found a page: the letter decides only where the page was read and is empty.
page = {"control_number": "00001", "method": "no_closed_list",
        "catalog_lookup": {"result": "found", "page": {"url": "https://catalog.example.edu/old-program/"}}}
made = dict(cols["skyline"], methods={"00001": "no_closed_list"}, sources={"00001": page}, records={}, filed={})
where = {}
for empty in (True, False):
    entry = dict(nic[next(k for k, v in nic.items() if v["recommendation"] == "D")], found_page_empty=empty)
    c = G.census([{"college": "Skyline College", "control_number": "00001", "title": "Old Program"}], {"skyline": made},
                 {}, {}, parked={}, college_named={}, not_in_catalog={("skyline", "00001"): entry})
    where[empty] = (c["set_aside"]["programs"], c["named_gaps"][G.NCL_PAGE_FOUND]["programs"])
check(where == {True: (1, 0), False: (0, 1)},
      "a found page keeps a program out of the letters until a read finds it empty: %r" % where)

# ── 4. a program whose page is pinned is never called not in the catalog ──
pinned = [(C.slug_of(college), str(cn)) for college, e in R.load_steps().items() if isinstance(e, dict)
          for kind in ("pdf_pages", "site_pages") for cn in e.get(kind) or {}]
wrong = [k for k in pinned if k in everywhere]
check(pinned and not wrong,
      "no pinned program is in a not-in-catalog round, statewide (%d pins); one that is belongs in %s: %r"
      % (len(pinned), os.path.relpath(B.CATALOG_PRINTS, ROOT), wrong[:5]))

# ── 5. the batch posts ──
path = HF.manifest_path(HF.MISSING)
with open(path, encoding="utf-8") as fh:
    M = json.load(fh)
batch = {(s, r["control_number"]): r for s, c in M["colleges"].items() for r in c["records"]}
check(not HF.check(path) and set(batch) == {k for k, r in P.items() if r.get("record")} and len(batch) == M["records"] == 8,
      "the batch is the eight printed programs, and every record matches its manifest")
check(all(P[k]["record"]["confidence"] == r["confidence"] for k, r in batch.items())
      and all(r["public"] == (r["confidence"] >= HF.PUBLIC_AT) for r in batch.values())
      and M["public"] == sum(1 for r in batch.values() if r["public"]) == 4,
      "each verdict names its record's confidence; four are public, at %d or more" % HF.PUBLIC_AT)
posted = {}
for slug, col in M["colleges"].items():
    rows, skipped = C.load_rows(col["college"])
    ours = [x for x in rows if (slug, x["control_number"]) in batch]
    check(sorted(x["control_number"] for x in ours) == sorted(r["control_number"] for r in col["records"])
          and not [s for s in skipped if (slug, s["control_number"]) in batch],
          "%s: each record of the batch posts once, none skipped" % slug)
    posted.update({(slug, x["control_number"]): x["checks"] for x in ours})
check(all(posted[k]["hand_filed"] == {"batch": HF.MISSING, "confidence": r["confidence"], "public": r["public"]}
          for k, r in batch.items()),
      "the batch, the confidence and the public mark go with each row, so one filter undoes it")
codes = {k: [f["code"] for f in v[B.FLAGS]] for k, v in posted.items()}
check(all((B.CLOSE_MATCH in codes[k]) == (P[k]["verdict"] == "CLOSE") and B.ITEM1_UNCERTAIN not in codes[k] for k in batch),
      "a match under a new title posts flagged close match, verify; a program read under its own title posts without doubt")
import _build_roep_display as SHOW  # noqa: E402
work = {k: (path, filed) for k, path, filed, _ in SHOW.college_records(set())}
bars = {k: SHOW.bar_of_filed(*work["%s_%s" % k]) for k in batch if "%s_%s" % k in work}
check(set(bars) == set(batch) and all(bars[k][B.BAR]["value"] == r["confidence"] for k, r in batch.items())
      and all((B.READER_LOW in [f["code"] for f in bars[k][B.FLAGS]]) != r["public"] for k, r in batch.items()),
      "all eight show with their reader's confidence, the four under %d flagged" % HF.PUBLIC_AT)
c1, after = census({k[1]: {"checks": v} for k, v in posted.items()})
check(c1["gap"] == c0["gap"] - 8 and not [k for k in batch if [w for w, _ in after.get(k) or [] if w != "collected"]],
      "once loaded, the eight leave the gap and nothing else moves")

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
