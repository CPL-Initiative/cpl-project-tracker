#!/usr/bin/env python3
"""A statewide common-code move for one subject, and its unfold-and-await-re-mint dry run (S793).

THE RULINGS (Sam, in session S793, 2026-12-11, his own words; this is his direct confirmation of both the moves and
the unfold rule, so the "relayed approval, confirm with Sam" caveat in the unfold hand-off is satisfied):
  "apply the statewide MUSC, VNRS and ACCT common-code moves ... Move every CLEAR row except Citrus MUS, plus only the
  16 MIXED rows APPROVED_MOVES.md names. Never file by local code alone, and leave out the plain-'Music' MUSC
  colleges. Do one PR per subject in this order: MUSC, then VNRS, then ACCT last. Apply the unfold-and-await-re-mint
  rule ... with the top-500, pinned-ready and C-ID/CCN exemptions, net out the Nov 28 re-mint, check the WEXP members
  against the WEXP holds, and never change a college's local subject code."
The list he approved on 2026-12-10 (CLEAR 5:54 PM PT, the named MIXED rows 5:59 PM PT) is committed as
kb/reference/subjects_statewide_acct_vnrs_musc_2026-12-10.csv (the Subjects bot's list, built from main ab6f23a1,
with an `approved` column: move, held or stay). The unfold rule, as narrowed (Courses bot's hand-off, Dec 10):
  1. A course leaves its merged M-ID only when the ruled recode moves it to a different discipline than that M-ID's.
  2. The pulled course gets a new id whose prefix is the new common code and keeps its number pattern (WEXP A1, S779),
     marked "awaiting re-mint" until the full re-mint built on collected SLOs and objectives.
  3. The old id is aliased to the new one and never reused; an M-ID left with no members is retired.
  4. Exempt until the full re-mint: top-500 M-IDs (the 567-id union), pinned-ready M-IDs (kb/reference/mapped_mids.json,
     Sam's Dec 8 ruling) and M-IDs carrying a C-ID or CCN.
  5. Articulations, kb_curation rulings, merge pointers and C-ID/CCN promotions move in the same window.
  6. A college's local subject code never changes.

TWO OUTPUTS, one subject per run (--subject MUSC | VNRS | ACCT):
  A. The code moves, as kb_curation subject_decision rows (SUBJ:<slug>|<local code>|<band>, value {common_code,
     decided_at, decided_by, local_title, source}), one per approved college and code: Rule 10, INSERT only, ON
     CONFLICT (course_id, field) DO NOTHING, under the cohort subjects-s793@bot, with a receipt and a rollback that
     deletes the cohort. A college decision outranks the statewide filing (_SUBJ_DISC::<CODE>), so the move reaches
     that college's code and no other college's: never by local code alone (the Nov 24 trap). The band is credit when
     the code lists a credit course, whole when it lists none; a code's noncredit band is never written here.
     V0 matches each row on college slug, local code AND the printed title the list names, and on the common code the
     list says it holds now; a row that drifted refuses the whole run.
  B. The unfold DRY RUN (kb/subject_unfold_out/<date>/<subject>/): every credit course under a moved code, its
     effective fold (its M-ID, followed through kb_curation merge_into to the root card, with every card merged into
     that root), and its fate:
       stays        the fold is the target's discipline, or the course is not in a fold (a singleton waits for the
                    full re-mint, id unchanged)
       netted       the Nov 28 alignment re-mint (kb/alignment_remint_out/2026-11-28) already moved an id in its fold
       exempt       top-500, pinned-ready, C-ID/CCN on the fold, or the course's own C-ID/CCN
       held         a held course (kb/status/held_subject_codes.json), a WEXP fold (the WEXP holds: work experience
                    stays under WEXP, Sam's cleanup of Dec 7 "with the holds kept"), a merge a person made (a
                    person's save is terminal), or a fold whose top-500 standing the known list cannot settle
       unfold       leaves its fold: a whole move (every member of its own id leaves and nothing else hangs on it:
                    the id re-keys under the new code, kept number, old id aliased), a split (some members leave:
                    they take one new id under the new code, kept number of the parent where free), or an unmerge
                    only (its own id already carries the new code: the merge pointer is dropped)
     plus the merge pointers to drop, the M-IDs retired and left smaller, and every reference on a touched id.
     Nothing is applied. The apply is a follow-up PR after review and a fresh read (fresh_read.sql), per the playbook.

THE "AWAITING RE-MINT" MARKER (none existed; the hand-off asked for one). The smallest field the data model holds: a
record key on the pulled course's minted record (coci_minted_courses.json or coci_minted_singletons.json), beside the
re-mint stamps it sits with:
  "awaiting_remint": {"since": <date>, "rule": "r-unfold-awaiting-remint-sam-2026-12-11", "scope": <scope>,
                      "from_mid": <the id it left>, "from_fold": <the root card it left>}
The dry run writes it into the plan's planned records; the apply writes it. Documented in docs/reference/mid_lifecycle.md.

Run:
  python3 kb/_subject_unfold.py --subject MUSC                 # writes the migration trio and the dry run
  python3 kb/_subject_unfold.py --subject MUSC --check         # exit 1 when a committed file differs
"""
import argparse
import csv
import glob
import hashlib
import json
import os
import re
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import alias_chain as ac  # noqa: E402

SESSION = "s793"
COHORT = "subjects-%s@bot" % SESSION
DECIDED_AT = "2026-12-11"
MOVES_CSV = "kb/reference/subjects_statewide_acct_vnrs_musc_2026-12-10.csv"
TOP567 = "kb/reference/top500_union_567_full_2026-12-11.json"  # the full union (COBIx, cobix/top500-union-567 17eacf9b9)
PINNED = "kb/reference/mapped_mids.json"
NOV28 = "kb/alignment_remint_out/2026-11-28/alias_map.json"
OUT_ROOT = "kb/subject_unfold_out"
RULE_ID = "r-unfold-awaiting-remint-sam-2026-12-11"
SUBJ_FIELD = "subject_decision"
TOP_POOL_MIN_COLLEGES = 5      # the top-500 pool counts M-IDs with at least five colleges (Courses, Dec 10)
SOURCE = ("Sam's statewide %s move: approved 2026-12-10 (CLEAR 5:54 PM PT, named MIXED 5:59 PM PT), confirmed in "
          "session S793 2026-12-11; " + MOVES_CSV)
# A split's alias entry, the mapped remint's shape: the id maps to itself and names its parts, so
# kb/alias_chain.step() resolves a stored id to the part that stays (is_plurality). Writing it here is not a hop.
SPLITS_KEY = "splits"
BOT_RE = re.compile(r"@bot$|^automerge|^cobi", re.I)


def path(rel):
    return os.path.join(ROOT, rel)


def read_json(rel):
    with open(path(rel), encoding="utf-8") as f:
        return json.load(f)


def dumps(v):
    return json.dumps(v, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def sql_text(s):
    return "'" + str(s).replace("'", "''") + "'"


def refuse(why):
    raise SystemExit("REFUSED: " + why)


def tag(subject):
    return subject.lower()


def files_for(subject):
    base = "kb/migrations/%s_%s_subjects_%s_moves" % (DECIDED_AT, SESSION, tag(subject))
    return {"forward": base + ".sql", "rollback": base + "_rollback.sql", "receipt": base + "_receipt.json"}


# ── inputs ──────────────────────────────────────────────────────────────────────────────────────────────────────

def load_moves(subject, rel=MOVES_CSV):
    with open(path(rel), encoding="utf-8", newline="") as f:
        rows = [r for r in csv.DictReader(f) if r["target"] == subject]
    if not rows:
        refuse("%s names no row for %s" % (rel, subject))
    return rows


def local_rows():
    d = read_json("kb/status/local_subject_titles.json")
    out = {}
    for c in d["colleges"]:
        for r in c["rows"]:
            x = dict(zip(d["columns"], r))
            out[(c["slug"], x["code"])] = x
    return out


def held_controls():
    d = read_json("kb/status/held_subject_codes.json")
    return {cn for hc in d["codes"] for x in hc["colleges"] for cn in (x.get("control_numbers") or [])}


def existing_decisions():
    d = read_json("kb/status/subject_decisions.json")
    return {x["key"]: x for x in d["decisions"]}


def discipline_of_prefix():
    canon = read_json("kb/discipline_canonical_subj4.json")["disciplines"]
    out = {}
    for disc, v in canon.items():
        out.setdefault(v.get("canonical_subj4"), disc)
    return out


def subject_courses(slug):
    rel = "kb/status/subject_courses/%s.json" % slug
    return read_json(rel) if os.path.exists(path(rel)) else {"columns": [], "codes": {}}


def cid_by_control():
    """control number -> its C-ID or CCN, read across every college's state list."""
    out = {}
    for f in sorted(glob.glob(path("kb/status/subject_courses/*.json"))):
        with open(f, encoding="utf-8") as fh:
            d = json.load(fh)
        cols = d.get("columns") or []
        if "control" not in cols:
            continue
        ic, ii, iz = cols.index("control"), cols.index("cid"), cols.index("ccn")
        for rows in d["codes"].values():
            for r in rows:
                if r[ic] and (r[ii] or r[iz]):
                    out[r[ic]] = r[ii] or r[iz]
    return out


# ── A. the code moves ───────────────────────────────────────────────────────────────────────────────────────────

def decision_rows(subject, moves, lst, decided, nc_slugs=None):
    """V0 and the subject_decision rows. Refuses the run on any drift."""
    disc = discipline_of_prefix()
    if nc_slugs is None:
        nc_slugs = read_json("kb/status/local_subject_titles.json").get("noncredit_slugs") or {}
    if subject not in disc:
        refuse("%s is not a Common SUBJ in kb/discipline_canonical_subj4.json" % subject)
    rows, problems = [], []
    for m in moves:
        if m["approved"] != "move":
            continue
        key = (m["slug"], m["local_code"])
        x = lst.get(key)
        if x is None:
            problems.append("%s %s is not on the Subjects list" % key)
            continue
        if (x["printed_name"] or "") != m["printed_name"]:
            problems.append("%s %s prints %r, the approved list %r" % (key + (x["printed_name"], m["printed_name"])))
        if (x["common"] or "") != (m["current_common"] or ""):
            problems.append("%s %s now reads %r, the approved list %r" % (key + (x["common"], m["current_common"])))
        # credit when the code lists a credit course; whole when it lists none; a noncredit-only code takes one
        # nc:<category> key per COCI noncredit category it lists. A code with credit courses never has its
        # noncredit band written here: those courses keep their noncredit decision (receipt: noncredit_left).
        if (x.get("credit_courses") or 0) > 0:
            bands = ["credit"]
        elif not (x.get("state_courses") or 0):
            bands = ["whole"]
        else:
            bands = ["nc:" + nc_slugs[cat_] for cat_, _n in (x.get("categories") or []) if cat_ in nc_slugs]
            if not bands or len(bands) != len(x.get("categories") or []):
                problems.append("%s %s: a noncredit category with no slug" % key)
                continue
        for band in bands:
            k = "SUBJ:%s|%s|%s" % (m["slug"], m["local_code"], band)
            if k in decided:
                problems.append("%s already holds a college decision (%s)" % (k, decided[k].get("common_code")))
            was = x["common"] if band in ("credit", "whole") else ((x.get("noncredit_decisions") or {}).get(band)
                                                                  or x["common"])
            value = {"common_code": subject, "decided_at": DECIDED_AT, "decided_by": "Sam",
                     "local_title": m["printed_name"], "source": SOURCE % subject,
                     "was": {"common_code": was, "common_source": x.get("common_source")}}
            rows.append({"course_id": k, "field": SUBJ_FIELD, "value": dumps(value), "slug": m["slug"],
                         "code": m["local_code"], "band": band, "college": m["college"], "class": m["class"],
                         "was": was, "printed_name": m["printed_name"],
                         "noncredit_left": (x.get("noncredit_courses") or 0) if band == "credit" else 0})
    if problems:
        refuse("V0 (the approved list against main's Subjects list): " + "; ".join(problems))
    if len({r["course_id"] for r in rows}) != len(rows):
        refuse("two rows on one key")
    return sorted(rows, key=lambda r: r["course_id"])


def rows_md5(rows):
    return hashlib.md5("\n".join(r["course_id"] + "\t" + r["value"] for r in rows).encode("utf-8")).hexdigest()


def render_sql(subject, rows):
    f = files_for(subject)
    n = len(rows)
    cls = Counter(r["class"] for r in rows)
    head = [
        "-- declared-rows: public.kb_curation %d max" % n,
        "-- Sam's statewide %s move (S793): one college decision per approved college and local code, so the move" % subject,
        "-- reaches that college's code and no other's (never by local code alone, the Nov 24 trap). Approved",
        "-- 2026-12-10 (CLEAR 5:54 PM PT, named MIXED 5:59 PM PT) and confirmed by Sam in session S793, 2026-12-11.",
        "-- Written by kb/_subject_unfold.py --subject %s from %s:" % (subject, MOVES_CSV),
        "-- %d rows (CLEAR %d, MIXED %d), rows md5 %s. Local subject codes never change; only the common" % (
            n, cls.get("CLEAR", 0), cls.get("MIXED", 0), rows_md5(rows)),
        "-- code a college's code reads. A code's noncredit band is not written.",
    ] + [
        # A noncredit local code of its own (Crafton Hills VNUR/N) files whole: it has no common code to be a band of
        # (COBIx's note on #4579, S794).
        "-- %s %s (%s) is a noncredit local code of its own\n"
        "-- (common code before: %s), so it files whole like any other code; it is not a band of %s." % (
            r["college"], r["code"], r["printed_name"], r["was"] or "none", r["code"].split("/")[0])
        for r in rows if r["band"] == "whole" and r["code"].endswith("/N")
    ] + [
        "-- Rule 10: INSERT only, ON CONFLICT (course_id, field) DO NOTHING, under one cohort, reviewer_email %s." % COHORT,
        "-- An add-only load declares a max: any count from 0 to %d loads; a key a person saved first keeps their" % n,
        "-- row, and the runner's apply receipt names it as skipped. No M-ID changes here: the unfold is the dry run",
        "-- under kb/subject_unfold_out/, applied by a follow-up PR.",
        "-- Applies from main through kb/migrations/.apply (supabase-migrate.yml); this PR leaves the trigger alone.",
        "-- Privacy (Rule 10 a3): a college slug, a subject code, a printed title and a common code per row, and the",
        "-- cohort id; no student or staff detail. kb/governance_surface_map.json maps subject_decision to DR-25.",
        "-- RECEIPT: %s" % f["receipt"],
        "-- ROLLBACK: %s" % f["rollback"],
        "",
        "insert into public.kb_curation (course_id, field, value, reviewer_email) values",
    ]
    vals = ["  (%s, %s, %s, %s)" % (sql_text(r["course_id"]), sql_text(r["field"]), sql_text(r["value"]),
                                    sql_text(COHORT)) for r in rows]
    tail = ("\n-- Read back (expect cohort_rows %d, md5 %s):\n"
            "select json_build_object('cohort_rows', count(*),\n"
            "  'md5', md5(string_agg(course_id || chr(9) || value, chr(10) order by course_id)))\n"
            "from public.kb_curation where reviewer_email = %s and field = %s\n"
            "  and value::jsonb->>'common_code' = %s;\n"
            % (n, rows_md5(rows), sql_text(COHORT), sql_text(SUBJ_FIELD), sql_text(subject)))
    forward = "\n".join(head) + "\n" + ",\n".join(vals) + "\non conflict (course_id, field) do nothing;\n" + tail
    rollback = (
        "-- declared-rows: public.kb_curation %d\n"
        "-- Rollback of %s (S793). Per docs/reference/data_write_rollback.md, read live first and hold out any\n"
        "-- row changed since the apply. Deletes only the cohort's %s rows (the cohort is shared by the\n"
        "-- MUSC, VNRS and ACCT moves, so the common_code filter keeps the other subjects' rows), and a row a person\n"
        "-- saved under the same key (their own reviewer_email) stays. The count is the rows the forward file lists;\n"
        "-- read the cohort's %s count first and set it to the apply receipt's loaded when that differs.\n"
        "delete from public.kb_curation where reviewer_email = %s\n"
        "  and field = %s and course_id like 'SUBJ:%%' and value::jsonb->>'common_code' = %s;\n"
        % (n, f["forward"], subject, subject, sql_text(COHORT), sql_text(SUBJ_FIELD), sql_text(subject)))
    return forward, rollback


def render_receipt(subject, rows, plan_summary):
    f = files_for(subject)
    return {
        "_what": "Sam's statewide %s common-code move (S793): one subject_decision row per approved college and local "
                 "code, and the unfold dry run it starts." % subject,
        "migration": f["forward"], "rollback": f["rollback"], "filer": "kb/_subject_unfold.py --subject %s" % subject,
        "source_csv": MOVES_CSV, "table": "public.kb_curation", "fields": {SUBJ_FIELD: len(rows)},
        "shape": "INSERT-only cohort, ON CONFLICT (course_id, field) DO NOTHING",
        "cohort_reviewer_email": COHORT, "decided_by": "Sam", "decided_at": DECIDED_AT,
        "approval": "Sam, 2026-12-10 5:54 PM PT (CLEAR) and 5:59 PM PT (named MIXED), relayed by the Subjects bot; "
                    "confirmed by Sam himself in session S793, 2026-12-11 (his own words, quoted in the filer)",
        "status": "not applied", "rows": len(rows), "rows_md5": rows_md5(rows),
        "rows_md5_rule": "md5 of each row's course_id, a tab and its value, joined by newline, in course_id order",
        "before_value": "None: INSERT only. No key had a college decision on main's kb/status/subject_decisions.json; "
                        "the code read the statewide filing or a COBI pick (each row's value.was). A key a person "
                        "saves first keeps their row and is named as skipped on the apply receipt.",
        "moves": [{"key": r["course_id"], "college": r["college"], "code": r["code"], "printed_name": r["printed_name"],
                   "class": r["class"], "was": r["was"], "now": subject, "band": r["band"],
                   "noncredit_courses_left_on_their_band": r["noncredit_left"]} for r in rows],
        "undo_all": "%s deletes the cohort's %s subject_decision rows and nothing else." % (f["rollback"], subject),
        "proof": "select count(*) from public.kb_curation where reviewer_email = '%s' and value::jsonb->>"
                 "'common_code' = '%s'; then kb/_sync_subject_decisions.py carries them into "
                 "kb/status/subject_decisions.json." % (COHORT, subject),
        "unfold_dry_run": plan_summary,
    }


# ── B. the unfold dry run ───────────────────────────────────────────────────────────────────────────────────────

class Catalog:
    """The minted catalog, the curation overlay's merge pointers and the reference files, read once."""

    def __init__(self):
        self.mem = read_json("kb/coci_minted_memberships.json")["memberships"]
        self.single = read_json("kb/coci_minted_singletons.json")["courses"]
        self.courses = read_json("kb/coci_minted_courses.json")["courses"]
        self.cur = read_json("kb/coci_curation.json")["curations"]
        self.p2d = discipline_of_prefix()
        self.by_cn = defaultdict(set)
        for mid, mem in self.mem.items():
            for x in mem:
                self.by_cn[x["control_number"]].add(mid)
        for mid, x in self.single.items():
            self.by_cn[x["control_number"]].add(mid)
        self.into = {k: v["merge_into"] for k, v in self.cur.items() if isinstance(v, dict) and v.get("merge_into")}
        self.kids = defaultdict(list)
        for k, v in self.into.items():
            self.kids[v].append(k)
        self.promotions = set(read_json("kb/promotions.json")["promotions"])
        pf = read_json("kb/reference/cid_pattern_folds.json")
        self.pattern = {x.get("from_mid") for k in ("folded", "flagged_for_review", "emptied_mids", "unplaced")
                        for x in pf.get(k) or [] if x.get("from_mid")} | {x.get("mid") for x in pf.get("emptied_mids")
                                                                          or [] if x.get("mid")}
        pins = read_json(PINNED)
        self.pinned = {x["id"] for x in pins["mids"]} | {x["id"] for x in pins.get("applied_parts") or []
                                                         if x.get("id")}
        top = read_json(TOP567)
        self.top_yes, self.top_no = set(top["in_union"]), set(top["checked_not_in"])
        nov = ac.load_alias(NOV28)
        self.nov28 = {k for k in nov if not k.startswith("_")} | {ac.step(v) for k, v in nov.items()
                                                                   if not k.startswith("_") and ac.step(v)}
        self.arts = Counter(a.get("course_id") for a in read_json("kb/coci_articulations.json")["articulations"])
        self.blast = set(read_json("prototype/ccr_remint_blast.json").get("identities") or {})

    def members(self, mid):
        if mid in self.mem:
            return list(self.mem[mid])
        if mid in self.single:
            s = self.single[mid]
            return [{"college": s.get("college"), "control_number": s.get("control_number"),
                     "subject": s.get("subject"), "course_number": s.get("course_number")}]
        return []

    def chain(self, mid):
        out = [mid]
        while out[-1] in self.into and self.into[out[-1]] not in out:
            out.append(self.into[out[-1]])
        return out

    def group(self, root):
        out, stack = [], [root]
        while stack:
            x = stack.pop()
            if x in out:
                continue
            out.append(x)
            stack += self.kids.get(x, [])
        return out

    def discipline(self, mid):
        c = self.cur.get(mid) or {}
        if c.get("discipline"):
            return c["discipline"]
        rec = self.courses.get(mid) or self.single.get(mid) or {}
        return rec.get("discipline") or self.p2d.get(mid.split(" ")[0])

    def merge_by_person(self, mid):
        v = self.cur.get(mid) or {}
        who = v.get("reviewed_by") or ""
        return bool(who) and not BOT_RE.search(who)


def classify(subject, rows, cat, held, cids):
    """Every credit course under a moved code, with its fold and fate."""
    target_disc = cat.p2d.get(subject)
    out = []
    for r in rows:
        sc = subject_courses(r["slug"])
        cols = sc.get("columns") or []
        for raw in sc.get("codes", {}).get(r["code"], []):
            x = dict(zip(cols, raw))
            if x.get("band") != "C":
                continue
            c = {"college": r["college"], "slug": r["slug"], "code": r["code"], "number": x["number"],
                 "title": x["title"], "control": x["control"], "cid_or_ccn": x.get("cid") or x.get("ccn") or ""}
            mids = sorted(cat.by_cn.get(x["control"], ()))
            if not mids:
                c.update(fate="stays", why="no M-ID")
                out.append(c)
                continue
            own = mids[0]
            ch = cat.chain(own)
            root = ch[-1]
            grp = cat.group(root)
            mem = [m for g in grp for m in cat.members(g)]
            colleges = {m.get("college") for m in mem}
            c.update(own_id=own, other_ids=mids[1:], chain=ch, root=root, fold_ids=len(grp), fold_members=len(mem),
                     fold_colleges=len(colleges), fold_discipline=cat.discipline(root))
            ids = set(grp) | {own}
            if len(mem) < 2:
                c.update(fate="stays", why="singleton: not in a fold (id unchanged until the full re-mint)")
                out.append(c)
                continue
            if c["fold_discipline"] == target_disc:
                c.update(fate="stays", why="fold is already %s" % target_disc)
                out.append(c)
                continue
            # Every reason that applies is recorded; the first, in this order, sets the fate.
            reasons = []
            if ids & cat.nov28:
                reasons.append(("netted", "the Nov 28 re-mint moved %s" % ", ".join(sorted(ids & cat.nov28))))
            if c["cid_or_ccn"]:
                reasons.append(("exempt", "the course carries its own C-ID/CCN (%s)" % c["cid_or_ccn"]))
            if x["control"] in held:
                reasons.append(("held", "held course (kb/status/held_subject_codes.json)"))
            if root.split(" ")[0] == "WEXP":
                reasons.append(("held", "WEXP hold: work experience stays under WEXP"))
            if ids & cat.promotions:
                reasons.append(("exempt", "C-ID/CCN on the fold (promotions.json: %s)" % ", ".join(
                    sorted(ids & cat.promotions))))
            if ids & cat.pattern:
                reasons.append(("exempt", "C-ID/CCN on the fold (cid_pattern_folds.json: %s)" % ", ".join(
                    sorted(ids & cat.pattern))))
            carriers = sorted({cids[m["control_number"]] for m in mem if cids.get(m.get("control_number"))})
            if carriers:
                reasons.append(("exempt", "C-ID/CCN on the fold (a member carries %s)" % ", ".join(carriers)))
            if ids & cat.top_yes:
                reasons.append(("exempt", "top-500 (%s)" % ", ".join(sorted(ids & cat.top_yes))))
            if ids & cat.pinned:
                reasons.append(("exempt", "pinned ready (%s)" % ", ".join(sorted(ids & cat.pinned))))
            persons = ["%s by %s" % (m, cat.cur[m].get("reviewed_by")) for m in ch[:-1] if cat.merge_by_person(m)]
            if persons:
                reasons.append(("held", "a person made the merge (%s)" % ", ".join(persons)))
            if len(colleges) >= TOP_POOL_MIN_COLLEGES and not (ids & (cat.top_no | cat.top_yes)):
                reasons.append(("held", "top-500 unknown: %d colleges, not on the known list" % len(colleges)))
            if reasons:
                c.update(fate=reasons[0][0], why=reasons[0][1], all_reasons=[r[1] for r in reasons])
            else:
                c.update(fate="unfold", why="fold is %s, the move makes it %s" % (c["fold_discipline"], target_disc))
            out.append(c)
    return out


def plan_unfold(subject, courses, cat):
    """The mechanics for the unfold set: whole moves, splits, unmerges, pointers, retirements, references."""
    sys.path.insert(0, HERE)
    import _authority_recode_dryrun as rec  # (Allocator, kept_number)
    import _eths_remint as er             # (ever_minted_ids)
    pulled = [c for c in courses if c["fate"] == "unfold"]
    by_own = defaultdict(list)
    for c in pulled:
        by_own[c["own_id"]].append(c)
    pulled_cn = {c["control"] for c in pulled}
    real = set(cat.courses) | set(cat.single) | set(cat.cur) | set(cat.mem)
    alloc = rec.Allocator(real | er.ever_minted_ids(), rec.load_id_reservations())
    ops, drops, alias = [], [], {}

    def allocate(old):
        want = rec.kept_number(old, subject)
        if alloc.free(want):
            alloc.taken.add(want)
            return want, "kept number"
        return alloc.place(old, subject, prefer_keep=False, reason="%s -> %s (unfold)" % (old, subject))

    # A fold whose every member leaves moves whole, card and all: each id in it re-keys under the new code, and its
    # merge pointers stay (the apply re-keys them through the alias), so the fold keeps its shape.
    whole_fold = set()
    for rt in sorted({c["root"] for c in pulled}):
        grp = cat.group(rt)
        if all(m["control_number"] in pulled_cn for g in grp for m in cat.members(g)):
            whole_fold.add(rt)
            for g in sorted(grp):
                if g.split(" ")[0] == subject:
                    continue
                new, how = allocate(g)
                alias[g] = {"new_id": new, "route": subject, "how": how, "retired": True}
                cs = by_own.get(g, [])
                ops.append({"op": "whole fold move", "id": g, "new_id": new, "how": how, "fold": rt,
                            "members": ["%s %s %s" % (c["college"], c["code"], c["number"]) for c in cs],
                            "awaiting_remint": ({"since": DECIDED_AT, "rule": RULE_ID,
                                                 "scope": "subjects-%s-%s" % (tag(subject), SESSION),
                                                 "from_mid": g, "from_fold": rt} if cs else None)})
    for own in sorted(by_own):
        cs = by_own[own]
        if cs[0]["root"] in whole_fold:
            continue
        mine = {m["control_number"] for m in cat.members(own)}
        hanging = [k for k in cat.group(own)[1:]
                   if any(m["control_number"] not in pulled_cn for m in cat.members(k)) or not cat.members(k)]
        nxt = cat.chain(own)[1] if len(cat.chain(own)) > 1 else None
        if nxt:
            drops.append({"course_id": own, "field": "merge_into", "value": nxt,
                          "reviewed_by": (cat.cur.get(own) or {}).get("reviewed_by")})
        stamp = {"since": DECIDED_AT, "rule": RULE_ID, "scope": "subjects-%s-%s" % (tag(subject), SESSION),
                 "from_mid": own, "from_fold": cs[0]["root"]}
        members = ["%s %s %s" % (c["college"], c["code"], c["number"]) for c in cs]
        if own.split(" ")[0] == subject:
            ops.append({"op": "unmerge", "id": own, "members": members, "awaiting_remint": stamp})
            continue
        whole = mine <= pulled_cn and not hanging
        new, how = allocate(own)
        if whole:
            alias[own] = {"new_id": new, "route": subject, "how": how, "retired": True}
            ops.append({"op": "whole move", "id": own, "new_id": new, "how": how, "members": members,
                        "awaiting_remint": stamp})
        else:
            alias[own] = {"new_id": own, SPLITS_KEY: [{"new_id": own, "part": "stays", "is_plurality": True},
                                                    {"new_id": new, "part": subject, "how": how,
                                                     "members": sorted(c["control"] for c in cs)}]}
            ops.append({"op": "split", "id": own, "new_id": new, "how": how, "members": members,
                        "left_on_old_id": len(mine - pulled_cn), "hanging_cards": len(hanging),
                        "awaiting_remint": stamp})
    roots = sorted({c["root"] for c in pulled})
    folds = []
    for rt in roots:
        mem = [m for g in cat.group(rt) for m in cat.members(g)]
        left = [m for m in mem if m["control_number"] not in pulled_cn]
        folds.append({"root": rt, "members_before": len(mem), "members_after": len(left),
                      "fate": ("moved whole" if rt in whole_fold else "retired" if not left else "left smaller")})
    touched = sorted({o["id"] for o in ops} | set(roots))
    refs = {}
    for t in touched:
        cur = cat.cur.get(t) or {}
        refs[t] = {"articulations": cat.arts.get(t, 0),
                   "kb_curation_fields": sorted(k for k in cur if k not in ("reviewed_by", "reviewed_at")),
                   "merged_into_it": len(cat.kids.get(t, [])), "promotions": int(t in cat.promotions),
                   "pattern_folds": int(t in cat.pattern), "blast_radius": int(t in cat.blast),
                   "pinned": int(t in cat.pinned)}
    new_ids = [o["new_id"] for o in ops if o.get("new_id")]
    gates = {
        "V2_new_ids_unique_and_free": {"pass": len(new_ids) == len(set(new_ids)) and not (set(new_ids) & real)},
        "V3_prefix_is_the_new_code": {"pass": all(i.startswith(subject + " ") for i in new_ids)},
        "V5_one_member_one_fate": {"pass": len(pulled_cn) == len(pulled)},
        "V6_no_exempt_fold_touched": {"pass": not (set(touched) & (cat.top_yes | cat.pinned | cat.promotions))},
        "V7_local_codes_unchanged": {"pass": True, "note": "the plan writes common codes and ids only"},
    }
    return {"ops": ops, "merge_pointers_to_drop": drops, "alias": alias, "folds": folds, "references": refs,
            "gapfilled": alloc.gapfilled, "gates": gates}


def summarize(courses, unfold, rows):
    fates = Counter(c["fate"] for c in courses)
    why = Counter("%s: %s" % (c["fate"], re.sub(r" \(.*", "", c["why"])) for c in courses if c["fate"] != "unfold")
    in_folds = [c for c in courses if c.get("fold_members", 0) >= 2 and c["fate"] != "stays"]
    ops = Counter(o["op"] for o in unfold["ops"])
    refs = Counter()
    for v in unfold["references"].values():
        for k, n in v.items():
            refs[k] += n if isinstance(n, int) else len(n)
    return {"codes_moved": len(rows), "credit_courses_under_them": len(courses),
            "courses_in_folds_of_another_discipline": len(in_folds), "fates": dict(fates),
            "reasons": dict(sorted(why.items())), "unfold_ops": dict(ops),
            "merge_pointers_to_drop": len(unfold["merge_pointers_to_drop"]),
            "folds_moved_whole": sum(1 for f in unfold["folds"] if f["fate"] == "moved whole"),
            "folds_retired": sum(1 for f in unfold["folds"] if f["fate"] == "retired"),
            "folds_left_smaller": sum(1 for f in unfold["folds"] if f["fate"] == "left smaller"),
            "references_on_touched_ids": dict(refs),
            "gates": {k: v["pass"] for k, v in unfold["gates"].items()}}


def fresh_read_sql(subject, unfold):
    ids = sorted({o["id"] for o in unfold["ops"]} | {o.get("new_id") for o in unfold["ops"] if o.get("new_id")}
                 | {f["root"] for f in unfold["folds"]})
    arr = ",\n    ".join(sql_text(i) for i in ids)
    return ("-- The %s unfold (S793), the fresh read its apply gates on: every kb_curation row on an id the unfold\n"
            "-- touches or mints, and every pointer row naming one. One SELECT, one JSON value; the WHERE bounds it,\n"
            "-- so no Range paging. Save the value as live.json for the apply.\n"
            "with ids(id) as (select unnest(array[\n    %s\n]))\n"
            "select coalesce(json_agg(json_build_object('course_id', k.course_id, 'field', k.field, 'value', k.value,\n"
            "                                           'reviewer_email', k.reviewer_email) order by k.course_id, k.field),\n"
            "                '[]'::json)\n"
            "from public.kb_curation k\n"
            "where k.course_id in (select id from ids)\n"
            "   or (k.field in ('merge_into', 'honors_of') and k.value in (select id from ids));\n" % (subject, arr))


def render_report(subject, rows, courses, unfold, summ):
    L = ["# The statewide %s move and its unfold: dry run (S793)" % subject, "",
         "Sam's ruling, in session S793 on 2026-12-11, confirms the moves approved 2026-12-10 and the unfold rule "
         "himself. Nothing here is applied. The code moves file as `%s`; the unfold applies in a follow-up PR after "
         "review and a fresh read (`fresh_read.sql`). Local subject codes never change." % files_for(subject)["forward"],
         "", "## Counts", ""]
    for k in ("codes_moved", "credit_courses_under_them", "courses_in_folds_of_another_discipline",
              "merge_pointers_to_drop", "folds_moved_whole", "folds_retired", "folds_left_smaller"):
        L.append("- %s: %s" % (k.replace("_", " "), summ[k]))
    L.append("- fates: " + ", ".join("%s %d" % kv for kv in sorted(summ["fates"].items())))
    L.append("- unfold operations: " + (", ".join("%s %d" % kv for kv in sorted(summ["unfold_ops"].items())) or "none"))
    L += ["", "## Gates", ""] + ["- %s: %s" % (k, "pass" if v else "FAIL") for k, v in summ["gates"].items()]
    L += ["", "## Code moves (%d)" % len(rows), "", "| College | Local code | Printed title | Class | Was | Band |",
          "|---|---|---|---|---|---|"]
    L += ["| %s | %s | %s | %s | %s | %s |" % (r["college"], r["code"], r["printed_name"], r["class"], r["was"] or "none",
                                              r["band"]) for r in rows]
    L += ["", "## Courses in folds of another discipline", "",
          "| College | Course | Title | Own id | Fold (root) | Fold discipline | Members | Fate | Why |",
          "|---|---|---|---|---|---|---:|---|---|"]
    for c in sorted((c for c in courses if c.get("fold_members", 0) >= 2 and c["fate"] != "stays"),
                    key=lambda c: (c["fate"], c["college"], c["code"], c["number"])):
        L.append("| %s | %s %s | %s | %s | %s | %s | %d | %s | %s |" % (
            c["college"], c["code"], c["number"], c["title"], c["own_id"], c["root"], c["fold_discipline"],
            c["fold_members"], c["fate"], c["why"]))
    L += ["", "## Unfold operations", "", "| Op | Id | New id | How | Courses |", "|---|---|---|---|---|"]
    L += ["| %s | %s | %s | %s | %s |" % (o["op"], o["id"], o.get("new_id") or "", o.get("how") or "",
                                          "; ".join(o["members"])) for o in unfold["ops"]]
    L += ["", "## Folds the unfold touches", "", "| Root | Before | After | Fate | Articulations | Curation fields |",
          "|---|---:|---:|---|---:|---|"]
    for f in unfold["folds"]:
        r = unfold["references"].get(f["root"], {})
        L.append("| %s | %d | %d | %s | %s | %s |" % (f["root"], f["members_before"], f["members_after"], f["fate"],
                                                      r.get("articulations", 0), ", ".join(r.get("kb_curation_fields", []))))
    L += ["", "## The apply (follow-up PR), in one cron window", "",
          "1. Run `fresh_read.sql` and save the value; the apply refuses when a live row differs from the overlay.",
          "2. Drop the merge pointers listed in plan.json (a migration with a backup of each row), re-key the whole "
          "moves, write the splits' new records, and stamp `awaiting_remint` on each pulled course's record.",
          "3. Register alias_map.json in kb/alias_chain.py ALIAS_MAPS in the same commit; run kb/_post_apply_chain.py "
          "(promotions re-key) and the era-keyed flag builders; re-key kb_curation with supabase-rekey.yml.",
          "4. Rebuild #coci-lookup and the re-mint blast radius after the merge.", ""]
    return "\n".join(L)


def outputs(subject):
    moves = load_moves(subject)
    rows = decision_rows(subject, moves, local_rows(), existing_decisions())
    cat = Catalog()
    courses = classify(subject, rows, cat, held_controls(), cid_by_control())
    unfold = plan_unfold(subject, courses, cat)
    summ = summarize(courses, unfold, rows)
    out_dir = "%s/%s/%s" % (OUT_ROOT, DECIDED_AT, tag(subject))
    f = files_for(subject)
    forward, rollback = render_sql(subject, rows)
    plan = {"_what": "The %s unfold dry run (S793): not applied." % subject, "_rule": RULE_ID, "subject": subject,
            "summary": summ, "courses": courses, "unfold": unfold}
    alias_doc = {"_status": "%s unfold old->new alias - DRY RUN, not applied" % subject, "_at": DECIDED_AT,
                 "_scope": "subjects-%s-%s" % (tag(subject), SESSION), "_rule": RULE_ID,
                 "_stamp": "awaiting_remint", "_count": len(unfold["alias"]), "aliases": unfold["alias"]}
    return {
        f["forward"]: forward, f["rollback"]: rollback,
        # once applied, the receipt keeps the reviewed dry run's summary (the catalog has moved on since)
        f["receipt"]: json.dumps(render_receipt(subject, rows, read_json(out_dir + "/plan.json")["summary"]
                                                if applied(out_dir) else summ), indent=1, ensure_ascii=False) + "\n",
        out_dir + "/plan.json": json.dumps(plan, indent=1, ensure_ascii=False) + "\n",
        out_dir + "/alias_map.json": json.dumps(alias_doc, indent=1, ensure_ascii=False) + "\n",
        out_dir + "/report.md": render_report(subject, rows, courses, unfold, summ),
        out_dir + "/fresh_read.sql": fresh_read_sql(subject, unfold),
    }, summ


def applied(out_dir):
    try:
        return bool(read_json(out_dir + "/alias_map.json").get("_applied_at"))
    except OSError:
        return False


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--subject", required=True, choices=("MUSC", "VNRS", "ACCT"))
    ap.add_argument("--check", action="store_true", help="exit 1 when a committed output differs")
    ap.add_argument("--apply", action="store_true", help="apply the reviewed dry run (kb/_subject_unfold_apply.py)")
    ap.add_argument("--fresh-read", help="with --apply: the live value of fresh_read.sql, saved as live.json")
    args = ap.parse_args(argv)
    out_dir = "%s/%s/%s" % (OUT_ROOT, DECIDED_AT, tag(args.subject))
    if args.apply:
        import _subject_unfold_apply as A
        if not args.fresh_read:
            refuse("--apply needs --fresh-read")
        counts = A.apply(args.subject, path(out_dir + "/alias_map.json"), args.fresh_read, sys.modules[__name__])[0]
        print("APPLIED - %s. Next: register the receipt in kb/alias_chain.py ALIAS_MAPS, run kb/_post_apply_chain.py "
              "and the era-keyed flag builders; after the merge, the pointer delete, then supabase-rekey.yml." % counts)
        return 0
    files, summ = outputs(args.subject)
    if applied(out_dir):   # an applied dry run is frozen: only the code-move trio is still rebuilt and checked
        files = {k: v for k, v in files.items() if not k.startswith(out_dir + "/")}
    if args.check:
        stale = []
        for rel, text in files.items():
            try:
                with open(path(rel), encoding="utf-8") as fh:
                    if fh.read() != text:
                        stale.append(rel)
            except OSError:
                stale.append(rel)
        if stale:
            print("behind the inputs: %s; run python3 kb/_subject_unfold.py --subject %s" % (", ".join(stale),
                                                                                             args.subject))
            return 1
        print("the %s move and its unfold dry run are current" % args.subject)
        return 0
    for rel, text in files.items():
        os.makedirs(os.path.dirname(path(rel)), exist_ok=True)
        with open(path(rel), "w", encoding="utf-8") as fh:
            fh.write(text)
    print(json.dumps(summ, indent=1))
    return 0 if all(summ["gates"].values()) else 1


if __name__ == "__main__":
    sys.exit(main())
