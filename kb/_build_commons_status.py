#!/usr/bin/env python3
"""_build_commons_status.py — the Commons tab's figures, read from the committed files.

Sam, 2026-10-18 20:10Z: "Build it as a tab now. I can live without the words on the cards —
pretty self explanatory and I am the main user." Each common reference's row in the mock-up's
shape (docs/visuals/2026-10-18-commons-mockup.html): the complete pair with the test behind it,
the known issues each naming its owner, the settled procedures, and the machine stamp. The
session side of a row (the next step, the calls waiting on Sam, the session stamp) stays in
kb/status/<project>.json, written at checkpoints; this file is the machine side.

Runs daily from daily-dashboard.yml after the builds it reads, and writes kb/status/commons.json,
which commons.js reads. A figure a source cannot supply is null beside its error, never a zero
(the S343 rule), so the tab says "could not be read" where the file could not.

Usage, from the repo root:
  python3 kb/_build_commons_status.py [--root DIR] [--out PATH] [--quiet] [--if-changed]

--if-changed leaves the file as it stands when only its written_at would move, so the job on main that rebuilds the
Commons files after each merge and each day (commons-data-main.yml) commits nothing on a quiet tree.
"""
import argparse
import datetime as dt
import glob
import json
import os
import re
import sys
import tempfile
import traceback

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exhibit_ai_checked as AIC  # noqa: E402
import who_gives_credit  # noqa: E402
from _build_exhibits_related import reference_rows, worked_on  # noqa: E402
from credential_key import credential_key  # noqa: E402

SCHEMA = 1
OUT = "kb/status/commons.json"
# Sam, 2026-12-02 (3:31 AM PT, relayed by COBIx to S764): nothing waits without a visible reason, owner and recheck date.
# An issue that names no computed recheck takes this one; the queue and the stall list carry it beside the owner.
RECHECK_DEFAULT = "2026-12-09"
# The person's part of a waiting row names the role, never a person (2026-12-14: public pages carry no one's name in
# an owner; the words are the same for every viewer). CURATOR_OWNER also reads an older run log's "Sam (...)" owner.
CURATOR = "CPL curator"
CURATOR_OWNER = re.compile(r"^(CPL curator|Sam)\b")


def iso_now():
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).isoformat().replace("+00:00", "Z")


def load_json(root, rel):
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        return json.load(f)


def js_object(root, rel):
    """The one JSON object a data .js file assigns (coci_programs_data.js and its kin)."""
    with open(os.path.join(root, rel), encoding="utf-8") as f:
        s = f.read()
    return json.loads(s[s.index("{"):s.rindex("}") + 1])


def figure(fn):
    """A figure, or null with the error that kept it from being read."""
    try:
        return {"n": fn(), "error": None}
    except Exception as e:  # noqa: BLE001 — every failure must land in the file, not stop the build
        return {"n": None, "error": "%s: %s" % (type(e).__name__, e)}


def exists(root, rel):
    return os.path.exists(os.path.join(root, rel))


def fmt(n):
    return "" if n is None else format(n, ",") if isinstance(n, int) else str(n)


# ── Program Requirements ──────────────────────────────────────────────────────────────────
# The college names COCI prints against the harvest's names, where a rule does not reach.
COLLEGE_NAMES = {
    "Los Angeles Pierce College": "L.A. PIERCE", "Los Angeles Harbor College": "L.A. HARBOR",
    "East Los Angeles College": "EAST L.A.", "Los Angeles Southwest College": "L.A. SOUTHWEST",
    "Los Angeles City College": "L.A. CITY", "Los Angeles Mission College": "L.A. MISSION",
    "Los Angeles Trade Technical College": "L.A. TRADE-TECH", "Los Angeles Valley College": "L.A. VALLEY",
    "West Los Angeles College": "WEST L.A.", "City College of San Francisco": "SAN FRANCISCO CITY",
    "Cañada College": "CANADA", "CaÃ±ada College": "CANADA", "MiraCosta College": "MIRA COSTA",
    "Santa Rosa Junior College": "SANTA ROSA", "Modesto Junior College": "MODESTO", "Madera College": "Madera",
    "San Bernardino Valley College": "SAN BERNARDINO", "Calbright College Credit": "CALBRIGHT",
    "San Diego College of Continuing Education": "SAN DIEGO ADULT",
    "North Orange Continuing Education": "NORTH ORANGE ADULT",
}


def coci_name(name, cols):
    u = re.sub(r"\s+", " ", name.upper()).strip()
    for c in (u, re.sub(r"\s*COMMUNITY COLLEGE$", "", u).strip(), re.sub(r"\s*COLLEGE$", "", u).strip(),
              re.sub(r"^COLLEGE OF (THE )?", "", u).strip()):
        if c in cols:
            return c
    hit = COLLEGE_NAMES.get(name)
    return hit if hit in cols else None


def record_passes(d):
    """The three machine checks, as program_record_machine_pass reads them."""
    sc = d.get("score") or {}
    return ((sc.get("coverage") or {}).get("pass") is True and (sc.get("invented") or {}).get("pass") is True
            and (sc.get("arithmetic") or {}).get("status") in ("equal", "unstated"))


def row_requirements(root):
    j = js_object(root, "coci_programs_data.js")
    cols, statuses, rows = j["colleges"], j["statuses"], j["rows"]
    active_ix = statuses.index("Active")
    active = set((cols[r[0]], str(r[1])) for r in rows if r[6] == active_ix)
    files = (sorted(glob.glob(os.path.join(root, "kb/program_requirements_college/*/records/*.json")))
             + sorted(glob.glob(os.path.join(root, "kb/program_requirements_pilot/records/*.json"))))
    recs = {}
    for f in files:
        with open(f, encoding="utf-8") as fh:
            d = json.load(fh)
        if d.get("error") or not isinstance(d.get("record"), dict):
            continue   # a call that failed filed no read (S647): the program is unread, not failing
        recs.setdefault((d.get("college"), str(d.get("control_number"))), d)
    colleges = sorted(set(c for c, _ in recs))
    names = {c: coci_name(c, cols) for c in colleges}
    unmapped = [c for c, n in names.items() if not n]
    if unmapped:
        raise ValueError("harvest colleges COCI does not name: " + ", ".join(unmapped))
    by_key = {(names[c], cn): d for (c, cn), d in recs.items()}
    with_record = [k for k in active if k in by_key]
    complete = [k for k in with_record if record_passes(by_key[k])]
    failing = len(with_record) - len(complete)
    unread = len(active) - len(with_record)
    starts = []
    for f in glob.glob(os.path.join(root, "kb/program_requirements_college/*/capture.json")):
        with open(f, encoding="utf-8") as fh:
            s = json.load(fh).get("started")
        if s:
            starts.append(s)
    tab = "#program-requirements"
    # A person's Confirm in CPL Pathways sets the record's checked flag live (program_requirement_records); the
    # daily sync (kb/_sync_program_checked.py) commits which ones, without the person's address.
    chk = figure(lambda: set((names.get(r[0]) or coci_name(r[0], cols), str(r[1])) for r in
                             load_json(root, "kb/status/program-requirements-checked.json")["checked"]))
    checked = chk["n"]
    return {
        "key": "requirements", "title": "Program Requirements", "tab": tab,
        # Every Commons action opens the reference's List (Sam, 2026-11-03: "open the List view as the default for all
        # the commons actions"), on the filter a count names where the List has one.
        "links": [{"href": tab + "/list", "text": "Open the tab"}],
        "status_file": "kb/status/program-requirements.json" if exists(root, "kb/status/program-requirements.json") else None,
        "pair": [{"n": len(complete), "of": len(active),
                  "words": "complete at %d colleges" % len(set(c for c, _ in complete)), "open": tab + "/list"}],
        "tests": ["machine-checked"],
        "issues": [
            {"n": failing, "words": "active programs whose record fails a check", "owner": "the college's reading procedure", "carry": "routine", "open": tab + "/list/fail"},
            {"n": unread, "words": "active programs with no record yet", "owner": "the harvest", "carry": "routine", "open": tab + "/list/unread"},
        ] + blocked_hunt_issues(root),
        "procedures": [
            {"n": len(colleges), "words": "reading procedures, one per college read, versioned", "open": tab},
            {"words": "A misread is fixed in the procedure, and the records it touched are reread together"},
            {"words": "Counted from the records committed at the last checkpoint; the tab reads the harvest live, so between checkpoints its figures run ahead of these"},
        ],
        "machine": {"what": "the last college read", "at": max(starts) if starts else None, "every_hours": None},
        "facts": {"active": len(active), "complete": len(complete), "failing": failing, "unread": unread,
                  "records": len(recs), "colleges": len(colleges),
                  "outside_active": sum(1 for k in by_key if k not in active),
                  "confirmed": len(checked) if checked is not None else None,
                  "confirmed_complete": sum(1 for k in complete if k in checked) if checked is not None else None},
        "sources": ["coci_programs_data.js", "kb/program_requirements_college/*/records/*.json",
                    "kb/program_requirements_pilot/records/*.json", "kb/program_requirements_college/*/capture.json",
                    "kb/status/program-requirements-checked.json"],
    }


# ── One pair per row (Sam, 2026-11-30, 6:45 AM PT ruling; S758) ─────────────────────────────
# A person's confirm is a back-end score input, never a front-end success or progress measure: each row writes its
# first pair alone, and the confirmed counts stay in facts (facts.confirmed and its kin) for the score. The second
# pair Sheet 160 added (2026-11-03) is no longer written, and no pair's words split a person from a cohort.


# ── Common Exhibit Reference ──────────────────────────────────────────────────────────────
def is_cohort(who):
    """A review stamp's reviewer: a session or procedure cohort ends in @bot; a person is the rest."""
    return str(who or "").endswith("@bot")


def receipt_time(v):
    """A receipt's `at` writes the time part with hyphens (2026-10-18T17-37-29Z); the ISO form."""
    m = re.match(r"^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})Z$", str(v or ""))
    return "%sT%s:%s:%sZ" % m.groups() if m else v


def left_map_counts(root):
    """The local exhibit titles MAP no longer lists in this exact spelling, from kb/exhibit_left_map.json, beside the
    decisions in force in kb/left_map_decisions.json (kb/_apply_left_map.py writes it nightly from kb_curation; a
    missing file means no decision has been recorded yet). A decision from any reviewer, a person or a session cohort,
    takes its title out of `open`. `still_used`: named on a course-credit listing or a Common CR worklist row."""
    titles = load_json(root, "kb/exhibit_left_map.json")["titles"]
    try:
        decided = load_json(root, "kb/left_map_decisions.json").get("decisions") or {}
    except FileNotFoundError:
        decided = {}
    open_ = [t for t in titles if t not in decided]
    return {"titles": len(titles), "decided": len(titles) - len(open_), "open": len(open_),
            "still_used": sum(1 for v in titles.values() if (v or {}).get("used")),
            "open_still_used": sum(1 for t in open_ if (titles[t] or {}).get("used"))}


def row_exhibit(root):
    # The Exhibits tab carries the reference's queue now (Sam, Open Asks Sheet 148, 2026-10-31: link-retire);
    # the counts open its routes. Titles that left MAP stay at the CER's address, which still opens, until Exhibits
    # carries them; the procedures moved to Exhibits' Rules view, which lists every one (2026-11-03).
    tab = "#commons/lists/exhibits"
    ut = load_json(root, "kb/unified_titles.json")
    # A save on a credential is the review of each title under it (the old Exhibits list's rule, exhibits.js listStamp; Sam,
    # 2026-12-26), as the Exhibits list of College Collections reads it: a person's save (2) outranks a batch's (1).
    saved_on = worked_on(reference_rows(root))
    by_save = {id(v): saved_on.get(v.get("unified_title"), 0) for v in ut.values()}
    stamped = [v for v in ut.values() if v.get("reviewed_at") or by_save[id(v)]]
    person = sum(1 for v in stamped if by_save[id(v)] == 2 or v.get("reviewed_at") and not is_cohort(v.get("reviewed_by")))
    cohort = len(stamped) - person
    # Ruling D13 (Sam's Dec 16 Commons rulings): the nightly AI-checked stamp on May-classified titles counts as partial
    # credit on this measure, at the one weight the course auditor reads; it stays inside `cohort` and `stamped`.
    ai_checked = sum(1 for v in stamped if AIC.is_ai_checked(v) and not by_save[id(v)])
    ai_weight = AIC.ai_checked_weight()
    credited = AIC.credited(len(stamped), ai_checked, ai_weight)
    creds = load_json(root, "kb/credentials.json")
    records = [r for lst in creds.values() for r in (lst if isinstance(lst, list) else [lst])]
    rec_stamped = sum(1 for r in records if r.get("reviewed_at"))
    # The local exhibit titles MAP no longer lists in this exact spelling (kb/exhibit_left_map.json, built from the
    # auditor's stale_kb_entry cards), counted only while no decision is saved for them (Sam, 2026-12-15: all 374 kept,
    # "he doesn't want any of them disregarded or relabeled"). A keep stays under its canonical CER title.
    lm = figure(lambda: left_map_counts(root))
    left = {"n": (lm["n"] or {}).get("open") if lm["n"] is not None else None, "error": lm["error"]}
    lmc = lm["n"] or {}
    # The auditor's own tallies, for the tab's Progress view (S436): the titles MAP carries today,
    # the ones with no identity yet, and the classifier's title confidence below 0.80 and 0.60.
    stats = figure(lambda: load_json(root, "kb/exhibit_audit/latest.json")["stats"])
    # The universe is every title in the reference plus the titles MAP carries with no entry yet (the auditor's
    # unclassified backlog): a procedure that classifies a backlog title writes it already stamped, so a universe of
    # the reference's keys alone grew by exactly the day's stamps and its remaining work could never fall
    # (q-exhibit-universe-grows-with-stamps-s661; d-exhibit-universe-includes-map-backlog-s662).
    # The audit and the reference are written at different times: a backlog title the audit counted may already be a
    # key here, so take the larger of the two readings rather than their sum (COBIx on #3378, point 1).
    st_ = stats["n"] or {}
    backlog = st_.get("unclassified_in_map") or 0
    universe = max(len(ut), (st_.get("total_raw_titles") or 0) + backlog)
    bands = (stats["n"] or {}).get("title_confidence_bands") or {}
    below_60 = sum(bands.get(b, 0) for b in ("0.40-0.59", "<0.40")) if bands else None
    below_80 = below_60 + bands.get("0.60-0.79", 0) if bands else None
    run = figure(lambda: load_json(root, "kb/cer_procedures_out/latest.json"))
    held_n, held_why, conflicts = None, "", None
    if run["n"] is not None:
        held = [e for e in run["n"].get("needs_you", []) if e.get("kind") != "conflict"]
        conflicts = sum(1 for e in run["n"].get("needs_you", []) if e.get("kind") == "conflict")
        why = {}
        for e in held:
            k = re.sub(r" \(\d\.\d+\)$", "", str(e.get("why", ""))).split(" (")[0]
            why[k] = why.get(k, 0) + 1
        held_n = len(held)
        held_why = ", ".join("%s %d" % (k, n) for k, n in sorted(why.items(), key=lambda kv: -kv[1]))
    procs = figure(lambda: [p for p in load_json(root, "kb/cer_procedures.json")["procedures"] if p.get("on")])
    kinds = {}
    for p in (procs["n"] or []):
        kinds[p.get("kind")] = kinds.get(p.get("kind"), 0) + 1
    saves = sorted(glob.glob(os.path.join(root, "kb/cer_procedures_out/saved/saved_*.json")))
    saved_at = None
    if saves:
        with open(saves[-1], encoding="utf-8") as f:
            saved_at = receipt_time(json.load(f).get("at"))
    folds = sorted(glob.glob(os.path.join(root, "kb/unclassified_fold/*/report.json")))
    fold_at = None
    if folds:
        with open(folds[-1], encoding="utf-8") as f:
            fold_at = json.load(f).get("_generated_at")
    stamps = [t for t in (saved_at, fold_at) if t]
    # Credentials with no Common SUBJ (Sam, in session 2026-11-11: "many of the exhibits don't have a subj"): the
    # subject fill (kb/_exhibit_subject_fill.py, nightly in cer-procedures.yml) counts what is left; routine, so the
    # day history carries its trend and a count that stops shrinking surfaces as stalled.
    nosubj = figure(lambda: load_json(root, "kb/exhibit_subject_out/worklist.json"))
    # Sam's Exhibits review list and "nothing comes back by accident" as a number (COBIx, issue comment 6827701373,
    # points 1 and 2): the renamed titles a person should look at, and the returned titles no one acknowledged in
    # kb/returned_titles_acknowledged.json (target 0). Both from the resolver's report (kb/credential_aliases.py), the
    # file the Review view's list is built from.
    moves = figure(lambda: load_json(root, "kb/credential_title_moves.json")["report"])
    mv = moves["n"] or {}
    review_n = len(mv["review_list"]) if moves["n"] is not None and "review_list" in mv else None
    # A past name whose exhibit is in use under a newer name is a record, never work (Sam, 2026-12-29: "Shouldn't we be clear
    # that they are only on here in case something needs to be restored?"): only one that no exhibit carries today counts.
    lost_n = sum(1 for r in mv["review_list"] if not r.get("now", r)) if review_n is not None else None
    unack_n = len(mv["unacknowledged"]) if moves["n"] is not None and "unacknowledged" in mv else None
    review_err = moves["error"] or (None if review_n is not None else "the report has no review list")
    return {
        "key": "exhibit", "title": "Common Exhibit Reference", "tab": tab,
        # The card opens the Exhibits list of College Collections, held titles and the fold's conflicts included.
        "links": [{"href": tab, "text": "Open Exhibits"}],
        "status_file": "kb/status/exhibit.json" if exists(root, "kb/status/exhibit.json") else None,
        "pair": [{"n": credited, "of": universe,
                  "words": "titles carry a review stamp%s%s; %s credentials, %s of %s records stamped"
                           % (" (%s AI-checked, each counted at %s)" % (fmt(ai_checked), ai_weight) if ai_checked else "",
                              ", counting %s titles MAP carries with no entry yet" % fmt(backlog) if backlog else "",
                              fmt(len(creds)), fmt(rec_stamped), fmt(len(records))), "open": tab}],
        "tests": ["curator-stamped", "procedure-settled"],
        # An issue that reads zero has nothing in it and is left out; an unread one (null, its error) stays.
        # The fold's conflicts read 0 after the CER procedures run of 2026-11-01 14:34Z (dd95a03f).
        "issues": [i for i in [
            {"n": held_n, "words": "titles held for a person", "owner": "a curator" + (" (" + held_why + ")" if held_why else ""),
             "carry": "unsure", "open": "#commons/lists/exhibits/titles", "error": run["error"]},
            {"n": conflicts, "words": "saved assignments the fold holds", "owner": "a curator (a human-reviewed classification stands)",
             "carry": "unsure", "open": "#commons/lists/exhibits/titles", "error": run["error"]},
            # Said so a reader knows the job (Sam, 2026-11-04: "I keep seeing those 622 mentioned but don't know what to do
            # with them, so if you can clarify on the commons card or link, that would help").
            {"n": (nosubj["n"] or {}).get("no_subject") if nosubj["n"] is not None else None,
             "words": "credentials with no Common SUBJ" + (
                 " (%s exhibits); the nightly subject fill takes what courses and issuer families settle, the rest wait "
                 "on a person in the worklist" % fmt((nosubj["n"] or {}).get("left_exhibits")) if nosubj["n"] else ""),
             # Sam, 2026-12-02 (S764): an owner and a recheck date on every waiting row; the person's part is curation.
             "owner": CURATOR + " (curate each one the nightly subject fill leaves, in kb/exhibit_subject_out/worklist.json)",
             "recheck_on": RECHECK_DEFAULT,
             "carry": "routine", "open": tab + "/job/nosubj", "error": nosubj["error"]},
            {"n": left["n"], "words": "local exhibit titles MAP no longer lists in this exact spelling, with no decision "
                                      "yet%s: each stays under its canonical CER title while it waits; keep, move or "
                                      "remove each link" % (
                                          " (%s of them still named on a course-credit listing or a Common CR worklist "
                                          "row)" % fmt(lmc.get("open_still_used")) if lm["n"] is not None else ""),
             "owner": CURATOR + " (keep, move or remove each link; the local title never changes)",
             "recheck_on": RECHECK_DEFAULT,
             "carry": "keep_call", "open": None, "error": left["error"]},
            {"n": lost_n,
             "words": "past names that no exhibit carries today, of %s past names on record; %s unacknowledged returned "
                      "titles (target 0)" % (fmt(review_n), fmt(unack_n)) if review_n is not None
                      else "past names that no exhibit carries today",
             "owner": "a curator (kb/credential_title_moves.json)",
             "carry": "keep_call", "open": "#commons/lists/exhibits/renamed", "error": review_err},
            # Its own line only above zero: the S343 rule (no figure is a bare zero, tests/commons_status_build_test.py)
            # drops a zero line, so the review list's words carry the 0 and facts.returned_unacknowledged holds it.
            {"n": unack_n, "words": "unacknowledged returned titles, target 0: titles back in the reference with no "
                                    "record of who brought each back or why; retire one, or add it to "
                                    "kb/returned_titles_acknowledged.json",
             "owner": "a curator", "carry": "keep_call", "open": "#commons/lists/exhibits/renamed", "error": review_err},
        ] if i["n"] != 0],
        "procedures": [
            {"n": len(procs["n"]) if procs["n"] is not None else None,
             "words": "in force: %d rules applied by code, %d read by the classifier" % (kinds.get("rule", 0), kinds.get("guidance", 0))
             if procs["n"] is not None else "in force", "open": "#exhibits/rules", "error": procs["error"]},
            {"words": "A procedure's saves undo together"},
            {"words": "Counted from the nightly procedures run; the tab's Progress view also lists its own queues (another look, rules to turn on) and drops a title from them the moment a person decides it"},
        ],
        "machine": {"what": "the saving run and the fold", "at": max(stamps) if stamps else None, "every_hours": 24},
        "facts": {"titles": len(ut), "backlog": backlog, "stamped": len(stamped), "person": person, "cohort": cohort, "credentials": len(creds),
                  "ai_checked": ai_checked, "ai_checked_weight": ai_weight, "credited": credited,
                  "confirmed": person,
                  "records": len(records), "records_stamped": rec_stamped, "saved_at": saved_at, "fold_at": fold_at,
                  "map_titles": (stats["n"] or {}).get("map_titles_in_current_dataset"),
                  "unclassified": (stats["n"] or {}).get("unclassified_in_map"),
                  "left_map": left["n"], "left_map_titles": lmc.get("titles"), "left_map_decided": lmc.get("decided"),
                  "left_map_still_used": lmc.get("still_used"), "left_map_open_still_used": lmc.get("open_still_used"),
                  "below_80": below_80, "below_60": below_60,
                  "no_subject": (nosubj["n"] or {}).get("no_subject") if nosubj["n"] is not None else None,
                  "review_list": review_n, "past_names_no_exhibit": lost_n, "returned_unacknowledged": unack_n},
        "sources": ["kb/unified_titles.json", "kb/credentials.json", "kb/exhibit_audit/latest.json",
                    "kb/cer_procedures_out/latest.json", "kb/cer_procedures.json", "kb/cer_procedures_out/saved/",
                    "kb/unclassified_fold/*/report.json", "kb/exhibit_subject_out/worklist.json",
                    "kb/credential_title_moves.json", "kb/returned_titles_acknowledged.json",
                    "kb/exhibit_left_map.json", "kb/left_map_decisions.json"],
    }


# ── Common Course Reference ───────────────────────────────────────────────────────────────
def row_course(root):
    # SkyView alone (Sam, 2026-10-18 20:46Z: "SkyView alone, since CCR is included as part of it"): the row's
    # home and every count open the map; the list tab (#unified-courses) left the menu the same minute. The Courses
    # List joined as a second word (Sam, 2026-11-01: "WE have the COCI lookup tab in COBI...maybe courses in that?"):
    # COCI Lookup's Courses view, every local course banded by its M-ID. SkyView stays the home.
    # The List first, SkyView beside it (Sam, 2026-11-04: "I want to be able to use list or skyview. Skyview is still
    # too buggy to make the main workspace"): the row's home, its links and its pair open the Courses List; SkyView is
    # the second word, and each band of the List opens its common course there.
    sky = "https://cpl-initiative.github.io/cpl-project-tracker/prototype/skyview.html"
    tab = "#coci-lookup/courses"
    A = load_json(root, "kb/row_audit/latest.json")
    st, fr, tags = A["stats"], A["stats"]["faculty_readiness"], A["stats"]["tag_counts"]
    cap = figure(lambda: round(1 - A["_faculty_weights"]["discipline"] * (1 - A["_field_state_score"]["seed-untouched"]), 2))
    canvas = figure(lambda: load_json(root, "prototype/ccr_universe.json"))
    today = figure(lambda: js_object(root, "unified_courses_standalone.js"))
    cv = canvas["n"] or {}
    counts = cv.get("counts") or {}
    # Confirmed by a person (Sam, Sheet 160, 2026-11-03: "The personal confirmation is an attribute we can give the
    # reference when it occurs and we can then count confirmed CCRs"): a scored card whose SkyView save in the curation
    # overlay (kb/coci_curation.json, synced from kb_curation) names a person, never a cohort. Complete stays the
    # auditor's ready; this count sits beside it. The overlay keeps the latest reviewer a card, so a cohort save made
    # after a person's reads as the cohort's: the count is a floor.
    conf = figure(lambda: confirmed_cards(root, A))
    # Discipline in doubt (Sam, 2026-11-09: "make a built in way for me to rule on them so our procedures can be adjusted
    # to handle similar edge cases"): the active discipline's cards the daily re-check could not settle
    # (kb/_ccr_seed_recheck_dryrun.py --doubt). A ruled card is curated, so the next run leaves it out.
    doubt = figure(lambda: load_json(root, "kb/ccr_doubt.json"))
    dn = doubt["n"] or {}
    # Disciplines to confirm (Sam, 2026-12-16: "no priority item asks Sam for it, because the 'Discipline in doubt' job
    # only fires off kb/ccr_doubt.json, which is empty"): the cards carrying the auditor's seed-untouched tag, by the
    # common subject each carries, batch 1 first, with the subject rulings whose statewide filing is owed (kb/_disciplines_to_confirm.py).
    # The Priority List's Disciplines to confirm and statewide filing owed jobs read it; null when it cannot be built.
    def to_confirm():
        import _disciplines_to_confirm
        return _disciplines_to_confirm.build(root)
    confirm = figure(to_confirm)
    procedures = [
        {"n": counts.get("identities"), "words": "identities and %s stand-alone courses on the canvas (the %s layout)%s"
         % (fmt(counts.get("stand_alone")), str(cv.get("_generated_from", ""))[:10],
            "; %s stand-alone in today's build" % fmt(len(today["n"]["rows"])) if today["n"] else ""),
         "open": sky, "error": canvas["error"]},
        {"words": "TOP is a last-in-line signal; an identity keeps one record across its unit range; a stored id resolves through the alias chain"},
        {"words": "Re-mints follow the playbook, one cron window each"},
    ]
    # Kept, not counted (Sam, 2026-11-17: "flag the record, never delete it; take flagged records out of counts,
    # waiting piles, to-dos and fetch plans"): the cards a flag leaves out of every figure on this card, still on the
    # Courses List with their note (kb/_flags.py).
    kept = st.get("kept_not_counted") or {}
    if kept:
        procedures.append({"n": sum(kept.values()),
                           "words": "cards kept for the record and left out of these counts: %s merged, %s retired, "
                                    "%s inactive, %s not applicable" % (fmt(kept.get("merged", 0)), fmt(kept.get("retired", 0)),
                                                                        fmt(kept.get("inactive", 0)), fmt(kept.get("not_applicable", 0))),
                           "open": tab})
    return {
        "key": "course", "title": "Common Course Reference", "tab": tab,
        "links": [{"href": tab, "text": "Open the Courses List"}, {"href": sky, "text": "Open SkyView"},
                  {"href": "#coci-lookup/progress", "text": "Open Progress"}],
        "status_file": "kb/status/course.json" if exists(root, "kb/status/course.json") else None,
        "pair": [{"n": fr.get("ready", 0), "of": st["total_cards"],
                  "words": "cards the auditor scores 0.85 or better; %s at needs review, %s at needs repair, %s not ready"
                           % (fmt(fr.get("needs_review", 0)), fmt(fr.get("needs_repair", 0)), fmt(fr.get("not_ready", 0))),
                  "open": tab}],
        "tests": ["scored by the auditor"],
        # A known issue with nothing in it is not an issue (as on the Subjects row): once every description doubt card
        # is ruled (Sam's rulings through 2026-12-03 left 0), that line leaves the card, never a bare zero; the doubt
        # file keeps the measure.
        "issues": [i for i in [
            {"n": tags.get("seed_untouched_discipline"), "words": "common courses (cards) carry a discipline no seed has touched, capped at %s" % (cap["n"] if cap["n"] is not None else "0.79"),
             "owner": "the Common Subjects reference", "carry": "no_procedure", "open": "#coci-lookup/list/seedless"},
            # The queue counts the description's cards alone: TOP is no person's item (Sam, 2026-11-04). The job also
            # lists the cards only TOP doubts, labeled as such, because Sam asked to see them (2026-11-09).
            {"n": (dn.get("counts") or {}).get("description") if doubt["n"] else None,
             "words": "common courses (cards) whose catalog description reads as another discipline than the one they carry (%s)"
                      % (dn.get("discipline") or "the active discipline"),
             "owner": CURATOR + " (rule on each and say why; a reason marked for similar cards becomes a procedure)",
             "carry": "unsure", "open": "#coci-lookup/list/doubt", "error": doubt["error"]},
            {"n": tags.get("unit_anomaly"), "words": "common courses (cards) with a unit anomaly", "owner": "a curator (an identity keeps its unit range)", "carry": "no_procedure", "open": "#coci-lookup/list/units"},
            # TOP and discipline disagreements are no person's item (Sam, 2026-11-04: "I'm not generally worried about
            # TOP disagreement as those are input unchecked by colleges. CIP from the COCI programs records should be
            # more dependable"; Rule 7, TOP is last in line). The count stays in facts.tags for the Progress page.
            {"n": tags.get("blank_description"), "words": "common courses (cards) with a blank catalog description", "owner": "the colleges' COCI entries", "carry": "routine", "open": "#coci-lookup/list/nodesc"},
        ] if i.get("n") != 0],
        "procedures": procedures,
        "machine": {"what": "the auditor", "at": A.get("_generated_at"), "every_hours": 24},
        "facts": {"total": st["total_cards"], "ready": fr.get("ready", 0), "needs_review": fr.get("needs_review", 0),
                  "needs_repair": fr.get("needs_repair", 0), "not_ready": fr.get("not_ready", 0), "cap": cap["n"],
                  # The cards at 90 or better, and what the curation receipts moved (S819; the rulings of Dec 15 and
                  # Dec 16, 2026): the auditor's own two scorings, with and without the receipts. Absent from an
                  # audit written before the rescore, and the card then says nothing about it.
                  "at_90": (st.get("score_counts") or {}).get("at_90"),
                  "receipt_credit": st.get("receipt_credit"),
                  "kept_not_counted": dict(kept),
                  "confirmed": conf["n"]["confirmed"] if conf["n"] else None,
                  "confirmed_ready": conf["n"]["ready"] if conf["n"] else None,
                  "confirmed_kept": conf["n"]["kept"] if conf["n"] else None,
                  "to_confirm": confirm["n"], "to_confirm_error": confirm["error"],
                  # One count a tag, each a card carrying it (the auditor counts a card once): COCI Lookup's Progress
                  # view reads these for its three questions, so the page and this card share one read (S559).
                  "tags": {k: tags.get(k) for k in ("blank_description", "discipline_title_mismatch", "blank_discipline",
                           "seed_untouched_discipline", "top_discipline_disagreement", "unit_anomaly")}},
        "sources": ["kb/row_audit/latest.json", "kb/coci_curation.json", "prototype/ccr_universe.json",
                    "unified_courses_standalone.js", "kb/ccr_doubt.json"]
                   + [x for x in (confirm["n"] or {}).get("sources") or [] if x != "kb/row_audit/latest.json"],
    }


def confirmed_cards(root, A):
    """The auditor's cards a person has saved in SkyView or COBI: {confirmed, ready} (ready = confirmed and scoring
    ready). A card counts when a person's save is keyed on it (its title, discipline, its own placement) or places a
    course into it (the save's merge_into target, Sam 2026-11-03: "yes"). A save naming no card the audit carries
    counts nowhere."""
    cur = load_json(root, "kb/coci_curation.json").get("curations") or {}
    hit = set()
    for k, v in cur.items():
        if not isinstance(v, dict) or not v.get("reviewed_by") or is_cohort(v.get("reviewed_by")):
            continue
        hit |= {t for t in (k, v.get("merge_into")) if t}
    # Counted in cards, the page's one denominator: distinct cards no flag takes out of the counts (Sam, 2026-11-17:
    # flag the record, never delete it), so a merge target's Course and Unified rows count once, ready when either is.
    # A confirmed card a flag keeps out (most are merges a person made) is counted beside the pair, by its first flag.
    ready, kept = {}, {}
    for r in A.get("rows") or []:
        if r.get("id") not in hit:
            continue
        if r.get("nc"):
            kept.setdefault(r["id"], (r.get("fl") or ["flagged"])[0])
        else:
            ready[r["id"]] = ready.get(r["id"], False) or r.get("fr") == "ready"
    by_kind = {}
    for cid, k in kept.items():
        if cid not in ready:
            by_kind[k] = by_kind.get(k, 0) + 1
    return {"confirmed": len(ready), "ready": sum(1 for v in ready.values() if v), "kept": by_kind}


# ── Common CR Reference ───────────────────────────────────────────────────────────────────
def git_stamp(root, rel):
    """When a committed file last changed, from git; null where the checkout cannot say."""
    import subprocess
    try:
        out = subprocess.run(["git", "-C", root, "log", "-1", "--format=%cI", "--", rel],
                             capture_output=True, text=True, timeout=30)
        v = out.stdout.strip()
        return v if out.returncode == 0 and v else None
    except Exception:  # noqa: BLE001
        return None


# Complete, for this reference (S437, the CR Progress view; Open Asks Sheet 108 card 5): a wording
# colleges wrote resolves to a settled reference when a rung 1 to 4 rule places it (the rules act
# without a curator) or a curator's decision names it, confirmed or set aside as not a topic. The
# unit is the wording, the way the Exhibit row counts titles; the articulations ride beside it,
# since the corpus is head-heavy (the top 50 wordings carry about half of them).
SETTLES = ("confirmed", "not_a_topic")
HEAD_BANDS = (50, 100, 250)


# The live table's decisions, synced (#3447 item 2; #3510 B4): the receipts are the September record, and a decision a
# curator saves on the tab lands only in cr_reference_decisions. A sync of that table (group_key, decision, members,
# excluded, updated_at; never who saved it) is read after the receipts, so a live decision moves the Commons counts.
CR_LIVE = "kb/status/cr_decisions_live.json"
# The only columns a synced row may carry. A sync that copies the table row whole would bring updated_by or another
# staff-contact field into a committed, Pages-served file, so the read refuses any other key (COBIx on #3517, finding 3).
CR_LIVE_KEYS = frozenset(("group_key", "decision", "members", "excluded", "updated_at"))


def live_cr_rows(root):
    """The synced rows, oldest first, or [] while no sync is committed. A row with a column outside CR_LIVE_KEYS
    raises ValueError, so a sync that copies who saved a decision fails the build."""
    p = os.path.join(root, CR_LIVE)
    if not os.path.exists(p):
        return []
    with open(p, encoding="utf-8") as f:
        D = json.load(f)
    extra = sorted({k for r in (D.get("rows") or []) for k in r} - CR_LIVE_KEYS)
    if extra:
        raise ValueError(CR_LIVE + " carries columns outside its allowlist: " + ", ".join(extra))
    return sorted((r for r in (D.get("rows") or []) if r.get("group_key")), key=lambda r: str(r.get("updated_at") or ""))


def row_cr(root):
    tab = "#commons/lists/crs"
    W = load_json(root, "kb/cr_reference_worklist.json")
    G, st = W["groups"], W["_stats"]
    decided, verdicts, reached = {}, 0, 0
    receipts = sorted(glob.glob(os.path.join(root, "kb/receipts/cr_reference_decisions_*.json")))
    for p in receipts:
        with open(p, encoding="utf-8") as f:
            R = json.load(f)
        for r in R.get("rows", []):
            decided[r.get("group_key")] = r
        verdicts += len(R.get("items", []))
        reached += sum(int(i.get("rows") or 0) for i in R.get("items", []))
    live = live_cr_rows(root)
    for r in live:   # the live table is the record; its row for a group stands over a receipt's
        decided[r["group_key"]] = r
    # Until a sync of the live table is committed, the card says in words which saves it counts (#3510 B4): the latest
    # receipt's date, read from its file name, since nothing yet writes CR_LIVE.
    dates = [m.group(1) for m in (re.search(r"(\d{4}-\d{2}-\d{2})", os.path.basename(p)) for p in receipts) if m]
    through = None
    if not live and dates:
        d = dt.date.fromisoformat(max(dates))
        through = "%s %d, %d" % (d.strftime("%b"), d.day, d.year)
    # The latest receipt row per group stands; a cleared or deferred decision settles nothing.
    settling = {k: r for k, r in decided.items() if r.get("decision") in SETTLES}
    rows_of = {m["rec"]: int(m.get("rows") or 0) for g in G for m in g["members"]}
    by_rule = {m["rec"] for g in G if g.get("acts_automatically") for m in g["members"]}
    by_curator = set()
    for r in settling.values():
        out = set(r.get("excluded") or [])
        by_curator |= {w for w in (r.get("members") or []) if w not in out and w in rows_of}
    settled = by_rule | by_curator
    unsettled = [w for w in rows_of if w not in settled]
    ranked = sorted(rows_of, key=lambda w: (-rows_of[w], w))
    head = {str(n): {"settled": sum(1 for w in ranked[:n] if w in settled), "of": min(n, len(ranked)),
                     "rows": sum(rows_of[w] for w in ranked[:n])} for n in HEAD_BANDS}
    look = [g for g in G if g.get("acts_automatically") and g["wordings"] > 1 and g["key"] not in decided]
    names = [g for g in G if g.get("official_id") and g.get("title_divergent") and g["key"] not in settling]
    words = ("wordings resolve to a settled reference; %s of %s articulations"
             % (fmt(sum(rows_of[w] for w in settled)), fmt(st["total_rows"])))
    # How the settled count splits between a rule and a curator is a method note, never the big figure's words
    # (Sam, 2026-11-30, the CR "80 more by a curator" default: allowed in a method note only).
    method = ("Of the settled wordings, %s are placed by a rung 1 to 4 rule and %s more by a curator"
              % (fmt(len(by_rule)), fmt(len(by_curator - by_rule))))
    if through:
        method += ("; the curator count holds the decisions saved through %s, and decisions saved on the tab since then "
                  "join it once they are copied here" % through)
    return {
        "key": "cr", "title": "Common CR Reference", "tab": tab,
        # The card opens the Common CRs list (Wave 2 PR 9). Its issues open that list's queue filters.
        "links": [{"href": tab, "text": "Open the tab"}],
        "status_file": "kb/status/cr.json" if exists(root, "kb/status/cr.json") else None,
        "pair": [{"n": len(settled), "of": len(rows_of), "words": words, "open": tab}],
        "tests": ["rule-settled", "curator-decided"],
        # An issue leaves at zero, as the other rows' do: Sam's college wording rule (2026-11-19) settled the 36 names.
        "issues": [i for i in [
            {"n": len(unsettled), "words": "wordings no rule places and no curator has decided, where a curator judges across groups",
             "owner": "a curator", "carry": "no_procedure", "open": tab + "/open"},
            {"n": len(names), "words": "groups an official number reaches whose title shares no word with the wordings, held for a check",
             "owner": "a curator", "carry": "unsure", "open": tab + "/names"},
        ] if i["n"] != 0],
        "procedures": [
            {"n": st["auto_groups"], "words": "groups a rung 1 to 4 rule folds: five rungs, groups form on a shared key, the course count gates a cartesian line",
             "open": tab + "/auto"},
            {"words": "0 hours reads as noncredit; a range names the group"},
            {"words": method},
        ],
        "machine": {"what": "the worklist build, last changed", "at": git_stamp(root, "kb/cr_reference_worklist.json"), "every_hours": None},
        "facts": {"groups": len(G), "by_rule": st["auto_groups"], "rung_5": st["rung_5_groups"], "rows": st["total_rows"],
                  "decided": len(decided), "decisions_through": through, "live_rows": len(live), "verdicts": verdicts, "reached": reached, "receipts": len(receipts),
                  "wordings": len(rows_of), "settled": len(settled), "settled_rows": sum(rows_of[w] for w in settled),
                  "rule_wordings": len(by_rule), "rule_rows": sum(rows_of[w] for w in by_rule),
                  "rule_groups": sum(1 for g in G if g.get("acts_automatically")),
                  "curator_wordings": len(by_curator), "curator_only": len(by_curator - by_rule),
                  "confirmed": len(by_curator), "confirmed_settled": len(by_curator & settled),
                  "curator_only_rows": sum(rows_of[w] for w in by_curator - by_rule),
                  "unsettled": len(unsettled), "unsettled_rows": sum(rows_of[w] for w in unsettled),
                  "head": head, "awaiting_look": len(look), "names_to_check": len(names),
                  "held_by_screen": st.get("groups_held_by_a_screen"), "named_by_range": st.get("groups_named_by_range"),
                  "named_noncredit": st.get("groups_named_noncredit"), "units_differ": sum(1 for g in G if g.get("units_differ")),
                  "named_official": sum(1 for g in G if g.get("official_applied"))},
        "sources": ["kb/cr_reference_worklist.json", "kb/receipts/cr_reference_decisions_*.json", CR_LIVE],
    }


# ── Common Subjects Reference ─────────────────────────────────────────────────────────────
# Sam's words are "MQ discipline" (2026-10-19: the handbook's discipline beside our Common
# SUBJ, "to remember the difference between SUBJECT and DISCIPLINE"). The row's figures come
# from the seed, the daily scan's latest.json (kb/_csr_trail.py --latest, the step before this
# one) and the procedures store; a count's link opens the tab's own list (the Commons' step 3).
# The Subjects tab's own words for the scan's rules and the findings its page leaves to another item (canonical_subj4.js).
# The two anchor rules are re-key evidence, counted in their own item (SkyBeacon, 2026-11-06): no curator's note
# settles an anchor entry keyed off a Common SUBJ that changed; the anchor's next re-key does.
CSR_ANCHOR = ("cs9_anchor_subj_diverge", "cs9_anchor_dead_format")
CSR_ASK_SKIP = ("cs7_unreviewed", "cs4_aligned", "cs4_missed_alignment", "cs2_dup") + CSR_ANCHOR
CSR_RULE_WORDS = {
    "cs1_format": "not four letters", "cs3_squat": "an official prefix on another subject",
    "cs4_divergence_noted": "a divergence the note records", "cs5_modal_diverge": "a modal choice without a note",
    "cs6_weak_mnemonic": "a weak mnemonic", "cs6_mnemonic_noted": "a mnemonic the note records", "cs7_needs_review": "needs review",
    "cs8_seeder_bypass": "the mint path skips the reference", "cs9_anchor_dead_format": "an anchor key in the dead format",
    "cs9_anchor_subj_diverge": "an anchor off its code",
}


def row_subjects(root):
    tab = "#commons/lists/subjects"
    seed = load_json(root, "kb/discipline_canonical_subj4.json")
    D = seed["disciplines"]
    four = re.compile(r"^[A-Z]{4}$")
    # Confirmed as the Subjects List's isConfirmed (canonical_subj4.js) counts it: a four-letter code with a review stamp
    # or a curator's pick. An S717 assigned code (kb/_csr_assign_codes.py) carries a review stamp and source `assigned`;
    # the card had counted curator picks only, so Sam's own FLTR pick of 2026-11-23 left "confirmed by a person" at 137
    # where the List's person filter read 138 (#3555).
    confirmed = {k: v for k, v in D.items()
                 if four.match(v.get("canonical_subj4") or "") and (v.get("reviewed_at") or v.get("source") == "curator_override")}
    cohort = sum(1 for v in confirmed.values() if is_cohort(v.get("reviewed_by")))
    modal = [k for k, v in D.items() if v.get("source") == "data_modal"]
    by_code = {}
    for k, v in D.items():
        by_code.setdefault(v.get("canonical_subj4"), []).append(k)
    # A code on two disciplines is a collision unless both entries declare the fan-in (CS2).
    shared = {}
    for c, ks in by_code.items():
        if not c or len(ks) < 2:
            continue
        mutual = all(set(ks) - {k} <= set(D[k].get("fan_in_with") or []) for k in ks)
        if not mutual:
            shared[c] = ks
    collided = {k for ks in shared.values() for k in ks}
    # Complete: confirmed by a person, on the authority rule (the recode of 2026-09-03 put every
    # discipline on it; the scan's missed-alignment rule guards it), and in no collision.
    settled = [k for k in confirmed if k not in collided]
    scan = load_json(root, "kb/csr_out/latest.json") if exists(root, "kb/csr_out/latest.json") else None
    procs = load_json(root, "kb/csr_procedures.json") if exists(root, "kb/csr_procedures.json") else None
    issues = [
        {"n": len(modal), "words": "MQ disciplines on the data's modal code, unconfirmed", "owner": "a curator", "carry": "unsure", "open": tab},
        {"n": len(shared), "words": "codes on two MQ disciplines" + (" (" + ", ".join(sorted(shared)) + ")" if shared else ""),
         "owner": "a curator", "carry": "reaches", "open": tab},
    ]
    # A known issue with nothing in it is not an issue: the collisions row leaves the list at zero
    # (the AGAB re-key of 2026-10-19 closed the one), and facts.shared keeps the measure.
    issues = [i for i in issues if i.get("n") != 0]
    missed = None
    if scan:
        rules = {}
        for f in scan.get("findings") or []:
            rules[f.get("rule")] = rules.get(f.get("rule"), 0) + 1
        missed = rules.get("cs4_missed_alignment", 0)
        # The findings to confirm or note, counted as the Subjects tab's opened page counts them (S561): every
        # finding needing judgment less the ones another issue counts and the aligned ones (ASK_SKIP in
        # canonical_subj4.js). The card had counted two rules only, so it read 16 where the page read 17.
        ask = {}
        for f in scan.get("findings") or []:
            if f.get("needs_judgment") and f.get("rule") not in CSR_ASK_SKIP:
                ask[f.get("rule")] = ask.get(f.get("rule"), 0) + 1
        judgments = sum(ask.values())
        kinds = ", ".join(CSR_RULE_WORDS.get(r, r) for r, _ in sorted(ask.items(), key=lambda kv: -kv[1]))
        if judgments:
            issues.append({"n": judgments, "words": "scan findings to confirm or note" + (" (" + kinds + ")" if kinds else ""),
                           "owner": "a curator, after Jev's sitting", "carry": "unsure", "open": tab})
        anchors = sum(1 for f in scan.get("findings") or [] if f.get("rule") in CSR_ANCHOR)
        if anchors:
            issues.append({"n": anchors, "words": "curated anchor entries keyed off a Common SUBJ that changed, or in the dead key format",
                           "owner": "a re-key of the anchor under the playbook", "carry": "reaches", "open": tab})
        mc = scan.get("_mid_codes") or {}
        issues.append({"n": mc.get("stray_codes"), "words": "identity codes that are neither a Common SUBJ nor an umbrella code, on %s identities" % fmt(mc.get("stray_ids")),
                       "owner": "a re-mint under the playbook", "carry": "reaches", "open": "#coci-lookup/list/stray"})
        if missed:
            issues.append({"n": missed, "words": "missed alignments with an authority code", "owner": "a curator", "carry": "unsure", "open": tab})
    procedures = []
    if procs:
        ps = procs.get("procedures") or []
        on = [p for p in ps if p.get("on")]
        procedures.append({"n": len(on), "words": "procedures in force, of %d written" % len(ps), "open": tab})
        for p in ps:
            if p.get("kind") == "rule" and p.get("on"):
                procedures.append({"words": p.get("name")})
    else:
        procedures = [
            {"words": "A code is four letters; the subject map decides a discipline and TOP corroborates it"},
            {"words": "A re-key goes through the alias chain and lands in one cron window"},
        ]
    procedures.append({"words": "Counted from the picks as the daily sync committed them; the tab reads them live, so between syncs its figures run ahead of these"})
    machine = {"what": "the daily sync of the picks into the seed", "at": seed.get("_synced_at"), "every_hours": 24}
    if scan and scan.get("_scanned_at"):
        machine = {"what": "the daily sync of the picks and the daily scan", "at": max(seed.get("_synced_at") or "", scan["_scanned_at"]), "every_hours": 24}
    return {
        "key": "subjects", "title": "Common Subjects Reference", "tab": tab,
        # The card opens the Subjects list in the Commons (Wave 2 PR 7), where a pick is confirmed.
        "links": [{"href": tab, "text": "Open the tab"}],
        "status_file": "kb/status/subjects.json" if exists(root, "kb/status/subjects.json") else None,
        "pair": [{"n": len(settled), "of": len(D),
                  "words": "MQ disciplines with courses carry a settled Common SUBJ: confirmed, on the authority rule, in no collision",
                  "open": tab}],
        "tests": ["confirmed", "authority rule", "collision-free"],
        "issues": issues,
        "procedures": procedures,
        "machine": machine,
        "facts": {"disciplines": len(D), "confirmed": len(confirmed), "person": len(confirmed) - cohort, "cohort": cohort,
                  "person_settled": sum(1 for k in settled if not is_cohort(confirmed[k].get("reviewed_by"))),
                  "settled": len(settled), "modal": len(modal), "shared": sorted(shared), "missed_alignment": missed,
                  "scanned_at": scan.get("_scanned_at") if scan else None,
                  "procedures_on": sum(1 for p in (procs or {}).get("procedures", []) if p.get("on")) if procs else None},
        "sources": ["kb/discipline_canonical_subj4.json", "kb/csr_out/latest.json", "kb/csr_procedures.json"],
    }


# ── the frame ─────────────────────────────────────────────────────────────────────────────
ROWS = [
    ("requirements", "Program Requirements", "#program-requirements", row_requirements),
    ("exhibit", "Common Exhibit Reference", "#commons/lists/exhibits", row_exhibit),
    ("course", "Common Course Reference", "#coci-lookup/courses", row_course),
    ("cr", "Common CR Reference", "#commons/lists/crs", row_cr),
    ("subjects", "Common Subjects Reference", "#commons/lists/subjects", row_subjects),
]


def unread_row(key, title, tab, err):
    """A row whose reads failed as a whole: its frame stands, every figure null with the error."""
    return {"key": key, "title": title, "tab": tab, "links": [{"href": tab, "text": "Open the tab"}],
            "status_file": None, "pair": [{"n": None, "of": None, "words": "", "open": tab}], "tests": [],
            "issues": [], "procedures": [], "machine": {"what": None, "at": None, "every_hours": None},
            "error": err, "sources": []}




# ── the building references (S552, 2026-11-02): the CPL Commons' three cards that are not yet a reference with a
# definition of complete. Each carries a count with no universe (the tab draws no meter), the machine stamp of the file
# it read, and its sources; a file that cannot be read is null beside its error, never a zero (the S343 rule).

def issuer_skills(root, catalog):
    """How many catalog rows list skills their issuer publishes, and how many of those are in MAP. A row counts when the catalog holds
    them, or when the Credential Catalog panel's file does: its A entries are the issuer's can-do statements and its B entries the
    issuer's exam areas. Its C entries link a framework and hold no issuer text, so they never count. The Credentials list in College
    Collections reads both files, so its filter and this count agree (S879). A row listed twice counts once; a catalog with no row list
    leaves both unread, never a zero."""
    if not isinstance(catalog.get("credentials"), list):
        return {"with_issuer_skills": None, "in_map_with_issuer_skills": None}
    try:
        panel = load_json(root, "library/adopt/credential_skills.json").get("skills") or {}
    except FileNotFoundError:
        panel = {}

    def lists(r):
        x = panel.get(credential_key(r.get("issuer"), r.get("name"))) or {}
        return bool(r.get("skills")) or (x.get("t") in ("A", "B") and bool(x.get("s")))

    mine = {r.get("id"): r for r in catalog["credentials"] if lists(r)}
    return {"with_issuer_skills": len(mine), "in_map_with_issuer_skills": sum(r.get("map_status") != "not in MAP" for r in mine.values())}


def building_credentials(root):
    """Industry credentials: the credential watch's catalog (kb/it_ai_credential_catalog.json)."""
    rel = "kb/it_ai_credential_catalog.json"
    d = load_json(root, rel)
    st = d.get("_stats") or {}
    inp = d.get("_inputs") or {}
    n, issuers = st.get("credentials"), st.get("issuers")
    at = inp.get("watch_verified_on") or inp.get("cos_synced_at")
    if at and len(str(at)) == 10:
        at = str(at) + "T00:00:00Z"
    # The Credentials card's measures (Sam, 2026-12-16: live counts in place of "TBA" and "not measured yet"), counted
    # from the catalog's own rows, each row once by its id: an issuing agency, a CIP code, a SOC occupation code (the
    # Credential Registry's occupation terms on a row that carries them), the Credential Engine ID among the rows in
    # MAP, and the credit status MAP gives each row. A catalog with no row list leaves every one null, never a zero.
    rows = d.get("credentials")
    rows = list({r.get("id") or i: r for i, r in enumerate(rows) if isinstance(r, dict)}.values()) if isinstance(rows, list) else None

    def n_rows(test):
        return None if rows is None else sum(1 for r in rows if test(r))

    def in_map(r):
        return bool(r.get("map_status")) and r.get("map_status") != "not in MAP"

    def has_soc(r):
        return any(isinstance(o, dict) and o.get("code") and "occupational classification" in str(o.get("framework") or "").lower()
                   for o in ((r.get("ctdl") or {}).get("occupation_type") or []))
    measures = {"with_issuer": n_rows(lambda r: bool(str(r.get("issuer") or "").strip())),
                "with_cip": n_rows(lambda r: bool((r.get("cip") or {}).get("code"))),
                "with_soc": n_rows(has_soc),
                "in_map_with_ctid": n_rows(lambda r: bool(r.get("ctid")) and in_map(r)),
                "exhibit_not_articulated": n_rows(lambda r: in_map(r) and r.get("map_status") != "articulated"),
                "not_in_map": n_rows(lambda r: r.get("map_status") == "not in MAP")}
    return {"key": "credentials", "title": "Industry credentials", "tab": "#exhibits",
            "links": [{"href": "#exhibits", "text": "Open Exhibits"}],
            "pair": [{"n": n, "of": None, "words": "credentials from %s issuers" % fmt_int(issuers), "open": "#exhibits"}],
            "tests": ["issuer-published"],
            "facts": {"credentials": n, "issuers": issuers, "in_map": st.get("in_map"), "articulated": st.get("articulated"),
                      **issuer_skills(root, d), "tech_giant": st.get("tech_giant_credentials"),
                      "with_ctid": st.get("with_ctid"), **measures},
            "machine": {"what": "the credential watch's catalog", "at": at, "every_hours": None}, "sources": [rel, "library/adopt/credential_skills.json"]}


CREDENTIAL_LIST = "credential_reference_data.js"
MAP_COLLEGES = who_gives_credit.RECORD


def colleges_giving(root):
    """{exhibit title: how many colleges give credit for it}, by MAP's record: kb/who_gives_credit.py holds the rule."""
    return who_gives_credit.counts(root)


def credential_list(root):
    """The Commons' Credentials measures (S755, replacing hand-typed figures): every credential filed under one name
    (credential_reference_data.js, which the daily build regenerates), how many have a college giving credit in MAP, and
    how many colleges give it."""
    d = js_object(root, CREDENTIAL_LIST)
    ut = d.get("unified_titles") or []
    st = d.get("_stats") or {}
    giving = colleges_giving(root)
    sizes = [giving[t["ut"]] for t in ut if t.get("ut") in giving]
    # The card's other measures on this list (Sam, 2026-12-16), each title once: an issuing agency, and the credit
    # status the files can tell apart. A title with a credit recommendation and no college giving credit is counted on
    # its own, so the card shows that count rather than assuming it. A Credential Engine ID, a CIP code and a SOC
    # code are counted as the titles that carry one, which is none while the list holds no such field. No training
    # location is counted: neither list holds a location field.
    def has_rec(t):
        return bool(str(t.get("gen_rec") or "").strip() or str(t.get("ccc_rec") or "").strip())
    rec_only = sum(1 for t in ut if has_rec(t) and t.get("ut") not in giving)
    return {"of": st.get("unified_titles", len(ut)), "credit": len(sizes),
            "with_issuer": sum(1 for t in ut if str(t.get("issuer") or "").strip()),
            "rec_only": rec_only, "potential": len(ut) - len(sizes) - rec_only,
            "with_ctid": sum(1 for t in ut if t.get("ctid")), "with_cip": sum(1 for t in ut if t.get("cip")),
            "with_soc": sum(1 for t in ut if t.get("soc")),
            "one": sum(1 for n in sizes if n == 1), "two5": sum(1 for n in sizes if 2 <= n <= 5),
            "six10": sum(1 for n in sizes if 6 <= n <= 10), "eleven": sum(1 for n in sizes if n >= 11),
            "max": max(sizes) if sizes else 0,
            "lines": st.get("total_articulation_lines", sum(t.get("n_articulation_lines") or 0 for t in ut)),
            "at": d.get("_generated_at"), "source": CREDENTIAL_LIST, "colleges_from": MAP_COLLEGES}


def membership_gap(root):
    """The Courses and M-IDs card's membership fix (S755, replacing a hand-typed figure): the minted cards
    (kb/coci_minted_courses.json) that have no entry in the published list of which local courses belong to each
    (kb/coci_minted_memberships.json)."""
    courses = load_json(root, "kb/coci_minted_courses.json")["courses"]
    mem = load_json(root, "kb/coci_minted_memberships.json")
    mem = mem.get("memberships", mem)
    ids = [k for k in courses if not k.startswith("_")]
    return {"cards": len(ids), "missing": sum(1 for k in ids if not mem.get(k)),
            "sources": ["kb/coci_minted_courses.json", "kb/coci_minted_memberships.json"]}


def building_outcomes(root):
    """Course outcomes: every committed outline read under kb/course_outcomes/<college>/read_*.json."""
    found = sorted(glob.glob(os.path.join(root, "kb", "course_outcomes", "*", "read_*.json")))
    if not found:
        raise FileNotFoundError("kb/course_outcomes/*/read_*.json")
    # A later read of the same colleges supersedes an earlier one (the objectives reread, S649): count each folder's
    # set of colleges once, from its newest whole read's slices, whatever the slugs order or part count, so a reread
    # never doubles the card. A read of part of the college adds to the whole read before it and never replaces it
    # (COBIx on #4770: Shasta's 92-course reread would have moved the card from 775 courses to 92). Two reads are of
    # part of it, the rule the load reads by (_with_reads_a_partial_reread_superseded, kb/_course_outcomes_load.py): a
    # new-only reread (its head carries "new_only": it asked only for the courses no filed read held SLOs for), and a
    # read of a few named courses, which holds less than half the rows of the whole read before it (S881: Saddleback's
    # 11 courses stood for its 1,301 on the card, and seven colleges' counts were short that way). A read of one college
    # of a district adds to the district's whole read, and the next whole read of the district takes its place.
    by_key = {}
    for f in found:
        with open(f, encoding="utf-8") as fh:
            d = json.load(fh)
        key = (os.path.dirname(f), frozenset(x for x in str(d.get("slugs") or "").split(",") if x))
        run = int(d["run"]) if str(d.get("run") or "").isdigit() else 0
        by_key.setdefault(key, {}).setdefault((run, False), []).append((f, d))
    # A read of some of a district's colleges belongs to the set of colleges that holds them all.
    for folder, some in sorted(by_key, key=lambda k: (k[0], len(k[1]), sorted(k[1]))):
        wider = sorted((k for k in by_key if k[0] == folder and k[1] > some), key=lambda k: (len(k[1]), sorted(k[1])))
        if some and wider:
            by_key[wider[0]].update({(run, True): docs for (run, _), docs in by_key.pop((folder, some)).items()})
    chosen = []  # (file, read, adds, key): adds marks a slice of a part of the college, counted beside its whole read
    for key, runs in by_key.items():
        base, rows, beside = None, 0, []
        for r in sorted(runs):
            n = sum(len(d.get("rows") or []) for _, d in runs[r])
            if r[1] or any(d.get("new_only") for _, d in runs[r]) or (base is not None and n * 2 < rows):
                beside.append(r)
            else:
                base, rows, beside = r, n, []
        for r in ([base] if base is not None else []) + beside:
            chosen.extend((f, d, r != base, key) for f, d in runs[r])
    chosen.sort(key=lambda x: (x[2], x[0]))  # each key's whole read first, so an added row meets the courses it holds
    files = sorted(f for f, _, _, _ in chosen)
    outcomes, courses, colleges, latest = 0, 0, set(), ""
    held = {}  # folder and colleges -> the course keys already counted there
    for f, d, adds, key in chosen:
        seen = held.setdefault(key, set())
        sm = d.get("summary") or {}
        o = sm.get("outcomes")
        if isinstance(o, int) and not adds:
            outcomes += o
        for r in d.get("rows") or []:
            # A page read as groups (SDCCD's colleges, Irvine Valley's untitled entries) files its outcomes there.
            if isinstance(r, dict) and (r.get("outcomes") or any(isinstance(g, dict) and g.get("outcomes")
                                                                 for g in r.get("groups") or [])):
                ck = (r.get("code"), str(r.get("course_id") or ""), r.get("row_college") or "") if r.get("code") else None
                # A course is counted once: an added row for a course its whole read already counted adds nothing,
                # to the courses or to the outcomes. An added slice's outcomes are counted per course for that
                # reason, never from its summary (COBIx on #4770).
                if not (adds and ck and ck in seen):
                    courses += 1
                    if adds:
                        outcomes += len(r.get("outcomes") or []) + sum(
                            len(g.get("outcomes") or []) for g in r.get("groups") or [] if isinstance(g, dict))
                if ck:
                    seen.add(ck)
                for c in r.get("named_by") or []:
                    colleges.add(c)
        at = str(d.get("at") or "")
        if at > latest:
            latest = at
    return {"key": "outcomes", "title": "Course outcomes", "tab": "#coci-lookup",
            "links": [{"href": "#coci-lookup", "text": "Open the Courses List"}],
            "pair": [{"n": outcomes, "of": None, "words": "outcomes read from %s courses at %d colleges" % (fmt_int(courses), len(colleges)), "open": "#coci-lookup"}],
            "tests": ["read from the public outline"],
            "facts": {"outcomes": outcomes, "courses": courses, "colleges": sorted(colleges), "reads": len(files)},
            "machine": {"what": "the last outline read", "at": latest or None, "every_hours": None},
            "sources": ["kb/course_outcomes/*/read_*.json"]}


def building_skills(root):
    """Skills: the credentials whose issuer publishes a skills list, in the same catalog."""
    rel = "kb/it_ai_credential_catalog.json"
    d = load_json(root, rel)
    listed = issuer_skills(root, d)["with_issuer_skills"]
    inp = d.get("_inputs") or {}
    at = inp.get("watch_verified_on") or inp.get("cos_synced_at")
    if at and len(str(at)) == 10:
        at = str(at) + "T00:00:00Z"
    return {"key": "skills", "title": "Skills", "tab": None, "links": [],
            "pair": [{"n": listed, "of": None, "words": "credentials list their issuer's skills so far", "open": None}],
            "tests": ["issuer-published"],
            "facts": {"with_issuer_skills": listed},
            "machine": {"what": "the credential watch's catalog", "at": at, "every_hours": None}, "sources": [rel, "library/adopt/credential_skills.json"]}


def fmt_int(n):
    return "{:,}".format(n) if isinstance(n, int) else "an unknown number of"


# The one queue (Sam, 2026-11-04, S573: the routines carry the volume and "queue human decisions only when
# needed"). Every issue names who carries it: a routine (the harvest, a session fixing a procedure, a source
# outside the Commons), or a person for one of four reasons. The queue groups the person items by reason, in
# this order; an issue that names no reason lands under "unsorted", so a new issue cannot hide.
CARRY_REASONS = ["no_procedure", "unsure", "reaches", "keep_call"]
CARRY_KEYS = set(CARRY_REASONS) | {"routine"}


def blocked_hunt_issues(root):
    """Sam's blocked-catalog hunt (S678, #3464 item 8): the same to-do the College Data Collection page shows, from the
    one source kb/_blocked_catalogs.py; it leaves this list once every college is filed."""
    import importlib.util
    spec = importlib.util.spec_from_file_location("_blocked_catalogs", os.path.join(root, "kb", "_blocked_catalogs.py"))
    if spec is None or not os.path.exists(spec.origin):
        return []
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    i = m.queue_issue(root)
    return [i] if i else []


def build_queue(rows):
    groups = {k: [] for k in CARRY_REASONS}
    carried, unsorted = [], []
    for r in rows:
        for i in r.get("issues") or []:
            item = {"ref": r.get("key"), "title": r.get("title"), "n": i.get("n"), "words": i.get("words"),
                    "owner": i.get("owner"), "open": i.get("open")}
            if i.get("recheck_on"):
                item["recheck_on"] = i["recheck_on"]
            if i.get("error"):
                item["error"] = i["error"]
            c = i.get("carry")
            if c == "routine":
                carried.append(item)
            elif c in groups:
                groups[c].append(item)
            else:
                unsorted.append(item)
    out = {"reasons": [{"key": k, "items": groups[k]} for k in CARRY_REASONS], "carried": carried}
    if unsorted:
        out["unsorted"] = unsorted
    return out


# A stalled routine, or a backlog that stops shrinking, becomes an item for the team (the path mock's proposed
# build, Sam's S573 asks, 2026-11-04: the routines carry the volume "so the work does not stall under its size").
# Two tests, both measured, neither a judgment:
#   stopped        a reference's machine stamp is older than STALL_SLACK of its declared cadence (commons.js's
#                  MACHINE_SLACK, the same 1.5), read at build time;
#   not_shrinking  an issue a routine carries counts as many items today as it did STALL_DAYS ago, or more.
# The second needs yesterday's figures, which the status file overwrites, so each build records the day's routine
# counts in HISTORY (one entry a UTC day, the last build of the day wins, HISTORY_KEEP_DAYS kept).
HISTORY = "kb/status/commons_history.json"
STALL_DAYS = 7
STALL_SLACK = 1.5
HISTORY_KEEP_DAYS = 60


# Words that changed only to name their unit (#3510 B2: the Commons counts common courses, the List local courses).
# The history keys an issue by its words, so each new wording reads as the old one and a stall keeps its first day.
WORDS_BEFORE = {
    "common courses (cards) carry a discipline no seed has touched": "cards carry a discipline no seed has touched",
    "common courses (cards) whose catalog description reads": "cards whose catalog description reads",
    "common courses (cards) with a unit anomaly": "unit anomalies",
    "common courses (cards) with a blank catalog description": "blank descriptions",
}
# Wave 2 PR 7: Subjects issues now open #commons/lists/subjects. History keys keep the old CSR
# addresses so a stall keeps its first day (plan section 1 item 3).
OPEN_BEFORE = {
    ("subjects", "MQ disciplines on the data's modal code, unconfirmed"): "#canonical-subj4/open",
    ("subjects", "codes on two MQ disciplines"): "#canonical-subj4/list/collision",
    ("subjects", "scan findings to confirm or note"): "#canonical-subj4/list/scan",
    ("subjects", "curated anchor entries keyed off a Common SUBJ that changed, or in the dead key format"): "#canonical-subj4/progress",
    ("subjects", "missed alignments with an authority code"): "#canonical-subj4/chip",
    ("subjects", "identity codes that are neither a Common SUBJ nor an umbrella code"): "#coci-lookup/list/stray",
    # Wave 2 PR 9: CR issues now open #commons/lists/crs/<filter>. History keys keep the old
    # Common CR Reference addresses so a stall keeps its first day.
    ("cr", "wordings no rule places and no curator has decided"): "#cr-reference/open",
    ("cr", "groups an official number reaches whose title shares no word"): "#cr-reference/names",
    # Wave 3 item 11: the titles waiting for a name are worked on the Commons Exhibits list.
    ("exhibit", "titles held for a person"): "#exhibits/held",
    # Retirement item 12: the old Exhibits list's two counts.
    ("exhibit", "credentials with no Common SUBJ"): "#exhibits/list/nosubj",
    ("exhibit", "local exhibit titles MAP no longer lists"): "#exhibits/list/left",
    ("exhibit", "saved assignments the fold holds"): "#exhibits/conflict",
    ("exhibit", "renamed titles on the Exhibits review list"): "#exhibits/renamed",
    ("exhibit", "unacknowledged returned titles"): "#exhibits/renamed/unacknowledged",
}


def issue_key(ref, issue):
    """One issue across days: its reference, where it opens and its words with any figure taken out."""
    words = issue.get("words") or ""
    for new, old in WORDS_BEFORE.items():
        if words.startswith(new):
            words = old + words[len(new):]
    opened = issue.get("open") or ""
    for (r, prefix), old in OPEN_BEFORE.items():
        if ref == r and words.startswith(prefix):
            opened = old
            break
    return "%s|%s|%s" % (ref, opened, re.sub(r"\d[\d,]*", "#", words))


def routine_readings(rows):
    out = {}
    for r in rows:
        for i in r.get("issues") or []:
            if i.get("carry") == "routine" and isinstance(i.get("n"), int) and not isinstance(i.get("n"), bool):
                out[issue_key(r.get("key"), i)] = i["n"]
    return out


def load_history(root):
    try:
        h = load_json(root, HISTORY)
    except Exception:  # noqa: BLE001  (no history yet reads as none: nothing can be said to have stopped shrinking)
        h = None
    if not isinstance(h, dict) or not isinstance(h.get("days"), dict):
        h = {"schema": 1, "days": {}}
    return h


def pair_readings(rows):
    """Each reference's settled count, its universe and its person-confirmed count for the day (S661, the Commons
    curation ETA reads its pace from these): {key: [n, of, person]}."""
    out = {}
    for r in rows:
        p = r.get("pair") or []
        n = p[0].get("n") if p else None
        of = p[0].get("of") if p else None
        # Both counts or neither: a missing universe would read as a negative remaining (COBIx on #3375).
        if isinstance(n, int) and not isinstance(n, bool) and isinstance(of, int) and not isinstance(of, bool):
            person = p[1].get("n") if len(p) > 1 and isinstance(p[1].get("n"), int) else None
            out[r.get("key")] = [n, p[0].get("of"), person]
    return out


def record_history(history, day, readings, pairs=None, pair_day=None):
    """The routine counts go under `day` (the UTC day the stall test compares); the pairs under `pair_day`, the
    Pacific day of the build (COB-30, Sam's note of 2026-11-30, item 4: a 10:26 PM PT build had written the next
    day's row, so Curate read "Nov 30 today" with the evening before's figures). pair_day defaults to day."""
    days = dict(history.get("days") or {})
    days[day] = readings
    keep = sorted(days)[-HISTORY_KEEP_DAYS:]
    out = {"schema": 1, "days": {d: days[d] for d in keep}}
    P = dict(history.get("pairs") or {})
    if pairs is not None:
        P[pair_day or day] = pairs
    if P:
        out["pairs"] = {d: P[d] for d in sorted(P)[-HISTORY_KEEP_DAYS:]}
    # Series another writer owns ride along untouched: `outcomes` (stamp_outcomes, from each live read) and
    # `collected_first` (kb/_collected_first_listed.py, from each census).
    for k in ("outcomes", "collected_first"):
        if history.get(k):
            out[k] = dict(history[k])
    return out


PACIFIC = None


def pt_day(stamp):
    """The Pacific calendar day (YYYY-MM-DD) of a stamp; None when the stamp cannot be read. The people's saves carry
    UTC stamps with no zone and sometimes a trailing dot ("2026-11-27T15:02:58."), read as UTC."""
    global PACIFIC
    if PACIFIC is None:
        from zoneinfo import ZoneInfo
        PACIFIC = ZoneInfo("America/Los_Angeles")
    t = _when(stamp.rstrip(".") if isinstance(stamp, str) else stamp)
    return t.astimezone(PACIFIC).strftime("%Y-%m-%d") if t else None


# ── Subject work after common subjects reached 247/247 (COB-30, Sam's note of 2026-11-30, item 3) ──
# The common-subjects pair stays a completed reference. The work that goes on after it (a college's local subject
# saved or folded into a common subject, a statewide filing of a code's discipline, a course saved to a common
# subject) is credited as its own Curate unit, `subject_work`, on the Pacific day each save carries, read from the
# daily sync of people's saves (kb/status/subject_decisions.json). Its remaining work is the held courses a decision
# can still free (kb/status/held_subject_codes.json); the shell titles no decision releases are left out.
# The pair: [saves since the subjects finished, saves plus the held courses still waiting, None]. The third place
# stays empty: the Phase 1 widget shows no person-confirmed count.
# CREDIT ONLY (Sam, 2026-11-30, 1:55 PM PT, via COBIx on #4015: keep subject work out of the Curate date for now).
# The widget credits the unit's daily rise as curation and keeps it out of the open references, the thin and undated
# tests, Left and the date; its universe is recorded so that can change later without a backfill.
SUBJECT_DECISIONS = "kb/status/subject_decisions.json"
HELD_SUBJECT_CODES = "kb/status/held_subject_codes.json"
SUBJECT_WORK_KEY = "subject_work"
SHELL_REASON = "shell_title_no_convention"


def subjects_done_day(pairs):
    """The first day of the latest unbroken run of days on which the common-subjects pair reads complete (settled
    equal to its universe), or None while it is open. An earlier completion at a smaller universe (147/147 in early
    November) does not count: the run that ends on the last day is the one at 247/247."""
    start = None
    for d in sorted(pairs):
        s = (pairs[d] or {}).get("subjects")
        done = isinstance(s, list) and len(s) >= 2 and isinstance(s[0], int) and isinstance(s[1], int) and s[1] > 0 and s[0] >= s[1]
        if done and start is None:
            start = d
        elif not done:
            start = None
    return start


def subject_saves(root):
    """Every saved subject decision as (Pacific day, UTC stamp, kind): college saves ("decisions"), statewide filings
    ("statewide") and course saves ("courses"). The stamp is ISO UTC, so stamps compare as text."""
    d = load_json(root, SUBJECT_DECISIONS)
    out = []
    for k in ("decisions", "statewide", "courses"):
        for r in d.get(k) or []:
            if not isinstance(r, dict):
                continue
            at = r.get("at")
            t = _when(at.rstrip(".") if isinstance(at, str) else at)
            day = pt_day(at)
            if day and t:
                out.append((day, t.strftime("%Y-%m-%dT%H:%M:%SZ"), k))
    return sorted(out)


def _save(x):
    """A save as (day, stamp, kind); a bare day (the tests' short form) carries no stamp and no kind."""
    return (x, None, None) if isinstance(x, str) else tuple(x)


def completion_moment(saves, start):
    """The stamp of the save that brought common subjects to 247/247: the last statewide filing on the completion day
    (a statewide filing of a code's discipline is what settles a common subject). None when no filing that day
    places it; then every save on the completion day counts."""
    fil = [st for d, st, k in map(_save, saves) if d == start and k == "statewide" and st]
    return max(fil) if fil else None


def held_waiting(root):
    """The held courses a decision can still free: every held reason but the shell titles."""
    t = (load_json(root, HELD_SUBJECT_CODES).get("totals") or {})
    by = t.get("by_reason") or {}
    return sum(v for k, v in by.items() if k != SHELL_REASON and isinstance(v, int) and not isinstance(v, bool))


def stamp_subject_work(pairs, saves, waiting, today):
    """pairs with each day's subject_work pair from the subjects' completion day on. A day's settled count is the saves
    from the completion day through that day, so a save is credited on its own day even when the sync reads it a day
    later; on the completion day itself only the saves stamped after the one that made 247/247 count (COBIx on #4015).
    A day's waiting count is kept as that day's build recorded it (only today's is read fresh), so a held course freed
    is credited on the day the build saw it freed. Days before completion carry no pair. The four references' pairs
    are never touched."""
    start = subjects_done_day(pairs)
    out = {d: dict(v) for d, v in pairs.items()}
    if start is None:
        return out
    S = [_save(x) for x in saves]
    moment = completion_moment(S, start)
    after = [d for d, st, k in S if d > start or (d == start and (moment is None or (st is not None and st > moment)))]
    for d in sorted(out):
        if d < start:
            out[d].pop(SUBJECT_WORK_KEY, None)
            continue
        n = sum(1 for s in after if s <= d)
        old = out[d].get(SUBJECT_WORK_KEY)
        w = waiting if d == today or not (isinstance(old, list) and len(old) >= 2 and isinstance(old[0], int) and isinstance(old[1], int)) else old[1] - old[0]
        out[d][SUBJECT_WORK_KEY] = [n, n + max(0, w), None]
    return out


COMMONS_DATA = "kb/status/commons_data.json"


def outcomes_reading(root):
    """The day's statewide course SLO and objective counts (S755): (read day, [slo, objectives, active courses]) from
    the live read kb/status/commons_data.json carries, keyed by the day the live read ran, so a build that finds no new
    read records nothing new. None when the file or its live read cannot be read."""
    try:
        d = load_json(root, COMMONS_DATA)
    except Exception:  # noqa: BLE001
        return None
    live = d.get("live") or {}
    st = live.get("statewide") or {}
    oc, pc = st.get("outcomes") or {}, st.get("program_courses") or {}
    day = str(live.get("read_at") or "")[:10]
    vals = [oc.get("slo_courses_on_active"), oc.get("objective_courses_on_active"), pc.get("active_courses")]
    if not re.match(r"^\d{4}-\d{2}-\d{2}$", day) or not all(isinstance(v, int) and not isinstance(v, bool) for v in vals):
        return None
    return day, vals


def record_outcomes(history, reading):
    """history["outcomes"]: {day: [slo, objectives, active courses]}, one entry a read day, the last read of the day
    wins, HISTORY_KEEP_DAYS kept. The College Collections ETA reads its SLO and objective pace from it."""
    out = dict(history)
    O = dict(history.get("outcomes") or {})
    if reading is not None:
        O[reading[0]] = reading[1]
    if O:
        out["outcomes"] = {d: O[d] for d in sorted(O)[-HISTORY_KEEP_DAYS:]}
    return out


def write_history(root, history):
    with open(os.path.join(root, HISTORY), "w", encoding="utf-8") as f:
        json.dump(history, f, indent=1, ensure_ascii=False, sort_keys=True)
        f.write("\n")


def stamp_outcomes(root):
    """Stamp the day's course SLO and objective counts into the history from the live read
    kb/status/commons_data.json carries, the last read of the UTC day winning (Sam, 2026-11-30: "Stamp
    kb/status/commons_history.json `outcomes` from the live read ... every time that live read runs"). Before this
    only a build of this file stamped them, so the Nov 29 3:20 PM PT read (29,634 SLOs, 22,844 objectives) never
    reached the series and the ETA's pace read the morning's 23,947. kb/_build_commons_data_status.py calls it each
    time it writes the committed file. True when the entry changed."""
    reading = outcomes_reading(root)
    if reading is None:
        return False
    history = load_history(root)
    if (history.get("outcomes") or {}).get(reading[0]) == reading[1]:
        return False
    write_history(root, record_outcomes(history, reading))
    return True


def backfill_outcomes(root):
    """The outcomes series as the committed kb/status/commons_data.json held it on each commit of origin/main or HEAD
    (S755: the series starts with the live reads already on main, so the ETA's SLO pace is measured from the first
    run). {day: [slo, objectives, active courses]}; a commit whose file cannot be read is skipped."""
    import subprocess
    out = {}
    revs = subprocess.run(["git", "-C", root, "log", "--format=%H", "--reverse", "HEAD", "--", COMMONS_DATA],
                          capture_output=True, text=True, check=True).stdout.split()
    for h in revs:
        try:
            body = subprocess.run(["git", "-C", root, "show", h + ":" + COMMONS_DATA], capture_output=True, text=True, check=True).stdout
            with tempfile.TemporaryDirectory() as td:
                os.makedirs(os.path.join(td, os.path.dirname(COMMONS_DATA)))
                with open(os.path.join(td, COMMONS_DATA), "w", encoding="utf-8") as f:
                    f.write(body)
                r = outcomes_reading(td)
        except Exception:  # noqa: BLE001
            continue
        if r is not None:
            out[r[0]] = r[1]
    return out


def _when(stamp):
    """A stamp as a UTC datetime, or None: the stamps here are ISO with Z, with an offset, or a bare date."""
    if not stamp or not isinstance(stamp, str):
        return None
    try:
        t = dt.datetime.fromisoformat(stamp.strip().replace("Z", "+00:00"))
    except ValueError:
        return None
    if t.tzinfo is None:
        t = t.replace(tzinfo=dt.timezone.utc)
    return t.astimezone(dt.timezone.utc)


def build_stalled(rows, history, now):
    out = []
    now_t = _when(now)
    if now_t is None:
        return out
    for r in rows:
        m = r.get("machine") or {}
        at, every = _when(m.get("at")), m.get("every_hours")
        if at is not None and isinstance(every, (int, float)) and every > 0:
            if (now_t - at).total_seconds() / 3600.0 > every * STALL_SLACK:
                out.append({"ref": r.get("key"), "title": r.get("title"), "kind": "stopped", "what": m.get("what"),
                            "since": m.get("at"), "every_hours": every, "open": r.get("tab")})
    cutoff = (now_t - dt.timedelta(days=STALL_DAYS)).strftime("%Y-%m-%d")
    days = history.get("days") or {}
    for r in rows:
        for i in r.get("issues") or []:
            n = i.get("n")
            if i.get("carry") != "routine" or not isinstance(n, int) or isinstance(n, bool) or n <= 0:
                continue
            k = issue_key(r.get("key"), i)
            then = [d for d in sorted(days) if d <= cutoff and isinstance((days[d] or {}).get(k), int)]
            if then and n >= days[then[-1]][k]:
                out.append({"ref": r.get("key"), "title": r.get("title"), "kind": "not_shrinking", "n": n,
                            "was": days[then[-1]][k], "since": then[-1], "words": i.get("words"),
                            "owner": i.get("owner"), "open": i.get("open")})
                if i.get("recheck_on"):
                    out[-1]["recheck_on"] = i["recheck_on"]
    return out


# The confidence count (Sam, 2026-11-04, S573: "automate as many of these procedures with confidence as
# possible"). A procedure earns trust by what a person does with its work afterward. Each procedure's committed
# receipts say what it placed; the committed reference says where each item sits now and whose stamp it carries.
# An item a person has looked at is kept (same place), renamed with its family (the person renamed or merged the
# whole family: its old name is gone and its siblings moved together), or moved (a correction). Items no person has
# looked at yet stay "untouched", so the share looked at reads beside the agreement.
CONF_KEYS = ["placed", "untouched", "kept", "renamed", "moved", "by_procedure", "left"]


def _norm(t):
    return " ".join(str(t or "").lower().split())


def _conf_counts(placed, extra=()):
    c = {k: 0 for k in CONF_KEYS + list(extra)}
    for state in placed.values():
        c["placed"] += 1
        c[state] += 1
    c["looked"] = c["kept"] + c["renamed"] + c["moved"] + sum(c[k] for k in extra)
    return c


def confidence_exhibits(root):
    """Exhibit titles a CER procedure assigned (kb/cer_procedures_out/saved/), against kb/unified_titles.json now."""
    ut = load_json(root, "kb/unified_titles.json")
    saved = {}
    for f in sorted(glob.glob(os.path.join(root, "kb/cer_procedures_out/saved/saved_*.json"))):
        with open(f, encoding="utf-8") as fh:
            d = json.load(fh)
        for r in d.get("rows") or []:
            if r.get("field") == "unified_title_assignment" and r.get("course_id"):
                saved[r["course_id"]] = r   # the latest save of a title wins
    live = {}
    for v in ut.values():
        n = _norm(v.get("unified_title"))
        live[n] = live.get(n, 0) + 1
    # Where each family a procedure named now sits, so a split reads as a move, never as a rename.
    went = {}
    for cid, r in saved.items():
        e = ut.get(cid.partition("::")[2])
        if e:
            went.setdefault(_norm(r.get("value")), []).append(_norm(e.get("unified_title")))
    plural = {v: max(set(w), key=w.count) for v, w in went.items()}
    by = {}
    for cid, r in saved.items():
        proc = r.get("procedure") or str(r.get("reviewer_email") or "").replace("cer-procedure-", "").replace("@bot", "")
        e = ut.get(cid.partition("::")[2])
        old = _norm(r.get("value"))
        who = str((e or {}).get("reviewed_by") or "")
        if e is None:
            state = "left"
        elif not who or who == r.get("reviewer_email"):
            state = "untouched"
        elif who.endswith("@bot"):
            state = "by_procedure"
        elif _norm(e.get("unified_title")) == old:
            state = "kept"
        elif live.get(old, 0) == 0 and _norm(e.get("unified_title")) == plural.get(old):
            state = "renamed"
        else:
            state = "moved"
        by.setdefault(proc, {})[cid] = state
    procs = [dict(name=k, **_conf_counts(v)) for k, v in by.items()]
    procs.sort(key=lambda x: -x["placed"])
    allp = {}
    for v in by.values():
        allp.update(v)
    return {"ref": "exhibit", "unit": "titles", "procedures": procs, "total": _conf_counts(allp)}


def confidence_subjects(root):
    """Common SUBJ picks the nightly confirm settled (kb/csr_out/confirm/), against kb/discipline_canonical_subj4.json now."""
    seed = load_json(root, "kb/discipline_canonical_subj4.json").get("disciplines") or {}
    placed = {}
    proc_name = "confirm-authority"
    for f in sorted(glob.glob(os.path.join(root, "kb/csr_out/confirm/confirmed_*.json"))):
        with open(f, encoding="utf-8") as fh:
            d = json.load(fh)
        for r in d.get("rows") or []:
            disc = r.get("discipline")
            if not disc:
                continue
            e = seed.get(disc) or {}
            who = str(e.get("reviewed_by") or "")
            if not e.get("canonical_subj4"):
                state = "left"
            elif not who or who == r.get("reviewer_email"):
                state = "untouched"
            elif who.endswith("@bot"):
                state = "by_procedure"
            elif e.get("canonical_subj4") == r.get("value"):
                state = "kept"
            else:
                state = "moved"
            placed[disc] = state
    return {"ref": "subjects", "unit": "picks", "procedures": [dict(name=proc_name, **_conf_counts(placed))] if placed else [],
            "total": _conf_counts(placed)}


CR_RUNGS = (1, 2, 3, 4)   # the rungs a rule folds without a curator; the tab's words name them, so the filter does too


def confidence_cr(root):
    """Groups a rung 1 to 4 rule folded (kb/cr_reference_worklist.json), against the curator's decisions on them
    (kb/receipts/cr_reference_decisions_*.json, the committed record of cr_reference_decisions).
      kept      confirmed, the same wordings the rule folded;
      widened   confirmed, with wordings the rule had left in another group added by the person: the rule set none
                wrong and missed some, which is its own state so it never reads as plain trust (COBIx on #3027);
      moved     a rule's wording set aside, or the group read not a topic;
      untouched no decision, or one cleared or deferred, which settles nothing.
    Nothing here renames with a family: a group is its own family. The decisions on file are verdicts on fold
    proposals (which wording joins which group), matched to today's groups by key, never a review of a rung's
    output asked as such; the lane says so."""
    G = load_json(root, "kb/cr_reference_worklist.json")["groups"]
    receipts = []
    for p in sorted(glob.glob(os.path.join(root, "kb/receipts/cr_reference_decisions_*.json"))):
        with open(p, encoding="utf-8") as f:
            R = json.load(f)
        receipts.append((str(R.get("written_at") or ""), p, R))
    decided = {}
    for _, _, R in sorted(receipts, key=lambda x: x[:2]):   # by the receipt's own time, then its name
        for r in R.get("rows", []):
            decided[r.get("group_key")] = r   # the latest receipt row per group stands
    for r in live_cr_rows(root):   # then the live table's synced rows (CR_LIVE), the record a save lands in
        decided[r["group_key"]] = r
    by = {}
    for g in G:
        if not g.get("acts_automatically"):
            continue
        if g.get("rung") not in CR_RUNGS:
            raise ValueError("group %r acts automatically at rung %r, outside the rungs the count names" % (g.get("key"), g.get("rung")))
        r = decided.get(g["key"])
        rule = {m["rec"] for m in g["members"]}
        if not r or r.get("decision") not in SETTLES:
            state = "untouched"
        elif r.get("decision") != "confirmed" or set(r.get("excluded") or []) & rule:
            state = "moved"
        elif set(r.get("members") or []) - set(r.get("excluded") or []) - rule:
            state = "widened"
        else:
            state = "kept"
        by.setdefault("rung %s" % g.get("rung"), {})[g["key"]] = state
    procs = [dict(name=k, **_conf_counts(by[k], ("widened",))) for k in sorted(by)]
    allp = {}
    for v in by.values():
        allp.update(v)
    return {"ref": "cr", "unit": "groups", "procedures": procs, "total": _conf_counts(allp, ("widened",))}


def build_confidence(root):
    out = []
    for ref, fn in (("exhibit", confidence_exhibits), ("subjects", confidence_subjects), ("cr", confidence_cr)):
        try:
            out.append(fn(root))
        except Exception as e:  # noqa: BLE001  (a source that cannot be read says so, never a zero)
            out.append({"ref": ref, "error": "%s: %s" % (type(e).__name__, e)})
    return out


def next_batch(root):
    """The one small batch the first view opens on (Sam's Commons rulings, 2026-11-08, #2921 item 2): Another look's
    open cards in Exhibits, six at most, decided with Keep or Change from the evidence, then stop. The sweep never
    shows a card again once a person has kept or changed it, so its card count is what is still open.

    `cards` names the six, with the kb_curation keys a decision saves under (`_UNCLASSIFIED::<local title>`, the
    keys exhibits.js reconcileSweep reads), so the Commons can count the batch decided from the saves themselves
    and close it on the spot (COBIx on #2921, 2026-11-09: the card still read open after Sam decided all six)."""
    d = load_json(root, "kb/exhibits_sweep.json")
    cards = d.get("cards") or []
    n = min(len(cards), 6)
    if not n:
        return None
    rules = sorted({r for c in cards[:n] for r in (c.get("rules") or [])})
    return {"kind": "another-look", "n": n, "of": len(cards), "open": "#commons/lists/exhibits/look",
            "title": "Another look at %s exhibit title%s" % (fmt(n), "" if n == 1 else "s"),
            "teaches": "Keep what works, correct what does not; each answer teaches the next nightly sweep.",
            "stop": "The batch ends when its cards are decided.", "rules": rules,
            "cards": [{"id": c.get("id"), "current": c.get("current"),
                       "keys": [UNCLASS_PREFIX + l["raw"] for l in (c.get("locals") or []) if l.get("raw")]}
                      for c in cards[:n]],
            "at": d.get("generated_at")}


UNCLASS_PREFIX = "_UNCLASSIFIED::"
# The run logs whose open calls are decisions on a sheet (the session side of each row, kb/status/<project>.json).
CALL_LOGS = ["program-requirements", "exhibit", "course", "cr", "subjects"]


def decision_batches(root):
    """Each call a run log still holds open, one batch apiece, in the logs' order: the decision sheet it sits on.
    A log that cannot be read is named, never skipped as if it held nothing."""
    out = []
    for p in CALL_LOGS:
        try:
            d = load_json(root, "kb/status/%s.json" % p)
        except (OSError, ValueError) as e:
            out.append({"kind": "decision", "project": p, "error": "%s: %s" % (type(e).__name__, e)})
            continue
        for c in d.get("calls") or []:
            if (c.get("answer") or {}).get("words") or not c.get("title"):
                continue
            out.append({"kind": "decision", "project": p, "n": 1, "title": c.get("title"), "teaches": c.get("text"),
                        # Where it is answered: its sheet, else the view that holds its items (#3566: the college
                        # wording rule has no sheet; it opens #cr-reference/names).
                        "open": c.get("link") or (c.get("view") or {}).get("href"), "todo_id": c.get("todo_id"),
                        "chosen": c.get("if_no_reply"),
                        # An ask never blocks the queue (Sam, 2026-11-16, issue #3358): the default already stands.
                        "stop": "It stands unless you change it."})
    return out


def job_batches(queue):
    """The queue's items the CPL curator carries (the owner says so), each a job that opens filtered."""
    out = []
    for g in (queue or {}).get("reasons") or []:
        for i in g.get("items") or []:
            if not CURATOR_OWNER.match(str(i.get("owner") or "")) or i.get("error") or not i.get("n"):
                continue
            out.append({"kind": "job", "ref": i.get("ref"), "n": i.get("n"), "title": i.get("title"),
                        "words": i.get("words"), "teaches": i.get("owner"), "open": i.get("open"), "reason": g.get("key")})
    return out


def docket(root):
    """The Docket's open cases (#2963 step 2), from kb/docket/cases.json: each a decision a reviewer rules on in the
    Commons, with its evidence, its choices and the plan each choice runs. A done case leaves the list."""
    d = load_json(root, "kb/docket/cases.json")
    keep = ("id", "source", "addressee", "dr", "lane", "ref", "decides", "size", "evidence", "links", "choices",
            "plan_words", "no_reply", "sheet", "filed_at")
    return [{k: c.get(k) for k in keep if c.get(k) is not None}
            for c in d.get("cases") or [] if c.get("status") not in ("done", "partial") and c.get("id") and c.get("choices")]


def batches(root, queue, cases=None):
    """The ordered list of small batches (COBIx on #2921, 2026-11-09, ask 2: "always offer the next step"): Another
    look, then the Docket's open cases (ruled in place, #2963 step 2), then each decision a run log holds open on a
    sheet no case carries, then the queue's jobs Sam carries. The first view shows the first one not done; when none
    is left it says so plainly."""
    out = []
    a = next_batch(root)
    if a:
        out.append(a)
    cases = cases or []
    for c in cases:
        out.append({"kind": "case", "id": c["id"], "n": (c.get("size") or {}).get("n"), "title": c.get("decides"),
                    # Wave 1 item 5: a case batch opens the decision record.
                    "open": "#commons/details/decisions/" + c["id"], "addressee": c.get("addressee")})
    # A sheet a case now carries is ruled here, so its run-log call is no second batch.
    on_docket = {c.get("sheet") for c in cases if c.get("sheet")}
    out.extend(b for b in decision_batches(root) if b.get("error") or b.get("open") not in on_docket)
    out.extend(job_batches(queue))
    return out


BUILDING = [
    ("credentials", "Industry credentials", "#exhibits", building_credentials),
    ("outcomes", "Course outcomes", "#coci-lookup", building_outcomes),
    ("skills", "Skills", None, building_skills),
]

def build_with_history(root, now=None):
    """The status document and the day history that goes beside it."""
    rows = []
    for key, title, tab, fn in ROWS:
        try:
            row = fn(root)
        except Exception as e:  # noqa: BLE001
            row = unread_row(key, title, tab, "%s: %s" % (type(e).__name__, e))
        rows.append(row)
    building = []
    for key, title, tab, fn in BUILDING:
        try:
            row = fn(root)
        except Exception as e:  # noqa: BLE001
            row = unread_row(key, title, tab, "%s: %s" % (type(e).__name__, e))
        building.append(row)
    queue = build_queue(rows)
    now = now or iso_now()
    today = pt_day(now) or now[:10]
    history = record_history(load_history(root), now[:10], routine_readings(rows), pair_readings(rows), pair_day=today)
    try:
        history["pairs"] = stamp_subject_work(history.get("pairs") or {}, subject_saves(root), held_waiting(root), today)
    except Exception as e:  # noqa: BLE001  (an unreadable saves or held file leaves the unit as the last build wrote it)
        print("[commons_status] subject work not stamped: %s: %s" % (type(e).__name__, e), file=sys.stderr)
    queue["stalled"] = build_stalled(rows, history, now)
    dk = _safe(docket, root)
    bl = _safe(lambda r: batches(r, queue, dk if isinstance(dk, list) else []), root)
    nb = (next((b for b in bl if not b.get("error")), None) if isinstance(bl, list) else bl)
    # The course SLO and objective series has one writer, the live read's builder (stamp_outcomes, called from
    # kb/_build_commons_data_status.py, Sam, 2026-11-30). This build carries the series through as loaded: when it
    # stamped from its own checkout too, a run that checked out an older live read could push the day's entry back
    # over a newer one (COBIx on #3998).
    return {"schema": SCHEMA, "written_at": now, "rows": rows, "building": building, "queue": queue,
            "confidence": build_confidence(root), "docket": dk, "batches": bl, "next_batch": nb,
            "credential_list": _safe(credential_list, root), "membership": _safe(membership_gap, root)}, history


def build(root, now=None):
    return build_with_history(root, now)[0]


def _safe(fn, root):
    try:
        return fn(root)
    except Exception as e:  # noqa: BLE001
        return {"error": "%s: %s" % (type(e).__name__, e)}


def same_but_stamp(path, data):
    """True when the file at `path` holds `data` with only its written_at different."""
    try:
        prior = load_json(".", path)
    except (OSError, ValueError):
        return False
    now = json.loads(json.dumps(data, ensure_ascii=False))
    prior.pop("written_at", None)
    now.pop("written_at", None)
    return prior == now


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--root", default=".", help="the repo root (default: the working directory)")
    ap.add_argument("--out", default=None, help="where to write (default: kb/status/commons.json under --root)")
    ap.add_argument("--quiet", action="store_true")
    ap.add_argument("--if-changed", action="store_true",
                    help="leave the file as it stands when only its written_at would move")
    ap.add_argument("--backfill-outcomes", action="store_true",
                    help="first fill the history's outcomes series from the commits of kb/status/commons_data.json")
    a = ap.parse_args(argv)
    if a.backfill_outcomes and not a.out:
        h = load_history(a.root)
        h = dict(h, outcomes=dict(backfill_outcomes(a.root), **(h.get("outcomes") or {})))
        write_history(a.root, h)
    data, history = build_with_history(a.root)
    out = a.out or os.path.join(a.root, OUT)
    os.makedirs(os.path.dirname(out) or ".", exist_ok=True)
    if not (a.if_changed and same_but_stamp(out, data)):
        with open(out, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=1, ensure_ascii=False)
            f.write("\n")
    if not a.out:   # a build to another path is a look, and a look must not move the day's record
        write_history(a.root, history)
    if not a.quiet:
        for r in data["rows"]:
            p = r["pair"][0]
            print("%-28s %s of %s%s" % (r["title"], p["n"], p["of"], ("  [" + r["error"] + "]") if r.get("error") else ""))
        print("wrote", out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
