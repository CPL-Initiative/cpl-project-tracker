#!/usr/bin/env python3
"""kb/status/commons_filters.json: which rows two of College Collections' key numbers count (Sam, 2026-11-05: a figure opens what it
counts).

The Commons status (kb/_build_commons_status.py) counts the common courses with no catalog description and the credentials with no
college giving credit, from large files. This file names the rows behind each count, by the same rule and from the same files, so
the Courses and Exhibits lists can filter to them without reading any of them:

  courses.nodesc     the M-IDs tagged blank_description in kb/row_audit/latest.json, less the ones a flag takes out of the counts (nc)
  exhibits.nocredit  the titles in credential_reference_data.js that no college in MAP gives credit for (colleges_giving, there)
  exhibits.noagency  the titles there with no issuing agency, less the ones a person has ruled on (no formal agency is a ruling)
  exhibits.statewide the titles there with a statewide credit recommendation

It also names each exhibit's common subject, by the courses colleges give credit for (Sam, 2026-12-29: "are there really no
common subjects for these?"). A subject saved on the title wins, and the page reads those live:

  exhibit_subjects   {title: its courses' common subjects, the most used first}, from the articulations of that same list

It also counts, so a common subject links to its local codes only where a college has one:

  subjects.local_codes   {common subject: how many rows of kb/status/local_subject_titles.json carry it}
  subjects.noncredit_titles  {common subject: how many titles of kb/status/noncredit_subject_titles.json carry it}
  subjects.local_codes_all  how many rows that file holds, so the page can say it without reading 7.6 MB

Built at the Pages deploy (.github/workflows/pages.yml) and never committed, as kb/status/session_spend.json is. Reads files only.

  python3 kb/_build_commons_filters.py [--root DIR] [--out PATH]
"""
import argparse
import collections
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import _build_commons_status as status  # noqa: E402
import _exhibit_subject_fill as fill  # noqa: E402

OUT = "kb/status/commons_filters.json"


def named(titles, is_one):
    return sorted({t["ut"] for t in titles.get("unified_titles") or [] if is_one(t)})


def exhibit_subjects(titles, reference):
    """{title: the common subjects of the courses that give credit for it, the most used first}. A C-ID's own subject is
    turned to the common one (AJ to ADJU) by the reference the nightly subject fill uses, and a code it does not hold is
    left out, never shown as a common subject."""
    out = {}
    for t in titles.get("unified_titles") or []:
        seen = collections.Counter()
        for a in t.get("articulations") or []:
            said = str((a or {}).get("cid") or "").split(" ")[0]
            if fill.TOKEN_RE.match(said):
                code = said if said in reference.held else reference.of_code(said)[0]
                if code:
                    seen[code] += 1
        if seen:
            out[t["ut"]] = [c for c, _ in sorted(seen.items(), key=lambda x: (-x[1], x[0]))]
    return dict(sorted(out.items()))


def build(root):
    audit = status.load_json(root, "kb/row_audit/latest.json")
    titles = status.js_object(root, status.CREDENTIAL_LIST)
    giving = status.colleges_giving(root)
    local = status.load_json(root, "kb/status/local_subject_titles.json")
    common, how = local["columns"].index("common"), local["columns"].index("title_state")
    noncredit = status.load_json(root, "kb/status/noncredit_subject_titles.json")
    reference = fill.Reference(status.load_json(root, "kb/reference/subject_discipline_map.json").get("map") or {},
                               status.load_json(root, "kb/discipline_canonical_subj4.json").get("disciplines") or {},
                               fill.alternate_to_canonical())
    return {
        "_about": "The rows two key numbers of College Collections count. Built at the Pages deploy by kb/_build_commons_filters.py; never committed.",
        "courses": {"nodesc": sorted({r["id"] for r in audit["rows"] if "blank_description" in (r.get("tags") or []) and not r.get("nc")})},
        "exhibits": {"nocredit": named(titles, lambda t: t["ut"] not in giving),
                     "noagency": named(titles, lambda t: not (t.get("issuer") or "").strip() and not t.get("curated_by")),
                     "statewide": named(titles, lambda t: t.get("statewide"))},
        "exhibit_subjects": exhibit_subjects(titles, reference),
        "subjects": {"local_codes": dict(sorted(collections.Counter(r[common] for x in local["colleges"] for r in x["rows"] if r[common] and r[how] != "not_a_subject").items())),
                     "noncredit_titles": dict(sorted(collections.Counter(t["common_code"] for t in noncredit["titles"] if t["common_code"]).items())),
                     "local_codes_all": sum(len(x["rows"]) for x in local["colleges"])},
    }


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--root", default=".", help="the repo root (default: the working directory)")
    ap.add_argument("--out", default=None, help="where to write (default: %s under --root)" % OUT)
    a = ap.parse_args(argv)
    d = build(a.root)
    if a.out == "-":
        json.dump(d, sys.stdout, ensure_ascii=False)
        return 0
    out = a.out or os.path.join(a.root, OUT)
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    with open(out, "w", encoding="utf-8") as f:
        json.dump(d, f, ensure_ascii=False, separators=(",", ":"))
        f.write("\n")
    print("wrote %s: %s" % (out, ", ".join("%s %d" % (q, v if isinstance(v, int) else len(v)) for t in ("courses", "exhibits", "subjects") for q, v in d[t].items())))
    return 0


if __name__ == "__main__":
    sys.exit(main())
