#!/usr/bin/env python3
"""The records that place none of the state's courses because the state and the catalog print different codes (S880, 2026-12-30).

WHY. The confidence bar (kb/_program_confidence_bar.py) gave 10 of 100, or 0, to every record that places none of the courses
the state lists for its program. That is right for a neighbor's page. It is wrong where the college gave the same courses new
codes: Fresno City's Maintenance Mechanic asks for MM 370, 371 and 372, the state lists MMCTC370, 371 and 372, and the three
titles are the same word for word. On 2026-12-30 twenty-two machine-read records stood at 0, 9 or 10 for that one reason.
This file compares each one's courses with the state's list and says which are the same courses.

THE VERDICTS, one row for each record in kb/reference/programs/renumbered_courses_s880_2026-12-30.json:
  renumbered     the page prints at least half of the state's courses under other codes
  codes_cut      the same, where the state's file cuts the code short of its number (San Jose City's "ComputerGrap")
  other_list     the page is the program's own and prints other courses than the state lists: its heading carries the
                 program's own state number, or a reader took the same section, with the same courses, for its other award
  stays_low      neither holds, and "why" says what the page shows
The first three carry the bar that replaces the 10, a flag, and the evidence. stays_low changes nothing.

THE LATER CODE. A renumbering has a direction, and the reason a page shows must be true, so each pair says whether the printed
code is the later one (printed_code), and a record whose pairs give no direction gets no verdict. Three sources give it:
  - state control numbers, which rise with time: El Camino's catalog prints the later codes
  - the state's description of a course: AVA 151 at Victor Valley was "Formerly AVA-51"
  - the college's own systems: Fresno City's newest syllabi under MMCTC 370 are from fall 2025 and under MM 370 from fall 2026,
    and Reedley's curriculum system holds HCI 314 as active and no HLTH 314
The 2026-27 catalogs of San Joaquin Delta and Victor Valley still print the earlier codes, and the state's list has moved on.
Those records say so, and their bar stops at the reader's line, 80, because the later source prints other codes.

A PAIR is one listed course and one printed course. Their titles are the same (weight 1), or one title's words are all in the
other's and their numerals agree (weight 1), or their numbers are the same under another subject code (weight 0.5). The bar is
the weight over the courses the state lists.

THE GUARDS (judge). The record places none of the list, its heading is the program's title, and at least half of the list is
paired. Three things are never a pair:
  - a credit course and a noncredit one: Fresno City prints BA 10 where the state lists its noncredit twin, BA 310
  - a printed code the state gives to a course of another title: San Diego's College of Continuing Education prints ESLA 428A
    beside the title of ESLA 427A
  - two courses that agree by number alone, unless another course of the list is found again by its title
A page's title alone earns nothing.

MEASURED on 2026-12-30: every record against every other program at its college that lists two or more courses and shares no
code with it, 3,923,352 comparisons. At least half of the titles agree in 2,256. These guards leave 11, each a program of the same
title under another award or a later version (Fullerton's Cosmetology, El Camino's Business Management).

judge() reads the evidence its row carries: the state's list with its titles, and the page's courses with theirs, as the
reader printed them (the run, the address and the sha256 stand beside them). It opens no other file.

Usage: python3 kb/_program_renumbered_courses.py            print the rows and any record the file does not name
       python3 kb/_program_renumbered_courses.py --write    take each row's verdict again from its evidence
Guard: tests/program_renumbered_courses_test.py. It holds the records that had another program's courses, as they stood
before PR 5782 and PR 5835, and none of them may get a verdict here.
"""
from __future__ import annotations

import difflib
import glob
import json
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import _program_confidence_bar as B  # noqa: E402
import _program_requirements_score as S  # noqa: E402

ROWS = B.RENUMBERED_ROUND
RECORDS = os.path.join(HERE, "program_requirements_college")
HALF = 0.5                # of the state's list, paired
NUMBER_ONLY = 0.5         # the weight of a pair that holds by its number and not by its title
# The thirty records filed by hand that place none of their list carry their readers' 50 to 85; 85 is the one a reader gives
# where the page is plainly the program's own (Child Development Teacher A.A. at MiraCosta, 15183).
OWN_PAGE_BAR = 85
EARLIER_BAR = B.READER_LINE      # the most a record earns whose catalog prints the earlier codes
LATER, EARLIER, ONE_NUMBER, UNLISTED = "later", "earlier", "same control number", "not on the state's course list"
_ROMAN = {"i": "1", "ii": "2", "iii": "3", "iv": "4", "v": "5", "vi": "6"}
_THIN = frozenset("a an and the of in to for with on introduction fundamentals principles basic beginning i".split())


def words(title: str | None) -> list[str]:
    """A title's words: case, punctuation and "&" folded, a roman numeral read as its number."""
    return [_ROMAN.get(w, w) for w in re.findall(r"[a-z0-9]+", str(title or "").lower().replace("&", " and ").replace("'", ""))]


def _spelled_alike(a: list[str], b: list[str]) -> bool:
    """The same words, a long one misspelled at most: the state's list prints "Business Mangagement" for El Camino's BUS 120."""
    return len(a) == len(b) and all(x == y or (min(len(x), len(y)) >= 6 and difflib.SequenceMatcher(None, x, y).ratio() >= 0.85)
                                    for x, y in zip(a, b))


def titles_agree(old: str | None, new: str | None) -> str | None:
    """"same", "contained" (one title's words are all in the other's), or None. A numeral must be on both sides, except a 1
    that only one of them prints ("Psychiatric Nursing" and "Psychiatric Nursing I")."""
    a, b = words(old), words(new)
    if not a or not b:
        return None
    if _spelled_alike(a, b):
        return "same"
    na, nb = {w for w in a if w.isdigit()} - {"1"}, {w for w in b if w.isdigit()} - {"1"}
    sa, sb = set(a) - {"1"}, set(b) - {"1"}
    short = sa if len(sa) <= len(sb) else sb
    if na == nb and (sa <= sb or sb <= sa) and {w for w in short if not w.isdigit()} - _THIN:
        return "contained"
    return None


def number(code: str | None) -> str:
    """A code's number with its letter, leading zeros dropped: "MMCTC370" and "MM 370" are both 370."""
    m = re.search(r"(\d+)\s*([A-Z]{0,2})\s*$", str(code or "").upper())
    return (m.group(1).lstrip("0") or "0") + m.group(2) if m else ""


def printed_code(old: dict, new: dict) -> str:
    """Whether the printed code is the later of the two: LATER or EARLIER by the former code either course is known by
    (formerly; the row's former_codes_from names the source), else by the two control numbers, which rise with time. ONE_NUMBER
    where the state gives both codes one control number, UNLISTED where its course list holds no course under the printed code."""
    if old.get("formerly") and S.norm_code(old["formerly"]) == S.norm_code(new["code"]):
        return EARLIER
    if new.get("formerly") and S.norm_code(new["formerly"]) == S.norm_code(old["code"]):
        return LATER
    a, b = old.get("control_number"), new.get("control_number")
    if not a or not b:
        return UNLISTED
    return ONE_NUMBER if a == b else LATER if b > a else EARLIER


def same_course(old: dict, new: dict) -> dict | None:
    """The pair of a listed and a printed course, or None: {"by": ..., "weight": ...}."""
    if old.get("units") is not None and new.get("credit") is not None and bool(float(old["units"])) != bool(new["credit"]):
        return None                                          # a credit course and its noncredit twin are two courses
    if new.get("state_title") and not titles_agree(new["state_title"], new.get("title")):
        return None                                          # the state gives this code to a course of another title
    title = titles_agree(old.get("title"), new.get("title"))
    num = bool(number(old["code"])) and number(old["code"]) == number(new["code"])
    if title:
        return {"by": ("same title" if title == "same" else "title with words added") + (" and number" if num else ""), "weight": 1}
    if num:
        return {"by": "number", "weight": NUMBER_ONLY}
    return None


def pairs_of(state: list[dict], page: list[dict]) -> list[dict]:
    """Each listed course with the one printed course it is, the surest pairs first. A number alone counts only where another
    course of the same list is found again by its title."""
    rank = {"same title and number": 0, "same title": 1, "title with words added and number": 2, "title with words added": 3, "number": 4}
    found = [(rank[p["by"]], i, j, p) for i, o in enumerate(state) for j, n in enumerate(page) for p in [same_course(o, n)] if p]
    if not any(r < 4 for r, *_ in found):
        return []
    out, used_i, used_j = [], set(), set()
    for _, i, j, p in sorted(found, key=lambda t: t[:3]):
        if i not in used_i and j not in used_j:
            used_i.add(i)
            used_j.add(j)
            out.append((i, {"listed": state[i]["code"], "listed_title": state[i].get("title"), "control_number": state[i].get("control_number"),
                            "printed": page[j]["code"], "printed_title": page[j].get("title"), "printed_code": printed_code(state[i], page[j]), **p}))
    return [p for _, p in sorted(out, key=lambda t: t[0])]


# San Jose City prints its own level after the award: "... Certificate of Achievement Level 2".
_LEVEL = re.compile(r"(certificate of achievement)[\s\u2013\u2014-]*level\s+\d\s*$", re.I)


def own_heading(filed: dict, page: dict | None = None) -> bool:
    """Whether the heading the record was read under is the program's title with nothing but an award beside it (B.own_section),
    a certificate's level after its award cut. A record whose heading is the award alone ("Certificate of Achievement") is held
    to the page's own heading, page["heading"], as the reader printed it."""
    p = ((filed.get("record") or {}).get("program") or {})
    head = str(p.get("section_heading") or "")
    if page and page.get("heading") and all(w in B.AWARD_WORDS for w in words(head)):
        head = page["heading"]
    rec = dict(filed.get("record") or {}, program=dict(p, section_heading=_LEVEL.sub(r"\1", head)))
    return B.own_section(dict(filed, record=rec))


def own_number(filed: dict) -> bool:
    """Whether the heading prints the program's own state number: "(M041447F)" for 41447."""
    head = str((((filed.get("record") or {}).get("program")) or {}).get("section_heading") or "")
    cn = str(filed.get("control_number") or "").lstrip("0")
    return bool(cn) and bool(re.search(r"\bM0*%s[A-Z]\b" % re.escape(cn), head))


def codes_of(filed: dict) -> set[str]:
    rec = filed.get("record")
    return {code for code, _, _ in S.placed_codes(rec)} if isinstance(rec, dict) else set()


def judge(filed: dict, row: dict, twin: dict | None = None) -> dict:
    """{"verdict", "bar", "flag", "listed", "paired", "pairs", "proof"} of one record from its row's evidence. twin: the filed
    record of the program's other award that the row names, or None."""
    held, state = codes_of(filed), row.get("state_list") or []
    page = [c for c in row.get("page_courses") or [] if S.norm_code(c["code"]) in held]
    out = {"verdict": "stays_low", "listed": len(state), "paired": 0, "pairs": []}
    if not S.places_none(filed.get("score")) or not held or not own_heading(filed, row.get("page")):
        return out
    found = pairs_of(state, page)
    if state and len(found) >= HALF * len(state):
        bar, ways = int(round(100 * sum(p["weight"] for p in found) / len(state))), {p["printed_code"] for p in found}
        if all(not number(p["listed"]) for p in found):
            name, why = "codes_cut", B.STATE_CODES_CUT
        elif EARLIER in ways:
            name, why, bar = "renumbered", B.CATALOG_CODES_EARLIER, min(bar, EARLIER_BAR)
        elif LATER in ways:
            name, why = "renumbered", B.STATE_LIST_OLDER
        else:
            return out                                       # no source says which code is the later one
        return dict(out, verdict=name, flag=why, paired=len(found), pairs=found, bar=bar)
    if own_number(filed):
        return dict(out, verdict="other_list", flag=B.OTHER_COURSES, bar=OWN_PAGE_BAR, proof="the heading prints the program's own state number")
    hand = (twin or {}).get("hand_filed") or {}
    if twin and float(hand.get("confidence") or 0) >= B.READER_LINE and own_heading(twin) and codes_of(twin) == held \
            and B._label_words(twin.get("title")) == B._label_words(filed.get("title")):
        return dict(out, verdict="other_list", flag=B.OTHER_COURSES, bar=min(OWN_PAGE_BAR, int(hand["confidence"])),
                    proof="a reader took the same section, with the same courses, for the program's other award (%s)" % twin["control_number"])
    return out


def filed_record(slug: str, cn: str) -> dict | None:
    try:
        with open(os.path.join(RECORDS, slug, "records", "%s.json" % cn), encoding="utf-8") as fh:
            return json.load(fh)
    except OSError:
        return None


def rows(path: str = ROWS) -> dict:
    with open(path, encoding="utf-8") as fh:
        return json.load(fh)


def judged(row: dict) -> dict:
    """The row with its verdict taken again from its evidence."""
    keep = {k: v for k, v in row.items() if k not in ("verdict", "bar", "flag", "listed", "paired", "pairs", "proof")}
    filed = filed_record(row["slug"], row["cn"]) or {}
    return dict(keep, **judge(filed, row, filed_record(row["slug"], row["twin"]) if row.get("twin") else None))


def candidates() -> list[tuple[str, str]]:
    """(slug, control number) of every machine-read record that holds courses and places none of its list."""
    out = []
    for p in sorted(glob.glob(os.path.join(RECORDS, "*", "records", "*.json"))):
        with open(p, encoding="utf-8") as fh:
            text = fh.read()
        if '"none_placed": true' not in text and '"placed": 0' not in text:
            continue
        f = json.loads(text)
        if S.places_none(f.get("score")) and codes_of(f) and not f.get("hand_filed"):
            out.append((os.path.basename(os.path.dirname(os.path.dirname(p))), f["control_number"]))
    return out


def main(argv: list[str]) -> int:
    d = rows()
    d["programs"] = [judged(r) for r in d["programs"]]
    if "--write" in argv:
        d["by_verdict"] = {v: sum(1 for r in d["programs"] if r["verdict"] == v) for v in ("renumbered", "codes_cut", "other_list", "stays_low")}
        with open(ROWS, "w", encoding="utf-8") as fh:
            json.dump(d, fh, ensure_ascii=False, indent=1)
            fh.write("\n")
    for r in d["programs"]:
        print("%-36s %s  %-13s %3s  %s of %s  %s" % (r["slug"], r["cn"], r["verdict"], r.get("bar", ""), r["paired"], r["listed"], r["title"]))
    new = [c for c in candidates() if c not in {(r["slug"], r["cn"]) for r in d["programs"]}]
    print("%d rows; %d records that place none of their list are not in the file%s" % (len(d["programs"]), len(new), ": %s" % new if new else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
