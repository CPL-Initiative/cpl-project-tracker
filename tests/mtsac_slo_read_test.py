#!/usr/bin/env python3
"""Mt. San Antonio's SLO pages (S683; the Courses area's ask 5 on #3533): the reader and its self-recall count.

The failure modes these checks pin: a full read of a page no load has proved, run before anyone has counted its
outcomes by eye (S681: Chabot's load filed 1,013 objectives as SLOs); a self-recall count that calls a page right
when only one kind matches; a Mt. San Antonio page filed under the host label "www"; a course code sent into the
page address unencoded. The self-recall itself runs over kb/course_outcomes/mtsac_recall.json, the filed trial pages
a person read by eye; until that file exists the count is 0 of 0 and the full read refuses. Pure-stdlib python.

S880 (2026-12-29) adds the route from the college's own outline list. Full read 44710704435 asked for R-TV 10 as TV 10
and VOC EL10 as EL 10, took the site's empty page for the course's, and never asked for DN-T 18 or VOC HHA. The checks
under 1, 5 and 6 pin those three: an address built from a cut code, an empty page filed with no reason, and a new-only
read that asks again for a page whose SLOs are filed.
"""
import glob
import gzip
import importlib.util
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
spec = importlib.util.spec_from_file_location("course_outcomes_read", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
read = importlib.util.module_from_spec(spec)
spec.loader.exec_module(read)

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


SITE = "https://www.mtsac.edu/slo/index.html?course="
OUT = os.path.join(ROOT, "kb", "course_outcomes")


def filed_rows(pattern):
    return [r for path in sorted(glob.glob(os.path.join(OUT, pattern))) for r in json.load(open(path))["rows"]]


# 1. The route: the college's own outline list first, then the records' codes the list lacks, as the records print them.
ix = read.catalog_index("mt_san_antonio")
courses = read.wanted_courses(ix, ["mt_san_antonio"])
asked_for = {c["code"]: c for c in courses}
outlines = {r["code"]: r for r in filed_rows("mtsac_webcms/read_*_p*of*.json") if r.get("code")}
off = [c for c, r in outlines.items() if asked_for.get(c, {}).get("report") != r["report"]
       or asked_for[c].get("control_number") != r["control_number"]]
check("1 GUARD: every outline on the college's list is asked for at the address the list links, under the code and the "
      "control number its live objective rows carry", len(outlines) == 2086 and not off, (len(outlines), off[:5]))
cut = [c for c in ("TV 10", "TV 18", "EL 10", "ASC 16", "FSH 17", "BM 52", "CC 2", "AGR 02", "ENG 1") if c in asked_for]
check("1 GUARD: no address comes from a cut code: VOC EL10 and VOC ASC16 at the list's address, R-TV 10 and DN-T 18 "
      "(the list holds neither) at the code the records print", not cut
      and [asked_for.get(c, {}).get("report") for c in ("VOC EL10", "VOC ASC16", "R-TV 10", "DN-T 18")]
      == [SITE + "VOC%20EL10", SITE + "VOC%20ASC16", SITE + "R-TV%2010", SITE + "DN-T%2018"], cut)
printed = {read._course_key.fold(read._course_key.raw_key(c))
           for c in read.index_mod._record_raw_codes("mt_san_antonio")}
lost = printed - {read._course_key.fold(read._course_key.raw_key(c)) for c in asked_for}
check("1 every code the loaded records print is asked for once, with or without an outline on the list",
      not lost and len(asked_for) == len(courses), sorted(lost)[:5])
check("1 a course off the list carries its own flag and the lower confidence, and no control number",
      asked_for["R-TV 10"]["flags"] == ["source_mtsac_slo_page", "no_outline_in_college_list"]
      and asked_for["R-TV 10"]["confidence"] == 80 and "control_number" not in asked_for["R-TV 10"]
      and asked_for["VOC EL10"]["flags"] == ["source_mtsac_slo_page"] and asked_for["VOC EL10"]["confidence"] == 90)
check("1 the outline with no subject is left out with its reason, never guessed and never dropped without a word",
      [(x["outline_id"], bool(x["why"])) for x in ix["left_out"]] == [(42543, True)], ix["left_out"])
check("1 the read files under host mtsac, never the address's first label (www)", ix.get("host") == "mtsac")
trial = read.trial_courses(ix, courses, 12)
check("1 the trial asks for the route's own twelve pages at the site's spelling, each for the course it belongs to",
      tuple(c["site_code"] for c in trial) == read.MTSAC_TRIAL and len(trial) == 12
      and (trial[0]["code"], trial[0]["report"]) == ("AGOR 1", SITE + "AGOR%201%20%28VOC%29"), trial[:1])

# 2. The gate: no full read before the self-recall count passes.
rc = read.mtsac_recall()
if not rc["ok"]:
    try:
        read.main(["--catalog", "mt_san_antonio", "--part", "1", "--of", "1"])
        refused = False
    except SystemExit as exc:
        refused = "self-recall" in str(exc)
    check("2 GUARD: with the self-recall count short, a full read refuses before it loads a page", refused)
else:
    check("2 GUARD: the self-recall count passes, so a full read may run", rc["ok"])


# 3. The count itself, on a filed folder shaped like a trial's: right only when both kinds match by eye.
def page(slos, objectives):
    text = "Mt. San Antonio College\nStudent Learning Outcomes\n" + "\n".join(
        "%d. %s" % (i + 1, s) for i, s in enumerate(slos))
    if objectives:
        text += "\nCourse Objectives\n" + "\n".join("%d. %s" % (i + 1, s) for i, s in enumerate(objectives))
    return text + "\n"


with tempfile.TemporaryDirectory() as tmp:
    folder = os.path.join(tmp, "trial_1")
    os.makedirs(folder)
    pages = {"ACCT 1A": (["Prepare a balance sheet.", "Record journal entries."], []),
             "BIOL 1": (["Explain cell structure."], ["Describe mitosis.", "Use a microscope."])}
    for code, (slos, objs) in pages.items():
        stem = code.replace(" ", "_")
        open(os.path.join(folder, stem + ".txt"), "w").write(page(slos, objs))
        with gzip.open(os.path.join(folder, stem + ".html.gz"), "wt") as f:
            f.write("<html><body></body></html>")
    got = {c: read.parse_page("<html></html>", page(*pages[c]), "other") for c in pages}
    eye = {"trial": "1", "pages": {c: {"slo": len(got[c]["outcomes"]), "objective": len(got[c]["objectives"]),
                                       "by": "fixture"} for c in pages}}
    path = os.path.join(tmp, "recall.json")
    json.dump(eye, open(path, "w"))
    all_right = read.mtsac_recall(path, tmp)
    eye["pages"]["BIOL 1"]["objective"] += 1
    json.dump(eye, open(path, "w"))
    one_off = read.mtsac_recall(path, tmp)
    eye["pages"]["CHEM 10"] = {"slo": 2, "objective": 0, "by": "fixture"}
    json.dump(eye, open(path, "w"))
    try:
        unfiled = read.mtsac_recall(path, tmp)
    except FileNotFoundError as exc:
        unfiled = {"wrong": [], "raised": str(exc)}
check("3 a hand count for a page the trial never filed counts wrong as 'page not filed', not a crash",
      ("CHEM 10", {"slo": 2, "objective": 0}, "page not filed") in unfiled["wrong"], unfiled)
check("3 a page counts right when both its SLO and objective counts match by eye",
      all_right["right"] == 2 and not all_right["wrong"], all_right)
check("3 a page whose objectives miss by one counts wrong, even with its SLOs right",
      one_off["right"] == 1 and [w[0] for w in one_off["wrong"]] == ["BIOL 1"], one_off)
check("3 two right pages are too few to pass: the count needs %d" % read.MTSAC_RECALL_PAGES,
      all_right["ok"] is False and "at least %d" % read.MTSAC_RECALL_PAGES in all_right["why"])

# 4. The self-recall on Mt. San Antonio's own filed pages, printed so the count is on the record.
print("self-recall on filed Mt. San Antonio pages: %d right of %d%s" % (
    rc["right"], rc["pages"], "" if rc["ok"] else " (%s)" % rc["why"]))
for code, want, seen in rc["wrong"]:
    print("  wrong %-10s by eye %s, parsed %s" % (code, want, seen))
if os.path.exists(read.MTSAC_RECALL):
    check("4 the hand-read pages parse right on %d%% of at least %d pages"
          % (int(read.MTSAC_RECALL_SHARE * 100), read.MTSAC_RECALL_PAGES), rc["ok"], rc["why"])

# 5. A new-only read. The filed read's own folder shape, holding read 44710704435 alone, so the check says the same
# after the next read is filed.
with tempfile.TemporaryDirectory() as tmp:
    for path in glob.glob(os.path.join(OUT, "mtsac", "read_44710704435_p*of5.json")):
        os.symlink(path, os.path.join(tmp, os.path.basename(path)))
    left, count = read.new_only(courses, read.filed_with_outcomes(tmp))
filed = {r["report"] for r in filed_rows("mtsac/read_44710704435_p*of5.json") if r.get("outcomes")}
again = [c["code"] for c in left if c["report"] in filed]
owed = [c for c, r in outlines.items() if r["report"] not in filed and c not in {x["code"] for x in left}]
check("5 GUARD: a new-only read asks for none of the 1,073 pages whose SLOs are filed, and for every other outline on "
      "the college's list", len(filed) == 1073 and count["already_read"] == 1073 and not again and not owed
      and any(c["report"] == SITE + "VOC%20EL10" for c in left), (count, again[:5], owed[:5]))

# 6. The site's empty page: read with none, for a reason in words, and a skip the load counts.
folder = os.path.join(OUT, "trial_44687943107")


def settled(asked, stem, **more):
    """The filed trial page as a full read files it: parsed, then settled with the page's text."""
    text = open(os.path.join(folder, stem + ".txt")).read()
    row = {**asked_for[asked], **more, "status": 200,
           **read.parse_page(gzip.open(os.path.join(folder, stem + ".html.gz"), "rt").read(), text, "other",
                             asked_for[asked]["report"])}
    rows = [row]
    read.settle_row(rows, dict(row, _text=text if read.needs_page_text(row["report"]) else ""))
    return rows[0]


empty = settled("AABS 1", "AABS_1", site_code=None)
check("6 GUARD: a page that holds the site's empty template files as read with none, with that reason",
      empty["shape"] == "none" and empty["outcomes"] == [] and empty.get("course_printed", 0) is None
      and "empty page" in (empty.get("why_none") or "") and "does not hold this course" in empty["why_none"], empty)
full = settled("HIST 1", "HIST_1") if "HIST 1" in asked_for else settled("SPAN 1", "SPAN_1")
check("6 a page that prints the course keeps its outcomes, the course number it prints and no reason",
      len(full["outcomes"]) >= 2 and full.get("course_printed") == full["code"] and "why_none" not in full, full)
wrong = settled("AABS 1", "SPAN_1")
check("6 GUARD: a page that prints another course's number loads nothing and says which course it printed",
      "SPAN 1" in (wrong.get("why_none") or ""), wrong.get("why_none"))
spec_l = importlib.util.spec_from_file_location("course_outcomes_load", os.path.join(ROOT, "kb", "_course_outcomes_load.py"))
load = importlib.util.module_from_spec(spec_l)
spec_l.loader.exec_module(load)
with tempfile.TemporaryDirectory() as tmp:
    path = os.path.join(tmp, "read_1_p1of1.json")
    unnamed = dict(full, code="VOC XYZ1", named_by=[])
    json.dump({"run": "1", "slugs": "mt_san_antonio", "part": 1, "of": 1, "complete": True, "source_kind": "course_outline",
               "system": "other", "collects": ["slo", "objective"], "rows": [empty, full, wrong, unnamed]}, open(path, "w"))
    rows, skipped = load.rows_from([path], "mtsac")
check("6 the load counts the empty page and the wrong page as skips with their reasons, and posts the others for the "
      "college under the route's flag and confidence",
      [(r["course_code"], r["college"], r["kind"], r["confidence"], r["flags"][0]) for r in rows]
      == [(c, "Mt. San Antonio College", "slo", 90, "source_mtsac_slo_page") for c in (full["code"], "VOC XYZ1")]
      and "not_in_program_records" in rows[1]["flags"]
      and [s["why"] for s in skipped] == [empty.get("why_none"), wrong.get("why_none")], (rows, skipped))

# 7. The site's own course list, read from the page as served: which of its spellings a course goes by.
SERVED = """<ul class="list"><li><a class="discipline" href="/slo/index.html?course=R-TV 9#slo_course_results">Radio (R-TV 9)</a></li>
<li>\n<a class="discipline" href="/slo/index.html?course=VOC%20EL10#slo_course_results"> Electricity (VOC EL10)\n</a></li>
<li><a class="discipline" href="/slo/index.html?unit=Music#slo_discipline_results">Music</a></li></ul>"""
listed = list(read.mtsac_site_courses(SERVED))
spelled = {c["code"]: c["site_code"] for c in read.mtsac_site_spelling(
    [{"code": "R-TV 09"}, {"code": "VOC EL10"}, {"code": "EL 10"}], listed)}
check("7 the site's list gives each course the site's own spelling, and none to a code it does not list",
      read.mtsac_site_courses(SERVED) == {"R-TV 9": "Radio", "VOC EL10": "Electricity"} and spelled == {"R-TV 09": "R-TV 9", "VOC EL10": "VOC EL10", "EL 10": None},
      (listed, spelled))


class _Reply:
    headers = {}

    def __init__(self, status):
        self.status, self.ok = status, status == 200

    def text(self):
        return SERVED


class _Site:
    delay = 0

    def __init__(self, robots, status):
        self.rules, self.status, self.asked, self.request = robots, status, 0, self

    def _robots_for(self, url):
        return self.rules

    def get(self, url, timeout=0):
        self.asked += 1
        return _Reply(self.status)


closed, denied, open_ = _Site("User-agent: *\nDisallow: /slo/\n", 200), _Site(None, 403), _Site(None, 200)
answers = [read.mtsac_site_list(x) for x in (closed, denied, open_)]
check("7 GUARD: a refusal ends the read there: robots.txt is obeyed before the request, and a 403 is named a refusal",
      [bool(a.get("refused")) for a in answers] == [True, True, False] and closed.asked == 0 and denied.asked == 1
      and answers[2]["listed"] == 2 and read.refused({"report": SITE + "AD%2010", "status": 403}), answers)

passed = sum(1 for _, ok, _ in results if ok)
for name, ok, why in results:
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok or not why else " — " + str(why)))
print("\nmtsac_slo_read_test.py: %d/%d checks passed" % (passed, len(results)))
sys.exit(0 if passed == len(results) else 1)
