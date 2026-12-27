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
import io
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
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
        live_only = set(A.PAIRS.LIVE_ONLY.get(slug, {}))
        check(not live_only & set(on_disk) and {r["control_number"] for r in rows if "record_file" in r} == live_only & {r["control_number"] for r in rows},
              "%s: a live row with no committed record (%d) is in the receipt and the SQL, and gets no record file" % (name, len(live_only)))
        files = {n: {r["key"]: r for r in P.rows_of(A.printed(n))} for n in
                 {os.path.basename(p)[:-5] for p in receipt["printed_sets"]}}
        bad = []
        for r in rows:
            texts = [a["text"] for a in r["added"]]
            if r["control_number"] in live_only:
                p = next(f[r["printed"]] for f in files.values() if r["printed"] in f)
                h, held = {"before": {"outcomes": []}, "added": r["added"]}, texts
            else:
                rec = on_disk[r["control_number"]]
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
        check(len(rows) + len(skipped) == counts["records"] == len(on_disk) + len(live_only) and all(s["why"] for s in skipped)
              and not {r["control_number"] for r in rows} & {s["control_number"] for s in skipped}
              and counts["left_with_none"] == sum(1 for s in skipped if not s["holds"])
              and sum(counts["left_with_none_by_reason"].values()) == counts["left_with_none"],
              "%s: loaded and left out add up to the college's %d records, each one left out with a reason" % (name, counts["records"]))
        left = [s for s in skipped if s["control_number"] in on_disk]
        check(all("plo_handover" not in on_disk[s["control_number"]] or on_disk[s["control_number"]]["plo_handover"]["batch"]
                  != A.batch_of(slug) for s in left)
              and all(len(A.held(on_disk[s["control_number"]])) == s["holds"] for s in left),
              "%s: a record that holds outcomes keeps exactly what it held" % name)
        load, _ = C.load_rows(name)
        by = {r["control_number"]: r for r in load}
        want = {r["control_number"]: {"batch": A.batch_of(slug), "flag": r["flag"], "confidence": r["confidence"],
                                      "application": A.RULES[r["rule"]][2]} for r in rows}
        here = [cn for cn in want if cn in by]
        check(here and all(by[cn]["checks"].get("plo_handover") == want[cn] for cn in here)
              and all(not C.before_plo_handover(name, by[cn])["record"]["program"]["outcomes"] for cn in here[:20]),
              "%s: a later college load posts the batch, flag and confidence again, and knows the row held none" % name)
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
    check(all("t.checks->'plo_handover'->>'batch' = '%s'" % A.batch_of(s) in undo for s in slugs)
          and undo.count("t.record->'program'->'outcomes' = v.after") == len(slugs) == undo.count("::int::text::json")
          and all("(%s, " % A._q(n) in undo for _c, n in cns),
          "round %d: one undo statement a college, by its batch, only while the row is as the load left it" % rnd)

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
wrong = []
for r in rio["rows"]:
    head = A.RH_HEADING.match(A.squash(rio_recs[r["control_number"]]["record"]["program"]["section_heading"]))
    p = rio_rows[r["printed"]]
    if (A.title_key(head.group(1)) == A.title_key(p["title"]) and A.award_kind(r["award"]) in A.RH_AWARDS[p["award"]]) \
            != (r["rule"] in ("section_title_and_award", "section_printed_twice")) and r["control_number"] != "33785":
        wrong.append(r["control_number"])
check(not wrong or set(wrong) <= {"37869"}, "Rio Hondo: a row without its own flag has the section's exact title and award", wrong)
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
      and {s["control_number"] for s in sf_receipt["skipped"] if not s["holds"]} <= {"19037", "41353", "46360"},
      "San Francisco: a row at 90 has the list's own title and award; a list cut by a page not read is never loaded")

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
for name in ("rio_hondo", "de_anza", "antelope_valley", "contra_costa", A.SF):
    doc = A.printed(name)
    check(doc["counts"]["programs"] == len(doc["programs"]) and doc["counts"]["outcomes"] == sum(len(r["outcomes"]) for r in doc["programs"])
          and len({r["key"] for r in doc["programs"]}) == len(doc["programs"])
          and all(A.proof(o, r["lines"]) for r in doc["programs"] for o in r["outcomes"]),
          "%s: the file's counts are its rows, each program stands once, and every outcome is on its page's lines" % name)

print("\n%s" % ", ".join("%s %d" % kv for kv in seen.items()))
if FAILS:
    print("%d FAILED" % len(FAILS))
    sys.exit(1)
print("all passed")
