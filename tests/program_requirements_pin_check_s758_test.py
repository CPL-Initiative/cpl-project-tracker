"""S758 (Sam's afternoon note of 2026-11-30, part 2): the site_pages pin check, loosened to Sam's ruling of 2026-11-29
(r-delta-unlock-sendable-joins-sam-2026-11-29): an EXACT or CLOSE pin that binds with page text is filed, and the
heading is not asked to print the award (label.award == 1 is not required). The title is still required.

Crafton Hills' capture (run 46470831286) refused the two pins S758 filed for its lookup's falses:
  11766 Teacher, heading "Crafton Hills College\\xa0-\\xa0Teacher Certificate of Achievement";
  41675 Social Justice Studies, heading "Crafton Hills College\\xa0-\\xa0Associate in Arts in Social Justice Studies for
  Transfer (AA-T) Degree".
Crafton's SmartCatalog prints a banner h1 on every page, so the heading is the page's title, and the title opens with
the site's name. Rule A read "Crafton Hills College" as a sister program's words and refused both headings, award or no
award. The check now cuts a leading site name (C.SITE_NAME_LEAD) and reads a heading that prints the title without its
award (C.site_heading_title_only).

Both directions are pinned:
  1. the two Crafton pins bind on their own pages, under the state's titles and awards from Crafton's sources.json;
  2. the wrong pages still refuse: 11766 on Master Teacher's page, 41675 on the Social Justice: Ethnic Studies page,
     11766 on the Child Development department index, a title-alone heading whose page prints a sibling award (the
     Southwestern #4001 lesson), and the department landing page whose lines print the title with its other awards;
  3. a heading that prints the title alone binds where the page names no other award; with SITE_PIN_TITLE_ONLY off it
     refuses, as before the ruling;
  4. the site-name cut takes only a leading name that ends in "College" (or opens "College of"), never a title's own
     dash.
Pure stdlib; the pages are written here.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_requirements_college as C  # noqa: E402

N, FAILS = [0], []


def check(ok, what):
    N[0] += 1
    print(("ok   " if ok else "FAIL ") + what)
    if not ok:
        FAILS.append(what)


BASE = "https://craftonhills.smartcatalogiq.com/en/2026-2027/catalog/credit-programs/"
NB = "\xa0-\xa0"


def page(url, title, body, h1=""):
    """A SmartCatalog page as the capture holds it: the banner h1 blanked (drop_banner_h1), the title the heading."""
    got = {"url": url, "final_url": url, "title": title, "h1": h1, "body": body, "content": body, "links": []}
    return {"url": url, "title": title, "h1": h1, "body": body, "content": body, "got": got, "codes": C.page_net(got)}


def table(codes):
    return "Required Courses\n" + "".join("%s Course %d 3\n" % (c, k) for k, c in enumerate(codes)) + "Total 25\n"


def state(cn):
    """The state's title and award for a Crafton program, from its filed sources."""
    path = os.path.join(ROOT, "kb", "program_requirements_college", "crafton_hills", "sources.json")
    for r in json.load(open(path)):
        if r.get("control_number") == cn:
            return r["title"], r["award"]
    raise KeyError(cn)


def prog(cn, title, award, codes, shape="certificate"):
    return {"control_number": cn, "title": title, "award": award, "shape": shape, "status": "Active",
            "closed_list": [{"code": c} for c in codes], "load_id": "1"}


T_CODES = ["CDEV 105", "CDEV 106", "CDEV 112", "CDEV 126", "CDEV 132", "CDEV 182", "CDEV 212"]
S_CODES = ["SOCI 100", "SOCI 106", "SOCI 132", "SOCI 141", "ETHS 101", "HIST 170"]
t_title, t_award = state("11766")
s_title, s_award = state("41675")
check((t_title, s_title) == ("Teacher", "Social Justice Studies"),
      "0 the state titles Crafton's sources.json files: %r, %r" % (t_title, s_title))
P_T = prog("11766", t_title, t_award, T_CODES)
P_MT = prog("11767", "Master Teacher", "Certificate of Achievement: 18 or greater semester units", T_CODES)
P_S = prog("41675", s_title, s_award, S_CODES, "adt")
PROGS = [P_T, P_MT, P_S]

TEACHER = page(BASE + "child-development-cdev/teacher-certificate-of-achievement",
               "Crafton Hills College" + NB + "Teacher Certificate of Achievement",
               "Teacher Certificate of Achievement\n" + table(T_CODES))
MASTER = page(BASE + "child-development-cdev/master-teacher-certificate-of-achievement",
              "Crafton Hills College" + NB + "Master Teacher Certificate of Achievement",
              "Master Teacher Certificate of Achievement\n" + table(T_CODES))
SJS = page(BASE + "sociology-soci/social-justice-studies-associate-in-arts-for-transfer-degree-aa-t",
           "Crafton Hills College" + NB + "Associate in Arts in Social Justice Studies for Transfer (AA-T) Degree",
           "Associate in Arts in Social Justice Studies for Transfer (AA-T) Degree\n" + table(S_CODES))
ETHS = page(BASE + "ethnic-studies-eths/associate-in-art-in-social-justice-ethnic-studies-for-transfer",
            "Crafton Hills College" + NB + "Associate in Art in Social Justice: Ethnic Studies for Transfer (AA-T) Degree",
            "Associate in Art in Social Justice: Ethnic Studies for Transfer (AA-T) Degree\n" + table(S_CODES))
CDEV = page(BASE + "child-development-cdev",
            "Crafton Hills College" + NB + "Child Development (CDEV)",
            "Child Development (CDEV)\nTeacher Certificate of Achievement\nMaster Teacher Certificate of Achievement\n"
            "Child Development Associate in Science Degree\n" + table(T_CODES))
# A heading that prints the title alone: the program's own page, and one whose next line names a sibling award.
ALONE = page(BASE + "child-development-cdev/teacher", "Crafton Hills College" + NB + "Teacher",
             "Teacher\n" + table(T_CODES))
ALONE_AS = page(BASE + "child-development-cdev/teacher-as", "Crafton Hills College" + NB + "Teacher",
                "Teacher\nA.S. Degree (60 units)\n" + table(T_CODES))
ALONE_DEPT = page(BASE + "child-development-cdev/teacher-programs", "Crafton Hills College" + NB + "Teacher",
                  "Teacher\nTeacher Associate in Science Degree\nTeacher Certificate of Achievement\n" + table(T_CODES))
PAGES = [TEACHER, MASTER, SJS, ETHS, CDEV, ALONE, ALONE_AS, ALONE_DEPT]


def pin(cn, pg):
    got = C.site_pinned(PROGS, PAGES, {cn: {"url": pg["url"], "evidence": "test"}})
    return got.get(cn) or {}


# ── 1. the two Crafton pins bind ────────────────────────────────────────────────────────────────
for cn, pg, what in (("11766", TEACHER, "Teacher on its own certificate page"),
                     ("41675", SJS, "Social Justice Studies on its own AA-T page")):
    got = pin(cn, pg)
    best = got.get("best") or {}
    check(best.get("url") == pg["url"] and best.get("pinned") is True,
          "1 %s %s binds (%s)" % (cn, what, got.get("why") or best.get("url")))
check(C.site_title_head(TEACHER) == "Teacher Certificate of Achievement",
      "1 the site's name is cut from the title's head: %r" % C.site_title_head(TEACHER))
check(C.site_heading_names(TEACHER, P_T)[0] and C.site_heading_names(SJS, P_S)[0],
      "1 with the site's name cut, both headings print the title with its award (rule A as written)")

# ── 2. the wrong pages still refuse ─────────────────────────────────────────────────────────────
for cn, pg, what in (("11766", MASTER, "Teacher on Master Teacher's page"),
                     ("41675", ETHS, "Social Justice Studies on the Social Justice: Ethnic Studies page"),
                     ("11766", CDEV, "Teacher on the Child Development department index"),
                     ("11766", ALONE_AS, "Teacher on a title-alone page whose award line is an A.S."),
                     ("11766", ALONE_DEPT, "Teacher on a title-alone page that lists its A.S. and certificate")):
    got = pin(cn, pg)
    check("best" not in got and "heading" in (got.get("why") or ""),
          "2 %s %s is refused on its heading (%s)" % (cn, what, got.get("why")))

# ── 3. a title-alone heading binds where the page names no other award ─────────────────────────
got = pin("11766", ALONE)
check((got.get("best") or {}).get("url") == ALONE["url"],
      "3 Teacher binds on a heading that prints its title alone, the award left out (%s)" % got.get("why"))
C.SITE_PIN_TITLE_ONLY = False
try:
    got = pin("11766", ALONE)
    check("best" not in got, "3 with SITE_PIN_TITLE_ONLY off the same pin refuses, as before the ruling (%s)"
          % got.get("why"))
    got = pin("11766", TEACHER)
    check((got.get("best") or {}).get("url") == TEACHER["url"],
          "3 with it off, 11766 still binds: its heading prints the award once the site's name is cut")
finally:
    C.SITE_PIN_TITLE_ONLY = True

# ── 4. the site-name cut ────────────────────────────────────────────────────────────────────────
for title, want in (("Crafton Hills College - Teacher Certificate of Achievement", "Teacher Certificate of Achievement"),
                    ("College of the Canyons – Welding Certificate", "Welding Certificate"),
                    ("Accounting - Bookkeeping Certificate", "Accounting - Bookkeeping Certificate"),
                    ("Crafton Hills College", "Crafton Hills College"),
                    ("Geology, AS-T | Academic Catalog", "Geology, AS-T")):
    got = C.site_title_head({"title": title})
    check(got == want, "4 %r reads %r (%r)" % (title, want, got))

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
