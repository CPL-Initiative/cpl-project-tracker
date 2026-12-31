#!/usr/bin/env python3
"""The missing-records rounds (S880): the active programs of a few colleges that held no catalog record.

Sam, 2026-12-26: "I would like to make another run at the missing pieces of our college collections next." Each program
has one verdict from its college's 2026-27 catalog, and each one the catalog prints has a record ready to load:
  kb/reference/programs/catalog_check_round_s880_2026-12-28.json    City College of San Francisco (92) and Skyline (50)
  kb/reference/programs/catalog_check_round_s880b_2026-12-28.json   Ohlone (48) and Mt. San Antonio (45)
  kb/reference/programs/catalog_check_round_s880c_2026-12-29.json   Golden West and Los Angeles Southwest (41 each)
  kb/reference/programs/catalog_check_round_s880d_2026-12-29.json   Glendale and San Diego Continuing Education (41 each)
  kb/reference/programs/catalog_check_round_s880e_2026-12-29.json   Santa Barbara City (38), Orange Coast and Saddleback (37 each),
                                                                  and College of the Desert (36)
  kb/reference/programs/catalog_check_round_s880f_2026-12-29.json   Pasadena and San Jose City (33 each); the words of its
      records: tests/missing_records_s880f_test.py
  kb/reference/programs/catalog_check_round_s880g_2026-12-29.json   College of the Canyons (30) and Shasta (29); the words of
      its records: tests/missing_records_s880g_test.py
  kb/reference/programs/catalog_check_round_s880h_2026-12-29.json   Fresno City (28), Butte and Gavilan (26 each), and El Camino
      (27); the words of its records: tests/missing_records_s880h_test.py
  kb/reference/programs/catalog_check_round_s880i_2026-12-29.json   College of Marin and Rio Hondo (26 each), and Contra Costa (25);
      the words of its records: tests/missing_records_s880i_test.py
  kb/reference/programs/catalog_check_round_s880j_2026-12-29.json   Mt. San Jacinto (25), and Victor Valley, College of San Mateo and
      Los Angeles Mission (23 each); the words of its records: tests/missing_records_s880j_test.py
  kb/reference/programs/catalog_check_round_s880k_2026-12-29.json   Sierra (23), Sacramento City and San Joaquin Delta (22 each); the
      words of its records: tests/missing_records_s880k_test.py
  kb/reference/programs/catalog_check_round_s880l_2026-12-29.json   Santa Rosa Junior College (25), Napa Valley and Diablo Valley (19
      each), and Cuesta (18); the words of its records: tests/missing_records_s880l_test.py
  kb/reference/programs/catalog_check_round_s880m_2026-12-29.json   Los Angeles Pierce (21), West Los Angeles (17), Los Angeles
      Harbor (14) and Imperial Valley (18); the words of its records: tests/missing_records_s880m_test.py
  kb/reference/programs/catalog_check_round_s880q_2026-12-29.json   Cerritos and Allan Hancock (16 each), Riverside City and Irvine
      Valley (15 each); the words of its records: tests/missing_records_s880q_test.py
  kb/reference/programs/catalog_check_round_s880p_2026-12-29.json   Cerro Coso (18), Santa Ana and Laney (17 each), and Hartnell
      (16); the words of its records: tests/missing_records_s880p_test.py
  kb/reference/programs/catalog_check_round_s880r_2026-12-29.json   San Diego City and College of Alameda (14 each), Los Angeles
      Trade-Technical (12) and Palomar (11); the words of its records: tests/missing_records_s880r_test.py
  kb/reference/programs/catalog_check_round_s880s_2026-12-30.json   Copper Mountain, Grossmont and Mendocino (11 each), Solano and
      Yuba (10 each); the words of its records: tests/missing_records_s880s_test.py
  kb/reference/programs/catalog_check_round_s880t_2026-12-30.json   MiraCosta, Feather River, East Los Angeles, Crafton Hills and
      College of the Sequoias (10 each); the words of its records: tests/missing_records_s880t_test.py
  kb/reference/programs/catalog_check_round_s880u_2026-12-30.json   Cosumnes River, Long Beach City, Mission, Norco and San Diego
      Miramar (9 each); the words of its records: tests/missing_records_s880u_test.py
  kb/reference/programs/catalog_check_round_s880v_2026-12-30.json   Chaffey (10), Lake Tahoe and Lassen (8 each),
      Coastline, Bakersfield and Berkeley City (7 each); the words of its records: tests/missing_records_s880v_test.py
  kb/reference/programs/catalog_check_round_s880w_2026-12-30.json   Las Positas, Lemoore, Los Angeles Valley, Los Medanos, Merced
      and Porterville (7 each); the words of its records: tests/missing_records_s880w_test.py
  kb/reference/programs/catalog_check_round_s880x_2026-12-30.json   Los Angeles City, San Diego Mesa and West Valley (6 each), Chabot,
      Moorpark, Ventura, the Siskiyous and Taft (5 each); the words of its records: tests/missing_records_s880x_test.py
  kb/reference/programs/catalog_check_round_s880y_2026-12-30.json   Coalinga, De Anza, Foothill, Madera and Moreno Valley (5 each),
      American River, Compton and Reedley (4 each); the words of its records: tests/missing_records_s880y_test.py
  kb/reference/programs/catalog_check_round_s880z_2026-12-31.json   San Bernardino Valley, Santiago Canyon and Woodland (4 each), the
      Redwoods, Cuyamaca, Modesto and Monterey Peninsula (3 each), Antelope Valley, Cabrillo, Calbright, Oxnard and Palo Verde (2 each),
      Barstow, Columbia, Folsom Lake and Merritt (1 each); the words of its records: tests/missing_records_s880z_test.py
Their one list is MISSING_RECORDS_ROUNDS (kb/_program_confidence_bar.py).

WHAT GOES RED HERE.
  0. a round's file on disk that no pin here names, or one the one list leaves out; a program in two rounds
  1. a verdict that loses its evidence, date, reader, catalog year, page or run, or takes a letter its answer does not
     carry; a program named twice; a count that is not its rows' (problems(), which is also run on spoiled copies).
     A program a part of the catalog leaves open keeps letter C, and one that could not be read says why: each names the tracked row
     that waits on it, and neither is set aside
  2. a letter or verdict the bar does not read, or an earlier round's that outlives this read
  3. a program the census counts twice or not at all, a printed one it sets aside, an empty page it counts as collected
  4. a program whose own page is pinned, at any college, that a round sets aside: how three printed San Francisco
     programs came to be called not in the catalog
  5. a record of a batch that does not post, or one the display build leaves out; an earlier read's file the batch
     replaced and did not keep whole; a row that still says it keeps an earlier read after a later batch's record took that
     file's place (College of the Desert's 36139, kb/_program_records_read_again.py); a program the loader's own rule left out at first and
     that does not post now (Hartnell's 31590, MiraCosta's 15183 and 22006)
  6. a course code, a heading, a figure, an outcome or a career in a record of the second batch or a later one that the
     page as the reader printed it does not hold (tests/fixtures/missing_records_s880b_pages.json, ..._s880c_, ..._s880d_, ..._s880e_)

Offline, no network. tests/catalog_check_round_test.py runs this file (tests/every_test_runs_test.py UNRUN).
"""
import collections
import copy
import csv
import glob
import gzip
import hashlib
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _harvest_gap_census as G  # noqa: E402
import _program_confidence_bar as B  # noqa: E402
import _program_records_read_again as READ_AGAIN  # noqa: E402
import _program_requirements_college as C  # noqa: E402
import _program_requirements_hand_filed as HF  # noqa: E402
import _program_requirements_reconcile as R  # noqa: E402
import collection_lane as LANE  # noqa: E402
import _program_requirements_score as S  # noqa: E402

FAILS, N = [], [0]


def check(ok, what):
    N[0] += 1
    print(("ok    " if ok else "FAIL  ") + what)
    if not ok:
        FAILS.append(what)


COLLEGE_DIR = os.path.join("kb", "program_requirements_college")
DAY = re.compile(r"^20\d\d-\d\d-\d\d$")
SOURCE = {   # what a verdict at each college rests on, in the words its evidence must carry
    "city_of_san_francisco": re.compile(r"\b[Pp]p?\.\d"),
    "skyline": re.compile(r"list of 111 programs|comparison of catalog years|under another title"),
    "ohlone": re.compile(r"\b[Pp]p?\.\d"),
    "mt_san_antonio": re.compile(r"list of 351 credit programs|115 noncredit pages|its own number|under another title"),
    "golden_west": re.compile(r"list of 134 programs|on its Cal-GETC page|its own number|under another title"),
    "los_angeles_southwest": re.compile(r"table of programs"),
    "glendale_community": re.compile(r"259 program headings"),
    "san_diego_of_continuing_education": re.compile(r"114 certificate headings|a Certificate of Completion \(PDF pp?\.\d"),
    "santa_barbara_city": re.compile(r"list of 231 credit programs|School of Extended Learning's"),
    "orange_coast": re.compile(r"list of 328 programs|with the state's own control number"),
    "saddleback": re.compile(r"list of (?:290 credit|41 noncredit) programs"),
    "college_of_the_desert": re.compile(r"table of 267 programs"),
    "pasadena_city": re.compile(r"list of 265 programs|under another title"),
    "san_jose_city": re.compile(r"A to Z list"),
    "college_of_the_canyons": re.compile(r"PDF pp?\.\d"),
    "shasta": re.compile(r"PDF pp?\.\d"),
    "fresno_city": re.compile(r"table of degrees and certificates, 255 rows|The catalog's table prints|under another title"),
    "butte": re.compile(r"table of programs|with the state's own control number"),
    "gavilan": re.compile(r"list of academic programs, 147 entries|The catalog's page for the department"),
    "el_camino": re.compile(r"list of 264 programs|under another title"),
    "college_of_marin": re.compile(r"List of Programs|on a page of its own|The catalog's transfer page prints|the one A\.S\. degree of its .+ page"),
    "rio_hondo": re.compile(r"A to Z list|list of (?:39 )?noncredit programs|under its Bachelor of Science Degrees|table of programs"),
    "contra_costa": re.compile(r"department's list of degrees and certificates|53 departments"),
    "mt_san_jacinto": re.compile(r"list of 130 degrees and certificates|Continuing Education page (?:prints|names 11 noncredit certificates)"),
    "victor_valley": re.compile(r"list of 208 programs of study|with the state's own control number|its CalGETC page calls the award"),
    "college_of_san_mateo": re.compile(r"list of 155 degrees and certificates|comparison of catalog years|under another title"),
    "los_angeles_mission": re.compile(r"table of contents lists it with that number"),
    "sierra": re.compile(r"list of \d+ programs"),
    "sacramento_city": re.compile(r"list of \d+ degrees and certificates"),
    "san_joaquin_delta": re.compile(r"A to Z list of \d+ programs"),
    "santa_rosa_junior": re.compile(r"PDF pp?\.\d"),
    "napa_valley": re.compile(r"list of \d+ degrees and certificates"),
    "diablo_valley": re.compile(r"department pages link \d+ programs"),
    "cuesta": re.compile(r"Programs Index lists \d+ entries"),
    "los_angeles_pierce": re.compile(r"\(PDF pp?\.\d"),
    "west_los_angeles": re.compile(r"\(PDF pp?\.\d"),
    "los_angeles_harbor": re.compile(r"\((?:addendum )?PDF pp?\.\d"),
    "imperial_valley": re.compile(r"list of \d+ (?:associate degrees|certificates)|five lists of programs"),
    "cerritos": re.compile(r"lists? of (?:programs, )?\d+ (?:degrees and certificates|noncredit programs)"),
    "allan_hancock": re.compile(r"list of \d+ programs"),
    "riverside_city": re.compile(r"index of \d+ programs"),
    "irvine_valley": re.compile(r"list of \d+ programs"),
    "cerro_coso_community": re.compile(r"PDF pp?\.\d"),
    "santa_ana": re.compile(r"lists of its \d+ programs"),
    "laney": re.compile(r"lists of its \d+ programs"),
    "hartnell": re.compile(r"list of its \d+ programs"),
    "san_diego_city": re.compile(r"list of \d+ programs"),
    "college_of_alameda": re.compile(r"lists of \d+ programs|department's list names|list of departments"),
    "los_angeles_trade_technical": re.compile(r"table of programs"),
    "palomar": re.compile(r"list of \d+ credit programs"),
    "copper_mountain": re.compile(r"PDF pp?\.\d"),
    "grossmont": re.compile(r"list of \d+ programs"),
    "mendocino": re.compile(r"PDF pp?\.\d"),
    "solano_community": re.compile(r"PDF pp?\.\d"),
    "yuba": re.compile(r"PDF pp?\.\d"),
    "miracosta": re.compile(r"list of \d+ (?:credit|noncredit) programs"),
    "feather_river": re.compile(r"list of \d+ programs"),
    "east_los_angeles": re.compile(r"table of its state-approved programs \(PDF pp\.18-27, \d+ rows\)"),
    "crafton_hills": re.compile(r"site map names \d+ credit programs"),
    "college_of_the_sequoias": re.compile(r"list of \d+ degrees and certificates"),
    "cosumnes_river": re.compile(r"list of \d+ degrees and certificates \(PDF pp\.\d"),
    "long_beach_city": re.compile(r"alphabetical list of \d+ awards"),
    "mission": re.compile(r"list of \d+ awards"),
    "norco": re.compile(r"list of \d+ programs"),
    "san_diego_miramar": re.compile(r"list of \d+ programs"),
    "chaffey": re.compile(r"list of \d+ programs"),
    "coastline_community": re.compile(r"A to Z list of \d+ degrees and certificates"),
    "lake_tahoe_community": re.compile(r"department's page names"),
    "lassen": re.compile(r"PDF pp?\.\d"),
    "bakersfield": re.compile(r"menu's .+ Pathway lists '|menu lists its programs by pathway"),
    "berkeley_city": re.compile(r"list of \d+ programs"),
    "las_positas": re.compile(r"chart of degrees and certificates"),
    "lemoore": re.compile(r"list of its \d+ programs"),
    "los_angeles_valley": re.compile(r"list of programs names '[^']+' \(PDF p\.\d"),
    "los_medanos": re.compile(r"table of degrees, certificates and programs"),
    "merced": re.compile(r"two lists, its \d+ programs and its \d+ degrees and certificates"),
    "porterville": re.compile(r"list of programs names '[^']+' \(PDF p\.\d+\), and so do the lists of its two addenda"),
    "los_angeles_city": re.compile(r"PDF pp?\.\d"),
    "san_diego_mesa": re.compile(r"list of \d+ programs"),
    "west_valley": re.compile(r"\d+ program pages of the college's 2026-2027 online catalog"),
    "chabot": re.compile(r"list of \d+ degrees and certificates"),
    "moorpark": re.compile(r"list of \d+ programs"),
    "ventura": re.compile(r"list of \d+ names, programs and departments together"),
    "college_of_the_siskiyous": re.compile(r"list of \d+ degrees and certificates"),
    "taft": re.compile(r"list of \d+ degrees and certificates"),
    "coalinga": re.compile(r"list of programs names '[^']+' with the award"),
    "de_anza": re.compile(r"own page of the 2026-2027 catalog prints '[^']+' with the award"),
    "foothill": re.compile(r"list of degrees and certificates names '"),
    "madera": re.compile(r"table 'Associate Degree and Certificate Programs' names '"),
    "moreno_valley": re.compile(r"list of \d+ programs"),
    "american_river": re.compile(r"list of \d+ degrees and certificates \(PDF pp\.\d"),
    "compton": re.compile(r"table of degrees and certificates \(PDF p\.\d"),
    "reedley": re.compile(r"menus of the catalog's \d+ departments name"),
    "san_bernardino_valley": re.compile(r"program index(?:, \d+ entries,)? "),
    "santiago_canyon": re.compile(r"the state's own control number"),
    "woodland_community": re.compile(r"\(PDF pp?\.\d"),
    "college_of_the_redwoods": re.compile(r"list of \d+ programs"),
    "cuyamaca": re.compile(r"list of \d+ programs names '"),
    "modesto_junior": re.compile(r"list of \d+ programs names '"),
    "monterey_peninsula": re.compile(r"\d+ program pages of the college's 2026-2027 online catalog"),
    "antelope_valley": re.compile(r"department page names one"),
    "cabrillo": re.compile(r"pages of all \d+ departments"),
    "calbright_credit": re.compile(r"table of program options \(PDF pp\.\d"),
    "oxnard": re.compile(r"table of programs names '"),
    "palo_verde": re.compile(r"list of \d+ degrees and certificates"),
    "barstow_community": re.compile(r"\(PDF pp?\.\d"),
    "columbia": re.compile(r"list of \d+ degrees and certificates names '"),
    "folsom_lake": re.compile(r"list of degrees and certificates names"),
    "merritt": re.compile(r"list of \d+ degrees and certificates"),
}
HTTP_ONLY = {"el_camino": "http://catalog.elcamino.edu/"}      # a catalog the reader reaches at an http address (its read plans' http_hosts say why)
OWN = G.college_named_gaps()   # {(college, control number): reason} from each college's own gap file
with open(B.INVENTORY_ONLY_ROUND, encoding="utf-8") as fh:   # Sam, 2026-12-16: a probable rename stays in the count
    RENAMES = {(r["slug"], r["cn"]) for r in json.load(fh)["programs"] if r["recommendation"] == "R"}
RULED = os.path.relpath(B.INVENTORY_ONLY_ROUND, ROOT)
with open(os.path.join("kb", "reference", "area_hunt_seeds.json"), encoding="utf-8") as fh:
    _hunts = json.load(fh)
# the tracked rows, and those that have left the list
HUNTS = {r.get("id") for r in _hunts["rows"]} | {e.get("id") for e in _hunts["_row_edits"]}


def record_on_file(slug, cn):
    path = os.path.join(COLLEGE_DIR, slug, "records", "%s.json" % cn)
    if not os.path.exists(path):
        return None
    with open(path, encoding="utf-8") as fh:
        filed = json.load(fh)
    return filed if filed.get("record") else None


def totals(rows):
    count = collections.Counter
    return {"programs": len(rows), "answers": dict(sorted(count(r.get("answer") for r in rows).items(), key=str)),
            "verdicts": dict(sorted(count(r.get("verdict") for r in rows).items(), key=str)),
            "letters": dict(sorted(count(r.get("recommendation") or "none" for r in rows).items())),
            "records_filed": sum(1 for r in rows if r.get("record")),
            "held_by_ruling": sum(1 for r in rows if r.get("held")),
            "found_page_empty": sum(1 for r in rows if r.get("found_page_empty")),
            **({"earlier_read_kept": sum(1 for r in rows if r.get("kept"))} if any(r.get("kept") for r in rows) else {})}


def kept_as_said(r, filed=None):
    """An earlier read the filer does not replace, because it holds something: the program's own file is on disk, was not filed by hand,
    is not empty, and holds what the row says of it. filed stands in for the file on disk."""
    kept, path = r["kept"], "kb/program_requirements_college/%s/records/%s.json" % (r["slug"], r["cn"])
    filed = filed or record_on_file(r["slug"], r["cn"]) or {}
    program = (filed.get("record") or {}).get("program") or {}
    return (kept.get("file") == path and filed and not filed.get("hand_filed") and not HF.empty_read(filed) and kept.get("hunt_row") in HUNTS
            and kept.get("holds") == {"course_lists": len(filed["record"].get("blocks") or []), "outcomes": len(program.get("outcomes") or []),
                                      "careers": len(program.get("careers") or [])})


def problems(d):
    """Every way the round's file could stop being able to answer for its counts."""
    out, rows = [], d.get("programs") or []
    for key, n in collections.Counter((r.get("slug"), r.get("cn")) for r in rows).items():
        if n > 1:
            out.append("%s %s is named %d times" % (key + (n,)))
    for r in rows:
        who, say = "%s %s" % (r.get("slug"), r.get("cn")), out.append
        ev = r.get("evidence") or ""
        if r.get("college") not in d["colleges"] or d["colleges"][r["college"]]["slug"] != r.get("slug"):
            say("%s: its college is not one of the round's" % who)
        if len(ev) < 60 or not SOURCE.get(r.get("slug"), re.compile("$^")).search(ev):
            say("%s: no evidence that names the pages or the list read" % who)
        if not DAY.match(r.get("read_on") or ""):
            say("%s: no date" % who)
        if not r.get("reader") or "@" in r["reader"]:
            say("%s: no reader" % who)
        if r.get("catalog_year") != "2026-2027":
            say("%s: no catalog year" % who)
        if not str(r.get("url") or "").startswith(("https://", HTTP_ONLY.get(r.get("slug"), "https://"))):
            say("%s: no address" % who)
        if not set(re.findall(r"\d+", r.get("run") or "")) & {x["run"] for x in d["reads"]}:
            say("%s: no page read behind it" % who)
        conf = r.get("confidence")
        if not isinstance(conf, int) or not 0 <= conf <= 100:
            say("%s: no 0-100 confidence" % who)
        if r.get("holder"):
            say("%s: a holder would count it as listed twice; a (b) names printed_under" % who)
        answer, verdict, letter = r.get("answer"), r.get("verdict"), r.get("recommendation")
        if answer not in d["answers"]:
            say("%s: its answer is not one of a, b, c, d" % who)
        # one program, one label: what the college's own gap file or the census's own rule counts carries no letter here
        own = COUNTED.get((r.get("college"), r.get("cn")))
        if (r.get("counted_by") or {}).get("reason") != own:
            say("%s: the census counts it by %r, and counted_by says %r" % (who, own, r.get("counted_by")))
        # the letter and the flag its verdict carries
        want = (None, B.RETIRED_CAL_GETC, 0) if verdict == "RETIRED" else (None, None, None)
        if verdict == "CLOSE":
            want = ("R", B.CLOSE_MATCH, r.get("bar") if (r.get("bar") or 99) <= 40 else 40)
        elif verdict == "NOT LISTED" and not own:
            kept = letter == "R" and (r["slug"], r["cn"]) in RENAMES and RULED in ev   # and its evidence names the ruling
            unread = letter == "C" and r.get("unread") in HUNTS    # a part of the catalog was not read, and a tracked row waits on it
            want = (letter if letter in B.SET_ASIDE_LETTERS or kept or unread else "D",) + B.NOT_IN_CATALOG.get(letter, (None, None))
        if (letter, r.get("flag"), r.get("bar")) != want:
            say("%s: %s carries letter, flag and bar %r" % (who, verdict, (letter, r.get("flag"), r.get("bar"))))
        # what each answer has to name
        rec, held, kept, under = r.get("record"), r.get("held"), r.get("kept"), r.get("printed_under")
        if answer == "a":
            if verdict not in ("EXACT", "CLOSE") or sum(map(bool, (rec, held, kept))) != 1:
                say("%s: a printed program has a record on file or a ruling that holds it, or keeps an earlier read" % who)
            if kept and not kept_as_said(r):
                say("%s: the earlier read it keeps is not on file as the row says" % who)
            if rec and ((record_on_file(r["slug"], r["cn"]) or {}).get("hand_filed") or {}).get("batch") != rec["batch"]:
                say("%s: its record is not on file" % who)
            if held and not (held.get("ruling") and held.get("hunt_row")):
                say("%s: a hold names its ruling and its tracked row" % who)
        elif rec or held or kept:
            say("%s: only a printed program has a record, a hold or an earlier read it keeps" % who)
        if answer == "b":
            if not under or any(u["cn"] == r["cn"] or not record_on_file(r["slug"], u["cn"]) for u in under):
                say("%s: printed_under names no other program with a record here" % who)
        elif under:
            say("%s: only a (b) names printed_under" % who)
        if answer == "c" and verdict == "NOT LISTED" and "'%s'" % " ".join(r["title"].split()) not in ev:
            say("%s: its evidence does not name the title it looked for" % who)
        if answer == "d" and not (r.get("why") and r.get("unread") in HUNTS):
            say("%s: it does not say why the catalog could not be read, and which tracked row waits on it" % who)
        for x in r.get("pages") or []:
            if isinstance(x, dict) and not (x.get("url") and x.get("status")):
                say("%s: a page with no address or status" % who)
        if r.get("found_page_empty") and "empty page" not in ev and "is empty" not in ev:
            say("%s: found_page_empty with no word of the empty page" % who)
    want = dict(totals(rows), colleges={c: totals([r for r in rows if r.get("college") == c]) for c in d["colleges"]})
    if d.get("totals") != want:
        out.append("the totals are not the rows' own: %r" % (want,))
    return out


# ── 0. one list of rounds, and a round left out is seen ──
# What each round answered: its colleges, its answers, the printed programs an earlier round had set aside, those the
# college's own gap file or the census's listed-twice rule counts, the probable renames Sam's ruling of 2026-12-16 keeps
# in the count, its batch of records with how many are public (80 or more), and the empty earlier reads the batch replaced.
# retired_c, where a round has them: the certificates retired for Cal-GETC that an earlier round had marked C.
# ge_patterns, where a round has them: the archived IGETC and CSU-GE certificates the census already counts as patterns.
# since, where a round has one: a program whose earlier read the round kept, because it held something, and which a later
# batch gave a record with its courses; its tracked row, and the outcomes and careers that earlier read held.
# filed_before, where a round has one: a printed program whose record another batch had filed when the round was read, and that batch.
# unread, where a round has one: a program a part of the catalog leaves open (letter C), or one that could not be read (answer d).
# placed, where a round has one: a program the loader's own rule left out when the round read it. Its record was filed by the batch HELD_3, once the
# rule told a program's own section or tab from another's.
PINS = {
    "catalog_check_round_s880_2026-12-28.json": {
        "colleges": {"City College of San Francisco": 92, "Skyline College": 50}, "answers": {"a": 10, "b": 3, "c": 129},
        "freed": ["31602", "36964", "42318", "07692", "22988", "31587"], "own_gap": [("skyline", "32964")],
        "renames": [], "batch": HF.MISSING, "records": 8, "public": 4, "replaced": []},
    "catalog_check_round_s880b_2026-12-28.json": {
        "colleges": {"Mt. San Antonio College": 45, "Ohlone College": 48}, "answers": {"a": 8, "b": 15, "c": 70},
        "freed": ["18233", "36115", "36873", "36874", "43777", "43999"], "own_gap": [("ohlone", "15545")],
        "renames": ["24173", "24248", "24370", "24400", "31598"], "batch": HF.MISSING_2, "records": 8, "public": 7, "replaced": []},
    "catalog_check_round_s880c_2026-12-29.json": {
        "colleges": {"Golden West College": 41, "Los Angeles Southwest College": 41},
        "answers": {"a": 44, "b": 4, "c": 34}, "freed": [], "own_gap": [], "renames": [], "batch": HF.MISSING_3,
        "records": 44, "public": 41, "replaced": [("golden_west", "18418")]},
    "catalog_check_round_s880d_2026-12-29.json": {
        "colleges": {"Glendale Community College": 41, "San Diego College of Continuing Education": 41},
        "answers": {"a": 13, "b": 8, "c": 61}, "freed": ["35140", "39774"], "own_gap": [], "renames": [], "batch": HF.MISSING_4,
        "records": 13, "public": 13, "replaced": []},
    "catalog_check_round_s880e_2026-12-29.json": {
        "colleges": {"Santa Barbara City College": 38, "Orange Coast College": 37, "Saddleback College": 37, "College of the Desert": 36},
        "answers": {"a": 38, "b": 21, "c": 89},
        "freed": [], "own_gap": [("saddleback", cn) for cn in ("04054", "22844", "22895", "22896", "22897", "36224", "36225", "38809")],
        "renames": [], "batch": HF.MISSING_5, "records": 37, "public": 29,
        "since": {("college_of_the_desert", "36139"): ("hunt-programs-desert-agriculture-technician-read-kept-s880", 2, 6)},
        "replaced": [("college_of_the_desert", cn) for cn in ("18834", "31538", "35811", "38979", "39017", "39023", "39024")]},
    "catalog_check_round_s880f_2026-12-29.json": {
        "colleges": {"Pasadena City College": 33, "San Jose City College": 33}, "answers": {"a": 35, "b": 8, "c": 23},
        "freed": ["08855", "10834", "11679", "13661", "13664", "13667", "14892", "14893", "14895", "22228", "22233", "22234"],
        "own_gap": [], "ge_patterns": ["33361", "33362"],
        "renames": ["03163", "22652", "33408", "33409", "33559", "33696", "41034"], "batch": HF.MISSING_6, "records": 35, "public": 24,
        "replaced": []},
    "catalog_check_round_s880g_2026-12-29.json": {
        "colleges": {"College of the Canyons": 30, "Shasta College": 29}, "answers": {"a": 41, "b": 2, "c": 16},
        "freed": ["30837", "31356", "45336", "45882", "18083", "18088", "18089", "18096", "18097", "18157", "18158", "18160"],
        "own_gap": [("shasta", "18153")], "renames": [], "batch": HF.MISSING_7, "records": 41, "public": 35, "replaced": []},
    "catalog_check_round_s880h_2026-12-29.json": {
        "colleges": {"Fresno City College": 28, "Butte College": 26, "Gavilan College": 26, "El Camino College": 27},
        "answers": {"a": 56, "b": 7, "c": 44}, "freed": ["18925", "18927", "18931", "18933", "19775", "19879", "30306", "32354"],
        "own_gap": [], "renames": ["15253", "15255"], "batch": HF.MISSING_8, "records": 56, "public": 35, "replaced": [("gavilan", "21290")]},
    "catalog_check_round_s880i_2026-12-29.json": {
        "colleges": {"College of Marin": 26, "Rio Hondo College": 26, "Contra Costa College": 25}, "answers": {"a": 31, "b": 7, "c": 39},
        "freed": ["03382", "19787"], "own_gap": [], "retired_c": ["44296", "44299", "35257", "38492"], "renames": [], "batch": HF.MISSING_9, "records": 31, "public": 30, "replaced": []},
    "catalog_check_round_s880j_2026-12-29.json": {
        "colleges": {"Mt. San Jacinto College": 25, "Victor Valley College": 23, "College of San Mateo": 23, "Los Angeles Mission College": 23},
        "answers": {"a": 61, "b": 1, "c": 32}, "freed": ["05793"], "own_gap": [], "renames": [], "batch": HF.MISSING_10,
        "records": 61, "public": 56, "replaced": []},
    "catalog_check_round_s880k_2026-12-29.json": {
        "colleges": {"Sierra College": 23, "Sacramento City College": 22, "San Joaquin Delta College": 22}, "answers": {"a": 41, "b": 7, "c": 19},
        "freed": ["04288", "10897"], "own_gap": [], "renames": [], "batch": HF.MISSING_11, "records": 41, "public": 36,
        "replaced": [("sierra", "21524"), ("sierra", "21526")]},
    "catalog_check_round_s880l_2026-12-29.json": {
        "colleges": {"Santa Rosa Junior College": 25, "Napa Valley College": 19, "Diablo Valley College": 19, "Cuesta College": 18},
        "answers": {"a": 14, "b": 3, "c": 64}, "freed": ["13898", "35878", "36080"],
        "own_gap": [("napa_valley", cn) for cn in ("19126", "31158", "36528")], "retired_c": ["37015"], "renames": [], "batch": HF.MISSING_12,
        "records": 14, "public": 8, "replaced": [("santa_rosa_junior", "37016")]},
    "catalog_check_round_s880m_2026-12-29.json": {
        "colleges": {"Los Angeles Pierce College": 21, "West Los Angeles College": 17, "Los Angeles Harbor College": 14, "Imperial Valley College": 18},
        "answers": {"a": 43, "b": 2, "c": 25}, "freed": [], "own_gap": [], "renames": [], "batch": HF.MISSING_13, "records": 43, "public": 38,
        "replaced": [("los_angeles_pierce", "45035")]},
    "catalog_check_round_s880q_2026-12-29.json": {
        "colleges": {"Cerritos College": 16, "Allan Hancock College": 16, "Riverside City College": 15, "Irvine Valley College": 15},
        "answers": {"a": 36, "b": 4, "c": 22}, "freed": ["10151"], "own_gap": [], "renames": [], "batch": HF.MISSING_15,
        "records": 36, "public": 28, "replaced": [("allan_hancock", "42208"), ("allan_hancock", "42210")]},
    "catalog_check_round_s880p_2026-12-29.json": {
        "colleges": {"Cerro Coso Community College": 18, "Santa Ana College": 17, "Laney College": 17, "Hartnell College": 16},
        "answers": {"a": 23, "b": 2, "c": 43}, "freed": [], "own_gap": [], "renames": [], "batch": HF.MISSING_14, "records": 22,
        "public": 18, "placed": [("hartnell", "31590")], "replaced": []},
    "catalog_check_round_s880r_2026-12-29.json": {
        "colleges": {"San Diego City College": 14, "College of Alameda": 14, "Los Angeles Trade Technical College": 12, "Palomar College": 11},
        "answers": {"a": 20, "b": 3, "c": 28}, "freed": [], "own_gap": [], "retired_c": ["36134"], "renames": [], "batch": HF.MISSING_16,
        "records": 20, "public": 11, "replaced": []},
    "catalog_check_round_s880s_2026-12-30.json": {
        "colleges": {"Copper Mountain College": 11, "Grossmont College": 11, "Mendocino College": 11, "Solano Community College": 10,
                     "Yuba College": 10},
        "answers": {"a": 37, "b": 7, "c": 9}, "freed": ["08772", "08774", "08786", "14778", "21403", "10592", "18535"],
        "own_gap": [("copper_mountain", "33162")], "renames": ["12336", "21391"], "batch": HF.MISSING_17, "records": 37, "public": 26,
        "replaced": []},
    "catalog_check_round_s880t_2026-12-30.json": {
        "colleges": {"MiraCosta College": 10, "Feather River College": 10, "East Los Angeles College": 10, "Crafton Hills College": 10,
                     "College of the Sequoias": 10},
        "answers": {"a": 17, "c": 33}, "freed": [], "own_gap": [], "renames": ["17363"], "batch": HF.MISSING_18, "records": 15, "public": 11,
        "placed": [("miracosta", "15183")], "replaced": [("miracosta", "36144"), ("miracosta", "36171")]},
    "catalog_check_round_s880u_2026-12-30.json": {
        "colleges": {"Cosumnes River College": 9, "Long Beach City College": 9, "Mission College": 9, "Norco College": 9,
                     "San Diego Miramar College": 9},
        "answers": {"a": 28, "c": 17}, "freed": [], "own_gap": [], "renames": [], "batch": HF.MISSING_19, "records": 27, "public": 24,
        "filed_before": {("long_beach_city", "11314"): "reread_20261230_wrong_page_2"}, "replaced": []},
    "catalog_check_round_s880v_2026-12-30.json": {
        "colleges": {"Chaffey College": 10, "Coastline Community College": 7, "Lake Tahoe Community College": 8, "Lassen College": 8,
                     "Bakersfield College": 7, "Berkeley City College": 7},
        "answers": {"a": 16, "b": 2, "c": 29}, "freed": ["09247"], "own_gap": [("berkeley_city", "19976")],
        "retired_c": ["40529", "40530", "40531"], "renames": [], "batch": HF.MISSING_20, "records": 16, "public": 10, "replaced": []},
    "catalog_check_round_s880w_2026-12-30.json": {
        "colleges": {"Las Positas College": 7, "Lemoore College": 7, "Los Angeles Valley College": 7, "Los Medanos College": 7,
                     "Merced College": 7, "Porterville College": 7},
        "answers": {"a": 21, "b": 4, "c": 17}, "freed": [], "own_gap": [("merced", "40858")], "renames": [], "batch": HF.MISSING_21,
        "records": 21, "public": 20, "replaced": []},
    "catalog_check_round_s880x_2026-12-30.json": {
        "colleges": {"Los Angeles City College": 6, "San Diego Mesa College": 6, "West Valley College": 6, "Chabot College": 5,
                     "Moorpark College": 5, "Ventura College": 5, "College of the Siskiyous": 5, "Taft College": 5},
        "answers": {"a": 23, "c": 19, "d": 1}, "freed": ["37831", "41927", "41990", "45741"], "own_gap": [("taft", "38661")],
        "unread": ["45363", "46197", "46319"], "renames": [], "batch": HF.MISSING_22, "records": 23, "public": 20, "replaced": []},
    "catalog_check_round_s880y_2026-12-30.json": {
        "colleges": {"Coalinga College": 5, "De Anza College": 5, "Foothill College": 5, "Madera College": 5, "Moreno Valley College": 5,
                     "American River College": 4, "Compton College": 4, "Reedley College": 4},
        "answers": {"a": 29, "b": 1, "c": 7}, "freed": ["06104", "11042", "31970", "34003", "16714", "37970", "38172", "38175"],
        "own_gap": [], "renames": [], "batch": HF.MISSING_23,
        "records": 29, "public": 26, "replaced": []},
    "catalog_check_round_s880z_2026-12-31.json": {
        "colleges": {"San Bernardino Valley College": 4, "Santiago Canyon College": 4, "Woodland Community College": 4, "College of the Redwoods": 3,
                     "Cuyamaca College": 3, "Modesto Junior College": 3, "Monterey Peninsula College": 3, "Antelope Valley College": 2,
                     "Cabrillo College": 2, "Calbright College Credit": 2, "Oxnard College": 2, "Palo Verde College": 2,
                     "Barstow Community College": 1, "Columbia College": 1, "Folsom Lake College": 1, "Merritt College": 1},
        "answers": {"a": 14, "c": 22, "d": 2}, "freed": ["24467"], "own_gap": [("antelope_valley", "35818")], "unread": ["39294", "45371"],
        "renames": [], "batch": HF.MISSING_24, "records": 14, "public": 14, "replaced": []},
}
FOLDER = os.path.join("kb", "reference", "programs")
on_disk = sorted(os.path.basename(p) for p in glob.glob(os.path.join(FOLDER, "catalog_check_round_*.json")))
listed = [os.path.basename(p) for p in B.MISSING_RECORDS_ROUNDS]
check(on_disk == sorted(listed) == sorted(PINS),
      "each round's file is in the one list its readers take, MISSING_RECORDS_ROUNDS: %r" % (sorted(set(on_disk) ^ set(listed)),))
check(B.NOT_IN_CATALOG_ROUNDS[:len(listed)] == B.MISSING_RECORDS_ROUNDS
      and set(B.NOT_IN_CATALOG_ROUNDS) >= {B.INVENTORY_ONLY_ROUND, B.CALBRIGHT_ROUND, B.NOT_IN_CATALOG_ROUND,
                                           B.CATALOG_CHECK_ROUND, B.ITEM1_ROUND_B},
      "these rounds are read before every earlier one")
ROUNDS = {}
for path in B.MISSING_RECORDS_ROUNDS:
    with open(path, encoding="utf-8") as fh:
        ROUNDS[os.path.basename(path)] = json.load(fh)
twice = [k for k, n in collections.Counter((r["slug"], r["cn"]) for d in ROUNDS.values() for r in d["programs"]).items() if n > 1]
check(not twice, "no program is in two of these rounds: %r" % twice[:5])
COLS = {s: G.read_college_dir(os.path.join(COLLEGE_DIR, s)) for s in {r["slug"] for d in ROUNDS.values() for r in d["programs"]}}
# and the second listing of a title and award whose other listing has the course list (named_gap). A program with a record on file is one to
# load, and the census gives it no such label: De Anza's catalog prints its certificate of 49 units (23075) and its certificate of 18 (30956),
# both Automotive Chassis Technology, each on a page of its own.
COUNTED = dict(OWN)
COUNTED.update({(r["college"], r["cn"]): "listed_twice" for d in ROUNDS.values() for r in d["programs"]
                if not r.get("record") and (G.named_gap(COLS[r["slug"]], r["cn"], "no_closed_list", r["title"]) or ("",))[0] == "listed_twice"})
everywhere = B.not_in_catalog_round()
for path in B.MISSING_RECORDS_ROUNDS:
    name, rest = os.path.basename(path), tuple(p for p in B.MISSING_RECORDS_ROUNDS if p != path)
    P = {(r["slug"], r["cn"]): r for r in ROUNDS[name]["programs"]}
    letters = B.not_in_catalog_round(tuple(p for p in B.NOT_IN_CATALOG_ROUNDS if p != path))
    verdicts = B.catalog_checks(missing=rest)
    check([k for k, r in P.items() if (letters.get(k) or {}).get("recommendation") != r["recommendation"]]
          and [k for k, r in P.items() if r["verdict"] in ("EXACT", "CLOSE", "RETIRED")
               and (verdicts.get(k) or {}).get("verdict") != r["verdict"]],
          "%s: left out of the list, its letters and its verdicts are missed" % name)

import _build_roep_display as SHOW  # noqa: E402
WORK = {k: (path, filed) for k, path, filed, _ in SHOW.college_records(set())}


def one_round(name, pin):
    """Every guard on one round: the file, the bar, the census and the batch (WHAT GOES RED HERE, 1, 2, 3 and 5)."""
    D = ROUNDS[name]
    P = {(r["slug"], r["cn"]): r for r in D["programs"]}
    size = sum(pin["colleges"].values())
    print("\n%s" % name)

    # ── 1. the file, and that each guard can fail ──
    bad = problems(D)
    check(not bad, "every verdict keeps its evidence, date, reader, year, page and run: %r" % bad[:3])
    check(len(P) == len(D["programs"]) == size and D["totals"]["answers"] == pin["answers"]
          and {c: v["programs"] for c, v in D["totals"]["colleges"].items()} == pin["colleges"],
          "%d programs, each once: %r; %r" % (size, pin["colleges"], pin["answers"]))
    check(all(C.slug_of(r["college"]) == r["slug"] for r in D["programs"]), "each college's slug is the harvest's own")

    def spoiled(what, says, change):
        """The guard answers a spoiled copy with the sentence that names what was lost, not with any other complaint."""
        copy_ = copy.deepcopy(D)
        change(copy_["programs"])
        check(any(says in x for x in problems(copy_)), "red on %s" % what)

    def pick(rows, **want):
        """The first row whose fields hold what is asked; True asks for any value."""
        return next(r for r in rows if all(r.get(k) and (v is True or r[k] == v) for k, v in want.items()))

    LETTER_D = dict(recommendation="D", flag=B.NOT_IN_CATALOG["D"][0], bar=B.NOT_IN_CATALOG["D"][1])
    for field, says in (("evidence", "no evidence"), ("read_on", "no date"), ("reader", "no reader"), ("run", "no page read"),
                        ("catalog_year", "no catalog year"), ("url", "no address"), ("confidence", "no 0-100 confidence")):
        spoiled("a verdict that loses its %s" % field, says, lambda rows, f=field: pick(rows, answer="c").pop(f))
    spoiled("evidence that names no page", "no evidence", lambda rows: rows[0].update(evidence="It is not printed there. " * 4))
    spoiled("evidence for another title", "does not name the title",
            lambda rows: pick(rows, answer="c", verdict="NOT LISTED").update(title="Another Program"))
    spoiled("a program named twice", "is named 2 times", lambda rows: rows.append(dict(rows[0])))
    spoiled("a program that drops out of the counts", "not the rows' own", lambda rows: rows.pop())
    if pin["answers"].get("b"):
        spoiled("a (b) whose other number holds no record", "names no other program",
                lambda rows: pick(rows, answer="b")["printed_under"][0].update(cn="99999"))
    for field, counted in (("record", "records_filed"), ("held", "held_by_ruling"), ("kept", "earlier_read_kept")):
        if D["totals"].get(counted):
            spoiled("a printed program that loses its %s" % field, "a record on file or a ruling",
                    lambda rows, f=field: pick(rows, **{f: True}).pop(f))
    if pin.get("unread"):
        if D["totals"]["letters"].get("C"):
            spoiled("a program marked C with no tracked row that waits on the unread part", "NOT LISTED carries letter",
                    lambda rows: pick(rows, answer="c", recommendation="C").pop("unread"))
        for field in ("why", "unread"):
            spoiled("a program that could not be read and loses its %s" % field, "does not say why the catalog could not be read",
                    lambda rows, f=field: pick(rows, answer="d").pop(f))
    if D["totals"].get("earlier_read_kept"):
        for what, change in (("no outcomes", {"outcomes": 0}), ("a course list", {"course_lists": 1})):
            spoiled("a kept earlier read said to hold %s" % what, "not on file as the row says",
                    lambda rows, c=change: pick(rows, kept=True)["kept"]["holds"].update(c))
        spoiled("a kept earlier read with no tracked row", "not on file as the row says",
                lambda rows: pick(rows, kept=True)["kept"].update(hunt_row="hunt-of-no-one"))
    # A record of another batch than the round's own is one the pins name, with its batch: it was on file when the round was read (filed_before), it
    # took the place of an earlier read the round had kept (since), or the loader's own rule had left it out (placed, HELD_3). For the second kind
    # that batch's manifest says what it replaced; the row as it was answers for the earlier read alone, and is red against the file on disk now.
    elsewhere = {k: r["record"] for k, r in P.items() if r.get("record") and r["record"]["batch"] != pin["batch"]}
    batches = {**pin.get("filed_before", {}), **{k: READ_AGAIN.BATCH for k in pin.get("since", {})}, **{k: HF.HELD_3 for k in pin.get("placed", [])}}
    check({k: rec["batch"] for k, rec in elsewhere.items()} == batches
          and all(rec["confidence"] == record_on_file(*k)["hand_filed"]["confidence"] for k, rec in elsewhere.items()),
          "%d of the records are of another batch: on file when the round was read, filed over an earlier read it had kept, or let in later by the "
          "loader's own rule: %r" % (len(elsewhere), sorted(elsewhere)))
    for (slug, cn), (hunt, outcomes, careers) in pin.get("since", {}).items():
        was = READ_AGAIN.replaced(slug, cn)
        holds = {"course_lists": 0, "outcomes": outcomes, "careers": careers}
        before = {"slug": slug, "cn": cn, "kept": {"file": was["path"], "holds": holds, "hunt_row": hunt}}
        read_then = {"record": {"program": {"outcomes": was["outcomes"], "careers": was["careers"]}, "blocks": []}}
        check(was["courses"] == 0 and kept_as_said(before, read_then) and not any(kept_as_said(dict(before, kept={**before["kept"], **x}), read_then) for x in (
                  {"holds": {**holds, "outcomes": 0}}, {"holds": {**holds, "course_lists": 1}}, {"hunt_row": "hunt-of-no-one"})),
              "%s %s: the read it kept held %d outcomes, %d careers and no course list, and a row that said otherwise was red" % (slug, cn, outcomes, careers))
        spoiled("a program said to keep the read that a later record replaced", "not on file as the row says",
                lambda rows, c=cn, k=before["kept"]: pick(rows, cn=c).update(record=None, kept=k))
    spoiled("a printed program called not in the catalog", "EXACT carries letter",
            lambda rows: pick(rows, verdict="EXACT").update(LETTER_D))
    if pin["own_gap"]:
        spoiled("a second label on a program the census already counts", "%s carries letter" % pick(D["programs"], counted_by=True)["verdict"],
                lambda rows: pick(rows, counted_by=True).update(LETTER_D))
    LETTER_R = dict(recommendation="R", flag=B.NOT_IN_CATALOG["R"][0], bar=B.NOT_IN_CATALOG["R"][1])
    spoiled("a program called a probable rename without the ruling", "NOT LISTED carries letter",
            lambda rows: pick(rows, answer="c", recommendation="D").update(LETTER_R))

    # ── 2. the bar reads it before every earlier round ──
    at = [os.path.basename(p) for p in B.NOT_IN_CATALOG_ROUNDS].index(name)
    nic = B.not_in_catalog_round(B.NOT_IN_CATALOG_ROUNDS[at:])   # a newer round may precede
    checks_ = B.catalog_checks(missing=B.MISSING_RECORDS_ROUNDS[at:])
    older = B.not_in_catalog_round(B.NOT_IN_CATALOG_ROUNDS[at + 1:], prints=None)
    # A retired certificate carries no letter here. Where an earlier round had marked it C (not in the current catalog, to
    # verify), that stays true and stays on its college's page (retired_c, by number).
    retired = [k for k, r in P.items() if r["verdict"] == "RETIRED" and (nic.get(k) or {}).get("recommendation") == "C"]
    check([k[1] for k in retired] == pin.get("retired_c", []), "a retired certificate keeps an earlier letter C: %r" % [k[1] for k in retired])
    check(all((nic.get(k) or {}).get("recommendation") == r["recommendation"] for k, r in P.items() if k not in retired),
          "each other program carries this round's letter, or none, over every earlier round's")
    printed = [k for k, r in P.items() if r["answer"] == "a"]
    freed = [k[1] for k in printed if (older.get(k) or {}).get("recommendation") in B.SET_ASIDE_LETTERS]
    check(all((nic.get(k) or {}).get("recommendation") not in B.SET_ASIDE_LETTERS for k in printed) and freed == pin["freed"],
          "no printed program is set aside, and %d of the %d were until this read" % (len(freed), len(printed)))
    check(all((checks_.get(k) or {}).get("verdict") == (r["verdict"] if r["verdict"] not in ("NOT LISTED", "NOT READ") else None)
              and (checks_.get(k) or {}).get("round") != "item1" for k, r in P.items()),
          "an earlier candidate page gives way to this read, and leaves with a program the catalog does not list")
    check(all(bool((nic.get(k) or {}).get("found_page_empty")) == bool(r.get("found_page_empty"))
              for k, r in P.items() if r["recommendation"]), "the empty pages reach the census with their letter")

    # ── 3. the census counts each once ──
    cols = {s: COLS[s] for s in {r["slug"] for r in D["programs"]}}
    universe = [{"college": r["college"], "control_number": r["cn"], "title": r["title"]} for r in D["programs"]]

    def census(records):
        c = G.census(universe, cols, records, {}, parked={}, college_named=OWN, not_in_catalog=nic)
        seen = collections.defaultdict(list)
        for where, members in (("gap", c["programs"]), ("collected", c["collected_with_gaps"]["members"]),
                               ("set aside", c["set_aside"]["members"])):
            for m in members:
                seen[(C.slug_of(m["college"]), m["control_number"])].append((where, m))
        return c, seen

    c0, seen = census({})
    check(set(seen) == set(P) and all(len(v) == 1 for v in seen.values()) and c0["universe"] == size
          and c0["gap"] + c0["collected_with_gaps"]["programs"] + c0["set_aside"]["programs"] == size and not c0["passing"],
          "the census lands each of the %d in one place, once" % size)
    check(c0["catalog_check"]["missing_records_sources"] == [os.path.relpath(p, ROOT) for p in B.MISSING_RECORDS_ROUNDS]
          and set(c0["catalog_check"]["missing_records_sources"]) <= set(c0["not_in_catalog_round"]["sources"]),
          "the census names every one of these rounds as its source")
    place = {k: v[0][0] for k, v in seen.items() if v}
    member = {k: v[0][1] for k, v in seen.items() if v}
    # an archived IGETC or CSU-GE pattern keeps its letter for the pages; the census's own rule for patterns counts it
    patterns = [k for k, r in P.items() if r["recommendation"] in B.SET_ASIDE_LETTERS and place[k] != "set aside"]
    check([k[1] for k in patterns] == pin.get("ge_patterns", [])
          and all(member[k].get("named_gap") == "ge_pattern_certificate" for k in patterns)
          and [k for k in P if member[k].get("college_named") or member[k].get("named_gap") == "listed_twice"]
          == [k for k, r in P.items() if r.get("counted_by")] == pin["own_gap"],
          "a program not in the current catalog is set aside; one its college's own gap file or the listed-twice rule names is "
          "counted there: %r" % pin["own_gap"])
    check([k[1] for k, r in P.items() if r["verdict"] == "NOT LISTED" and r["recommendation"] == "R"] == pin["renames"]
          and all(place[k] == "gap" for k in P if k[1] in pin["renames"]),
          "a probable rename Sam's ruling keeps stays in the count: %r" % pin["renames"])
    unread = [k for k, r in P.items() if r["recommendation"] == "C" or r["answer"] == "d"]
    check([k[1] for k in unread] == pin.get("unread", []) and not [k for k in unread if place[k] == "set aside"],
          "a program a part of the catalog leaves open, or one that could not be read, is not set aside: %r" % [k[1] for k in unread])
    # a record that places none of the courses the state lists says so in a flag, and the census names the gap by that
    apart = {k for k in printed if P[k].get("record") and "places_none_of_list" in record_on_file(*k)["hand_filed"]["flags"]}
    # A program its college's own gap file names is counted there, printed or not, and no longer as one to load. MiraCosta's Child Development Teacher
    # was the last printed one to stand in such a file; a later one shows here.
    named = [k for k in printed if P[k].get("counted_by")]
    check(not named, "no printed program is counted by its college's own gap file or as a second listing: %r" % named)
    check(all(place[k] == "gap" and (member[k]["cause"] == "not_loaded") == bool(P[k].get("record") and k not in apart)
              and (member[k]["cause"] == "places_none") == bool(P[k].get("kept") or k in apart) for k in printed),
          "a printed program waits in the gap: %d to load (%d with none of the state's courses), %d held by a ruling or by the loader's own rule, %d whose earlier file places no course"
          % (D["totals"]["records_filed"], len(apart), D["totals"]["held_by_ruling"], D["totals"].get("earlier_read_kept", 0)))
    # The census gives no label of its own to a program of a college the collection lane holds (kb/collection_lane.py), so a retired
    # certificate there waits in the gap until the college leaves that list.
    waits = {k for k, r in P.items() if r["verdict"] == "RETIRED" and LANE.held(r["college"])}
    check(all(place[k] == "gap" and not member[k].get("flags") if k in waits else
              place[k] == "collected" and member[k]["bar"] == 0 and B.RETIRED_CAL_GETC in member[k]["flags"]
              for k, r in P.items() if r["verdict"] == "RETIRED"),
          "a certificate retired for Cal-GETC scores 0 and says so%s"
          % ("; at a college the collection lane holds it waits in the gap: %r" % sorted(waits) if waits else ""))
    check(not [k for k in P if member[k].get("named_gap") == G.NCL_PAGE_FOUND],
          "no empty page is counted as a page that prints the program (%d answer with no course)"
          % D["totals"]["found_page_empty"])

    # ── 5. the batch posts ──
    posted = batch_posts({k: r for k, r in P.items() if r.get("record") and k not in elsewhere}, pin)
    c1, after = census({k[1]: {"checks": v} for k, v in posted.items()})
    check(c1["gap"] == c0["gap"] - len(posted) and not [k for k in posted if [w for w, _ in after.get(k) or [] if w != "collected"]],
          "once loaded, the %d leave the gap and nothing else moves" % len(posted))


def batch_posts(P, pin):
    """Every guard on one batch (5): P holds the verdicts that name its records. The answer is what each row carries once it is posted."""
    path = HF.manifest_path(pin["batch"])
    with open(path, encoding="utf-8") as fh:
        M = json.load(fh)
    batch = {(s, r["control_number"]): r for s, c in M["colleges"].items() for r in c["records"]}
    check(not HF.check(path) and set(batch) == set(P) and len(batch) == M["records"] == pin["records"],
          "the batch is the %d printed programs, and every record matches its manifest" % pin["records"])
    check(all(P[k]["record"]["confidence"] == r["confidence"] for k, r in batch.items())
          and all(r["public"] == (r["confidence"] >= HF.PUBLIC_AT) for r in batch.values())
          and M["public"] == sum(1 for r in batch.values() if r["public"]) == pin["public"],
          "each verdict names its record's confidence; %d are public, at %d or more" % (pin["public"], HF.PUBLIC_AT))
    check(all("-f step=load" in c["load"] and c["load"].endswith("-f only=" + ",".join(r["control_number"] for r in c["records"]))
              for c in M["colleges"].values()) and "'%s'" % pin["batch"] in M["rollback"],
          "the manifest names each college's load line and the one line that undoes the batch")
    gone = M.get("replaced") or []
    check([(r["slug"], r["control_number"]) for r in gone] == pin["replaced"] and all(
              r["before"]["control_number"] == r["control_number"]
              and (HF.empty_read(r["before"]) or HF.nothing_lost(r["before"], record_on_file(r["slug"], r["control_number"])))
              and hashlib.sha256((json.dumps(r["before"], ensure_ascii=False, indent=1) + "\n").encode("utf-8")).hexdigest() == r["kept_sha256"] and "model" not in r["before"]
              and record_on_file(r["slug"], r["control_number"])["hand_filed"]["replaces"]["before_sha256"] == r["before_sha256"] for r in gone),
          "each earlier file the batch replaced held no course, outcome or career, or no course and nothing the new record leaves out, and the "
          "manifest keeps it whole: written out again it is the file as it was: %r" % pin["replaced"])
    held = [(r["before"], record_on_file(r["slug"], r["control_number"])) for r in gone if not HF.empty_read(r["before"])]
    less, other = copy.deepcopy(held), copy.deepcopy(held)
    for (_, now), (was, _) in zip(less, other):
        now["record"]["program"]["outcomes"].pop(0)
        was["record"]["blocks"] = [{"name": "Required Courses", "courses": []}]
    check(not [1 for was, now in less + other if HF.nothing_lost(was, now)],
          "an earlier file with a course list, or one whose outcome the new record leaves out, would have been refused (%d files tried)" % len(held))
    posted = {}
    for slug, col in M["colleges"].items():
        rows, skipped = C.load_rows(col["college"])
        ours = [x for x in rows if (slug, x["control_number"]) in batch]
        check(sorted(x["control_number"] for x in ours) == sorted(r["control_number"] for r in col["records"])
              and not [s for s in skipped if (slug, s["control_number"]) in batch],
              "%s: each record of the batch posts once, none skipped" % slug)
        posted.update({(slug, x["control_number"]): x["checks"] for x in ours})
    check(all(posted[k]["hand_filed"] == {"batch": pin["batch"], "confidence": r["confidence"], "public": r["public"]}
              for k, r in batch.items()),
          "the batch, the confidence and the public mark go with each row, so one filter undoes it")
    codes = {k: [f["code"] for f in v[B.FLAGS]] for k, v in posted.items()}
    check(all((B.CLOSE_MATCH in codes[k]) == (P[k]["verdict"] == "CLOSE") and B.ITEM1_UNCERTAIN not in codes[k] for k in batch),
          "a match under a new title posts flagged close match, verify; a program read under its own title posts without doubt")
    bars = {k: SHOW.bar_of_filed(*WORK["%s_%s" % k]) for k in batch if "%s_%s" % k in WORK}
    check(set(bars) == set(batch) and all(bars[k][B.BAR]["value"] == r["confidence"] for k, r in batch.items())
          and all((B.READER_LOW in [f["code"] for f in bars[k][B.FLAGS]]) != r["public"] for k, r in batch.items()),
          "all %d show with their reader's confidence, the %d under %d flagged"
          % (len(batch), len(batch) - pin["public"], HF.PUBLIC_AT))
    return posted


for name in listed:
    one_round(name, PINS[name])

# ── 5, the programs the loader's own rules had left out ──
# Two waited in held_for_person/ and are the batch HELD_3 (placed, above). The third keeps its earlier read, which holds its courses, so no batch
# takes its place and it loads on a line of its own.
print("\n%s" % HF.HELD_3)
ALL = {(r["slug"], r["cn"]): r for d in ROUNDS.values() for r in d["programs"]}
placed, kept = [k for pin in PINS.values() for k in pin.get("placed", [])], ("miracosta", "22006")
posted = batch_posts({k: ALL[k] for k in placed}, {"batch": HF.HELD_3, "records": 2, "public": 1, "replaced": [("miracosta", "15183")]})
check(not [k for k in placed if os.path.exists(os.path.join(COLLEGE_DIR, k[0], "held_for_person", "%s.json" % k[1]))],
      "a record that is filed no longer waits in held_for_person/ too")
rows, skipped = C.load_rows(ALL[kept]["college"])
posted.update({kept: x["checks"] for x in rows if x["control_number"] == kept[1]})
check([x["control_number"] for x in rows].count(kept[1]) == 1 and not [s for s in skipped if s["control_number"] == kept[1]]
      and "hand_filed" not in posted[kept], "MiraCosta's 22006 posts once, from the file an earlier read made, and carries no batch")
universe = [{"college": ALL[k]["college"], "control_number": k[1], "title": ALL[k]["title"]} for k in posted]
gaps = [G.census(universe, {k[0]: COLS[k[0]] for k in posted}, live, {}, parked={}, college_named=OWN, not_in_catalog=everywhere)["gap"]
        for live in ({}, {k[1]: {"checks": v} for k, v in posted.items()})]
check(gaps == [3, 0], "with no live record the three stand in the gap, and once loaded they leave it: %r" % gaps)

# ── 3 and 4, statewide ──
print("\nstatewide")
two = [k for k in ((C.slug_of(c), cn) for c, cn in OWN) if k in everywhere]
check(OWN and not two,
      "no program a college's own gap file names is in a not-in-catalog round too (%d named): %r" % (len(OWN), two[:5]))
# One made-up program whose title lookup found a page: the letter decides only where the page was read and is empty.
page = {"control_number": "00001", "method": "no_closed_list",
        "catalog_lookup": {"result": "found", "page": {"url": "https://catalog.example.edu/old-program/"}}}
made = dict(G.read_college_dir(os.path.join(COLLEGE_DIR, "skyline")), methods={"00001": "no_closed_list"},
            sources={"00001": page}, records={}, filed={})
where = {}
for empty in (True, False):
    entry = dict(next(v for v in everywhere.values() if v["recommendation"] == "D"), found_page_empty=empty)
    c = G.census([{"college": "Skyline College", "control_number": "00001", "title": "Old Program"}], {"skyline": made},
                 {}, {}, parked={}, college_named={}, not_in_catalog={("skyline", "00001"): entry})
    where[empty] = (c["set_aside"]["programs"], c["named_gaps"][G.NCL_PAGE_FOUND]["programs"])
check(where == {True: (1, 0), False: (0, 1)},
      "a found page keeps a program out of the letters until a read finds it empty: %r" % where)
pinned = [(C.slug_of(college), str(cn)) for college, e in R.load_steps().items() if isinstance(e, dict)
          for kind in ("pdf_pages", "site_pages") for cn in e.get(kind) or {}]
wrong = [k for k in pinned if k in everywhere]
check(pinned and not wrong,
      "no pinned program is in a not-in-catalog round (%d pins); one that is belongs in %s: %r"
      % (len(pinned), os.path.relpath(B.CATALOG_PRINTS, ROOT), wrong[:5]))

# ── 6. every word of the later batches' records stands in the text the reader printed ──
WORDS = {   # the round, its printed lines, and how many courses, outcomes and careers its records hold
    "catalog_check_round_s880b_2026-12-28.json": ("missing_records_s880b_pages.json", {"courses": 585, "outcomes": 36, "careers": 3}),
    "catalog_check_round_s880c_2026-12-29.json": ("missing_records_s880c_pages.json", {"courses": 680, "outcomes": 162, "careers": 23}),
    "catalog_check_round_s880d_2026-12-29.json": ("missing_records_s880d_pages.json", {"courses": 33, "outcomes": 0, "careers": 41}),
    "catalog_check_round_s880e_2026-12-29.json": ("missing_records_s880e_pages.json", {"courses": 1430, "outcomes": 159, "careers": 53}),
}
COURSE = re.compile(r"^(or )?((?:VOC|BS) [A-Z0-9]+|[A-Z][A-Z\-]{1,4} [A-Z]?\d+[A-Z]*)(?:\t[^\t]*(?:\t(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?)?)?$")
OPENS = ("Learning Outcomes ---", "Program Learning Outcomes", "students will be prepared to:",
         "a student will be able to:", "STUDENT LEARNING OUTCOMES", "Learning Outcome(s):",
         "Upon satisfactory completion of this program students will be able to:")   # what stands before a page's outcomes, and after them
CLOSES = ("Review Student Learning Outcomes (SLOs) for this program.", "CAL-GETC AREA", "Potential Careers",
          "Potential careers students may enter upon completion are as follows:", "[Tab: REQUIREMENTS]",
          "--- a tab panel the capture leaves out: Recommended Sequence ---", "Course List", "(end)")
TOTALS = (   # the lines that print a program's figures, and the field each one is
    (re.compile(r"^Total (?:Required )?Units:?\s+([\d.\-]+)$"), "total_units"), (re.compile(r"^Major Total\t([\d.\-]+)$"), "total_units"),
    (re.compile(r"a minimum of (\d+) units of Cal-GETC requirements"), "total_units"),
    (re.compile(r"A minimum of (\d+) semester or \d+ quarter units required for Cal-GETC"), "total_units"),
    (re.compile(r"^Cal-GETC requires a minimum of (\d+) semester units across "), "total_units"),
    (re.compile(r"^GE Pattern \([^)]+\)\t([\d.\-]+)$"), "ge_units"),
    (re.compile(r"^Total : (\d+\.\d\d)$"), "total_units"), (re.compile(r"^(?:CERTIFICATE TOTAL|Required Subtotal) ?\t([\d.\-]+)$"), "total_units"),
    (re.compile(r"^DEGREE TOTAL ?\t(\d+)$"), "degree_total"), (re.compile(r"^Cal-GETC 1 ?\t(\d+)$"), "ge_units"),
    (re.compile(r"^(?:Program|Total) Major Units\t([\d.\-]+)$"), "total_units"),
    (re.compile(r"^Total Minimum Degree Units - [^\t]+\t(\d+)$"), "degree_total"),
    (re.compile(r"^OCC A[AS] General Education[^\t]*\t(\d+\.\d)$"), "ge_units"),
    (re.compile(r"^OCC A[AS] General Education[^\t]*\t[Uu]p to (\d+)$"), "ge_most"),
    (re.compile(r"^Transfer elective units needed to satisfy \d+-unit degree requirement\t(\d+\.\d)$"), "degree_elective_units"))
MAJOR_UNITS = re.compile(r"^(?:(?:Program|Total) Major Units|Required Subtotal) ?\t")       # a degree whose major has a total under its own name
FIGURE = re.compile(r"\t(\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?)$|^(?:One|Two) courses?, .*?(\d+(?:-\d+)?) semester units")   # a list's own


def flat(lines):
    """The lines as one, without the number Ohlone prints at the end of an outcome's first line."""
    return re.sub(r"\s+", " ", " ".join(re.sub(r" \d\.$", "", x) for x in lines)).strip()


def carried(text):
    """The codes of a list that prints a subject once: 'ART 101, 127; ARTH 103C' is ART 101, ART 127 and ARTH 103C."""
    subject, out = None, set()
    for word in re.findall(r"[A-Z]{2,5}(?= [A-Z]?\d)|[A-Z]?\d{3,4}[A-Z0-9]*", text):
        if word.isalpha():
            subject = word
        elif subject:
            out.add("%s %s" % (subject, word))
    return out


def ends(figure):
    """'18.5-22.5' as its two ends; '3' as the same end twice."""
    a, _, b = figure.partition("-")
    return {"min": float(a), "max": float(b or a)}


def stated(block):
    """A block's or a program's figure as its two ends, or None where the record holds none."""
    return None if block["min"] is None else {k: float(block[k]) for k in ("min", "max")}


def rows_of(block):
    return [(e["code"], e["units"], e["units_max"]) for c in block["courses"] for e in [c] + c["alternatives"]]


def printed_rows(lines, once):
    """The course rows of a list, in order. once: a pair printed as 'A or B' and again as 'B or A' is one row, the first."""
    groups, out, seen = [], [], set()
    for m in filter(None, map(COURSE.match, lines)):
        row = (m.group(2),) + tuple(float(x) if x else None for x in m.groups()[2:])
        groups = groups[:-1] + [groups[-1] + [row]] if m.group(1) and groups else groups + [[row]]
    for g in groups:
        pair = frozenset(code for code, _, _ in g)
        if not (once and len(pair) == 2 and pair in seen):
            out += g
        seen.add(pair)
    return out


def on_one_line(lines):
    """Saddleback prints a list's hours under its name, and a row's code, title and hours on three lines. Here each is one line, as the
    other colleges print it, and every other line stays as it is."""
    out, i = [], 0
    while i < len(lines):
        code, hours = re.match(r"^([A-Z]{2,5} \d+[A-Z]*)(?: \*)?$", lines[i]), re.match(r"^Hours (\d+\.\d\d)$", (lines[i + 1:] or [""])[0])
        if code and re.match(r"^\d+\.\d\d$", (lines[i + 2:] or [""])[0]):
            out.append("\t".join([code.group(1), lines[i + 1], lines[i + 2]]))
            i += 3
        elif lines[i].endswith(":") and hours:
            out.append(lines[i] + " hours\t" + hours.group(1))
            i += 2
        else:
            out.append(lines[i])
            i += 1
    return out


def by_list(rec, lines):
    """A page that prints its courses one a line: each block's opening line, then the courses under it, in order."""
    out, at, starts = [], 0, []
    for b in rec["blocks"]:
        words = [b["name"]] + b["name"].split(", ", 1)[1:]       # 'Area 1: ..., Group A: ...' opens on 'Group A: ...'
        i = next((i for i in range(at, len(lines)) if any(lines[i] in (w, "[Tab: %s]" % w) or lines[i].startswith((w + " which ", w + ":"))
                                                         for w in words)), None)
        if i is None:
            return ["no line opens the list %r" % b["name"]]
        starts.append(i)
        at = i + 1
    once = any("print twice in their area" in n for n in rec["notes"])      # the record says so of itself
    for b, i, j in zip(rec["blocks"], starts, starts[1:] + [len(lines)]):
        printed = printed_rows(lines[i + 1:j], once)
        if printed != rows_of(b):
            out.append("the courses under %r are not the record's: %r"
                       % (b["name"], sorted(set(printed) ^ set(rows_of(b)), key=str)[:4]))
        figure = stated(b["stated"])
        if figure and figure not in [ends(m.group(1) or m.group(2)) for x in lines[i:j] if not COURSE.match(x) for m in [FIGURE.search(x)] if m]:
            out.append("no line under %r prints %r" % (b["name"], figure))
    return out


CELL = re.compile(r"^(or |& )?((?:[A-Z][A-Z\-]{0,6}/)*(?:[A-Z][A-Z\-]{0,6} )?(?:NC|[A-Z])?\d+[A-Z]*(?:/(?:[A-Z]{2,6} )?[A-Z]?\d+[A-Z]*)*)$")
ENTRY = re.compile(r"^([A-Z]{2,5} NC\w+)\s+\S.* \(\d+(?:-\d+)? Units?\)$")       # a course of a noncredit page; its hours print on the next line
AREA_FIGURE = re.compile(r"\(?(\d+) semester\b")
# what a list asks for, in its own heading or the line under it
ASKED = re.compile(r"^(?:(?:Select|Choose) \w+ courses? from the following|Required Core Courses):? \((\d+(?:-\d+)?) units\)", re.I)


def spelled(cell, above):
    """The codes a table's first cell prints: 'FS/ENG 173' and 'ERTH 142/GEOG 105' are two each, and '117L' takes the subject above it."""
    out, waiting = [], []
    for part in cell.split("/"):
        subject, _, number = part.rpartition(" ")
        if number.isalpha():
            waiting.append(number)
            continue
        above = subject or above
        out += ["%s %s" % (x, number) for x in waiting + [above]]
        waiting = []
    return out


def table(lines):
    """A table's rows as [lead, [(code, low, high), ...], footnote]: lead is '', 'or' for a course that stands for the one above it, or
    '&' for one taken with it, whose units the page prints for the two together."""
    out = []
    for i, x in enumerate(lines):
        cells, entry = x.split("\t"), ENTRY.match(x)
        if entry:
            out.append(["", [(entry.group(1), float(re.match(r"Hours: (\d+) ", lines[i + 1]).group(1)), None)], None])
            continue
        m = CELL.match(cells[0].strip())
        if not m or not (m.group(1) or " " in m.group(2)):
            continue
        lead = (m.group(1) or "").strip()
        title = next(y for y in lines[i + 1:] if y.startswith("and ")) if lead == "&" else "\t".join(cells[1:]) or lines[i + 1]
        note, units = re.search(r" (\d(?:,\d)*)(?:\t|$)", title), re.match(r"^(\d+(?:\.\d+)?)(?:-(\d+(?:\.\d+)?))?$", cells[-1]) if len(cells) > 2 else None
        low, high = (float(units.group(1)), units.group(2) and float(units.group(2))) if units else (None, None)
        codes = spelled(m.group(2), out[-1][1][0][0].split()[0] if out else None)
        out.append([lead, [(codes[0], low, high)] + [(c, None, None) for c in codes[1:]], note and note.group(1)])
    return out


def by_table(rec, lines):
    """A page whose lists are tables: each block's opening line, then its rows, in order. Three things a record says of itself in a
    note are read here again: a course printed twice in a list stands once, a pair's laboratory stands in the laboratory's own list,
    and that list is the courses of the two lists before it that carry its footnote."""
    out, at, starts, notes = [], 0, [], " ".join(rec["notes"])
    for b in rec["blocks"]:
        at = next((i for i in range(at, len(lines)) if lines[i] in (b["name"], "[Tab: %s]" % b["name"])
                   or lines[i].startswith(tuple(b["name"] + x for x in (":", "\t", " \u2014 ", " - ")))), None)
        if at is None:
            return ["no line opens the list %r" % b["name"]]
        starts.append(at)
        at += 1
    once, apart, labs = "stands here once" in notes, "5C holds the laboratory" in notes, []
    for b, i, j in zip(rec["blocks"], starts, starts[1:] + [len(lines)]):
        rows, seen, want = table(lines[i + 1:j]), set(), []
        if apart and re.match(r"5[AB]", b["name"]):
            labs += [(r[1][0][0],) + ((None, None) if r[0] else r[1][0][1:]) for r in rows if "1" in (r[2] or "").split(",")]
            rows = [r for r in rows if r[0] != "&"]
        for lead, codes, _ in rows:
            if not (once and lead != "or" and {c for c, _, _ in codes} <= seen):
                want += codes
            seen |= {c for c, _, _ in codes}
        if apart and b["name"].startswith("5C"):
            want = list(dict.fromkeys(labs))
        if want != rows_of(b):
            out.append("the courses under %r are not the record's: %r" % (b["name"], sorted(set(want) ^ set(rows_of(b)), key=str)[:4]))
        figure = stated(b["stated"])
        said = [ends(m.group(1)) for x in lines[i:j] if not CELL.match(x.split("\t")[0])
                for p in (FIGURE, AREA_FIGURE, ASKED) for m in [p.search(x)] if m and m.group(1)]
        if figure and figure not in said:
            out.append("no line under %r prints %r" % (b["name"], figure))
    return out


def by_area(rec, page):
    """Ohlone's certificate: an area and its figure here, its courses in the pattern, a course's units in its own entry."""
    out, lists, at, text = [], collections.defaultdict(list), None, flat(page["lines"])
    for x in page["pattern"]:
        m = re.match(r"^(?:AREA )?(\d[A-C]?) [A-Z]{2}", x)
        at = None if x.startswith("(Optional)") else m.group(1) if m else at
        if at:
            lists[at].append(x)
    for b in rec["blocks"]:
        area = re.match(r"Area (\d[A-C]?) ", b["name"])
        if not area or {c for c, _, _ in rows_of(b)} != carried(" ".join(lists[area.group(1)])):
            out.append("the courses of %r are not the pattern's" % b["name"])
        m = re.search(re.escape(b["name"]) + r" (\d+\.\d(?:-\d+\.\d)?)(?= |$)", text)
        if not m or ends(m.group(1)) != stated(b["stated"]):
            out.append("%r and its figure do not print together" % b["name"])
        for code, low, high in rows_of(b):
            entry = page["courses"].get(code) or ["", ""]
            m = re.match(r"^Units: (\d+\.\d\d)(?:\s*[-–]\s*(\d+\.\d\d))?$", entry[-1])
            if entry[0] != code.replace(" ", "-") or not m or (float(m.group(1)), m.group(2) and float(m.group(2))) != (low, high):
                out.append("%s: its own entry does not print %r" % (code, (low, high)))
    return out


PDF_ROW = re.compile(r"^((?:[A-Z]{2,8} ){1,2}C?\d{3,4}[A-Z]*(?: CE)?)\s+(?:[-–] )?\S.*?(?:[ .]*[ .]\.[ .]*(\d+))?$")
PDF_ASKS = (   # what a list's own opening line asks for, and the count where the words and not a figure give it; else all of it
    (re.compile(r"complete (\d+) (?:additional )?units", re.I), "choose_units", None), (re.compile(r"\bone\b", re.I), "choose_courses", 1),
    (re.compile(r"^(?:Optional )?Recommended "), "recommended", None))


def opening(line):
    """A list's opening line without its dots, its colon and the word that heads the units column."""
    return re.sub(r"[\s.:]*(?:Units)?$", "", re.sub(r"\s+", " ", line))


def by_section(rec, lines):
    """A PDF catalog's section: each list's opening line and what it asks for, its rows, an OR between two that stand for each other,
    and its total."""
    out, starts, at, blocks, totals = [], [], 0, rec["blocks"], []
    for b in blocks:
        at = next((i for i in range(at, len(lines)) if opening(lines[i]) == b["name"]), None)
        if at is None:
            return ["no line opens the list %r" % b["name"]]
        starts.append(at)
        at += 1
    for n, (b, i, j) in enumerate(zip(blocks, starts, starts[1:] + [len(lines)])):
        groups, total = [], []
        for before, x in zip(lines[i:j], lines[i + 1:j]):
            m, t = PDF_ROW.match(x), re.match(r"^TOTAL UNITS[\s.]*(\d+)$", x)
            if m:
                row = (m.group(1), float(m.group(2)) if m.group(2) else None, None)
                groups = groups[:-1] + [groups[-1] + [row]] if before == "OR" else groups + [[row]]
            elif t:
                total.append(ends(t.group(1)))
            elif x != "OR":
                out.append("a line under %r the record does not hold: %r" % (b["name"], x))
        if groups != [[(e["code"], e["units"], e["units_max"]) for e in [c] + c["alternatives"]] for c in b["courses"]]:
            out.append("the courses under %r are not the record's" % b["name"])
        rule, least = next(((r, count if r != "choose_units" else int(m.group(1)))
                            for p, r, count in PDF_ASKS for m in [p.search(b["name"])] if m), ("all", None))
        if (b["rule"], b["minimum"]) != (rule, least) or stated(b["stated"]) != (ends(str(least)) if rule == "choose_units" else None):
            out.append("%r does not ask for %r" % (b["name"], (b["rule"], b["minimum"], b["stated"])))
        if any(k["rule"] != "recommended" for k in blocks[n + 1:]):     # a total before another required list is this list's own
            out += [] if total in ([], [stated(b["stated"])]) else ["the total under %r: %r" % (b["name"], total)]
        else:
            totals += total
    return out + ([] if totals == [x for x in [stated(rec["program"]["total_units"])] if x] else ["the total units %r" % totals])


PDF_NUMBER = re.compile(r"(?:\b([A-Z])[A-Za-z]*(?: (?:[A-Z][a-z]+|of))* )?\b(C?\d{3,4}[A-Z]?)\b")      # 'Art History 126, 130': A 126, then 130


def by_number(rec, lines):
    """A Cal-GETC pattern that prints a subject once and each course by its number: an area's numbers in their order, each under a
    code of the same first letter, then the courses whose own descriptions name the area. A course's units are its description's; where
    the catalog prints no description, it has none."""
    out, areas, own, at, code = [], collections.defaultdict(list), {}, None, None
    first, stop, last = (next((i for i, x in enumerate(lines) if x.startswith(w)), 0)
                         for w in ("AREA ", "(OPTIONAL)", "* Courses listed in multiple areas"))
    for x in lines[first:stop]:
        m = re.match(r"^(?:AREA )?(\d[A-C]?)(?: |$)", x)
        at = m.group(1) if m else at
        areas[at].append(x)
    for x in lines[last + 1:]:
        m, u = re.match(r"^((?:[A-Z]+ )+C?\d{3,4}[A-Z]*) ", x), re.search(r"\((\d+)\)", x)
        a = re.match(r"^Cal-GETC Area (.*)$", x)
        code = m.group(1) if m else code
        entry = own.setdefault(code, {"units": None, "areas": []})
        entry["areas"] += a.group(1).split(", ") if a else []
        entry["units"] = float(u.group(1)) if u else entry["units"]
    text = re.sub(r"[\W_]", "", " ".join(lines[:last])).lower()
    for b in rec["blocks"]:
        k, figure = re.match(r"^Area (\d[A-C]?) ", b["name"]), re.search(r"(\d+) sem", b["name"])
        k, want, codes = k and k.group(1), [], [c["code"] for c in b["courses"]]
        for letter, number in PDF_NUMBER.findall(" ".join(areas.get(k) or [])):
            want.append((letter or want[-1][0], number))
        name = re.sub(r"[\W_]", "", b["name"][5:]).lower()
        if not k or not figure or name not in text or ends(figure.group(1)) != stated(b["stated"]):
            out.append("%r and its figure do not print together" % b["name"])
        if not want or [(c[0], c.split()[-1]) for c in codes[:len(want)]] != want \
                or [c for c in codes[len(want):] if c not in own or k not in own[c]["areas"]]:
            out.append("the courses of %r are not the pattern's numbers, then those whose descriptions name the area" % b["name"])
        out += ["%s: its own description does not print %r units" % (c["code"], c["units"]) for c in b["courses"]
                if c["alternatives"] or c["units_max"] is not None or (own.get(c["code"]) or {"units": None})["units"] != c["units"]]
    return out


def numbered(lines):
    """A PDF section's outcomes: each number's line and the lines that carry it on, up to its first list."""
    at, out = next((i for i, x in enumerate(lines) if x == "Upon completion of this program, students will be able to:"), len(lines)), []
    for x in lines[at + 1:]:
        m = re.match(r"^(\d+)\. (.*)$", x)
        if x.startswith(("Required Courses", "For required courses")):
            break
        out = out + [m.group(2)] if m and int(m.group(1)) == len(out) + 1 else out[:-1] + ["%s %s" % (out[-1], x)]
    return out


def figures(p, lines):
    """The program's own figures: its courses' total and, where the page prints them, general education's and the degree's."""
    seen, major, named = collections.defaultdict(list), any(x.startswith("Major Total") for x in lines), any(map(MAJOR_UNITS.match, lines))
    for x in lines:
        for pattern, field in TOTALS:
            m = pattern.search(x)
            # beside 'Total Major Units' a 'Total Units' line is the list's above it, and by_table reads it there
            if m and not (named and x.startswith("Total Units")):
                # where the major has a total of its own, 'Total Units' is the degree's
                seen["degree_total" if major and x.startswith("Total") else field].append(ends(m.group(1)))
    want = {f: [x for x in [stated(p[f])] if x] for f in ("total_units", "degree_total", "ge_units", "degree_elective_units")}
    want["ge_most"] = [] if p["ge_units"]["max"] is None or p["ge_units"]["min"] is not None else [ends(str(p["ge_units"]["max"]))]     # 'up to 21'
    return ["the %s %r" % (f.replace("_", " "), seen[f]) for f in want if seen[f] != want[f] and (f == "total_units" or major or named)]


def career_list(lines):
    """The lines under a page's own careers heading, or None where it prints none."""
    at = next((i for i, x in enumerate(lines) if x.lower().startswith("potential careers")), None)
    return None if at is None else lines[at + 1:next(j for j in range(at, len(lines)) if lines[j].startswith("[Tab:"))]


def unread(filed, page):
    """Every heading, course, figure, outcome and career of a filed record that the printed lines do not hold, in either way."""
    rec, text, lines = filed["record"], flat(page["lines"]), page["lines"]
    p, out = rec["program"], []
    pdf, pattern = ".pdf#" in filed["source_url"] and "pattern" not in page, any(x.startswith("Cal-GETC Area ") for x in lines)
    printed = set(lines) | {" ".join(lines[:n]) for n in (2, 3, 4)}      # a PDF's heading runs over two or three lines
    out += ["the heading %r" % h for h in p["section_heading"].split(" / ") if h not in printed]
    out += [] if pdf and not pattern else figures(p, lines)
    said = " ".join(re.sub(r"\s+", " ", x) for x in p["outcomes"])
    if pdf:      # one by one, whatever spaces the PDF's text puts inside a word; 'without the stray words' is the record's own note
        stray = "(Complete18units)" if any("without the stray words" in n for n in rec["notes"]) else None
        if [re.sub(r"\s", "", x).replace(stray or "\n", "") for x in numbered(lines)] != [re.sub(r"\s", "", x) for x in p["outcomes"]]:
            out.append("the outcomes, one by one and in their printed order")
    elif p["outcomes"] and not any("%s %s %s" % (a, said, b) in text + " (end)" for a in OPENS for b in CLOSES):
        out.append("the outcomes, whole and in their printed order")
    if not p["outcomes"] and not pdf and any(a in text for a in OPENS):
        out.append("outcomes the record leaves out")
    out += ["the career %r" % c for c in p["careers"] if c not in text]
    if career_list(page["lines"]) not in (None, p["careers"]):
        out.append("the careers, whole and in their printed order")
    if "pattern" in page:
        return out + by_area(rec, page)
    if page["slug"] == "saddleback":
        return out + by_list(rec, on_one_line(lines))
    return out + (by_table if page["slug"] in TABLES else by_list if not pdf else by_number if pattern else by_section)(rec, lines)


TABLES = ("santa_barbara_city", "orange_coast", "college_of_the_desert")      # the colleges whose pages by_table reads
SPOILS = {   # what a copy loses or gains, and the records it can be tried on
    "another course code": (lambda r: r["blocks"][0]["courses"][0].update(code="ZZZ 999"), lambda r, page: True),
    "a course left out": (lambda r: r["blocks"][-1]["courses"].pop(), lambda r, page: True),
    "units no line prints": (lambda r: r["blocks"][0]["courses"][0].update(units=99.0), lambda r, page: True),
    "a total no line prints": (lambda r: r["program"]["total_units"].update(min=99, max=99), lambda r, page: True),
    "a degree total no line prints": (lambda r: r["program"]["degree_total"].update(min=99, max=99),
                                      lambda r, page: any(x.startswith(("Major Total", "Total Minimum Degree Units", "DEGREE TOTAL"))
                                                          for x in page["lines"])),
    "a general education figure no line prints": (lambda r: r["program"]["ge_units"].update(max=99),
                                                  lambda r, page: any(map(MAJOR_UNITS.match, page["lines"])) and r["program"]["ge_units"]["max"]),
    "another heading": (lambda r: r["program"].update(section_heading="Another Program"), lambda r, page: True),
    "another list name": (lambda r: r["blocks"][0].update(name="A List No Page Prints"), lambda r, page: True),
    "an outcome in other words": (lambda r: r["program"]["outcomes"].append("Learn more."), lambda r, page: True),
    "an outcome left out": (lambda r: r["program"]["outcomes"].pop(), lambda r, page: r["program"]["outcomes"]),
    "a career the page does not name": (lambda r: r["program"]["careers"].append("astronauts"), lambda r, page: True),
    "a career left out": (lambda r: r["program"]["careers"].pop(), lambda r, page: career_list(page["lines"])),
}
STATE = collections.defaultdict(dict)       # {control number: {CrsId: row}}, in the state file's own order
with gzip.open(os.path.join("kb", "reference", "coci_program_course_file.csv.gz"), "rt", encoding="utf-8-sig", newline="") as fh:
    for r in csv.DictReader(fh):
        STATE[r["ProgramControlNumber"].strip()][r["CrsId"].strip()] = {"code": r["CrsId"].strip(), "units": None}


def words(name, fixture, want):
    """Every guard on one batch's words: the lines on file, the records against them, the spoiled copies and the score."""
    print("\nthe words of %s" % PINS[name]["batch"])
    with open(os.path.join("tests", "fixtures", fixture), encoding="utf-8") as fh:
        printed = json.load(fh)["programs"]
    ours = {}
    with open(HF.manifest_path(PINS[name]["batch"]), encoding="utf-8") as fh:
        for slug, col in json.load(fh)["colleges"].items():
            ours.update({r["control_number"]: (slug, record_on_file(slug, r["control_number"])) for r in col["records"]})
    verdict, reads = {r["cn"]: r for r in ROUNDS[name]["programs"]}, {x["run"] for x in ROUNDS[name]["reads"]}
    check(set(printed) == set(ours) and all(
              printed[cn]["pages"][0]["url"] == filed["source_url"] and set(printed[cn]["run"].split(", ")) <= reads
              and set(printed[cn]["run"].split(", ")) <= set(verdict[cn]["run"].split(", "))
              and all(x in printed[cn]["pages"] for x in ({"url": y["url"], "sha256": y["sha256"]} for y in verdict[cn]["pages"]
                                                          if isinstance(y, dict)))
              for cn, (_, filed) in ours.items()),
          "each of the %d has its printed lines on file, from the page and the run its verdict names" % len(ours))
    wrong = {cn: unread(filed, printed[cn]) for cn, (_, filed) in ours.items()}
    size = collections.Counter()
    for _, filed in ours.values():
        size.update(courses=sum(len(rows_of(b)) for b in filed["record"]["blocks"]), outcomes=len(filed["record"]["program"]["outcomes"]),
                    careers=len(filed["record"]["program"]["careers"]))
    check(not any(wrong.values()) and size == want,
          "every heading, course, figure, outcome and career stands in the printed text, and nothing the lists print is lost "
          "(%d courses, %d outcomes, %d careers): %r"
          % (size["courses"], size["outcomes"], size["careers"], {k: v[:3] for k, v in wrong.items() if v}))
    for what, (change, tried) in SPOILS.items():
        kept, n = [], 0
        for cn, (_, filed) in ours.items():
            if tried(filed["record"], printed[cn]):
                copy_ = copy.deepcopy(filed)
                change(copy_["record"])
                n += 1
                kept += [] if unread(copy_, printed[cn]) else [cn]
        if n:
            check(not kept, "red on %s, in each of the %d records it can be tried on: %r" % (what, n, kept))
        TRIED[what] += n
    other = []
    for cn, (slug, filed) in ours.items():
        page = printed[cn]
        again = S.score(filed["record"], list(STATE[cn].values()), "\n".join(page["lines"] + page.get("pattern", [])), filed["award"],
                        R.prefix_aliases(filed["college"], year="2026-2027"), R.packed_codes(filed["college"]))
        other += [] if json.loads(json.dumps(again)) == filed["score"] else [cn]
    check(not other, "the scorer, run again on the printed lines, gives each record the score it was filed with: %r" % other)


TRIED = collections.Counter()
for name in sorted(WORDS):
    words(name, *WORDS[name])
check(set(TRIED) == set(SPOILS) and all(TRIED.values()), "each spoiled copy was tried on a record: %r" % dict(TRIED))

print("\n%d checks, %d failed" % (N[0], len(FAILS)))
sys.exit(1 if FAILS else 0)
