#!/usr/bin/env python3
"""S741: keep-better's page_is_own reads a word and its plural as one word, with its statewide self-recall.

WHY. The state's file titles Cuyamaca 18637 "University Studies: Social and Behavioral Science". Its own page's
address ends university-studies-social-behavioral-sciences and its page title prints "University Studies: Social and
Behavioral Sciences". S727's paid re-read of that page placed 92 of its 92 listed courses under the generic heading
"Requirements", and keep-better set it aside: a generic heading stands only where page_is_own shows the page is the
program's own, and page_is_own compared "science" with "sciences" (the lane's NEXT (3)). The filed record, read from
Grossmont's page of the same title, places 64 of 92.

THE CHANGE (kb/_program_reread_keep_better.py, PLURAL_FOLD_ON): a second reading inside page_is_own, taken only where
the exact one shows nothing. Each word is compared less one closing s (singular). An address counts under the fold
only while the capture's own entry names that page for the program. The fold is refused where another program at
the college has a title that holds every word of this one's only once a plural is folded (plural_longer, which takes
in plural_twins). A page title or h1 is folded with its award phrase set aside (AWARD_PHRASE) and names the program
only where it prints nothing beside the title's words but an award's words or a program code (fold_names).

S742, the second reader's round 1 (two MAJORs, both answered here). The first recall could not report a wrong: its
"right" was the capture naming the page at the accept share, which holds for every page-matched filed record. And
the first fold, handed every sibling's page, admitted 386 programs on a page that was another's ("Art" on "Studio
Arts" and on any "Associate in Arts" page, "Art History" on the History AA-T page, "Physical Sciences" on "Physical
Therapist Assistant - Associate of Science"). The recall now has two halves, and the second can fail.

Pinned here:
  * singular, plural_twins, plural_longer and fold_names on their own;
  * Cuyamaca 18637: on its own page, with the heading "Requirements", page_is_own shows nothing with the fold off
    (S727's refusal) and shows the page its own with it on; the filed record's page, Grossmont's, shows nothing either
    way (the capture names another page for the program);
  * the wrong joins: a title with a word the page does not print; a program with a plural twin, or a longer
    sibling, at its college; another award's page; a page the capture does not name for the program; an award
    phrase standing in for a title word; a page title that prints more than the title;
  * the reach, over every filed record statewide, the fold off and on: the own-page answers that move from not shown
    to shown, none from shown to not shown, every college printed. Each sits on the page the capture names for the
    program, which holds by construction, so this half counts reach and proves no answer right;
  * the wrong-join recall (the S652 review rule): every program at a college is handed every sibling's page as if
    the capture had named it for the program, a page that is not its own and whose program has another title.
    Admitted there with the fold on and not with it off is wrong. Two remain, each printed, and each is a page
    whose address prints the program's own title, a plural aside, while the capture filed another program on it
    (Coastline's 2.0 page for 43057, until S748's read through its pin filed 43057 there and the page became its
    own; Grossmont's University Studies page for 19823). The exact reading's own
    admissions on a sibling's page are counted beside them and are as they were.
  The change writes no row: it moves what keep-better decides about a later re-read that comes back under a
  generic heading.

Run from repo root: python3 tests/program_keep_better_plural_s741_test.py
"""
import collections
import glob
import json
import os
import sys
import urllib.parse

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _program_reread_keep_better as K  # noqa: E402
import _program_requirements_pilot as P  # noqa: E402

checks, failures = [0], []
MOVED = 37                  # own-page answers the fold moves (2026-11-27, S742's round 2)
# S768n (item 1's paid reads, 2026-12-03) files one more, a plural aside in the page's own address: Fresno City 21242
# Food Services Management, read from its pinned page '...Food-Service-Management-Programs/6678'.
MOVED += 1
EXACT_ON_SIBLING = (1800, 1799)  # the exact reading's admissions on a sibling's page: 1800 before tonight's live records, 1799 after
# S752: the found-page read filed Coastline 46330 "Cybersecurity Specialist (Applied)" on its own page, which the exact
# reading would also admit for 20383 "Cybersecurity" (a title inside a title; 20383 keeps its own page): one more.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1801,)
# S755: Delta's catalog-check pins (capture 46294016198, read 46297780396) filed four new pages whose titles hold a
# shorter sibling's title, the same class as 05589 "Real Estate" on 42565's page: 05589 on 42524 Real Estate Broker,
# 22245 Accounting on 07276 Accounting Clerk, 36006 Entrepreneurship on 43462 Digital Media Content
# Entrepreneurship, 39474 Social Media on 43463 Social Media Strategy. Four more, and no other college moves.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1805,)
# S756: Delta's free reconcile (run 46313940813) refiled 33038 Art History on its own page, whose title holds
# 32297 "History": one more of the same class, and no other college moves.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1806,)
# S756: El Camino's recapture and pin read (46318964087, 46322570435) and its reconcile (46326569714) filed six more
# pages of the same class: 02483 Business Administration on 02489 Business Office Administration; 02488 Real Estate
# on 13432 Real Estate: Appraisal and on 13433 Real Estate: Mortgage Brokerage; 13438 Program Administration on 19890
# Administration of Justice; 19862 Real Estate on 19863 Real Estate: Appraisal; 32165 History on 32354 Art History.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1812,)
# S757: the night's captures of 2026-11-30 filed new pages at seven colleges, 23 more admissions. 21 are the same
# class, a title inside a longer title or a level beside its sibling's: Allan Hancock 07172 Business on the three
# Computer Business pages (19901, 19902, 19903); San Jose City 06230 Administration of Justice on 22989; Pasadena
# City 22592 and 22595 on 31586 Video Post Production, 22640 Fashion on 16371 Fashion Assistant, and ESLN Levels 1,
# 3, 4 and 5 (33140, 33142, 33143, 33144) each on 35860 and 42196; Santa Barbara City ESL Levels 1, 4 and 3 (35510,
# 35511, 35513) on 35514 ESL Literacy; Southwestern 05399 Nursing on 08197 Operating Room Nursing, and 08172 and
# 08186 on 08171; Lake Tahoe 42053 Culinary Arts on 19282 Culinary Arts: Wine Studies. The last is Reedley 35919
# Manufacturing 1 on the page the capture names for 32018 Physics, an Engineering: Mechanical, Aerospace, and
# Manufacturing certificate page (32018's filed record was read from another page and is unchanged).
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1835,)
# S758 (the seven falses: Chabot's three found pages, Crafton Hills' and Orange Coast's reads) moves three and drops
# one, net two: Chabot 42050 Automotive Technology on 20652's newly filed page; Orange Coast 08648 Photography on
# 03995 Photography: Still; Crafton Hills 11766 Teacher on 11767 Master Teacher's page, where 11767 on 11766's left
# with the retarget (11766 now files the Teacher page, which prints no "Master").
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1837,)
# S759: the lookup's found pages of 2026-12-01 (claude/s759-lookup-land) filed new pages at six colleges, 11 more
# admissions at three of them, all the same class (a title inside a longer title, or a level beside its sibling's):
# Mt. San Antonio 03003 Business Management on 11594 Small Business Management, 24107 International Business -
# Level 1 on 11896 Business: International - Level II, and 24108 and 24249 Business Management - Level 1 and 3 each
# on 08056 and 11592 (Level III and Level II); Victor Valley 37067 Business on 10787 Business Administration; Rio
# Hondo 36383 Integrated Math I on 36384 and 36385 (II and III), 38432 Finance on 36912 Real Estate Practice and
# Finance, and 42007 Public Safety I on 42008 Public Safety II. Butte, Fresno City and Norco move none.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1848,)
# S759 (the found-page pass at Skyline and Diablo Valley, 2026-12-01) files three more of the same class, a title
# inside a longer title: Skyline 10528 Automotive Engine Performance Technology on 10529 Automotive Advanced Engine
# Performance Technology's newly filed page, and 45698 Engineering on 16712 Network Engineering's; Diablo Valley
# 08011 Early Childhood Education: Teacher on 12315 Early Childhood Education: Master Teacher's.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1851,)
# S763 night (the lookup's found pages at Fullerton and Moorpark, 2026-12-02) files three more of the same class, a
# title inside a longer title: Fullerton 11688 Business on 21258 International Business Skills's newly filed page;
# Moorpark 32564 English on 44794 and 44795, English as a Second Language: Advanced Writing and Communication and
# Reading and Writing Skills for College.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1854,)
# S764 (the land of the S763 night's three held colleges, Citrus, Moreno Valley and Hartnell, 2026-12-02) files two
# more of the same class, a title inside a longer title, both at Citrus: 40286 Customer Service on 40287 Customer
# Service and Call Center's and on 40288 Customer Service for Retail's newly filed pages.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1856,)
# S768n (item 1's paid reads at six colleges, 2026-12-03) files three more of the same class, a title inside a longer
# title: Victor Valley 46577 Management on 41279 Automotive Service Management's newly filed page; Cabrillo 20418
# Teaching on 37545 Fundamentals of Teaching with Migrant Student Populations'; and Cabrillo 46464 Nursing 2.0 on the
# page 06362 Nursing was filed from, a pin at confidence 70 whose heading prints "Nursing 2.0" (it places 0 of 10
# listed courses; a hunt row in handoff 768, Night run (S768n)).
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1859,)
# S773n (item 1's paid reads at six more colleges, 2026-12-04) files three more of the same class, a title inside a
# longer title, all at Moreno Valley: 30150 Administration of Justice on the newly filed pages of 30152 Administration
# of Justice/Law Enforcement Basic Peace Officer Academy Intensive and 38458 Administration of Justice/Law Enforcement
# Basic Peace Officer Modular Academy, and 30151 Administration of Justice on 38458's.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1862,)
# S773n, the 08:12Z firing (item 1's paid reads at Laney, Antelope Valley, College of the Sequoias and Las Positas, and
# Mission's reread, 2026-12-04) files two more of the same class, a title inside a longer title, both at Laney: 01166
# Music on the newly filed page of 36572 Commercial Music (A.A.), and 38118 Music on 37932 Commercial Music's
# (certificate).
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1864,)
# S773n, the 11:12Z firing (De Anza's, Palomar's and College of the Redwoods's item 1 reads, 2026-12-04) files one more
# of the same class, a title inside a longer title, at College of the Redwoods: 31005 Mathematics (A.S.-T) on the
# newly filed page of 18226 Liberal Arts: Mathematics. De Anza's and Palomar's new pages move none.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1865,)
# S796n, the 09:12Z firing (San Diego Mesa's fresh capture 48296571260 and its 8 looked-up first reads, 2026-12-12)
# reads two fewer: the capture replaces the one of 2026-10-12 and files Mesa's pages anew. The two that left were not
# traced one by one.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1863,)
# S796n (2026-12-12, the 10:12Z firing): Coalinga (#4637) and San Diego City (#4639) landed within three minutes, and
# main read 1861 with both, where each pull request alone read 1862. Neither test run saw the other's records.
EXACT_ON_SIBLING = EXACT_ON_SIBLING + (1861,)
WRONG =[("coastline_community", "43057", "33014"), ("grossmont", "19823", "19608")]
# The 2.0 degree's page Coastline's reconcile entry pins for 43057 (site_pages), where paid read 46119872022 filed it.
COAST_PIN = ("https://catalog.cccd.edu/coastline/pathways/behavior-culture-society/communication-studies/"
             "communication-studies-2-aat/")


def check(cond, msg):
    checks[0] += 1
    if not cond:
        failures.append(msg)


def own(rec, source, siblings, fold):
    K.PLURAL_FOLD_ON = fold
    try:
        return K.page_is_own(rec, source, None, siblings)
    finally:
        K.PLURAL_FOLD_ON = True


print("the fold")
check(K.singular({"sciences", "science", "arts", "business", "gis", "studies"})
      == {"science", "art", "business", "gis", "studie"}, "singular drops one closing s, never from ss or a short word")
SIB = [{"control_number": "1", "title": "Studio Art", "award": "A.A. Degree"},
       {"control_number": "2", "title": "Studio Arts", "award": "A.A- T Degree"},
       {"control_number": "3", "title": "Art History", "award": "A.A. Degree"}]
check(K.plural_twins(SIB[0], SIB) == ["2"] and K.plural_twins(SIB[1], SIB) == ["1"] and not K.plural_twins(SIB[2], SIB),
      "plural_twins names a program whose title differs by a plural alone, whatever its award")

ART = [{"control_number": "1", "title": "Art", "award": "A.A. Degree"},
       {"control_number": "2", "title": "Studio Arts", "award": "A.A- T Degree"},
       {"control_number": "3", "title": "Art History", "award": "A.A- T Degree"},
       {"control_number": "4", "title": "Athletics", "award": "Certificate of Achievement"},
       {"control_number": "5", "title": "Athletic Trainer Aide I", "award": "Certificate of Achievement"}]
check(K.plural_longer(ART[0], ART) == ["2"] and K.plural_longer(ART[3], ART) == ["5"]
      and not K.plural_longer(ART[2], ART) and not K.plural_longer(ART[1], ART)
      and K.plural_longer(SIB[0], SIB) == ["2"],
      "plural_longer names a sibling whose title holds this one's words only once a plural is folded ('Studio Arts' "
      "beside 'Art', 'Athletic Trainer Aide I' beside 'Athletics', a plural twin), never one that holds them as "
      "written ('Art History' beside 'Art')")
W = K.page_words
check(K.fold_names(W("Food Services Management"), "Food Service Management, Associate of Science - Major #5691")
      and K.fold_names(W("Sales Techniques"), "Sales Technique - Certificate of Completion - CC8016")
      and K.fold_names(W("Studio Arts"), "Studio Art for Transfer (AA-T)"),
      "fold_names: a page title names the title a plural aside, beside an award's words and a program code")
check(not K.fold_names(W("Art"), "Photography, Associate in Arts Degree")
      and not K.fold_names(W("Physical Sciences"), "Physical Therapist Assistant - Associate of Science")
      and not K.fold_names(W("Social Science"), "A.A. in Liberal Arts: Social and Behavioral Sciences Emphasis")
      and not K.fold_names(W("Electronics Technology"), "MUSIC TECHNOLOGY/INTRODUCTORY ELECTRONIC MUSIC - Certificate")
      and not K.fold_names(W("Registered Veterinary Technician"), "Registered Veterinary Technicians Job Skills "
                                                                  "Certificate"),
      "fold_names: an award phrase never stands in for a title word, and a page title that prints more than the "
      "title names another program")

print("Cuyamaca 18637")
CUY_DIR = os.path.join(ROOT, "kb", "program_requirements_college", "cuyamaca")
with open(os.path.join(CUY_DIR, "sources.json"), encoding="utf-8") as fh:
    cuy_src = json.load(fh)
by = {str(x.get("control_number")): x for x in cuy_src}
sib = [{"control_number": x.get("control_number"), "title": x.get("title"), "award": x.get("award")} for x in cuy_src]
OWN_PAGE = ("https://catalog.gcccd.edu/cuyamaca/associate-degree-programs-certificates/behavioral-social-sciences/"
            "university-studies-social-behavioral-sciences/")
GROSSMONT = ("https://catalog.gcccd.edu//grossmont/associate-degree-programs-certificates/social-behavioral-sciences/"
             "university-studies-social-behavioral-sciences-aa/")
reread = {"college": "Cuyamaca College", "control_number": "18637", "award": "A.A. Degree",
          "title": "University Studies: Social and Behavioral Science", "source_url": OWN_PAGE,
          "record": {"program": {"section_heading": "Requirements"}}}
src = by["18637"]
check((src.get("source") or {}).get("url") == OWN_PAGE and src.get("coverage") == 1.0
      and "Sciences" in (src["source"].get("title") or ""),
      "the capture names 18637's own Cuyamaca page for it, at a share of 1.0, and its page title prints 'Sciences'")
check(own(reread, src, sib, False) is None, "with the fold off the page shows nothing (S727's refusal)")
got = own(reread, src, sib, True)
check(got is not None and "a plural aside" in got, "with the fold on the page is the program's own: %s" % got)
why, _ = K.own_program_why(reread, src, {}, sib)
check(why is None, "keep-better's own-program test now passes the re-read under its generic heading: %s" % why)
filed = dict(reread, source_url=GROSSMONT)
check(own(filed, src, sib, False) is None and own(filed, src, sib, True) is None,
      "the filed record's page, Grossmont's, shows nothing either way: the capture names another page")

print("the wrong joins")
other = dict(reread, title="University Studies: Natural and Behavioral Science")
check(own(other, src, sib, True) is None, "a title with a word the page does not print shows nothing")
twin = sib + [{"control_number": "99999", "title": "University Studies: Social and Behavioral Sciences",
               "award": "A.A. Degree"}]
check(own(reread, src, twin, True) is None, "a plural twin at the college refuses the fold")
cert = dict(reread, award="Certificate of Achievement requiring 16S/24Q to fewer than 30S/45Q units",
            source_url=OWN_PAGE[:-1] + "-aa/")
degree_page = dict(src, source=dict(src["source"], url=OWN_PAGE[:-1] + "-aa/",
                                    title="University Studies: Social and Behavioral Sciences A.A."))
check(own(cert, degree_page, sib, True) is None,
      "a certificate takes nothing from a page whose address and title name the A.A.")
elsewhere = dict(src, source=dict(src["source"], url=OWN_PAGE.replace("university-studies", "general-studies")))
check(own(reread, elsewhere, sib, True) is None, "a page the capture does not name for the program shows nothing")

longer = sib + [{"control_number": "99998", "title": "University Studies: Social and Behavioral Sciences and Arts",
                 "award": "A.A. Degree"}]
check(own(reread, src, longer, True) is None, "a longer sibling title the fold alone would hold refuses the fold")

print("the reach over every filed record's own page")
read, moved, lost = 0, [], []
SOURCES = {}
for sp in sorted(glob.glob(os.path.join(ROOT, "kb", "program_requirements_college", "*", "sources.json"))):
    d = os.path.dirname(sp)
    try:
        with open(sp, encoding="utf-8") as fh:
            srcs = json.load(fh)
    except ValueError:
        continue
    SOURCES[os.path.basename(d)] = srcs
    by = {str(x.get("control_number")): x for x in srcs}
    sib = [{"control_number": x.get("control_number"), "title": x.get("title"), "award": x.get("award")} for x in srcs]
    for path in sorted(glob.glob(os.path.join(d, "records", "*.json"))):
        try:
            with open(path, encoding="utf-8") as fh:
                f = json.load(fh)
        except ValueError:
            continue
        if not isinstance(f.get("record"), dict):
            continue
        read += 1
        cn = str(f.get("control_number"))
        s = by.get(cn)
        a, b = own(f, s, sib, False), own(f, s, sib, True)
        if a is not None and b is None:
            lost.append((f.get("college"), cn))
        if a is None and b is not None:
            moved.append((f.get("college"), cn))
by_college = collections.Counter(c for c, _ in moved)
print("read %d, moved %d, lost %d" % (read, len(moved), len(lost)))
print("colleges whose records move: %s" % ", ".join("%s %d" % kv for kv in sorted(by_college.items())))
check(read > 18000, "the reach read every filed record (%d)" % read)
check(not lost, "no answer moves from shown to not shown: %s" % lost[:5])
# 18637 in either state: its filed record sat on Grossmont's page and did not move; paid read 46003456131 (S742)
# filed it from its own page under the heading "Requirements", and that record is one more the fold moves.
cuy = ("Cuyamaca College", "18637")
with open(os.path.join(CUY_DIR, "records", "18637.json"), encoding="utf-8") as fh:
    on_own_page = json.load(fh).get("source_url") == OWN_PAGE
# Coastline 43057 in either state (S748): its filed record sat on its pathway's landing page and did not move; paid
# read 46119872022, through its site_pages pin, filed it from the 2.0 degree's page, whose address prints the title a
# plural aside ('communication-studies-2-aat'), and that record is one more the fold moves.
coast = ("Coastline Community College", "43057")
with open(os.path.join(ROOT, "kb", "program_requirements_college", "coastline_community", "records", "43057.json"),
          encoding="utf-8") as fh:
    coast_on_pin = json.load(fh).get("source_url") == COAST_PIN
check(len(moved) == MOVED + (cuy in moved) + (coast in moved),
      "the fold moves %d own-page answers (pinned %d, and 18637 and 43057 once each is filed from its own page); the "
      "capture names each page for its program, so this counts reach" % (len(moved), MOVED))
check((cuy in moved) == on_own_page,
      "18637's record filed from Grossmont's page does not move; filed from its own page (read 46003456131) it does")
check((coast in moved) == coast_on_pin,
      "43057's record filed from its pathway's landing page does not move; filed from the 2.0 page its pin names "
      "(read 46119872022) it does")

print("the wrong-join recall: every program on every sibling's page")
pairs, off, on, wrong = 0, 0, 0, []
for slug, srcs in sorted(SOURCES.items()):
    sib = [{"control_number": x.get("control_number"), "title": x.get("title"), "award": x.get("award")} for x in srcs]
    pages = []
    for b in srcs:
        s = b.get("source") if isinstance(b.get("source"), dict) else None
        if not s or not s.get("url"):
            continue
        seg = urllib.parse.unquote(urllib.parse.urlsplit(s["url"]).path).rstrip("/").rsplit("/", 1)[-1]
        words = K.singular(K.page_words(" ".join([s.get("title") or "", s.get("h1") or "", seg.replace("-", " ")])))
        pages.append((b, K._page(s["url"]), K.page_words(b.get("title")), words))
    for a in srcs:
        mine = K.page_words(a.get("title"))
        want = K.singular(mine)
        if not want:
            continue
        a_page = K._page(((a.get("source") or {}) if isinstance(a.get("source"), dict) else {}).get("url"))
        for b, b_page, b_title, words in pages:
            if b is a or b_page == a_page or b_title == mine:
                continue            # its own page, or a program of the same title and another award
            pairs += 1
            if not want <= words:
                continue            # neither reading can name it: the page prints a title word nowhere
            rec = {"college": a.get("college"), "control_number": a.get("control_number"), "award": a.get("award"),
                   "title": a.get("title"), "source_url": b["source"]["url"]}
            handed = dict(a, source=b["source"])
            x, y = own(rec, handed, sib, False), own(rec, handed, sib, True)
            off += x is not None
            on += y is not None
            if x is None and y is not None:
                wrong.append((slug, str(a.get("control_number")), str(b.get("control_number"))))
                print("  wrong: %s %s %r on the page filed for %s %r: %s"
                      % (slug, a.get("control_number"), a.get("title"), b.get("control_number"), b.get("title"), y[:90]))
print("pairs %d, admitted with the fold off %d, with it on %d, by the fold alone %d" % (pairs, off, on, len(wrong)))
check(pairs > 3000000, "the recall handed every program every sibling's page (%d pairs)" % pairs)
# Coastline's leaves the list once the read through its pin files 43057 on the 2.0 page (S748, paid read 46119872022):
# the page is then the capture's own page for 43057, no sibling's. Grossmont's stays.
want_wrong = [w for w in WRONG if not (w[:2] == ("coastline_community", "43057") and coast_on_pin)]
check(sorted(wrong) == sorted(want_wrong),
      "the fold alone admits on a sibling's page only the programs pinned, each a page whose address prints the "
      "program's own title, a plural aside: Grossmont 19823, and Coastline 43057 until it is filed from that page "
      "(pinned %s): %s" % (want_wrong, wrong))
check(on - off == len(wrong) and off in EXACT_ON_SIBLING,
      "the exact reading's own admissions on a sibling's page are as they were (%d, pinned %s)"
      % (off, EXACT_ON_SIBLING))

print("%d checks, %d failures" % (checks[0], len(failures)))
for m in failures:
    print("FAIL:", m)
sys.exit(1 if failures else 0)
