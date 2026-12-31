#!/usr/bin/env python3
"""The 81 program records whose page heading is, or may be, another program's title, read again from what their catalogs print (S880).

kb/_program_records_read_again.py filed a new record in place of 69 of them, batch reread_20261230_wrong_page_2. Its manifest
gives each of the 81 one verdict: 58 are of programs their college's 2026-27 catalog does not print, 11 hold their own courses
in place of another program's, 4 are right as they stand, and 8 stand at colleges whose catalog is closed to the page reader.
This file reads the printed lines again (tests/fixtures/program_records_wrong_page_2_pages.json), with the reader of the round
before it (tests/program_records_wrong_page_test.py).

  1. each of the 11 mended records holds the courses its own page prints, all of them and in the order they print, with their
     units, the printed total, lists, outcomes and careers. A copy with one word or figure changed goes red.
  2. each of the 58 emptied records holds no course and no outcome. Its first note says in one sentence what the catalog prints
     in the program's place, by name, or that it prints no such program. No name on the college's own list is the program's, a
     list with the program put on it goes red, and every phrase the evidence quotes prints.
  3. no record of the batch holds another program's heading. The rule that found them (names_another) named 65 of the 81
     before the round and 8 after it, over every record on file: the ones at the closed catalogs. A later round found the
     catalog of four of those open and answered them (reread_20261230_no_course), so the rule names the ones that are left.
  4. the 4 that are right and the 8 that are closed are untouched, and the words that say why print.
  5. the re-read line of each college posts its new records and nothing else, and nothing an earlier record held is lost.
     The re-read adds no row, so the one mended program with no live record, Long Beach City's Medical Assisting:
     Administrative Option (11314), has a load line that posts it alone. The receipts say which programs have none.
  6. the undo the manifest gives puts each earlier file back, byte for byte.

    python3 tests/program_records_wrong_page_2_test.py
"""
import collections
import contextlib
import copy
import csv
import glob
import gzip
import hashlib
import io
import json
import os
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from missing_records_common import FAILS, LIVE, N, R, ROOT, S, check, read, seen_by_rounds  # noqa: E402
import program_records_wrong_page_test as FIRST  # noqa: E402
import _harvest_gap_census as G  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _program_outcomes_add as O  # noqa: E402
import _program_records_read_again as RA  # noqa: E402
import _program_requirements_college as C  # noqa: E402

BATCH = RA.WRONG_PAGE_2
MANIFEST = os.path.join(RA.COLLEGE_DIR, "%s.json" % BATCH)
FIXTURE = os.path.join("tests", "fixtures", "program_records_wrong_page_2_pages.json")
words = FIRST.words
QUOTE = re.compile(r"(?<![A-Za-z])'([^']+)'")
# The award words a list prints beside a program's name. What stands before the first of them is the name, or what stands after.
MARK = r"(?:(?<=[A-Za-z0-9:,-] )|(?<=\()|^\W*)"
AWARD = re.compile(
    r"\((?:[^()]*(?i:certi\w+|award|non ?credit|academic plan)[^()]*|Credit)\)|"
    r"(?i:\bassociate (?:in|of) (?:science|arts)(?: (?:transfer )?degree)?(?: for transfer)?(?: degree)?|\bfor transfer\b(?: degree)?)|"
    r"(?i:\bcertificate(?: of (?:achievement|completion|competency|specialization|proficiency|performance|accomplishment))?\b|\b(?:proficiency|occupational skills) award\b)|"
    r"\bA\.?\s?[AS]\.?\s?-?\s?T\b(?:\.[A-Z0-9]+)?|\bA\.\s?[AS]\.|" + MARK + r"(?:AA|AS|CA|C|CC|CT|CTE)\b(?:\.[A-Z0-9]+)?|\b[Dd]egree\b")
TAIL = re.compile(r"\s*(?:\.{4,}\s*\d+|\(p\. ?\d+\)|: ?(?:Miramar|City|Mesa))\s*$")


def kind(text):
    """transfer, certificate, aa, as, or None where the text says no award."""
    t = text.replace("\u00a0", " ")
    if re.search(r"(?i:transfer)|\bA\.?\s?[AS]\.?\s?-?\s?T\b", t):
        return "transfer"
    m = re.search(r"(?i:associate (?:in|of) (science|arts))|\bA\.\s?([AS])\.|" + MARK + r"A([AS])\b", t)
    if m:
        return "as" if (m.group(1) or m.group(2) or m.group(3)).lower() in ("s", "science") else "aa"
    return "certificate" if re.search(r"(?i:certificate|proficiency award|non ?credit)|" + MARK + r"(?:CA|C|CC|CT)\b", t) else None


def core(text):
    """A program's name alone: no award, no page, no mark, & written out."""
    t = TAIL.sub("", " ".join(text.replace("\u00a0", " ").lstrip("\u2022 ").split()))
    parts = [re.sub(r"[^a-z0-9.]+", " ", x.lower().replace("&", " and ")).strip(" .") for x in AWARD.split(t)]
    return re.sub(r"^in ", "", next((x for x in parts if x not in ("", "in", "and")), ""))


def is_named(name, title, award):
    """Whether a name on a list is the program: the same words, and an award the name does not contradict."""
    a, b = kind(name), kind(award)
    return core(name) == core(title) and (a is None or b is None or a == b)


def as_printed(title, award):
    """The program as a catalog's list would print it."""
    say = {"transfer": "Associate in Science for Transfer", "certificate": "Certificate of Achievement", "aa": "Associate in Arts", "as": "Associate in Science"}
    return "%s - %s" % (title, say[kind(award)])


def never_live(man, until=None):
    """The programs of a round that no receipt of a load or a re-read before it shows in the live table. The receipts of
    the round's own lines come later, and are not read."""
    seen, slugs = collections.defaultdict(set), "|".join(sorted(man["colleges"]))
    for path in glob.glob(os.path.join(ROOT, "kb", "receipts", "program_requirement_records*.json")):
        if re.search(r"_(?:%s)_\d+\.json$" % slugs, path):
            got = read(path)
            if got["at"] < (until or READ_AT):
                seen[got["college"]].update(str(x) for k in ("inserted_keys", "replaced_keys", "held_keys", "kept_keys") for x in got.get(k) or [])
    return {r["control_number"] for col in man["colleges"].values() for r in col["records"] + col["left"] if r["control_number"] not in seen[col["college"]]}


def named_now():
    """{(slug, control number): the program its heading names} over every record on file (names_another)."""
    out = {}
    for path in sorted(glob.glob(os.path.join(RA.COLLEGE_DIR, "*", "sources.json"))):
        slug, entries = os.path.basename(os.path.dirname(path)), read(path)
        holders = B.url_holders(entries.get("programs") if isinstance(entries, dict) else entries)
        for f in glob.glob(os.path.join(RA.COLLEGE_DIR, slug, "records", "*.json")):
            rec = read(f)
            got = B.names_another(rec, holders)
            if got:
                out[(slug, str(rec["control_number"]))] = got
    return out


def main():
    man, pages = read(MANIFEST), read(FIXTURE)
    entry = {r["control_number"]: (slug, col, r) for slug, col in man["colleges"].items() for r in col["records"]}
    ours = {cn: read(RA.record_path(slug, cn)) for cn, (slug, _, _) in entry.items()}
    left = {r["control_number"]: (slug, r) for slug, col in man["colleges"].items() for r in col["left"]}
    by = collections.defaultdict(list)
    for cn, r in [(cn, r) for cn, (_, _, r) in entry.items()] + [(cn, r) for cn, (_, r) in left.items()]:
        by[r["verdict"]].append(cn)
    counts = {k: len(v) for k, v in by.items()}
    check(counts == man["by_verdict"] == {"right": 4, "filed": 11, "not_in_catalog": 58, "closed": 8} and man["programs"] == 81 == len(entry) + len(left)
          and len(man["colleges"]) == 39 and not set(left) & set(entry), "81 programs at 39 colleges, each with one verdict: %r" % counts)
    check({cn: (r["verdict"], r["was"]) for cn, (_, _, r) in entry.items() if r["verdict"] == "filed"} == FILED
          and {cn: slug for cn, (slug, r) in left.items() if r["verdict"] == "closed"} == CLOSED and {cn for cn, (_, r) in left.items() if r["verdict"] == "right"} == RIGHT,
          "the mended, the right and the closed records are the ones the round names")
    check(all(r["why"].endswith(".") and len(r["why"]) > 60 and r["pages"] for _, _, r in entry.values())
          and all(r["why"].endswith(".") and bool(r.get("pages")) == (r["verdict"] == "right") for _, r in left.values()), "each verdict has its reason, and each but a closed one the pages it was read from")

    # 1. the mended records
    mended = by["filed"]
    check(sorted(mended) == sorted(pages["programs"]), "the fixture prints the page of each of the 11 mended records")
    for table, more in ((FIRST.ASIDE, ASIDE), (FIRST.OPENS, OPENS)):
        table.update(more)
    wrong, blind = {}, []
    for cn in mended:
        lines, record = pages["programs"][cn]["lines"], ours[cn]["record"]
        found = FIRST.problems(cn, record, lines)
        if found:
            wrong[cn] = found[:3]
        blind += ["%s: %s" % (cn, what) for what, bad in FIRST.spoiled(record) if not FIRST.problems(cn, bad, lines)]
    check(not wrong, "every course, figure, outcome and career of the 11 stands in what the page prints, and no printed course is missing: %r" % wrong)
    check(not blind, "a copy with one thing changed goes red, for each of the 11: %r" % blind[:4])
    n, again, heading = collections.Counter(), {}, []
    for cn in mended:
        f, p = ours[cn], ours[cn]["record"]["program"]
        n.update(courses=len(FIRST.rows_of(f["record"])), outcomes=len(p["outcomes"]), careers=len(p["careers"]))
        score = S.score(f["record"], LIVE.closed_list(f["college"], cn), "\n".join(pages["programs"][cn]["lines"]), f["award"], R.prefix_aliases(f["college"], year="2026-2027"))
        if not score["pass"] or score["arithmetic"]["status"] != "equal" or score["coverage"]["placed"] != score["coverage"]["listed"]:
            again[cn] = (score["pass"], score["arithmetic"]["status"], score["coverage"])
        if words(p["section_heading"]) not in words(" ".join(pages["programs"][cn]["lines"])) or not is_named(p["section_heading"].split(" (employment")[0], f["title"], f["award"]):
            heading.append(cn)
    check(dict(n) == PRINTED, "they hold %r" % dict(n))
    check(not again, "each passes the harvest's own score, run again on the printed lines, with its printed total and every course the state lists: %r" % again)
    check(not heading, "each one's heading prints, and it is the program's own title and award: %r" % heading)

    # 2. the emptied records
    rnd = read(B.WRONG_PAGE_ROUND_2)
    rows, absent = {r["cn"]: r for r in rnd["programs"]}, by["not_in_catalog"]
    others = {(r["slug"], r["cn"]): r for path in B.MISSING_RECORDS_ROUNDS + (B.WRONG_PAGE_ROUND,) for r in read(path)["programs"]}
    said = {cn: rows.get(cn) or others.get((entry[cn][0], cn)) for cn in absent}
    check(set(absent) - set(rows) == {"04054", "22895", "22897", "36224"} and set(rows) <= set(absent) and not {(r["slug"], r["cn"]) for r in rows.values()} & set(others),
          "the round answers for 54 of the 58, and an earlier round for four at Saddleback: no program is in two")
    absent = [cn for cn in absent if said[cn]]
    check(all(ours[cn]["record"]["blocks"] == [] and RA.held(ours[cn]) == {"courses": 0, "outcomes": [], "careers": []}
              and ours[cn]["record"]["program"]["section_heading"] is None and "plo_handover" not in ours[cn] for cn in absent),
          "an emptied record holds no list, no outcome, no career and no heading of the page it held")
    check(all(ours[cn]["source_url"] != entry[cn][2]["before"]["source_url"] for cn in absent), "its link is the college's own list, not the page it held before")
    plainly = {}
    for cn in absent:
        first, second, r = ours[cn]["record"]["notes"][0], ours[cn]["record"]["notes"][1], said[cn]
        place = re.fullmatch(r"The 2026-27 catalog prints (.+) in its place\.", first)
        newer = [read(RA.record_path(r["slug"], u["cn"])) for u in r.get("printed_under") or [] if os.path.exists(RA.record_path(r["slug"], u["cn"]))]
        good = (first.startswith("The 2026-27 catalog ") and first.endswith(".") and not re.search(r"[.;] ", first) and len(ours[cn]["record"]["notes"]) == 2
                and second == r["evidence"].replace(GAP, "") and "counted_by" not in second
                and all(core(x["title"]) in core(first) for x in newer) and (not place or [core(x["title"]) for x in newer] == [core(place.group(1))]))
        if not good:
            plainly[cn] = first
    check(not plainly, "its first note says in one sentence what the catalog prints in its place, by name, and the second is the round's evidence: %r" % plainly)
    check(sum(" in its place." in ours[cn]["record"]["notes"][0] for cn in absent) == 35, "35 of the 58 are printed under a newer name, which the note gives")
    bars, loud = collections.Counter(), {}
    for cn in absent:
        slug, f = entry[cn][0], ours[cn]
        got = B.with_reader(B.assess(f, None, college=slug), f)
        codes = [x["code"] for x in got["flags"]]
        bars[(codes[0] if len(codes) == 1 else None, got["confidence_bar"]["value"])] += 1
        if got["refused"] or f["hand_filed"]["confidence"] != got["confidence_bar"]["value"] or f["hand_filed"]["public"]:
            loud[cn] = (got["refused"], got["confidence_bar"]["value"])
    check(not loud and dict(bars) == BARS, "each shows its round's one flag and bar, and nothing else: %r %r" % (dict(bars), loud))
    gaps, count = G.college_named_gaps(), collections.Counter
    check(all((r.get("counted_by") or {}).get("reason") == gaps.get((r["college"], r["cn"])) and (r["recommendation"] is None) == bool(r.get("counted_by"))
              and (GAP in r["evidence"]) == bool(r.get("counted_by")) for r in rows.values()), "a program its college's own gap file counts carries that file's name and no letter")
    check(rnd["totals"]["programs"] == len(rows) == 54 and rnd["totals"]["answers"] == dict(count(r["answer"] for r in rows.values()))
          and rnd["totals"]["letters"] == dict(count(r["recommendation"] or "none" for r in rows.values())) and sum(c["programs"] for c in rnd["colleges"].values()) == 54
          and {c["slug"] for c in rnd["colleges"].values()} == {r["slug"] for r in rows.values()}, "the round's totals are its rows' own")
    planned = {(r["college"], r["run"]) for r in rnd["reads"]}
    check(all(os.path.exists(os.path.join(ROOT, p)) for r in rnd["reads"] for p in r["plan"]) and all(r["plan"] or "pull request #" in r["how"] for r in rnd["reads"])
          and planned == {(r["college"], run) for r in rows.values() for run in re.findall(r"\d+", r["run"])}, "every run a row rests on has its read plan, or the pull request that holds it")
    lists = collections.defaultdict(list, pages["lists"])
    printed_here = {cn: [x for x in lists[entry[cn][0]] if is_named(x, said[cn]["title"], said[cn]["award"])] for cn in absent}
    check(set(pages["lists"]) == {entry[cn][0] for cn in absent} and {cn: x for cn, x in printed_here.items() if x} == TWO_OF_A_NAME,
          "no name on a college's own list is the program's title and award: %r" % {cn: x for cn, x in printed_here.items() if x and cn not in TWO_OF_A_NAME})
    deaf = [cn for cn in absent if not is_named(as_printed(said[cn]["title"], said[cn]["award"]), said[cn]["title"], said[cn]["award"])]
    check(not deaf, "a list that printed the program would go red, for each of the 58: %r" % deaf)
    unlisted = {cn: r["printed_under"][0]["title"] for cn, r in rows.items() if r.get("printed_under")
                and not any(is_named(x, r["printed_under"][0]["title"], r["printed_under"][0]["award"]) for x in lists[r["slug"]])}
    check(unlisted == LONGER_NAME, "the newer version a row names stands on that list: %r" % {k: v for k, v in unlisted.items() if k not in LONGER_NAME})
    sizes = {cn: (int(n), len(lists[r["slug"]])) for cn, r in rows.items() for n in re.findall(r"(?:list|table|Index) of (\d+)", r["evidence"])[-1:]
             if int(n) != len(lists[r["slug"]])}
    check(sizes == TWO_LISTS, "a list holds as many names as the evidence says: %r" % sizes)
    unsaid = {}
    for cn, r in rows.items():
        text, title = words(" ".join(pages["absent"][cn]["lines"])), " ".join(r["title"].split())
        lost = [q for q in QUOTE.findall(r["evidence"]) if words(q) not in text and q != title]
        if lost or len(r["evidence"]) < 60:
            unsaid[cn] = lost
    check(not unsaid, "every phrase the evidence quotes prints: %r" % unsaid)
    check(all(all(os.path.exists(RA.record_path(r["slug"], u["cn"])) for u in r.get("printed_under") or []) and (r["answer"] == "b") == bool(r.get("printed_under"))
              and not (r.get("nearest") and r.get("printed_under")) for r in rows.values()), "a program printed under another number names one that holds a record")
    figures, state = {}, listed(set(rows))
    for cn, r in rows.items():
        near = (r.get("printed_under") or [r.get("nearest")])[0]
        now = {c["ccn"]: c["code"] for c in LIVE.closed_list(r["college"], cn)}
        have = {bare(e["code"]) for b in read(RA.record_path(r["slug"], near["cn"]))["record"]["blocks"] for c in b["courses"] for e in [c] + (c.get("alternatives") or [])}
        a, b = sum(1 for ccn, (code, _) in state[cn].items() if {bare(code), bare(now.get(ccn) or code)} & have), len(state[cn])
        phrase = "all %d courses" % b if a == b else "none of the %d courses" % b if not a else "%d of the %d courses" % (a, b)
        if phrase not in r["evidence"] or r["state_courses"] != {"listed": b, "active": sum(st == "Active" for _, st in state[cn].values())}:
            figures[cn] = phrase
    check(not figures, "the courses each row says the other program prints are counted from that program's record and the state's list: %r" % figures)
    gone = {cn: RA.lost(r["before"], ours[cn], r.get("another_programs") or []) for cn, (_, _, r) in entry.items()}
    check(not any(gone.values()), "no outcome or career of an earlier record is lost: %r" % {k: v for k, v in gone.items() if v})

    # 3. no record of the batch holds another program's heading
    named, answered = named_now(), {cn for cn, slug in CLOSED.items() if RA.replaced(slug, cn)}
    check({k: v.rsplit("(control number ", 1)[1][:5] for k, v in named.items()} == {(CLOSED[cn], cn): other for cn, other in HELD_THERE.items() if cn not in answered}
          and answered == {"03768", "35421", "18750", "46253"},
          "over every record on file the rule names the ones at the closed catalogs that no later round answered, and no other: %r" % sorted(k for k in named if k[1] not in CLOSED))

    # 4. the ones that stay
    unsaid = {}
    for cn, (slug, r) in left.items():
        rec = read(RA.record_path(slug, cn))
        text = words(" ".join(pages["right"][cn]["lines"])) if cn in pages["right"] else ""
        if [q for q in QUOTE.findall(r["why"]) if words(q) not in text] or RA.replaced(slug, cn, MANIFEST) or BATCH in json.dumps(rec) or (cn in CLOSED) == bool(QUOTE.findall(r["why"])):
            unsaid[cn] = r["why"]
    check(not unsaid and set(pages["right"]) == RIGHT, "the batch replaced none of the twelve it left, and the four that are right are so for words that print: %r" % list(unsaid))
    twins = [read(RA.record_path("santa_ana", cn)) for cn in ("46120", "46121")] + [ours["04337"], ours["45709"]]
    check(all(a["title"] == b["title"] and a["award"] == b["award"] and RA.held(a) == RA.held(b) and a["source_url"] == b["source_url"] for a, b in (twins[:2], twins[2:])),
          "a program the state lists under two numbers holds the same page under both, at Santa Ana and at College of the Desert")

    # 5. the re-read
    check(RA.check(MANIFEST) == [], "each record is the one the manifest names, and no other of its college carries its run: %r" % RA.check(MANIFEST)[:3])
    runs = {slug: col for slug, col in man["colleges"].items() if col["records"]}
    check(len(runs) == 32 and all(re.fullmatch(r"\d{11}", col["extracted_run"]) and col["reread"] == RA.REREAD % (col["college"], col["extracted_run"])
                                  and all(int(r["before"]["extracted_run"]) < int(col["extracted_run"]) for r in col["records"]) for col in runs.values())
          and all((col["extracted_run"], col["reread"]) == (None, None) for slug, col in man["colleges"].items() if slug not in runs),
          "%d colleges have one line each, under a run newer than the ones it replaces" % len(runs))
    rowless = {cn: r["verdict"] for cn, r in [(cn, r) for cn, (_, _, r) in entry.items()] + [(cn, r) for cn, (_, r) in left.items()] if r["was"] == "no_live_record"}
    amiss = sorted(set(rowless) ^ never_live(man))
    check(not amiss and collections.Counter(rowless.values()) == {"not_in_catalog": 7, "closed": 3, "filed": 1},
          "the manifest names each program that no receipt shows in the live table: %r" % amiss)
    check({slug: col["load"] for slug, col in man["colleges"].items() if "load" in col} == {entry[cn][0]: RA.LOAD % (entry[cn][1]["college"], cn) for cn, v in rowless.items() if v == "filed"},
          "the one mended program with no live record has the load's line, by its number, and no other college has one")
    os.environ.pop("SUPABASE_SERVICE_KEY", None)
    amiss = {}
    for slug, col in runs.items():
        got = []

        def post(body):
            got.extend(body["p_rows"])
            return {"replaced_keys": [r["control_number"] for r in body["p_rows"]]}
        receipt = C.reread_receipt_path(col["college"], "999997")
        try:
            with contextlib.redirect_stdout(io.StringIO()):
                C.reread(col["college"], "999997", post=post, extracted_run=col["extracted_run"])
        finally:
            if os.path.exists(receipt):
                os.remove(receipt)
        want = {r["control_number"]: r["confidence"] for r in col["records"]}
        if {r["control_number"]: (r["checks"].get("hand_filed") or {}).get("confidence") for r in got} != want:
            amiss[slug] = sorted(r["control_number"] for r in got)
    check(not amiss, "each line posts its new records and nothing else, each with its confidence: %r" % amiss)
    got, receipt = [], C.receipt_path("Long Beach City College", "999997")

    def add(body):
        got.extend(body["p_rows"])
        return {"inserted_keys": [r["control_number"] for r in body["p_rows"]]}
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            C.load("Long Beach City College", "999997", post=add, only="11314")
    finally:
        if os.path.exists(receipt):
            os.remove(receipt)
    check([(r["control_number"], r["checks"]["hand_filed"]["confidence"]) for r in got] == [("11314", 95)], "the load's line posts 11314 alone, at 95: %r" % [r["control_number"] for r in got])
    whole = B.not_in_catalog_round()
    aside = {}
    for cn in absent:
        slug, col, r = entry[cn]
        c = G.census([{"college": col["college"], "control_number": cn, "title": r["title"]}], {slug: G.read_college_dir(os.path.join(RA.COLLEGE_DIR, slug))},
                     {}, {}, parked={}, college_named={}, not_in_catalog=whole)
        aside[cn] = c["set_aside"]["programs"]
    check({cn for cn, k in aside.items() if k} == {cn for cn in absent if said[cn]["recommendation"] == "D"} and sum(1 for k in aside.values() if k) == 52 + SADDLEBACK_D,
          "the gap census sets each program with letter D aside, as it does one with no record: %r" % sorted(cn for cn, k in aside.items() if not k))
    seen, wrong = seen_by_rounds(entry, ours, BATCH)
    check(not wrong and seen["hartnell", "35458"] is False and seen["san_diego_city", "32691"] is True,
          "the outcomes rounds see the %d programs they counted as they found them: %r" % (len(seen), wrong))
    check(not {r["control_number"] for r in O.by_hand()} & set(absent), "an emptied record is not put on the list of records to look at again for outcomes")

    # 6. the undo
    here = {}
    for cn, (slug, _, r) in entry.items():
        got = subprocess.run(["git", "-C", ROOT, "cat-file", "blob", r["before"]["blob"]], capture_output=True)
        if got.returncode == 0:
            here[cn] = hashlib.sha256(got.stdout).hexdigest() == r["before"]["sha256"] and str(json.loads(got.stdout)["extracted_run"]) == r["before"]["extracted_run"]
    check(all(here.values()) and all(r["before"]["path"] == r["path"] for _, _, r in entry.values()),
          "the manifest names the file each of the 69 replaced (%d of them are in this clone's history)" % len(here))
    with tempfile.TemporaryDirectory() as tmp:
        git = lambda *a, **k: subprocess.run(["git", "-C", tmp, "-c", "user.name=t", "-c", "user.email=t@example.invalid", *a], capture_output=True, check=True, **k).stdout
        src, dest = os.path.join(tmp, "staged"), os.path.join(tmp, "kb", "program_requirements_college")
        first, verdicts = {}, []
        for cn in ("30661", "05853", "11314"):
            slug, _, r = entry[cn]
            f, hf = ours[cn], ours[cn]["hand_filed"]
            staged = {k: copy.deepcopy(v) for k, v in f.items() if k not in ("hand_filed", "extracted_run")}
            staged["staging"] = {"source_url": hf["source_url"], "machine_bar": 0, "parser_issues": [], "confidence": hf["confidence"], "retrieved": hf["retrieved"], "match_confidence": hf["match_confidence"],
                                 "match_why": hf["match_why"], "flags": hf["flags"], "pages": r["pages"], "lines": [], "another_programs": r.get("another_programs") or []}
            earlier = dict(copy.deepcopy(f), extracted_run="38282023973")
            earlier["record"]["program"].update(outcomes=r["before"]["outcomes"], careers=r["before"]["careers"])
            for path, d in ((RA.record_path(slug, cn, dest), earlier), (os.path.join(src, slug, "%s.json" % cn), staged)):
                os.makedirs(os.path.dirname(path), exist_ok=True)
                with open(path, "w", encoding="utf-8") as fh:
                    json.dump(d, fh, ensure_ascii=False)
            with open(RA.record_path(slug, cn, dest), "rb") as fh:
                first[cn] = fh.read()
            verdicts.append({"slug": slug, "college": f["college"], "control_number": cn, "title": f["title"], "award": f["award"], "was": r["was"], "verdict": r["verdict"], "why": r["why"]})
        with open(os.path.join(src, "verdicts.json"), "w", encoding="utf-8") as fh:
            json.dump(verdicts, fh)
        git("init", "-q"); git("add", "kb"); git("commit", "-qm", "as they stood")
        filed = RA.apply(src, dest, log=lambda *_: None, batch=BATCH)
        after, back = {}, {}
        for col in filed["colleges"].values():
            for r in col["records"]:
                path = os.path.join(tmp, r["path"])
                with open(path, "rb") as fh:
                    after[r["control_number"]] = fh.read()
                with open(path, "wb") as fh:                # the manifest's own line: git cat-file blob <before.blob> > <path>
                    fh.write(git("cat-file", "blob", r["before"]["blob"]))
                with open(path, "rb") as fh:
                    back[r["control_number"]] = fh.read()
        check("git cat-file blob <before.blob> > <path>" in man["undo"] and set(after) == set(first) and all(after[cn] != first[cn] for cn in first) and back == first,
              "the undo puts each earlier file back, byte for byte")
        verdicts[0].update(verdict="closed")
        with open(os.path.join(src, "verdicts.json"), "w", encoding="utf-8") as fh:
            json.dump(verdicts[:1], fh)
        os.remove(os.path.join(dest, "%s.json" % BATCH))
        only = RA.apply(src, dest, log=lambda *_: None, batch=BATCH)
        with open(RA.record_path("antelope_valley", "30661", dest), "rb") as fh:
            check(only["filed"] == 0 and only["colleges"]["antelope_valley"]["reread"] is None and fh.read() == first["30661"], "a closed verdict writes no record and gives no line")
    print("\n%d checks, %d failed" % (N[0], len(FAILS)))
    return 1 if FAILS else 0


def bare(code):
    """A code as letters and figures, without the zeros that pad its number: MATH 001A is MATH1A."""
    return re.sub(r"(?<=[A-Z])0+(?=\d)", "", re.sub(r"[^A-Z0-9]", "", code.upper()))


def listed(programs):
    """{control number: {the course's control number: (code, status)}} from the state's Program Course File."""
    out = collections.defaultdict(dict)
    with gzip.open(os.path.join(ROOT, "kb", "reference", "coci_program_course_file.csv.gz"), "rt", encoding="utf-8-sig", newline="") as fh:
        for r in csv.DictReader(fh):
            cn = r["ProgramControlNumber"].strip()
            if cn in programs:
                out[cn][r["CourseControlNumber"].strip() or r["CrsId"].strip()] = (r["CrsId"].strip(), r["CourseStatus"].strip())
    return out


READ_AT = "2026-12-30T03:00"                                 # the receipts filed before the round
GAP = " The college's own gap file already says so and counts it (counted_by), so it takes no letter here."
FILED = {"05853": ("filed", "another_program"), "33556": ("filed", "another_program"), "45261": ("filed", "another_program"), "04337": ("filed", "another_program"),
         "45709": ("filed", "another_program"), "21554": ("filed", "another_program"), "44127": ("filed", "another_program"), "11314": ("filed", "no_live_record"),
         "04238": ("filed", "another_program"), "04244": ("filed", "another_program"), "04245": ("filed", "another_program")}
CLOSED = {"33462": "clovis_community", "03768": "cypress", "35421": "cypress", "18750": "fullerton", "46253": "north_orange_continuing_education",
          "32283": "santa_monica", "31744": "southwestern", "39294": "monterey_peninsula"}
HELD_THERE = {"33462": "33487", "03768": "39923", "35421": "21111", "18750": "42491", "46253": "46252", "32283": "43460", "31744": "20734", "39294": "22072"}
RIGHT = {"43620", "44729", "46120", "46121"}
# Words before a figure that are no course: the total of the list, a safety card, and an insurance code.
ASIDE = {"04337": {"TOTAL61"}, "45709": {"TOTAL61"}, "21554": {"OSHA30"}, "11314": {"ICD10"}}
OPENS = {"11314": "ANAT 41 Anatomy"}                         # the words REQUIRED COURSES stand right before the first code
PRINTED = {"courses": 82, "outcomes": 36, "careers": 37}
BARS = {("coci_only_not_in_catalog", 20): 58}
TWO_OF_A_NAME = {"32127": ["Mathematics"]}                   # Foothill's A.S. degree, 06082: the list marks a degree for transfer AS-T
LONGER_NAME = {}
# Chabot prints a list of 25 noncredit programs beside its list of 247, and Cuyamaca's list prints one name twice.
TWO_LISTS = {"46101": (25, 272), "46104": (25, 272), "07761": (173, 172), "30630": (173, 172)}
SADDLEBACK_D = 0

if __name__ == "__main__":
    sys.exit(main())
