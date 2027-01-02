"""The title hunt files its finds into the subject headings record (S730; kb/_file_found_subject_titles.py), and the
Subjects build lists a college by its headings alone (kb/_build_local_subject_titles.py headings_only).

WHAT THIS GUARDS:
  (1) a find for a college with no record files one row per code, with its source, where, method, date and finder;
  (2) a heading already in the record is never replaced by a machine's find, and the find is counted as agreeing or
      differing; a person-named row replaces it (S749, (8));
  (3) a find that only repeats its code, or has no title, is not filed;
  (4) a college whose catalog was not read files nothing;
  (5) the Subjects build lists a headings-only college, and never a college with a course file twice;
  (6) `--csv` (S733): a filled leftovers row with a title and its source URL files with its own method, date and finder;
      a row with no source URL, or a `department label` row, files nothing; a college with no slug is reported;
  (7) a code's own catalog page (rule code_address) that prints the code and the title apart ("FILM - Film") files the
      title though it spells its code, with the find row's own run (S745); an index heading doing the same does not;
  (10) a class schedule's short form gives way to the catalog's heading above the code's first course (S881).
Run from repo root: `python3 tests/file_found_subject_titles_test.py`.
"""
import json
import os
import sys
import tempfile

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "kb"))
import _file_found_subject_titles as F  # noqa: E402
import _build_local_subject_titles as B  # noqa: E402

results = []


def check(name, cond, why=""):
    results.append((name, bool(cond), why))


def put(path, doc):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(doc, f)


with tempfile.TemporaryDirectory() as root:
    F.FOUND = os.path.join(root, "kb", "subject_title_hunt", "found")
    F.SUBJECTS = os.path.join(root, "kb", "hand_filed_catalogs", "subjects")
    put(os.path.join(F.FOUND, "alpha.json"), {"college": "Alpha College", "catalog_year": "2026-2027", "read_at": "2026-11-25T14:00:00Z",
        "run": "111", "titles": [
            {"code": "ACCT", "title": "ACCOUNTING", "url": "https://alpha.example/courses/", "where": "catalog", "method": "subject heading"},
            {"code": "AT", "title": "Flight Attendant", "url": "https://alpha.example/courses/", "where": "catalog", "method": "prefix legend"},
            {"code": "ART", "title": "ART", "url": "https://alpha.example/courses/"},
            {"code": "BIO", "title": "", "url": "https://alpha.example/courses/"},
            {"code": "ERTH", "title": "Anthropology", "url": "u"}, {"code": "ERTH", "title": "Geology", "url": "u"},
            {"code": "STAT", "title": "Mathematics", "url": "u", "note": "no heading of its own: its first course prints under the heading of MATH's courses"},
            {"code": "GEOG", "title": "Earth Sciences", "url": "u", "method": "department label"}]})
    r = F.file_one(os.path.join(F.FOUND, "alpha.json"), False)
    doc = json.load(open(os.path.join(F.SUBJECTS, "alpha.json")))
    rows = {x["code"]: x for x in doc["rows"]}
    a = rows.get("ACCT") or {}
    check("(1) a new college files one row per titled code, with its source fields",
          r["added"] == 2 and a.get("heading") == "Accounting" and a.get("heading_printed") == "ACCOUNTING"
          and a.get("address") == "https://alpha.example/courses/" and a.get("where") == "catalog" and a.get("method") == "subject heading"
          and a.get("found_on") == "2026-11-25" and "111" in (a.get("found_by") or "") and rows["AT"]["method"] == "prefix legend", json.dumps(r))
    check("(3) a find that repeats its code, has no title, or names one code under two headings is not filed",
          "ART" not in rows and "BIO" not in rows and "ERTH" not in rows and "STAT" not in rows and "GEOG" not in rows and r["skipped"] == 6, json.dumps(r))

    put(os.path.join(F.SUBJECTS, "beta.json"), {"college": "Beta College", "run": "9", "rows": [
        {"code": "MATH", "heading": "Mathematics", "rule": "index", "codes": ["MATH"]}]})
    put(os.path.join(F.FOUND, "beta.json"), {"college": "Beta College", "run": "222", "read_at": "2026-11-25T15:00:00Z", "titles": [
        {"code": "MATH", "title": "Math and Statistics", "url": "u"}, {"code": "PHYS", "title": "Physics", "url": "u"}]})
    r = F.file_one(os.path.join(F.FOUND, "beta.json"), False)
    rows = {x["code"]: x for x in json.load(open(os.path.join(F.SUBJECTS, "beta.json")))["rows"]}
    check("(2) a heading already filed stands; the find is counted as differing", rows["MATH"]["heading"] == "Mathematics"
          and r["differ"] == 1 and r["added"] == 1 and rows["PHYS"]["heading"] == "Physics", json.dumps(r))

    put(os.path.join(F.FOUND, "gamma.json"), {"college": "Gamma College", "titles": [], "not_read": "robots.txt refuses /catalog/"})
    r = F.file_one(os.path.join(F.FOUND, "gamma.json"), False)
    check("(4) a college not read files nothing", r["added"] == 0 and not os.path.exists(os.path.join(F.SUBJECTS, "gamma.json")))

    B_SUBJ = B.SUBJECTS
    got = B.headings_only(root, {"colleges": [{"slug": "beta", "file": "beta.json.gz", "college": "Beta College"}]})
    check("(5) the build lists a headings-only college once, never one with a course file",
          [c["slug"] for c in got] == ["alpha"] and got[0]["college"] == "Alpha College" and got[0]["file"] is None, json.dumps(got))

    put(os.path.join(F.FOUND, "delta.json"), {"college": "Delta College", "run": "333", "read_at": "2026-11-25T15:00:00Z", "titles": [
        {"code": "FILM", "title": "Film", "printed": "FILM - Film", "rule": "code_address", "url": "https://delta.example/7576",
         "run": "444", "found_on": "2026-11-27"},
        {"code": "ART", "title": "Art", "printed": "ART - Art", "url": "u"},
        {"code": "MUS", "title": "MUS", "printed": "MUS", "rule": "code_address", "url": "u"}]})
    r = F.file_one(os.path.join(F.FOUND, "delta.json"), False)
    rows = {x["code"]: x for x in json.load(open(os.path.join(F.SUBJECTS, "delta.json")))["rows"]}
    check("(7) the code's own page that prints its code and title apart (FILM - Film) files, with its own run (S745)",
          (rows.get("FILM") or {}).get("heading") == "Film" and rows["FILM"].get("run") == "444"
          and "ART" not in rows and "MUS" not in rows and r["added"] == 1 and r["skipped"] == 2, json.dumps(r))

    put(os.path.join(F.FOUND, "sierra.json"), {"college": "Sierra College", "run": "333", "read_at": "2026-11-27T19:00:00Z",
        "titles": [{"code": "RISE", "title": "RISE", "url": "https://sierra.example/rise"}]})
    r = F.file_one(os.path.join(F.FOUND, "sierra.json"), False)
    rows = {x["code"]: x for x in json.load(open(os.path.join(F.SUBJECTS, "sierra.json")))["rows"]}
    check("(8) an explicit allow-list code-only heading is filed; the global rule is unchanged",
          r["added"] == 1 and rows["RISE"]["heading"] == "Rise" and r["skipped"] == 0, json.dumps(r))

fail = 0
with tempfile.TemporaryDirectory() as root:
    F.FOUND = os.path.join(root, "kb", "subject_title_hunt", "found")
    F.SUBJECTS = os.path.join(root, "kb", "hand_filed_catalogs", "subjects")
    put(os.path.join(F.SUBJECTS, "beta.json"), {"college": "Beta College", "rows": []})
    csvp = os.path.join(root, "left.csv")
    with open(csvp, "w", encoding="utf-8") as f:
        f.write("college,local_subject_code,local_subject_title,title_source_url,title_where,title_method,searched_on,found_by\n"
                "Beta College,FTMA,Film Television Media Arts,https://beta.example/ftma/,catalog,subject heading,2026-11-25,COBIx\n"
                "Beta College,NOSRC,No Source,,catalog,subject heading,2026-11-25,COBIx\n"
                "Beta College,APP,Apprenticeship,https://beta.example/courses,catalog,department label,2026-11-25,COBIx\n"
                "Gamma College,GX,Gamma Things,https://gamma.example/,catalog,subject heading,2026-11-25,COBIx\n"
                "Beta College,PSN,Person Named,,person,named by Sam Lee: COCI PSN 1,2026-11-27,Sam Lee\n"
                "Beta College,NOBY,Nobody Named,,person,named by nobody,2026-11-27,\n")
    finds, unknown = F.read_csv_finds(csvp)
    check("csv: an unknown college is reported, never guessed", unknown == ["Gamma College"], unknown)
    check("csv: a row with no source URL is not a find; a person-named row (S746) is, its finder the source",
          [t["code"] for t in finds["beta"]["titles"]] == ["FTMA", "APP", "PSN"]
          and [t for t in finds["beta"]["titles"] if t["code"] == "PSN"][0]["url"] is None, finds)
    r = F.file_doc("beta", finds["beta"], False)
    with open(os.path.join(F.SUBJECTS, "beta.json"), encoding="utf-8") as f:
        rows = {x["code"]: x for x in json.load(f)["rows"]}
    check("csv: the department label stays a hint", "APP" not in rows and r["skipped"] == 1, r)
    ft = rows.get("FTMA") or {}
    check("csv: the find files with its source, date and finder",
          ft.get("address") == "https://beta.example/ftma/" and ft.get("found_on") == "2026-11-25"
          and ft.get("found_by") == "COBIx" and ft.get("method") == "subject heading", ft)

# (8) S749 (Sam, 2026-11-28, "Yes all", on COBIx's #3937): a COBI row read from COCI's course list (title_where coci,
# confidence under 100) files with the COCI course list as its source, even where its title spells its code; a COBI
# coci row at 100, or a machine coci row that differs from a filed heading, does not. A person-named row replaces a
# different filed heading and keeps the one it replaced.
with tempfile.TemporaryDirectory() as root:
    F.FOUND = os.path.join(root, "kb", "subject_title_hunt", "found")
    F.SUBJECTS = os.path.join(root, "kb", "hand_filed_catalogs", "subjects")
    put(os.path.join(F.SUBJECTS, "beta.json"), {"college": "Beta College", "rows": [
        {"code": "OLD", "heading": "Old Catalog Name", "rule": "index", "address": "https://beta.example/"},
        {"code": "CAT", "heading": "Catalog Heading", "rule": "index", "address": "https://beta.example/"}]})
    csvp = os.path.join(root, "b5.csv")
    with open(csvp, "w", encoding="utf-8") as f:
        f.write("college,local_subject_code,local_subject_title,title_source_url,title_where,title_method,searched_on,found_by,confidence\n"
                "Beta College,ART,Art,,coci,suggested by COBI,2026-11-27,COBI,98\n"
                "Beta College,AGBUS,Agriculture Business,,coci,suggested by COBI,2026-11-27,COBI,88\n"
                "Beta College,FULL,Full Marks,,coci,suggested by COBI,2026-11-27,COBI,100\n"
                "Beta College,CAT,Machine Differs,,coci,suggested by COBI,2026-11-27,COBI,90\n"
                "Beta College,OLD,Sam's Name,,person,named by Sam Lee,2026-11-27,Sam Lee,100\n")
    finds, _u = F.read_csv_finds(csvp)
    r = F.file_doc("beta", finds["beta"], False)
    with open(os.path.join(F.SUBJECTS, "beta.json"), encoding="utf-8") as f:
        rows = {x["code"]: x for x in json.load(f)["rows"]}
    ag = rows.get("AGBUS") or {}
    check("coci: a COBI row files with the COCI course list as its source and its confidence",
          ag.get("address") == F.COCI_SOURCE and ag.get("rule") == "coci" and ag.get("confidence") == 88
          and ag.get("found_by") == "COBI", ag)
    check("coci: a title that spells its code (ART, Art) files", (rows.get("ART") or {}).get("heading") == "Art", rows.get("ART"))
    check("coci: a COBI row at 100 is not a coci find", "FULL" not in rows, rows.get("FULL"))
    check("coci: a machine row never replaces a filed heading", rows["CAT"]["heading"] == "Catalog Heading" and r["differ"] == 1, r)
    check("person: Sam's name replaces the filed heading and keeps the old one",
          rows["OLD"]["heading"] == "Sam's Name" and (rows["OLD"].get("replaced") or {}).get("heading") == "Old Catalog Name"
          and r["replaced"] == 1, rows["OLD"])

# (9) S777 (Sam, 2026-12-07, Citrus): a person naming the same title a COBI coci row holds settles it from the printed
# heading: the row takes rule index and the person as finder, and keeps the coci row as `replaced`. A person agreeing
# with an index heading changes nothing.
with tempfile.TemporaryDirectory() as root:
    F.FOUND = os.path.join(root, "kb", "subject_title_hunt", "found")
    F.SUBJECTS = os.path.join(root, "kb", "hand_filed_catalogs", "subjects")
    put(os.path.join(F.SUBJECTS, "beta.json"), {"college": "Beta College", "rows": [
        {"code": "PAINT", "heading": "Painting", "rule": "coci", "address": F.COCI_SOURCE, "found_by": "COBI", "confidence": 98},
        {"code": "IDX", "heading": "Index Heading", "rule": "index", "address": "https://beta.example/"}]})
    csvp = os.path.join(root, "s777.csv")
    with open(csvp, "w", encoding="utf-8") as f:
        f.write("college,local_subject_code,local_subject_title,title_source_url,title_where,title_method,searched_on,found_by,confidence\n"
                "Beta College,PAINT,Painting,https://beta.example/,person,the index prints Painting,2026-12-07,Sam Lee,100\n"
                "Beta College,IDX,Index Heading,https://beta.example/,person,the index prints it,2026-12-07,Sam Lee,100\n")
    finds, _u = F.read_csv_finds(csvp)
    r = F.file_doc("beta", finds["beta"], False)
    with open(os.path.join(F.SUBJECTS, "beta.json"), encoding="utf-8") as f:
        rows = {x["code"]: x for x in json.load(f)["rows"]}
    check("person agrees with a coci row: it becomes the index row, Sam its finder, the coci row kept",
          rows["PAINT"]["rule"] == "index" and rows["PAINT"]["found_by"] == "Sam Lee"
          and (rows["PAINT"].get("replaced") or {}).get("rule") == "coci", rows["PAINT"])
    check("person agrees with an index row: nothing changes", r["agree"] == 1 and "replaced" not in rows["IDX"], r)

# (10) S881: a class schedule's title that is a short form of the heading the catalog prints above the code's first course
# gives way to that heading. Los Angeles Trade-Tech's ELECL stood as "Power Line Mech Trne". A schedule title worded
# another way (PRPLTEK), or the same (PROFBKG), is filed as the schedule prints it.
with tempfile.TemporaryDirectory() as root:
    F.FOUND = os.path.join(root, "kb", "subject_title_hunt", "found")
    F.SUBJECTS = os.path.join(root, "kb", "hand_filed_catalogs", "subjects")
    put(os.path.join(F.SUBJECTS, "los_angeles_trade_technical.json"), {"college": "Los Angeles Trade-Technical College", "run": "44948526227", "rows": [
        {"code": "ELECL", "heading": None, "rule": "none", "candidate": "Powerline Mechanic Trainee", "page": 327,
         "above": ["conflicts, and the impact of internal economic, political, and military factors on foreign", "policy.", "POWERLINE MECHANIC TRAINEE"]},
        {"code": "SWM TEK", "heading": None, "rule": "none", "candidate": "Solid Waste Management Technology", "page": 336,
         "above": ["movements throughout U.S. history.", "SOLID WASTE MANAGEMENT", "TECHNOLOGY"]},
        {"code": "PRPLTEK", "heading": None, "rule": "none", "above": ["an extended period.", "PROCESS TECHNOLOGY"]},
        {"code": "PROFBKG", "heading": None, "rule": "none", "above": ["BAKING, PROFESSIONAL"]},
        {"code": "CAOT", "heading": None, "rule": "none", "above": ["GRADUATION REQUIREMENTS, PATHWAYS", "AND PROGRAMS OF STUDY", "262"]}]})
    r = F.file_doc("los_angeles_trade_technical", {"college": "Los Angeles Trade-Technical College", "run": "45868955654", "read_at": "2026-11-26T17:40:00Z",
        "titles": [{"code": c, "title": t, "url": "u", "rule": "schedule", "where": "class schedule", "method": "subject lookup"} for c, t in
                   [("ELECL", "Power Line Mech Trne"), ("SWM TEK", "Solid Waste Management Tech"), ("PRPLTEK", "Process Plant Technology"),
                    ("PROFBKG", "Baking, Professional"), ("CAOT", "Computer Apps Office Tech")]]}, False)
    with open(os.path.join(F.SUBJECTS, "los_angeles_trade_technical.json"), encoding="utf-8") as f:
        rows = {x["code"]: x for x in json.load(f)["rows"]}
    check("schedule: a short form gives way to the catalog's whole heading, with the catalog as its source",
          [(rows[c]["heading"], rows[c]["rule"], rows[c]["where"], rows[c].get("address")) for c in ("ELECL", "SWM TEK")]
          == [("Powerline Mechanic Trainee", "caps", "catalog", None), ("Solid Waste Management Technology", "caps", "catalog", None)]
          and "44948526227" in rows["ELECL"]["found_by"] and rows["ELECL"]["page"] == 327, json.dumps(rows["ELECL"]))
    check("schedule: a title worded another way, the same words, or a page's own line above it files as the schedule prints it",
          [(rows[c]["heading"], rows[c]["rule"]) for c in ("PRPLTEK", "PROFBKG", "CAOT")]
          == [("Process Plant Technology", "schedule"), ("Baking, Professional", "schedule"), ("Computer Apps Office Tech", "schedule")]
          and r["added"] == 5, json.dumps([rows[c] for c in ("PRPLTEK", "PROFBKG", "CAOT")]))

for n, ok, why in results:
    print(("PASS " if ok else "FAIL ") + n + ("" if ok else "\n     " + why))
    fail += 0 if ok else 1
print("%d/%d checks passed" % (len(results) - fail, len(results)))
sys.exit(1 if fail else 0)
