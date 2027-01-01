#!/usr/bin/env python3
"""outline_readers_s791_test.py: the course outline readers for Cuyamaca, Sierra and San Mateo (S791, #4449).

Each parser runs over the outline text S790's college page reads printed (tests/fixtures/s791_outlines; the log's
fold of short lines undone), and its counts are asserted against the counts by eye in expect.json. Guards the
failure mode each college's layout sets:
  Cuyamaca: a list crosses a page break, so every page is read (SOC 114's objectives 8 to 15 sit on a page that names
            neither heading); an -addition.pdf is a whole outline, joined on its link's text (ESL 1AS).
  Sierra:   lecture and laboratory objectives make one list; an empty frame ({"id":"1"} and no catalog description)
            files as empty_frame, counted and never a course with no SLOs.
  San Mateo: each item's number prints at its END ("...subject matter.1."), two items can share a line, and the
            section's own number follows the list: items split on the next number in order after the text.
Also: each row's flag and confidence, the Effective Term and the before-Fall-2019 flag, objectives_same_as_slos, the
link-list index (subject pages, the code from the link's text), and the parts joining these hosts' fingerprints alone.
The trial gaps (S791 trials 48627014345 and 48627858195, expect.json trial_gaps): Sierra objectives printed unnumbered,
Roman or lettered under Roman topics; Sierra record codes the catalog prints zero-padded; San Mateo link texts with a
no-break space or a dotted subject; NURS 211's THEORY and CLINICAL groups; and the objectives_unparsed flag where a
page's objectives text yields no item.
No network. Run from the repo root: python3 tests/outline_readers_s791_test.py
"""
import importlib.util
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
FIX = os.path.join(ROOT, "tests", "fixtures", "s791_outlines")
fails = []


def check(name, ok, detail=None):
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else "  -- %r" % (detail,)))
    if not ok:
        fails.append(name)


def load(name, rel):
    spec = importlib.util.spec_from_file_location(name, os.path.join(ROOT, rel))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


R = load("cor_read", "kb/_course_outcomes_read.py")
IDX = load("coi", "kb/_course_outline_index.py")
with open(os.path.join(FIX, "expect.json"), encoding="utf-8") as f:
    EXPECT = json.load(f)


def pages(name):
    """The fixture's text page by page, as the extractor split it: the log joined a run of lines shorter than 45
    characters with ' · ' (kb/_college_page_read.py fold), so each ' · ' is a line break again."""
    out, cur = [], []
    with open(os.path.join(FIX, name + ".txt"), encoding="utf-8") as f:
        for line in f.read().split("\n"):
            if line.startswith("# ") or line.startswith("--- "):
                continue
            if re.match(r"^\[pdf page \d+\]$", line):
                if cur:
                    out.append("\n".join(cur))
                cur = []
                continue
            cur += line.split(" · ")
    out.append("\n".join(cur))
    return out


def parse(college, key):
    p = pages("%s_%s" % (college, key))
    if college == "cuyamaca":
        return R.cuyamaca_pdf_parse(p)
    if college == "sierra":
        return R.sierra_outline_parse("\n".join(p))
    return R.san_mateo_pdf_parse(p)


# 1. The recall table: each sample's parse against the count by eye, and against S790's figure where it differs.
print("recall (parse against the count by eye; S790's figure where it differs):")
table = {}
for college in ("cuyamaca", "sierra", "san_mateo"):
    right = wrong = 0
    for key, want in EXPECT[college].items():
        got = parse(college, key)
        if want.get("empty_frame"):
            ok = got["shape"] == "empty_frame" and not got["outcomes"] and not got["objectives"]
            seen = got["shape"]
        else:
            n_obj = len(got["objectives"])
            ok = (len(got["outcomes"]) == want["slo"]
                  and (n_obj >= want["objective"] if want.get("objective_at_least") else n_obj == want["objective"]))
            seen = "%d/%d" % (len(got["outcomes"]), n_obj)
        right += ok
        wrong += not ok
        s790 = want.get("s790")
        print("    %-9s %-10s %-12s eye %-12s %s" % (college, want["code"], seen,
                                                    "empty_frame" if want.get("empty_frame")
                                                    else "%d/%d" % (want["slo"], want["objective"]),
                                                    ("S790 %s" % s790) if s790 else ""))
        check("%s %s: SLOs and objectives as printed" % (college, want["code"]), ok, seen)
    table[college] = (right, wrong)
for college, (right, wrong) in table.items():
    print("    %s: %d right, %d wrong" % (college, right, wrong))

# 2. Cuyamaca: every page, the -addition file, the dates.
soc = pages("cuyamaca_SOC_114")
check("SOC 114's page 2 names neither list heading (the page a keyword-page read drops)",
      len(soc) == 3 and not R.CUY_OBJ_HEAD.search(soc[1]) and not any(R.CUY_SLO_HEAD.match(x) for x in soc[1].split("\n")))
got = R.cuyamaca_pdf_parse(soc)
check("SOC 114: objectives 8 to 15 from page 2 are filed (the eighth: Analyze and articulate the concepts of prejudice)",
      len(got["objectives"]) == 15 and got["objectives"][7].startswith("Analyze and articulate the concepts of prejudice"),
      got["objectives"][6:9])
check("SOC 114: the seventh objective ends at the page break, the page header left out",
      got["objectives"][6] == "Appraise and debate sociological theories of inter-racial and inter-ethnic contact and conflict",
      got["objectives"][6])
check("SOC 114: the last objective stops at Method of Evaluation",
      got["objectives"][-1].endswith("politico-cultural artistic expressions and movements."), got["objectives"][-1])
check("SOC 114: the lead is not an outcome", got["lead"] == "Upon successful completion of this course, students will be able to:"
      and got["outcomes"][0].startswith("Apply sociological theories"), got["lead"])
check("Course Content's numbered topics are never read as objectives",
      not any(x.startswith("Race, ethnicity, racialization") for x in got["objectives"]))
for key, want in EXPECT["cuyamaca"].items():
    g = parse("cuyamaca", key)
    check("%s: approval date and the code its pages print" % want["code"],
          g["approval_date"] == want["approval_date"] and g["code_printed"] == want["code"], (g["approval_date"], g["code_printed"]))
cd = parse("cuyamaca", "CD_106")
check("CD 106: Exit Skills are neither objectives nor SLOs",
      not any(x.startswith("Apply the techniques, methods and tools") for x in cd["objectives"] + cd["outcomes"]))

# 3. Sierra: one list per course, empty frames counted.
biol = parse("sierra", "BIOL_0001")
check("BIOL 1: the 21 lecture and 19 laboratory objectives make one list in page order",
      len(biol["objectives"]) == 40 and biol["objectives"][20].startswith("Communicate scientific information")
      and biol["objectives"][21].startswith("Use the main steps of scientific inquiry"), len(biol["objectives"]))
check("the sub-list labels are not objectives",
      not any(re.match(r"(Lecture|Laboratory) Objectives|Student will successfully", x) for x in biol["objectives"]))
chem = parse("sierra", "CHEM_0001A")
check("CHEM 1A: the note after the laboratory list is not joined to objective 24",
      chem["objectives"][-1].endswith("using the scientific method."), chem["objectives"][-1][-80:])
kin = parse("sierra", "KIN_0072")
check("KIN 72: a wrapped objective joins its line (higher level of aerobic fitness)",
      kin["objectives"][1] == "Summarize the benefits derived from a higher level of aerobic fitness", kin["objectives"][1])
check("KIN 72: the SLOs drop their CSLO #N: label",
      kin["outcomes"][0] == "Describe the safety rules regarding the aerobic fitness equipment.", kin["outcomes"][0])
for key, want in EXPECT["sierra"].items():
    if want.get("effective_term"):
        check("%s: Effective Term %s" % (want["code"], want["effective_term"]),
              parse("sierra", key)["effective_term"] == want["effective_term"])
for key in ("HIST_0017A", "PSYC_0100"):
    g = parse("sierra", key)
    check("%s: an empty frame files as empty_frame with its reason, never as no SLOs" % key,
          g["shape"] == "empty_frame" and g["why_none"].startswith("empty_frame") and g["shape"] != "none", g["shape"])
# The marker alone is not the test: a filled page whose body also printed it still parses as filled.
marked = R.sierra_outline_parse(R.SIERRA_EMPTY_MARK + "\n" + "\n".join(pages("sierra_KIN_0072")))
check("a filled page that also prints the marker still files its lists", marked["shape"] == "list"
      and len(marked["outcomes"]) == 3, marked["shape"])
rows = []
for key, want in EXPECT["sierra"].items():
    row = {"code": want["code"], "report": want["report"], "status": 200}
    rows.append(R.outline_reader_parse(row, "\n".join(pages("sierra_" + key))))
counts = R.outline_reader_counts(rows)
check("the read's counts: 4 with SLOs, 2 empty frames, each skip with its reason",
      counts["with_slos"] == 4 and counts["empty_frame"] == 2 and counts["no_list"] == 0
      and counts["skips"] == {"empty_frame": 2}, counts)
check("an empty frame row keeps why_none, so the load lists it among its skips",
      all(r.get("why_none") for r in rows if r["shape"] == "empty_frame"))

# 4. San Mateo: the trailing number, the folded line, the repeats, the term.
engl = parse("san_mateo", "ENGL_161")
check("ENGL 161: the item's trailing number is not part of it",
      engl["outcomes"][0] == "Identify, integrate and use specific elements of poetry to create poems of varying form "
                             "and subject matter.", engl["outcomes"][0])
check("ENGL 161: the section's own number (4.) after the last SLO is no item", len(engl["outcomes"]) == 3)
folded = R.san_mateo_items("Sketch the graphs of functions and relations: Circles.1.Find and sketch inverse functions .2."
                           "Solve problems by application of quadratic functions .3. 4.")
check("two items folded onto one line split on the trailing number",
      folded == (["Sketch the graphs of functions and relations: Circles.", "Find and sketch inverse functions .",
                  "Solve problems by application of quadratic functions ."], ""), folded)
check("a year in an item is not its number (1877.4. closes item 4)",
      R.san_mateo_items("Analyze life from the colonial era to 1877.1.")[0] == ["Analyze life from the colonial era to 1877."])
math = parse("san_mateo", "MATH_120")
check("MATH 120: items 5 and 6, printed on lines of their own after a folded 4., are each one item",
      math["outcomes"][4] == "Find and sketch inverse functions ." and len(math["outcomes"]) == 6, math["outcomes"][3:])
hist = parse("san_mateo", "HIST_201")
check("HIST 201: the text past objective 6 (page 2 not in the log) is unclosed and never counted",
      len(hist["objectives"]) == 6 and "objectives" in (hist.get("unclosed") or {}), hist.get("unclosed"))
for key, want in EXPECT["san_mateo"].items():
    row = R.outline_reader_parse({"code": want["code"], "report": want["report"], "status": 200},
                                 "\n".join(pages("san_mateo_" + key)))
    check("%s: objectives_same_as_slos %s, Effective Term %s" % (want["code"], want["same"], want["effective_term"]),
          row["objectives_same_as_slos"] is want["same"] and row["effective_term"] == want["effective_term"],
          (row["objectives_same_as_slos"], row["effective_term"]))
    check("%s: %s" % (want["code"], "flagged cor_effective_before_2019" if want["before_2019"] else "no age flag"),
          (R.OLD_TERM_FLAG in row["flags"]) is want["before_2019"], row["flags"])
check("the cutoff: Spring and Summer 2019 are before Fall 2019, Fall 2019 is not",
      R.term_before("Spring 2019") and R.term_before("Summer 2019") and not R.term_before("Fall 2019")
      and not R.term_before(None))

# 5. Each row's flag and confidence; other hosts untouched.
for college, flag, conf in (("cuyamaca", "source_cuyamaca_outline_pdf", 85), ("sierra", "source_sierra_outline_page", 70),
                            ("san_mateo", "source_san_mateo_outline_pdf", 60)):
    key, want = next(iter(EXPECT[college].items()))
    row = R.outline_reader_parse({"code": want["code"], "report": want["report"], "status": 200},
                                 "\n".join(pages("%s_%s" % (college, key))))
    check("%s rows carry %s and confidence %d" % (college, flag, conf),
          row["confidence"] == conf and row["flags"][0] == flag and re.match(r"^[a-z0-9_]+$", flag), row.get("flags"))
other = {"code": "ACCT 103", "report": "https://www.gavilan.edu/docs/cor/ACCT/ACCT_103.pdf", "status": 200, "outcomes": ["x"]}
check("a row from another host comes back as it was", R.outline_reader_parse(other, "Course Objectives\n1) y") == other)
check("a row that did not answer 200 is not parsed",
      R.outline_reader_parse({"report": EXPECT["sierra"]["KIN_0072"]["report"], "status": 404}, "x") ==
      {"report": EXPECT["sierra"]["KIN_0072"]["report"], "status": 404})
check("a trial's page file leaves the originator's name out (San Mateo), and other hosts' text is as read",
      R.outline_page_text(EXPECT["san_mateo"]["ACTG_121"]["report"], "Effective Term: Fall 2022 Course Originator: A. Name\nx")
      == "Effective Term: Fall 2022\nx" and R.outline_page_text("https://www.gavilan.edu/x.pdf", "Originator: A") == "Originator: A")
check("Cuyamaca and San Mateo read as PDFs; Sierra as a page",
      R.pdf_host(EXPECT["cuyamaca"]["SOC_114"]["report"]) and R.pdf_host(EXPECT["san_mateo"]["ENGL_161"]["report"])
      and R.pdf_host("https://www.collegeofsanmateo.edu/articulation/outlines.asp")
      and not R.pdf_host(EXPECT["sierra"]["KIN_0072"]["report"]))
before = {h: R.parser_fingerprint(h) for h in ("www.gavilan.edu", "www.cos.edu", "catalog.citruscollege.edu",
                                               "www.cuyamaca.edu", "catalog.sierracollege.edu", "collegeofsanmateo.edu")}
saved = R.SAME_TEXT_RATIO
R.SAME_TEXT_RATIO = 0.5
after = {h: R.parser_fingerprint(h) for h in before}
R.SAME_TEXT_RATIO = saved
check("the outline parts join these three colleges' fingerprints alone",
      all(before[h] == after[h] for h in ("www.gavilan.edu", "www.cos.edu", "catalog.citruscollege.edu"))
      and all(before[h] != after[h] for h in ("www.cuyamaca.edu", "catalog.sierracollege.edu", "collegeofsanmateo.edu")))

# 6. Discovery: the link-list index from the list pages S790's reads printed.
with open(os.path.join(FIX, "list_pages.json"), encoding="utf-8") as f:
    LISTS = json.load(f)
cuy_index_page = LISTS["cuyamaca"][0]
subjects = IDX.link_list_links(cuy_index_page["links"], cuy_index_page["url"],
                               IDX.LINK_LIST_HOSTS["www.cuyamaca.edu"]["subject"])
check("Cuyamaca: the index's subject pages, the index itself left out",
      len(subjects) >= 55 and all(s["href"].endswith(".php") and not s["href"].endswith("index.php") for s in subjects)
      and any(s["href"].endswith("/kumey.php") for s in subjects), len(subjects))
index, no_code = IDX.link_list_index(LISTS["cuyamaca"][1:], cuy_index_page["url"])
e = (index.get("ESL 1AS") or [{}])[0]
check("Cuyamaca: ESL 1AS joins its -addition.pdf by the link's text",
      e.get("reports") == ["https://www.cuyamaca.edu/committees/curriculum/outlines/files/esl/esl1as-addition.pdf"]
      and e.get("addition_file") is True, e)
check("Cuyamaca: HIST C1001's file is named for HIST 108, the link names HIST C1001",
      (index.get("HIST C1001") or [{}])[0].get("reports", [""])[0].endswith("HISTC1001-CCN-formerly-HIST108.pdf")
      and "HIST 108" in index and not index["HIST 108"][0]["reports"][0].endswith("HISTC1001-CCN-formerly-HIST108.pdf"))
check("Cuyamaca: every outline link names a code", not no_code, no_code)
sm_index_page = LISTS["san_mateo"][0]
sm_subjects = IDX.link_list_links(sm_index_page["links"], sm_index_page["url"],
                                  IDX.LINK_LIST_HOSTS["www.collegeofsanmateo.edu"]["subject"])
check("San Mateo: subject pages linked at http:// on the bare host are read over https",
      sm_subjects and all(s["href"].startswith("https://collegeofsanmateo.edu/articulation/outlines_") for s in sm_subjects)
      and any(s["href"].endswith("outlines_actg.asp") for s in sm_subjects), sm_subjects[:2])
sm_index, sm_no_code = IDX.link_list_index(LISTS["san_mateo"][1:], sm_index_page["url"])
check("San Mateo: HIST 201's outline is the dated file its link names",
      sm_index["HIST 201"][0]["reports"] == [EXPECT["san_mateo"]["HIST_201"]["report"]], sm_index.get("HIST 201"))
check("San Mateo: an http:// outline link is read over https",
      sm_index["HIST 100"][0]["reports"][0].startswith("https://collegeofsanmateo.edu/"), sm_index.get("HIST 100"))
si_page = LISTS["sierra"][0]
si_index, si_no_code = IDX.link_list_index([si_page], si_page["url"])
check("Sierra: HIST 0017A and ENGL 0001A from the one outline page",
      si_index["HIST 0017A"][0]["reports"] == [EXPECT["sierra"]["HIST_0017A"]["report"]] and "ENGL 0001A" in si_index,
      sorted(si_index)[:3])
codes = IDX.record_codes(["cuyamaca", "sierra", "college_of_san_mateo"])
for slug, idx in (("cuyamaca", index), ("sierra", si_index), ("college_of_san_mateo", sm_index)):
    hit = sorted(set(idx) & set(codes[slug]))
    check("%s: the index's codes are spelled as the loaded records spell them (%d shared)" % (slug, len(hit)),
          len(hit) >= 5, hit[:5])
check("the three hosts are Step 2c hosts filed under their own folders, and --pdf-list takes them",
      # A later host joins the list with its own folder (Napa Valley, S836n); these three keep theirs.
      {h: IDX.LINK_LIST_HOSTS.get(h, {}).get("folder") for h in ("www.cuyamaca.edu", "www.collegeofsanmateo.edu",
                                                                "catalog.sierracollege.edu")}
      == {"www.cuyamaca.edu": "cuyamaca", "www.collegeofsanmateo.edu": "san_mateo",
          "catalog.sierracollege.edu": "sierra"}
      and len(set(v["folder"] for v in IDX.LINK_LIST_HOSTS.values())) == len(IDX.LINK_LIST_HOSTS))

# 7. The load: each sample row reaches course_outcomes with its flag and confidence; an empty frame is a counted skip.
import tempfile
L = load("cor_load", "kb/_course_outcomes_load.py")
only_obj = R.cuyamaca_pdf_parse(["Course Objectives\nStudents will be able to:\n1) Define a term.\n2) Apply a rule.\n"
                                 "Method of Evaluation\nGrades."])
check("an outline with objectives and no SLOs keeps its objectives loadable (no why_none, its reason under no_slos_why)",
      "why_none" not in only_obj and only_obj["no_slos_why"] and len(only_obj["objectives"]) == 2, only_obj)
for college, slug, keys in (("sierra", "sierra", ("KIN_0072", "HIST_0017A")),
                            ("san_mateo", "college_of_san_mateo", ("ENGL_161", "ACTG_121")),
                            ("cuyamaca", "cuyamaca", ("ESL_1AS",))):
    rows_in = []
    for key in keys:
        want = EXPECT[college][key]
        base = {"code": want["code"], "title": None, "course_id": None, "report": want["report"], "named_by": [slug],
                "status": 200}
        rows_in.append(R.outline_reader_parse(base, "\n".join(pages("%s_%s" % (college, key)))))
    with tempfile.TemporaryDirectory() as tmp:
        path = os.path.join(tmp, "read_test_p1of1.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump({"run": "test", "host": "https://x/", "system": "other", "source_kind": "course_outline",
                       "collects": ["slo", "objective"], "rows": rows_in}, f)
        rows, skipped = L.rows_from([path], college)
    spec = R.outline_reader(EXPECT[college][keys[0]]["report"])
    filled = [k for k in keys if not EXPECT[college][k].get("empty_frame")]
    check("%s: the load files an SLO and an objective row per filled sample, each with %s and %d"
          % (college, spec["flag"], spec["confidence"]),
          len(rows) == 2 * len(filled) and all(r["confidence"] == spec["confidence"] and spec["flag"] in r["flags"]
                                               for r in rows), [(r["course_code"], r["kind"], r.get("flags")) for r in rows])
    if college == "san_mateo":
        check("san_mateo: ENGL 161's rows (Fall 2016) carry cor_effective_before_2019, ACTG 121's (Fall 2022) do not",
              all((R.OLD_TERM_FLAG in r["flags"]) is (r["course_code"] == "ENGL 161") for r in rows),
              [(r["course_code"], r["flags"]) for r in rows])
    empties = [x for x in skipped if (x.get("why") or "").startswith("empty_frame")]
    check("%s: every empty frame is a skip with its reason, and nothing else is skipped" % college,
          len(empties) == sum(1 for k in keys if EXPECT[college][k].get("empty_frame")) and len(skipped) == len(empties),
          skipped)

# COBIx's note 2 on #4527: a 403 or 429 partway through one of these reads stops it, as it does for the Sequoias.
for url in ("https://www.cuyamaca.edu/committees/curriculum/outlines/files/soc/soc114.pdf",
            "https://catalog.sierracollege.edu/course-outlines/biol-1/",
            "https://collegeofsanmateo.edu/articulation/courseoutlines/engl/engl161.pdf",
            "https://www.collegeofsanmateo.edu/articulation/courseoutlines/engl/engl161.pdf"):
    host = url.split("/")[2]
    check("%s: a 403 stops the read, and a 200 does not" % host,
          R.refused({"report": url, "status": 403}) and R.refused({"report": url, "access": "challenge"})
          and not R.refused({"report": url, "status": 200}), url)
# The S881 SLO rereads, by what the browser's own classifier says of a page: a 403, a robots rule and a sign-in page stop
# the read; an outline does not, and neither does a page that timed out. A front page that lists outlines beside its
# sign-in form reads as public, so the address it landed on says it.
for host in [h + ".curriqunet.com" for h in ("sac", "rccd", "riohondo", "frc", "lan", "imperial", "madera", "clovis", "victorvalley",
                                             "laspositas", "reedley", "saddleback", "chabot", "hancockcollege", "cuesta", "sdccd",
                                             "craftonhills", "shasta")] + ["ccsf.curricunet.com"]:
    site = "https://%s/" % host
    url = site + "DynamicReports/AllFieldsReportByEntity/1?entityType=Course&reportId=1"
    front = {"status": 200, "title": "Dashboard", "final_url": site + "?ReturnUrl=%2fReport%2fCourse%2fReportNotFound%2f1",
             "html": '<input type="password">', "body": "Log in"}
    met = {name: R.refused({"report": url, "status": page.get("status"), "final_url": page.get("final_url"),
                            "access": R.cor.access_of(page)}) for name, page in {
        "403": {"status": 403, "final_url": url}, "robots": {"access": "robots_disallow"}, "sign-in": front,
        "sign-in beside a list": dict(front, links=[{"href": url}]), "sign-in at the address asked": dict(front, final_url=url),
        "outline": {"status": 200, "final_url": url.upper()}, "timeout": {"access": "unreachable"}}.items()}
    check("%s: the read stops at a 403, a robots rule or a sign-in page, and goes on past an outline or a timeout" % host,
          all(met.pop(k) for k in ("403", "robots", "sign-in", "sign-in beside a list", "sign-in at the address asked"))
          and not any(met.values()), met)
# The three catalog hosts of the second round answer 404 for a course page that is not there: that stops nothing, a 403 does.
for url in ("https://catalog.cccd.edu/coastline/outlines/2025-2026/art-c152/", "https://lbcc-public.courseleaf.com/courseadmin/1/",
            "https://api-prod.elumenapp.com/catalog/sites/publish/content/1,course,1?tenant=missioncollege"):
    met = [R.refused({"report": url, "status": s, "final_url": url, "access": a}) for s, a in (
        (403, "refused"), (429, "unreached"), (200, "sign_in"), (404, "unreached"), (200, "public"))]
    check("%s: a 403, a 429 or a sign-in page stops the read, and a missing page does not" % url.split("/")[2],
          met == [True, True, True, False, False], met)

# 8. The gaps the S791 trials found (trials 48627014345 and 48627858195), each counted by eye (expect.json trial_gaps).
print("trial gaps (parse against the count by eye; the trial filed 0 objectives on each):")
GAPS = {k: v for k, v in EXPECT["trial_gaps"].items() if not k.startswith("_")}
for key, want in GAPS.items():
    college = "san_mateo" if key.startswith("san_mateo") else "sierra"
    text = "\n".join(pages(key))
    got = R.san_mateo_pdf_parse([text]) if college == "san_mateo" else R.sierra_outline_parse(text)
    seen = "%d/%d" % (len(got["outcomes"]), len(got["objectives"]))
    print("    %-10s %-8s eye %d/%d  (before %d objectives)" % (want["code"], seen, want["slo"], want["objective"],
                                                              want["before"]))
    check("%s: SLOs and objectives as printed (%s)" % (want["code"], want.get("form") or "groups"),
          len(got["outcomes"]) == want["slo"] and len(got["objectives"]) == want["objective"], seen)
    check("%s: the objectives were read, so no objectives_unparsed reason" % want["code"], "objectives_why" not in got,
          got.get("objectives_why"))
    if want.get("form"):
        check("%s: filed as %s objectives" % (want["code"], want["form"]), got.get("objectives_form") == want["form"],
              got.get("objectives_form"))
ess = R.sierra_outline_parse("\n".join(pages("sierra_ESS_0001")))
check("ESS 1: the lettered I. after H. is an objective, never a Roman heading",
      ess["objectives"][8] == "Articulate the concept of sustainability", ess["objectives"][8])
check("ESS 1: Q's second line joins it, and no Roman topic heading is an objective",
      any(x.endswith("overconsumption (HIPPCO)") and x.startswith("Evaluate primary causes") for x in ess["objectives"])
      and "Introduction" not in ess["objectives"] and not any(x.startswith("Earth’s Physical System") for x in ess["objectives"]))
astr = R.sierra_outline_parse("\n".join(pages("sierra_ASTR_0002")))
check("ASTR 2: Roman objectives I. to XII. in order",
      astr["objectives"][0] == "Overview of Astronomy; Scales of the Universe" and astr["objectives"][-1] ==
      "Life on other Planetary Objects", astr["objectives"][:1])
aad = R.sierra_outline_parse("\n".join(pages("sierra_AAD_0012")))
check("AAD 12: the lead is not an objective, and the lines under it are, as printed",
      aad["objectives_lead"].startswith("Through written assignments") and aad["objectives"][0] ==
      "describe the unique characteristics of visual communication;" and aad["objectives"][-1].startswith("respond to"),
      (aad["objectives_lead"], aad["objectives"][:1]))
nurs = R.san_mateo_pdf_parse(pages("san_mateo_NURS_211"))
check("NURS 211: ten group headings, THEORY and CLINICAL each I. to V., set apart from the items",
      len(nurs.get("objectives_groups") or []) == 10 and nurs["objectives_groups"][0].startswith("THEORY OBJECTIVES: I.")
      and nurs["objectives_groups"][0].endswith("PROMOTE HOMEOSTASIS") and nurs["objectives_groups"][5].startswith(
          "CLINICAL OBJECTIVES: I."), nurs.get("objectives_groups"))
check("NURS 211: THEORY I's 17 items, then II starts again at 1 (Define the process of communication.)",
      nurs["objectives"][16] == "Define chronic versus acute illness." and nurs["objectives"][17] ==
      "Define the process of communication.", nurs["objectives"][16:18])
check("NURS 211: the repeated item after a stray 5. is unclosed text, never a 95th objective",
      "List three examples" in ((nurs.get("unclosed") or {}).get("objectives") or ""), nurs.get("unclosed"))
check("NURS 211: the SLO (one paragraph) is as before", nurs["outcomes"] == [
    "Using the nursing process, students engage in an ongoing evaluation of care delivered and change the plan of care "
    "as appropriate."], nurs["outcomes"])

# Sierra record codes that match the catalog only zero-padded (index 48624630623 missed 32, 11 of them courses no
# padded spelling in the records named): the reader and the index match them on Sierra's host alone.
SI_URL = "https://catalog.sierracollege.edu/course-outlines/"
si_codes = IDX.record_codes(["sierra"])["sierra"]


def _padded(code):
    subj, num = code.split(" ", 1)
    return "%s %s" % (subj, num.zfill(4))


# Two codes the records name unpadded and in no padded spelling, computed from the records (S819: a load of Sierra
# records named KIN 0004 and DES 0012 padded, so two hard-coded codes stopped being "named no other way").
only_unpadded = sorted(c for c in si_codes if re.fullmatch(r"[A-Z]+ \d{1,3}", c) and _padded(c) not in si_codes
                       and not c.startswith("AAD "))[:2]
fake = {"AAD 0028": [{"reports": [SI_URL + "aad-0028/"]}]}
for _c in only_unpadded:
    fake[_padded(_c)] = [{"reports": [SI_URL + _padded(_c).lower().replace(" ", "-") + "/"]}]
check("index_key: AAD 28 reads AAD 0028 on Sierra's host, and stays AAD 28 on another",
      IDX.index_key("AAD 28", fake, SI_URL) == "AAD 0028" and IDX.index_key("AAD 28", fake, "https://x.edu/") == "AAD 28"
      and IDX.index_key("AAD 0028", fake, SI_URL) == "AAD 0028" and IDX.index_key("ZZZ 9", fake, SI_URL) == "ZZZ 9")
want_unpadded = [c for c in only_unpadded if c in si_codes and IDX.index_key(c, fake, SI_URL) not in si_codes]
wanted = R.wanted_courses({"url": SI_URL, "index": fake}, ["sierra"])
got_codes = sorted(c["code"] for c in wanted)
check("Sierra: two codes the records name unpadded and no other way (%s) are read zero-padded, AAD 28 and AAD 0028 "
      "once" % ", ".join(only_unpadded),
      len(only_unpadded) == 2 and want_unpadded == only_unpadded
      and got_codes == sorted(["AAD 0028"] + [_padded(c) for c in only_unpadded]), (only_unpadded, got_codes))

# San Mateo link texts with a no-break space or a dotted subject (index 48625416286 listed 39 with no code).
with open(os.path.join(FIX, "san_mateo_link_texts.json"), encoding="utf-8") as f:
    SM_LINKS = json.load(f)
sm2, sm2_no = IDX.link_list_index(SM_LINKS["pages"], SM_LINKS["list_page"])
check("San Mateo: 38 of the 39 links name a code (38 courses: FITN 201.1 to .4 are four courses, each its own code, "
      "S853), the one with no text is still listed",
      len(sm2) == 38 and [x["text"] for x in sm2_no] == [""]
      and all("FITN 201.%d" % n in sm2 and not sm2["FITN 201.%d" % n][0].get("also") for n in (1, 2, 3, 4))
      and "FITN 201" not in sm2, (len(sm2), sm2_no[:2], [c for c in sm2 if c.startswith("FITN 201")]))
check("San Mateo: ART 105 and COMM 110 (no-break space), P.E. 101, R.E. 100 and MUS. 130 (dots) read as codes",
      all(c in sm2 for c in ("ART 105", "COMM 110", "PE 101", "RE 100", "MUS 130")), sorted(sm2)[:6])

# Nothing drops silently: objective-shaped text under the heading and no item read files a flag and a reason.
aad_lines = pages("sierra_AAD_0012")[0].split("\n")
cut = aad_lines.index("Course Objectives")
prose = "\n".join(aad_lines[:cut + 1] + ["", "Students study visual communication in print, film and digital media "
                                                 "through projects and discussion.", ""] + aad_lines[
                                                     aad_lines.index("General Education Information"):])
flat = R.outline_reader_parse({"code": "AAD 0012", "report": GAPS["sierra_AAD_0012"]["report"], "status": 200}, prose)
check("a page whose objectives print as prose files 0 objectives with objectives_why and the objectives_unparsed flag",
      not flat["objectives"] and flat.get("objectives_why", "").startswith("objectives_unparsed")
      and R.UNPARSED_FLAG in flat["flags"] and len(flat["outcomes"]) == 4, (flat.get("objectives_why"), flat["flags"]))
kin_row = R.outline_reader_parse({"code": "KIN 0072", "report": EXPECT["sierra"]["KIN_0072"]["report"], "status": 200},
                                 "\n".join(pages("sierra_KIN_0072")))
cnt = R.outline_reader_counts([flat, kin_row])
check("the read's counts name the unparsed row by code, and it is not a skip (its SLOs file)",
      cnt["objectives_unparsed"] == 1 and cnt["objectives_unparsed_codes"] == ["AAD 0012"] and cnt["skips"] == {}
      and cnt["with_slos"] == 2 and R.UNPARSED_FLAG not in kin_row["flags"], cnt)
check("an outline with no objectives heading files no objectives_unparsed reason",
      "objectives_why" not in R.sierra_outline_parse("Catalog Description\nx\nCourse Student Learning Outcomes\n"
                                                    "CSLO #1: Do a thing.\nCSLO #2: Do another."))

print("\n%d failed" % len(fails) if fails else "\nall passed")
sys.exit(1 if fails else 0)
