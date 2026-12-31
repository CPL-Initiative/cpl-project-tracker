#!/usr/bin/env python3
"""Could adopt, on the Adult Ed CPL Starting Points page (library/adult-ed-cpl-starting-points/), read from the
Exhibits tab's "Who could adopt it?" list so the page and the tab name the same colleges (S856, 2026-12-21).

The page's `potential` lists were written once, in November, by a script that was never committed
(add_could_adopt.py, named in the page's CPLBrain README). Exhibit Adoption's could-adopt list was rewired since
(kb/_build_exhibits_review.py: a college that teaches a course mapped to the credential's M-ID identity, never the
TOP or C-ID program overlap), and the page kept the November lists: Certified Nursing Assistant showed no college
that could adopt it, while the tab named 18.

For each credential family on the page this build:

  1. takes the exhibits the page already offers to adopt (each builder's `Exhibit=` id),
  2. finds the canonical credentials kb/exhibits_adoption.json files those exhibits under (`x`),
  3. lists every college in those credentials' `c` (teaches a course under the M-ID identity), less the colleges
     the page already shows giving credit (`credit`), as [page college, region, [exhibit titles], [course codes]].

**Get credit at, first (S881, 2026-12-30).** The page's `credit` lists were written once in November too, so the page
showed 255 pairings of a credential with a college that gives credit where the Credential Catalog had 344 for the same
credentials, and CompTIA Security+ read 1 college against 25. `credit_lists()` lists the colleges in those credentials'
`a` (gives credit in MAP today). A college MAP no longer lists leaves, and is printed: nine did on the first run, seven of
them colleges that wrote the exhibit and list no credit for it, so the page sent students to a college with nothing to
give. A credential whose exhibits no canonical credential files keeps its list. A run that would take away more than one
pairing in ten writes nothing and exits 3, since a short MAP export is likelier than that many colleges stopping at once.

What the page counts from those lists follows them (`settle()`): a credential's `status` (no college gives credit:
`build`; one: `thin`; more: `adopt`), which files it under a tab and a card, and the two totals of noncredit programs
whose own college gives credit or could adopt it. Security+ stood under "only one college gives credit" with 25.

**The exhibits to adopt (S881).** Each credential's `builders` list was as old: Security+ offered one college's exhibit
where MAP files eleven. `exhibits_to_adopt()` adds MAP's, one for each college, with the college from the Credential
Catalog's file. Two credentials had no exhibit to join by, so they are joined by name (SAME_CREDENTIAL).

A family with no exhibit to adopt keeps an empty list: the page has nothing to offer it. A college the page's region
list cannot place is counted and printed (nothing drops silently).

    python3 kb/_build_adult_ed_could_adopt.py           # rewrite caep_core.json and keep caep_details.json in step
    python3 kb/_build_adult_ed_could_adopt.py --check   # exit 1 when the committed lists are not this build's
    python3 kb/_build_adult_ed_could_adopt.py --dir D   # read and write the page files in folder D
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)

from _build_adult_ed_noncredit_exam import CORE, crosswalk, name_key  # noqa: E402

ADOPTION = os.path.join(HERE, "exhibits_adoption.json")
CATALOG = os.path.join(ROOT, "library", "adopt", "adopt_data.json")   # the college behind each exhibit (`m`)
OFFERINGS = os.path.join(HERE, "caep_offerings.json")
OFFER_DESC = os.path.join(HERE, "caep_descriptions.json")
LANDING_PAGES = os.path.join(ROOT, "chatbox", "college_landing_pages.json")
MAP_PAGE = "https://cpldashboardcccco.azurewebsites.net/insights/exhibit-courses?Exhibit=%s&View=NonMilitary"
# Two of the page's credentials had no exhibit, so nothing joined them to MAP and the page said no college gives credit
# for either, where MAP lists colleges for both (S881). These are MAP's titles for the same credential. The page's other
# 27 with no exhibit were looked for by name too: MAP holds none of them. A course exhibit (Medical Assisting, Forklift
# Fundamentals) is not the certification, so it is not one.
SAME_CREDENTIAL = {
    "osha-10": ("OSHA 10 Card", "Apprenticeship OSHA 10 Hour"),
    "community-health-worker": ("Community Health Worker Certificate",),
}
EXHIBIT = re.compile(r"[?&]Exhibit=([^&]+)")


def exhibit_id(url: str) -> str | None:
    m = EXHIBIT.search(url or "")
    return urllib.parse.unquote(m.group(1)) if m else None


def filed_under(creds: dict) -> dict[str, set]:
    """Exhibit id -> the canonical credentials that file it."""
    by_exhibit: dict[str, set] = {}
    for key, v in creds.items():
        for x in v.get("x") or []:
            by_exhibit.setdefault(x[0], set()).add(key)
    return by_exhibit


def page_colleges(core: dict, xw: dict) -> dict[str, tuple]:
    """MIS code -> (the page's name for the college, its region)."""
    page = {}
    for region, names in core["regionColleges"].items():
        for n in names:
            e = xw.get(name_key(n))
            if e:
                page[e["mis_college_code"]] = (n, region)
    return page


def builder_exhibit(b: list) -> str | None:
    # The builder's own id first: a URL cuts an id holding "&" ("MAPICI-H&RB-1-001" read as MAPICI-H, S857).
    return (b[4] if len(b) > 4 and b[4] else None) or exhibit_id(b[2])


def exhibits_to_adopt(core: dict, adoption: dict, catalog: dict) -> tuple[dict, list]:
    """Every family's `builders`, one exhibit for each college: the page's own rows first, in their order (the credit rows
    point at them by place), then the exhibits MAP files under the same credential, by college name."""
    xw = crosswalk()
    creds, names = adoption["credentials"], catalog["colleges"]
    by_exhibit, page = filed_under(creds), page_colleges(core, xw)
    home = {m[0]: names[m[1]][0] for c in catalog["credentials"] for m in c.get("m") or []}
    # A credential with one exhibit and one college that gives credit for it: the exhibit is that college's.
    for v in creds.values():
        if len(v.get("x") or []) == 1 and len(v.get("a") or {}) == 1:
            home.setdefault(v["x"][0][0], adoption["colleges"][int(next(iter(v["a"])))])
    lists, homeless = {}, []
    for f in core["fams"]:
        rows = [list(b) for b in f["builders"]]
        keys = {k for b in rows for k in by_exhibit.get(builder_exhibit(b)) or ()}
        keys |= {k for k in SAME_CREDENTIAL.get(f["id"], ()) if k in creds}
        held, ids, more = {b[0] for b in rows}, {builder_exhibit(b) for b in rows}, []
        for key in sorted(keys):
            # Of a college's several exhibits, the one titled as the credential is; then the first by id.
            for x in sorted(creds[key].get("x") or [], key=lambda x: ((x[1] or "").casefold() != key.casefold(), x[0])):
                if x[0] in ids:
                    continue
                e = xw.get(name_key(home[x[0]])) if x[0] in home else None
                spot = page.get(e["mis_college_code"]) if e else None
                if not spot:
                    homeless.append((f["id"], x[0]))
                elif spot[0] not in held:
                    held.add(spot[0])
                    more.append([spot[0], spot[1], MAP_PAGE % urllib.parse.quote(x[0], safe=""), x[1] or key, x[0]])
        rows = rows + sorted(more)
        # When the page's family name is MAP's credential name, the exhibit title the page shows is that name.
        # MAP's freehand titles ("CompTIA Network Plus", "CompTIA n+") otherwise fail the Adult Ed check that each
        # CompTIA family holds only its own certification.
        if f.get("name") in creds:
            for b in rows:
                if f["name"] in (by_exhibit.get(builder_exhibit(b)) or ()) and f["name"] not in (b[3] or ""):
                    b[3] = f["name"]
        lists[f["id"]] = rows
    return lists, homeless


def credit_lists(core: dict, adoption: dict) -> tuple[dict, dict]:
    """Every family's *Get credit at* rows, [page college, region, the builder whose exhibit its name opens]."""
    xw = crosswalk()
    creds, colleges = adoption["credentials"], adoption["colleges"]
    by_exhibit, page = filed_under(creds), page_colleges(core, xw)
    lists, left, unplaced = {}, [], set()
    for f in core["fams"]:
        own: dict[str, int] = {}
        for i, b in enumerate(f["builders"]):
            own.setdefault(b[0], i)
        rows = [[r[0], r[1], own.get(r[0], r[2])] for r in f.get("credit") or []]   # a college's name opens its own exhibit
        others = [r[2] for r in rows if r[0] not in own]
        usual = max(sorted(set(others)), key=others.count) if others else None
        held, today = {r[0] for r in rows}, set()
        for i, b in enumerate(f["builders"]):
            for key in sorted(by_exhibit.get(builder_exhibit(b)) or ()):
                for ci in sorted((creds[key].get("a") or {}), key=int):
                    e = xw.get(name_key(colleges[int(ci)]))
                    spot = page.get(e["mis_college_code"]) if e else None
                    if not spot:
                        unplaced.add(colleges[int(ci)])
                        continue
                    today.add(spot[0])
                    if spot[0] not in held:
                        held.add(spot[0])
                        rows.append([spot[0], spot[1], own.get(spot[0], i if usual is None else usual)])
        if today:
            left += [(f["id"], r[0]) for r in rows if r[0] not in today]
            rows = [r for r in rows if r[0] in today]
        lists[f["id"]] = sorted(rows, key=lambda r: r[0])
    return lists, {"left": left, "unplaced": sorted(unplaced)}


def build(core: dict, adoption: dict) -> tuple[dict, dict]:
    xw = crosswalk()
    creds, colleges = adoption["credentials"], adoption["colleges"]
    by_exhibit, page = filed_under(creds), page_colleges(core, xw)

    lists, report, unplaced, unmatched = {}, {}, set(), []
    for f in core["fams"]:
        gives = {c[0] for c in f.get("credit") or []}
        found: dict[str, dict] = {}
        done: set = set()   # one title for each credential: its other exhibits name the same colleges again
        for b in f["builders"]:
            ex = builder_exhibit(b)
            keys = by_exhibit.get(ex)
            if not keys:
                unmatched.append((f["id"], ex))
                continue
            for key in sorted(keys - done):
                done.add(key)
                for ci, courses in sorted((creds[key].get("c") or {}).items(), key=lambda kv: int(kv[0])):
                    full = colleges[int(ci)]
                    e = xw.get(name_key(full))
                    spot = page.get(e["mis_college_code"]) if e else None
                    if not spot:
                        unplaced.add(full)
                        continue
                    if spot[0] in gives:
                        continue
                    row = found.setdefault(spot[0], {"region": spot[1], "titles": [], "codes": []})
                    if b[3] not in row["titles"]:
                        row["titles"].append(b[3])
                    for c in courses:
                        if c[0] not in row["codes"]:
                            row["codes"].append(c[0])
        lists[f["id"]] = [[n, r["region"], r["titles"], r["codes"]] for n, r in sorted(found.items())]
        report[f["id"]] = (len(f.get("potential") or []), len(lists[f["id"]]))
    return lists, {"families": report, "unplaced": sorted(unplaced), "unmatched": unmatched}


# A class filed under a license it does not lead to. The groups were made by words, and two groups matched the wrong thing:
# the nursing board's own name (Board of Vocational Nurses and Psychiatric Technicians) and the X-ray safety certificate of a
# dental assistant. The words are looked for in the class's own name. Every class of both groups was read on December 30, 2026.
OTHER_LICENSE = {
    "psychiatric-technician": r"vocational nurs",
    "radiologic-and-x-ray-technician": r"\bdental\b",
}


def details_path(core_path: str | None = None) -> str:
    """caep_details.json sits beside caep_core.json, so a scratch --dir keeps the two together."""
    return os.path.join(os.path.dirname(core_path or CORE), "caep_details.json")


def offering_texts() -> dict[tuple[str, str], str]:
    """School and program title -> the CAEP inventory description, when both files are on hand."""
    if not (os.path.exists(OFFERINGS) and os.path.exists(OFFER_DESC)):
        return {}
    off = json.load(open(OFFERINGS, encoding="utf-8"))
    desc = json.load(open(OFFER_DESC, encoding="utf-8"))
    inst = off["tables"]["institution"]
    out = {}
    for r in off["rows"]:
        if r[0] in desc["of"]:
            out[(inst[r[2]], r[1])] = desc["texts"][desc["of"][r[0]]]
    return out


def desc_hints(core: dict, details: dict) -> dict[tuple[str, str], str]:
    """A program's description: first from a family whose list is already in step, then from the inventory."""
    hints = offering_texts()
    for f in core["fams"]:
        ds = (details.get("desc") or {}).get(f["id"]) or []
        if len(ds) != len(f.get("progs") or []):
            continue
        for p, text in zip(f["progs"], ds):
            hints[(p[0], p[1])] = text
    return hints


def texts_match(page: str | None, hint: str | None) -> bool:
    """The page stores a description cut at 320 characters; the inventory holds the whole text."""
    if page is None or hint is None:
        return False
    return page == hint or hint.startswith(page) or page.startswith(hint)


def align_details(core: dict, details: dict) -> list[str]:
    """Keep each family's descriptions in the same order and count as its program rows.

    refile() drops a row from caep_core.json; the page reads the description by the same place in
    caep_details.json. A rebuild that shortens one file and not the other fails the Adult Ed test
    (Radiologic and X-ray technician: 8 descriptions, 2 rows, after the nightly run of December 31).
    When the lists are already out of step, each remaining row takes the description that belongs
    to that school and program, found in the leftover list.
    """
    if not details or "desc" not in details:
        return []
    hints = desc_hints(core, details)
    moved = []
    for f in core["fams"]:
        ds = details["desc"].get(f["id"])
        if ds is None:
            continue
        progs = f.get("progs") or []
        if len(ds) == len(progs):
            continue
        used = [False] * len(ds)
        new = []
        for p in progs:
            want = hints.get((p[0], p[1]))
            found = next((i for i, t in enumerate(ds) if not used[i] and texts_match(t, want)), None)
            if found is None:
                raise SystemExit("cannot keep descriptions in step with rows: %s, %s, %s" % (f["id"], p[0], p[1]))
            used[found] = True
            new.append(ds[found])
        details["desc"][f["id"]] = new
        moved.append(f["id"])
    return moved


def refile(core: dict, details: dict | None = None) -> list[tuple[str, str, str]]:
    """Take each such class out of the wrong group, only when another group holds it too, so no class leaves the page.
    The matching description leaves with the row, so the page still reads the right text for each remaining class."""
    gone = []
    for f in core["fams"]:
        words = OTHER_LICENSE.get(f["id"])
        if not words:
            continue
        others = {(q[0], q[1]) for g in core["fams"] if g is not f for q in g["progs"]}
        before = list(f["progs"])
        out = [q for q in before if re.search(words, q[1], re.I) and (q[0], q[1]) in others]
        if not out:
            continue
        keep = [i for i, q in enumerate(before) if q not in out]
        f["progs"] = [before[i] for i in keep]
        f["programs"] = max(f["programs"] - len(out), 0)
        f["consortia"] = min(f["consortia"], len({q[4] for q in f["progs"] if q[4]}))
        if details and "desc" in details:
            ds = details["desc"].get(f["id"])
            if ds is not None and len(ds) == len(before):
                details["desc"][f["id"]] = [ds[i] for i in keep]
        gone += [(f["id"], q[0], q[1]) for q in out]
    if details:
        align_details(core, details)
    return gone


def fill_landing(core: dict) -> list[str]:
    """Add a MAP landing URL for every page college that lacks one.

    The page's landing map was written with 64 colleges. The nightly credit lists now name every college MAP
    lists, and a credit row whose college has no landing cannot carry ?Exhibit=. The Adult Ed test allows five
    such rows; the December 31 rebuild left sixteen. chatbox/college_landing_pages.json holds the MAP College
    Landing Page API's URL for each college; the page's short name joins it through the identity crosswalk.
    An existing URL stays as it is.
    """
    if "landing" not in core or "regionColleges" not in core or not os.path.exists(LANDING_PAGES):
        return []
    xw = crosswalk()
    by_full = {r["college"]: r["url"] for r in json.load(open(LANDING_PAGES, encoding="utf-8")).get("records") or []
               if r.get("college") and r.get("url")}
    added = []
    for names in core["regionColleges"].values():
        for short in names:
            if short in core["landing"]:
                continue
            e = xw.get(name_key(short))
            url = by_full.get(e["college_name"]) if e else None
            if url:
                core["landing"][short] = url
                added.append(short)
            else:
                print("landing not on file for page college: " + short)
    return added


def settle(core: dict) -> None:
    """Set what the page counts from its lists: each credential's status, and the noncredit programs' two totals."""
    own = {"credit": set(), "potential": set()}
    for f in core["fams"]:
        gives, could = ({r[0] for r in f.get(k) or []} for k in ("credit", "potential"))
        f["status"] = "adopt" if len(gives) > 1 else "thin" if gives else "build"
        for p in f.get("progs") or []:
            if p[-1] == "nc" and p[0] in gives | could:
                own["credit" if p[0] in gives else "potential"].add((p[0], p[1]))
    if "totals" in core:
        core["totals"].update(nc_own_credit=len(own["credit"]), nc_own_could=len(own["potential"]))


def main() -> int:
    global CORE
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--dir", help="page folder holding caep_core.json and caep_details.json")
    a = ap.parse_args()
    if a.dir:
        CORE = os.path.join(a.dir, "caep_core.json")
    with open(CORE, encoding="utf-8") as fh:
        text = fh.read()
    core = json.loads(text)
    for short in fill_landing(core):
        print("landing added: " + short)
    det_path = details_path(CORE)
    det_text = open(det_path, encoding="utf-8").read() if os.path.exists(det_path) else None
    details = json.loads(det_text) if det_text is not None else None
    adoption = json.load(open(ADOPTION, encoding="utf-8"))
    builders, homeless = exhibits_to_adopt(core, adoption, json.load(open(CATALOG, encoding="utf-8")))
    print("exhibits to adopt: %d -> %d, one for each college" % (sum(len(f["builders"]) for f in core["fams"]), sum(map(len, builders.values()))))
    print("not listed (no college of the page's on file for the exhibit): %d" % len(homeless))
    for f in core["fams"]:
        f["builders"] = builders[f["id"]]
    credit, said = credit_lists(core, adoption)
    pairs = sum(len(f.get("credit") or []) for f in core["fams"])
    for f in core["fams"]:
        if len(f.get("credit") or []) != len(credit[f["id"]]):
            print("%-44s gives credit %3d -> %3d" % (f["id"], len(f.get("credit") or []), len(credit[f["id"]])))
        if credit[f["id"]] or "credit" in f:
            f["credit"] = credit[f["id"]]
    print("gives-credit pairings: %d -> %d" % (pairs, sum(len(v) for v in credit.values())))
    for fid, college in said["left"]:
        print("left (MAP does not list the college's credit for it today): %s, %s" % (fid, college))
    for name in said["unplaced"]:
        print("gives credit, and the page's region list has no such college: " + name)
    if len(said["left"]) * 10 > pairs:
        print("::warning title=Adult Ed gives-credit list refused::%d of %d pairings would leave in one run, so the page keeps "
              "its lists. MAP's export may be short; the next run tries again." % (len(said["left"]), pairs))
        print("REFUSED: %d of %d gives-credit pairings would leave in one run; the page keeps its lists" % (len(said["left"]), pairs))
        return 3
    lists, rep = build(core, adoption)
    was = now = 0
    for fid, (before, after) in rep["families"].items():
        was += before
        now += after
        if before != after:
            print("%-44s could adopt %3d -> %3d" % (fid, before, after))
    print("could-adopt pairings: %d -> %d (Exhibits tab list written %s)" % (was, now, adoption.get("written_at")))
    for name in rep["unplaced"]:
        print("skipped (the page's region list has no such college): " + name)
    for fid, ex in rep["unmatched"]:
        print("skipped (no canonical credential files exhibit %s): %s" % (ex, fid))
    for f in core["fams"]:
        f["potential"] = lists[f["id"]]
    for fid, school, name in refile(core, details):
        print("left %s, a class of another license: %s, %s" % (fid, school, name))
    if details:
        for fid in align_details(core, details):
            print("descriptions brought back in step with rows: %s" % fid)
    settle(core)
    new = json.dumps(core, separators=(",", ":"))  # caep_core.json is compact JSON; keep it so
    new_det = json.dumps(details, separators=(",", ":")) if details is not None else None
    if a.check:
        stale = json.loads(text) != core or (details is not None and json.loads(det_text) != details)
        if stale:
            print("STALE: rerun python3 kb/_build_adult_ed_could_adopt.py")
            return 1
        return 0
    if new != text:
        with open(CORE, "w", encoding="utf-8") as fh:
            fh.write(new)
    if new_det is not None and new_det != det_text:
        with open(det_path, "w", encoding="utf-8") as fh:
            fh.write(new_det)
    return 0


if __name__ == "__main__":
    sys.exit(main())
