#!/usr/bin/env python3
"""queue_status.py — stamp and check kb/status/<project>.json, a Progress view's status file.

The Program Requirements tab's Progress view (program_requirements.js, Sam's 2026-10-07
ask: "a workflow dashboard to monitor the progress") reads the harvest's tables live,
every record included (Sam, Open Asks Sheet 67). What no browser read can know comes from
this file instead, written at every checkpoint (.claude/commands/checkpoint.md, step 12):
the run, meaning the session that last worked the queue and its handoff, the CPL Queue
routine's next firing, the next step, the calls waiting on Sam, and what changed
(program_source_registry_history has no anon grant).

The `unchecked` list (every record no person had checked) is no longer written: since
Sam's 2026-10-17 ruling ("I am trusting your procedures") no record waits on a person,
and the view counts every record from its own index. At 15,914 rows it made this file
3.5 MB, read on every visit (S415). A file that still carries one is validated.

It also keeps the headline's history (Sam, 2026-10-08: COCI's active programs beside
"the ones with complete harvested ROEP data", "so she can get the BIG vision and
progress"): one entry per day in `headline`, so the pair has a trend. Complete means an
active program's record passes the machine checks (program_record_machine_pass); entries
before 2026-10-18 counted the records a person checked (`checked`). The view reads the
pair live; the list is the record.

Never widen a policy to fill the view; this file is the chosen alternative (S343, the
handoff's option b).

Since S419 (the Commons' step 1, Sam's Open Asks Sheet 95 card 1) every common reference's
Progress view reads its own file under kb/status/, drawn by the shared commons_progress.js;
Program Requirements' is kb/status/program-requirements.json (kb/queue_status.json until
S418). `--project <id>` names another project's file; the default is Program Requirements'.

Usage, from the repo root:
  python3 scripts/queue_status.py --check [--project program-requirements]
      validate the committed file; exit 1 and name each fault
  python3 scripts/queue_status.py --stamp [--next-run 2026-10-08T15:07:00Z]
                                          [--headline ACTIVE COMPLETE COLLEGES]
      set written_at to now (UTC) and, if given, the routine's next firing (read it with
      get_trigger on the CPL Queue routine) and today's headline entry (read the three
      counts with the query --headline-sql prints; a second stamp the same day replaces
      that day's entry), then validate
  python3 scripts/queue_status.py --headline-sql
      print the headline's query (run it through the Supabase MCP)

  python3 scripts/queue_status.py --harvest-sql
      print the one query behind the whole-harvest measure (run it through the Supabase MCP)
  python3 scripts/queue_status.py --harvest '<the query's row as JSON>'
      set the harvest block (alone or with --stamp; it never moves written_at) (Sam, 2026-10-13: "an overall measure ... how far we are through
      the whole harvest process"): the five parts' counts, with the gaps the committed capture
      reports filed added to the programs with ROEP data

The session writes the prose fields; the script owns the clock. Guard:
tests/queue_status_test.py.
"""
import argparse
import datetime as dt
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# One status file per common reference, kb/status/<project>.json (S419, the Commons' step 1; Sam's
# Open Asks Sheet 95 card 1). Program Requirements' was kb/queue_status.json from S343 to S418.
PROJECT = "program-requirements"
STATUS_DIR = os.path.join(ROOT, "kb", "status")
PATH = os.path.join(ROOT, "kb", "status", "program-requirements.json")
TAB = os.path.join(ROOT, "program_requirements.js")


def path_for(project):
    """The status file of a project, by its id (the file's basename)."""
    if not re.match(r"^[a-z][a-z0-9-]*$", project or ""):
        raise SystemExit("queue_status: a project id is lowercase words and hyphens, not %r" % (project,))
    return os.path.join(STATUS_DIR, project + ".json")

ISO = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$")
DAY = re.compile(r"^\d{4}-\d{2}-\d{2}$")
# Outward-ish text on a COBI view: plain words (CLAUDE.md, presentation rules).
GLYPH = re.compile("[←-⇿☀-➿⬀-⯿\U0001f300-\U0001faff]")
# A rendered run-log field names no person (2026-12-14: public pages show what was ruled and when, never who).
PERSON = re.compile(r"\bSam\b")


def part_ids(src=None):
    """The PARTS ids the view defines, read from the view so the two never drift."""
    if src is None:
        with open(TAB, encoding="utf-8") as f:
            src = f.read()
    m = re.search(r"var PARTS = \[(.*?)\n  \];", src, re.S)
    return re.findall(r'\{ id: "([a-z_]+)", title:', m.group(1)) if m else []


def faults(q, root=ROOT, parts=None):
    """Every way q falls short of what the view reads; [] when it is sound."""
    out = []

    def need(cond, why):
        if not cond:
            out.append(why)

    def text(v, where, required=True):
        if v is None and not required:
            return
        if not isinstance(v, str) or not v.strip():
            out.append(where + " must be non-empty text")
            return
        if GLYPH.search(v):
            out.append(where + " carries a glyph; use words")
        if "**" in v or re.match(r"^\s*[-*•]\s", v):
            out.append(where + " carries markdown; the view shows plain text")
        if where != "decider" and not where.endswith(".by") and PERSON.search(v):
            out.append(where + " names a person; a public page says what was ruled and when, never who (Acted on, ruling, a curator)")

    if not isinstance(q, dict):
        return ["the file must hold one JSON object"]
    need(q.get("schema") == 1, "schema must be 1")
    text(q.get("project"), "project", required=False)
    need(isinstance(q.get("written_at"), str) and ISO.match(q.get("written_at") or ""),
         "written_at must be an ISO time in UTC (run --stamp)")
    need(isinstance(q.get("session"), int) and q.get("session") > 0, "session must be the session number")
    text(q.get("moniker"), "moniker")
    text(q.get("run"), "run")
    text(q.get("decider"), "decider", required=False)
    h = q.get("handoff")
    need(isinstance(h, str) and re.match(r"^docs/session_\d+_handoff\.md$", h or "")
         and os.path.exists(os.path.join(root, h or "")),
         "handoff must name a docs/session_<N>_handoff.md that exists")
    nr = q.get("next_run")
    if nr is not None:
        need(isinstance(nr, dict), "next_run must be an object")
        if isinstance(nr, dict):
            text(nr.get("name"), "next_run.name")
            need(isinstance(nr.get("at"), str) and ISO.match(nr.get("at") or ""), "next_run.at must be an ISO time in UTC")
            need(isinstance(nr.get("every_hours"), (int, float)) and nr.get("every_hours") >= 0,
                 "next_run.every_hours must be a number of hours (0 for a one-time run)")
    # The Programs job's round of Sam's rulings (S778, #4309 1.c): hand-kept, read by the Priority List
    # (commons_front.js programsRound). Every write here loads the whole file and dumps it back, so the key rides along.
    rd = q.get("round")
    if rd is not None:
        need(isinstance(rd, dict) and isinstance(rd.get("key"), str) and rd.get("key").strip()
             and isinstance(rd.get("items"), list) and rd.get("items")
             and all(isinstance(x, str) and x.strip() for x in rd.get("items")),
             "round must be {key: text, items: [text, ...]} when present")
    un = q.get("unchecked")
    need(un is None or isinstance(un, list), "unchecked must be a list when present (no longer written; see the docstring)")
    for i, u in enumerate(un if isinstance(un, list) else []):
        w = "unchecked[%d]" % i
        if not isinstance(u, dict):
            out.append(w + " must be an object")
            continue
        for k in ("college", "program", "control_number"):
            text(u.get(k), w + "." + k)
        need(isinstance(u.get("loaded"), str) and DAY.match(u.get("loaded") or ""), w + ".loaded must be a date, YYYY-MM-DD")
    ns = q.get("next_step")
    need(isinstance(ns, dict), "next_step must be an object with a title and text")
    if isinstance(ns, dict):
        text(ns.get("title"), "next_step.title")
        text(ns.get("text"), "next_step.text")
        # No typed-in figures (CLAUDE.md, Collection rules): the title shows bare as a card's "Next:" line, beside the
        # live count it would contradict by morning (S764: "Name the 4 held titles" beside the 7 the Priority List
        # counted). A count belongs to the view that computes it; the text may cite one "as of" with its source.
        need(not re.search(r"\d", ns.get("title") or ""),
             "next_step.title carries a figure; name the work and let its view count it (put an 'as of' figure in next_step.text)")
    calls = q.get("calls")
    need(isinstance(calls, list), "calls must be a list (empty when nothing waits on Sam)")
    for i, c in enumerate(calls if isinstance(calls, list) else []):
        w = "calls[%d]" % i
        if not isinstance(c, dict):
            out.append(w + " must be an object")
            continue
        text(c.get("title"), w + ".title")
        text(c.get("text"), w + ".text")
        text(c.get("if_no_reply"), w + ".if_no_reply", required=False)
        need(c.get("link") is None or (isinstance(c.get("link"), str) and c["link"].startswith("https://")),
             w + ".link must be an https address")
        text(c.get("link_text"), w + ".link_text", required=False)
        # The decider's answer from the sheet (Sam, 2026-10-21): a call carrying one counts as
        # answered on the Progress view, Sam's to-dos and the Commons dash, and shows its words.
        a = c.get("answer")
        if a is not None:
            need(isinstance(a, dict), w + ".answer must be an object with by, at and words")
            if isinstance(a, dict):
                text(a.get("by"), w + ".answer.by")
                text(a.get("words"), w + ".answer.words")
                need(isinstance(a.get("at"), str) and bool(DAY.match(a.get("at") or "")), w + ".answer.at must be a date, YYYY-MM-DD")
        v = c.get("view")
        if v is not None:
            need(isinstance(v, dict) and isinstance(v.get("href"), str)
                 and (v["href"].startswith("https://") or re.match(r"^#[A-Za-z0-9_.~/-]+$", v["href"])),
                 w + ".view.href must be an https address or a COBI address (#cpl-pathways, #cr-reference/names)")
            text((v or {}).get("text") if isinstance(v, dict) else None, w + ".view.text")
        # Where Sam answers it (Sam, 2026-10-13, on his phone: "if there are open questions I
        # can address for any, add a link on those card to where I can answer those"). S380's
        # three calls carried none, so the cards named a question with nowhere to tap.
        need(bool(c.get("link") or c.get("view") or c.get("records") or c.get("todo_id")),
             w + " needs a place to answer it: a link (the sheet card), a view, the records it names, or a todo_id")
        # A to-do Sam marks done on its card (S527, Sam 2026-10-30): the key queue_todo_done_add takes.
        if c.get("todo_id") is not None:
            need(isinstance(c.get("todo_id"), str) and bool(re.match(r"^[a-z0-9][a-z0-9-]{1,80}$", c.get("todo_id") or "")),
                 w + ".todo_id must be lower-case letters, digits and hyphens (the key queue_todo_done takes)")
        # The part whose card carries the call's answer link, beside the side column's card.
        if c.get("part") is not None:
            known_parts = parts if parts is not None else part_ids()
            need(c.get("part") in known_parts, w + ".part names no part (the view's parts: " + ", ".join(known_parts) + ")")
        # A call that names records (S354): the Progress card lists each with Confirm and
        # Needs a fix, so each needs the key the verdict RPC takes.
        recs = c.get("records")
        if recs is not None:
            need(isinstance(recs, list) and len(recs) > 0, w + ".records must be a non-empty list when present")
            for j, r in enumerate(recs if isinstance(recs, list) else []):
                rw = "%s.records[%d]" % (w, j)
                if not isinstance(r, dict):
                    out.append(rw + " must be an object")
                    continue
                text(r.get("college"), rw + ".college")
                text(r.get("control_number"), rw + ".control_number")
                text(r.get("label"), rw + ".label", required=False)
    notes = q.get("notes", {})
    need(isinstance(notes, dict), "notes must map a part id to its foot line")
    known = parts if parts is not None else part_ids()
    for k, v in (notes.items() if isinstance(notes, dict) else []):
        need(k in known, "notes." + k + " names no part (the view's parts: " + ", ".join(known) + ")")
        text(v, "notes." + k)
    hl = q.get("headline")
    need(isinstance(hl, list), "headline must be a list of the pair recorded at each checkpoint")
    prev = ""
    for i, e in enumerate(hl if isinstance(hl, list) else []):
        w = "headline[%d]" % i
        if not isinstance(e, dict):
            out.append(w + " must be an object")
            continue
        d = e.get("day")
        need(isinstance(d, str) and DAY.match(d or ""), w + ".day must be a date, YYYY-MM-DD")
        need("complete" in e or "checked" in e, w + " needs complete (or checked, before 2026-10-18)")
        for k in ("active", "colleges", "complete", "checked"):
            if k in ("complete", "checked") and k not in e:
                continue
            need(isinstance(e.get(k), int) and not isinstance(e.get(k), bool) and e.get(k) >= 0,
                 w + "." + k + " must be a whole number")
        for k in ("complete", "checked"):
            if isinstance(e.get("active"), int) and isinstance(e.get(k), int):
                need(e[k] <= e["active"], w + "." + k + " cannot exceed active")
        if "gaps_noted" in e:
            g = e.get("gaps_noted")
            need(isinstance(g, int) and not isinstance(g, bool) and g >= 0, w + ".gaps_noted must be a whole number")
            if isinstance(g, int) and isinstance(e.get("complete"), int) and isinstance(e.get("active"), int):
                need(e["complete"] + g <= e["active"], w + ": complete plus gaps_noted cannot exceed active")
        if "tail" in e:
            t = e.get("tail")
            need(isinstance(t, int) and not isinstance(t, bool) and t >= 0, w + ".tail must be a whole number")
            if isinstance(t, int) and isinstance(e.get("complete"), int) and isinstance(e.get("active"), int):
                need(e["complete"] + (e.get("gaps_noted") if isinstance(e.get("gaps_noted"), int) else 0) + t <= e["active"],
                     w + ": complete plus gaps_noted plus tail cannot exceed active")
        if "counting_change" in e:
            # A day whose collected count moved because a counting rule changed (Sam, 2026-11-30): the ETA marks it and
            # leaves its collected rise out of the 7-day pace. The words say what changed.
            text(e.get("counting_change"), w + ".counting_change")
        if isinstance(d, str):
            need(d > prev, w + ".day must come after the entry before it (one entry per day, oldest first)")
            prev = d
    if "harvest" in q:
        out.extend(harvest_faults(q.get("harvest")))
    ch = q.get("changes")
    need(isinstance(ch, list), "changes must be a list")
    for i, c in enumerate(ch if isinstance(ch, list) else []):
        w = "changes[%d]" % i
        if not isinstance(c, dict):
            out.append(w + " must be an object")
            continue
        need(isinstance(c.get("at"), str) and ISO.match(c.get("at") or ""), w + ".at must be an ISO time in UTC")
        text(c.get("text"), w + ".text")
    return out


# The headline's pair (Sam, 2026-10-08): COCI's active programs, the ones whose record passes the
# machine checks (complete), and the colleges they are at. The view counts the same live from its
# index; program_record_machine_pass is the server's own reading of the checks.
HEADLINE_SQL = """with act as (select college, control_number from coci_college_programs where status = 'Active'),
c as (select r.college from program_requirement_records r
      join act a on a.college = r.college and a.control_number = r.control_number
      where public.program_record_machine_pass(r.checks))
select (select count(*) from act) active, (select count(*) from c) complete,
  (select count(distinct college) from c) colleges;"""


# The whole harvest's counts, in one read (the Progress view's "The whole harvest" band). Programs
# and courses are COCI's active ones; a record counts when it is an active program's.
# A course is one (college, course key) and an SLO matches on that key: kb/course_key.py's key, the code
# uppercased with its spaces and hyphens removed and its leading zeros folded where the fold is unambiguous at
# the college (S761, superseding d-course-key-normalized-s648: Solano's ACCT 1 and its outline's ACCT 001 are
# one course; where two distinct codes in one source fold to one key, both keep the raw key). The Commons data
# dashboard (kb/_commons_data_live.py) and the SLO scheduler's gap read the same key. An empty key is no course.
# An outline row flagged misfiled (tenant_college_differs, control_number_conflict; kb/loaded_outranks_notes.py)
# never counts as an SLO.
sys.path.insert(0, os.path.join(ROOT, "kb"))
import course_key as CK  # noqa: E402  (the one course key, S761)
import loaded_outranks_notes as LO  # noqa: E402  (the misfiled flags, S761)
COURSE_KEY_SQL = CK.COURSE_KEY_SQL
FOLD_SQL = CK.FOLD_SQL
MISFILED_SQL = "array[%s]::text[]" % ", ".join("'%s'" % f for f in LO.NOT_LOADED_FLAGS)
HARVEST_SQL = """with act as (select college, control_number from coci_college_programs where status = 'Active'),
rec as (select r.record, r.checks, r.display from program_requirement_records r
        join act a on a.college = r.college and a.control_number = r.control_number),
pcr as (select distinct pc.college, """ + COURSE_KEY_SQL % "pc.course_code" + """ raw from coci_program_courses pc
        join act a on a.college = pc.college and a.control_number = pc.program_control_number
        where """ + COURSE_KEY_SQL % "coalesce(pc.course_code, '')" + """ <> ''),
ocr as (select distinct o.college, o.kind, """ + COURSE_KEY_SQL % "o.course_code" + """ raw from course_outcomes o
        where o.kind in ('slo', 'objective') and """ + COURSE_KEY_SQL % "coalesce(o.course_code, '')" + """ <> ''
          and not (coalesce(o.flags, '{}'::text[]) && """ + MISFILED_SQL + """)),
amb as (select college, """ + FOLD_SQL % "raw" + """ f from pcr group by 1, 2 having count(*) > 1
        union select college, """ + FOLD_SQL % "raw" + """ f from (select distinct college, raw from ocr) x group by 1, 2 having count(*) > 1),
crs as (select distinct p.college, case when m.f is null then """ + FOLD_SQL % "p.raw" + """ else p.raw end code_key
        from pcr p left join amb m on m.college = p.college and m.f = """ + FOLD_SQL % "p.raw" + """),
slo as (select distinct o.college, case when m.f is null then """ + FOLD_SQL % "o.raw" + """ else o.raw end code_key
        from ocr o left join amb m on m.college = o.college and m.f = """ + FOLD_SQL % "o.raw" + """ where o.kind = 'slo'),
outl as (select distinct o.college, case when m.f is null then """ + FOLD_SQL % "o.raw" + """ else o.raw end code_key
         from ocr o left join amb m on m.college = o.college and m.f = """ + FOLD_SQL % "o.raw" + """),
""" + CK.PREFIX_SQL + """,
""" + CK.RENAMED_SQL + """
select (select count(*) from program_source_registry) colleges,
  (select count(*) from program_source_registry where catalog_url is not null) catalog_links,
  (select count(*) from program_source_registry where cor_access is not null) cms_links,
  (select count(*) from program_source_registry where sequence_source is not null and sequence_source <> 'unknown') ppm_links,
  (select count(*) from act) active_programs,
  (select count(*) from rec where display is not null) roep_programs,
  (select count(*) from rec where checks is not null) coci_compared,
  (select count(*) from rec where record->'program' ? 'outcomes') plo_read,
  (select count(*) from rec where record->'program' ? 'careers') careers_read,
  (select count(*) from crs) program_courses,
  (select count(*) from crk c join slo s on s.college = c.college and s.code_key = c.code_key)
    + (select count(*) from rnc) slo_courses;"""
HARVEST_KEYS = ("colleges", "catalog_links", "cms_links", "ppm_links", "active_programs", "roep_programs",
                "coci_compared", "plo_read", "careers_read", "program_courses", "slo_courses")
WHOLE_PARTS = {"links": ("catalog", "cms", "ppm"), "roep": None, "coci": None,
               "outcomes": ("slo", "plo"), "careers": None}


def filed_gaps(root=ROOT):
    """Programs a read accounted for without a record: not found, a page another program
    claimed, or no course list in COCI, as each committed capture report files them."""
    import glob
    n = 0
    for p in glob.glob(os.path.join(root, "kb", "program_requirements_college", "*", "capture.json")):
        try:
            with open(p, encoding="utf-8") as f:
                c = json.load(f)
        except (OSError, ValueError):
            continue
        n += len(c.get("not_found") or []) + len(c.get("page_claimed") or []) + len(c.get("page_challenged") or [])
        n += int((c.get("by_method") or {}).get("no_closed_list") or 0)
    return n


def harvest_block(row, day, gaps):
    """The status file's harvest block from the query's row: each part a [have, of] pair."""
    r = {k: int(row[k]) for k in HARVEST_KEYS}
    act = r["active_programs"]
    return {
        "day": day,
        "gaps": gaps,
        "parts": {
            "links": {"catalog": [r["catalog_links"], r["colleges"]], "cms": [r["cms_links"], r["colleges"]],
                      "ppm": [r["ppm_links"], r["colleges"]]},
            "roep": [min(r["roep_programs"] + gaps, act), act],
            "coci": [r["coci_compared"], act],
            "outcomes": {"slo": [r["slo_courses"], r["program_courses"]], "plo": [r["plo_read"], act]},
            "careers": [r["careers_read"], act],
        },
    }


def harvest_faults(h):
    out = []
    if not isinstance(h, dict):
        return ["harvest must be an object"]
    if not (isinstance(h.get("day"), str) and DAY.match(h.get("day") or "")):
        out.append("harvest.day must be a date, YYYY-MM-DD")
    parts = h.get("parts")
    if not isinstance(parts, dict):
        return out + ["harvest.parts must be an object"]

    def pair(v, w):
        if not (isinstance(v, list) and len(v) == 2 and all(isinstance(n, int) and not isinstance(n, bool) and n >= 0 for n in v)):
            out.append(w + " must be a [have, of] pair of whole numbers")
        elif v[1] == 0 or v[0] > v[1]:
            out.append(w + " must have of > 0 and have <= of")

    for k, halves in WHOLE_PARTS.items():
        v = parts.get(k)
        if halves:
            if not isinstance(v, dict):
                out.append("harvest.parts." + k + " must hold " + ", ".join(halves))
                continue
            for hk in halves:
                pair(v.get(hk), "harvest.parts." + k + "." + hk)
        else:
            pair(v, "harvest.parts." + k)
    extra = set(parts) - set(WHOLE_PARTS)
    if extra:
        out.append("harvest.parts names parts the view does not draw: " + ", ".join(sorted(extra)))
    return out


CENSUS = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "kb", "status", "harvest_gap_census.json")


def census_gaps_noted(path=CENSUS):
    """The census's programs collected with their gaps noted, or None when the file holds none."""
    try:
        with open(path, encoding="utf-8") as f:
            n = (json.load(f).get("collected_with_gaps") or {}).get("programs")
    except (OSError, ValueError):
        return None
    return n if isinstance(n, int) and not isinstance(n, bool) else None


def census_set_aside(path=CENSUS):
    """The census's programs set aside, college to confirm (Sam, 2026-12-09, r-set-aside-not-in-catalog-ad-sam-2026-12-09:
    letters A and D of the not-in-catalog rounds, out of the outstanding count), with those flagged discontinued, which are
    out of the queue the same way (kb/_catalog_coverage.py counts both); None when the file holds no set-aside."""
    try:
        with open(path, encoding="utf-8") as f:
            c = json.load(f)
    except (OSError, ValueError):
        return None
    n, gone = ((c.get(k) or {}).get("programs") for k in ("set_aside", "discontinued"))
    if not isinstance(n, int) or isinstance(n, bool):
        return None
    return n + (gone if isinstance(gone, int) and not isinstance(gone, bool) else 0)


def census_duplicates(path=CENSUS):
    """Of the census's set aside, the programs flagged Duplicate in COCI (a second COCI listing of a loaded program;
    kb/reference/count_labels.json), or None when the census names no such count."""
    try:
        with open(path, encoding="utf-8") as f:
            n = (json.load(f).get("set_aside") or {}).get("duplicate_in_coci")
    except (OSError, ValueError):
        return None
    return n if isinstance(n, int) and not isinstance(n, bool) else None


def census_tail(path=CENSUS):
    """The census's gap: the Active programs it still lists with a cause (no course list in the state's file, no page
    found), which Sam's Dec 13, 2026 re-plan sets aside from the Collect target as the tail
    (r-collect-tail-set-aside-sam-2026-12-13; docs/rulings_sources/2026-12-13-collect-replan.md). None when the file
    holds no live count."""
    try:
        with open(path, encoding="utf-8") as f:
            c = json.load(f)
    except (OSError, ValueError):
        return None
    n = c.get("gap")
    return n if c.get("basis") == "live" and isinstance(n, int) and not isinstance(n, bool) else None


def add_headline(hist, day, active, complete, colleges, gaps_noted=None, set_aside=None, tail=None, duplicates=None):
    """hist with day's entry set to the pair: replaced when the day is already there. gaps_noted is the census's
    collected-with-gaps count, which the Collections ETA counts as collected (Sam, 2026-11-28,
    r-eta-gaps-noted-count-collected-sam-2026-11-28)."""
    old = [e for e in (hist if isinstance(hist, list) else []) if isinstance(e, dict) and e.get("day") == day]
    hist = [e for e in (hist if isinstance(hist, list) else []) if not (isinstance(e, dict) and e.get("day") == day)]
    row = {"day": day, "active": active, "complete": complete, "colleges": colleges}
    if gaps_noted is not None:
        row["gaps_noted"] = gaps_noted
    # The programs set aside, college to confirm, leave the Programs card's target (commons_program_records.js).
    if set_aside is not None:
        row["set_aside"] = set_aside
    # Of set_aside, the second COCI listings: flagged Duplicate in COCI beside the bar (count_labels.json).
    if duplicates is not None:
        row["duplicate_in_coci"] = duplicates
    # The tail, set aside from the target and counted beside it (Sam, 2026-12-13; commons_program_records.js).
    if tail is not None:
        row["tail"] = tail
    # A counting-change mark is a person's or a session's word on the day; a rerun of the day keeps it.
    if old and old[0].get("counting_change"):
        row["counting_change"] = old[0]["counting_change"]
    hist.append(row)
    return sorted(hist, key=lambda e: str(e.get("day", "")))


def census_headline(hist, path=CENSUS):
    """hist with the census's day added (S755, 2026-11-29): the nightly harvest-gap census counts the same Active
    universe live (universe, passing, collected_with_gaps), so it writes the headline's day itself and the Commons
    clock moves every night, not only at a checkpoint. The day is the census's own written_at date (UTC), the same
    key --stamp uses. The census counts no colleges for passing programs, so the row carries the last day's college
    count forward. None when the census holds no live count."""
    try:
        with open(path, encoding="utf-8") as f:
            c = json.load(f)
    except (OSError, ValueError):
        return None
    uni, ok, at = c.get("universe"), c.get("passing"), str(c.get("written_at") or "")[:10]
    if c.get("basis") != "live" or not isinstance(uni, int) or not isinstance(ok, int) or not re.match(r"^\d{4}-\d{2}-\d{2}$", at):
        return None
    prior = [e for e in (hist if isinstance(hist, list) else []) if isinstance(e, dict) and str(e.get("day", "")) < at]
    colleges = prior[-1].get("colleges") if prior else None
    if not isinstance(colleges, int):
        return None
    return add_headline(hist, at, uni, ok, colleges, gaps_noted=census_gaps_noted(path), set_aside=census_set_aside(path),
                        tail=census_tail(path), duplicates=census_duplicates(path))


def now_iso():
    return dt.datetime.now(dt.timezone.utc).replace(microsecond=0).strftime("%Y-%m-%dT%H:%M:%SZ")


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", action="store_true", help="validate the committed file")
    ap.add_argument("--stamp", action="store_true", help="set written_at to now, then validate")
    ap.add_argument("--next-run", help="the CPL Queue routine's next firing, ISO UTC (get_trigger's next_run_at)")
    ap.add_argument("--headline", nargs=3, type=int, metavar=("ACTIVE", "COMPLETE", "COLLEGES"),
                    help="today's pair: COCI's active programs, the complete ones, their colleges (--headline-sql)")
    ap.add_argument("--gaps-noted", type=int, help="programs collected with gaps noted (default: the committed census's count)")
    ap.add_argument("--headline-sql", action="store_true", help="print the headline's query and exit")
    ap.add_argument("--headline-from-census", action="store_true",
                    help="add the census's day to the headline from kb/status/harvest_gap_census.json (the nightly census job)")
    ap.add_argument("--harvest", metavar="ROW_JSON",
                    help="the whole-harvest query's row (--harvest-sql prints the query), as JSON")
    ap.add_argument("--harvest-sql", action="store_true", help="print the whole-harvest query and exit")
    ap.add_argument("--project", default=PROJECT, help="the project whose kb/status/<project>.json to read (default: Program Requirements')")
    ap.add_argument("--path", default=None, help="a file elsewhere (the tests); otherwise --project names it")
    a = ap.parse_args(argv)
    if a.path is None:
        a.path = path_for(a.project)
    if a.harvest_sql:
        print(HARVEST_SQL)
        return 0
    if a.headline_sql:
        print(HEADLINE_SQL)
        return 0
    with open(a.path, encoding="utf-8") as f:
        q = json.load(f)
    if a.stamp:
        q["written_at"] = now_iso()
        if a.next_run:
            nr = q.get("next_run") or {"name": "CPL Queue", "every_hours": 24}
            nr["at"] = re.sub(r"\.\d+Z$", "Z", a.next_run.replace("+00:00", "Z"))
            q["next_run"] = nr
        if a.headline:
            g = a.gaps_noted if a.gaps_noted is not None else census_gaps_noted()
            q["headline"] = add_headline(q.get("headline"), q["written_at"][:10], *a.headline, gaps_noted=g,
                                         set_aside=census_set_aside(), tail=census_tail(),
                                         duplicates=census_duplicates())
    if a.headline_from_census:
        h = census_headline(q.get("headline"))
        if h is None:
            print("[queue_status] the census holds no live count; the headline is unchanged")
        else:
            q["headline"] = h
    if a.harvest:
        # The harvest's own day; it never moves written_at, which names the last checkpoint.
        row = json.loads(a.harvest)
        if isinstance(row, list):
            row = row[0]
        q["harvest"] = harvest_block(row, now_iso()[:10], filed_gaps())
    if a.stamp or a.harvest or a.headline_from_census:
        with open(a.path, "w", encoding="utf-8") as f:
            json.dump(q, f, indent=2, ensure_ascii=False)
            f.write("\n")
    bad = faults(q)
    for b in bad:
        print("queue_status: " + b)
    if not bad:
        print("queue_status: ok (written " + q["written_at"] + ", S" + str(q["session"]) + " " + q["moniker"] + ")")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
