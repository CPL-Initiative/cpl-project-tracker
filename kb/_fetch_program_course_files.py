#!/usr/bin/env python3
"""Fetch the CCCCO Data Mart "College Master Course/Program File" for EVERY
college and concatenate to one CSV — the "no Select All" workaround.

The Data Mart (https://datamart.cccco.edu/Courses/College_MCF.aspx) is an
ASP.NET WebForms report with a per-college dropdown and no bulk export. A real
headless browser (Playwright/Chromium) drives it: read the College combo's
full item list, then for each college select the file type, View Report, and
Export → CSV. A browser handles all the __VIEWSTATE / postback machinery.

File types (confirmed from the live dropdown):
  - "Master Course File"   → course-level, with Max/Min Units (no program link)
  - "Program File"         → program-level (title / award / status)
  - "Program Course File"  → the program→course JOIN (what the graph needs)

We pull "Program Course File" (the keystone join) and "Program File" (fresh
program metadata, so we stop depending on the stale coci_program_export snapshot).

Outputs (repo-relative):
  kb/reference/coci_program_course_file.csv
  kb/reference/coci_program_file.csv

PRIMARY PATH (2026-07-16): the CO can provide a **full multi-college export**.
When it arrives, just drop it at kb/reference/coci_program_course_file.csv and run
kb/_build_program_course_graph.py — no scraping needed. THIS SCRIPT IS THE
FALLBACK for keeping the file fresh if no bulk export / API exists.

THE PAGE IS DEVEXPRESS ASPx (S803n, 2026-12-13). Run 49136252334 listed it: 1 frame,
zero native `<select>` elements, and these widgets (client names = the input ids
without the `_I` / `_VI` suffix):
  ASPxRoundPanel1_ASPxComboBoxC         the College combo (ASPxComboBox)
  ASPxRoundPanel1_ASPxComboBoxFileType  the File Type combo
  ASPxRoundPanel1_RunReportASPxButton   View Report
  listExportFormat                      the export-format radio list (3 items)
  buttonSaveAs                          Export To ->
Its DevExpress build has no `GetControlsArray`, so this driver finds a control by
`GetByName`, then the collection's `elements` map, then the window global, and
drives it with the client API (`SetSelectedIndex`, `DoClick`). A widget the page
renames is found again by its role (the largest combo is College; the combo whose
items name "Course File" is File Type).

Politeness: one request at a time, MCF_DELAY_MS (default 1200) between steps. The
run stops, without retrying, on a 401, 403 or 429 from the Data Mart, a page that
is not the Data Mart (a challenge), or a robots.txt rule that disallows the page.

NOTE: this CANNOT run from the Claude sandbox — its egress policy blocks
datamart.cccco.edu. It runs on the GitHub Actions runner
(.github/workflows/program-course-fetch.yml), whose network can reach the site.

Run (on the runner): python3 kb/_fetch_program_course_files.py
Env knobs: MCF_FILE_TYPES (comma list), MCF_LIMIT (int, for a smoke test),
           MCF_DELAY_MS (politeness delay, never below 1200),
           MCF_COLLEGES (comma list; picks those colleges instead of the first N.
           Each entry matches a combo item's value exactly or its text as a
           case-insensitive substring; `a|b` tries a, then b).
"""
import csv
import io
import json
import os
import sys
import time
import urllib.robotparser
from urllib.parse import urlsplit

URL = "https://datamart.cccco.edu/Courses/College_MCF.aspx"
HERE = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(HERE, "reference")

# File type -> output filename.
FILE_TYPES = {
    "Program Course File": "coci_program_course_file.csv",
    "Program File": "coci_program_file.csv",
}

# Client names seen on the live page (run 49136252334).
DX_COLLEGE = "ASPxRoundPanel1_ASPxComboBoxC"
DX_FILETYPE = "ASPxRoundPanel1_ASPxComboBoxFileType"
DX_VIEW = "ASPxRoundPanel1_RunReportASPxButton"
DX_FORMAT = "listExportFormat"
DX_EXPORT = "buttonSaveAs"
STOP_STATUS = (401, 403, 429)

# One helper the page evaluations share: find a DevExpress client control by name.
JS_DX = """
const __dx = (name) => {
  let coll = null;
  try { coll = ASPxClientControl.GetControlCollection(); } catch (e) {}
  let c = null;
  if (coll) {
    try { if (typeof coll.GetByName === 'function') c = coll.GetByName(name); } catch (e) {}
    if (!c && coll.elements) { try { c = coll.elements[name]; } catch (e) {} }
  }
  if (!c && window[name]) c = window[name];
  return c || null;
};
const __names = () => {
  let coll = null;
  try { coll = ASPxClientControl.GetControlCollection(); } catch (e) { return []; }
  const out = [];
  if (coll && coll.elements) { for (const k in coll.elements) out.push(k); }
  else if (coll && typeof coll.ForEachControl === 'function') {
    coll.ForEachControl(function (c) { out.push(c.name); });
  }
  return out;
};
const __items = (c, max) => {
  const out = [];
  if (!c || typeof c.GetItemCount !== 'function') return out;
  const n = c.GetItemCount();
  for (let i = 0; i < Math.min(n, max); i++) {
    const it = c.GetItem(i);
    out.push({i: i, text: it ? String(it.text) : null, value: it ? String(it.value) : null});
  }
  return out;
};
"""


class Stop(Exception):
    """A refusal the run must not retry around."""


def _log(msg):
    print(msg, flush=True)


def robots_allows(text, url=URL, agent="*"):
    """True when robots.txt (its text; empty or missing allows) lets `agent` read `url`."""
    rp = urllib.robotparser.RobotFileParser()
    rp.parse((text or "").splitlines())
    return rp.can_fetch(agent, url)


def pick_colleges(items, wanted=None, limit=None):
    """items: [{text, value}] from the College combo (the placeholder row dropped).
    wanted: entries from MCF_COLLEGES; each matches a value exactly, else a text substring,
    with `a|b` alternatives. Returns (picked items, unmatched entries)."""
    real = [it for it in items if it.get("value") not in (None, "", "null")
            and it.get("text") and "select" not in it["text"].lower()]
    if not wanted:
        return (real[:limit] if limit else real), []
    picked, missed = [], []
    for entry in wanted:
        hit = None
        for alt in [a.strip() for a in entry.split("|") if a.strip()]:
            exact = [it for it in real if it["value"] == alt or it["text"].strip().lower() == alt.lower()]
            sub = [it for it in real if alt.lower() in it["text"].lower()]
            cands = exact or sub
            if cands:
                hit = cands[0]
                if len(cands) > 1 and not exact:
                    _log("  MCF_COLLEGES %r matched %d items; took %r" % (alt, len(cands), hit["text"]))
                break
        if hit and hit not in picked:
            picked.append(hit)
        elif not hit:
            missed.append(entry)
    return picked, missed


def fetch_all(file_types=None, limit=None, delay_ms=1200, wanted=None):
    from playwright.sync_api import sync_playwright

    delay_ms = max(1200, delay_ms)
    file_types = file_types or list(FILE_TYPES.keys())
    os.makedirs(OUT_DIR, exist_ok=True)
    results = {ft: [] for ft in file_types}          # ft -> list[dict rows]
    headers = {ft: None for ft in file_types}
    failures = []
    host = urlsplit(URL).netloc
    refusals = []

    def pause():
        time.sleep(delay_ms / 1000.0)

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(accept_downloads=True)
        page = ctx.new_page()
        page.set_default_timeout(60000)

        def on_response(resp):
            try:
                if urlsplit(resp.url).netloc == host and resp.status in STOP_STATUS:
                    refusals.append((resp.status, resp.url))
            except Exception:
                pass
        page.on("response", on_response)

        def check_refusal(where):
            if refusals:
                raise Stop("HTTP %d from %s (%s)" % (refusals[0][0], refusals[0][1], where))
            title = page.title() or ""
            if "Data Mart" not in title:
                raise Stop("page title %r is not the Data Mart (%s): a challenge or an error page"
                           % (title, where))

        try:
            # robots.txt first, by a browser navigation: the site's certificate chain lacks its
            # intermediate, which Chromium fetches and Playwright's request client does not (run 49137896407).
            r = page.goto("https://%s/robots.txt" % host, wait_until="domcontentloaded")
            status = r.status if r else 0
            refusals.clear()
            if status in STOP_STATUS:
                raise Stop("HTTP %d on robots.txt" % status)
            rtxt = (r.text() if r else "") if status == 200 else ""
            if "<html" in rtxt[:500].lower():
                rtxt = ""  # an HTML error page served for a missing robots.txt holds no rules
            _log("robots.txt: HTTP %d, %d bytes: %r" % (status, len(rtxt), rtxt[:300]))
            if not robots_allows(rtxt):
                raise Stop("robots.txt disallows %s" % URL)
            pause()

            page.goto(URL, wait_until="networkidle")
            check_refusal("first load")
            _log("page title: %r" % page.title())
            _log("frames: %d" % len(page.frames))

            # ── Diagnostics: the controls and a few items of each list. ──
            diag = page.evaluate("() => {" + JS_DX + """
                const out = {names: __names(), lists: {}};
                for (const n of out.names) {
                    const c = __dx(n);
                    if (c && typeof c.GetItemCount === 'function') {
                        out.lists[n] = {count: c.GetItemCount(), first: __items(c, 6),
                                        selected: (typeof c.GetSelectedIndex === 'function') ? c.GetSelectedIndex() : null,
                                        autoPostBack: !!c.autoPostBack};
                    }
                }
                return out;
            }""")
            _log("DevExpress controls: %s" % json.dumps(diag["names"]))
            for n, info in diag["lists"].items():
                _log("  list %s: %s" % (n, json.dumps(info)[:900]))

            lists = diag["lists"]
            college_name = DX_COLLEGE if DX_COLLEGE in lists else (
                max(lists, key=lambda n: lists[n]["count"]) if lists else None)
            ft_name = DX_FILETYPE if DX_FILETYPE in lists else next(
                (n for n, i in lists.items() if any("course file" in (x["text"] or "").lower()
                                                     for x in i["first"])), None)
            fmt_name = DX_FORMAT if DX_FORMAT in lists else None
            _log("chosen: college=%s file-type=%s format=%s" % (college_name, ft_name, fmt_name))
            if not college_name or not ft_name:
                _log("NO COLLEGE OR FILE TYPE COMBO FOUND")
                browser.close()
                return 0, [("*", "*", "no college or file-type combo")]

            all_items = page.evaluate("(n) => {" + JS_DX + " return __items(__dx(n), 100000); }", college_name)
            ft_items = page.evaluate("(n) => {" + JS_DX + " return __items(__dx(n), 100); }", ft_name)
            fmt_items = page.evaluate("(n) => {" + JS_DX + " return __items(__dx(n), 100); }", fmt_name) \
                if fmt_name else []
            _log("file types: %s" % json.dumps(ft_items))
            _log("export formats: %s" % json.dumps(fmt_items))
            colleges, missed = pick_colleges(all_items, wanted, limit)
            _log("Found %d college items; fetching %d: %s"
                 % (len(all_items), len(colleges), json.dumps([[c["value"], c["text"]] for c in colleges])))
            if missed:
                _log("MCF_COLLEGES entries with no match: %s" % missed)
            csv_idx = next((x["i"] for x in fmt_items if "csv" in (x["text"] or "").lower()), None)

            def _raise_change(name, idx):
                page.evaluate("([n, i]) => {" + JS_DX + """
                    const c = __dx(n); c.SetSelectedIndex(i);
                    window.__pcfRaise = 'none';
                    try {
                        if (typeof c.OnValueChanged === 'function') { window.__pcfRaise = 'OnValueChanged'; c.OnValueChanged(); }
                        else if (typeof c.RaiseValueChangedEvent === 'function') { window.__pcfRaise = 'RaiseValueChangedEvent'; c.RaiseValueChangedEvent(); }
                    } catch (e) { window.__pcfRaise = 'error: ' + e; }
                }""", [name, idx])

            def select(name, idx, what):
                """Set a combo's index and raise its change, as a person's pick would; a postback
                reloads the page, so wait for the network to settle and re-check the page."""
                page.evaluate("() => { window.__pcfMark = 1; }")
                try:
                    _raise_change(name, idx)
                except Exception as e:  # a postback can tear down the evaluating context
                    _log("    (%s: change raised a navigation: %s)" % (what, str(e)[:80]))
                page.wait_for_load_state("networkidle")
                pause()
                state = page.evaluate("([n]) => {" + JS_DX + """
                    const c = __dx(n);
                    return {postback: window.__pcfMark !== 1, raise: window.__pcfRaise || null,
                            index: c ? c.GetSelectedIndex() : null, text: c ? c.GetText() : null};
                }""", [name])
                if state["index"] != idx:
                    # The postback reset the combo: set it again without raising.
                    page.evaluate("([n, i]) => {" + JS_DX + " __dx(n).SetSelectedIndex(i); }", [name, idx])
                    state["reset_after_postback"] = True
                check_refusal(what)
                return state

            def click(name, dom_id):
                ok = page.evaluate("(n) => {" + JS_DX + """
                    const c = __dx(n);
                    if (c && typeof c.DoClick === 'function') { c.DoClick(); return true; }
                    return false;
                }""", name)
                if not ok:
                    page.locator("#" + dom_id).click()

            first, attempts = True, 0
            for ci, col in enumerate(colleges, 1):
                for ft in file_types:
                    t0 = time.time()
                    try:
                        ft_idx = next((x["i"] for x in ft_items if (x["text"] or "").strip() == ft), None)
                        if ft_idx is None:
                            raise RuntimeError("file type %r not in the combo" % ft)
                        attempts += 1
                        if attempts > 1:
                            # A fresh page for every fetch: after an export the widgets can be gone
                            # (run 49138567529 lost Skyline that way), so start from a clean load.
                            page.goto(URL, wait_until="networkidle")
                            pause()
                            check_refusal("reload")
                        s1 = select(college_name, col["i"], "college pick")
                        s2 = select(ft_name, ft_idx, "file-type pick")
                        if first:
                            _log("  first pick: college %s; file type %s" % (json.dumps(s1), json.dumps(s2)))
                        click(DX_VIEW, DX_VIEW)
                        page.wait_for_load_state("networkidle")
                        pause()
                        check_refusal("view report")
                        if fmt_name and csv_idx is not None:
                            page.evaluate("([n, i]) => {" + JS_DX + " __dx(n).SetSelectedIndex(i); }",
                                          [fmt_name, csv_idx])
                        with page.expect_download(timeout=300000) as dl_info:
                            click(DX_EXPORT, DX_EXPORT)
                        download = dl_info.value
                        raw = _read_download(download)
                        if first:
                            _log("  first download: %r, %d bytes, starts %r"
                                 % (download.suggested_filename, len(raw), raw[:300]))
                        first = False
                        rows = list(csv.DictReader(io.StringIO(raw)))
                        for row in rows:  # the download names the college ("East LA"); keep its MIS code too
                            row["CollegeCode"] = col["value"]
                        if rows:
                            if headers[ft] is None:
                                headers[ft] = list(rows[0].keys())
                            results[ft].extend(rows)
                        _log("  [%d/%d] %-34s %-20s %d rows (%.0fs)"
                             % (ci, len(colleges), col["text"][:34], ft, len(rows), time.time() - t0))
                        pause()
                        check_refusal("export")
                    except Stop:
                        raise
                    except Exception as e:
                        failures.append((col["text"], ft, str(e)[:200]))
                        try:
                            _log("    page now: %r %s; text %r" % (page.title(), page.url,
                                 page.inner_text("body")[:400]))
                        except Exception:
                            pass
                        _log("  [%d/%d] %-34s %-20s FAILED: %s"
                             % (ci, len(colleges), col["text"][:34], ft, str(e)[:200]))
                        pause()
        except Stop as s:
            _log("STOPPED, not retried: %s" % s)
            failures.append(("*", "*", "stopped: %s" % s))
            browser.close()
            return 0, failures
        browser.close()

    # Write one concatenated CSV per file type.
    for ft, fname in FILE_TYPES.items():
        if ft not in results or not results[ft]:
            continue
        path = os.path.join(OUT_DIR, fname)
        with open(path, "w", newline="", encoding="utf-8") as f:
            w = csv.DictWriter(f, fieldnames=headers[ft], extrasaction="ignore")
            w.writeheader()
            w.writerows(results[ft])
        _log("WROTE %s — %d rows; columns %s" % (path, len(results[ft]), headers[ft]))

    if failures:
        _log("\n%d college/file-type fetches failed:" % len(failures))
        for c, ft, err in failures[:40]:
            _log("  - %s / %s: %s" % (c, ft, err))
    got = sum(len(v) for v in results.values())
    return got, failures


def _read_download(download):
    """Read a Playwright download's bytes as text without assuming a temp path."""
    path = download.path()
    with open(path, "r", encoding="utf-8-sig", errors="replace") as f:
        return f.read()


def main():
    fts = os.environ.get("MCF_FILE_TYPES")
    file_types = [s.strip() for s in fts.split(",")] if fts else None
    limit = int(os.environ["MCF_LIMIT"]) if os.environ.get("MCF_LIMIT") else None
    delay = int(os.environ.get("MCF_DELAY_MS", "1200"))
    cols = os.environ.get("MCF_COLLEGES")
    wanted = [s.strip() for s in cols.split(",") if s.strip()] if cols else None
    if wanted and limit:
        wanted = wanted[:limit]
    got, failures = fetch_all(file_types, limit, delay, wanted)
    if got == 0:
        _log("ERROR: 0 rows fetched — treating as failure.")
        sys.exit(1)


if __name__ == "__main__":
    main()
