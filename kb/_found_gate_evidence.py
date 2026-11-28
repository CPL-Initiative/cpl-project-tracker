#!/usr/bin/env python3
"""The found-page gate's evidence, built on a runner: both pages of each judged wrong, read.

Sam, 2026-11-28 (S752): a "same page / same program?" gate for the page finder's wrongs, so
the five probable oracle errors (Diablo Valley 12908, Gavilan 21292, Hancock 05853, Cabrillo
06396, Feather River 44639) can be ruled on. kb/_jev_adjudicate.py (`--ref fpg`) asks the
question; this file hands it the pages.

WHY A RUNNER. The sandbox cannot reach college hosts, and these rows are probable because
their found pages (eLumen, CurriQunet) print no program text to a plain fetch. A runner
loads each page in a browser through the census's Reader (robots, the delay), the way the
capture does.

WHERE EACH PAGE COMES FROM.
  * The FOUND page is the lookup's answer today. A verdict row that names it (`found`) is
    taken as named (a title tie is built that way). Otherwise the runner captures the
    college (free, `capture --out <captures>/<slug>`), and the capture's found-page
    measurement (catalog_lookup.found_read.raw_wrongs) names the page the lookup chose and
    the page the filed record was read from. A college that does not ask for its found
    pages measures nothing, so `ask` adds the college to the runner's copy of the map
    first. That copy is never committed: the workflow has read-only contents.
  * The ORACLE page is the page the filed record was read from: the capture's `read_from`,
    else the row's `read_from`, else the committed record's source_url.
  * A row whose program the capture no longer counts wrong is not sat: the lookup's answer
    changed, and a verdict on yesterday's answer would rule on a page nobody chose.

Nothing is decided here and nothing is written beyond kb/jev_out/fpg_evidence.json.

    python3 kb/_found_gate_evidence.py colleges --rows probable
    python3 kb/_found_gate_evidence.py ask --rows probable          # runner only
    python3 kb/_found_gate_evidence.py build --rows probable --captures fpg
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

COLLEGE_DIR = os.path.join(HERE, "program_requirements_college")
OUT = os.path.join(HERE, "jev_out", "fpg_evidence.json")


def slug_of(college):
    from _program_requirements_college import slug_of as s
    return s(college)


def selected(rows_arg, verdicts=None):
    from _jev_adjudicate import FPG_VERDICTS, fpg_select
    with open(verdicts or FPG_VERDICTS, encoding="utf-8") as fh:
        return fpg_select(json.load(fh).get("verdicts") or [], rows_arg)


def needs_capture(rows):
    """The colleges whose rows do not name their found page, each once, in row order."""
    out = []
    for r in rows:
        if not r.get("found") and r.get("college") not in out:
            out.append(r["college"])
    return out


def wrong_for(capture_doc, cn):
    """The capture's wrong for one control number: {found, read_from}, or None where the
    capture does not count the program wrong (or measured nothing)."""
    fr = ((capture_doc or {}).get("catalog_lookup") or {}).get("found_read") or {}
    for w in (fr.get("raw_wrongs") or fr.get("wrongs") or []):
        if str(w.get("control_number")) == str(cn):
            return {"found": w.get("found"), "read_from": w.get("read_from")}
    return None


def filed_source(college, cn):
    path = os.path.join(COLLEGE_DIR, slug_of(college), "records", f"{cn}.json")
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh).get("source_url")
    except (OSError, ValueError):
        return None


def page_evidence(url, got, courses):
    """One loaded page as the gate reads it: its address, heading, title, text and the
    listed codes it prints."""
    import _program_requirements_pilot as P
    got = got or {}
    text = got.get("body") or ""
    ok = got.get("access") in (None, "ok") and bool(text.strip())
    found = P.find_codes(text, courses) if (ok and courses) else {}
    return {"url": url, "h1": (got.get("h1") or "").strip(), "title": (got.get("title") or "").strip(),
            "text": text if ok else "", "access": got.get("access"),
            "codes_printed": sorted(found) if ok else None}


def ask(rows):
    """Add the colleges to the runner's copy of the found-pages map, so a capture measures
    their found pages. Refused off a runner: the map is Sam's, and a session never edits it
    for a sitting."""
    if os.environ.get("GITHUB_ACTIONS") != "true":
        raise SystemExit("ask runs on a runner only; the committed map is not edited for a sitting")
    import _program_requirements_reconcile as R
    with open(R.STEPS, encoding="utf-8") as fh:
        doc = json.load(fh)
    m = doc.setdefault("read_found_pages", {})
    for c in needs_capture(rows):
        m.setdefault(c, "runner only: the found-page gate's sitting (S752); never committed")
    with open(R.STEPS, "w", encoding="utf-8") as fh:
        json.dump(doc, fh, indent=1, ensure_ascii=False)


def build(rows, captures, out=OUT, delay_ms=4000):
    import _program_requirements_college as C
    import _program_requirements_pilot as P
    plan = []
    for r in rows:
        college, cn = r["college"], str(r["control_number"])
        ev = {"college": college, "control_number": cn, "title": None, "award": None, "listed": []}
        found, read_from = r.get("found"), r.get("read_from")
        if not found:
            cap_path = os.path.join(captures, slug_of(college), "capture.json")
            try:
                with open(cap_path, encoding="utf-8") as fh:
                    cap = json.load(fh)
            except (OSError, ValueError):
                cap = None
            w = wrong_for(cap, cn)
            if w is None:
                ev["skip"] = ("no capture" if cap is None else
                              "the capture does not count this program wrong today")
                plan.append((ev, None, None))
                continue
            found, read_from = w["found"], w["read_from"] or read_from
        plan.append((ev, found, read_from or filed_source(college, cn)))

    programs = {}
    for ev, _f, _o in plan:
        c = ev["college"]
        if c not in programs:
            try:
                programs[c] = {p["control_number"]: p for p in C.college_programs(c)}
            except Exception as exc:  # the state's list is evidence, not a precondition
                print(f"  {c}: the state's programs could not be read ({str(exc)[:120]})")
                programs[c] = {}
        prog = programs[c].get(ev["control_number"]) or {}
        state_row = next((r for r in rows if r["college"] == c
                          and str(r["control_number"]) == ev["control_number"]), {})
        ev["title"] = prog.get("title") or state_row.get("state")
        ev["award"] = prog.get("award")
        ev["listed"] = [x.get("code") for x in (prog.get("closed_list") or []) if x.get("code")]
        ev["_courses"] = prog.get("closed_list") or []

    todo = [(ev, f, o) for ev, f, o in plan if not ev.get("skip")]
    if todo:
        pw, browser, reader = P.open_reader(delay_ms)
        cache = {}
        try:
            for ev, f, o in todo:
                for role, url in (("found", f), ("oracle", o)):
                    got = P.load(reader, url, cache, True) if url else {}
                    ev[role] = page_evidence(url, got, ev["_courses"])
                print(f"  {ev['college']} {ev['control_number']}: found {len(ev['found']['text'])} chars, "
                      f"oracle {len(ev['oracle']['text'])} chars")
        finally:
            browser.close()
            pw.stop()
    rows_out = []
    for ev, _f, _o in plan:
        ev.pop("_courses", None)
        rows_out.append(ev)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, "w", encoding="utf-8") as fh:
        json.dump({"_doc": "The found-page gate's evidence (S752): both pages of each judged wrong, "
                           "loaded on a runner. Read by kb/_jev_adjudicate.py --ref fpg.",
                   "rows": rows_out}, fh, indent=1, ensure_ascii=False)
    print(f"Wrote {out}: {len(todo)} row(s) loaded, {len(plan) - len(todo)} not sat")
    return rows_out


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("step", choices=["colleges", "ask", "build"])
    ap.add_argument("--rows", default="probable")
    ap.add_argument("--verdicts")
    ap.add_argument("--captures", default="fpg")
    a = ap.parse_args()
    rows = selected(a.rows, a.verdicts)
    if a.step == "colleges":
        for c in needs_capture(rows):   # slug, a tab, the college: the workflow's capture loop
            print(f"{slug_of(c)}\t{c}")
    elif a.step == "ask":
        ask(rows)
    else:
        build(rows, a.captures, delay_ms=int(os.environ.get("CENSUS_DELAY_MS") or 4000))
    return 0


if __name__ == "__main__":
    sys.exit(main())
