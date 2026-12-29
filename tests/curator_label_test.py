#!/usr/bin/env python3
"""The published data files carry one plain label for a person, "a curator" (kb/curator_label.py).

What this guards:
  (A) the rule: one label for every person; a job's own account stays; an account inside a note's text goes; every
      other value of a document stands; and a second pass changes nothing.
  (B) the readers: a person's save still counts as a person's when the file holds the label, and a job's still counts as
      a job's. READERS lists every script and page that reads one of these fields, with what it tests.
  (C) the writers: each nightly script, given rows a person saved, writes the label and nothing else, and its second run
      on its own output changes nothing. WRITERS lists the others.
  (D) the served files: no value of these fields, and no note, names an account.

Every account here is someone@example.org. Run from repo root: python3 tests/curator_label_test.py
"""
import ast
import contextlib
import fnmatch
import io
import json
import os
import re
import shutil
import sys
import tempfile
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


def read(path):
    with open(path, encoding="utf-8") as f:
        return f.read()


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
    # A person's save, whoever made it: is_person() decides, on the label and on an account.
    "is_person()": [
        "kb/_build_left_map.py", "kb/exhibit_blocker_rules.py", "kb/exhibit_repoint.py",
    ],
    # The overlay rebuilt from an export of the table and compared with the committed file, value by value: same()
    # reads both sides through the label.
    "same(), a rebuild beside the committed file": [
        "kb/_authority_recode_apply.py", "kb/_prefix_fold_apply.py", "kb/_subj4_apply.py", "kb/_uc_cur_promote.py",
        "kb/_zband_retire_apply.py",
    ],
    # An undo compares its receipt with the served files and puts the receipt's values back: both sides go through
    # mend() first, and the receipt stays as it was written.
    "mend(), a receipt beside the served files": ["kb/_cred_rename_apply.py", "kb/_cred_rename_undo.py"],
    # Copied into a plan, a report or another record, and never tested.
    "carried onward": [
        "kb/_clep_official_titles.py", "kb/_cred_rename_dryrun.py", "kb/_ib_official_titles.py",
        "kb/_merge_credentials.py", "kb/_prefix_fold_dryrun.py", "kb/_remint_apply.py", "kb/_row_audit.py",
        "kb/_sync_credential_catalog.py", "kb/classify_exhibits.py",
    ],
}

# ── the writers ──────────────────────────────────────────────────────────────────────────────────────────────────
# Every script that puts who reviewed a value into a served file, and so sends it through the label at the write. The
# scripts that only rewrite a served file with what it already holds add no account and are not listed.
WRITERS = {
    "nightly": ["excel_to_dashboard.py", "kb/_apply_canonical_subj4.py", "kb/_apply_credential_review.py",
                "kb/_apply_curation.py", "kb/_apply_unclassified_triage.py", "kb/_fold_unclassified.py",
                "kb/exhibit_ai_checked.py"],
    "by hand": ["kb/_athl_fitness_merge_curation.py", "kb/_cred_rename_apply.py", "kb/_cred_rename_undo.py",
                "kb/_curation_01.py", "kb/_curation_credentials_01.py", "kb/_detect_cpl_type_dupes.py",
                "kb/_hs_title_fold.py", "kb/_merge_credentials.py", "kb/_subjects_list_recode.py"],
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
check("(A) an export of the table equals its served file once both read the label, and a changed value or a job still shows",
      cl.same(DOC, got) and not cl.same(DOC, dict(got, count=3))
      and not cl.same({"reviewed_by": PERSON}, {"reviewed_by": JOB}) and not cl.same({"reviewed_by": PERSON}, {"reviewed_by": None}))


# ── (B) the readers ──────────────────────────────────────────────────────────────────────────────────────────────
WORDS = ("reviewed_by", "curated_by", "validated_by", "_notes", "confirmed_by", "reviewer", "rebuild_overlay")
gone = [f for fs in READERS.values() for f in fs if not os.path.exists(os.path.join(ROOT, f))]
silent = [f for fs in READERS.values() for f in fs if f not in gone and not any(w in read(os.path.join(ROOT, f)) for w in WORDS)]
check("(B) each reader on the list is a file that reads one of the fields", not gone and not silent, gone + silent)

import _apply_canonical_subj4  # noqa: E402
import _apply_credential_review  # noqa: E402
import _apply_curation  # noqa: E402
import _apply_unclassified_triage  # noqa: E402
import _build_commons_status  # noqa: E402
import _build_exhibits_ai_sort as ai_sort  # noqa: E402
import _build_exhibits_related as related  # noqa: E402
import _ccr_confidence_score as score  # noqa: E402
import _content_remint_apply  # noqa: E402
import _cred_rename_apply as rename  # noqa: E402
import _cred_rename_undo as undo  # noqa: E402
import _flags  # noqa: E402
import _fold_unclassified as fold  # noqa: E402
import _subject_unfold as unfold  # noqa: E402
import _sweep_exhibit_titles as sweep  # noqa: E402
import exhibit_ai_checked as ai_checked  # noqa: E402
import exhibit_blocker_rules as blocker  # noqa: E402
import exhibit_repoint as repoint  # noqa: E402
import fold_issuer  # noqa: E402
import honors_of  # noqa: E402


def merged_by_person(who):
    return unfold.Catalog.merge_by_person(types.SimpleNamespace(cur={"M": {"merge_into": "N", "reviewed_by": who}}), "M")


def settled(who, where):
    """exhibit_repoint's test of a canonical title, with the reviewer on one of the four places it reads."""
    ut = {"Local": {"unified_title": "T", "reviewed_by": who if where == "title" else None}}
    creds = {"T": [{"issuing_agency": "X", "reviewed_by": who if where == "record" else None}]}
    over = {"T": {"reviewed_by": who} if where == "overlay" else {"field_reviews": {"issuing_agency_override": {"by": who}}}
            if where == "field" else {}}
    return repoint.Index(ut, creds, [], over)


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
    "kb/exhibit_repoint.py, a credential record": lambda who: settled(who, "record").sam_curated("T"),
    "kb/exhibit_repoint.py, the overlay": lambda who: settled(who, "overlay").sam_curated("T"),
    "kb/exhibit_repoint.py, a field's own stamp": lambda who: settled(who, "field").sam_curated("T"),
    "kb/exhibit_repoint.py, a local title": lambda who: settled(who, "title").sam_curated("T"),
    "kb/exhibit_blocker_rules.py": lambda who: blocker.pair_sam_curated(settled(who, "title"), "Local", "Another"),
    "kb/curator_label.py": cl.is_person,
}
for name, test in sorted(READS_A_PERSON.items()):
    got = {v: bool(test(v)) for v in (cl.LABEL, PERSON, JOB, "")}
    check("(B) %s: the label and an account count as a person's save, a job's account and an empty value do not" % name,
          got == {cl.LABEL: True, PERSON: True, JOB: False, "": False}, got)
page = read(os.path.join(ROOT, "commons_canonical_lists.js"))
check("(B) commons_canonical_lists.js tells a person's code and a person's title from a job's by \"@bot\" alone",
      r"var person = who && !/@bot\b/i.test(who) && !/^csr-/i.test(who);" in page
      and r'/@bot$/i.test(rec.reviewed_by || "") ? 2 : 3' in page)
check("(B) kb/_build_left_map.py picks a person's value by is_person(), so a reviewed leftover title stays reviewed",
      "for w, _ in reviewers.most_common() if is_person(w)" in read(os.path.join(ROOT, "kb", "_build_left_map.py")))
check("(B) each rebuild of the overlay is compared through same()",
      all("curator_label.same(rebuilt, committed)" in read(os.path.join(ROOT, f))
          for f in READERS["same(), a rebuild beside the committed file"]))


# ── (C) the writers ──────────────────────────────────────────────────────────────────────────────────────────────
AT = "2026-12-01T00:00:00+00:00"
LATER = "2026-12-02T00:00:00+00:00"


def row(cid, field, value, who=PERSON, at=AT, **kw):
    return dict({"course_id": cid, "field": field, "value": value, "reviewer_email": who, "reviewed_at": at,
                 "validated_at": None, "validated_by": None}, **kw)


def put(path, doc):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(json.dumps(doc, indent=2, ensure_ascii=False) + "\n")


def quiet(fn, *a, **kw):
    with contextlib.redirect_stdout(io.StringIO()):
        return fn(*a, **kw)


def steady(doc):
    """A document without the times a run stamps on itself."""
    return {k: v for k, v in doc.items() if k not in ("_synced_at", "_read_at")}


def names_someone(value):
    """The served-file test's own rule, apart from curator_label's: True for a value that is not empty, not the label, not
    words that name no one, and not a job's own account."""
    v = str(value or "").strip().lower()
    return bool(v) and not (v.startswith(("a curator", "a person", "human-verified")) or v.endswith("@bot")
                            or re.fullmatch(r"(ai|cobi|automerge|csr)([-_].*)?", v)) or ("@" in v and not v.endswith("@bot"))


ADDRESS = re.compile(r"[\w.%+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+")


def found(doc, where=""):
    """[where] for each reviewer field that names someone and each note that holds an account, in a parsed document."""
    if isinstance(doc, list):
        return [x for i, v in enumerate(doc) for x in found(v, "%s[%d]" % (where, i))]
    if not isinstance(doc, dict):
        return []
    out = []
    for k, v in doc.items():
        here = "%s / %s" % (where, k)
        many = v if isinstance(v, list) else [v]
        if k in cl.FIELDS:
            out += [here for x in many if isinstance(x, str) and names_someone(x)]
        elif k in cl.TEXT_FIELDS:
            out += [here for x in many if isinstance(x, str) and any(not a.endswith(".bot") for a in ADDRESS.findall(x))]
        out += found(v, here)
    return out


check("(D) the served-file test sees an account in any reviewer field, a list and a note, and passes a mended copy",
      len(found(DOC)) == 5 and found(cl.mend(DOC)) == [] and found({"by": [JOB, PERSON]}) == [" / by"]
      and found({"by": LOGIN}) and not found({"by": "ai", "reviewed_by": None, "_notes": JOB}), found(DOC))

tmp = tempfile.mkdtemp(prefix="curator-label-")
argv = sys.argv
try:
    kb = os.path.join(tmp, "kb")
    os.makedirs(kb)
    P = lambda name: os.path.join(kb, *name.split("/"))  # noqa: E731
    doc_of = lambda name: json.loads(read(P(name)))      # noqa: E731

    def nightly(mod, rows, **paths):
        """One nightly sync script against rows of kb_curation, its files in the temporary folder."""
        mod.KEY, mod.fetch_rows = "test", (lambda: [dict(r) for r in rows])
        for k, v in paths.items():
            setattr(mod, k, v)
        quiet(mod.main)

    # the course overlay, with a job's merge, a person's validation and the two kinds of bulk confirm
    batch = sorted(_apply_curation.RULED_BATCHES)[0]
    BULK = _apply_curation.BULK_CONFIRM_FIELD
    rows = [row("WELD M1", "discipline", "Welding"), row("WELD M1", "merge_into", "WELD M2", JOB, "2026-11-01T00:00:00+00:00"),
            row("WELD M3", "merge_into", "WELD M2", JOB),
            row("WELD M4", "unified_title", "Arc Welding", validated_at=LATER, validated_by=OTHER),
            row("WELD M5", BULK, "Welding"), row("WELD M6", BULK, "Welding", batch), row("WELD M7", BULK, "Welding", JOB)]
    given = json.dumps(rows)
    nightly(_apply_curation, rows, OUT=P("coci_curation.json"))
    first = doc_of("coci_curation.json")
    c = first["curations"]
    check("(C) kb/_apply_curation.py: a person's save reads the label, a job's keeps its account, the rows are as given",
          c["WELD M1"]["reviewed_by"] == c["WELD M4"]["reviewed_by"] == c["WELD M4"]["validated_by"] == cl.LABEL
          and c["WELD M3"]["reviewed_by"] == JOB and found(first) == [] and json.dumps(rows) == given, c)
    check("(C) kb/_apply_curation.py: a bulk confirm counts for a person and for a ruled batch, and for no other job",
          sorted(first["_bulk_confirms"]) == ["WELD M5", "WELD M6"], first.get("_bulk_confirms"))
    nightly(_apply_curation, rows, OUT=P("coci_curation.json"))
    check("(C) kb/_apply_curation.py: a second night changes nothing", steady(doc_of("coci_curation.json")) == steady(first))

    # the common subject codes
    put(P("discipline_canonical_subj4.json"), {"disciplines": {
        "Welding": {"canonical_subj4": "WELD", "source": "data_modal", "needs_review": True, "reviewed_at": None, "reviewed_by": None},
        "Machine Tool": {"canonical_subj4": "MACH", "source": "data_modal", "reviewed_at": AT, "reviewed_by": OTHER}}})
    rows = [row("_CANON_SUBJ4::Welding", "canonical_subj4", "WLDT", validated_at=LATER, validated_by=OTHER),
            row("_CANON_SUBJ4::Welding", "canonical_subj4_notes", "Agreed with %s." % OTHER, at=LATER)]
    nightly(_apply_canonical_subj4, rows, SEED_PATH=P("discipline_canonical_subj4.json"))
    first = doc_of("discipline_canonical_subj4.json")
    w = first["disciplines"]["Welding"]
    check("(C) kb/_apply_canonical_subj4.py: the pick, the validation, the note and an entry no row touches read the label",
          w["reviewed_by"] == w["validated_by"] == w["_notes_by"] == cl.LABEL and w["_notes"] == "Agreed with a curator."
          and first["disciplines"]["Machine Tool"]["reviewed_by"] == cl.LABEL and w["canonical_subj4"] == "WLDT"
          and w["formerly"][0]["by"] == "a person" and found(first) == [], w)
    nightly(_apply_canonical_subj4, rows, SEED_PATH=P("discipline_canonical_subj4.json"))
    check("(C) kb/_apply_canonical_subj4.py: a second night changes nothing",
          steady(doc_of("discipline_canonical_subj4.json")) == steady(first))

    # the credential review overlay, and the records its issuers promote into
    put(P("credentials.json"), {"Welding Certificate": [{"issuing_agency": None, "training_agency": None, "reviewed_by": None}],
                                "Brakes": [{"issuing_agency": "ASE", "training_agency": None, "reviewed_by": OTHER}]})
    put(P("reference/credential_families.json"), {"families": {"ASE": {}}})
    CR = "_CREDENTIAL_REVIEW::"
    rows = [row(CR + "Welding Certificate", "issuing_agency_override", "American Welding Society"),
            row(CR + "Brakes", "issuing_agency_override", "Bay Area Consortium", at=LATER),
            row(CR + "Brakes", "credential_family", "ASE", JOB)]
    where = dict(OUT=P("credential_review_overlay.json"), CR_PATH=P("credentials.json"), CRED_OUT_ROOT=P("cred_rename_out"),
                 FAMILIES_PATH=P("reference/credential_families.json"))
    nightly(_apply_credential_review, rows, **where)
    over, creds = doc_of("credential_review_overlay.json"), doc_of("credentials.json")
    e = over["overrides"]["Welding Certificate"]
    check("(C) kb/_apply_credential_review.py: the overlay, a field's own stamp and the promoted records read the label",
          e["reviewed_by"] == e["field_reviews"]["issuing_agency_override"]["by"] == cl.LABEL and found(over) == found(creds) == []
          and creds["Welding Certificate"][0]["issuing_agency"] == "American Welding Society"
          and [r["reviewed_by"] for r in creds["Welding Certificate"] + creds["Brakes"]] == [cl.LABEL] * 3, creds)
    nightly(_apply_credential_review, rows, **where)
    check("(C) kb/_apply_credential_review.py: a second night changes nothing",
          steady(doc_of("credential_review_overlay.json")) == steady(over) and doc_of("credentials.json") == creds)

    # the assignments of unclassified titles, then the fold that reads them
    UN = "_UNCLASSIFIED::"
    rows = [row(UN + "AWS Weld", "unified_title_assignment", "Welding Certificate"),
            row(UN + "Old Brakes", "unified_title_assignment", "Brake Systems", at=LATER),
            row(UN + "Old Brakes", "unified_title_supersedes", "Brakes", at=LATER),
            row(UN + "Job Title", "unified_title_assignment", "Welding Certificate", JOB)]
    nightly(_apply_unclassified_triage, rows, OUT=P("unclassified_assignments.json"))
    first = read(P("unclassified_assignments.json"))
    a = json.loads(first)["assignments"]
    check("(C) kb/_apply_unclassified_triage.py: a person's assignment reads the label and a job's keeps its account",
          a["AWS Weld"]["reviewed_by"] == cl.LABEL and a["Job Title"]["reviewed_by"] == JOB and found(json.loads(first)) == [], a)
    nightly(_apply_unclassified_triage, rows, OUT=P("unclassified_assignments.json"))
    check("(C) kb/_apply_unclassified_triage.py: a quiet night leaves the file as it is, time and all",
          read(P("unclassified_assignments.json")) == first)
    put(P("unified_titles.json"), {
        "Old Brakes": {"unified_title": "Brakes", "confidence_title": 0.9, "reviewed_at": AT, "reviewed_by": PERSON, "source_exhibit_ids": []},
        "Kept": {"unified_title": "Brakes", "confidence_title": 0.9, "reviewed_at": AT, "reviewed_by": OTHER,
                 "_notes": "Another look: %s kept it." % OTHER, "source_exhibit_ids": []}})
    creds["Welding Certificate"][0]["reviewed_by"] = OTHER  # a record no row touches, as on the first night
    put(P("credentials.json"), creds)
    put(P("coci_articulations.json"), {"articulations": []})
    put(P("unclassified_suggestions.json"), {"suggestions": {}})
    for k, v in dict(OVERLAY="unclassified_assignments.json", SUGGEST="unclassified_suggestions.json", UT_PATH="unified_titles.json",
                     CR_PATH="credentials.json", AUDIT_PATH="exhibit_audit/latest.json", ART_PATH="coci_articulations.json",
                     PANEL_PATH="credential_review_overlay.json", OUTDIR="unclassified_fold/2026-12-01").items():
        setattr(fold, k, P(v))
    fold.ROOT = tmp
    sys.argv = ["_fold_unclassified.py", "--apply-if-safe"]
    quiet(fold.main)
    ut, creds = doc_of("unified_titles.json"), doc_of("credentials.json")
    check("(C) kb/_fold_unclassified.py: the folded titles, a revised title's note and the credential records read the label",
          ut["AWS Weld"]["reviewed_by"] == ut["Old Brakes"]["reviewed_by"] == cl.LABEL and ut["Job Title"]["reviewed_by"] == JOB
          and "a curator replaced 'Brakes'" in ut["Old Brakes"]["_notes"] and ut["Kept"]["_notes"] == "Another look: a curator kept it."
          and "Brake Systems" in creds and found(ut) == found(creds) == [], ut)
    before = read(P("unified_titles.json")), read(P("credentials.json"))
    quiet(fold.main)
    check("(C) kb/_fold_unclassified.py: a second night changes nothing",
          (read(P("unified_titles.json")), read(P("credentials.json"))) == before)

    # the AI-checked stamp
    put(P("unified_titles.json"), {
        "Sure": {"unified_title": "Sure", "confidence_title": 0.95, "classified_at": "2026-05-20", "reviewed_at": None, "reviewed_by": None},
        "Saved": {"unified_title": "Saved", "confidence_title": 0.95, "classified_at": "2026-05-20", "reviewed_at": AT, "reviewed_by": PERSON}})
    ai_checked.apply(tmp, write=True, out=lambda *_: None, names=False)
    ut = doc_of("unified_titles.json")
    check("(C) kb/exhibit_ai_checked.py: the stamp keeps the job's account and the file reads the label elsewhere",
          ut["Sure"]["reviewed_by"] == ai_checked.COHORT and ut["Saved"]["reviewed_by"] == cl.LABEL and found(ut) == [], ut)

    # the two undos: the receipt stays as it was written, and the served files carry the label
    def undone(fn, folder, name, receipt, *argv):
        """(the undo ran and left its receipt as written, or why it did not) for one undo at the command line."""
        path = os.path.join(folder, name)
        put(path, receipt)
        written = read(path)
        try:
            quiet(fn, *argv)
        except SystemExit as err:
            return False, err
        return read(path) == written, "the receipt changed"

    entry = lambda who, title: {"unified_title": title, "reviewed_by": who, "reviewed_at": AT}  # noqa: E731
    was, now = [{"issuing_agency": "X", "reviewed_by": PERSON}], [{"issuing_agency": "X", "reviewed_by": cl.LABEL}]
    for mod in (undo, rename):
        mod.CREDENTIALS, mod.UNIFIED_TITLES = P("credentials.json"), P("unified_titles.json")
        mod.ARTICULATIONS = P("coci_articulations.json")
    undo.KEY, rename.CREDENTIALS_RETIRED, rename.RETIRE_ROOT = None, P("credentials_retired.json"), tmp
    real = sys.modules.get("credential_aliases")
    sys.modules["credential_aliases"] = types.SimpleNamespace(main=lambda argv: None)  # its report is not this test's
    try:
        put(P("credentials.json"), {"New": now})
        put(P("unified_titles.json"), {"Raw": entry(cl.LABEL, "New")})
        folder = P("cred_rename_out/2026-12-01")
        ok, why = undone(undo.main, folder, "undo.json", {
            "credentials": {"New": {"before": None, "after": was}, "Old": {"before": was, "after": None}},
            "unified_titles": {"Raw": {"before": "Old", "after": "New"}}, "groups": {"New": ["Old"]}},
            [folder, "--apply", "--json-only"])
        check("(C) kb/_cred_rename_undo.py: a value only the label changed is no drift, and it goes back with the label",
              ok and doc_of("credentials.json") == {"Old": now} and doc_of("unified_titles.json") == {"Raw": entry(cl.LABEL, "Old")}, why)
        put(P("unified_titles.json"), {"Raw": entry(cl.LABEL, "New")})
        put(P("credentials.json"), {"Old": now, "New": now})
        folder = P("cred_rename_out/2026-12-01-pairs")
        ok, why = undone(rename.pairs_main, folder, "pair_undo.json", {
            "unified_titles": {"Raw": {"before": entry(PERSON, "Old"), "after": entry(PERSON, "New")}},
            "credentials_created": {"New": was}}, ["--undo-pairs", folder])
        check("(C) kb/_cred_rename_apply.py --undo-pairs: the same",
              ok and doc_of("credentials.json") == {"Old": now} and doc_of("unified_titles.json") == {"Raw": entry(cl.LABEL, "Old")}, why)
    finally:
        del sys.modules["credential_aliases"]
        if real:
            sys.modules["credential_aliases"] = real

    # the closing line of the nightly sync, on files a quiet night left unwritten
    for rel in cl.SERVED:
        put(os.path.join(tmp, *rel.split("/")), DOC)
    plain = os.path.join(tmp, "kb", "credentials.json")
    with open(plain, "w", encoding="utf-8") as f:
        json.dump(DOC, f)
    rc = quiet(cl.main, ["--apply"], tmp)
    check("(C) kb/curator_label.py --apply mends every served file, and refuses one in another layout and says so",
          rc == 1 and all((found(json.loads(read(os.path.join(tmp, *rel.split("/"))))) == []) == (rel != "kb/credentials.json")
                          for rel in cl.SERVED) and read(plain) == json.dumps(DOC))
    put(plain, DOC)
    quiet(cl.main, ["--apply"], tmp)
    stamps = {rel: os.stat(os.path.join(tmp, *rel.split("/"))).st_mtime_ns for rel in cl.SERVED}
    check("(C) kb/curator_label.py --apply writes nothing on a second run", quiet(cl.main, ["--apply"], tmp) == 0
          and stamps == {rel: os.stat(os.path.join(tmp, *rel.split("/"))).st_mtime_ns for rel in cl.SERVED})
finally:
    sys.argv = argv
    shutil.rmtree(tmp, ignore_errors=True)

# the builder's one field, run from its own source (the module itself reads the whole repository)
tree = ast.parse(read(os.path.join(ROOT, "excel_to_dashboard.py")))
fn = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == "_public_curator"]
scope = {"os": os, "sys": sys, "SCRIPT_DIR": ROOT}
exec(compile(ast.Module(body=fn, type_ignores=[]), "excel_to_dashboard.py", "exec"), scope)
check("(C) the dashboard builder's credential reference: a person reads the label, a cohort keeps its id, no one stays empty",
      [scope["_public_curator"](v) for v in (PERSON, " " + OTHER, LOGIN, cl.LABEL, JOB, None, "")]
      == [cl.LABEL] * 4 + [JOB, "", ""])
unlabeled = [f for fs in WRITERS.values() for f in fs if not re.search(
    r"curator_label\.(mend|label)\(|from curator_label import (LABEL|label|mend_text)\b", read(os.path.join(ROOT, f)))]
check("(C) each writer on the list sends what it writes through the label", not unlabeled, unlabeled)
past = json.load(open(os.path.join(ROOT, "kb", "credential_title_moves.json"), encoding="utf-8"))["report"]["review_list"]
check("(C) the record of past names (kb/credential_aliases.py) names no person at all, so it needs no label",
      past and not [r for r in past if re.search(r"@|\bby (Sam|a curator|[A-Z][a-z]+ [A-Z])", r["words"])], [r["words"] for r in past][:3])
build = read(os.path.join(ROOT, "scripts", "daily_build.sh"))
line = build.find("\npython3 kb/curator_label.py --apply")
check("(C) the nightly build closes its curation sync with the label, after the last script that writes one of the files and "
      "before the pipeline reads them", max(build.rfind("\n%s kb/%s.py" % (py, w)) for py in ("python", "python3", "  python")
                                            for w in ("_apply_curation", "_apply_canonical_subj4", "_apply_credential_review",
                                                      "_apply_unclassified_triage", "_fold_unclassified", "exhibit_ai_checked"))
      < line < build.find("\npython excel_to_dashboard.py"), line)


# ── (D) the served files ─────────────────────────────────────────────────────────────────────────────────────────
# The nightly build writes seven of these files. The course overlay tells whether this tree is one it has built with the
# rule: there, every served file is read as it stands. On another tree a file the build writes is read through the rule,
# as the build's closing step does, unless it carries the label already; a file no job writes is read as it stands.
REFERENCE = "credential_reference_data.js"
BY_HAND = ("kb/credential_merges.json",)


def served(rel):
    text = read(os.path.join(ROOT, rel))
    return json.loads(text[text.index("{"):text.rindex("}") + 1] if rel.endswith(".js") else text)


docs = {rel: served(rel) for rel in cl.SERVED + (REFERENCE,) if os.path.exists(os.path.join(ROOT, rel))}
check("(D) every served file is there to read", sorted(docs) == sorted(cl.SERVED + (REFERENCE,)), sorted(docs))
ran = any((e or {}).get("reviewed_by") == cl.LABEL for e in docs["kb/coci_curation.json"]["curations"].values())


def carries(doc):
    if isinstance(doc, list):
        return any(carries(v) for v in doc)
    return isinstance(doc, dict) and any((k in cl.FIELDS and v == cl.LABEL) or carries(v) for k, v in doc.items())


for rel, doc in sorted(docs.items()):
    if ran or rel in BY_HAND or carries(doc):
        bad = found(doc)
        check("(D) %s names no account in a reviewer field or a note" % rel, not bad, "%d, the first at %s" % (len(bad), bad[:3]))
    else:
        bad = found(cl.mend(doc))
        check("(D) %s: the next nightly run leaves no account in it" % rel, not bad, "%d, the first at %s" % (len(bad), bad[:3]))
# The label changes the words a value holds and never whether a person saved it.
SAVED_BY = re.compile(r'"(?:reviewed_by|by|validated_by|curated_by)": "([^"]*)"')


def persons(doc):
    return sum(1 for v in SAVED_BY.findall(json.dumps(doc)) if _flags.is_person(v))


people = {rel: (persons(doc), persons(cl.mend(doc))) for rel, doc in docs.items()}
check("(D) the same number of saves reads as a person's before and after the label, file by file",
      all(a == b for a, b in people.values()) and people["kb/coci_curation.json"][0] > 0, people)

# Every other published data file, by the same fields. A plan dated before this rule is history and is not read here.
DATED = re.compile(r"kb/cred_rename_plans/(\d{4}-\d\d-\d\d)_")
RULE_DAY = "2026-12-28"
publish, withhold = [], []
for ln in read(os.path.join(ROOT, ".github", "pages_allowlist.txt")).splitlines():
    kind, _, path = ln.partition(" ")
    if kind in ("publish", "publish?"):
        publish.append(path.strip())
    elif kind == "withhold":
        withhold.append(path.strip())
FIELD = re.compile(r'"(%s)"\s*:\s*"([^"\\]*@[^"\\]*)"' % "|".join(sorted(cl.FIELDS)))
others = {}
for p in publish:
    top = os.path.join(ROOT, p)
    paths = [p] if os.path.isfile(top) else [os.path.relpath(os.path.join(d, n), ROOT) for d, _, ns in os.walk(top) for n in ns]
    for rel in paths:
        dated = DATED.match(rel)
        if not rel.endswith((".json", ".js")) or rel in docs or (dated and dated.group(1) < RULE_DAY) or any(
                rel == w or rel.startswith(w + "/") or ("*" in w and fnmatch.fnmatch(rel, w) and p != rel) for w in withhold):
            continue
        hits = [m.group(1) for m in FIELD.finditer(read(os.path.join(ROOT, rel))) if names_someone(m.group(2))]
        if hits:
            others[rel] = len(hits)
check("(D) no other published data file names an account in one of these fields", not others, others)

# Files that say in a sentence who ruled or where a value came from: read whole, so no account stands anywhere in them.
WHOLE = ("kb/cer_procedures.json", "kb/college_short_names.json", "kb/credential_merges.json", "kb/credential_title_moves.json",
         "kb/exhibits_review.json", "kb/reference/esl_level_sets.json", "kb/status/exhibit.json")
told = {rel: sum(1 for a in ADDRESS.findall(read(os.path.join(ROOT, rel))) if names_someone(a)) for rel in WHOLE}
check("(D) the files that say who ruled in a sentence name no account anywhere", not any(told.values()), told)

n = len(results)
print("\n%d/%d checks passed" % (sum(results), n))
sys.exit(0 if all(results) else 1)
