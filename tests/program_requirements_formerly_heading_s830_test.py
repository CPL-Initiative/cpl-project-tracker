#!/usr/bin/env python3
"""A pinned page whose heading prints a renamed program's new name and its old one after "Formerly" (S830).

    python3 tests/program_requirements_formerly_heading_s830_test.py

WHY. Fresno City heads a renamed program with both names ("Child Development - Formerly Associate Teacher,
Certificate of Achievement - Major #5618"), and the state lists some under the new name and some under the old
(21216 Networking/Computer Technician). Rule A read the second name as another program's words, so five pins never
bound: capture 50018948582 (2026-12-17) filed each as "the pinned page's heading does not print the program's title,
or prints another award", and read 50026277167 priced none of them ("no text in the capture (not_found)"). The hunt
row is hunt-programs-i1read-fresno-price-refusals.

  1. Each of the five headings, as the capture filed it, names its program under the state's title and award.
  2. The reading stays rule A's: another award, another program and the old name on a heading with no "Formerly"
     are each refused, and a heading with no such clause reads as before.
  3. formerly_heads() gives the two readings with the rest of the line kept, a parenthesized clause included.
Pure stdlib.
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_college as C  # noqa: E402

N, FAILS = [0], []


def check(ok, name):
    N[0] += 1
    print(("  ok   " if ok else "  FAIL ") + name)
    if not ok:
        FAILS.append(name)


def names(heading, title, award):
    return C.site_heading_names({"url": "https://fresno.curriqunet.com/catalog/x/1", "h1": heading},
                                {"title": title, "award": award})[0]


COA8 = "Certificate of Achievement requiring 8S/12Q to fewer than 16S/24Q units"
COA16 = "Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units"
COA30 = "Certificate of Achievement requiring 30S/45Q to fewer than 60S/90Q units"
FIVE = [
    ("13639", "Child Development", COA8, "Child Development - Formerly Associate Teacher, Certificate of Achievement - Major #5618"),
    ("21216", "Networking/Computer Technician", COA30, "Network Security/Computer Technician - Formerly Networking/Computer Technician, Certificate of Achievement - Major #2721"),
    ("21225", "Computer Aided Drafting and Design", COA30, "Computer Aided Drafting and Design - Formerly Drafting, Certificate of Achievement - Major #3051"),
    ("21243", "Paralegal Studies", COA30, "Paralegal Studies - Formerly Paralegal, Certificate of Achievement - Major #2553"),
    ("33532", "Clinical Medical Assistant", COA16, "Clinical Medical Assistant - Formerly Medical Assistant-Clinician, Certificate of Achievement - Major #2122"),
]
for cn, title, award, heading in FIVE:
    check(names(heading, title, award), "1 Fresno City %s %s is named by its heading" % (cn, title))

H = FIVE[3][3]
check(not names(H, "Paralegal Studies", "A.S. Degree"), "2 a degree is not named by the certificate's heading")
check(not names(H, "Criminology", COA30), "2 another program is not named")
check(not names("Child Development, Certificate of Achievement - Major #5618", "Associate Teacher", COA8),
      "2 the old name is not read into a heading that prints no Formerly")
check(names("Child Development, Certificate of Achievement - Major #5618", "Child Development", COA8),
      "2 a heading with no such clause reads as before")
check(names("Accounting, Certificate of Achievement - Major #2010", "Accounting", COA30) and C.formerly_heads("Accounting, Certificate of Achievement") == [],
      "2 no clause, no second reading")

check(C.formerly_heads(FIVE[0][3]) == ["Child Development, Certificate of Achievement - Major #5618",
                                       "Associate Teacher, Certificate of Achievement - Major #5618"],
      "3 the two readings keep the rest of the line")
check(C.formerly_heads("Paralegal Studies (Formerly Paralegal), Certificate of Achievement")
      == ["Paralegal Studies, Certificate of Achievement", "Paralegal, Certificate of Achievement"],
      "3 a parenthesized clause reads the same way")
check(C.formerly_heads("Formerly Drafting") == [] and C.formerly_heads("") == [] and C.formerly_heads(None) == [],
      "3 a heading that is the clause alone, or empty, gives none")

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
