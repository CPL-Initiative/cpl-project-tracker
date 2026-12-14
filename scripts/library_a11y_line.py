#!/usr/bin/env python3
"""The accessibility line on a Library Pages folder the check run does not plan.

Sam, 2026-12-13 (r-library-a11y-line-on-all-materials-sam-2026-12-13): the accessibility line goes on all materials,
in one of two labels. Automated only: "Passed an automated check against WCAG 2.1 AA and Section 508 (axe-core,
<date>). A person has not yet reviewed it." Certified, once someone other than the maker reviews it: "Certified to WCAG
2.1 AA and Section 508. Passed an automated check (axe-core) and reviewed by <name>, <date>."

scripts/library_check.py stamps every page whose cpl_library record names library/<its slug>/ (and the Innovation
Showcase pages). Four folders sit outside it: library/adopt/ and library/cpl-opportunity/ (built pages with no record
of their own) and library/chancellor-summit-address/ and library/ell-healthcare-pathways-cpl-starting-points/ (legacy
records whose folder is not their slug; Sam, 2026-12-08, 4:26 PM PT, kept the check run off them). This script gives
such a folder the same line through the same helpers: the engine (scripts/a11y.js with library_check.config.js, Light
and Dark), the report beside the page (library_check.report_text, with the page's content sha256), and the marked block
(library_check.footer_block and stamp). Only the wording is the automated-only label.

    python3 scripts/library_a11y_line.py FOLDER [FOLDER ...]     FOLDER is the name under library/, e.g. adopt

On a pass it writes library/FOLDER/accessibility/<UTC stamp>.txt and stamps the automated-only label, its date the
check's date in California and its link the report. On a fail it writes the report, prints the findings and leaves a
page with no line untouched; a page that carried a line reads Not yet certified. It refuses a folder holding a check
run's proof (an accessibility/*.json), whose line library_check.py owns. It writes no table.

The line binds to the page: tests/library_check_footer.test.js fails when a stamped folder loses its line or its
content no longer matches the sha its report recorded. After an edit to such a page, run this script again.
"""
import json
import os
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import library_check as lc  # noqa: E402

ROOT = lc.ROOT
# The automated-only label as library_check.footer_line fills a division template: {standard} and {date} from the
# check; with no {report} in it, footer_line links the words "Check record" to the report.
AUTOMATED = dict(lc.DEFAULT_SETTINGS, footer_template="Passed an automated check against {standard} (axe-core, {date}). "
                 "A person has not yet reviewed it.")


def refuse(folder):
    """Why the folder cannot be stamped here, or "". Pure but for the checkout."""
    if not lc.lp.SLUG.match(folder or ""):
        return "%s is not a Library folder name" % folder
    d = ROOT / "library" / folder
    if not (d / "index.html").is_file():
        return "library/%s/index.html is not in the checkout" % folder
    if any((d / "accessibility").glob("*.json")):
        return "library/%s/ holds a check run's proof: scripts/library_check.py owns its line" % folder
    return ""


def main(argv):
    folders = argv[1:]
    bad = [w for w in (refuse(f) for f in folders) if w]
    if not folders or bad:
        print("\n".join(bad) or __doc__.split("\n\n")[3], file=sys.stderr)
        return 2
    at = datetime.now(timezone.utc).replace(microsecond=0)
    sha = {f: lc.content_hash((ROOT / "library" / f / "index.html").read_text(encoding="utf-8")) for f in folders}
    os.environ["LIBRARY_CHECK_FILES"] = json.dumps({f: "library/%s/index.html" % f for f in folders})
    with tempfile.TemporaryDirectory() as tmp:
        out = lc.run_engine(folders, os.path.join(tmp, "engine.json"))
    status = 0
    for f in folders:
        p = ROOT / "library" / f / "index.html"
        page = p.read_text(encoding="utf-8")
        if lc.content_hash(page) != sha[f]:
            print("library/%s/index.html changed during the check: run again" % f, file=sys.stderr)
            status = 1
            continue
        res = lc.engine_result(out, f)
        title = ""
        if "<title>" in page:
            title = page.split("<title>", 1)[1].split("</title>", 1)[0].strip()
        record = {"slug": f, "title": title or f, "url": lc.pages_url(f)}
        rel = "library/%s/accessibility/%s.txt" % (f, at.strftime("%Y%m%d-%H%M%SZ"))
        report_url = lc.SITE + rel
        (ROOT / rel).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / rel).write_text(
            lc.report_text(record, "page", record["url"], AUTOMATED, res, out or {}, "", at)
            + "Recorded by: scripts/library_a11y_line.py, which runs the same engine for a Library folder the check run "
              "does not plan; this check has no cpl_library_checks row.\n"
            + "Page content sha256 (the accessibility line taken out): %s\n" % sha[f], encoding="utf-8")
        if res["pass"]:
            chk = {"result": "pass", "standard": AUTOMATED["standard"], "checked_at": at.isoformat(),
                   "report_url": report_url}
            p.write_text(lc.stamp(page, lc.footer_block(chk, AUTOMATED)), encoding="utf-8")
            print("library/%s: passed, line stamped (%s)" % (f, rel))
        else:
            status = 1
            if lc.footer_of(page):
                p.write_text(lc.stamp(page, lc.footer_block(None, AUTOMATED)), encoding="utf-8")
            print("library/%s: did not pass (%d findings; %s)%s" % (f, res["findings"], rel,
                  "".join("\n  " + ln for ln in res["lines"])))
    return status


if __name__ == "__main__":
    sys.exit(main(sys.argv))
