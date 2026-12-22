#!/usr/bin/env python3
"""S862n: an eLumen capture reads the pages a person pinned, and a pin meets its page in either address form.

    python3 tests/program_requirements_elumen_pins_s862n_test.py

WHY. Diablo Valley's capture 46520468806 handed eight site_pages pins to the publish road and every one read "the
pinned page was not read" (kb/program_requirements_college/diablo_valley/capture.json), for two causes:

  a. 12143's page was read. The catalog writes it program,<slug> and the pin names it program/<slug>, so the two
     addresses never compared equal and 15839 kept the page (hunt-programs-diablo-valley-12143-pin-address-form).
  b. The other seven pages (31151 Plumbing among them) are in no menu, hub or index list, so the road never asked
     for them (hunt-programs-diablo-valley-pinned-pages-not-listed; Los Medanos's six are the same fault). Each
     answers the catalog's own content call (read 2026-12-22).

  1. _page_key() gives an eLumen program page one key for both forms, and changes no other address.
  2. site_pinned() finds a page read as program,<slug> for a pin written program/<slug>.
  3. el_pin_slugs() names the pinned slugs of the catalog being read, and none from another host or catalog.
  4. el_pages_fast() reads a pinned page no list names, once, in the form the catalog's listed pages write, counts
     it as pinned_pages, and asks for nothing more when no pin is handed.
  5. The capture hands the publish road the college's pins (a source check: the capture needs a browser).
  6. The filed account still shows the fault this fixes (it is the worked case, until the next capture replaces it).
Pure stdlib; no network.
"""
import inspect
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_college as C  # noqa: E402

FAILS = []
N = [0]


def check(ok, what):
    N[0] += 1
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


HOST = "https://dvc.elumenapp.com/catalog/DVC2026-2027Catalog/"
START = HOST + "home"
ANIMATION = "certificate-of-achievement-in-animation-fall-2020"
PLUMBING = "certificate-of-achievement-in-plumbing-fall-2026"
LISTED = "certificate-of-achievement-in-accounting-fall-2026"

# 1. One key for both forms.
check(C._page_key(HOST + "program," + ANIMATION) == C._page_key(HOST + "program/" + ANIMATION),
      "1 an eLumen program page has one key as program,<slug> and program/<slug>")
check(C._page_key(HOST + "program/" + ANIMATION) == HOST + "program/" + ANIMATION,
      "1 the slash form is unchanged")
check(C._page_key(HOST + "program," + ANIMATION) != C._page_key(HOST + "program," + PLUMBING),
      "1 two programs keep two keys")
other = "https://catalog.example.edu/catalog/2026/program,a-b"
check(C._page_key(other) == other, "1 an address on another host keeps its comma")
check(C._page_key(HOST + "department,art/program-x") == HOST + "department,art/program-x",
      "1 a comma outside the program segment is left alone")

# 2. The pin written with a slash binds on the page read with a comma (it is read, whatever the heading then says).
PROGRAMS = [{"control_number": "12143", "title": "Animation", "award": "Certificate of Achievement",
             "closed_list": [{"code": "ARTDM 160"}, {"code": "ARTDM 161"}]}]
PAGES = [{"url": HOST + "program," + ANIMATION, "title": "Certificate of Achievement in Animation",
          "h1": "Certificate of Achievement in Animation", "body": "ARTDM 160 ARTDM 161", "content": "",
          "codes": ["ARTDM 160", "ARTDM 161"], "got": {}}]
PINS = {"12143": {"url": HOST + "program/" + ANIMATION}}
answer = C.site_pinned(PROGRAMS, PAGES, PINS).get("12143") or {}
check(answer.get("why") != "the pinned page was not read",
      "2 site_pinned() finds the page read as program,<slug> for a pin written program/<slug>")
missing = C.site_pinned(PROGRAMS, PAGES, {"12143": {"url": HOST + "program/" + PLUMBING}}).get("12143") or {}
check(missing.get("why") == "the pinned page was not read", "2 a pin on a page that was not read still says so")

# 3. The pinned slugs of this catalog alone.
ALL_PINS = {
    "31151": {"url": HOST + "program/" + PLUMBING},
    "12143": {"url": HOST + "program," + ANIMATION},
    "12144": {"url": HOST + "program/" + ANIMATION + "/"},
    "50001": {"url": "https://dvc.elumenapp.com/catalog/DVC2025-2026Catalog/program/older-edition-fall-2025"},
    "50002": {"url": "https://lmc.elumenapp.com/catalog/DVC2026-2027Catalog/program/another-host-fall-2026"},
    "50003": {"url": HOST + "department/art"},
    "50004": {},
}
check(C.el_pin_slugs(ALL_PINS, START) == [ANIMATION, PLUMBING],
      "3 el_pin_slugs() names this catalog's pinned slugs once each, in control-number order")
check(C.el_pin_slugs({}, START) == [] and C.el_pin_slugs(None, START) == [], "3 no pin, no slug")


# 4. The publish road reads a pinned page no list names.
class Resp:
    def __init__(self, body):
        self.ok, self.status, self._body = body is not None, 200 if body is not None else 404, body

    def text(self):
        return self._body


class Request:
    def __init__(self, bodies):
        self.bodies, self.asked = bodies, []

    def get(self, url, timeout=None):
        self.asked.append(url)
        for part, body in self.bodies.items():
            if part in url:
                return Resp(body)
        return Resp(None)


class Reader:
    delay, loads = 0, 0

    def __init__(self, bodies):
        self.request = Request(bodies)

    def _robots_for(self, url):
        return None


def page(title, codes):
    return json.dumps({"html": "<header><h2>%s</h2></header><p>%s</p>" % (title, " ".join(codes))})


MENU = json.dumps({"html": '<a href="DVC2026-2027Catalog/program,%s">Accounting</a>' % LISTED})
BODIES = {
    "program," + LISTED: page("Certificate of Achievement in Accounting", ["BUSAC 186", "BUSAC 187"]),
    "program," + PLUMBING: page("Certificate of Achievement in Plumbing", ["PLUMB 110", "PLUMB 111"]),
    "program," + ANIMATION: page("Certificate of Achievement in Animation", ["ARTDM 160"]),
    "publish/DVC2026-2027Catalog,home": MENU,
}
reader, report = Reader(BODIES), {}
pages = C.el_pages_fast(reader, START, report, None, {}, {"31151": {"url": HOST + "program/" + PLUMBING},
                                                          "50001": ALL_PINS["50001"]})
urls = [pg["url"] for pg in pages]
check(HOST + "program," + PLUMBING in urls, "4 the pinned page is read, in the form the listed pages write")
check(len(pages) == 2 and report["elumen"].get("pinned_pages") == 1 and report["elumen"]["program_pages_listed"] == 2,
      "4 the account counts it: 2 listed, 1 of them pinned")
check(not any("older-edition" in u for u in reader.request.asked), "4 a pin on another catalog is not asked for")
bound = C.site_pinned([{"control_number": "31151", "title": "Plumbing", "award": "Certificate of Achievement",
                        "closed_list": [{"code": "PLUMB 110"}, {"code": "PLUMB 111"}]}], pages,
                      {"31151": {"url": HOST + "program/" + PLUMBING}}).get("31151") or {}
check(bound.get("why") != "the pinned page was not read", "4 the pin then meets the page the road read")

reader2, report2 = Reader(BODIES), {}
pages2 = C.el_pages_fast(reader2, START, report2, None, {}, {"99999": {"url": HOST + "program/" + LISTED}})
check(len(pages2) == 1 and report2["elumen"].get("pinned_pages") == 0
      and sum("program," + LISTED in u for u in reader2.request.asked) == 1,
      "4 a pinned page the menu already lists is read once")

reader3, report3 = Reader(BODIES), {}
pages3 = C.el_pages_fast(reader3, START, report3, None, {})
check(len(pages3) == 1 and "pinned_pages" not in report3["elumen"]
      and not any(PLUMBING in u for u in reader3.request.asked),
      "4 with no pin handed the road reads what it read before")

# 5. The capture hands the road its pins.
src = inspect.getsource(C.capture)
check("el_pages_fast(reader, start, report, reg.get(\"procedure\"), cache, site_pins)" in src,
      "5 capture() hands el_pages_fast() the college's pins")

# 6. The worked case, as filed.
filed = json.load(open(os.path.join(C.COLLEGE_DIR, "diablo_valley", "capture.json")))
if str(filed.get("run")) == "46520468806":
    pins = filed.get("site_pins") or {}
    check(len(pins) == 8 and all(p.get("why") == "the pinned page was not read" for p in pins.values()),
          "6 capture 46520468806 refused all eight Diablo Valley pins as not read")
    check(len(C.el_pin_slugs(pins, filed["catalog_url"])) == 8, "6 each of the eight names a page of that catalog")
else:
    print("note 6: Diablo Valley's capture is run %s, newer than the worked case; not checked" % filed.get("run"))

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
