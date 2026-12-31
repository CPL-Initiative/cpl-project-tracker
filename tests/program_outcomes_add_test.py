#!/usr/bin/env python3
"""The program outcomes colleges print, added to records that hold none: each proven, none rewritten (S880).

kb/_program_outcomes_add.py builds the records, the receipts and the SQL of each round. This holds them to their rules:
an outcome stands on a printed line of the set the row names, a record that holds outcomes is left alone, a match that
is not by control number or by exact title and award carries a flag of its own and a lower confidence, a record left
with none has a reason, the statement writes every row or none, and one statement a college takes its batch back.

Run from the repo root: python3 tests/program_outcomes_add_test.py   (tests/taft_plo_handover_s819_test.py runs it in CI)
"""
import collections
import contextlib
import glob
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import _course_outcomes_headings as H  # noqa: E402
import _program_outcomes_add as A  # noqa: E402
import _program_outcomes_printed as P  # noqa: E402
import _program_requirements_college as C  # noqa: E402
import supabase_migrate as SM  # noqa: E402

FAILS = []


def check(ok, name, more=""):
    print(("ok   " if ok else "FAIL ") + name + ("" if ok or not more else ": %s" % (more,)))
    if not ok:
        FAILS.append(name)


def read(path):
    with open(path, encoding="utf-8") as fh:
        return fh.read()


# ── the builder's rules on made-up rows ──────────────────────────────────────
LINES = ["Program Outcomes", "1. Read a set of plans.", "Weld a joint that passes a", "bend test."]
check(A.proof("Read a set of plans.", LINES) == [2] and A.proof("Weld a joint that passes a bend test.", LINES) == [3, 4],
      "an outcome is proven on its line, a printed number aside, or on the run of lines a break made")
check(A.proof("Weld a health-related joint.", ["A. Weld a health-", "related joint."]) == [1, 2]
      and A.proof("Improve performance.", ["• Improve perfor-", "mance."]) == [1, 2]
      and A.proof("Improve perform-ance.", ["• Improve perfor-", "mance."]) == [],
      "a word a line's end breaks is proven with its hyphen or without it, at that break only; a letter or a bullet before it is aside")
check(A.proof("Weld a joint.", ["PLOs", "Toggle the visibility of the item detail panel Weld a joint."]) == [2]
      and A.proof("Weld a joint.", ["PLOs", "• Show details Weld a joint."]) == [2] and A.proof("Weld a joint.", ["PLOs", "Show details", "Weld a joint."]) == [3]
      and A.proof("Weld a joint.", ["PLOs", "Show others how to Weld a joint."]) == [],
      "the words of a page's own control before an outcome are aside too, and no other words are")
check(A.unmarked(["A. Weld.", "B. Cut.", "Plan."]) == ["Weld.", "Cut.", "Plan."] and A.unmarked(["1. Weld.", "2. Cut."]) == ["Weld.", "Cut."]
      and A.unmarked(["2. Weld.", "3. Cut."]) == ["2. Weld.", "3. Cut."] and A.unmarked(["• Weld."]) == ["Weld."]
      and A.unmarked(["A. baumannii is named.", "Cut."]) == ["A. baumannii is named.", "Cut."],
      "numbers and letters typed before the outcomes come off when they run in order from the first, and not otherwise")
check(sorted(["2025F", "Fall 2024", "2025U", "2026S", "Winter 2026", "Summer 2025", ""], key=lambda t: A.term_key({"start_term": t}))[-3:]
      == ["2025F", "Winter 2026", "2026S"], "of two versions under one number, the newest term is the later one")
check(A.proof("Read a set of drawings.", LINES) == [] and A.proof("Read a set of plans. Weld a joint", LINES) == [],
      "an outcome the page does not print, or a run of one and part of the next, is not proven")
check(A.title_key("Business/Management & Supervision") == A.title_key("BUSINESS / MANAGEMENT AND SUPERVISION")
      and A.title_key("INTERNATIONAL BUSINESS") != A.title_key("INTERNATIONAL BUSINESS MANAGEMENT"),
      "two printings of one title meet; a longer title stays another title")
check(A.set_kinds("Computer Science, AS-T") == {"AS-T"} and A.set_kinds("Accounting, COA") == {"CERTIFICATE"}
      and A.set_kinds("Logistics Cert (Noncredit)") == {"NONCREDIT"} and A.set_kinds("COA_Cybersecurity") == {"CERTIFICATE"}
      and A.set_kinds("Drones as a Career") == set(),
      "a set's name gives its award, and the word as is no award")
AS = {"title": "Accounting", "award": "A.S. Degree"}
check(A.set_is_the_programs("1", AS, "Accounting, AS", "Accounting, AS")
      and A.set_is_the_programs("1", AS, "Accounting, AS", "Program Outcomes")
      and not A.set_is_the_programs("1", AS, "Accounting, AS", "Accounting, COA")
      and not A.set_is_the_programs("1", AS, "Accounting, AS", "Bookkeeping, AS"),
      "a set named for the program or named generally is its own; one named for another award or program is not")


def filed(day):
    return {"hand_filed": {"batch": "hand_filed_%s_missing" % day}}


check(A.LIVE_RESULT[A.SD]["read_at"].startswith("2026-12-28") and A.filed_after(A.SD, filed("20261229"))
      and not A.filed_after(A.SD, filed("20261228")) and not A.filed_after(A.SD, {}) and not A.filed_after(A.SD, {"hand_filed": None})
      and not A.filed_after("a_college_with_no_round", filed("20261229")),
      "a record filed by hand on a later day than its round was read back live is outside the round; one filed that day, or by no hand, is not")
swapped = [json.load(open(os.path.join(A.COLLEGE_DIR, "sierra", "records", cn + ".json"), encoding="utf-8")) for cn in ("21524", "21526")]
check(all(x["hand_filed"]["replaces"] and not A.filed_after("sierra", x) and len(A.held(A.at_round("sierra", x))) == 4
          and A.filed_after("sierra", dict(x, hand_filed=dict(x["hand_filed"], replaces=None))) for x in swapped),
      "a record that a later batch filed by hand in place of an earlier read stays inside the round, as the read it replaced (Sierra 21524 and 21526)")


def built(slug):
    with contextlib.redirect_stdout(io.StringIO()):
        return A.plan(slug)


kept = A.printed
A.printed = lambda name: {**kept(name), "programs": [
    {**r, "outcomes": r["outcomes"] + ["An outcome nobody printed."]} if r["key"] == "ACCOUNTING – AS DEGREE" else r
    for r in kept(name)["programs"]]}
try:
    built("rio_hondo")
    stopped = False
except SystemExit as e:
    stopped = "not on its printed lines" in str(e)
finally:
    A.printed = kept
check(stopped, "an outcome that is on no printed line stops the build")

# ── every round as built ─────────────────────────────────────────────────────
out = io.StringIO()
with contextlib.redirect_stdout(out):
    rc = A.main(["--check"])
check(rc == 0, "the records, receipts and SQL of every round match what the builder writes", out.getvalue()[-400:])



def gave_back(slug, cn):
    """True for a record that a later read took a round's outcomes off, because they were another program's
    (kb/_program_records_read_again.py): it holds its own page's outcomes since, or none where no catalog prints the program."""
    return bool((A.READ_AGAIN.replaced(slug, cn) or {}).get("plo_handover"))


EXACT = {"own_page_own_number", "public_view_own_number", "own_page", "section_title_and_award", "public_view_title_and_award"}
seen = collections.Counter()
for rnd, slugs in sorted(A.ROUNDS.items()):
    total, cns = 0, []
    for slug in slugs:
        name = A.COLLEGES[slug]["college"]
        receipt = json.loads(read(A.receipt_path(slug)))
        rows, skipped, counts = receipt["rows"], receipt["skipped"], receipt["counts"]
        total += len(rows)
        cns += [(name, r["control_number"]) for r in rows]
        folder = os.path.join(A.COLLEGE_DIR, slug, "records")
        on_disk = {f[:-5]: json.loads(read(os.path.join(folder, f))) for f in sorted(os.listdir(folder)) if f.endswith(".json")}
        live_only, older = set(A.PAIRS.LIVE_ONLY.get(slug, {})), set(A.PAIRS.LIVE_OLDER.get(slug, ()))
        check(not live_only & set(on_disk) and {r["control_number"] for r in rows if "record_file" in r} == (live_only | older) & {r["control_number"] for r in rows}
              and all(r["record_file"] is None for r in rows if "record_file" in r)
              and all(A.held(on_disk[r["control_number"]]) == [a["text"] for a in r["added"]] and "plo_handover" not in on_disk[r["control_number"]]
                      for r in rows if r["control_number"] in older),
              "%s: a live row with no committed record (%d), or older than a committed one that holds the page's outcomes already (%d), is in the receipt "
              "and the SQL, and gets no record file" % (name, len(live_only), len(older)))
        files = {n: {r["key"]: r for r in P.rows_of(A.printed(n))} for n in
                 {os.path.basename(p)[:-5] for p in receipt["printed_sets"]}}
        bad = []
        for r in rows:
            texts = [a["text"] for a in r["added"]]
            if r["control_number"] in live_only | older:
                p = next(f[r["printed"]] for f in files.values() if r["printed"] in f)
                h, held = {"before": {"outcomes": []}, "added": r["added"]}, texts
            else:
                rec = A.at_round(slug, on_disk[r["control_number"]])
                h, held = rec["plo_handover"], rec["record"]["program"]["outcomes"]
                p = files[os.path.basename(h["source"]["filed_in"])[:-5]][h["source"]["key"]]
            lines = p.get("lines") or [x for s in p["sets"] for x in [s["name"]] + s["outcomes"]]
            printed = " ".join(A.squash(A.MARK.sub("", A.squash(x))) for x in lines)
            if not texts or texts != held or [a["text"] for a in h["added"]] != texts or p.get("cut_after_page") \
                    or not all(A.squash(t) in printed or A.proof(t, lines) for t in texts) or h["before"] != {"outcomes": []} \
                    or r["outcomes_before"] or len(set(texts)) != len(texts):
                bad.append(r["control_number"])
        check(not bad, "%s: every one of the %d outcomes on %d programs stands on a printed line of the set its row names, and "
                       "each row held none" % (name, counts["outcomes_added"], len(rows)), bad[:5])
        flags = [(r["rule"], r["flag"], r["confidence"]) for r in rows]
        check(all(A.FLAG.match(f) and 0 <= c <= 100 and (f, c) == A.RULES[u][:2] for u, f, c in flags)
              and all(c >= 85 for u, _f, c in flags if u in EXACT) and all(c <= 85 for u, _f, c in flags if u not in EXACT),
              "%s: a bare flag and a 0-100 confidence on each row; a match that is not exact never stands above one that is" % name)
        check(all(r.get("why") for r in rows if r["rule"] not in EXACT), "%s: each unsure match gives its reason" % name)
        later, named = {cn for cn, x in on_disk.items() if A.filed_after(slug, x)}, {r["control_number"] for r in rows + skipped}
        check(len(rows) + len(skipped) == counts["records"] == len(on_disk) - len(later) + len(live_only) and all(s["why"] for s in skipped)
              and named == set(on_disk) - later | live_only
              and not {r["control_number"] for r in rows} & {s["control_number"] for s in skipped}
              and counts["left_with_none"] == sum(1 for s in skipped if not s["holds"])
              and sum(counts["left_with_none_by_reason"].values()) == counts["left_with_none"],
              "%s: loaded and left out add up to the round's %d records, each one left out with a reason; %d filed after it are outside it"
              % (name, counts["records"], len(later)))
        left = [s for s in skipped if s["control_number"] in on_disk]
        check(all("plo_handover" not in on_disk[s["control_number"]] or on_disk[s["control_number"]]["plo_handover"]["batch"]
                  != A.batch_of(slug) for s in left)
              and all(len(A.held(A.at_round(slug, on_disk[s["control_number"]]))) == s["holds"] for s in left),
              "%s: a record that holds outcomes keeps exactly what it held" % name)
        load, _ = C.load_rows(name)
        by = {r["control_number"]: r for r in load}
        want = {r["control_number"]: {"batch": A.batch_of(slug), "flag": r["flag"], "confidence": r["confidence"],
                                      "application": A.RULES[r["rule"]][2]} for r in rows if r["control_number"] not in older}
        here, bare = [cn for cn in want if cn in by and not gave_back(slug, cn)], [cn for cn in want if cn in by and gave_back(slug, cn)]
        check((here or not rows) and all(by[cn]["checks"].get("plo_handover") == want[cn] for cn in here)
              and all(not C.before_plo_handover(name, by[cn])["record"]["program"]["outcomes"] for cn in here)
              and all("plo_handover" not in by[cn]["checks"] and by[cn]["record"]["program"]["outcomes"] == A.held(on_disk[cn]) for cn in bare)
              and all(not set(A.held(on_disk[cn])) >= {a["text"] for r in rows if r["control_number"] == cn for a in r["added"]} for cn in bare),
              "%s: a later college load posts the batch, flag and confidence again, and knows the row held none; a record that has given "
              "them back since (%d) posts none of the three" % (name, len(bare)))
        check(receipt["live_select_expected"] == {"rows": len(rows), "with_outcomes": len(rows), "outcomes": counts["outcomes_added"]}
              and receipt["batch"] in receipt["live_select"] and receipt["batch"] in receipt["undo"]
              and receipt["live_check_before"]["rows_with_no_outcome"] >= len(rows)
              and (receipt["live_select_result"] is None) == (receipt["status"] != "applied"),
              "%s: the receipt carries the live check, the read-back and its undo" % name)
        seen[slug] = len(rows)

    sql, back = read(A.paths(rnd)["migration"]), read(A.paths(rnd)["rollback"])
    code = "\n".join(l for l in sql.split("\n") if not l.startswith("--"))
    undo = "\n".join(l for l in back.split("\n") if not l.startswith("--"))
    check(sql.startswith("-- declared-rows: public.program_requirement_records %d\n" % total)
          and back.startswith("-- declared-rows: public.program_requirement_records %d\n" % total)
          and not SM.count_lint(sql) and not SM.count_lint(back) and not SM.transaction_control(sql),
          "round %d declares its %d rows, both ways, and opens no transaction of its own" % (rnd, total))
    check(code.count("|| v.added") == 1 and "g.n = %d " % total in code and "(select count(*) from u) = %d" % total in code
          and code.count("= '[]'::jsonb") == 2 and "::int::text::json" in code
          and not re.search(r"\b(delete|truncate|drop|insert|alter)\b", re.sub(r"'(?:[^']|'')*'", "''", code), re.I),
          "round %d appends to rows that hold none, all %d or none, and does nothing else" % (rnd, total))
    check(all("(%s, %s, " % (A._q(c), A._q(n)) in code for c, n in cns) and len(set(cns)) == total,
          "round %d names each record once" % rnd)
    given = {A.COLLEGES[s]["college"] for s in slugs} & {c for c, _n in cns}
    check(all(("t.checks->'plo_handover'->>'batch' = '%s'" % A.batch_of(s) in undo) == (A.COLLEGES[s]["college"] in given) for s in slugs)
          and undo.count("t.record->'program'->'outcomes' = v.after") == len(given) == undo.count("::int::text::json")
          and all("(%s, " % A._q(n) in undo for _c, n in cns),
          "round %d: one undo statement for each college that took a row, by its batch, only while the row is as the load left it" % rnd)

# ── a record as it stood before its round: what a test that pins it to an older receipt compares ──
def less(x):
    x = json.loads(json.dumps(x))
    (x if "plo_handover" in x else x["checks"]).pop("plo_handover")
    x["record"]["program"]["outcomes"] = []
    return x


def block(x):
    return x["plo_handover"] if "plo_handover" in x else x["checks"]["plo_handover"]


ITS_OWN = {     # one other word about the outcomes, their source or their flag: the record comes back whole
    "an outcome's words": lambda x: x["record"]["program"]["outcomes"].__setitem__(0, "Another outcome."),
    "one more outcome": lambda x: x["record"]["program"]["outcomes"].append("One more outcome."),
    "an outcome gone": lambda x: x["record"]["program"]["outcomes"].pop(),
    "the flag": lambda x: block(x).update(flag="another_flag"),
    "the confidence": lambda x: block(x).update(confidence=99),
    "the batch": lambda x: block(x).update(batch="another_batch"),
    "a field the round does not write": lambda x: block(x).update(note="added by hand"),
    "the block gone": lambda x: (x if "plo_handover" in x else x["checks"]).pop("plo_handover"),
    "another record's number": lambda x: x.update(control_number="00000"),
}
SOURCE = {k: (lambda x, k=k: x["plo_handover"]["source"].update({k: "another"})) for k in ("address", "heading", "printed_title", "key", "filed_in")}
for slug in A.ROUNDS[5]:
    name, every = A.COLLEGES[slug]["college"], A.receipt_blocks(slug)
    blocks = {cn: b for cn, b in every.items() if not gave_back(slug, cn)}
    folder = os.path.join(A.COLLEGE_DIR, slug, "records")
    files = {f[:-5]: json.loads(read(os.path.join(folder, f))) for f in sorted(os.listdir(folder)) if f.endswith(".json")}
    posted = {str(r["control_number"]): r for r in C.load_rows(name)[0]}
    check(len(every) == seen[slug] and all(A.before_round(slug, x[cn]) == less(x[cn]) for x in (files, posted) for cn in blocks)
          and all(A.before_round(slug, x[cn]) is x[cn] for x in (files, posted) for cn in x if cn not in blocks),
          "%s: less what its receipt says the round added, each of the %d records is as it stood, as a file and as the load posts it; "
          "every other record, one that has given them back since included (%d), is handed back untouched" % (name, len(blocks), len(every) - len(blocks)))
    cn, taken_off = max(blocks, key=lambda c: (len(blocks[c]["added"]), c)), []
    for x, edits in ((files[cn], {**ITS_OWN, **SOURCE}), (posted[cn], ITS_OWN)):
        for what, edit in edits.items():
            y = json.loads(json.dumps(x))
            edit(y)
            if A.before_round(slug, y) is not y:
                taken_off.append(what)
        y = json.loads(json.dumps(x))
        y["record"]["program"]["total_units"] = {"min": 1, "max": 1}
        y["title"] = "Another title"
        check(A.before_round(slug, y) == less(y) != less(x), "%s %s: a change anywhere else stays on the record" % (name, cn))
    check(not taken_off, "%s %s: outcomes, a source or a flag that the receipt does not give the record are never taken off" % (name, cn), taken_off)
check(A.before_round("sierra", files[cn]) is files[cn] and A.before_round("not_a_college", files[cn]) is files[cn],
      "a record of another college, or of one with no receipt, is given back untouched")

# ── the cases that would file a wrong set ────────────────────────────────────
def row_of(slug, cn):
    return next(r for r in json.loads(read(A.receipt_path(slug)))["rows"] if r["control_number"] == cn)


# De Anza's ten shared pages: the page's set is the advanced certificate's.
energy, page = row_of("de_anza", "19532"), {r["control_number"]: r for r in A.printed("de_anza")["programs"]}["19531"]
check(energy["rule"] == "public_view_own_number" and len(energy["added"]) == 2 and len(page["outcomes"]) == 3
      and {r["rule"] for r in json.loads(read(A.receipt_path("de_anza")))["rows"] if r["control_number"] in
           ("19521", "19532", "19846", "30931", "30944", "31504", "35922")} == {"public_view_own_number"},
      "De Anza's Energy Management certificate takes its own two outcomes, not the three its shared page prints for the other")
# Rio Hondo: the title and the award both have to be the record's.
rio = json.loads(read(A.receipt_path("rio_hondo")))
rio_recs, rio_rows = A.records("rio_hondo"), {r["key"]: r for r in A.printed("rio_hondo")["programs"]}
wrong, bare = [], {r["control_number"] for r in rio["rows"] if gave_back("rio_hondo", r["control_number"])}
for r in rio["rows"]:
    if r["control_number"] in bare:             # a later read took the other program's page off it, so it has no section left
        continue
    head = A.RH_HEADING.match(A.squash(rio_recs[r["control_number"]]["record"]["program"]["section_heading"]))
    p = rio_rows[r["printed"]]
    if (A.title_key(head.group(1)) == A.title_key(p["title"]) and A.award_kind(r["award"]) in A.RH_AWARDS[p["award"]]) \
            != (r["rule"] in ("section_title_and_award", "section_printed_twice")):
        wrong.append(r["control_number"])
check(set(wrong) <= {"37869"} and bare == {"33785"}, "Rio Hondo: a row without its own flag has the section's exact title and award; Social Work, "
      "which held the transfer degree's page, has given it back", [wrong, bare])
check({s["control_number"] for s in rio["skipped"]} >= {"45795", "32258"},
      "Rio Hondo: the bachelor's degree's set is not filed on the A.S. degree, nor Physics 2.0's on Physics")
fire = row_of("rio_hondo", "37869")
check(fire["flag"] == "outcomes_printed_twice_and_differ" and not any("EMS care" in a["text"] for a in fire["added"]),
      "Rio Hondo: the fire academy takes the six outcomes about fire, not the medical technician's nine")
# Santiago Canyon: the two Accounting sets carry each other's name.
check([row_of("santiago_canyon", cn)["flag"] for cn in ("11858", "21631")] == ["outcome_set_named_for_another_program"] * 2
      and row_of("santiago_canyon", "38281")["flag"] == "outcomes_view_gives_another_control_number",
      "Santiago Canyon: a set named for another award, and a program under another number, each say so")

# San Diego College of Continuing Education: a department's list, never passed for a program's own.
sd_doc, sd_rows = A.printed(A.SD), json.loads(read(A.receipt_path(A.SD)))["rows"]
sd_sets = {r["key"]: r["outcomes"] for r in P.rows_of(sd_doc)}
sd_recs = A.records(A.SD)
sd_codes = {cn: {c.get("code") for b in rec["record"].get("blocks") or [] for c in b.get("courses") or []} for cn, rec in sd_recs.items()}
check(len(sd_rows) == 100 and {r["flag"] for r in sd_rows} == {"outcomes_set_by_the_department"}
      and all(r["confidence"] <= 50 and r["printed"] in r["why"] and r["address"] == "https://slo.sdcce.edu/" for r in sd_rows)
      and all(sd_recs[r["control_number"]] is not None and {a["text"] for a in r["added"]} <= set(sd_sets[r["printed"]]) for r in sd_rows),
      "San Diego: every program takes its own department's outcomes under the department's flag, at 50 or less, and the row names the department")
sd_text = {r["control_number"]: " ".join(a["text"] for a in r["added"]) for r in sd_rows}
sd_area = {r["control_number"]: re.search(r"lists it under (.+?), in the department", r["why"]).group(1) for r in sd_rows}
check(all(("the CNA course" in t) == ("HLTH 605" in sd_codes[cn]) for cn, t in sd_text.items())
      and all(("food/nutrition course" in t) == (sd_area[cn] == "Hospitality & Culinary Arts")
              and ("fashion production course" in t) == (sd_area[cn] == "Clothing & Textiles") for cn, t in sd_text.items())
      and sum("the CNA course" in t for t in sd_text.values()) == 4,
      "San Diego: an outcome that names a course or a kind of program is only on the programs that have it (the CNA course on four)")
check(sorted(r["control_number"] for r in sd_rows if r["confidence"] == 30) == sorted(A.SD_NOT_NAMED)
      and all("(Personal Care Assistant/Caregiver, Nursing Assistant (NA) Training, Nurse Assistant Acute Care, Nurse Assistant "
              "Rehabilitative, Nurse Assistant in Behavioral Health)" in r["mission"] for r in P.rows_of(sd_doc) if r["key"] == "Healthcare Careers (HCC)"),
      "San Diego: the four healthcare programs the department's page does not name carry the lower confidence")
sd_areas = sd_doc["catalog"]["areas"]
check(A.area_of("Brake/Suspension and Light Service Technician Program", sd_areas)["area"] == "Automotive"
      and A.area_of("ESL Pronunciation", sd_areas)["area"] == "English as a Second Language"
      and A.area_of("Full Stack Web Developer", sd_areas)["area"] == "Digital Media & Programming"
      and A.area_of("Welding", sd_areas) is None,
      "San Diego: a program is found by its whole name in one of the catalog's lists, over a line break too, and part of a name finds none")

# Antelope Valley and Contra Costa: a page two records share gives neither of them its outcomes alone.
av = {r["control_number"]: r for r in json.loads(read(A.receipt_path("antelope_valley")))["rows"]}
av_view = {p["key"]: p for p in A.printed("antelope_valley_public_view")["programs"]}
check([(av[cn]["rule"], av_view[av[cn]["printed"]]["control_number"]) for cn in ("30661", "33010", "46238")]
      == [("public_view_own_number", cn) for cn in ("30661", "33010", "46238")] and "35818" not in av,
      "Antelope Valley: Mathematics and Physics each take the set the public view gives their own number, not their newer "
      "version's page; Chemistry, which has no live row, takes none")
ph = row_of("contra_costa", "36057")
check((ph["confidence"], ph["flag"]) == (65, "outcomes_of_the_programs_newer_version") and "46301" in ph["why"]
      and row_of("contra_costa", "46301")["confidence"] == 95 and len(row_of("contra_costa", "07603")["added"]) == 4,
      "Contra Costa: the earlier Public Health degree says whose page it is; where the page prints the certificate's paragraph, "
      "the A.S. degree takes its own four outcomes from the view")
# Merced: two programs under one number, another body's standards, and letters typed before the outcomes.
me = {r["control_number"]: r for r in json.loads(read(A.receipt_path("merced")))["rows"]}
me_view = {p["key"]: p for p in A.printed("merced_public_view")["programs"]}
check(me_view[me["40215"]["printed"]]["title"] == "Agriculture Plant Science (AS-T)"
      and me_view[me["40072"]["printed"]]["title"] == "Agriculture Animal Science (AS-T)"
      and me["40072"]["flag"] == "outcomes_view_gives_another_control_number" and "40858" not in me,
      "Merced: of the two programs the view numbers 40215, the title says which is whose, and the second one says its number is another's")
check([a["text"] for a in me["40932"]["added"]] == ["Demonstrate entry level computer technology skills for employment."]
      and [a["text"] for a in me["40854"]["added"]][3] == "Develop scientific literacy." and len(me["32987"]["added"]) == 4,
      "Merced: another body's rubric is no outcome of the program; a typed letter comes off; an outcome typed twice is filed once")
# Glendale: the older of two rows of one number, and live rows with no committed record.
gl = {r["control_number"]: r for r in json.loads(read(A.receipt_path("glendale_community")))["rows"]}
gl_view = {p["key"]: p for p in A.printed("glendale_community_public_view")["programs"]}
check(all(len(gl[cn]["added"]) == n for cn, n in (("24327", 2), ("24377", 2), ("38973", 2), ("40846", 3), ("40847", 3)))
      and gl_view[gl["32199"]["printed"]]["start_term"] == "Fall 2025" and "32267" not in gl and "46051" not in gl,
      "Glendale: five live rows with no committed record take their own sets; the newest version of a program is the one read")
# San Francisco: a list over two pages, a heading the PDF breaks, and one list for a program's options.
sf_doc, sf_receipt = A.printed(A.SF), json.loads(read(A.receipt_path(A.SF)))
sf = {r["control_number"]: r for r in sf_receipt["rows"]}
sf_key = {r["key"]: r for r in sf_doc["programs"]}
check(len(sf["41637"]["added"]) == 4 and sf["40206"]["printed"] == "2026-27 p.247 Electrocardiography Technician – AS Degree"
      and sf["37601"]["address"].endswith("catalog-2025-2026.pdf#page=229") and len(sf["05491"]["added"]) == 18
      and {sf[cn]["confidence"] for cn in ("17614", "17615", "17616", "17617", "17618", "17619", "19040", "19855", "36958", "36959")} == {75},
      "San Francisco: a list read over its page's end is whole; a program of the older edition is read from it; an option says its list is the program's")
check(all((A.set_title(sf_key[r["printed"]]["title"]), sf_key[r["printed"]]["award"]) == (A.set_title(r["title"]), A.SF_AWARDS[A.award_kind(r["award"])])
          for r in sf.values() if r["rule"] == "own_page" and r["control_number"] != "36081")
      and any(r.get("cut_after_page") for r in sf_doc["programs"])
      and {s["control_number"] for s in sf_receipt["skipped"] if not s["holds"]} == {"19037", "46360"},
      "San Francisco: a row at 90 has the list's own title and award; a list cut by a page not read is never loaded")

# Round 4: a page with no public view beside it. The control number it prints decides, or else its own title and award.
for slug in A.ROUNDS[4]:
    page_of, r4 = {r["key"]: r for r in A.printed(slug)["programs"]}, json.loads(read(A.receipt_path(slug)))
    reviewed = A.PAIRS.PAGE.get(slug, {})
    odd = [r["control_number"] for r in r4["rows"] if r["rule"] == "own_page" and r["control_number"] not in reviewed
           and not (A.page_title(page_of[r["printed"]]["title"]) == A.page_title(r["title"])
                    and A.award_kind(r["award"]) in A.page_kinds(page_of[r["printed"]]["award"], page_of[r["printed"]]["title"]))]
    odd += [r["control_number"] for r in r4["rows"] if r["rule"] == "own_page_own_number"
            and page_of[r["printed"]]["control_number"] != r["control_number"]]
    check(not odd and all(A.page_key(page_of[r["printed"]]["address"]) == A.page_key(r["address"]) for r in r4["rows"]),
          "%s: a row at 95 has its page's own number, and one at 90 its title and award, or a session read the two side by side" % slug, odd)
    short = {r["control_number"]: r for r in r4["rows"] if len(r["added"]) < len(page_of[r["printed"]]["outcomes"])}
    check(all("is left out, because" in (r["why"] or "") for r in short.values())
          and set(reviewed) | set(A.PAIRS.PAGE_LEFT.get(slug, {})) <= {r["control_number"] for r in r4["rows"] + r4["skipped"]},
          "%s: a row that takes less than its page's set says which outcome it leaves out, and each reading names a record" % slug, short)
re_rows = {r["control_number"]: r for r in json.loads(read(A.receipt_path("reedley")))["rows"]}
re_left = {s["control_number"]: s["why"] for s in json.loads(read(A.receipt_path("reedley")))["skipped"] if not s["holds"]}
check(len(re_rows["46224"]["added"]) == 5 and not any(a["text"].endswith("hazards inv") for a in re_rows["46224"]["added"])
      and [re_rows[cn]["confidence"] for cn in ("19364", "46450", "33687", "46449")] == [65, 90, 65, 90]
      and {cn for cn, why in re_left.items() if why == A.PAGE_BLANK} == {"30465", "32695", "33546", "33583", "35948", "43050"}
      and re_left["32018"] == A.PAIRS.PAGE_LEFT["reedley"]["32018"],
      "Reedley: a cut line stays out, the newer of two numbers takes the page at 90, a dash is no outcome, and Physics takes nothing "
      "from Physical Science's page")
r4_of = {slug: {r["control_number"]: r for r in json.loads(read(A.receipt_path(slug)))["rows"]} for slug in A.ROUNDS[4]}
sa, ha = r4_of["santa_ana"], r4_of["hartnell"]
check([sa[cn]["confidence"] for cn in ("32395", "35674", "45342", "04244", "46226", "32989", "40653", "32959")] == [95, 95, 95, 60, 95, 95, 50, 50]
      and [a["text"][:11] for a in sa["32395"]["added"]] == ["Students wh", "Students in", "Students in"],
      "Santa Ana: the page's own control number settles a title the state shortens; a transfer degree's page, and a set about something else, "
      "stand lower; three outcomes typed on one line are three")
check(len(r4_of["merritt"]) == 70 and {"32928", "38648"} <= set(r4_of["merritt"])
      and [r4_of["cuesta"][cn]["confidence"] for cn in ("31857", "42763")] == [65, 90]
      and not {"04171", "18365", "30929", "35184", "46291", "46292"} & set(r4_of["irvine_valley"]),
      "Merritt's two pages named by a word are read; at Cuesta the version students are finishing stands under the newer one; at Irvine Valley "
      "a page with a dot for an outcome fills nothing")
check([a["text"] for a in ha["11803"]["added"]][1].endswith("healthy crop in an area of study.")
      and len(ha["40261"]["added"]) == 1 and "Activities fee" not in ha["40261"]["added"][0]["text"]
      and len(ha["19719"]["added"]) == 1 and "cut short" in ha["19719"]["why"],
      "Hartnell: an outcome over two lines is whole, a note on fees under it is no part of it, and a sentence cut short stays out")
fh = {r["control_number"]: [a["text"] for a in r["added"]] for r in json.loads(read(A.receipt_path("foothill")))["rows"]}
check([cn for cn, ts in fh.items() if any("(Cybersecurity certificate)" in t for t in ts)] == ["41328"]
      and [cn for cn, ts in fh.items() if any("Residential Wireman students" in t for t in ts)] == ["39838"],
      "Foothill: of a set above several awards, an outcome that names one certificate is that certificate's alone")

# Round 5: one list for a department. The college itself puts the program there, and no other department's list is used.
r5 = {slug: json.loads(read(A.receipt_path(slug))) for slug in A.ROUNDS[5]}
got5 = {slug: {r["control_number"]: r for r in rc["rows"]} for slug, rc in r5.items()}
left5 = {slug: {s["control_number"]: s["why"] for s in rc["skipped"] if not s["holds"]} for slug, rc in r5.items()}
for slug, rows5 in got5.items():
    lists, recs5, stray, short = {r["key"]: r for r in A.departments_of(slug)}, A.records(slug), [], []
    pages = {A.program_key(d["address"]) for d in lists.values() if d["address"]} if slug != "el_camino" else set()
    for cn, r in rows5.items():
        d, rec, at = lists[r["printed"]], recs5[cn], A.program_key(recs5[cn].get("source_url"))
        above = max((u for u in pages if (at + "/").startswith(u + "/")), key=len, default=None)
        by_list = at in {A.program_key(p["address"]) for p in d["programs"] if p.get("address")} or A.listed_in(
            d, A.PAIRS.LISTED_AS.get(slug, {}).get(cn) or rec["title"], A.award_kind(rec["award"]))
        if not (cn in A.PAIRS.DEPARTMENT.get(slug, {}) or (above == A.program_key(d["address"]) if above else by_list)):
            stray.append(cn)
        if len({A.same_text(t) for t in d["outcomes"]}) != len(r["added"]) + len({x for x in re.findall(r"outcome (\d+) is left out", r["why"])}):
            short.append(cn)
    check(not stray and not short, "%s: each of the %d rows takes the list of the department the college puts it in, whole but for the outcomes its "
                                   "reason names" % (slug, len(rows5)), (stray[:5], short[:5]))
    check(all((r["confidence"] == 75) == bool(lists[r["printed"]].get("covers")) or r["rule"] not in ("department_set", "department_set_for_all_awards")
              for r in rows5.values()) and {r["flag"] for r in rows5.values() if r["rule"] in ("department_set", "department_set_for_all_awards",
                                                                                               "department_set_program_not_named")} == {"outcomes_set_by_the_department"},
          "%s: a row stands at 75 only where the college says that its list is for the department's degrees and certificates" % slug)
key5 = {(slug, cn): r["printed"] for slug, rows5 in got5.items() for cn, r in rows5.items()}
check([key5["sierra", cn] for cn in ("07974", "10509", "19206")] == ["buildingindustries", "advanced-manufacturing", "thea"]
      and got5["sierra"]["39208"]["confidence"] == 30 and set(left5["sierra"]) == {"17979", "09789", "10862"},
      "Sierra: of two drafting programs of one old name, each takes its own department's list; Physics for the UC pathway says the list does not name it")
check(key5["mt_san_jacinto", "43826"] == "allied-health: Medical Laboratory Technician" and got5["mt_san_jacinto"]["43826"]["confidence"] == 65
      and not any("nursing assistant" in a["text"] for a in got5["mt_san_jacinto"]["43826"]["added"])
      and [got5["mt_san_jacinto"][cn]["confidence"] for cn in ("44373", "39080", "04404", "32397")] == [75, 30, 30, 50],
      "Mt. San Jacinto: the laboratory certificate takes the laboratory's list of the five Allied Health prints, not the nursing assistant's")
check([key5["victor_valley", cn] for cn in ("40891", "35831", "40909", "37290")] == ["kinesiology-dance", "kinesiology", "emergency-medical-certification",
                                                                                  "emergency-medical-services"]
      and {cn for cn, r in got5["victor_valley"].items() if r["confidence"] != 75} == {"44878"} and set(left5["victor_valley"]) == {"33025"},
      "Victor Valley: a department whose name begins with another's keeps its own list; one page without the college's words stands at 50")
check([key5["el_camino", cn] for cn in ("02487", "02485", "02513", "32141", "19529")] == ["Marketing", "Business Management", "Foreign Languages",
      "Earth Sciences - Geology, Geography, Oceanography", "Childhood Education"]
      and {cn for cn, r in got5["el_camino"].items() if r["confidence"] == 30} == {"15492", "38839", "38948", "42541", "41383", "08636", "19885", "02489"}
      and key5["el_camino", "02489"] == "Office Administration: Management Option"
      and "Allied Health" in left5["el_camino"]["43963"] and "AA degree" in left5["el_camino"]["31319"],
      "El Camino: Marketing takes Marketing's list and French the one for languages; a certificate takes nothing from an outcome for the AA degree")
check(key5["ca_ada", "07252"] == "biologicalsciences" and left5["ca_ada"]["15051"] == A.DEPARTMENT_EMPTY and key5["ca_ada", "05711"] == "theatrearts"
      and len({key5["ca_ada", cn] for cn in ("18648", "18650", "18652")}) == 3 and got5["ca_ada"]["18650"]["confidence"] == 85,
      "Cañada: Theater Costuming is Fashion's program, whose page prints none, so it takes nothing from Theatre Arts")
text5 = {(slug, cn): " ".join(a["text"] for a in r["added"]) for slug, rows5 in got5.items() for cn, r in rows5.items()}
check(not any(a["text"][0] in "•-–*" for rows5 in got5.values() for r in rows5.values() for a in r["added"]), "a bullet a page prints as text is no part of an outcome")
two = {"departments": [A.P.row(key=k, title=k, department=k, address="https://x.edu/%s/" % k, lines=["L", o], outcomes=[o], page_sha256="0",
                               programs=[{"title": "Dance", "award": "AA"}, {"title": k, "award": "AA"}]) for k, o in (("Kinesiology", "Move."), ("Theater", "Act."))]}
A.printed = lambda name: two
got, skips = A.match_by_department("ca_ada", {"1": {"title": "Dance", "award": "A.A. Degree", "source_url": "https://y.edu/dance"},
                                              "2": {"title": "Theater", "award": "A.A. Degree", "source_url": "https://y.edu/t"},
                                              "3": {"title": "Theater", "award": "Certificate of Achievement", "source_url": "https://y.edu/c"},
                                              "4": {"title": "Costuming", "award": "A.A. Degree", "source_url": "https://x.edu/Theater/costuming/"}})
A.printed = kept
check(set(got) == {"2"} and got["2"][2]["outcomes"] == ["Act."] and skips == {"1": A.DEPARTMENT_UNKNOWN, "3": A.DEPARTMENT_UNKNOWN, "4": A.DEPARTMENT_UNREAD},
      "a title two departments list, an award no list names, and a program its own department's list leaves out: each waits, and none takes a list", (got, skips))
for slug, table in ((s, A.PAIRS.ONLY[s]) for s in ("sierra", "victor_valley", "el_camino")):
    printed5 = " ".join(o for r in A.departments_of(slug) for o in r["outcomes"])
    wrong = [(words, cn) for words, _whom, theirs in table for (s, cn), t in text5.items() if s == slug and (words in t) != (cn in theirs)]
    check(not wrong and all(words in printed5 for words, _whom, _theirs in table) and "Creative Writing: " not in text5["el_camino", "02524"]
          and "Cosmetology Fundamentals" not in text5["victor_valley", "43299"] and len(got5["sierra"]["35101"]["added"]) == 3,
          "%s: an outcome whose own words name another program or award is on that program's records alone" % slug, wrong[:5])
A.printed = lambda name: {**kept(name), "departments": [{**r, "outcomes": r["outcomes"] + ["An outcome nobody printed."]} for r in kept(name)["departments"]]}
try:
    built("ca_ada")
    stopped = False
except SystemExit as e:
    stopped = "not on its printed lines" in str(e)
finally:
    A.printed = kept
check(stopped, "a department's outcome that is on no printed line stops the build")

# Round 6: lists a session read line by line. kb/program_outcomes_places/<slug>.json says where each stands and which record it is for.
on_file = lambda slug, cn: json.loads(read(os.path.join(A.COLLEGE_DIR, slug, "records", cn + ".json")))


def rows_by_place(rnd):
    """A round read by place, college by college: (the rows it adds to, the reasons of the records left with none, the outcomes added, the
    printed rows they come from). What holds for every college of such a round is checked here."""
    receipts = {slug: json.loads(read(A.receipt_path(slug))) for slug in A.ROUNDS[rnd]}
    got = {slug: {r["control_number"]: r for r in rc["rows"]} for slug, rc in receipts.items()}
    left = {slug: {s["control_number"]: s["why"] for s in rc["skipped"] if not s["holds"]} for slug, rc in receipts.items()}
    text = {slug: {cn: [a["text"] for a in r["added"]] for cn, r in rows.items()} for slug, rows in got.items()}
    page = {slug: {cn: {p["key"]: p for p in A.printed(slug)["programs"]}[r["printed"]] for cn, r in rows.items()} for slug, rows in got.items()}
    for slug, rows in got.items():
        doc, recs, odd = P.places(slug), A.records(slug), []
        given = {p["record"]: p for place in doc["lists"] for p in place["programs"]}
        names = {cn: (A.page_title(x["title"]), A.award_kind(x["award"])) for cn, x in recs.items()}
        alike = collections.Counter(names.values())
        for cn, r in rows.items():
            p, told = page[slug][cn], given[cn].get("rule")
            title_and_award = not p["control_number"] and A.page_title(p["title"]) == names[cn][0] and names[cn][1] in A.page_kinds(p["award"], p["title"])
            if r["rule"] != ("own_page_own_number" if p["control_number"] == cn else told or ("own_page" if title_and_award and alike[names[cn]] == 1 else None)) \
                    or r.get("why") != given[cn].get("why") or (told and not r["why"]) or not all(
                        any(x in said for said in (" ".join(p["named"]), P.joined(p["named"], set())))
                        for x in (p["title"], p["award"] or "", p["control_number"] or "")):
                odd.append(cn)
        check(not odd and set(given) == set(rows), "%s: a row at 95 has the control number its page prints, one at 90 the page's title and award with no second "
              "record of them, and any other the rule and the reason a session gave it" % slug, odd)
        marked = [(cn, x[:60]) for cn, xs in text[slug].items() for x in xs if P.PLACE_LABEL.search(x) or P.PLACE_MARK.match(x) or H.OUTCOME_LABEL.match(x)
                  or H.heading_only(x) or P.PLACE_HEAD.match(x) or x.endswith(":")]
        reasons = {**doc["without"], **{cn: A.OUTSIDE + why for cn, why in (doc.get("outside") or {}).items()}}
        check(not marked and {cn: why for cn, why in left[slug].items() if why != A.NOT_LIVE} == {
            cn: why for cn, why in reasons.items() if cn not in A.PAIRS.LIVE_LACKS.get(slug, ())},
              "%s: no outcome is a heading or keeps its number or its label, and each record left with none has a reason of its own" % slug, marked)
    return got, left, text, page


got6, left6, text6, page6 = rows_by_place(6)
no_row = {slug: sorted(cn for cn, why in left6[slug].items() if why == A.NOT_LIVE) for slug in left6}
check(no_row.pop("miracosta") == ["05143", "07862", "46055"] and not any(no_row.values()),
      "MiraCosta: three records with no live row take nothing", no_row)
getc = {"mendocino": ("36789", "#page=81", "#page=150", 5, 80), "cosumnes_river": ("45203", "#page=95", "#page=377", 11, 90)}
check(all(on_file(slug, cn)["source_url"].endswith(courses) and page6[slug][cn]["address"].endswith(own) and len(text6[slug][cn]) == n
          and got6[slug][cn]["confidence"] == c for slug, (cn, courses, own, n, c) in getc.items())
      and not any("Programs of Study" in x for x in page6["cosumnes_river"]["45203"]["lines"]),
      "Cal-GETC at Mendocino and Cosumnes River: the record names the chart of courses, and the certificate's own section prints its outcomes many pages later")
check(A.recheck_reason("miracosta", "05130", left6["miracosta"]["05130"]) == "only_another_programs_set_is_printed" and A.held(on_file("miracosta", "05130")) == []
      and len(A.held(on_file("miracosta", "22002"))) == 6 and on_file("miracosta", "22002")["title"] == on_file("miracosta", "05130")["title"],
      "MiraCosta: the Licensed Vocational Nursing degree takes nothing from the certificate of that name, whose list the page prints under the certificate")
check({cn for cn, r in got6["los_angeles_trade_technical"].items() if "record_file" in r} == {"08481", "21852"} == A.PAIRS.LIVE_OLDER["los_angeles_trade_technical"],
      "Los Angeles Trade-Technical: two live rows older than their committed records take the outcomes those records hold")


def one_section(a, b):
    """True where two records of one kind of award were read from one printed section: its heading, and its page or its courses."""
    said = [(re.sub(r"[^a-z0-9]+", "", (x["record"]["program"].get("section_heading") or "").lower()), A.award_kind(x["award"])) for x in (a, b)]
    codes = [[c.get("code") for block in x["record"].get("blocks") or [] for c in block["courses"]] for x in (a, b)]
    return said[0] == said[1] and bool(said[0][0]) and (a["source_url"] == b["source_url"] or bool(codes[0]) and codes[0] == codes[1])


# Each was read from a page that prints another program, which holds the page's list on a record of its own: a second certificate of one
# title, a degree the college prints under a new name, and the older of two versions. The first two stood in this round until it was checked.
# S881 took the page off the last two (the batch reread_20261231_namesake), because their catalogs print the newer version alone.
owned = {"los_angeles_trade_technical": ("10405", "31059", 3), "santa_rosa_junior": ("32298", "46305", 3), "cosumnes_river": ("30720", "42792", 5)}
for slug, (cn, owner, n) in owned.items():
    why, now = left6[slug][cn], on_file(slug, cn)
    check(owner in why and A.recheck_reason(slug, cn, why) == "only_another_programs_set_is_printed" and not A.held(now)
          and len(A.held(on_file(slug, owner))) == n and (one_section(now, on_file(slug, owner)) if cn == "10405" else bool(A.read_again(slug, cn)) and not now["record"]["blocks"]),
          "%s: %s was read from the section of %s and takes nothing from it" % (slug, cn, owner), why)
shared = [(slug, cn, n) for slug, rows6 in got6.items() for recs6 in (A.records(slug),) for cn in rows6 for n, x in recs6.items()
          if n not in (cn, owned.get(slug, [""])[0]) and x.get("record") and one_section(recs6[cn], x)]
check(shared == [("mendocino", "10593", "03441")],
      "no program of the round was read from the section of another with its kind of award, but for the instrumental option of Mendocino's one degree in Music", shared)
shasta = got6["shasta"]
sets = {start: [cn for cn, r in shasta.items() if r["title"].startswith(start)] for start in ("University Studies", "General Studies -")}
check([len(cns) for cns in sets.values()] == [9, 9] and len({tuple(text6["shasta"][cn]) for cn in sets["University Studies"]}) == 1
      and {len({tuple(text6["shasta"][cn]) for cn in sets["General Studies -"] if cn != "18625"})} == {1}
      and {shasta[cn]["confidence"] for cns in sets.values() for cn in cns} == {65, 75} and shasta["18625"]["confidence"] == 65,
      "Shasta: the emphases of one degree share the list the catalog prints for the degree; the one with a page of its own, under another name, takes that page's", sets)
check([left6["cosumnes_river"].get(cn) for cn in ("12790", "12725")] == [A.PAGE_EMPTY] * 2, "Cosumnes River: Chemistry's own page prints none")
bio = page6["los_angeles_pierce"]["46459"]
check(len(text6["los_angeles_pierce"]["46459"]) == 6 and "Quality:" in bio["lines"] and not any("Quality:" in t for t in text6["los_angeles_pierce"]["46459"])
      and max(len(a["lines"]) for a in got6["los_angeles_pierce"]["46459"]["added"]) == 13,
      "Los Angeles Pierce: the name of a group inside a list stays with the printed lines and in no outcome; one outcome runs over thirteen lines")
crime, crime_page = text6["los_angeles_pierce"]["46477"], page6["los_angeles_pierce"]["46477"]
check(len(crime) == 4 and crime_page["address"].endswith("#page=153") and crime_page["control_number"] == "46477" and crime[2].startswith("Promote ethical")
      and not any(x.strip().isdigit() or "GENERAL CATALOG" in x for x in crime_page["lines"]) and not left6["los_angeles_pierce"],
      "Los Angeles Pierce: Forensics, on a page the whole catalog's read left out, was read by its section alone; its list runs over the page's end, and the page's "
      "foot and head are in none of its lines", crime_page["lines"])
check(sum(len(ts) for ts in text6["sacramento_city"].values()) == 70 and sum("180°" in t for ts in text6["sacramento_city"].values() for t in ts) == 1
      and not any("\ufffd" in t for by in text6.values() for ts in by.values() for t in ts),
      "Sacramento City: the degree sign the PDF's text breaks is whole, and no broken letter stands in any outcome")
check(page6["ohlone"]["36031"]["lines"][1].startswith("1. Analyze") and text6["ohlone"]["36031"][0].endswith("including poems, short stories, essays, novels, and plays."),
      "Ohlone: a number the PDF's text sets at the end of an item's first line is no part of the outcome")
check(page6["san_diego_city"]["09461"]["lines"][0].endswith("Program will be able to:") and text6["san_diego_city"]["09461"][0].startswith("Demonstrate preparedness"),
      "San Diego City: the heading and its lead-in end where the first outcome begins, on one printed line")
check([got6["copper_mountain"][cn]["rule"] for cn in ("14751", "18519", "18520")] == ["own_page_set_of_the_program"] * 3
      and A.recheck_reason("copper_mountain", "43854", left6["copper_mountain"]["43854"]) == "only_another_programs_set_is_printed"
      and A.recheck_reason("san_diego_city", "09462", left6["san_diego_city"]["09462"]) == "program_not_in_the_catalog"
      and A.recheck_reason("copper_mountain", "24229", left6["copper_mountain"]["24229"]) == "only_another_programs_set_is_printed"
      and len(A.held(on_file("copper_mountain", "43192"))) == 2 and A.recheck_reason("los_angeles_pierce", "46477", A.PAGE_UNREAD) == "outcomes_page_not_read",
      "Copper Mountain: one list above two awards is the program's, though the title and the award are the record's; History takes nothing from the transfer degree, "
      "nor GED preparation from the high school diploma; a program the catalog does not print, and a page not read, each have a word of their own")
known = [(slug, cn) for slug in A.ROUNDS[6] + A.ROUNDS[7] for cn, x in ((f[:-5], json.loads(read(os.path.join(A.COLLEGE_DIR, slug, "records", f))))
         for f in sorted(os.listdir(os.path.join(A.COLLEGE_DIR, slug, "records")))) if (x.get("hand_filed") or {}).get("batch") in A.SEEN[slug]]
found6 = {"los_angeles_pierce": "19181", "shasta": "18152", "sacramento_city": "42373", "san_diego_city": "22333", "santa_rosa_junior": "09626",
          "cosumnes_river": "07314", "allan_hancock": "05853", "san_diego_miramar": "32568", "miracosta": "15183"}
other = [(slug, cn) for slug, cn in found6.items() for was, now in ((A.records(slug)[cn], on_file(slug, cn)),)
         if (was["source_url"], A.held(was)) != (now["source_url"], A.held(now))]
check(len(known) > 200 and {slug for slug, _cn in known} > {"palomar", "skyline", "shasta"} and all(A.read_again(slug, cn) is None for slug, cn in known) and not other
      and not set(A.SEEN) & {s for r in range(1, 6) for s in A.ROUNDS[r]},
      "a later read that stood on file when round 6 or 7 was built is the record the round looked at, and no earlier round takes that rule", (len(known), other))
check([A.HAND.replaced(slug, on_file(slug, cn))["outcomes"] for slug, cn in (("los_angeles_pierce", "45035"), ("santa_rosa_junior", "37016"))] == [[], []],
      "a record put in place of a file the reader had left empty: the round that looked at that file saw no outcomes")

# Round 7: 48 more colleges, the same way. Most print a list in the program's own section; the others are the cases below.
got7, left7, text7, page7 = rows_by_place(7)
doc7 = {slug: P.places(slug) for slug in A.ROUNDS[7]}
check((sum(map(len, got7.values())), sum(len(xs) for by in text7.values() for xs in by.values()), sum(len(d["without"]) for d in doc7.values())) == (128, 520, 199),
      "327 programs at 48 colleges: 128 take the 520 outcomes printed for them, and 199 have a reason")
sql7, back7, took = read(A.paths(7)["migration"]), read(A.paths(7)["rollback"]), [slug for slug in A.ROUNDS[7] if got7[slug]]
idle = [json.loads(read(A.receipt_path(slug))) for slug in A.ROUNDS[7] if slug not in took]
check(len(took) == back7.count("\nwith v(") == back7.count("as (values\n  (") == 28 and "The learning outcomes 28 colleges print" in sql7
      and sql7.count("\nwith v(") == sql7.count("as (values\n  (") == 1 and all(rc["college"] in sql7 and "-- " + rc["college"] not in back7 for rc in idle)
      and {(rc["status"], rc["undo"]) for rc in idle} == {("nothing to add", "Nothing to undo: the batch %s holds no row." % rc["batch"]) for rc in idle},
      "20 colleges take nothing: the undo has no statement for them, which an empty list of values would stop, and their receipts say there is nothing to undo")
no_row = {slug: sorted(cn for cn, why in by.items() if why == A.NOT_LIVE) for slug, by in left7.items()}
check({slug: cns for slug, cns in no_row.items() if cns} == {slug: sorted(A.PAIRS.LIVE_LACKS[slug]) for slug in A.ROUNDS[7] if slug in A.PAIRS.LIVE_LACKS}
      and sum(map(len, no_row.values())) == 32 and not any((on_file(slug, cn).get("record") or {}).get("program", {}).get("outcomes") for slug, cns in no_row.items() for cn in cns),
      "the 32 committed records with no live row take nothing", no_row)
shared = {(slug, cn, n) for slug, rows in got7.items() for recs in (A.records(slug),) for cn in rows for n, x in recs.items()
          if n != cn and x.get("record") and one_section(recs[cn], x)}
options = [("18608", "18612"), ("18609", "18613"), ("18611", "18615"), ("18682", "18683")]
check(shared == {("skyline", *pair) for a, b in options for pair in ((a, b), (b, a))} | {
    ("college_of_the_desert", "35372", "45014"), ("college_of_the_desert", "37209", "45692")}
      and all(A.read_again("porterville", cn) and not on_file("porterville", cn)["record"]["blocks"] for cn in ("39837", "43139"))
      and all(text7["skyline"][a] == text7["skyline"][b] and got7["skyline"][a]["rule"] == "own_page_set_of_the_program" for a, b in options)
      and all(got7["college_of_the_desert"][cn]["confidence"] == 65 for cn in ("35372", "37209"))
      and "2.0" in page7["porterville"]["43487"]["title"] and page7["porterville"]["35388"]["title"] == "Public Safety",
      "no program of the round was read from the section of another with its kind of award, but for the options of Skyline's four degrees, two degrees of College of "
      "the Desert that the state lists twice. Two sections of Porterville print the name of the one that took them; S881 took them off the second record that had been read from each", shared)
tab = page7["mt_san_antonio"]["11595"]
check(tab["lines"][0] == "Program Learning Outcomes" and len(text7["mt_san_antonio"]["11595"]) == 3 and got7["mt_san_antonio"]["24107"]["confidence"] == 95
      and not any("Review Student Learning Outcomes" in x for p in page7["mt_san_antonio"].values() for x in p["lines"])
      and sum("only a link to the outcomes of the program's courses" in why for why in doc7["mt_san_antonio"]["without"].values()) == 88,
      "Mt. San Antonio: three programs print outcomes in the page's tab; at 88 others the tab or the page holds only a link to the outcomes of the program's courses", tab["lines"])
ai, screen = page7["college_of_the_siskiyous"]["46406"], page7["palomar"]["42250"]
check(len(text7["college_of_the_siskiyous"]["46406"]) == 3 and ai["lines"][1].startswith("BA 0501") and got7["palomar"]["42250"]["rule"] == "own_page_by_course"
      and any("GCIP 170" in x for x in screen["lines"]) and not any(re.search(r"\b(?:BA 05|COLL 06|GCIP)", x) for s in ("college_of_the_siskiyous", "palomar")
                                                                    for xs in text7[s].values() for x in xs),
      "Siskiyous and Palomar: a program whose outcomes stand under its courses takes each once, and no course's name with it", (ai["lines"], screen["lines"]))
getc7, plan_c = page7["long_beach_city"]["44848"], next(p for place in doc7["long_beach_city"]["lists"] for p in place["programs"])
check(plan_c["page"].endswith("/plan-c/") and getc7["address"].endswith("/islos/") and "are the same as the College" in " ".join(getc7["named"])
      and got7["long_beach_city"]["44848"]["rule"] == "own_page_names_the_colleges_set" and len(text7["long_beach_city"]["44848"]) == 5,
      "Long Beach City: the Cal-GETC page says its outcomes are the college's own, and the record takes the five the college prints", getc7["named"])
mesa, taft = got7["san_diego_mesa"], got7["taft"]
check(collections.Counter(r["rule"] for r in mesa.values()) == {"program_page_of_several_awards": 3, "department_set": 4} and {r["flag"] for r in mesa.values()} == {"outcomes_set_by_the_department"}
      and not any(x.strip().isdigit() for xs in text7["san_diego_mesa"].values() for x in xs) and {r["rule"] for r in taft.values()} == {"program_page"}
      and all("www.sdmesa.edu" in r["address"] for r in mesa.values()) and all("www.taftcollege.edu/o/academics/page/" in r["address"] for r in taft.values()),
      "San Diego Mesa and Taft: the catalog prints none, and the college's own page of the program or its field does; a number that stands on a line of its own is no outcome")
avionics, nursing = page7["west_los_angeles"]["44669"], text7["porterville"]["30357"]
check(text7["west_los_angeles"]["44669"][0].endswith("tools of mathematics, applied sciences, and technology to solve broadly-defined systems problems appropriate to the discipline.")
      and not any("Catalog" in x for x in avionics["lines"]) and len(nursing) == 7 and nursing[4].startswith("Use information management systems") and nursing[4].endswith("decision-making."),
      "West Los Angeles: an outcome over a page's end is whole, with neither page's running head; Porterville: a paragraph of seven outcomes is seven", avionics["lines"])
check([got7["porterville"]["45544"]["rule"], got7["porterville"]["45544"]["confidence"]] == ["own_page_of_the_active_version", 85]
      and text7["cerritos"]["02239"][0].startswith("Engage in nursing practice") and page7["cerritos"]["02239"]["lines"][1].startswith("EPSLOs #1:")
      and collections.Counter(A.recheck_reason(slug, cn, why) for slug in ("cerritos", "monterey_peninsula") for cn, why in doc7[slug]["without"].items()) == {"outcomes_page_not_read": 15}
      and A.recheck_reason("berkeley_city", "35267", left7["berkeley_city"]["35267"]) == "only_another_programs_set_is_printed"
      and A.recheck_reason("long_beach_city", "37213", left7["long_beach_city"]["37213"]) == "program_not_in_the_catalog",
      "Cerritos and Monterey Peninsula: a page that did not open is said to be unread, never to print none; a program that only another's list is printed for, and one "
      "the catalog leaves out, each keep that reason")
people = [(slug, x) for slug in A.ROUNDS[7] for x in re.findall(r"[\w.+-]+@[\w-]+\.\w+|\b(?:Dean|Director|Counselor|Instructor|Chair)\s*:", read(os.path.join(P.PRINTED, slug + ".json")))]
check(not people, "no printed set of the round holds an email address or the name of the page's staff", people)
rows_of_leads = [(r["slug"], r["control_number"]) for r in json.loads(read(A.LEADS))["rechecks"]]
named7 = {(slug, cn) for slug, d in doc7.items() for cn in d["without"]}
check(len(set(rows_of_leads)) == len(rows_of_leads) and {(slug, cn) for slug, by in left6.items() for cn, why in by.items() if why != A.NOT_LIVE} | named7 <= set(rows_of_leads)
      and not set(rows_of_leads) & {(slug, cn) for slug, d in doc7.items() for cn in d.get("outside") or {}} - {(r["slug"], r["control_number"]) for r in A.by_hand()},
      "each record left with none has one row in the rechecks, no record has two, and one outside the round has none from it")

# ── the printed sets read back from their pages ──────────────────────────────
SF_TEXT = """##### PAGE 1 · answers: outcomes
url: https://www.ccsf.edu/x/ccsf-catalog-2026-27.pdf
[pdf page 10]
Total: 18.0
Pipe Welding and Metal – Certificate of
Achievement
Program Summary
Learning to weld.
Learning Outcomes:
1. Weld in health-
related settings to improve perfor-
mance.
2. Cut a pipe
Page 10
[pdf page 11]
CCSF Catalog - 2026/27
to a line.
Program Requirements and Completion Time
Performance is graded.
Sheet Metal – AS Degree
Program Summary
Learning Outcomes:
1. Bend a sheet.
Page 11
[pdf page 13]
Program Requirements and Completion Time
[pdf page 20]
Learning Outcomes:
1. A list no heading names.
Program Requirements and Completion Time"""
sf_got, sf_unnamed = P.sf_rows([SF_TEXT])
check([(r["title"], r["award"], r["outcomes"], r.get("cut_after_page")) for r in sf_got] == [
    ("Pipe Welding and Metal", "Certificate of Achievement", ["Weld in health-related settings to improve performance.", "Cut a pipe to a line."], None),
    ("Sheet Metal", "AS Degree", ["Bend a sheet."], 11)] and sf_unnamed == ["2026-27 catalog, page 20, list 1"],
      "San Francisco's PDF: a heading over two lines, a word broken at a line's end, a list over two pages, one cut by a missing page, "
      "and one with no heading left unnamed", (sf_got, sf_unnamed))
SF_OLDER = """##### PAGE 1 · answers: outcomes
url: https://www.ccsf.edu/x/ccsf-catalog-2025-2026.pdf
[pdf page 352]
340 Journalism
City College of San Francisco 2025–2026 Catalog
Learning Outcomes
• Plan a startup project/
=== COLLEGE PAGE READ JSON BEGIN ===
{"n": 1, "url": "https://www.ccsf.edu/x/ccsf-catalog-2025-2026.pdf"}
##### PAGE 1 · answers: outcomes
url: https://www.ccsf.edu/x/ccsf-catalog-2025-2026.pdf
[pdf page 353]
Journalism 341
City College of San Francisco 2025–2026 Catalog
enterprise.
The minimum time for completion of this certificate is one semester.
Courses Required for the Certificate of Achievement in News Startups
Course .........................................Units"""
sf_older, _ = P.sf_rows([SF_OLDER])
check([(r["title"], r["award"], r["outcomes"]) for r in sf_older] == [("News Startups", "Certificate of Achievement", ["Plan a startup project/enterprise."])]
      and A.proof("Plan a startup project/enterprise.", sf_older[0]["lines"]) == [2, 3],
      "San Francisco's older edition: neither the read's own lines nor the page's running head gets into an outcome that runs over a page", sf_older)
SD_PAGE = """Institutional Student Learning Outcomes
1 · Social Responsibility
Students of the college work together.
Child Development
Mission Statement: Child development students learn.
Child Development Department SLOs · 1
Assess the systems around a child.
2
Give nurturing care.
High School/GED Preparation
Mission Statement: Programs for adults.
High School/GED Preparation Department SLOs
1
Set a goal.
San Diego College of Continuing Education · 4343 Ocean View Boulevard"""
sd_got = P.sd_departments(SD_PAGE)
check([(r["key"], r["outcomes"]) for r in sd_got] == [("Child Development", ["Assess the systems around a child.", "Give nurturing care."]),
                                                      ("High School/GED Preparation", ["Set a goal."])]
      and sd_got[0]["mission"].endswith("students learn.") and sd_got[0]["lines"][0] == "Child Development Department SLOs",
      "San Diego's page: a department a heading, its numbered outcomes, and neither the institution's nor the footer", sd_got)
MARKUP = {"body": [{"text": "<h2>Program Level Outcomes (PLOs) &ndash; Degrees &amp; Certificates</h2>"
                            "<h3>Business Division</h3><p><strong>ACCOUNTING &ndash; AS DEGREE</strong></p>"
                            "<ol><li><span>S</span>tudents will post entries.</li></ol>"
                            "<p><strong>CHEMISTRY &ndash; AS-T DEGREE</strong></p><p>Outcome 1: Theoretical Foundation</p>"
                            "<ul><li>Students articulate laws.</li></ul>"}]}
got, _source = P.rh_rows(MARKUP)
check([(r["title"], r["award"], r["outcomes"]) for r in got] == [
    ("ACCOUNTING", "AS DEGREE", ["Students will post entries."]), ("CHEMISTRY", "AS-T DEGREE", ["Students articulate laws."])]
    and got[1]["lines"][1] == "Outcome 1: Theoretical Foundation",
      "Rio Hondo's section: a program a line, its outcomes under it, a group's name kept in the lines and out of the outcome", got)
ENTRY = {"node": "7", "title": "Child Development: Teacher - Associate in Arts", "found_on": 9, "heading": "Learning Outcome(s)",
         "outcomes": ["Plan a lesson."], "headings": 1, "html": "Learning Outcome(s)</h5><ul><li>Plan a lesson.</li></ul>"}
CQ_TEXT = """##### PAGE 1 · answers: outcomes
url: https://x.curriqunet.com/catalog/iq/1/7
access: ok
--- the entry's program outcomes, one JSON line ---
%s
##### PAGE 2 · answers: outcomes
url: https://x.curriqunet.com/catalog/iq/1/8
access: blocked
=== COLLEGE PAGE READ JSON BEGIN ===
{"n": 1}
##### PAGE 1 · answers: outcomes
url: https://another.example.edu/
access: ok""" % json.dumps(ENTRY)
cq_got, cq_unread = P.cq_rows([CQ_TEXT], "x.curriqunet.com")
check([(r["key"], r["title"], r["award"], r["lines"], r["outcomes"]) for r in cq_got]
      == [("7", "Child Development: Teacher", "Associate in Arts", ["Learning Outcome(s)", "Plan a lesson."], ["Plan a lesson."])]
      and cq_unread == ["https://x.curriqunet.com/catalog/iq/1/8 (blocked)"],
      "a curriQunet entry: the title and the award apart, its list, and a page that gave no entry named", (cq_got, cq_unread))
cq_later = P.cq_rows([CQ_TEXT, CQ_TEXT.split("##### PAGE 2")[0].replace("iq/1/7", "iq/1/8").replace('"node": "7"', '"node": "8"')], "x.curriqunet.com")
check([r["key"] for r in cq_later[0]] == ["7", "8"] and cq_later[1] == [], "a page the first read did not open and a second one did is read", cq_later)
cq_blank = [P.cq_rows([CQ_TEXT.replace("Plan a lesson.", t)], "x.curriqunet.com")[0][0] for t in ("-", "1.", "Outcome(s) need to be added", "TBD")]
check([(r["outcomes"], r["lines"]) for r in cq_blank] == [([], ["Learning Outcome(s)", t]) for t in ("-", "1.", "Outcome(s) need to be added", "TBD")]
      and not any(P.NO_OUTCOME.match(t) for t in ("Weld.", "None of the above rules apply.", "Outcomes-based planning", "Need for care is assessed.")),
      "a dash, a bare number or a note to add outcomes later stays on the page's lines and is no outcome", cq_blank)
check(P.apart("1. Plan. 2. Teach a class. 3. Reflect.") == ["1. Plan.", "2. Teach a class.", "3. Reflect."]
      and P.apart("Read a budget • use it") == ["Read a budget", "use it"]
      and all(P.apart(t) == [t] for t in ("Solve problems with a) masses b) charges", "1. Pass 2 of 3 exams.", "Pass exam 2. Then work.", "Weld.")),
      "outcomes typed on one line, each after its number or a bullet, are one line each; any other item stays whole")
cq_typed = P.cq_rows([CQ_TEXT.replace("Plan a lesson.", "1. Plan. 2. Teach.")], "x.curriqunet.com")[0][0]
check((cq_typed["lines"][1:], cq_typed["outcomes"]) == (["1. Plan.", "2. Teach."], ["Plan.", "Teach."])
      and all(A.proof(o, cq_typed["lines"]) for o in cq_typed["outcomes"]), "a typed number stays on the page's line and out of the outcome", cq_typed)
cq_own = P.cq_rows([CQ_TEXT.replace(ENTRY["title"], "Paralegal Studies: B.A Degree").replace('"found_on": 9', '"head": ["", "Program Control Number: 45342"]')],
                   "x.curriqunet.com")[0][0]
check((cq_own["title"], cq_own["award"], cq_own["control_number"], cq_got[0]["control_number"]) == ("Paralegal Studies", "B.A Degree", "45342", None),
      "the state's number under an entry's title is the row's, and a bachelor's award is apart from the title", cq_own)
HA_TEXT = """##### PAGE 1 · answers: outcomes
url: https://hartnell.catalog.prod.coursedog.com/programs/CT.WLD/general-aoYks
access: ok
--- the capture's text, innerText+tabs, line for line ---
Welding 2.0 for Transfer Degree (AS-T) - AST.WLD
(blank)
Program Type
A.S. - T Degree
Meta-Major
Program Outcomes
(blank)
Upon completion of this course, students will be able to:
(blank)
Outcome
Weld a joint in
any position.
Outcome
Read a plan.
(blank)
*There is a fee.
(blank)
Hartnell College
Outcome
=== COLLEGE PAGE READ JSON BEGIN ==="""
ha_got, ha_unread = P.ha_rows([HA_TEXT])
check([(r["key"], r["title"], r["award"], r["outcomes"], len(r["lines"])) for r in ha_got]
      == [("AST.WLD", "Welding 2.0 for Transfer", "A.S. - T Degree", ["Weld a joint in any position.", "Read a plan."], 8)]
      and [A.page_kinds(x) for x in (ha_got[0]["award"], "CoA - CTE", "Non Credit - Competency")] == [["AS-T"], ["CERTIFICATE"], ["NONCREDIT"]]
      and not ha_unread, "Hartnell's General tab: the title without the award's letters, the award under Program Type, each outcome to the "
      "next blank line, and the college's address left out", ha_got)
FH_TEXT = """##### PAGE 1 · answers: outcomes
url: https://catalog.foothill.edu/degrees-certificates/horticulture/
access: ok
--- the capture's text, innerText+tabs, line for line ---
Home
Horticulture
On This Page
Program Description
Program Learning Outcomes
Career Opportunities
Award Type(s)
Units Required
(blank)
Program Description
Plants.
Program Learning Outcomes
Name a plant.
Prune a tree.
Career Opportunities
Nurseries.
Award Type(s)
AS = Associate in Science Degree
CA = Certificate of Achievement
Units Required"""
fh_got, fh_unread = P.fh_rows([FH_TEXT])
check([(r["key"], r["title"], r["award"], r["outcomes"]) for r in fh_got]
      == [("horticulture", "Horticulture", "AS = Associate in Science Degree; CA = Certificate of Achievement", ["Name a plant.", "Prune a tree."])]
      and not fh_unread, "Foothill's page: the set between its heading and the next one its menu names, and the awards it is for", fh_got)
fh_split, _ = P.fh_rows([FH_TEXT.replace("Name a plant.\nPrune a tree.", "Certificate of Achievement in Botany:\nStudents will be able to:\nName a plant.\n"
                                         "Certificate of Achievement in Tree Care:\nPrune a tree.")])
check([(r["key"], r["title"], r["award"], r["outcomes"]) for r in fh_split]
      == [("horticulture: Botany", "Botany", "Certificate of Achievement", ["Name a plant."]),
          ("horticulture: Tree Care", "Tree Care", "Certificate of Achievement", ["Prune a tree."])],
      "Foothill's page with a list for each certificate: one row a certificate, and a line that leads into a list is no outcome", fh_split)

VV = """##### PAGE 1 · answers: outcomes
url: https://catalog.vvc.edu/degrees-certificates/welding/
access: ok
title: Welding
h1: Welding
%s[Tab: LEARNING OUTCOMES]
Program Learning Outcomes (PLOs)
The PLOs describe the skills that apply to all certificates and/or degrees within that program.
Upon completion, students will be able to:
Weld a joint in
any position.
(blank)
Read a plan.
[Tab: PROGRAMS]
Certificates
Welding, AS
Pipe Welding Certificate of Achievement
A line of no kind
##### PAGE 2 · answers: outcomes
url: https://catalog.vvc.edu/degrees-certificates/welding/welding-as/
access: ok
h1: Welding, AS
%sText of the program.
""" % (P.READ_TEXT, P.READ_TEXT)
vv_got, vv_seen = P.department_rows("victor_valley", [VV])
check([(r["key"], r["title"], r["outcomes"], [(p["title"], p["award"]) for p in r["programs"]], bool(r.get("covers"))) for r in vv_got]
      == [("welding", "Welding", ["Weld a joint in any position.", "Read a plan."], [("Welding", "AS"), ("Pipe Welding", "Certificate of Achievement")], True)]
      and vv_seen["lines_no_rule_reads"] == ["welding: A line of no kind"] and len(vv_seen["program_pages_with_no_outcomes"]) == 1,
      "a department's page: a wrapped line is one outcome, the words that lead in are none, the programs under it, and a line no rule reads is named", (vv_got, vv_seen))
# A control's words in front of an outcome, as Victor Valley's page has them once (S880), and on a line of their own.
for label in ("Toggle the visibility of the item detail panel", "Show details", "Hide this section", "Collapse the menu", "Expand all", "Show more"):
    page = VV.replace("Read a plan.\n", "%s Read a plan.\n%s\nShow discretion with and implement a law.\n" % (label, label))
    doc = P.document("victor_valley", P.department_rows("victor_valley", [page])[0], {"road": "department_page"})
    r = doc["departments"][0]
    check(r["outcomes"] == ["Weld a joint in any position.", "Read a plan.", "Show discretion with and implement a law."] and doc["counts"]["outcomes"] == 3
          and label + " Read a plan." in r["lines"] and all(A.proof(o, r["lines"]) for o in r["outcomes"]),
          "%s: a control's words are no part of an outcome, the printed line keeps them, and the outcome is still proven on it" % label, (r["outcomes"], r["lines"]))
own = ["Show discretion with and implement HIPPA laws for all patients.", "Expand on knowledge and ability to work with diverse children.",
       "Show details of a plan to a client.", "Toggle between two applications.", "Open the menu of a program.", "Show all work in a proof."]
check(P.less_controls(own) == own, "an outcome that only opens like a control's words stays whole", P.less_controls(own))
lists = sorted(os.path.splitext(f)[0] for f in os.listdir(P.PRINTED) if f.endswith(".json"))
labeled = [(name, r["key"], o[:80]) for name in lists for r in P.rows_of(A.printed(name)) for o in r["outcomes"] if P.CONTROL.match(o)]
check(len(lists) >= 22 and not labeled, "no outcome in any college's printed list opens with a control's words", (len(lists), labeled[:5]))
ems = {r["key"]: r for r in A.departments_of("victor_valley")}["emergency-medical-services"]
at = [i for i, x in enumerate(ems["lines"], 1) if P.CONTROL.match(x)]
check(len(at) == 1 and [a["text"].split(" to manage")[0] for a in got5["victor_valley"]["45880"]["added"] if a["lines"] == at]
      == ["Analyze and apply pathophysiological principles"], "Victor Valley 45880: the outcome the page prints after its control's words holds none of them", at)
EC = """##### PAGE 1 · answers: outcomes
url: %s
access: ok
[pdf page 1]
Accounting
Division: Business
(blank)
Program SLOs:
\uf0b7 Prepare a statement of
the business.
Law
Division: Business
Program SLO: Students will plead.
[pdf page 2]
Office Administration
Division: Business
Program SLOs:
Office Clerk:
\uf0b7 File.
Women's Work
Division: Business
See Law above.
##### PAGE 2 · answers: outcomes
url: %s
access: ok
- Accounting, AS -> http://catalog.elcamino.edu/preview_program.php?catoid=13&poid=1&returnto=879
- Law Certificate of Achievement -> http://catalog.elcamino.edu/preview_program.php?catoid=13&poid=2&returnto=879
- Cal-GETC Certificate of Achievement -> http://catalog.elcamino.edu/preview_program.php?catoid=13&poid=3&returnto=879
%sDegrees and Certificates by Division
Business
Go to information for Business.
Accounting
• Accounting, AS
Law
Go to information for Law.
• Law Certificate of Achievement
El Camino College > Degrees & Certificates
• Cal-GETC Certificate of Achievement
""" % (P.EC_LISTS, P.EC_CATALOG, P.READ_TEXT)
ec_got, ec_sent = P.ec_rows([EC])
ec_dep = P.ec_departments([EC], {r["department"] for r in ec_got})
check([(r["key"], r["outcomes"], r["address"].split("#")[1]) for r in ec_got] == [
    ("Accounting", ["Prepare a statement of the business."], "page=1"), ("Law", ["Students will plead."], "page=1"), ("Office Administration: Office Clerk", ["File."], "page=2")]
    and ec_sent == {"Women's Work": "Law"} and [(d["department"], d["division"], [p["title"] for p in d["programs"]]) for d in ec_dep["departments"]]
    == [("Accounting", "Business", ["Accounting"]), ("Law", "Business", ["Law"])] and [p["title"] for p in ec_dep["under_no_department"]] == ["Cal-GETC"],
      "El Camino: a list for a department or for an option, one that stands under another's name, and the catalog's programs by department, a department "
      "with a page of its own among them", (ec_got, ec_sent, ec_dep))
CA_LINES = ["Program Learning Outcomes", "", "Students completing this program will be able to:", "", "Move with", "care.", "Assessment: a test.", "Lead.", "", "Social Hub",
            "What You Will Learn", "Students who complete a Business degree or certificate will strengthen their ability to:", "Plan.", "Ready to Get Started?", "No."]
check([(x["heading"], x["outcomes"], bool(x["covers"])) for x in P.ca_sets(CA_LINES)]
      == [("Program Learning Outcomes", ["Move with care.", "Lead."], False), ("What You Will Learn", ["Plan."], True)],
      "Cañada: a list ends at an empty line or the page's next words, and a line on how an outcome is assessed is no outcome", P.ca_sets(CA_LINES))
check([sorted(A.list_kinds(t)) for t in ("A.S.-T", "AA/AS", "AS Degree", "CA", "Certificate of Completion", "BS")]
      == [["AS-T"], ["AA", "AS"], ["AS"], ["CERTIFICATE"], ["NONCREDIT"], ["BS"]]
      and A.program_key("http://x.edu/p.php?catoid=13&poid=35&print") == A.program_key("http://x.edu/p.php?catoid=13&poid=35")
      and A.program_key("https://x.edu//a/b/#c") == "https://x.edu/a/b", "the awards of a list's lines, and one program under two spellings of its address")

# Round 6: a list by its places. A PDF whose list runs over a page's end, names a group and breaks a letter; and a web page that sets the
# heading, its lead-in and the first outcome on one line. Each thing the college's file says is held to the page, or the build stops.
PL = """##### PAGE 1 · answers: outcomes
url: https://x.edu/catalog.pdf
access: ok
[pdf page 7]
WELDING
Associate in Science (12345)
Program Learning Outcomes
Upon completion of this program the student will be able to:
Use of tools
1. Weld a health-
related joint (PSLO-1).
2. Improve perfor-
7
[pdf page 8]
X COLLEGE CATALOG
mance at 180\ufffd.
Careers
Good performance is paid.
##### PAGE 2 · answers: outcomes
url: https://x.edu/baking
access: ok
h1: Baking
%sBaking - Certificate of Achievement
(blank)
Outcomes: Students will be able to: Bake a loaf for a guest. 2.
Serve a cake at a
table.
""" % P.READ_TEXT
PLACES = {"slug": "x", "source": "https://x.edu/catalog.pdf", "read_date": "2026-12-30", "read_runs": ["1"], "mended": {"180\ufffd": "180°"},
          "lists": [{"heading": "7:3", "lead": "7:4", "labels": "7:5", "outcomes": "7:6-7; 8 + 8:2", "aside": "7:9; 8:1", "then": "Careers",
                     "programs": [{"record": "12345", "title": "WELDING", "award": "Associate in Science", "control_number": "12345", "named": "7:1-2"}]}]}
WEB = {**PLACES, "mended": {}, "lead_in_ends": "able to: ", "number_last": True, "lists": [
    {"address": "https://x.edu/baking", "heading": "3", "outcomes": "3; 4-5", "then": None,
     "programs": [{"record": "2", "title": "Baking", "award": "Certificate of Achievement", "named": "1"}]}]}


def by_place(doc, text=PL, **edit):
    """The rows of a places file, or the words the build stops with. edit changes the first list, program_<field> its first program."""
    doc = json.loads(json.dumps(doc))
    for k, v in edit.items():
        (doc["lists"][0]["programs"][0] if k.startswith("program_") else doc["lists"][0])[k.replace("program_", "")] = v
    held_places, P.places = P.places, lambda slug: doc
    try:
        return P.place_rows("x", [text])[0]
    except SystemExit as e:
        return str(e)
    finally:
        P.places = held_places


got = by_place(PLACES)
check([(r["key"], r["control_number"], r["address"], r["outcomes"]) for r in got]
      == [("p.7 WELDING – Associate in Science", "12345", "https://x.edu/catalog.pdf#page=7", ["Weld a health-related joint.", "Improve performance at 180°."])]
      and got[0]["lines"] == ["Program Learning Outcomes", "Upon completion of this program the student will be able to:", "Use of tools", "1. Weld a health-",
                              "related joint (PSLO-1).", "2. Improve perfor-", "mance at 180°."] and got[0]["named"] == ["WELDING", "Associate in Science (12345)"],
      "a list by its places: an item over a page's end is one outcome, its number and its label are no part of it, a group's name stays with the lines, and "
      "the page's foot and head do not", got)
got = by_place(WEB)
check([(r["key"], r["heading"], r["outcomes"]) for r in got]
      == [("Baking – Certificate of Achievement", "Outcomes: Students will be able to:", ["Bake a loaf for a guest.", "Serve a cake at a table."])],
      "a web page's list that starts on its heading's line, and a number the text sets last", got)
BROKEN = PL.replace("WELDING\nAssociate in Science (12345)", "HEALTH-\nRELATED WELDING Associate in Science (12345)")
got = by_place(PLACES, BROKEN, program_title="HEALTH-RELATED WELDING")
check([r["key"] for r in got] == ["p.7 HEALTH-RELATED WELDING – Associate in Science"] and got[0]["named"] == ["HEALTH-", "RELATED WELDING Associate in Science (12345)"]
      and "do not hold its title" in by_place(PLACES, BROKEN, program_title="HEALTHRELATED WELDING"),
      "a title that a line's end breaks at its hyphen is read whole, and one spelled another way stops the build", got)
SECTION = PL.replace("[pdf page 7]", P.READ_SECTION + "12 lines of 300 pages) ---").replace("[pdf page 8]\n", "")
got = by_place({**PLACES, "section_page": 7}, SECTION, outcomes="7:6-7; 8 + 11", aside="7:9-10")
check([(r["address"], r["outcomes"]) for r in got] == [("https://x.edu/catalog.pdf#page=7", ["Weld a health-related joint.", "Improve performance at 180°."])],
      "a read of one section of a PDF gives no page number: the file names the page the section starts on, and its lines are counted from the first", got)
STOPS = {
    "a line in none of the fields": (by_place(PLACES, labels=None), "is in none of its fields: Use of tools"),
    "a list that goes on": (by_place(PLACES, outcomes="7:6-7", then="Careers"), "the line after it is '2. Improve perfor-'"),
    "a page that ends elsewhere": (by_place(PLACES, then=None), "the line after it is 'Careers'"),
    "a heading as an outcome": (by_place(PLACES, heading="7:1", lead="7:2", outcomes="7:3 + 7:6-7; 8 + 8:2", labels="7:4-5"), "no outcome: Program Learning Outcomes 1. Weld"),
    "a lead-in as an outcome": (by_place(PLACES, heading="7:3", lead=None, outcomes="7:4; 6-7; 8 + 8:2"), "no outcome: Upon completion of this program"),
    "another title": (by_place(PLACES, program_title="CUTTING"), "do not hold its title"),
    "another award": (by_place(PLACES, program_award="Associate in Arts"), "do not hold its award"),
    "another number": (by_place(PLACES, program_control_number="54321"), "do not hold its control_number"),
    "a letter that is not broken": (by_place({**PLACES, "mended": {"181\ufffd": "181°"}}), "has no ['181\ufffd'] to mend"),
    "another lead-in": (by_place({**WEB, "lead_in_ends": "know how to: "}), "its first line has no 'know how to: '"),
    "two lists for one program": (by_place({**PLACES, "lists": PLACES["lists"] + [{**PLACES["lists"][0], "outcomes": "7:6-7; 8 + 8:2-3", "then": "Good"}]}), "a second row under the key p.7 WELDING"),
}
missed = {k: str(said)[:160] for k, (said, want) in STOPS.items() if not isinstance(said, str) or want not in said}
check(not missed, "each thing the college's file says is held to the page, or the build stops: %s" % ", ".join(STOPS), missed)

# Round 7: outcomes set as one paragraph, a lead-in that shares its line with the first of them, a college's own label, and a tab that
# the page's text leaves out.
PARAGRAPH = """##### PAGE 1 · answers: outcomes
url: https://x.edu/catalog.pdf
access: ok
[pdf page 3]
SEWING
Certificate of Achievement
Program Learning Outcomes
In PATT 1, students will be able to: Cut a pattern; and
In PATT 1, students will be able to: sew a long
seam. 3) Press a hem.
Careers
##### PAGE 2 · answers: outcomes
url: https://x.edu/milling
access: ok
h1: Milling
%sMilling
Certificate of Achievement
(blank)
Outcomes
--- a tab panel the capture leaves out: Outcomes ---
Outcomes
Students will be able to: Mill a plate.
EPSLOs #2: Read a drawing.
--- a tab panel the capture leaves out: Courses ---
MILL 1
""" % P.READ_TEXT
OPENS = {"slug": "x", "source": "https://x.edu/catalog.pdf", "read_date": "2026-12-31", "read_runs": ["1"], "lists": [
    {"heading": "3:3", "lead": "3:4", "outcomes": "3:4-6", "opens": ["Cut a pattern", "sew a long seam", "Press a hem"], "then": "Careers",
     "programs": [{"record": "1", "title": "SEWING", "award": "Certificate of Achievement", "named": "3:1-2"}]}]}
TABBED = {**OPENS, "tab": "Outcomes", "lead_in_ends": "able to: ", "lists": [
    {"address": "https://x.edu/milling", "heading": "6", "lead": "7", "outcomes": "7; 8", "then": None,
     "programs": [{"record": "2", "title": "Milling", "award": "Certificate of Achievement", "named": "1-2"}]}]}
got = by_place(OPENS, PARAGRAPH)
check([r["outcomes"] for r in got] == [["Cut a pattern", "sew a long seam.", "Press a hem."]] and got[0]["lines"][1] == "In PATT 1, students will be able to:",
      "a paragraph is cut where each outcome opens: a mark, a number and the lead-in printed again between two of them are in neither", got)
got = by_place(TABBED, PARAGRAPH)
check([(r["lines"][:2], r["outcomes"]) for r in got] == [(["Outcomes", "Students will be able to:"], ["Mill a plate.", "Read a drawing."])],
      "a tab the page's text leaves out is counted on after the page's lines; its lead-in shares a line with the first outcome, and EPSLOs #2: is a label", got)
STOPS = {
    "words that are not there": (by_place(OPENS, PARAGRAPH, opens=["Cut a pattern", "Hem a skirt"]), "does not hold the words its outcomes open with"),
    "words before the first outcome": (by_place(OPENS, PARAGRAPH, lead=None), "opens after words in none of its fields"),
    "another tab": (by_place({**TABBED, "tab": "Results"}, PARAGRAPH), "the read has no line 6 there"),
}
missed = {k: str(said)[:160] for k, (said, want) in STOPS.items() if not isinstance(said, str) or want not in said}
check(not missed, "and each of these stops the build: %s" % ", ".join(STOPS), missed)

# A page of the college's own site, which the reader prints whole: the pieces of a line stand apart, and nothing under the next mark is text.
# A program's own page can also say that another page holds its list.
WHOLE = """##### PAGE 1 · answers: outcomes
url: https://x.edu/careers/sewing
access: ok
h1: Sewing
%sSewing
Certificate of Achievement · 18 units · Program Learning Outcomes · 1
Cut a pattern.
2
Sew a long
seam.
Careers
--- links on the page (1) ---
Sew a shirt.
##### PAGE 2 · answers: outcomes
url: https://x.edu/getc
access: ok
%sCal-GETC
Its outcomes are the same as the college's own.
""" % (P.READ_WHOLE, P.READ_TEXT)
OWN = {"record": "1", "title": "Sewing", "award": "Certificate of Achievement", "named": "1-2", "rule": "program_page", "why": "the college's own page prints them"}
FIELD = {**OPENS, "lists": [{"address": "https://x.edu/careers/sewing", "heading": "4", "labels": "5; 7", "outcomes": "6; 8-9", "then": "Careers", "programs": [OWN]}]}
got = by_place(FIELD, WHOLE)
check([(r["address"], r["lines"], r["outcomes"]) for r in got] == [("https://x.edu/careers/sewing", ["Program Learning Outcomes", "1", "Cut a pattern.", "2", "Sew a long", "seam."],
                                                                    ["Cut a pattern.", "Sew a long seam."])]
      and "the read has no line 11 there" in by_place(FIELD, WHOLE, outcomes="6; 8-9; 10-11", then=None),
      "a page printed whole is read piece by piece, and its links are none of its lines", got)
got = by_place(FIELD, WHOLE, program_page="https://x.edu/getc", program_title="Cal-GETC", program_award=None)
check([(r["key"], r["address"], r["named"]) for r in got] == [("Cal-GETC – None", "https://x.edu/careers/sewing", ["Cal-GETC", "Its outcomes are the same as the college's own."])]
      and "do not hold its title" in by_place(FIELD, WHOLE, program_title="Cal-GETC", program_award=None),
      "a program whose own page points to the list is named on that page, and its outcomes stand on the other", got)


def place_match(told=None, number=None, title="Welding", others=(), also=None, outside=None):
    """The rule a page's list gets for record 1, Welding, A.S. Degree; or the words the build stops with. others are more records of its
    title and award, also those of its award and a title each. outside is the file's own field."""
    program = {"record": "1", "title": title, "award": "Associate in Science", "control_number": number, **({"rule": told, "why": "read side by side"} if told else {})}
    doc = {"lists": [{"heading": "7:3", "programs": [program]}], "without": {"9": "its catalog page prints no outcomes"}, **({"outside": outside} if outside else {})}
    row = P.row(key=P.place_key(doc["lists"][0], program), title=title, award=program["award"], control_number=number, address="https://x.edu/catalog.pdf#page=7",
                outcomes=["Weld."], lines=["Weld."])
    recs = {cn: {"title": t, "award": "A.S. Degree"} for cn, t in {**dict.fromkeys(("1", *others), "Welding"), **(also or {})}.items()}
    held_places, P.places, A.printed = P.places, lambda slug: doc, lambda slug: {"programs": [row]}
    try:
        got, left = A.match_place("x", {**recs, "9": {"title": "Baking", "award": "A.S. Degree"}})
        return got["1"][0], left
    except SystemExit as e:
        return str(e)
    finally:
        P.places, A.printed = held_places, kept


none9 = {"9": "its catalog page prints no outcomes"}
check([place_match(), place_match(number="1"), place_match(number="7", told="own_page_other_number"), place_match("own_page_title_spelled", title="Welding II"),
       place_match("own_page_set_of_the_program"), place_match("own_page_of_two_versions", others=("2",))]
      == [("own_page", none9), ("own_page_own_number", none9), ("own_page_other_number", none9), ("own_page_title_spelled", none9), ("own_page_set_of_the_program", none9),
          ("own_page_of_two_versions", {**none9, "2": A.PAGE_UNREAD})]
      and all("no rule" in place_match(**x) for x in ({"number": "7"}, {"title": "Welding II"}, {"others": ("2",)}))
      and all("own_page" in place_match("own_page_title_spelled", **x) for x in ({}, {"number": "1"}))
      and all(P.PLACE_HEAD.match(x) for x in ("PROGRAM LEARNING OUTCOMES (PLOs)", "Learning Outcome(s):", "Program Level Student Learning Outcomes:",
                                                 "UNIVERSITY STUDIES DEGREE LEARNING OUTCOMES:", "Outcomes"))
      and not any(P.PLACE_HEAD.match(x) for x in ("learning outcomes", "Outcomes of a trial are read.", "Program Learning Outcomes are written by faculty")),
      "a match by place: the page's number, or its title and award where one record has them, needs no rule of its own and takes none; every other needs one")
newer = {"title": "Welding 2.0", "also": {"2": "Welding 2.0"}}
check(all("prints this list for 2, " in place_match(told, **x) for told, x in (
          ("own_page_of_two_versions", newer), ("own_page_title_spelled", newer), ("own_page_title_renamed", newer), ("own_page_other_number", {"number": "2", "others": ("2",)})))
      and [place_match("own_page_other_number", number="2", also={"2": "Painting"})[0], place_match("own_page_set_of_the_program", **newer)[0]]
      == ["own_page_other_number", "own_page_set_of_the_program"],
      "a list the page prints for another record, by its title and award or by its number, stops the build under every rule but that of a set for all of a program's "
      "options; a number the page mistypes does not")
inactive = "the state lists the program as inactive, not active"
elsewhere = {"own_page_names_the_colleges_set": ("outcomes_of_the_college_itself", 75), "program_page": ("outcomes_from_the_colleges_program_page", 80),
             "program_page_of_several_awards": ("outcomes_set_by_the_department", 75)}
check([place_match(told)[0] for told in elsewhere] == list(elsewhere) and {told: A.RULES[told][:2] for told in elsewhere} == elsewhere
      and all("prints this list for 2, " in place_match(told, title="Welding 2.0", also={"2": "Welding 2.0"}) for told in elsewhere),
      "a list from a page away from the program's catalog section has a rule, a flag and a confidence of its own, though its title and award are the record's; a list "
      "printed under another record's name still stops the build")
check([place_match("own_page_by_course")[0], place_match("own_page_of_the_active_version", others=("2",))[0]] == ["own_page_by_course", "own_page_of_the_active_version"]
      and place_match(outside={"8": inactive}, also={"8": "Painting"}) == ("own_page", {**none9, "8": A.OUTSIDE + inactive})
      and A.recheck_reason("x", "8", A.OUTSIDE + inactive) is None,
      "a list printed by course, and a page of the version the state lists as active, each keep a rule of their own; a record outside the round is named with its reason "
      "and takes no row in the rechecks")
check([sorted(A.page_kinds(x, "")) for x in ("Associates in Science Degrees", "Certificates of Achievement", "Certificates of Competency")]
      == [["AS"], ["CERTIFICATE"], ["NONCREDIT"]], "an award a page names in the plural is that award")

# ── a page a runner read: its own title and award decide whose set it prints ─
PAGES = [P.row(**r) for r in (
         {"key": "1", "title": "Welding", "award": "A.S.-T", "address": "https://x/1", "outcomes": ["Weld."], "lines": []},
         {"key": "2", "title": "Baking", "award": "Certificate of Specialization", "address": "https://x/2", "outcomes": ["Bake."], "lines": []},
         {"key": "3", "title": "Drama", "award": "A.A.", "address": "https://x/3", "outcomes": [], "lines": []},
         {"key": "4", "title": "Wiring", "award": "AS = Associate in Science Degree; CA = Certificate of Achievement", "address": "https://x/4",
          "outcomes": ["Wire a house.", "Residential Wireman students will read a plan."], "lines": []},
         {"key": "CT.X", "title": "Farming", "award": "Certificate of Achievement", "address": "https://h/programs/CT.X/general-a", "outcomes": ["Farm."], "lines": []},
         {"key": "5", "title": "Milling", "award": "Certificate of Achievement", "address": "https://x/5", "outcomes": ["Mill."], "lines": []},
         {"key": "6", "title": "Speech 2.0 for Transfer", "award": "AA-T", "address": "https://x/6", "outcomes": ["Speak."], "lines": []},
         {"key": "7", "title": "Sewing", "award": "Certificate of Acheivement", "address": "https://x/7", "outcomes": [], "lines": ["Outcomes", "-"]},
         {"key": "8", "title": "Studio Arts for Transfer", "award": "Associate in Arts Degree", "address": "https://x/8",
          "outcomes": ["Draw.", "Identify safety hazards inv"], "lines": []},
         {"key": "9", "title": "Auditing", "award": "Certificate of Achievement", "control_number": "41111", "address": "https://x/9b",
          "outcomes": ["Audit."], "lines": []})]
RECS = {cn: {"title": t, "award": a, "source_url": u} for cn, t, a, u in (
    ("a", "Welding", "A.S. T Degree", "https://x/1"), ("b", "Welding", "A.S. Degree", "https://x/1"), ("c", "Baking", "Certificate of Achievement: 18", "https://x/2"),
    ("d", "Drama", "A.A. Degree", "https://x/3"), ("e", "Wiring", "A.S. Degree", "https://x/4"), ("39838", "Residential Wireman", "Certificate of Achievement", "https://x/4"),
    ("g", "Farming", "Certificate of Achievement", "https://h/programs/CT.X/requirements-b"), ("h", "Knitting", "A.A. Degree", "https://x/9"),
    ("i", "Milling", "Certificate of Achievement", "https://x/5"), ("j", "Milling", "Certificate of Achievement", "https://x/5"),
    ("k", "Speech 2.0", "A.A- T Degree", "https://x/6"), ("l", "Speech", "A.A- T Degree", "https://x/6"),
    ("m", "Sewing", "Certificate of Achievement", "https://x/7"), ("n", "Studio Arts", "A.A- T Degree", "https://x/8"),
    ("41111", "CPA - Audit", "Certificate of Achievement", "https://x/9b"), ("p", "Auditing", "Certificate of Achievement", "https://x/9b"),
    ("o", "Studio Arts", "A.A. Degree", "https://x/8"), ("32018", "Physics", "A.S. T Degree", "https://x/1"))}
A.printed = lambda name: {"programs": PAGES}
try:
    m_got, m_left = A.match_page_read("foothill", RECS)
    r_got, r_left = A.match_page_read("reedley", {cn: RECS[cn] for cn in ("n", "32018")})
finally:
    A.printed = kept
check({cn: m[0] for cn, m in m_got.items()} == {"a": "own_page", "e": "own_page_set_of_the_program", "39838": "own_page_set_of_the_program",
                                                "g": "own_page", "k": "own_page", "n": "own_page", "41111": "own_page_own_number"}
      and m_left == {**{cn: A.PAGE_DIFFERS for cn in ("b", "c", "i", "j", "l", "o", "p", "32018")}, "d": A.PAGE_EMPTY, "h": A.PAGE_UNREAD, "m": A.PAGE_BLANK},
      "a page's set goes to the record whose number it prints, or of its own title and award; another number, another award, an award of another name, an older version, or two "
      "records of one title and award wait for a reading", (m_got, m_left))
check(A.page_title("Research Skills - CP1") == A.page_title("Research Skills") != A.page_title("Research Skills 2.0"),
      "a noncredit award's code after a title is no part of the title")
check(m_got["e"][2]["outcomes"] == ["Wire a house."] and "outcome 2 is left out" in m_got["e"][3]
      and len(m_got["39838"][2]["outcomes"]) == 2 and "left out" not in m_got["39838"][3],
      "of one set above several awards, an outcome whose own words name one certificate is on that certificate only, and the row says so")
check(r_got["n"][2]["outcomes"] == ["Draw."] and "outcome 2 is left out, because the page prints it cut short" == r_got["n"][3]
      and r_left == {"32018": A.PAIRS.PAGE_LEFT["reedley"]["32018"]}
      and A.recheck_reason("reedley", "32018", r_left["32018"]) == "only_another_programs_set_is_printed",
      "an outcome the page prints cut short is left out, and a record read from another program's page gets none of that program's", (r_got, r_left))
for name in ("rio_hondo", "de_anza", "antelope_valley", "contra_costa", A.SF) + tuple(x for x in A.ROUNDS.get(4, ())):
    doc = A.printed(name)
    check(doc["counts"]["programs"] == len(doc["programs"]) and doc["counts"]["outcomes"] == sum(len(r["outcomes"]) for r in doc["programs"])
          and len({r["key"] for r in doc["programs"]}) == len(doc["programs"])
          and all(A.proof(o, r["lines"]) for r in doc["programs"] for o in r["outcomes"]),
          "%s: the file's counts are its rows, each program stands once, and every outcome is on its page's lines" % name)

for name in A.ROUNDS[5]:
    doc = A.printed(name)
    check(doc["counts"]["departments"] == len({r["department"] for r in doc["departments"]}) and len({r["key"] for r in doc["departments"]}) == len(doc["departments"])
          and doc["counts"]["outcomes"] == sum(len(r["outcomes"]) for r in doc["departments"])
          and all(A.proof(o, r["lines"]) for r in doc["departments"] for o in r["outcomes"]),
          "%s: the file's counts are its rows, each list stands once, and every outcome is on its page's lines" % name)

# ── a record filed by hand from a catalog that prints no outcomes for it keeps a row for the next catalog (COBIx, #5722) ──
with open(A.LEADS, encoding="utf-8") as fh:
    waiting = [r for r in json.load(fh)["rechecks"] if (r["reason"], r["why"]) in (A.CATALOG_NONE, A.READ_IN_PART)]
batches = {os.path.splitext(os.path.basename(f))[0] for f in glob.glob(os.path.join(A.COLLEGE_DIR, "hand_filed_*_missing*.json"))}
check(len(batches) >= 5 and batches == set(A.BY_HAND) and len(A.BY_HAND) == len(batches),
      "every batch of the missing-records rounds is read for its records without outcomes, by its manifest in the folder", batches ^ set(A.BY_HAND))
none = {}
for batch in sorted(batches | set(A.READ_AGAIN.BATCHES)):
    with open(os.path.join(A.COLLEGE_DIR, batch + ".json"), encoding="utf-8") as fh:
        for slug, c in json.load(fh)["colleges"].items():
            none.update({(slug, r["control_number"]): re.sub(r"^(?:hand_filed|reread)_(\d{4})(\d\d)(\d\d)_.*$", r"\1-\2-\3", batch) for r in c["records"] if not r["outcomes"] and r.get("verdict") != "not_in_catalog"})
SD_13 = {"24082", "24085", "24309", "30382", "30383", "31485", "33870", "33949", "35140", "35141", "35222", "35839", "39774"}
check(waiting == A.by_hand() and {(r["slug"], r["control_number"]): r["looked"] for r in waiting} == none and len(waiting) == len(none)
      and {cn for slug, cn in none if slug == A.SD} == SD_13 and all(r["look_again"] == (A.NEXT_CATALOG if r["reason"] == A.CATALOG_NONE[0] else A.THIS_CATALOG) for r in waiting),
      "each record of those batches that holds no outcome has one row, for the 2027-28 catalog: San Diego's 13 and %d more" % (len(none) - 13))
half = {(r["slug"], r["control_number"]) for r in waiting if (r["reason"], r["why"]) == A.READ_IN_PART}
check(half == {("evergreen_valley", "46457"), ("mt_san_antonio", "42022")} and all("have not been read yet." in " ".join(A._json(os.path.join(A.COLLEGE_DIR, slug, "records", cn + ".json"))["record"]["notes"]) for slug, cn in half),
      "a record whose page was read for its courses alone says so, and its row asks for this year's catalog", half)
real = A._json
A._json = lambda path: {**real(path), "record": {"program": {"outcomes": ["Read a pattern."]}}} if path.endswith("24082.json") else real(path)
try:
    check([r["control_number"] for r in A.by_hand()] == [r["control_number"] for r in waiting if r["control_number"] != "24082"],
          "a record a later round gives an outcome leaves the rechecks, and no other row moves")
finally:
    A._json = real

print("\n%s" % ", ".join("%s %d" % kv for kv in seen.items()))
if FAILS:
    print("%d FAILED" % len(FAILS))
    sys.exit(1)
print("all passed")
