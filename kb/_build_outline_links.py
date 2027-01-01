#!/usr/bin/env python3
"""outline_links.js: the course outline reports a page may link, from the lists on file (S881).

A college's curriculum site (curriQunet, CurricUNET) lists the reports of each course and marks the ones any reader may open. A course page
links such a report only where the site's newest list on file marks it public, by the one rule of kb/public_outline_reports.py. A report no
list on file marks is named without a link until a fresh list says. An address that opens no report (a catalog page, a PDF, the statewide
outline) links as before. An outline read from eLumen links the college's public view, since its own address opens for a program only.

Run: python3 kb/_build_outline_links.py           write outline_links.js
     python3 kb/_build_outline_links.py --check   exit 1 where the file links a report no list on file marks public (tests/outline_links.test.js
                                                  fails on it), exit 2 where a list on file marks a report public and the file does not link it yet
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import public_outline_reports as reports  # noqa: E402

OUT = os.path.join(os.path.dirname(HERE), "outline_links.js")
HELD = re.compile(r"var PUBLIC = (\{.*?\});", re.S)

HEAD = """/* outline_links.js: which course outline addresses a page may link.
 *
 * A college's curriculum site lists the reports of each course and marks the ones any reader may open. An address that
 * opens a report (reportId=) is linked only where the site's own list marks that report public. Every other address, a
 * catalog page or a PDF, is linked as it stands. A page that gets "" back names the source without a link.
 *
 * The address an eLumen outline is read from opens for a program only. A person reads the same outline on the college's
 * public view, https://<college>.elumenapp.com/public/, so that is where such a link goes.
 *
 * A file a college sent us is filed under the address of our own work on it. That is no page of the college's, so it links nowhere.
 *
 * Written by kb/_build_outline_links.py from the lists in kb/course_outline_index. Do not edit it by hand.
 */
(function (root) {
  "use strict";
  var PUBLIC = """
TAIL = """;
  function page(url) {
    var u = String(url || ""), host = /^https?:\\/\\/([^\\/?#]+)/i.exec(u), report = /[?&]reportId=(\\d+)/i.exec(u);
    var view = /^https:\\/\\/api-prod\\.elumenapp\\.com\\/curriculum\\/api\\/.*[?&]tenant=([a-z0-9-]+\\.elumenapp\\.com)/i.exec(u);
    if (view) return "https://" + view[1].toLowerCase() + "/public/";
    if (/^https?:\\/\\/(?:www\\.)?github\\.com\\//i.test(u)) return "";
    if (!host || !report) return u;
    return (PUBLIC[host[1].toLowerCase()] || []).indexOf(Number(report[1])) > -1 ? u : "";
  }
  root.CPL_OUTLINE_LINKS = { page: page };
})(this);
"""


def public_by_host(filed: list[dict]) -> dict[str, list[int]]:
    """{host: the report ids its newest list on file marks public}, for the hosts whose search lists reports."""
    by_host: dict[str, list[dict]] = {}
    for index in filed:
        if reports.lists_reports(index):
            by_host.setdefault(reports.host_of(index), []).append(index)
    out = {}
    for host, indexes in sorted(by_host.items()):
        ids = sorted(i for i, public in reports._pooled(indexes).items() if public)
        if ids:
            out[host] = ids
    return out


def script(public: dict[str, list[int]]) -> str:
    rows = ",\n".join("    %s: %s" % (json.dumps(h), json.dumps(ids)) for h, ids in public.items())
    return HEAD + "{\n" + rows + "\n  }" + TAIL


def differences(held: dict, public: dict) -> tuple[list[str], list[str]]:
    """(reports the file links and no list on file marks public, reports a list marks public and the file does not link)."""
    pairs = lambda d: {(h, i) for h, ids in d.items() for i in ids}
    say = lambda s: ["%s report %d" % x for x in sorted(s)]
    return say(pairs(held) - pairs(public)), say(pairs(public) - pairs(held))


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args(argv)
    public = public_by_host(reports.filed_indexes())
    n = sum(map(len, public.values()))
    if a.check:
        with open(OUT, encoding="utf-8") as f:
            wrong, new = differences(json.loads(HELD.search(f.read()).group(1)), public)
        if new:
            print("%d public reports are on file and not linked yet; python3 kb/_build_outline_links.py adds them: %s" % (len(new), ", ".join(new)))
        if wrong:
            print("outline_links.js links %d reports no list on file marks public: %s. Run python3 kb/_build_outline_links.py" % (len(wrong), ", ".join(wrong)))
        if wrong or new:
            return 1 if wrong else 2
        print("outline_links.js links only reports a list on file marks public (%d on file, %d sites)" % (n, len(public)))
        return 0
    with open(OUT, "w", encoding="utf-8") as f:
        f.write(script(public))
    print("outline_links.js: %d public reports at %d sites" % (n, len(public)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
