#!/usr/bin/env python3
"""sequoias_pdf_outline_test.py: College of the Sequoias' PDF course outlines (S788n; COBIx's note on #4474).

Guards: (1) the paged list: the index follows the page's own Next address (PageFirstRow=76, 151 and on) on the list
page's path alone, never an address under /Lists/ or the Outlines folder page, and stops when the page prints no later
page; (2) one outline per course code, the newest version (Sam, 2026-12-08), the older versions named and never read;
(3) the reader takes the objectives under "COS Course Objectives:" and the SLOs under "Course Outcomes:"; (4) an
outline that prints only a link where its SLOs would be files objectives only, with the flag, and no outcome; (5) the
Sequoias parts join the Sequoias host's parser fingerprint alone, and Gavilan's filed PDF reads parse as they did;
(6) a refusal (401, 403, 429) from the Sequoias host stops the read.
No network. Run from the repo root: python3 tests/sequoias_pdf_outline_test.py
"""
import glob
import importlib.util
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
FIX = os.path.join(ROOT, "tests", "fixtures", "sequoias_cor")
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


IDX = load("coi", "kb/_course_outline_index.py")
R = load("cor_read", "kb/_course_outcomes_read.py")
LIST = "https://www.cos.edu/en-us/Governance/Academic-Senate/Curriculum-Committee/Pages/Curriculum-Committee.aspx"
OUTLINES = "https://www.cos.edu/en-us/Governance/Academic-Senate/Curriculum-Committee/Outlines/"

# 1. the paged list
with open(os.path.join(FIX, "list_page.json"), encoding="utf-8") as f:
    page = json.load(f)
nxt = IDX.next_page_url(page["next"], LIST)
check("the Next control's address is followed: PageFirstRow=76 on the list page's own path",
      nxt is not None and "PageFirstRow=76" in nxt and nxt.startswith(LIST + "?"), nxt)
check("an escaped address (\\u0026) reads as the address the control opens", nxt and "\\u0026" not in nxt and "&" in nxt, nxt)
check("from page two the next page is 151, never back to the page before",
      "PageFirstRow=151" in (IDX.next_page_url(
          [LIST + "?Paged=TRUE&PagedPrev=TRUE&PageFirstRow=1", "?Paged=TRUE&PageFirstRow=151&View=x"], nxt) or ""))
check("a page that prints no later page ends the list",
      IDX.next_page_url(["?Paged=TRUE&PagedPrev=TRUE&PageFirstRow=826"], LIST + "?Paged=TRUE&PageFirstRow=901") is None)
check("an address on another path is never followed (a /Lists/ page, the Outlines folder page)",
      IDX.next_page_url(["/en-us/Outcomes-Assessment/Lists/Course%20Outcomes/AllItems.aspx?PageFirstRow=76",
                         OUTLINES + "?PageFirstRow=76", "https://example.org/x.aspx?PageFirstRow=76"], LIST) is None)
check("the Sequoias host is a paged PDF list filed under its own folder",
      "www.cos.edu" in IDX.PAGED_LIST_HOSTS and IDX.PDF_LIST_HOSTS.get("www.cos.edu") == "cos")

# 2. the newest version per course code
files = IDX.paged_files(page["links"], LIST)
index = IDX.newest_per_code(files)
check("only the PDFs under the Outlines folder are kept, each once",
      len(files) == page["expect"]["files"] and all("/Curriculum-Committee/Outlines/" in f["href"] for f in files),
      [f["name"] for f in files])
check("one entry per course code", sorted(index) == page["expect"]["codes"], sorted(index))
for code, want in page["expect"]["newest"].items():
    e = index[code][0]
    check("%s: the newest version is the one report, the older named and not a report" % code,
          e["reports"] == [want] and want not in (e.get("older") or [])
          and len(e.get("older") or []) == page["expect"]["older"].get(code, 0), e)
check("no entry offers an older version as an alternate address to read",
      not any("alt_reports" in e for v in index.values() for e in v))

# 3 and 4. the reader


def text(name):
    with open(os.path.join(FIX, name + ".txt"), encoding="utf-8") as f:
        return f.read()


with open(os.path.join(FIX, "expect.json"), encoding="utf-8") as f:
    EXPECT = json.load(f)
for name, want in EXPECT.items():
    row = R.host_pdf_parse({"report": OUTLINES + name + ".pdf", "status": 200, **R.pdf_parse([text(name)])}, text(name))
    check("%s: %d outcome(s) under Course Outcomes, %d objective(s) under COS Course Objectives" % (
        name, want["outcomes"], want["objectives"]),
        len(row["outcomes"]) == want["outcomes"] and len(row["objectives"]) == want["objectives"],
        (row["outcomes"], row["objectives"]))
    check("%s: the first outcome and objective as printed" % name,
          (row["outcomes"][:1] or [None])[0] == want.get("first_outcome")
          and (row["objectives"][:1] or [None])[0] == want.get("first_objective"),
          (row["outcomes"][:1], row["objectives"][:1]))
    check("%s: the flag" % name, row.get("load_flag") == want.get("load_flag"), row.get("load_flag"))
    check("%s: no heading, page header or link filed as an item" % name,
          not any("Course Outcomes" in x or "COS Course Objectives" in x or "http" in x
                  for x in row["outcomes"] + row["objectives"]), row)
acct = R.cos_pdf_parse(text("ACCT_001"))
check("ACCT 001: a page's opening line inside the list is not part of an outcome (the third runs on past it)",
      len(acct["outcomes"]) == 3 and not any("ACCT 001:" in x for x in acct["outcomes"])
      and acct["outcomes"][2].startswith("Given a company's comparative balance sheets"), acct["outcomes"])
check("a wrapped line that opens with a number stays in its item",
      R.cos_pdf_parse(text("OLD_STYLE"))["objectives"][1] == "Evaluate an argument's validity in 2 steps.")
check("no table header line, ligature or no-break space is filed in an item",
      not any(ch in x for n in EXPECT for x in R.cos_pdf_parse(text(n))["objectives"] + R.cos_pdf_parse(text(n))["outcomes"]
              for ch in ("\ufb01", "\ufb02", "\u00a0")))
whole = "Proposer:\nName: Email:\nA Person person@cos.edu\n" + text("MUS_037") + "Textbooks or other support materials\n"
kept = R.host_page_text(OUTLINES + "MUS 037.pdf", whole)
check("a Sequoias trial's page file keeps the two sections alone: no proposer line, and the same parse",
      "@" not in kept and "Proposer" not in kept and "Textbooks" not in kept
      and R.cos_pdf_parse(kept)["outcomes"] == R.cos_pdf_parse(whole)["outcomes"]
      and R.cos_pdf_parse(kept)["objectives"] == R.cos_pdf_parse(whole)["objectives"] and len(R.cos_pdf_parse(kept)["outcomes"]) == 3, kept[:200])
check("an outline with neither heading files one line that says so",
      R.host_page_text(OUTLINES + "X.pdf", "Proposer:\nA Person person@cos.edu\n").startswith("[no line names"))
older = R.host_page_text(OUTLINES + "X.pdf", "A Person person@cos.edu\nOriginator: A Person\nOBJECTIVES\nA. Swim.\n" + "x\n" * 40 + "the end\n")
check("an outline in neither shape files the lines around each line that names a list, no email or originator line",
      "OBJECTIVES" in older and "A. Swim." in older and "@" not in older and "A Person" not in older
      and "the end" not in older, older[:80])
check("another host's page file is its whole text",
      R.host_page_text("https://www.gavilan.edu/committee/curriculum/docs/cor/ACCT/ACCT_103.pdf", whole) == whole)
peac = R.cos_pdf_parse(text("PEAC_002"))
check("PEAC 002 (2017): the older shape, each objective closed by its own number after the text, a wrapped one whole",
      peac["objectives"][2] == "Acquire a basic knowledge of the body and how to regulate weight gain/loss through "
      "proper exercise and diet." and peac["objectives_lead"].startswith("The main concepts for this course")
      and not any(x.rstrip().endswith(("1.", "2.", "3.")) and x[-3:-2].isdigit() for x in peac["objectives"]), peac["objectives"])
check("PEAC 002: the SLO link line files no outcome, and says why", peac["outcomes"] == [] and peac["shape"] == "none"
      and "link" in (peac.get("why_none") or ""), peac.get("why_none"))
check("an older outline's Institutional Outcomes are never filed as the course's",
      R.cos_pdf_parse("OUTCOMES:\nCourse Objectives\nSwim a lap.1.\nInstitutional Outcomes\nParticipate in active "
                      "living.1.\nAssignments \n")["objectives"] == ["Swim a lap."])
whole_old = "Topics\n" + text("PEAC_002").replace("SLO: http", "ORIGINATOR: A Person\nDATE: 02/24/2017\nSLO: http")
kept_old = R.host_page_text(OUTLINES + "PEAC 002.pdf", whole_old)
check("an older outline's page file keeps its objectives and its SLO link line, never the originator's name",
      "ORIGINATOR" not in kept_old and "A Person" not in kept_old and "SLO: http" in kept_old
      and R.cos_pdf_parse(kept_old)["objectives"] == peac["objectives"], kept_old)
old = [n for n, w in EXPECT.items() if w.get("load_flag")]
check("an outline with only a link where its SLOs would be is among the fixtures", bool(old), list(EXPECT))
check("the flag is a bare snake_case word", R.COS_LINK_FLAG == "objectives_only_slo_link")
other = {"report": "https://www.gavilan.edu/committee/curriculum/docs/cor/ACCT/ACCT_103.pdf", "status": 200, "outcomes": ["x"]}
check("a row from another host comes back as it was", R.host_pdf_parse(other, text(old[0])) == other)
gone = {"report": OUTLINES + "X.pdf", "status": 404, "outcomes": []}
check("a row that did not answer 200 comes back as it was", R.host_pdf_parse(gone, "") == gone)
# A row short of a list keeps the lines that name one; a contact line never rides along (COBIx on #4485).
contact = R.cos_pdf_parse("Proposer: Pat Example, Outcomes Coordinator\nORIGINATOR: Pat Example (objectives)\n"
                          "pat.example@cos.edu SLO lead\nName of the objectives committee chair\n"
                          "Units: 3\nCourse objectives are on file\n")
check("a row short of a list keeps the lines naming one, never an email, proposer, originator or name line",
      contact.get("lines_naming_a_list") == ["Course objectives are on file"], contact.get("lines_naming_a_list"))

# 5. the fingerprint, and Gavilan's filed reads
base = R.parser_fingerprint("https://rccd.curriqunet.com/")
gav = R.parser_fingerprint("https://www.gavilan.edu/committee/curriculum/course_outline_1.php")
with open(os.path.join(ROOT, "kb", "course_outcomes", "gavilan_recall.json"), encoding="utf-8") as f:
    recall = json.load(f)
check("the Sequoias parts join the Sequoias host's fingerprint", R.parser_fingerprint(LIST) not in (base, gav))
check("Gavilan's fingerprint is the one its recall count names (its gate does not move)",
      gav in json.dumps(recall), gav)
right = wrong = 0
for folder in sorted(glob.glob(os.path.join(ROOT, "kb", "course_outcomes", "trial_*"))):
    try:
        with open(os.path.join(folder, "read.json"), encoding="utf-8") as f:
            d = json.load(f)
    except (OSError, ValueError):
        continue
    if "gavilan.edu" not in (d.get("host") or ""):
        continue
    for row in d["rows"]:
        path = os.path.join(folder, R.page_stem(row) + ".txt")
        if row.get("status") != 200 or not os.path.exists(path):
            continue
        with open(path, encoding="utf-8") as f:
            t = f.read()
        again = R.host_pdf_parse({**row, **(R.pdf_parse([t]) if t.strip() else {})}, t)
        same = again.get("outcomes") == row.get("outcomes") and again.get("objectives") == row.get("objectives")
        right, wrong = right + same, wrong + (not same)
print("  Gavilan's filed PDF trials parsed again: %d as filed, %d changed" % (right, wrong))
check("every filed Gavilan trial page parses as it was filed (at least 12 pages)", wrong == 0 and right >= 12, (right, wrong))

# 6. a refusal stops the read
check("a 401, 403 or 429 from the Sequoias host is a refusal",
      all(R.refused({"report": OUTLINES + "X.pdf", "status": s}) for s in (401, 403, 429)))
check("a 404 or a 200 is not; nor is another host's 403",
      not R.refused({"report": OUTLINES + "X.pdf", "status": 404}) and not R.refused({"report": OUTLINES + "X.pdf", "status": 200})
      and not R.refused({"report": "https://www.gavilan.edu/x.pdf", "status": 403}))

print("sequoias_pdf_outline_test: " + ("all passed" if not fails else "%d FAILED" % len(fails)))
sys.exit(1 if fails else 0)
