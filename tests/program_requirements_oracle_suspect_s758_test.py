#!/usr/bin/env python3
"""The self-test tests its oracle (S758, the Southwestern #4001 lesson; Sam's afternoon note, Part 5 item 4).

ncl_self_test looks up each closed-list program as if it had no list and calls a find on another page a false.
The program's own page is the page its record was filed from, and that filing can be wrong. When the filed page
does not name the program by title and award (a sibling award, a department index, a parent page) and the page
the lookup found does, the false is an oracle suspect: held out of the test, listed for a person, never counted
as a false and never filed. A filed page that names the program keeps its false. The cases are the ones the note
names: Crafton Hills' Teacher certificate filed from the Master Teacher page, its Social Justice Studies A.A.-T
filed from "Social Justice: Ethnic Studies", and Taft's parent department page."""
from __future__ import annotations

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, "..", "kb"))
import _program_requirements_college as C  # noqa: E402

FAILS = []


def check(cond, msg):
    print(("ok   " if cond else "FAIL ") + msg)
    if not cond:
        FAILS.append(msg)


CH = "https://craftonhills.smartcatalogiq.com/en/2026-2027/catalog/credit-programs/"


def pg(url, h1):
    return {"url": url, "h1": h1, "title": h1}


def prog(cn, title, award):
    return {"control_number": cn, "title": title, "award": award, "closed_list": True}


# Ten clean programs, each on its own page, so the test has a full sample beside the cases.
clean = [(prog("9%04d" % i, "Clean Program %s" % w, "Certificate of Achievement"),
          pg(CH + "clean/clean-program-%s-certificate-of-achievement" % w.lower(),
             "Clean Program %s Certificate of Achievement" % w))
         for i, w in enumerate(["Alpha", "Bravo", "Charlie", "Delta", "Echo", "Foxtrot", "Golf", "Hotel", "India",
                                "Juliet"])]

teacher = prog("11766", "Teacher", "Certificate of Achievement")
master = prog("11767", "Master Teacher", "Certificate of Achievement")
master_pg = pg(CH + "child-development-cdev/master-teacher-certificate-of-achievement",
               "Master Teacher Certificate of Achievement")
teacher_pg = pg(CH + "child-development-cdev/teacher-certificate-of-achievement", "Teacher Certificate of Achievement")

sjs = prog("41675", "Social Justice Studies", "A.A.-T Degree")
ethnic_pg = pg(CH + "sociology-soci/social-justice-ethnic-studies-associate-in-arts-for-transfer-degree-aa-t",
               "Associate in Arts in Social Justice: Ethnic Studies for Transfer (AA-T) Degree")
sjs_pg = pg(CH + "sociology-soci/social-justice-studies-associate-in-arts-for-transfer-degree-aa-t",
            "Associate in Arts in Social Justice Studies for Transfer (AA-T) Degree")


def run(programs, pages, own):
    feats = C.ncl_pages(pages, "Crafton Hills College", "2026-2027")
    return C.ncl_self_test(programs, feats, own, None)


base_progs = [p for p, _ in clean]
base_pages = [g for _, g in clean]
base_own = {p["control_number"]: C.page_stem(g["url"]) for p, g in clean}

# 1. Before the fix's case: the clean sample alone passes.
t = run(base_progs, base_pages, base_own)
check(t["tested"] == 10 and t["hits"] == 10 and t["false"] == 0 and t["searches"] and "oracle_suspects" not in t,
      "the clean sample: 10 tested, 10 hits, no false, no suspects (%r)" % {k: t.get(k) for k in ("tested", "hits", "false")})

# 2. Crafton 11766: filed from the Master Teacher page; the lookup finds the Teacher page. The oracle is the suspect.
progs = base_progs + [teacher]
pages = base_pages + [master_pg, teacher_pg]
own = dict(base_own, **{"11766": C.page_stem(master_pg["url"])})
t = run(progs, pages, own)
check(t["false"] == 0 and t["false_off_own"] == 0, "Teacher filed from Master Teacher is no false (%r)"
      % t.get("false_matches"))
check(t.get("oracle_suspects") == 1 and t["oracle_suspect_matches"][0]["control_number"] == "11766"
      and t["oracle_suspect_matches"][0]["found_page"] == teacher_pg["url"]
      and t["oracle_suspect_matches"][0]["own_page"] == master_pg["url"],
      "11766 is listed as an oracle suspect, the Teacher page its candidate (%r)" % t.get("oracle_suspect_matches"))
check(t["tested"] == 10 and t["hits"] == 10 and t["searches"],
      "the suspect is held out: neither a hit nor a false, and the college still searches")

# 3. Crafton 41675: filed from the Ethnic Studies A.A.-T; the lookup finds the Social Justice Studies page.
progs = base_progs + [sjs]
pages = base_pages + [ethnic_pg, sjs_pg]
own = dict(base_own, **{"41675": C.page_stem(ethnic_pg["url"])})
t = run(progs, pages, own)
check(t["false"] == 0 and t.get("oracle_suspects") == 1
      and t["oracle_suspect_matches"][0]["why"] == "the filed page names another program or award",
      "Social Justice Studies filed from Social Justice: Ethnic Studies is an oracle suspect (%r)"
      % t.get("oracle_suspect_matches"))

# 4. A parent department page (Taft's Occupational Safety and Health, listing its A.S. and two certificates).
taft = "https://catalog.taftcollege.edu/programs/"
parent_pg = pg(taft + "occupational-safety-and-health", "Occupational Safety and Health")
child_pg = pg(taft + "occupational-safety-and-health/environmental-health-and-safety-as",
              "Environmental Health and Safety, A.S.")
ehs = prog("46197", "Environmental Health and Safety", "A.S. Degree")
progs = base_progs + [ehs]
pages = base_pages + [parent_pg, child_pg]
own = dict(base_own, **{"46197": C.page_stem(parent_pg["url"])})
t = run(progs, pages, own)
check(t["false"] == 0 and t.get("oracle_suspects") == 1
      and t["oracle_suspect_matches"][0]["why"].startswith("the filed page is no program page"),
      "a parent department page is never the oracle: the child page is the candidate (%r)"
      % t.get("oracle_suspect_matches"))

# 5. A filed page that names the program keeps its false: the matcher's own error is never excused.
twin = pg(CH + "other/teacher-certificate-of-achievement-copy", "Teacher Certificate of Achievement")
progs = base_progs + [teacher]
pages = base_pages + [teacher_pg, twin]
own = dict(base_own, **{"11766": C.page_stem(teacher_pg["url"])})
t = run(progs, pages, own)
check("oracle_suspects" not in t and t["false_off_own"] == 1,
      "an oracle that names the program by title and award keeps the false (%r)" % {k: t.get(k) for k in (
          "false", "false_off_own", "oracle_suspects")})

# 6. The helper never names a page that does not name the program.
feats = C.ncl_pages(base_pages + [master_pg, teacher_pg], "Crafton Hills College", "2026-2027")
check(C.ncl_oracle_suspect(master, feats, C.page_stem(teacher_pg["url"]), master_pg["url"]) is not None
      and C.ncl_oracle_suspect(teacher, feats, C.page_stem(master_pg["url"]), base_pages[0]["url"]) is None,
      "ncl_oracle_suspect needs the found page to name the program by title and award")

print()
print("%d failures" % len(FAILS) if FAILS else "all passed")
sys.exit(1 if FAILS else 0)
