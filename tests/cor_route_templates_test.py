#!/usr/bin/env python3
"""kb/cor_route_templates.py, the scheduler's use of it, and the reader's route index (audit fix 2(b), S763; Sam
approved at 4:34 AM PT, 2026-12-02: a route a person recorded in kb/cor_routes.json outranks a census skip).

WHAT THIS GUARDS:
  (1) a route whose text holds a host and a {code}, {CODE} or {KEY} path is read; one with no template is left alone;
  (2) a code fills the template in CourseLeaf's spelling (hyphens, case by the placeholder) or joined ({KEY}), and a
      decimal number keeps its point in each (S880);
  (3) the scheduler offers a recorded-route college a 12-page trial over its census skip, and a route recorded after
      a queue.json verdict outranks that verdict; an older verdict still holds;
  (4) on the committed files, Foothill and Long Beach City read as loaded (each receipt on file), and the reader's index for them uses
      the template with the CourseLeaf parser, while the Coast district's index is unchanged.

Run from repo root: python3 tests/cor_route_templates_test.py
"""
import importlib.util
import json
import os
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import cor_route_templates as T  # noqa: E402
import next_slo_colleges as N  # noqa: E402

FAILS = []


def check(name, ok, got=None):
    print(("PASS " if ok else "FAIL ") + name + ("" if ok else "  got: %r" % (got,)))
    if not ok:
        FAILS.append(name)


def write(root, rel, data):
    path = os.path.join(root, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        json.dump(data, f)


ROUTES = {"groups": [{"id": "cor_found", "colleges": [
    {"college": "Route U", "cor_system": "courseleaf", "route": "CourseLeaf CORs, catalog.ru.edu/course-outlines/{CODE}/",
     "on": "2026-11-28"},
    {"college": "Route L", "cor_system": "courseleaf", "route": "CourseLeaf public CORs, ru-public.courseleaf.com/courses/{code}/",
     "on": "2026-11-28"},
    {"college": "Route K", "cor_system": "srweb", "route": "Outlines, portal.ru.edu/Outlines.aspx?ck={KEY}; the point stays",
     "on": "2026-12-29"},
    {"college": "Pdf Only", "cor_system": "pdf_archive", "route": "A public PDF archive under /_web-items/pdf/", "on": "2026-11-28"}]}]}

with tempfile.TemporaryDirectory() as t:
    write(t, "cor_routes.json", ROUTES)
    got = T.templates(os.path.join(t, "cor_routes.json"))
    check("(1) the three template routes are read, the PDF archive is not", sorted(got) == ["Route K", "Route L", "Route U"],
          sorted(got))
    check("(1) the URL gains its scheme and the host folder names the host",
          got["Route U"]["url"] == "https://catalog.ru.edu/course-outlines/{CODE}/" and got["Route U"]["folder"] == "ru"
          and got["Route L"]["folder"] == "ru_public", got)
    check("(2) {CODE} fills upper case, hyphen-joined", T.course_url(got["Route U"]["url"], "C S 1A")
          == "https://catalog.ru.edu/course-outlines/C-S-1A/")
    check("(2) {code} fills lower case, punctuation dropped", T.course_url(got["Route L"]["url"], "ACCTG 200.")
          == "https://ru-public.courseleaf.com/courses/acctg-200/")
    # The decimal point inside a number stays (S880): Santa Rosa's December read asked for ADED7311 and KFIT11.
    check("(2) a decimal number keeps its point in every spelling, so KFIT 1.1 never reads as KFIT 11",
          T.course_url(got["Route U"]["url"], "ADED 731.1") == "https://catalog.ru.edu/course-outlines/ADED-731.1/"
          and T.course_url(got["Route L"]["url"], "KFIT 1.1") == "https://ru-public.courseleaf.com/courses/kfit-1.1/"
          and T.course_url(got["Route L"]["url"], "KFIT 1.1") != T.course_url(got["Route L"]["url"], "KFIT 11")
          and T.course_url(got["Route K"]["url"], "CS 50.13A") == "https://portal.ru.edu/Outlines.aspx?ck=CS50.13A",
          [T.course_url(got[r]["url"], "CS 50.13A") for r in ("Route U", "Route L", "Route K")])
    check("(2) {KEY} joins the subject and the number with nothing between, other punctuation dropped",
          T.course_url(got["Route K"]["url"], "C S 1A") == "https://portal.ru.edu/Outlines.aspx?ck=CS1A"
          and T.course_url(got["Route K"]["url"], "ACCTG 200.") == "https://portal.ru.edu/Outlines.aspx?ck=ACCTG200"
          and got["Route K"]["folder"] == "ru", got["Route K"])
    check("(2) an alternate spelling keeps the point too: a padded decimal drops its zeros alone",
          T.course_url_alternates(got["Route U"]["url"], "DANC 010.2")
          == ["https://catalog.ru.edu/course-outlines/DANC-10.2/"]
          and T.course_url_alternates(got["Route U"]["url"], "DANC 10.2") == [],
          T.course_url_alternates(got["Route U"]["url"], "DANC 010.2"))

    # (3) The scheduler on a small fixture: three colleges the census skips, two with a recorded route.
    names = ["Route U", "Route L", "Plain"]
    write(t, "exhibits_adoption.json", {"colleges": names, "credentials": {
        "Cred %d" % k: {"a": {str(i): [1.0, []] for i in range(3) if k < 3 - i}} for k in range(3)}})
    for slug, name in (("route_u", "Route U"), ("route_l", "Route L"), ("plain", "Plain")):
        write(t, "program_requirements_college/%s/capture.json" % slug, {"college": name, "catalog_url": "https://%s.edu/" % slug})
        write(t, "program_requirements_college/%s/records/1.json" % slug,
              {"college": name, "record": {"blocks": [{"courses": [{"code": "ABC %d" % i} for i in range(1, 6)]}]}})
    write(t, "course_outline_census/census_1.json", {"rows": [
        {"college": n, "cor_system": "none_found", "cor_access": "not_found", "cor_outline": "none_found"} for n in names]})
    write(t, "course_outcomes/queue.json", {"colleges": {
        "route_l": {"state": "none", "on": "2026-10-14", "by": "S387", "source": "a read", "why": "prints none"}}})
    by = {r["college"]: r for r in N.queue(t)[0]}
    check("(3) a recorded route outranks the census skip: a 12-page trial on its host",
          by["Route U"]["state"] == "trial" and "catalog=route_u" in by["Route U"]["trigger"][1]
          and "trial=12" in by["Route U"]["trigger"][1], by["Route U"])
    check("(3) a route recorded after a queue.json verdict outranks the verdict", by["Route L"]["state"] == "trial", by["Route L"])
    check("(3) a college with no recorded route keeps its census skip",
          by["Plain"]["state"] == "skip" and by["Plain"]["why"] == "the census found no course outline system", by["Plain"])
    write(t, "course_outcomes/queue.json", {"colleges": {
        "route_l": {"state": "none", "on": "2026-11-30", "by": "S700", "source": "a read", "why": "prints none"}}})
    check("(3) a verdict recorded after the route still holds", {r["college"]: r for r in N.queue(t)[0]}["Route L"]["state"] == "none")

# (4) The committed files.
real = {r["college"]: r for r in N.queue()[0]}
# Long Beach City is loaded too (receipt run 47296008734, #4166, S773n 2026-12-04): like Foothill below, the queue
# reads it as a gap against the committed live snapshot until main's next live pull moves the counts, then done.
r = real["Long Beach City College"]
check("(4) Long Beach City College is loaded from its recorded route (receipt 47296008734), not census-skipped",
      r["state"] in ("gap", "done") and "census found no course outline" not in (r["why"] or "")
      and os.path.exists(os.path.join(ROOT, "kb", "receipts", "course_outcomes_lbcc_public_47296008734.json")), r)
# Foothill is loaded (receipt run 47108269833, COBIx on #4111): the queue reads it as a gap against the committed live
# snapshot until main's next live pull moves the counts, then done. Never a census skip.
r = real["Foothill College"]
check("(4) Foothill College is loaded from its recorded route (receipt 47108269833), not census-skipped",
      r["state"] in ("gap", "done") and "census found no course outline" not in (r["why"] or "")
      and os.path.exists(os.path.join(ROOT, "kb", "receipts", "course_outcomes_foothill_47108269833.json")), r)
spec = importlib.util.spec_from_file_location("reader", os.path.join(ROOT, "kb", "_course_outcomes_read.py"))
R = importlib.util.module_from_spec(spec)
spec.loader.exec_module(R)
fi = R.catalog_index("foothill")
k = next(iter(fi["index"]))
url = fi["index"][k][0]["reports"][0]
check("(4) Foothill's index fills its recorded template and parses as CourseLeaf",
      fi["host"] == "foothill" and url.startswith("https://catalog.foothill.edu/course-outlines/")
      and R.page_system(url) == "courseleaf", (fi["host"], url, R.page_system(url)))
cc = R.catalog_index("coastline_community")
cc1 = next(iter(cc["index"].values()))[0]
check("(4) a Coast district college's index asks its own path first and the shared one after a 404 (S860)",
      cc["host"] == "cccd" and cc1["reports"][0].startswith("https://catalog.cccd.edu/coastline/courses/")
      and cc1["alt_reports"][0].startswith("https://catalog.cccd.edu/courses/"), cc1)

# (5) A zero-padded number (COBIx on #4111: read 47057296881 answered 404 on all 50 of Foothill's zero-padded codes).
FH = "https://catalog.foothill.edu/course-outlines/{CODE}/"
check("(5) a padded number's alternate drops its zeros; an unpadded code has none",
      T.course_url_alternates(FH, "ART 015A") == ["https://catalog.foothill.edu/course-outlines/ART-15A/"]
      and T.course_url_alternates(FH, "DANC 003A") == ["https://catalog.foothill.edu/course-outlines/DANC-3A/"]
      and T.course_url_alternates(FH, "MDIA 002C") == ["https://catalog.foothill.edu/course-outlines/MDIA-2C/"]
      and T.course_url_alternates(FH, "APSM 154C") == [] and T.course_url_alternates(FH, "ENGL 100") == []
      and T.course_url_alternates(FH, "C S 1A") == [],
      (T.course_url_alternates(FH, "ART 015A"), T.course_url_alternates(FH, "ENGL 100")))
# (6) A common course number without its C (Citrus College: read 48075657356 answered 404 on ENGL-C1000, and the
# catalog's own outline list, discover run 48119182712, addresses it at ENGL-1000; S783).
CT = "https://catalog.citruscollege.edu/course-outlines/{CODE}/"
check("(6) a common course number's alternate drops its C; the C run into the subject, a subject ending in C, and a "
      "three-digit number have none",
      T.course_url_alternates(CT, "ENGL C1000") == [CT.replace("{CODE}", "ENGL-1000")]
      and T.course_url_alternates(CT, "STAT C1000H") == [CT.replace("{CODE}", "STAT-1000H")]
      and T.course_url_alternates(CT, "ENGL C1000E") == [CT.replace("{CODE}", "ENGL-1000E")]
      and T.course_url_alternates(CT, "ARTHC 1100") == [] and T.course_url_alternates(CT, "MUSC 1000") == []
      and T.course_url_alternates(CT, "ENGL 103") == [],
      (T.course_url_alternates(CT, "ENGL C1000"), T.course_url_alternates(CT, "MUSC 1000")))
check("(6) one alternate per common course number, and an honors number keeps its letter",
      len(T.course_url_alternates(CT, "ENGL C1000")) == 1 and T.common_number_bare("HIST C1001H") == "HIST 1001H")

padded = [c for c, e in fi["index"].items() if e[0].get("alt_reports")]
check("(5) Foothill's index carries the alternate on its zero-padded codes and its common course numbers, and on no "
      "other",
      len(padded) >= 40 and all(any(w[0] == "0" and w[1:2].isdigit() for w in c.split())
                                or T.common_number_bare(c) for c in padded)
      and "ART 015A" in padded and fi["index"]["ART 015A"][0]["alt_reports"] == [FH.replace("{CODE}", "ART-15A")],
      (len(padded), padded[:3]))
ANSWERS = {FH.replace("{CODE}", "ART-015A"): 404, FH.replace("{CODE}", "ART-15A"): 200,
           FH.replace("{CODE}", "HIST-017C"): 404, FH.replace("{CODE}", "HIST-17C"): 404,
           FH.replace("{CODE}", "ENGL-1A"): 200, FH.replace("{CODE}", "KINS-82"): 404}
ASKED = []


LB = "https://lbcc-public.courseleaf.com/courses/{code}/"
check("(4c) a subject a host spells another way is tried after a 404: Long Beach's HSET 605 at gedhset-605 (S808)",
      T.course_url_alternates(LB, "HSET 605") == ["https://lbcc-public.courseleaf.com/courses/gedhset-605/"]
      and T.course_url_alternates(LB, "HSET 635") == ["https://lbcc-public.courseleaf.com/courses/gedhset-635/"]
      and T.course_url_alternates(LB, "ENGL 1") == []
      and T.course_url_alternates(FH, "HSET 605") == [] and T.subject_alias(FH, "HSET 605") is None,
      (T.course_url_alternates(LB, "HSET 605"), T.course_url_alternates(FH, "HSET 605")))

def fake_load(reader, url):
    ASKED.append(url)
    status = ANSWERS[url]
    text = "ART 15A\nStudent Learning Outcomes\n1. Draw.\n" if status == 200 else "Page not found"
    return {"status": status, "final_url": url, "title": "t", "body": text, "html": "<html><body>%s</body></html>" % text}


real_load = R.cor.load_full
R.cor.load_full = fake_load
rows = {}
try:
    for c in ("ART 015A", "HIST 017C", "ENGL 1A", "KINS 82"):
        course = {"code": c, "title": None, "course_id": None, "report": T.course_url(FH, c), "named_by": ["foothill"],
                  **({"alt_reports": T.course_url_alternates(FH, c)} if T.course_url_alternates(FH, c) else {})}
        filed = [R.read_one(None, course)]
        R.retry_alternates(None, course, filed)
        rows[c] = filed[-1]
finally:
    R.cor.load_full = real_load
a, h, e, k = rows["ART 015A"], rows["HIST 017C"], rows["ENGL 1A"], rows["KINS 82"]
check("(5) a 404 is read again with the zeros dropped, and the row records the slug that answered",
      a["status"] == 200 and a["report"].endswith("/ART-15A/") and a["report_first"].endswith("/ART-015A/")
      and a["reports_tried"] == [FH.replace("{CODE}", "ART-015A"), FH.replace("{CODE}", "ART-15A")]
      and a["code"] == "ART 015A", {x: a.get(x) for x in ("status", "report", "report_first", "reports_tried")})
check("(5) a code that answers 404 both ways stays a 404 at its first address, both tries on record",
      h["status"] == 404 and h["report"].endswith("/HIST-017C/") and len(h["reports_tried"]) == 2
      and "report_first" not in h, {x: h.get(x) for x in ("status", "report", "reports_tried")})
check("(5) a page that answers, and a 404 with no padded number, are asked once",
      e["status"] == 200 and "reports_tried" not in e and k["status"] == 404 and "reports_tried" not in k
      and len(ASKED) == 6 and not any("alt_reports" in r for r in rows.values()), (len(ASKED), sorted(k)))

print("\n" + ("%d FAILED" % len(FAILS) if FAILS else "all passed"))
sys.exit(1 if FAILS else 0)
