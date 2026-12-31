#!/usr/bin/env python3
"""The records whose courses the state lists under other codes (S880): their verdicts, the guards behind them, and the bar.

    python3 tests/program_renumbered_courses_test.py

WHY. A record that places none of the courses the state lists for its program scored 10 whatever its page was. For 22
machine-read records on 2026-12-30 that was often wrong: the college had given the same courses new codes.
kb/_program_renumbered_courses.py compares the two lists by title and number, and kb/_program_confidence_bar.py gives the bar
its verdict earns.

THE FAILURE MODES GUARDED.
  1. A record that holds another program's courses gets a verdict. The records PR 5782 and PR 5835 mended or emptied stand in
     the fixture as they were, and none may get one, as they stood or with the codes they share with the state's list left out.
  2. A guard stops working. Each guard is taken out of the source here, and a record it stands for must then get through.
  3. A code or a title in the file is not on the page, or not on the state's list.
  4. The verdict in the file is not the one its evidence gives, or its reason has the direction wrong: "the state's list is
     older" where the state's courses are the later ones (San Joaquin Delta, Victor Valley), or where no source says which are.
  5. A bar outlives its courses: a later read that drops a new code, or that places a listed course, ends the row.
  6. A row that stays low changes a score, or taking the file away leaves a changed score behind.
  7. The pairs differ from the pairs a person's citation already holds (El Camino, S758).
Pure stdlib, no network.
"""
import gzip
import json
import os
import re
import subprocess
import sys
import types

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_confidence_bar as B  # noqa: E402
import _program_renumbered_courses as N  # noqa: E402
import _program_requirements_score as S  # noqa: E402

FAILS = []


def check(ok, words):
    print(("ok   " if ok else "FAIL ") + words)
    if not ok:
        FAILS.append(words)


def read(*path):
    with open(os.path.join(ROOT, *path), encoding="utf-8") as fh:
        return json.load(fh)


FX = read("tests", "fixtures", "renumbered_courses_s880_2026-12-30.json")
FILE = N.rows()
ROWS = {"%s|%s" % (r["slug"], r["cn"]): r for r in FILE["programs"]}
VERDICTS = ("renumbered", "codes_cut", "other_list")


def record(r, cn, codes=None, placed="as it stood"):
    """A filed record from the fixture's short form."""
    f = {"title": r["title"], "award": r["award"], "control_number": cn,
         "record": {"program": {"section_heading": r["heading"]}, "blocks": [{"courses": [{"code": c} for c in (r["codes"] if codes is None else codes)]}]},
         "score": {"coverage": {"placed": r["placed"] if placed == "as it stood" else placed, "listed": r["listed"]}}}
    return dict(f, hand_filed={"confidence": r["hand"]}) if r.get("hand") else f


def verdict(mod, key, row=None, filed=None, twin="its own"):
    row = row or ROWS[key]
    t = row.get("twin")
    twin = (record(FX["records"]["%s|%s" % (row["slug"], t)], t) if t else None) if twin == "its own" else twin
    return mod.judge(filed or record(FX["records"][key], row["cn"]), row, twin)


# 1. The file: every row's verdict is the one its evidence gives, from the record as it stood.
check(len(ROWS) == len(FILE["programs"]) == 22 and set(ROWS) == {k for k in FX["records"] if k in ROWS} and len(FX["records"]) == 23,
      "the file holds the 22 records once each: %d" % len(ROWS))
off = [k for k, r in ROWS.items() if any(verdict(N, k).get(f) != r.get(f) for f in ("verdict", "bar", "flag", "listed", "paired", "pairs", "proof"))]
check(not off, "each row's verdict, bar, flag and pairs are the ones judge() gives from its evidence: %r" % off)
by = {v: sum(1 for r in ROWS.values() if r["verdict"] == v) for v in VERDICTS + ("stays_low",)}
check(by == FILE["by_verdict"] and all(by.values()), "the counts by verdict are the rows': %r" % by)
check(all(r["bar"] == min(round(100 * sum(p["weight"] for p in r["pairs"]) / len(r["state_list"])), N.EARLIER_BAR if r["flag"] == B.CATALOG_CODES_EARLIER else 100)
          and r["paired"] >= len(r["state_list"]) / 2 for r in ROWS.values() if r["pairs"]), "a bar is the pairs' weight over the state's list, and at least half of the list is paired")
check(all(r.get("why", "").endswith(".") for r in ROWS.values()) and not any(k in r for r in ROWS.values() if r["verdict"] == "stays_low" for k in ("bar", "flag", "proof")),
      "every row says why, and a row that stays low carries no bar and no flag")
check(all(("earlier" in r["why"]) == (r["flag"] == B.CATALOG_CODES_EARLIER) for r in ROWS.values() if r["pairs"]), "a row's own words give the direction its flag gives")

# 2. The evidence: the page's codes and titles stand in the lines the reader printed, the state's in its own file.
flat = lambda s: re.sub(r"\s+", " ", str(s).replace("\u200b", "").replace("\xa0", " ")).strip()  # noqa: E731
norm = lambda s: re.sub(r"[^a-z0-9]", "", str(s).lower())  # noqa: E731
missing = []
for k, r in ROWS.items():
    lines = [flat(x) for x in FX["printed"][k]]
    whole = " ".join(re.sub(r"^h1: ", "", x) for x in lines)
    if r["page"].get("heading") and r["page"]["heading"] not in whole:
        missing.append((k, r["page"]["heading"]))
    for c in r["page_courses"]:
        at = [i for i, x in enumerate(lines) if norm(c["code"]) in norm(x)]
        if not any(flat(c["title"]) in " ".join(lines[i:i + 2]) for i in at):
            missing.append((k, c["code"], c["title"]))
check(not missing and sum(len(r["page_courses"]) for r in ROWS.values()) > 150, "every heading, code and title stands in the printed lines: %r" % missing[:4])
want = [((r["cn"].lstrip("0"), s["control_number"]), (s["code"], s["title"])) for r in ROWS.values() for s in r["state_list"]]
cns, got, titles, campus, numbers_of = {k[0] for k, _ in want}, {}, {}, {}, {}
with gzip.open(os.path.join(ROOT, "kb", "reference", "coci_program_course_file.csv.gz"), "rt", encoding="utf-8-sig", newline="") as fh:
    import csv
    for row in csv.DictReader(fh):
        titles.setdefault((row["CollegeCode"], S.norm_code(row["CrsId"])), set()).add(tuple(N.words(row["Title"])))
        numbers_of.setdefault((row["CollegeCode"], S.norm_code(row["CrsId"])), set()).add(row["CourseControlNumber"].strip())
        cn = row["ProgramControlNumber"].strip().lstrip("0")
        if cn in cns:
            campus[cn] = row["CollegeCode"]
            got.setdefault((cn, row["CourseControlNumber"].strip()), set()).add((flat(row["CrsId"]), flat(row["Title"])))
lost = [k for k, v in want if v not in got.get(k, set())]
check(not lost and len(want) >= 100, "every listed code, title and control number is the state's own: %d read, lost %r" % (len(want), lost[:4]))
said = [(k, c["code"], c["state_title"]) for k, r in ROWS.items() for c in r["page_courses"] if c.get("state_title")
        for t in [titles.get((campus[r["cn"].lstrip("0")], S.norm_code(c["code"])))] if t and not any(N.titles_agree(" ".join(x), c["state_title"]) for x in t)]
check(not said, "the title the state gives a printed code is the state's own: %r" % said[:4])
held = [(c["code"], c["control_number"], numbers_of[k]) for r in ROWS.values() for c in r["page_courses"]
        if c.get("control_number") and c["code"] in {p["printed"] for p in r["pairs"]} for k in [(campus[r["cn"].lstrip("0")], S.norm_code(c["code"]))] if k in numbers_of]
check(len(held) >= 15 and all(a in b for _, a, b in held), "the control number that gives a pair its direction is the state's own, where its program file holds the code (%d)" % len(held))
ways = {k: {p["printed_code"] for p in r["pairs"]} for k, r in ROWS.items() if r["verdict"] == "renumbered"}
turned = [k for k, w in ways.items() if w != {N.EARLIER if ROWS[k]["flag"] == B.CATALOG_CODES_EARLIER else N.LATER}]
check(not turned and {k.split("|")[0] for k, w in ways.items() if N.EARLIER in w} == {"san_joaquin_delta", "victor_valley"},
      "every pair of a renumbered record points the way its flag says, and only San Joaquin Delta's and Victor Valley's catalogs print the earlier codes: %r" % turned)
former = {k: [(c["formerly"], c["code"]) for c in r["state_list"] + r["page_courses"] if c.get("formerly")] for k, r in ROWS.items()}
check(all(bool(former[k]) == bool(r.get("former_codes_from")) for k, r in ROWS.items()), "a row that names a former code names its source")
fresno, reedley = (read(*ROWS[k]["former_codes_from"].split("/")) for k in ("fresno_city|30874", "reedley|43050"))
term = {c["code"]: c["term_start"] for c in fresno["rows"]}
check(len(former["fresno_city|30874"]) == 3 and all(term[a][:4] == "2025" and term[b][:4] == "2026" for a, b in former["fresno_city|30874"]),
      "Fresno City's newest syllabi under the listed codes are from 2025, and under the printed codes from 2026")
check(len(former["reedley|43050"]) == 3 and (fresno["slugs"], list(reedley["coverage"]), reedley["status_keep"], reedley["at"][:10]) == ("fresno_city", ["reedley"], "Active", "2026-12-04")
      and all(b in reedley["index"] and a in reedley["missing"] and a not in reedley["index"] for a, b in former["reedley|43050"]),
      "Reedley's curriculum system holds the printed codes as active and none of the listed ones")
check(not [p for r in ROWS.values() for p in r["pairs"] if S.norm_code(p["listed"]) == S.norm_code(p["printed"])], "no pair joins a code to itself")
named = [(k, c) for k, r in ROWS.items() for c in re.findall(r"\b[A-Z]{2,7} ?\d{2,4}[A-C]?\b", r["why"])
         if norm(c) not in norm(" ".join(FX["printed"][k])) + norm(" ".join(s["code"] for s in r["state_list"]))]
check(not named, "every course a reason names is on the page or on the state's list: %r" % named)

# 3. The records that held another program's courses, as they stood before PR 5782 and PR 5835: none gets a verdict.
WRONG = FX["wrong_pages"]
there = [(pr, slug, r["control_number"], r["verdict"], r["before"]["blob"]) for pr, m in ((5782, "reread_20261229_wrong_page_1"), (5835, "reread_20261230_wrong_page_2"))
         for slug, c in read("kb", "program_requirements_college", m + ".json")["colleges"].items() for r in c["records"]
         if r["verdict"] in ("filed", "not_in_catalog") and (r.get("before") or {}).get("blob")]
check(there == [(w["pr"], w["slug"], w["cn"], w["verdict"], w["blob"]) for w in WRONG], "the fixture holds every record the two rounds mended or emptied: %d" % len(WRONG))
check((sum(w["verdict"] == "not_in_catalog" for w in WRONG if w["pr"] == 5835), sum(w["verdict"] == "filed" for w in WRONG if w["pr"] == 5835)) == (58, 11),
      "58 emptied and 11 mended stand in PR 5835")
differ, on_disk = [], 0
for w in WRONG:
    ran = subprocess.run(["git", "-C", ROOT, "cat-file", "blob", w["blob"]], capture_output=True)      # a shallow clone may not hold it
    if ran.returncode == 0:
        on_disk += 1
        f = json.loads(ran.stdout)
        c = (f.get("score") or {}).get("coverage") or {}
        if ((f["record"] or {}).get("program") or {}).get("section_heading") != w["heading"] or N.codes_of(f) != {S.norm_code(p[0]) for p in w["page"]} \
                or (c.get("placed"), c.get("listed")) != (w["placed"], w["listed"]) or (f["title"], f["award"]) != (w["title"], w["award"]):
            differ.append((w["slug"], w["cn"]))
check(not differ, "each is its earlier file, read again where the clone holds it (%d of %d): %r" % (on_disk, len(WRONG), differ[:3]))


def through(mod, share):
    """The wrong records mod gives a verdict. share False: the codes they share with the state's list are left out, so each
    places none of its list, as the 22 do. Every printed course has the later number here, so the direction stops none."""
    out = []
    for w in WRONG:
        state = [{"code": c, "title": t, "units": u, "control_number": "CCC1"} for c, t, u in w["state"]]
        listed = {S.norm_code(s["code"]) for s in state}
        page = [{"code": c, "title": t, "credit": cr, "control_number": "CCC2"} for c, t, cr in w["page"] if share or S.norm_code(c) not in listed]
        f = record(dict(w, codes=[c["code"] for c in page], listed=w["listed"] if share else len(state)), w["cn"], placed="as it stood" if share else 0)
        if mod.judge(f, {"state_list": state, "page_courses": page})["verdict"] != "stays_low":
            out.append("%s %s" % (w["slug"], w["cn"]))
    return out


check(sum(bool(w["page"]) for w in WRONG) > 60 and not through(N, True), "no wrong record gets a verdict as it stood: %r" % through(N, True))
check(not through(N, False), "and none does with the codes it shares with the state's list left out: %r" % through(N, False))


# 4. Each guard taken out of the source: the record it stands for gets through.
def without(guard, put=""):
    with open(N.__file__, encoding="utf-8") as fh:
        src = fh.read()
    assert src.count(guard) == 1, (src.count(guard), guard)
    mod = types.ModuleType("without")
    mod.__file__ = N.__file__
    exec(compile(src.replace(guard, put), N.__file__, "exec"), mod.__dict__)  # noqa: S102
    return mod


check(through(without("not S.places_none(filed.get(\"score\")) or "), True), "without 'places none of the list' a wrong record gets a verdict")
check(through(without(" or not own_heading(filed, row.get(\"page\"))"), False), "without 'its heading is the program's title' a wrong record gets a verdict")
bare = record(dict(FX["records"]["fresno_city|41110"], heading="Competencies for Today's Evolving Workplace, Certificate"), "41110")      # its former name left out
check(verdict(N, "fresno_city|41110", filed=bare)["verdict"] == "stays_low"
      and verdict(without("bool(float(old[\"units\"])) != bool(new[\"credit\"])", "False"), "fresno_city|41110", filed=bare)["verdict"] == "renumbered",
      "without the credit guard Fresno City's BA 10 and BA 33 pass for the noncredit BA 310 and BA 333")
check(verdict(without("not titles_agree(new[\"state_title\"], new.get(\"title\"))", "False"), "san_diego_of_continuing_education|40532")["verdict"] == "renumbered",
      "without the state's own title San Diego's ESLA 428A and 428B pass for ESLA 427A and 427B")
own = {"title": "Drafting", "award": "Certificate of Achievement", "heading": "Drafting, Certificate of Achievement", "placed": 0, "listed": 4}
course = lambda code, title, at: {"code": code, "title": title, "units": 3.0, "credit": True, "control_number": at}  # noqa: E731
numbers = {"state_list": [course("ART %d" % n, t, "CCC1") for n, t in ((101, "Drawing"), (102, "Color"), (103, "Clay"), (104, "Print"))],
           "page_courses": [course("MUS %d" % n, t, "CCC2") for n, t in ((101, "Harmony"), (102, "Chorus"), (103, "Piano"), (104, "Voice"))]}
one = dict(numbers, page_courses=[course("DRAW 9", "Drawing", "CCC2")] + numbers["page_courses"][:1])
f_numbers, f_one = (record(dict(own, codes=[c["code"] for c in r["page_courses"]]), "00001") for r in (numbers, one))
check(N.judge(f_numbers, numbers)["verdict"] == "stays_low" and without("not any(r < 4 for r, *_ in found)", "False").judge(f_numbers, numbers)["verdict"] == "renumbered",
      "four equal numbers and no equal title earn nothing (invented courses)")
check(N.judge(f_one, one)["verdict"] == "stays_low" and without("len(found) >= HALF * len(state)", "found").judge(f_one, one)["verdict"] == "renumbered",
      "one course of four found again earns nothing (invented courses)")
r_la, r_mc, r_tw = FX["records"]["los_angeles_mission|41447"], FX["records"]["miracosta|22006"], FX["records"]["miracosta|15183"]
check(verdict(N, "los_angeles_mission|41447", filed=record(dict(r_la, heading=r_la["heading"].replace("41447", "41446")), "41447"))["verdict"] == "stays_low",
      "Los Angeles Mission's page counts as the program's own because its heading prints this program's number, 41447")
check([verdict(N, "miracosta|22006", twin=t)["verdict"] for t in (None, record(dict(r_tw, hand=None), "15183"), record(dict(r_tw, hand=B.READER_LINE - 1), "15183"),
                                                                 record(dict(r_tw, codes=r_tw["codes"][1:]), "15183"), record(dict(r_tw, title="Master Teacher"), "15183"))] == ["stays_low"] * 5,
      "MiraCosta's counts as the program's own because a reader took the same section, with the same courses, for the A.A. degree of the same name")
delta = ROWS["san_joaquin_delta|10257"]
blank = json.loads(json.dumps(delta))
for c in blank["page_courses"]:
    c.pop("control_number", None)
check((delta["flag"], delta["bar"]) == (B.CATALOG_CODES_EARLIER, B.READER_LINE) and verdict(N, "san_joaquin_delta|10257", row=blank)["verdict"] == "stays_low"
      and verdict(without("elif LATER in ways:", "elif True:"), "san_joaquin_delta|10257", row=blank)["flag"] == B.STATE_LIST_OLDER,
      "San Joaquin Delta's reason and its 80 rest on the control numbers: a record whose direction no source gives earns no verdict")
check([N.printed_code({"code": "AVA0151", "control_number": "CCC2", "formerly": f}, {"code": "AVA 51", "control_number": n}) for f, n in (("AVA-51", None), (None, "CCC1"), (None, "CCC3"), (None, "CCC2"), (None, None))]
      == [N.EARLIER, N.EARLIER, N.LATER, N.ONE_NUMBER, N.UNLISTED], "a former code settles the direction, then the control numbers")
check(all(N.titles_agree(a, b) is None for a, b in (("Airframe 1", "Airframe 2"), ("Pharmacology II", "Pharmacology"), ("Introduction to Business", "Introduction"),
                                                     ("Accounting", "Marketing"), ("", ""), ("Interpreting In Health Care I", "Interpreting in Health Care II")))
      and N.titles_agree("Business Mangagement", "Business Management") == "same" and N.titles_agree("Psychiatric Nursing", "Psychiatric Nursing I") == "contained",
      "titles agree by their words and their numerals, never by a word like Introduction alone")

# 5. The bar. Rows whose record a later read has replaced are left out here: moved() ends those rows itself (below).
def scored(key, filed=None):
    row = ROWS[key]
    filed = filed or N.filed_record(row["slug"], row["cn"])
    srcs = read("kb", "program_requirements_college", row["slug"], "sources.json")
    src = {str(e.get("control_number")): e for e in srcs if isinstance(e, dict)}.get(row["cn"])
    a = B.assess(filed, src, holders=B.url_holders(srcs), college=row["slug"])
    return a[B.BAR]["value"], [f["code"] for f in a[B.FLAGS]], a


def gone(node, code):
    """The record with one course left out, an alternative of another course included."""
    if isinstance(node, dict):
        return {k: gone(v, code) for k, v in node.items()}
    if isinstance(node, list):
        return [gone(v, code) for v in node if not (isinstance(v, dict) and S.norm_code(v.get("code") or "") == code)]
    return node


stands = [k for k, r in ROWS.items() if str((N.filed_record(r["slug"], r["cn"]) or {}).get("extracted_run")) == str(r["page"]["record_run"])]
print("     %d of the 22 records are still the read the file compares" % len(stands))
now = {k: scored(k) for k in stands}
kept, B._MOVED_CACHE[B.RENUMBERED_ROUND] = B.moved_rows(), {}
was = {k: scored(k) for k in stands}
B._MOVED_CACHE[B.RENUMBERED_ROUND] = kept
check(all(v[0] <= B.PLACES_NONE_LIST and "places_none_of_list" in v[1] for v in was.values()), "without the file each scores 10 or less, as before: %r" % {k: v[0] for k, v in was.items() if v[0] > 10})
match = lambda v: v[2][B.BAR]["factors"].get("course_list_match")  # noqa: E731
bad = [(k, now[k][0], ROWS[k]["bar"], now[k][1]) for k in stands if ROWS[k]["verdict"] in VERDICTS
       and (match(now[k]) != ROWS[k]["bar"] or now[k][0] < 75 or ROWS[k]["flag"] not in now[k][1]
            or set(now[k][1]) & {"places_none_of_list", "label_not_title_award", "heading_not_title", "low_page_coverage"})]
check(not bad, "with it each of the others is matched at its row's bar, scores 75 or more and says why: %r" % bad[:3])
check(all(now[k][2] == was[k][2] for k in stands if ROWS[k]["verdict"] == "stays_low"), "a row that stays low changes nothing")
partial = {k: ("list_incomplete" in now[k][1], "course_added" in now[k][1]) for k in stands if ROWS[k]["paired"]}
check(all(v[0] == (ROWS[k]["paired"] < ROWS[k]["listed"]) for k, v in partial.items()), "a list with a course not found again says how many it prints: %r" % partial)
words = {f["code"]: f["words"] for k in stands for f in now[k][2][B.FLAGS]}
check(B.FLAG_WORDS[B.STATE_LIST_OLDER] == "The state's list is older than the catalog: these courses carry new codes."
      and all(words[c] == B.FLAG_WORDS[c] for c in (B.STATE_LIST_OLDER, B.CATALOG_CODES_EARLIER, B.STATE_CODES_CUT, B.OTHER_COURSES) if c in words), "each reason stands in plain words on the record")

# 6. A row ends with the courses it rests on.
done = [k for k in stands if ROWS[k]["verdict"] in VERDICTS]
for k in done[:1] + [x for x in ("los_angeles_mission|41447",) if x in done]:
    row, f = ROWS[k], N.filed_record(ROWS[k]["slug"], ROWS[k]["cn"])
    first = S.norm_code((row["pairs"][0]["printed"] if row["pairs"] else row["page_courses"][0]["code"]))
    cut = gone(f, first)
    placed = json.loads(json.dumps(f))
    placed["score"]["coverage"]["placed"] = 1
    check(B.moved(row["slug"], f) and B.moved(row["slug"], cut) is None and B.moved(row["slug"], placed) is None and B.moved("another_college", f) is None and B.moved(None, f) is None,
          "%s: the row ends when a new code leaves the record, when a listed course is placed, and holds for its own college only" % k)
    check(scored(k, cut)[0] <= B.PLACES_NONE_LIST, "%s: and the score is 10 again" % k)
if done:
    k = done[0]
    f = json.loads(json.dumps(N.filed_record(ROWS[k]["slug"], ROWS[k]["cn"])))
    f["score"]["invented"] = {"pass": False, "codes": [S.norm_code(p["printed"]) for p in ROWS[k]["pairs"]] + ["NEW%d" % i for i in range(9)], "flagged": ["NEW0"]}
    v, codes, _ = scored(k, f)
    n = ROWS[k]["paired"]
    check(v == min(ROWS[k]["bar"], round(100 * n / (n + 8))) and "course_added" in codes, "a course on neither list still lowers the score, the renumbered ones do not: %s" % v)
    f = json.loads(json.dumps(N.filed_record(ROWS[k]["slug"], ROWS[k]["cn"])))
    f["record"]["program"]["section_heading"] = "Zookeeping Certificate of Achievement"
    srcs = read("kb", "program_requirements_college", ROWS[k]["slug"], "sources.json") + [{"control_number": "99999", "title": "Zookeeping", "award": "Certificate of Achievement"}]
    a = B.assess(f, None, holders=B.url_holders(srcs), college=ROWS[k]["slug"])
    check(a[B.BAR]["value"] <= B.LABEL_MISS, "a heading that names another program still holds the score down: %s" % a[B.BAR]["value"])

# 7. El Camino's pairs are the ones cited in S758 (kb/program_requirements_reconcile.json, course_renumbers).
cited = read("kb", "program_requirements_reconcile.json")["colleges"]["El Camino College"]["course_renumbers"]
cited = {S.norm_code(a): S.norm_code(b) for a, b in cited.items()}
ours = {S.norm_code(p["printed"]): S.norm_code(p["listed"]) for k, r in ROWS.items() if k.startswith("el_camino|") for p in r["pairs"]}
check(len(ours) >= 10 and all(cited.get(a) == b for a, b in ours.items()), "El Camino's pairs are the cited ones: %r" % {a: (b, cited.get(a)) for a, b in ours.items() if cited.get(a) != b})

print("\n%d failed" % len(FAILS) if FAILS else "\nall passed")
sys.exit(1 if FAILS else 0)
