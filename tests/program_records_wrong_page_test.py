#!/usr/bin/env python3
"""The 59 program records that looked wrong, read again from what their catalogs print (S880).

kb/_program_records_read_again.py filed a new record in place of 48 of them, batch reread_20261229_wrong_page_1. Its manifest
gives each of the 59 one verdict: 11 are right as they stand, 12 hold their own courses in place of another program's, 10 have
their broken letters mended, and 26 are of programs their college's 2026-27 catalog does not print. This file reads the printed
lines again (tests/fixtures/program_records_wrong_page_pages.json), with a reader of its own.

  1. each of the 22 mended records holds the courses its section prints, all of them and in the order they print, each with a
     figure of units that prints beside it, and its printed total, lists, outcomes and careers. A copy with one word or figure
     changed goes red.
  2. each of the 26 emptied records holds no course and no outcome, names the college's own list, and shows the one finding of
     the round that found the program absent. No name on the list is the program's, and every phrase the evidence quotes prints.
  3. each of the 11 that stay is untouched, and the words that say why it is right print.
  4. the re-read line of each college posts its new records and nothing else, and nothing an earlier record held is lost.
  5. the readers follow: the gap census, the pathways index and the outcomes rounds. The filing refuses to empty a record for a
     program no round found absent.

    python3 tests/program_records_wrong_page_test.py
"""
import collections
import contextlib
import copy
import io
import json
import os
import re
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missing_records_common import FAILS, LIVE, N, R, ROOT, S, check, read  # noqa: E402
import _course_outcomes_headings as LETTERS  # noqa: E402
import _build_pathways_index as INDEX  # noqa: E402
import _harvest_gap_census as G  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _program_outcomes_add as O  # noqa: E402
import _program_records_read_again as RA  # noqa: E402
import _program_requirements_college as C  # noqa: E402

MANIFEST = os.path.join(RA.COLLEGE_DIR, "%s.json" % RA.WRONG_PAGE)
# A printed course code: a subject of two letters or more, then a number. The words that stand before a number and are no
# subject are left out: or, and, a Roman numeral that ends a title, a section's own labels.
CODE = re.compile(r"(?<![A-Za-z0-9])(?:(?:OR|AND|UNITS|FORMERLY) )?(?!(?:OR|AND|UNITS|FORMERLY|II|III|IV|PLUS|REQUIRED|PSLO|AREA|SQL) ?\d)"
                  r"([A-Z][A-Z&]{1,7}(?: [A-Z]{2,4})?)[ -]?(C?\d{1,4}(?:\.\d{1,3})?[A-Z]{0,3})(?![A-Za-z0-9.]*[A-Za-z0-9])")
FIGURE = re.compile(r"(?<![\w.])\d+(?:\.\d+)?(?!\w)")
# Codes a section prints that are no row of the program's own lists.
ASIDE = {
    "31052": {"SB1440"},                                     # the law the transfer degree rests on
    "04688": {"NURSE307", "ENGWR488"},                       # the generic program's course, and a choice inside the rules
    "42269": {"NRM15", "NRM2.1", "NRM2.2", "NRM1"},          # the examples of the college's general education rule
    # The older codes of a renumbered course, a policy's number and the areas of the general education pattern.
    "32832": {"AP4100", "ART101", "ARTHIST110", "ART102", "ARTHIST120", "GETCAREA3A", "GETCAREA3B", "GETCAREA4"},
}
OPENS = {"37285": "ECE 300 Introduction"}                    # its first paragraph names two courses before the list starts
FOOTNOTE = {("04688", "BIOL430"): "51"}                      # "BIOL 430 Anatomy and Physiology 51": 5 units, note 1
NAMED_HERE = {"los_angeles_city": "32832"}                   # a live record, and no file of it before this batch


def squeeze(code):
    return re.sub(r"[^A-Z0-9.]", "", code.upper())


def words(text):
    """A text without what a line break or a font changes: spaces, a hyphen, a joined fi, a broken letter."""
    return re.sub(r"[\s-]+", "", LETTERS.letters_mended(text).replace("\u00a0", " ").replace("\ufb01", "fi").replace("\u00ad", "")).casefold()


def rows_of(record):
    """[(list, code, units, units_max)], alternatives after the course they stand for."""
    return [(b["name"], squeeze(c["code"]), c.get("units"), c.get("units_max")) for b in record["blocks"]
            for x in b["courses"] for c in [x] + x["alternatives"]]


def problems(cn, record, lines):
    """What a record holds that its section does not print, and the courses it prints that the record lacks."""
    out, rows, printed = [], rows_of(record), " ".join(lines)
    text = printed[printed.index(OPENS[cn]):] if cn in OPENS else printed
    mine = list(dict.fromkeys(code for _, code, _, _ in rows))
    hits = [(squeeze(m.group(1) + m.group(2)), m.end(), m.start()) for m in CODE.finditer(text)]
    seen = list(dict.fromkeys(code for code, _, _ in hits if code not in ASIDE.get(cn, ())))
    if [c for c in seen if c in mine] != mine:
        out.append("the courses print in another order, or one does not print: %r" % [c for c in mine if c not in seen][:3])
    out += ["%s prints and the record lacks it" % c for c in seen if c not in mine]
    own = [h for h in hits if h[0] in mine]
    beside = collections.defaultdict(set)
    for i, (code, end, _) in enumerate(own):
        beside[code] |= {float(x) for x in FIGURE.findall(text[end:own[i + 1][2] if i + 1 < len(own) else len(text)])}
    for b in record["blocks"]:                              # a row prints one figure, after the last of the courses it offers
        for c in b["courses"]:
            beside[squeeze(c["code"])] |= {x for a in c["alternatives"] for x in beside[squeeze(a["code"])]}
    for (n, code), figure in FOOTNOTE.items():
        if n == cn and float(figure) in beside[code]:
            beside[code].add(float(figure[0]))
    out += ["%s: %r units do not print beside it" % (code, u) for _, code, lo, hi in rows for u in (lo, hi) if u is not None and float(u) not in beside[code]]
    whole = words(printed)
    p = record["program"]
    out += ["the %s %r does not print" % (k[:-1], x[:50]) for k in ("outcomes", "careers") for x in p[k] if words(x) not in whole]
    out += ["the total %r does not print" % t for t in {p["total_units"]["min"], p["total_units"]["max"]} - {None}
            if not re.search(r"(?<![\d.])%s(?:\.0+)?(?![\d])" % re.escape("%g" % t), printed)]
    return out


def spoiled(record):
    """Copies that each say one thing the page does not."""
    def a(change):
        r = copy.deepcopy(record)
        change(r)
        return r
    first = next(i for i, b in enumerate(record["blocks"]) if b["courses"])
    yield "a course left out", a(lambda r: r["blocks"][first]["courses"].pop(0))
    yield "a course the page does not print", a(lambda r: r["blocks"][first]["courses"].append(
        {"code": "ZZZ 901", "units": None, "units_max": None, "alternatives": [], "catalog_addition": True}))
    two = next((i for i, b in enumerate(record["blocks"]) if len(b["courses"]) > 1), first)
    yield "two courses changed about", a(lambda r: r["blocks"][two]["courses"].insert(0, r["blocks"][two]["courses"].pop()))
    yield "a course's units", a(lambda r: r["blocks"][first]["courses"][0].update(units=97))
    yield "the total", a(lambda r: r["program"]["total_units"].update(max=981.5))
    yield "a word of an outcome", a(lambda r: r["program"]["outcomes"].__setitem__(0, r["program"]["outcomes"][0] + " always"))
    if record["program"]["careers"]:
        yield "a career", a(lambda r: r["program"]["careers"].append("Harbor Pilot"))


def main():
    man, pages = read(MANIFEST), read(os.path.join("tests", "fixtures", "program_records_wrong_page_pages.json"))
    entry = {r["control_number"]: (slug, col, r) for slug, col in man["colleges"].items() for r in col["records"]}
    ours = {cn: read(RA.record_path(slug, cn)) for cn, (slug, _, _) in entry.items()}
    left = {r["control_number"]: (slug, r) for slug, col in man["colleges"].items() for r in col["left"]}
    kind = collections.defaultdict(list)
    for cn, (_, _, r) in entry.items():
        kind[r["verdict"]].append(cn)
    counts = {**{k: len(v) for k, v in kind.items()}, "right": len(left)}
    check(counts == man["by_verdict"] == {"right": 11, "filed": 12, "letters_mended": 10, "not_in_catalog": 26} and man["programs"] == 59
          and len(man["colleges"]) == 30 and not set(left) & set(entry), "59 programs at 30 colleges, each with one verdict: %r" % counts)
    check(all(r["why"].endswith(".") and len(r["why"]) > 60 and r["pages"] for _, _, r in entry.values())
          and all(r["why"].endswith((".", ".'")) and r["pages"] for _, r in left.values()), "each verdict has its reason and the pages it was read from")

    # 1. the mended records
    mended = kind["filed"] + kind["letters_mended"]
    check(sorted(mended) == sorted(pages["programs"]) and len(mended) == 22, "the fixture prints the section of each of the 22 mended records")
    wrong, blind = {}, []
    for cn in mended:
        lines, record = pages["programs"][cn]["lines"], ours[cn]["record"]
        found = problems(cn, record, lines)
        if found:
            wrong[cn] = found[:3]
        blind += ["%s: %s" % (cn, what) for what, bad in spoiled(record) if not problems(cn, bad, lines)]
    check(not wrong, "every course, figure, outcome and career of the 22 stands in what the page prints, and no printed course is missing: %r" % wrong)
    check(not blind, "a copy with one thing changed goes red, for each of the 22: %r" % blind[:4])
    n = collections.Counter()
    for cn in mended:
        p = ours[cn]["record"]["program"]
        n.update(courses=len(rows_of(ours[cn]["record"])), outcomes=len(p["outcomes"]), careers=len(p["careers"]))
    check(n == PRINTED, "they hold %r" % dict(n))
    again = {}
    for cn in mended:
        f = ours[cn]
        score = S.score(f["record"], LIVE.closed_list(f["college"], cn), "\n".join(pages["programs"][cn]["lines"]), f["award"],
                        R.prefix_aliases(f["college"], year="2026-2027"))
        if not score["pass"] or score["arithmetic"]["status"] != f["score"]["arithmetic"]["status"] or score["coverage"]["placed"] != f["score"]["coverage"]["placed"]:
            again[cn] = (score["pass"], score["arithmetic"]["status"], score["coverage"]["placed"], f["score"]["coverage"]["placed"])
    check(not again, "each passes the harvest's own score, run again on the printed lines: %r" % again)
    broken = [cn for cn, f in ours.items() if LETTERS.BROKEN_LETTER.search(json.dumps(f["record"], ensure_ascii=False))]
    old_broken = [cn for cn in kind["letters_mended"] if LETTERS.BROKEN_LETTER.search(json.dumps(entry[cn][2]["before"]["outcomes"], ensure_ascii=False))]
    check(not broken and sorted(old_broken) == sorted(kind["letters_mended"]), "the ten earlier records held broken letters, and no new record holds one: %r" % broken)
    check(all([LETTERS.letters_mended(x) for x in entry[cn][2]["before"]["outcomes"]] == ours[cn]["record"]["program"]["outcomes"] for cn in kind["letters_mended"]),
          "the outcomes of the ten are the earlier record's own, in their order, with nothing but the letters changed")

    # 2. the emptied records
    rnd = read(B.WRONG_PAGE_ROUND)
    rows = {r["cn"]: r for r in rnd["programs"]}
    absent = kind["not_in_catalog"]
    earlier = {(r["slug"], r["cn"]): r for path in B.MISSING_RECORDS_ROUNDS for r in read(path)["programs"]}
    said = {cn: rows.get(cn) or earlier[(entry[cn][0], cn)] for cn in absent}
    check(set(absent) - set(rows) == {"18419"} and not {(r["slug"], r["cn"]) for r in rows.values()} & set(earlier) and set(rows) <= set(absent),
          "the round answers for 25 of the 26, and an earlier round for Golden West's 18419: no program is in two")
    check(all(ours[cn]["record"]["blocks"] == [] and RA.held(ours[cn]) == {"courses": 0, "outcomes": [], "careers": []}
              and ours[cn]["record"]["program"]["section_heading"] is None and "plo_handover" not in ours[cn] for cn in absent),
          "an emptied record holds no list, no outcome, no career and no heading of the page it held")
    check(all(ours[cn]["source_url"] != entry[cn][2]["before"]["source_url"] for cn in absent), "its link is the college's own list, not the page it held before")
    bars, loud = collections.Counter(), {}
    for cn in absent:
        slug, f = entry[cn][0], ours[cn]
        got = B.with_reader(B.assess(f, None, college=slug), f)
        want = 0 if said[cn]["verdict"] == "RETIRED" else said[cn]["bar"] or B.NOT_IN_CATALOG["D"][1]
        codes = [x["code"] for x in got["flags"]]
        bars[(codes[0] if len(codes) == 1 else None, got["confidence_bar"]["value"])] += 1
        if got["refused"] or got["confidence_bar"]["value"] != want or f["hand_filed"]["confidence"] != want or f["hand_filed"]["public"]:
            loud[cn] = (got["refused"], got["confidence_bar"]["value"], want)
    check(not loud and dict(bars) == {("coci_only_not_in_catalog", 20): 21, ("not_in_current_catalog_verify", 15): 1, ("retired_replaced_by_cal_getc", 0): 4},
          "each shows its round's one flag and bar, and nothing else: %r %r" % (dict(bars), loud))
    own = G.college_named_gaps()
    check(all((r.get("counted_by") or {}).get("reason") == own.get((r["college"], r["cn"])) and (r["recommendation"] is None) == bool(r.get("counted_by") or r["verdict"] == "RETIRED")
              for r in rows.values()), "a program its college's own gap file counts carries that file's name and no letter")
    count = collections.Counter
    check(rnd["totals"]["programs"] == len(rows) == 25 and rnd["totals"]["answers"] == dict(count(r["answer"] for r in rows.values()))
          and rnd["totals"]["letters"] == dict(count(r["recommendation"] or "none" for r in rows.values()))
          and sum(c["programs"] for c in rnd["colleges"].values()) == 25, "the round's totals are its rows' own")
    names = {slug: {words(x) for x in xs} for slug, xs in pages["lists"].items()}
    label = {cn: words(re.sub(r"\s*requiring.*$|:\s*18.*$", "", "%s %s" % (said[cn]["title"], said[cn]["award"] or ""))) for cn in absent}
    check(set(names) == {entry[cn][0] for cn in absent} and not {cn for cn in absent if words(said[cn]["title"]) in names[entry[cn][0]] or label[cn] in names[entry[cn][0]]},
          "no name on a college's own list is the program's title")
    quote = re.compile(r"(?<![A-Za-z])'([^']+)'")
    unsaid = {}
    for cn, r in rows.items():
        text = words(" ".join(pages["absent"][cn]["lines"]))
        lost_ = [q for q in quote.findall(r["evidence"]) if words(q) not in text and q != " ".join(r["title"].split()) and q not in NOT_PRINTED]
        if lost_ or ("'%s'" % " ".join(r["title"].split()) not in r["evidence"] and r["answer"] == "c") or len(r["evidence"]) < 60:
            unsaid[cn] = lost_
    check(not unsaid, "every phrase the evidence quotes prints, and each names the title it looked for: %r" % unsaid)
    check(all(not r.get("printed_under") or all(os.path.exists(RA.record_path(r["slug"], u["cn"])) for u in r["printed_under"]) for r in rows.values())
          and all((r["answer"] == "b") == bool(r.get("printed_under")) for r in rows.values()), "a program printed under another number names one that holds a record")
    gone = {cn: [x for k in ("outcomes", "careers") for x in entry[cn][2]["before"][k] if x not in (entry[cn][2].get("another_programs") or [])] for cn in absent}
    check(not any(gone.values()) and {cn: len(entry[cn][2]["another_programs"]) for cn in absent if entry[cn][2].get("another_programs")} == ANOTHERS,
          "what an emptied record held is another program's, and the manifest names it: %r" % {k: v for k, v in gone.items() if v})

    # 3. the eleven that stay
    unsaid = {}
    for cn, (slug, r) in left.items():
        text = words(" ".join(pages["right"][cn]["lines"]))
        if [q for q in quote.findall(r["why"]) if words(q) not in text] or RA.replaced(slug, cn) or RA.WRONG_PAGE in json.dumps(read(RA.record_path(slug, cn))):
            unsaid[cn] = r["why"]
    check(len(left) == 11 and not unsaid, "eleven records stay as they are, each for words that print: %r" % list(unsaid))

    # 4. the re-read
    check(RA.check(MANIFEST) == [], "each record is the one the manifest names, and no other of its college carries its run: %r" % RA.check(MANIFEST)[:3])
    runs = {slug: col for slug, col in man["colleges"].items() if col["records"]}
    check(all(re.fullmatch(r"\d{11}", col["extracted_run"]) and col["reread"] == RA.REREAD % (col["college"], col["extracted_run"]) and "load" not in col
              and all(not r["before"] or int(r["before"]["extracted_run"]) < int(col["extracted_run"]) for r in col["records"]) for col in runs.values())
          and all((col["extracted_run"], col["reread"]) == (None, None) for slug, col in man["colleges"].items() if slug not in runs)
          and {slug: r["control_number"] for slug, col in runs.items() for r in col["records"] if not r["before"]} == NAMED_HERE,
          "%d colleges have one line each, under a run newer than the ones it replaces" % len(runs))
    os.environ.pop("SUPABASE_SERVICE_KEY", None)
    amiss = {}
    for slug, col in runs.items():
        got = []

        def post(body):
            got.extend(body["p_rows"])
            return {"replaced_keys": [r["control_number"] for r in body["p_rows"]]}
        receipt = C.reread_receipt_path(col["college"], "999998")
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                C.reread(col["college"], "999998", post=post, extracted_run=col["extracted_run"])
        finally:
            if os.path.exists(receipt):
                os.remove(receipt)
        want = {r["control_number"]: r["confidence"] for r in col["records"]}
        if {r["control_number"]: (r["checks"].get("hand_filed") or {}).get("confidence") for r in got} != want:
            amiss[slug] = sorted(r["control_number"] for r in got)
    check(not amiss, "each line posts its new records and nothing else, each with its confidence: %r" % amiss)
    gone = {cn: RA.lost(RA.with_letters_mended(r["before"]) if r["verdict"] == "letters_mended" else r["before"], ours[cn], r.get("another_programs") or [])
            for cn, (_, _, r) in entry.items()}
    check(not any(gone.values()), "no outcome or career of an earlier record is lost: %r" % {k: v for k, v in gone.items() if v})
    keyed = {cn: (ours[cn].get("plo_handover"), (r["before"] or {}).get("plo_handover")) for cn, (_, _, r) in entry.items()}
    check({cn for cn, (now, was) in keyed.items() if now} == {"07603"} and {cn for cn, (now, was) in keyed.items() if was} == {"01757", "20762", "37742"}
          and [a["text"] for a in keyed["07603"][0]["added"]] == ours["07603"]["record"]["program"]["outcomes"],
          "the cohort key of outcomes a round added stays with those outcomes, and goes with them where they were another program's")

    # 5. the readers of the records
    whole = B.not_in_catalog_round()
    aside, gap = {}, {}
    for cn in absent:
        slug, col, r = entry[cn]
        c = G.census([{"college": col["college"], "control_number": cn, "title": r["title"]}], {slug: G.read_college_dir(os.path.join(RA.COLLEGE_DIR, slug))},
                     {}, {}, parked={}, college_named={}, not_in_catalog=whole)
        aside[cn], gap[cn] = c["set_aside"]["programs"], c["gap"]
    lettered = {cn for cn in absent if (entry[cn][0], cn) in whole}
    check({cn for cn, n_ in aside.items() if n_} == lettered - {"46515"} and len(lettered) == 13 and gap["46515"] == 1,
          "the gap census sets the twelve lettered D aside, as it does a program with no record, and keeps Taft's 46515 in the count: %r" % sorted(cn for cn, n_ in aside.items() if n_))
    full = copy.deepcopy(ours["40777"])
    full["control_number"] = "46515"
    check(B.catalog_absent("taft", full) is None and B.catalog_absent("taft", ours["46515"]) == B.NOT_IN_CATALOG["C"] and B.catalog_absent("taft", dict(ours["46515"], control_number="00001")) is None
          and B.catalog_absent(None, ours["46515"]) is None, "a record that holds a course is measured by its courses, whatever a round says of its program")
    looked = {(slug, cn): O.records(slug).get(cn) for cn, (slug, _, _) in entry.items() if slug in O.COLLEGES}
    seen = {k: (rec["source_url"] == entry[k[1]][2]["before"]["source_url"]) for k, rec in looked.items() if rec}
    check(seen and all(seen.values()) and {k[1] for k in seen} >= {"20762", "37742", "01757", "07603"},
          "the outcomes rounds see the %d programs they counted as they found them: %r" % (len(seen), [k for k, ok in seen.items() if not ok]))
    check(not {r["control_number"] for r in O.by_hand()} & set(absent), "an emptied record is not put on the list of records to look at again for outcomes")

    # 6. the filing
    with tempfile.TemporaryDirectory() as tmp:
        src, dest = os.path.join(tmp, "staged"), os.path.join(tmp, "dest")

        def attempt(slug, cn, verdict, change=None, was="another_page"):
            os.makedirs(os.path.join(src, slug), exist_ok=True)
            os.makedirs(os.path.join(dest, slug, "records"), exist_ok=True)
            f, r = ours[cn], entry[cn][2]
            hf = f["hand_filed"]
            staged = {k: copy.deepcopy(f[k]) for k in f if k not in ("hand_filed", "extracted_run", "plo_handover")}
            staged["staging"] = {"source_url": hf["source_url"], "machine_bar": 0, "parser_issues": [], "confidence": hf["confidence"], "retrieved": hf["retrieved"],
                                 "match_confidence": hf["match_confidence"], "match_why": hf["match_why"], "flags": hf["flags"], "pages": r["pages"], "lines": []}
            earlier_ = dict(copy.deepcopy(f), extracted_run="38282023973")
            earlier_["record"]["program"]["outcomes"] = [x for x in (r["before"] or {}).get("outcomes") or []]
            earlier_["record"]["program"]["careers"] = []
            if change:
                change(staged, earlier_)
            v = {"slug": slug, "college": f["college"], "control_number": cn, "title": f["title"], "award": f["award"], "was": was, "verdict": verdict,
                 "why": "The earlier read took another page."}
            for path, d in ((RA.record_path(slug, cn, dest), earlier_), (os.path.join(src, slug, "%s.json" % cn), staged), (os.path.join(src, "verdicts.json"), [v])):
                with open(path, "w", encoding="utf-8") as fh:
                    json.dump(d, fh)
            first = os.path.join(dest, "%s.json" % RA.WRONG_PAGE)
            if os.path.exists(first):
                os.remove(first)
            try:
                return RA.apply(src, dest, log=lambda *_: None, batch=RA.WRONG_PAGE)
            except (ValueError, KeyError) as e:
                return str(e)
        good = [attempt("golden_west", "03941", "not_in_catalog"), attempt("american_river", "12189", "letters_mended", was="broken_letters"),
                attempt("lemoore", "43533", "filed", lambda s, e: e["record"]["program"].update(outcomes=[]), was="another_program")]
        check(all(isinstance(x, dict) and x["filed"] == 1 for x in good), "a sound record of each kind is filed: %r" % [x for x in good if isinstance(x, str)])
        a_course = {"name": "Core", "rule": "all", "minimum": None, "option_group": None, "stated": {"min": None, "max": None},
                    "courses": [{"code": "ZZZ 1", "units": 3, "units_max": None, "alternatives": [], "catalog_addition": False}]}
        for what, got in {
                "a record emptied for a program no round found absent": attempt("golden_west", "03941", "not_in_catalog", lambda s, e: (s["record"].update(blocks=[]), s.update(control_number="19384"))),
                "a program no round names": attempt("lemoore", "43533", "not_in_catalog", lambda s, e: (s["record"].update(blocks=[]), s["record"]["program"].update(outcomes=[], careers=[]),
                                                                                                        e["record"]["program"].update(outcomes=[])), was="another_program"),
                "an emptied record that keeps a course": attempt("golden_west", "03941", "not_in_catalog", lambda s, e: s["record"]["blocks"].append(a_course)),
                "a mended record with no list": attempt("lemoore", "43533", "filed", lambda s, e: (s["record"].update(blocks=[]), e["record"]["program"].update(outcomes=[])), was="another_program"),
                "another program's outcome left unnamed": attempt("golden_west", "03941", "not_in_catalog", lambda s, e: e["record"]["program"].update(outcomes=["Draw a map."])),
                "a mended record that loses an outcome": attempt("american_river", "12189", "letters_mended", lambda s, e: s["record"]["program"]["outcomes"].pop(), was="broken_letters"),
                "a verdict of the other batch": attempt("golden_west", "03941", "no_list_printed")}.items():
            check(isinstance(got, str), "the filing stops on %s: %s" % (what, got[:110] if isinstance(got, str) else "it filed"))
    print("\n%d checks, %d failed" % (N[0], len(FAILS)))
    return 1 if FAILS else 0


PRINTED = {"courses": 377, "outcomes": 118, "careers": 50}
ANOTHERS = {"20762": 5, "37742": 4, "09626": 31}        # Assistant Teacher's, Management's, and Medium Heavy Truck Technology's
NOT_PRINTED = {"Diesel Equipment"}                      # the evidence says these words print nowhere

if __name__ == "__main__":
    sys.exit(main())
