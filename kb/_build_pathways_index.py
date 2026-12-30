#!/usr/bin/env python3
"""Every catalog program with its counts, in one file the CPL Pathways front page opens on.

    python3 kb/_build_pathways_index.py --out _site/kb/status/pathways_index.json [--keep URL]

Why. The front page asked the database for its 20,041 programs in 41 pages and then for their counts in 41 more, about
25 seconds, on every visit (measured on the live page, 2026-12-27). One call cannot do it: the whole list with its
counts takes the database 4.5 seconds and a visitor is allowed 3. This reads the same rows once at a publish.

It reads with the page's own public key, so the file holds what any visitor may already read and nothing else. The page
then asks the table only for what changed since the file's `at` (cpl_pathways.js readRoepChanges), so the list stays
live. A read that fails or comes back short writes no file, and the page reads the table as it did before.

--keep URL: the copy now published. When it is under an hour old it is written through and the database is not asked, so
twenty publishes in an hour cost one read.

One row: [college, control number, title, award, 0, CPL here, could adopt, for consideration, courses], the college and the
award as places in their own lists; a program with no counts yet ends at the 0. That 0 said whether a person had
confirmed the record, which no page tells since 2026-12-30 (Sam: "Now we are using a confidence score and multiple
measures"); it stays so that a page opened before the change reads the rest of the row right.
bars: each row's confidence, 0-100, in the rows' order, null where none was worked out.

Three lists beside the rows say what a row cannot (Sam, 2026-11-28), so no page holds a rule of its own:
  ge      the rows, by place, that are general education patterns (Cal-GETC, IGETC, CSU GE-Breadth). They leave the
          program count and show on the college's page. The titles are kb/_harvest_gap_census.py's to know.
  low     [row, bar, flags] for each record whose confidence bar is under low_under, the display build's own line for low
          confidence, with what the record's checks found, as places in `flags`. A record that carries one of low_codes is
          low whatever its bar: one filed by hand at a confidence under 80 shows its bar and its flag (Sam, 2026-12-28).
  absent  [college, control number, title, award, bar, flag] for each program the college's current catalog does not print.
          It has no record, or one a later read emptied of another program's courses (S880), so it is in no count; it is
          shown with its low bar. kb/_program_confidence_bar.py holds them.

It also cuts unified_courses_members.js (14 MB, every college's course on each shared ID) into one small file per subject
code, beside the list: shared_courses/INDT.json. A course page reads the one it needs for "the same course at other
colleges" (cpl_pathways_course.js). An ID one college alone uses has no match and is left out; every subject still gets
its file, so a file that is not there is a failed read and never "no match". The cut needs no database, so it is written
first and a list that fails still leaves it. Never committed, like the list.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import re
import sys
import time
import urllib.parse
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _build_roep_display as D  # noqa: E402
import _harvest_gap_census as G  # noqa: E402
import _program_confidence_bar as B  # noqa: E402

PAGE, KEEP_MINUTES = 500, 60
SELECT = ("college,control_number,program_title,award,counts:display->counts,"
          "bar:display->checks->confidence_bar->value,flags:display->checks->flags")
COUNTS = ("here", "adopt", "consider", "courses")
# Where the display build stops calling a score low.
LOW_UNDER = next(n for n in range(101) if "low_confidence" not in D.load_band_flags(n))
LOW_CODES = [B.READER_LOW]
MEMBERS = "unified_courses_members.js"


def page_key(root: str = ROOT) -> tuple[str, str]:
    """The address and the public key cpl_pathways.js itself reads with."""
    src = open(os.path.join(root, "cpl_pathways.js"), encoding="utf-8").read()
    return tuple(re.search(r'var %s = "([^"]+)"' % n, src).group(1) for n in ("SUPABASE_URL", "SUPABASE_ANON"))


def quoted(v: str) -> str:
    return '"' + str(v).replace("\\", "\\\\").replace('"', '\\"') + '"'


def query(after: tuple[str, str] | None) -> str:
    """One page, from the row after `after`. The college bound lets the table start at that college, not at the top."""
    q = [("select", SELECT), ("order", "college,control_number"), ("limit", str(PAGE))]
    if after:
        q += [("college", "gte." + after[0]), ("or", "(college.gt.%s,control_number.gt.%s)" % tuple(map(quoted, after)))]
    return "/program_requirement_records?" + urllib.parse.urlencode(q)


def reader(url: str, key: str):
    def get(path: str, count: bool = False):
        head = {"apikey": key, "Authorization": "Bearer " + key}
        if count:
            head["Prefer"] = "count=exact"
        for turn in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request(url + "/rest/v1" + path, headers=head), timeout=20) as r:
                    total = (r.headers.get("Content-Range") or "").rpartition("/")[2]
                    return json.load(r), int(total) if total.isdigit() else None
            except OSError:
                if turn == 2:
                    raise
                time.sleep(2 + 3 * turn)
    return get


def read_rows(get) -> list[dict]:
    """Every row in the table's own order. Short of the table's own count, it raises: a list missing programs is never published."""
    rows, total = get(query(None), True)
    while rows and len(rows) % PAGE == 0:
        more, _ = get(query((rows[-1]["college"], rows[-1]["control_number"])))
        if not more:
            break
        rows += more
    keys = {(r["college"], r["control_number"]) for r in rows}
    if not rows or len(keys) != len(rows) or (total and len(rows) < total):
        raise ValueError("read %d rows, %d of them distinct, of %s in the table" % (len(rows), len(keys), total))
    return rows


def ge_pattern(title: str) -> bool:
    """A general education pattern certificate, by the one rule that knows its title. A high school diploma is a program."""
    return bool(G.GE_PATTERN_TITLE.search(title or "") and not G.NOT_GE_PATTERN_TITLE.search(title or ""))


def is_low(r: dict) -> bool:
    bar = r.get("bar")
    return isinstance(bar, (int, float)) and (bar < LOW_UNDER or any(f.get("code") in LOW_CODES for f in r.get("flags") or []))


def absent_programs() -> list[dict]:
    """Each program the college's current catalog does not print, as the rounds that looked for it name it. A second
    listing of a program already collected is not one (DUPLICATE_LETTERS). The flag is said without its line on the
    census's own count, since the page counts none of these."""
    named: dict = {}
    for path in B.NOT_IN_CATALOG_ROUNDS:
        for p in (B._read_json(path) or {}).get("programs") or []:   # as the rounds are read: a file that is absent adds nothing
            named.setdefault((p.get("slug"), str(p.get("cn") or "").strip()), p)
    out = []
    for key, found in B.not_in_catalog_round().items():
        p, award = named[key], ""
        if found["recommendation"] not in B.DUPLICATE_LETTERS:
            award = str(p.get("award") or p.get("our_award") or "")
            words = " ".join(s for s in re.split(r"(?<=\.)\s+", B.FLAG_WORDS[found["code"]]) if "in the count" not in s)
            out.append({"college": p["college"], "control_number": key[1], "program_title": plain(p.get("title") or p.get("our_title")),
                        "award": "" if award == "None" else award, "bar": found["bar"], "words": words})
    return out


def pack(rows: list[dict], platforms: list[dict], at: str, absent: list[dict] | None = None) -> dict:
    # A row with no course, of a program the current catalog does not print, is that finding and no record of a program
    # (S880): it is shown among the absent, as a program with no row is. A row whose courses are not counted yet stays.
    out_of_print = {(p["college"], p["control_number"]) for p in absent or [] if p["program_title"]}
    rows = [r for r in rows if (r.get("counts") or {}).get("courses") != 0 or (r["college"], r["control_number"]) not in out_of_print]
    here = {(r["college"], r["control_number"]) for r in rows}
    # One with no title in any round cannot be shown; main says how many.
    gone = sorted((p for p in absent or [] if p["program_title"] and (p["college"], p["control_number"]) not in here),
                  key=lambda p: (p["college"], p["program_title"], p["control_number"]))
    colleges, awards = sorted({r["college"] for r in rows + gone}), sorted({r["award"] or "" for r in rows + gone})
    ci, ai = {c: i for i, c in enumerate(colleges)}, {a: i for i, a in enumerate(awards)}
    out, ge, low, flags = [], [], [], {}
    place = lambda words: flags.setdefault(plain(words), len(flags))
    for i, r in enumerate(rows):
        row = [ci[r["college"]], r["control_number"], r["program_title"], ai[r["award"] or ""], 0]
        if r.get("counts"):
            row += [r["counts"].get(k) or 0 for k in COUNTS]
        out.append(row)
        if ge_pattern(r["program_title"]):
            ge.append(i)
        if is_low(r):
            low.append([i, r["bar"], [place(f["words"]) for f in r.get("flags") or [] if f.get("words")]])
    lost = [[ci[p["college"]], p["control_number"], p["program_title"], ai[p["award"] or ""], p["bar"], place(p["words"])] for p in gone]
    return {"at": at, "n": len(out), "counted": sum(len(r) > 5 for r in out), "colleges": colleges, "awards": awards,
            "platforms": {p["college"]: p["catalog_platform"] for p in platforms if p.get("college")}, "rows": out,
            "bars": [r["bar"] if isinstance(r.get("bar"), (int, float)) else None for r in rows],
            "ge": ge, "low": low, "low_under": LOW_UNDER, "low_codes": LOW_CODES, "absent": lost, "flags": list(flags)}


def fresh(data, now: dt.datetime) -> bool:
    """A copy written before the lists that stand beside the rows is read again, however new it is."""
    try:
        age = now - dt.datetime.fromisoformat(data["at"].replace("Z", "+00:00"))
        return (bool(data["rows"]) and data["n"] == len(data["rows"]) == len(data["bars"]) and all(isinstance(data[k], list) for k in ("ge", "low", "low_codes", "absent", "flags"))
                and dt.timedelta(0) <= age < dt.timedelta(minutes=KEEP_MINUTES))
    except (KeyError, TypeError, ValueError, AttributeError):
        return False


def read_members(root: str = ROOT) -> dict:
    src = open(os.path.join(root, MEMBERS), encoding="utf-8").read()
    return json.JSONDecoder().raw_decode(src, src.index("{", src.index("window.CPL_UC_MEMBERS =")))[0]


def plain(v: str) -> str:
    """One line, with a doubled encoding undone: CaÃ±ada is Cañada."""
    v = " ".join(str(v or "").split())
    try:
        return v.encode("cp1252").decode("utf-8")
    except UnicodeError:
        return v


def college_name(v: str) -> str:
    """One college, one name: the state's list files some colleges' credit courses apart."""
    return re.sub(r" Credit$", "", plain(v))


def course_code(v: str) -> str:
    """The code a student knows: "Ironworker Apprenticeship (IRON) 160" is IRON 160."""
    return re.sub(r"^.*\(([A-Z&/ ]+)\)\s+", r"\1 ", plain(v))


def shared(data: dict) -> dict[str, dict]:
    """Each subject code with the shared IDs two or more colleges use: {id: [[college, code, title, units], ...]}, the
    college as a place in the file's own list. No units on file reads null, never zero."""
    names, out = [college_name(c) for c in data["colleges"]], {}
    for sid, members in data["members"].items():
        subject = out.setdefault(sid.split(" ")[0], {})
        rows = {(names[m["c"]], course_code(m["n"])): (plain(m["t"]), m["u"] or None) for m in reversed(members)}
        if len({c for c, _ in rows}) > 1:
            subject[sid] = [[c, n, t, u] for (c, n), (t, u) in sorted(rows.items())]
    for subject, courses in out.items():
        used = sorted({r[0] for rows in courses.values() for r in rows})
        place = {c: i for i, c in enumerate(used)}
        out[subject] = {"at": data["generated_at"], "colleges": used,
                        "courses": {k: [[place[r[0]]] + r[1:] for r in rows] for k, rows in courses.items()}}
    return out


def write_shared(folder: str) -> str:
    """One file per subject. A subject whose name is no file name is not written, and is said."""
    cut, odd, size = shared(read_members()), [], 0
    os.makedirs(folder, exist_ok=True)
    for subject, body in cut.items():
        if not re.fullmatch(r"[A-Z0-9-]+", subject):
            odd.append(subject)
            continue
        path = os.path.join(folder, subject + ".json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(body, f, ensure_ascii=False, separators=(",", ":"))
        size = max(size, os.path.getsize(path))
    return "cut %d shared courses at 2 or more colleges into %d subject files, the largest %d KB%s" % (
        sum(len(b["courses"]) for b in cut.values()), len(cut) - len(odd), size // 1024,
        "; no file for " + ", ".join(sorted(odd)) if odd else "")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--keep", default="")
    a = ap.parse_args(argv)
    here = os.path.dirname(os.path.abspath(a.out))
    try:
        print(write_shared(os.path.join(here, "shared_courses")))
    except (OSError, ValueError, KeyError) as e:   # the list is still published; a course page says its matches could not be read
        print("::warning title=Shared courses not cut::%s: %s" % (type(e).__name__, e))
    now, data = dt.datetime.now(dt.timezone.utc), None
    if a.keep:
        try:
            with urllib.request.urlopen(a.keep, timeout=20) as r:
                data = json.load(r)
        except (OSError, ValueError):
            pass
    kept = fresh(data, now)
    if not kept:
        get = reader(*page_key())
        rows, gone = read_rows(get), absent_programs()
        data = pack(rows, get("/program_source_registry?select=college,catalog_platform")[0], now.strftime("%Y-%m-%dT%H:%M:%SZ"), gone)
        print("%d of the %d programs the rounds did not find in a current catalog are listed; %d have a record now, %d have no title on file" % (
            len(data["absent"]), len(gone), len({(p["college"], p["control_number"]) for p in gone} & {(r["college"], r["control_number"]) for r in rows}),
            sum(not p["program_title"] for p in gone)))
    os.makedirs(here, exist_ok=True)
    with open(a.out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print("%s %d programs (%d with counts) at %d colleges, as of %s, %d KB; %d of them general education patterns, which leaves %d in the count; %d with a bar under %d" % (
        "kept" if kept else "listed", data["n"], data["counted"], len({r[0] for r in data["rows"]}), data["at"], os.path.getsize(a.out) // 1024,
        len(data["ge"]), data["n"] - len(data["ge"]), len(data["low"]), data["low_under"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
