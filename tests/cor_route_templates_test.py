#!/usr/bin/env python3
"""kb/cor_route_templates.py, the scheduler's use of it, and the reader's route index (audit fix 2(b), S763; Sam
approved at 4:34 AM PT, 2026-12-02: a route a person recorded in kb/cor_routes.json outranks a census skip).

WHAT THIS GUARDS:
  (1) a route whose text holds a host and a {code} or {CODE} path is read; one with no template is left alone;
  (2) a code fills the template in CourseLeaf's spelling (hyphens, case by the placeholder);
  (3) the scheduler offers a recorded-route college a 12-page trial over its census skip, and a route recorded after
      a queue.json verdict outranks that verdict; an older verdict still holds;
  (4) on the committed files, Foothill and Long Beach City are offered a trial, and the reader's index for them uses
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
    {"college": "Pdf Only", "cor_system": "pdf_archive", "route": "A public PDF archive under /_web-items/pdf/", "on": "2026-11-28"}]}]}

with tempfile.TemporaryDirectory() as t:
    write(t, "cor_routes.json", ROUTES)
    got = T.templates(os.path.join(t, "cor_routes.json"))
    check("(1) the two template routes are read, the PDF archive is not", sorted(got) == ["Route L", "Route U"], sorted(got))
    check("(1) the URL gains its scheme and the host folder names the host",
          got["Route U"]["url"] == "https://catalog.ru.edu/course-outlines/{CODE}/" and got["Route U"]["folder"] == "ru"
          and got["Route L"]["folder"] == "ru_public", got)
    check("(2) {CODE} fills upper case, hyphen-joined", T.course_url(got["Route U"]["url"], "C S 1A")
          == "https://catalog.ru.edu/course-outlines/C-S-1A/")
    check("(2) {code} fills lower case, punctuation dropped", T.course_url(got["Route L"]["url"], "ACCTG 200.")
          == "https://ru-public.courseleaf.com/courses/acctg-200/")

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
for name in ("Foothill College", "Long Beach City College"):
    r = real[name]
    check("(4) %s is offered a read of its recorded route, not skipped" % name,
          r["state"] in ("trial", "read", "load", "reading") and "census found no course outline" not in (r["why"] or ""), r)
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
check("(4) the Coast district's index is unchanged",
      cc["host"] == "cccd" and next(iter(cc["index"].values()))[0]["reports"][0].startswith("https://catalog.cccd.edu/courses/"))

print("\n" + ("%d FAILED" % len(FAILS) if FAILS else "all passed"))
sys.exit(1 if FAILS else 0)
