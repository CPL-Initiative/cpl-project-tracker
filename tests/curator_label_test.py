#!/usr/bin/env python3
"""The published data files carry one plain label for a person, "a curator" (kb/curator_label.py).

What this guards:
  (A) the rule: one label for every person; a job's own account stays; an account inside a note's text goes; every
      other value of a document stands; and a second pass changes nothing.
  (B) the readers: a person's save still counts as a person's when the file holds the label, and a job's still counts as
      a job's. READERS lists every script and page that reads one of these fields, with what it tests.

Every account here is someone@example.org. Run from repo root: python3 tests/curator_label_test.py
"""
import json
import os
import sys
import types

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import curator_label as cl  # noqa: E402

PERSON = "someone" + "@example.org"
OTHER = "someone.else" + "@example.org"
LOGIN = "someone"
JOB = "a-lane-s1@bot"
results = []


def check(name, cond, detail=""):
    results.append(bool(cond))
    print(("PASS " if cond else "FAIL ") + name + ((" — " + str(detail)[:400]) if (detail and not cond) else ""))


# ── the readers ──────────────────────────────────────────────────────────────────────────────────────────────────
# Every script and page that reads `reviewed_by`, `by`, `curated_by`, `validated_by` or `_notes` out of one of the
# files in curator_label.SERVED or out of credential_reference_data.js, by what it tests.
READERS = {
    # A value that is not a job's account (it does not end "@bot") is a person's, so "a curator" reads as a person.
    "not a job's account": [
        "excel_to_dashboard.py", "commons_canonical_lists.js", "kb/_acct_repoint_dryrun.py", "kb/_apply_curation.py",
        "kb/_build_commons_status.py", "kb/_build_esl_fold_preview.py", "kb/_build_exhibits_ai_sort.py",
        "kb/_build_exhibits_related.py", "kb/_ccr_confidence_score.py", "kb/_clep_fold_apply.py",
        "kb/_content_remint.py", "kb/_content_remint_apply.py", "kb/_esl_package_actionable.py", "kb/_flags.py",
        "kb/_fold_unclassified.py", "kb/_honors_of_s653_dryrun.py", "kb/_honors_two_row_delete_s652.py",
        "kb/_reclustering_s648_dryrun.py", "kb/_reclustering_s649.py", "kb/_subject_unfold.py",
        "kb/_sweep_exhibit_titles.py", "kb/exhibit_ai_checked.py", "kb/fold_issuer.py", "kb/honors_of.py",
    ],
    # The same test, through kb/_flags.py is_person().
    "not a job's account, by kb/_flags.py": [
        "kb/_alignment_remint_apply.py", "kb/_alignment_remint_dryrun.py", "kb/_build_not_applicable.py",
        "kb/_misfile_remint_apply.py", "kb/_misfile_remint_dryrun.py", "kb/_misfile_split_apply.py",
        "kb/_stray_code_remint.py",
    ],
    # Any value at all: the row was saved. "a curator" is a value, and an empty one stays empty.
    "presence alone": [
        "coci_lookup.js", "commons_jobs.js", "kb/_apply_credential_review.py", "kb/_build_commons_filters.py",
        "kb/_build_crosslist_decision_sheet.py", "kb/_build_exhibit_repoint_list.py", "kb/_cer_decision_apply.py",
        "kb/_csr_confirm_authority.py", "kb/_csr_trail.py", "kb/_match_cos_authority.py",
    ],
    # One job's own account, by name. A job's account is never rewritten.
    "one job's account": ["kb/_build_esl_fold_spotcheck.py", "kb/_cer_procedures.py"],
    # One person's account by name (or the most frequent one), which a file no longer tells apart: is_person() decides.
    "is_person(), in place of a named account": [
        "kb/_build_left_map.py", "kb/exhibit_blocker_rules.py", "kb/exhibit_repoint.py",
    ],
    # The overlay rebuilt from an export of the table and compared with the committed file, value by value: the rebuilt
    # side goes through mend() first. The three scripts after the first take the rebuild from it.
    "the whole overlay against the table": [
        "kb/_authority_recode_apply.py", "kb/_prefix_fold_apply.py", "kb/_uc_cur_promote.py", "kb/_zband_retire_apply.py",
        "kb/_subj4_apply.py",
    ],
    # Copied into a plan, a report or another record, and never tested.
    "carried onward": [
        "kb/_clep_official_titles.py", "kb/_cred_rename_dryrun.py", "kb/_ib_official_titles.py",
        "kb/_merge_credentials.py", "kb/_prefix_fold_dryrun.py", "kb/_remint_apply.py", "kb/_row_audit.py",
        "kb/_sync_credential_catalog.py", "kb/classify_exhibits.py",
    ],
}


# ── (A) the rule ─────────────────────────────────────────────────────────────────────────────────────────────────
check("(A) one label for every person: an account, another account and a plain login read the same",
      [cl.label(v) for v in (PERSON, OTHER, PERSON.upper(), " " + PERSON, LOGIN, "reviewer")] == [cl.LABEL] * 6)
JOBS = [JOB, JOB.upper(), "library-uploads@bot", "x@lane.bot", "ai", "automerge", "automerge-pass-1", "csr-s717"]
check("(A) a job's own account and a plain job word stay as they stand", [cl.label(v) for v in JOBS] == JOBS)
check("(A) an empty value stays empty, so an unreviewed row never reads as reviewed",
      [cl.label(v) for v in (None, "", " ")] == [None, "", " "] and not any(cl.is_person(v) for v in (None, "", " ")))
check("(A) words that already name no one stay", cl.label("a person (in session, S705)") == "a person (in session, S705)"
      and cl.label(cl.LABEL) == cl.LABEL and cl.label("a person (%s)" % PERSON) == "a person (%s)" % cl.LABEL)
check("(A) a person is the label or an account that is not a job's",
      all(cl.is_person(v) for v in (cl.LABEL, PERSON, LOGIN, "a person", "a person (in session, S705)"))
      and not any(cl.is_person(v) for v in JOBS))
check("(A) an account inside a note's text goes, and a job's stays",
      cl.mend_text("Another look: %s replaced 'X' on 2026-12-01, after %s." % (PERSON, JOB))
      == "Another look: a curator replaced 'X' on 2026-12-01, after %s." % JOB and cl.mend_text(None) is None
      and cl.mend_text("kb/report.json@2026-12-05T03:10") == "kb/report.json@2026-12-05T03:10")
DOC = {"_about": "Saved by the reviewers.", "count": 2, "rows": {
    "First": {"title": "Welding", "reviewed_by": PERSON, "reviewed_at": "2026-12-01T00:00:00Z",
              "_notes": "Kept by %s." % PERSON, "fields": {"issuer": {"by": OTHER, "at": "2026-12-01"}}},
    "Second": {"title": "Brakes", "reviewed_by": JOB, "reviewed_at": None, "_notes": None, "validated_by": None},
    "by": {"title": "A row whose key is a field name", "contact": PERSON}},
    "list": [{"curated_by": LOGIN}, {"_notes_by": PERSON}, 3, "by"]}
WAS = json.dumps(DOC)
changed = []
got = cl.mend(DOC, changed)
want = json.loads(WAS)
want["rows"]["First"].update(reviewed_by=cl.LABEL, _notes="Kept by a curator.")
want["rows"]["First"]["fields"]["issuer"]["by"] = cl.LABEL
want["list"][0]["curated_by"] = want["list"][1]["_notes_by"] = cl.LABEL
check("(A) a document changes in its reviewer fields alone: the keys, their order and every other value stand",
      json.dumps(got) == json.dumps(want) and json.dumps(DOC) == WAS, got)
check("(A) the values that changed are counted by field, one entry each",
      sorted(changed) == ["_notes", "_notes_by", "by", "curated_by", "reviewed_by"], changed)
again = []
check("(A) a second pass changes nothing", cl.mend(got, again) == got and again == [])


# ── (B) the readers ──────────────────────────────────────────────────────────────────────────────────────────────
WORDS = ("reviewed_by", "curated_by", "validated_by", "_notes", "confirmed_by", "reviewer", "rebuild_overlay")
gone = [f for fs in READERS.values() for f in fs if not os.path.exists(os.path.join(ROOT, f))]
silent = [f for fs in READERS.values() for f in fs if f not in gone
          and not any(w in open(os.path.join(ROOT, f), encoding="utf-8").read() for w in WORDS)]
check("(B) each reader on the list is a file that reads one of the fields", not gone and not silent, gone + silent)

import _apply_curation  # noqa: E402
import _build_commons_status  # noqa: E402
import _build_exhibits_ai_sort as ai_sort  # noqa: E402
import _build_exhibits_related as related  # noqa: E402
import _ccr_confidence_score as score  # noqa: E402
import _content_remint_apply  # noqa: E402
import _flags  # noqa: E402
import _subject_unfold as unfold  # noqa: E402
import _sweep_exhibit_titles as sweep  # noqa: E402
import exhibit_ai_checked as ai_checked  # noqa: E402
import fold_issuer  # noqa: E402
import honors_of  # noqa: E402


def merged_by_person(who):
    return unfold.Catalog.merge_by_person(types.SimpleNamespace(cur={"M": {"merge_into": "N", "reviewed_by": who}}), "M")


READS_A_PERSON = {
    "kb/_apply_curation.py": _apply_curation.is_person,
    "kb/_flags.py": _flags.is_person,
    "kb/fold_issuer.py": fold_issuer.is_person,
    "kb/_sweep_exhibit_titles.py": sweep.is_person,
    "kb/exhibit_ai_checked.py": ai_checked.is_person,
    "kb/_content_remint_apply.py": _content_remint_apply.is_person,
    "kb/_build_commons_status.py": lambda who: bool(who) and not _build_commons_status.is_cohort(who),
    "kb/honors_of.py": lambda who: bool(who) and not honors_of.is_bot(who),
    "kb/_build_exhibits_related.py": lambda who: related.worked_on([{"ut": "T", "curated_by": who}]).get("T") == 2,
    "kb/_build_exhibits_ai_sort.py": lambda who: ai_sort.keep_rank({"ut": "T", "curated_by": who})[2] is False,
    "kb/_ccr_confidence_score.py":
        lambda who: score.person_renamed("M", {"M": {"unified_title": "T", "reviewed_by": who}}),
    "kb/_subject_unfold.py": merged_by_person,
    "kb/curator_label.py": cl.is_person,
}
for name, test in sorted(READS_A_PERSON.items()):
    got = {v: bool(test(v)) for v in (cl.LABEL, PERSON, JOB, "")}
    check("(B) %s: the label and an account count as a person's save, a job's account and an empty value do not" % name,
          got == {cl.LABEL: True, PERSON: True, JOB: False, "": False}, got)
page = open(os.path.join(ROOT, "commons_canonical_lists.js"), encoding="utf-8").read()
check("(B) commons_canonical_lists.js tells a person's code and a person's title from a job's by \"@bot\" alone",
      r"var person = who && !/@bot\b/i.test(who) && !/^csr-/i.test(who);" in page
      and r'/@bot$/i.test(rec.reviewed_by || "") ? 2 : 3' in page)

n = len(results)
print("\n%d/%d checks passed" % (sum(results), n))
sys.exit(0 if all(results) else 1)
