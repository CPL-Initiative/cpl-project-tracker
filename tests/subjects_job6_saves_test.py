#!/usr/bin/env python3
"""Subjects job 6, Sam-approved at 12:36 PM PT on 2026-12-03 (S771): kb/_file_subjects_job6_saves.py, the committed CSV
it files from (kb/reference/subjects_job6_2026-12-03.csv) and the approved note (docs/notes/subjects-job6-2026-12-03.md).

WHAT THIS GUARDS (each a way the approved batch would be lost, widened or misapplied):
  (1) the CSV as approved: 134 codes, section A's 21 and section B's 113, each B row's title and common code as the
      note prints them, every [generated] title marked title_generated true and the printed or common-only ones false;
  (2) the keys: each reads SUBJ:<slug>|<code>|<band> for a slug the Subjects status file lists, no key twice, every
      common code one a save may name, no common code on Workforce Preparation or nc:uncategorized;
  (3) the SQL: rebuilt from the CSV it matches the committed files byte for byte; its keys are the CSV's keys, so a
      row dropped from the SQL goes red; one write per key under an exact count; the guarded UPDATE (S771, DECIDED)
      touches exactly the keys the INSERT skips, carries every guard (red when one is removed), and never writes
      common_code; the rollback strips what it added and deletes the cohort's inserts;
  (4) the sync and the build honor every row: none unreadable, none refused, and each key the receipt does not list
      as a person's save reads back with its title and common code;
  (5) the receipt: its md5, its counts and its expected skips agree with the filing.
Run: python3 tests/subjects_job6_saves_test.py
"""
import copy
import csv
import json
import os
import re
import sys
import tempfile
from collections import Counter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, os.path.join(ROOT, "kb"))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import _file_subjects_job6_saves as F  # noqa: E402
import subject_decisions as sd  # noqa: E402
import _sync_subject_decisions as sync  # noqa: E402
import supabase_migrate as M  # noqa: E402

FAILS = []


def check(name, cond, why=None):
    print(("PASS " if cond else "FAIL ") + name + ("" if cond or why is None else "  [%s]" % (why,)))
    if not cond:
        FAILS.append(name)


def text(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def refused(rows):
    try:
        F.plan(rows)
    except SystemExit as e:
        return str(e)
    return None


csv_rows = F.read_csv()
rows, flagged = F.plan()
by_key = {r["course_id"]: r for r in rows}

# (1) The CSV as approved.
check("(1) the CSV holds 134 codes: section A 21, section B 113",
      len(csv_rows) == 134 and Counter(r["item"][0] for r in csv_rows) == {"A": 21, "B": 113},
      Counter(r["item"][0] for r in csv_rows))
check("(1) section B holds items 1 to 113 once each",
      sorted(int(r["item"][1:]) for r in csv_rows if r["item"][0] == "B") == list(range(1, 114)))
A_CODES = {
    ("allan_hancock", "COM SCI"): ("Computer Science", ""), ("allan_hancock", "NESL"): ("Noncredit ESL", "ESLN"),
    ("city_of_san_francisco", "ESLB"): ("English as a Second Language (Noncredit)", "ESLN"),
    ("city_of_san_francisco", "ESLF"): ("English as a Second Language (Noncredit)", "ESLN"),
    ("city_of_san_francisco", "ESLV"): ("English as a Second Language (Noncredit)", "ESLN"),
    ("city_of_san_francisco", "ESLC"): ("ESL Citizenship", "CTZN"),
    ("city_of_san_francisco", "LIS"): ("Library Information Science", ""),
    ("college_of_marin", "ESLV"): ("English as a Second Language Noncredit", "ESOL"),
    ("college_of_marin", "ESBS"): ("Basic Skills (Noncredit)", "BSKL"),
    ("college_of_marin", "PEN"): ("Physical Education (Noncredit)", "DSPN"),
    ("college_of_marin", "VOCH"): ("Vocational Hospitality", "VOCE"),
    ("college_of_the_canyons", "NC.BUS"): ("Business", "VOCE"), ("college_of_the_canyons", "NC.HLTH"): ("Health", "VOCE"),
    ("college_of_the_canyons", "NC.TUTR"): ("Tutoring", "BSKL"),
    ("college_of_the_canyons", "NC.WATR"): ("Water Technology", "VOCE"),
    ("crafton_hills", "READ/N"): ("Reading (Noncredit)", "BSKL"), ("crafton_hills", "WRIT/N"): ("Writing (Noncredit)", "BSKL"),
    ("allan_hancock", "GEOGR"): ("", "GEOG"), ("allan_hancock", "HUMAN"): ("", "COUN"), ("bakersfield", "ART"): ("", "ARTS"),
    ("college_of_marin", "H ED"): ("", "ATTR"),
}
check("(1) section A as ruled one by one: 17 in the view, 4 out of it with a common code only",
      {(r["slug"], r["code"]): (r["local_title"], r["common_code"]) for r in csv_rows if r["item"][0] == "A"} == A_CODES)
check("(1) title_generated: false for Marin ESLV's printed title and the 4 common-only codes, true for the rest",
      {(r["slug"], r["code"]) for r in csv_rows if r["title_generated"] == "false"}
      == {("college_of_marin", "ESLV"), ("allan_hancock", "GEOGR"), ("allan_hancock", "HUMAN"), ("bakersfield", "ART"),
          ("college_of_marin", "H ED")}
      and all(r["title_generated"] == "true" for r in csv_rows if (r["slug"], r["code"]) not in
              {("college_of_marin", "ESLV"), ("allan_hancock", "GEOGR"), ("allan_hancock", "HUMAN"),
               ("bakersfield", "ART"), ("college_of_marin", "H ED")}))
note = text(F.NOTE).split("----- job6_remaining.md")[1]
LINE = re.compile(r"^(\d+)\. (?:⚠ )?.+? (\S[^:]*?): (.+?) \[generated\], (keep|set|change) ([A-Z]+)(?:->([A-Z]+))? \(")
printed = {}
for ln in note.splitlines():
    m = LINE.match(ln)
    if m:
        printed["B" + m.group(1)] = (m.group(3), m.group(6) or m.group(5), m.group(4))
mism = [r["item"] for r in csv_rows if r["item"][0] == "B"
        and printed.get(r["item"]) != (r["local_title"], r["common_code"], r["change"])]
check("(1) every B row's title, common code and change as the note prints them", len(printed) == 113 and not mism,
      mism[:3])
check("(1) every B row's local code appears in its note line",
      all(re.search(r"^%s\. .*\b%s: " % (r["item"][1:], re.escape(r["code"])), note, re.M)
          for r in csv_rows if r["item"][0] == "B"))
check("(1) North Orange ACRT is the one B change: AUTO -> VOCE",
      [(r["code"], r["was"], r["common_code"]) for r in csv_rows if r["item"][0] == "B" and r["change"] == "change"]
      == [("ACRT", "AUTO", "VOCE")])
check("(1) three rows are held with a flag and printed, never dropped: the codes a fold carries onto another code's "
      "courses with another common code (Glendale AD ST onto ADST; LATTC DEISLTK and DIESEL onto DIESLTK)",
      sorted(r["item"] for r in flagged) == ["B1", "B111", "B112"]
      and all("base_code folds" in r["flag"] for r in flagged))

# (2) The keys.
titles = json.loads(text("kb/status/local_subject_titles.json"))
slugs = {c["slug"] for c in titles["colleges"]}
keys = [F.key_of(r) for r in csv_rows]
filed_keys = [F.key_of(r) for r in csv_rows if not (r.get("flag") or "").strip()]
trow = {(c["slug"], r[0]): dict(zip(titles["columns"], r)) for c in titles["colleges"] for r in c["rows"]}
folds = [(r, sd.code_key(sd.base_code(r["slug"], r["code"]))) for r in rows]
folds = [(r, b) for r, b in folds if b != sd.code_key(r["code"])]
check("(2) a filed save a fold carries onto another code (Hancock GEOGR -> GEOG, HUMAN -> HUSV; LATTC HLTHHOC -> "
      "HLTHOCC) names the common code that code already reads, so it moves no other course",
      sorted(r["code"] for r, _b in folds) == ["GEOGR", "HLTHHOC", "HUMAN"]
      and all((trow.get((r["slug"], b)) or {}).get("common") == r["common_code"] for r, b in folds),
      [(r["code"], b, (trow.get((r["slug"], b)) or {}).get("common")) for r, b in folds])
check("(2) every key reads SUBJ:<slug>|<code>|<band> with a slug the status file lists",
      all(sd.parse_key(k) and sd.parse_key(k)[0] in slugs for k in keys))
check("(2) no key twice", len(set(keys)) == len(keys))
allowed = set(titles["common_codes"]) | sd.language_codes(ROOT)
check("(2) every common code is in common_codes (or a per-language code)",
      all(r["common_code"] in allowed for r in rows if r["common_code"]),
      [r["common_code"] for r in rows if r["common_code"] and r["common_code"] not in allowed])
check("(2) every band is credit, whole or nc:<listed slug>",
      all(r["band"] in sd.BANDS or r["band"][3:] in sd.read_slugs(ROOT) for r in rows))
check("(2) no common code on nc:workforce-preparation or nc:uncategorized",
      not [r for r in rows if r["common_code"] and r["band"] in ("nc:workforce-preparation", "nc:uncategorized")])
values = [json.loads(r["value"]) for r in rows]
check("(2) title_generated is a boolean on every row", all(isinstance(v.get("title_generated"), bool) for v in values))
check("(2) each value is Sam's, dated 2026-12-03, sourced to the note",
      all(v["decided_by"] == "Sam" and v["decided_at"] == "2026-12-03" and F.NOTE in v["source"] for v in values))
check("(2) the common-blank rows save no common code", not [v for r, v in zip(rows, values)
                                                            if r["change"] == "blank" and "common_code" in v])

base = copy.deepcopy(csv_rows)
wp = dict(base[0], band="nc:workforce-preparation", common_code="VOCE")
check("(2) red: the filer refuses a common code on Workforce Preparation", "takes a title only" in (refused([wp]) or ""))
un = dict(base[1], band="nc:uncategorized")
check("(2) red: the filer refuses a common code on nc:uncategorized", "takes a title only" in (refused([un]) or ""))
check("(2) red: the filer refuses a key twice", "two rows" in (refused([base[1], base[1]]) or ""))
check("(2) red: the filer refuses a non-boolean title_generated",
      "title_generated" in (refused([dict(base[1], title_generated="yes")]) or ""))
check("(2) red: the filer refuses a common code that is not canonical",
      "canonical" in (refused([dict(base[1], common_code="NOPE")]) or ""))
check("(2) red: a flagged row is left out of the SQL and counted, never dropped quietly",
      (lambda p: len(p[0]) == 1 and len(p[1]) == 1)(F.plan([base[1], dict(base[2], flag="could not place")])))

# (3) The SQL.
fwd, rb = text(F.FORWARD), text(F.ROLLBACK)
for rel_path in F.outputs():
    check("(3) %s rebuilds byte for byte from the CSV" % rel_path, F.current(rel_path, text(rel_path)))


def sql_keys(sql):
    return re.findall(r"^  \('(SUBJ:[^']*)', 'subject_decision', ", sql, re.M)


check("(3) the SQL's keys are the filed CSV keys, one each (131: the 134 less the 3 held)", sorted(sql_keys(fwd)) == sorted(filed_keys) and len(sql_keys(fwd)) == 131)
dropped = "\n".join(ln for ln in fwd.splitlines() if "|NESL|" not in ln) + "\n"
check("(3) red: a row dropped from the SQL no longer matches the CSV", sorted(sql_keys(dropped)) != sorted(filed_keys)
      and not F.current(F.FORWARD, dropped))
decl, _rw, why = M.declarations(fwd)
check("(3) the declared count is exact and equals the keys (131: one write per key, an INSERT or the guarded UPDATE)",
      not why and decl == {("public", "kb_curation"): len(rows)} and len(rows) == 131
      and fwd.startswith("-- declared-rows: public.kb_curation 131\n") and not M.max_tables(fwd))
check("(3) a max could not carry the UPDATE: the runner refuses it, so the file is exact",
      M.insert_only(fwd.replace("kb_curation 131\n", "kb_curation 131 max\n", 1), {("public", "kb_curation")})[1]
      is not None)
code = M._code(fwd).lower()
check("(3) one guarded UPDATE, then the INSERT, ON CONFLICT DO NOTHING, one cohort; no delete, drop or transaction "
      "control", code.count("update public.kb_curation") == 1 and code.index("update ") < code.index("insert into")
      and "on conflict (course_id, field) do nothing;" in fwd and not M.transaction_control(fwd)
      and fwd[fwd.index("insert into"):fwd.index("on conflict")].count("'%s')" % F.COHORT) == len(rows)
      and not any(w in code for w in ("delete ", "truncate", "drop ", "alter ")))

# The guarded UPDATE (S771, DECIDED: it completes Sam's own saves with the titles he approved).
upd = fwd[fwd.index("update public.kb_curation"):fwd.index("insert into")]
upd_keys = re.findall(r"^    \('(SUBJ:[^']*)', ", upd, re.M)
receipt = json.loads(text(F.RECEIPT))
skip_keys = {s["key"] for s in receipt["skips"]}
check("(3) the update set equals the insert-skip set exactly (77 keys a person's save holds with no title)",
      set(upd_keys) == skip_keys == {u["course_id"] for u in receipt["updates"]} and len(upd_keys) == 77
      and len(set(upd_keys)) == len(upd_keys), (len(upd_keys), len(skip_keys)))


def guard_ok(sql):
    """Every guard clause is present in the UPDATE's WHERE."""
    u = sql[sql.index("update public.kb_curation"):sql.index("insert into")]
    where = u[u.index(" where "):]
    return all(g in where for g in F.GUARD)


check("(3) the UPDATE carries every guard: field, key, no title yet, the common code read, no title_added, not ours",
      guard_ok(fwd) and len(F.GUARD) == 6)
for g in F.GUARD:
    check("(3) red: removing the guard `%s` fails" % g, not guard_ok(fwd.replace("   and " + g, "", 1).replace(
        " where " + g + "\n   and ", " where ", 1)))
set_clause = upd[upd.index(" set "):upd.index(" from ")]
check("(3) the UPDATE writes only local_title, title_generated and title_added: never common_code or reviewer_email",
      re.findall(r"'([a-z_]+)', v\.|'([a-z_]+)', '", set_clause) and "common_code" not in set_clause
      and "reviewer_email" not in set_clause and set(re.findall(r"jsonb_build_object\('(\w+)'.*?'(\w+)'.*?'(\w+)'",
                                                                  set_clause, re.S)[0]) ==
      {"local_title", "title_generated", "title_added"} and "value = (k.value::jsonb ||" in set_clause)
check("(3) the title_added block names the cohort, the date and the note",
      json.loads(re.search(r"'title_added', '(\{.*?\})'::jsonb", upd).group(1).replace("''", "'"))
      == {"by": F.COHORT, "at": "2026-12-03", "source": "Sam's approval of 12:36 PM PT, 2026-12-03; %s" % F.NOTE})
read_common = dict(re.findall(r"^    \('(SUBJ:[^']*)', (?:'([A-Z]+)'|null::text), ", upd, re.M))
check("(3) each UPDATE row guards on the common code the committed read gave (CCSF LIS on Sam's BSKL)",
      all(read_common[u["course_id"]] == (u["before"]["common_code"] or "") for u in receipt["updates"])
      and read_common["SUBJ:city_of_san_francisco|LIS|nc:elementary-and-secondary-basic-skills"] == "BSKL")
check("(3) every update's before-value is recorded: no title, its common code, who and when, sourced to the read",
      all(u["before"]["local_title"] is None and u["before"]["who"] and u["before"]["at"] and "common_code" in u["before"]
          for u in receipt["updates"]) and F.STATUS in receipt["before_value"])
check("(3) the rollback strips only the added keys, where the title is still ours, then deletes the cohort's inserts, "
      "and declares the same count",
      M.declarations(rb)[0] == {("public", "kb_curation"): len(rows)}
      and "- 'local_title' - 'title_generated' - 'title_added'" in rb
      and "k.value::jsonb->'title_added'->>'by' = '%s'" % F.COHORT in rb and "k.value::jsonb->>'local_title' = v.title" in rb
      and sorted(re.findall(r"^    \('(SUBJ:[^']*)', ", rb, re.M)) == sorted(upd_keys)
      and rb.count("delete from public.kb_curation where reviewer_email = '%s'" % F.COHORT) == 1
      and "common_code" not in rb)
gov = json.loads(text("kb/governance_surface_map.json"))
check("(3) kb/governance_surface_map.json maps subject_decision (DR-25): no new write surface",
      "field:kb_curation.subject_decision" in json.dumps(gov))

# (4) The sync and the build honor them.
api =[{"course_id": r["course_id"], "field": r["field"], "value": r["value"], "reviewed_at": "2026-12-03T21:00:00Z",
        "reviewer_label": sync.label_of(F.COHORT)} for r in rows]
shaped = sync.shape(api, slugs=sd.read_slugs(ROOT))
check("(4) the sync reads 131 decisions, none unreadable", shaped["totals"]["decisions"] == 131 and not shaped["unreadable"],
      shaped["unreadable"][:2])
committed = sd.read_status(ROOT)
after = copy.deepcopy(committed)
have = {d["key"] for d in after.get("decisions") or []}
# The guarded UPDATE, as the sync would read it: a held save with no title takes the approved title, its common code
# and who unchanged (after the apply the committed read already holds it, so this is then a no-op).
ups = {u["course_id"]: u["adds"]["local_title"] for u in receipt["updates"]}
for d in after.get("decisions") or []:
    if d["key"] in ups and not d.get("local_title"):
        d["local_title"] = ups[d["key"]]
after["decisions"] = sorted((after.get("decisions") or []) + [d for d in shaped["decisions"] if d["key"] not in have],
                            key=lambda d: d["key"])
tmp = tempfile.mkdtemp()
path = os.path.join(tmp, "after.json")
with open(path, "w", encoding="utf-8") as f:
    json.dump(after, f)
DA = sd.load(ROOT, json.loads(text(F.CANONICAL)), path=path)
ours = set(by_key)
check("(4) none of the keys is refused", not [x for x in DA.refused if x.get("key") in ours],
      [x for x in DA.refused if x.get("key") in ours][:2])


def honored(r):
    # A save on a code a fold reads as another (Hancock GEOGR -> GEOG, HUMAN -> HUSV, Glendale AD ST -> ADST;
    # kb/subject_decisions.py base_code) carries to the folded code, as the build reads it.
    code = sd.code_key(sd.base_code(r["slug"], r["code"]))
    if r["band"].startswith("nc:"):
        m = DA.noncredit.get((r["slug"], code, r["band"][3:]))
    else:
        m = DA.for_row(r["slug"], code, r["band"])
        m = m if m and not m.get("moved") else None
    if not m or m["key"] != r["course_id"] and r["course_id"] not in skip_keys:
        return False
    if r["course_id"] in skip_keys:
        # a person's save holds the key and stands; the UPDATE adds the approved title and keeps its common code
        before = [u["before"] for u in receipt["updates"] if u["course_id"] == r["course_id"]][0]
        return (m["who"] == "Sam" and m["local_title"] == r["local_title"]
                and (m["common_code"] or None) == (before["common_code"] or None))
    title = r["local_title"] or LATER_TITLES.get(r["course_id"], "")
    return m["common_code"] == r["common_code"] and (m["local_title"] or "") == title and m["at"] == "2026-12-03"


# A row job 6 filed with no title can take one from a later ruling that titled it in place (S9-S11 of 2026-12-16 titled
# Hancock GEOGR and HUMAN and Marin H ED, applied 2026-12-17); its common code and date stay job 6's.
LATER_TITLES = {"%s%s|%s|%s" % (sd.PREFIX, x["slug"], x["code"], x["band"]): x["local_title"]
                for x in csv.DictReader(open(os.path.join(ROOT, "kb", "reference", "subjects_rulings_2026-12-16.csv"),
                                             encoding="utf-8")) if x["action"] == "add_title"}


miss = [r["course_id"] for r in rows if not honored(r)]
check("(4) every row reads back: its own title and code, or the person's save that holds the key", not miss, miss[:3])

# (5) The receipt.
check("(5) the receipt carries the rows, their md5 and the cohort",
      receipt["rows"] == len(rows) and receipt["rows_md5"] == F.rows_md5(rows)
      and receipt["cohort_reviewer_email"] == F.COHORT)
check("(5) the receipt's counts agree with the filing",
      sum(receipt["by_change"].values()) == len(rows) and sum(receipt["by_band"].values()) == len(rows)
      and receipt["expected_loaded"] + receipt["expected_skips"] == len(rows)
      and receipt["expected_skips"] == len(receipt["skips"]) and skip_keys <= ours)
check("(5) each expected skip names its reason", all(s.get("why") for s in receipt["skips"]))

print("\n%s" % ("FAILED %d" % len(FAILS) if FAILS else "all passed"))
sys.exit(1 if FAILS else 0)
