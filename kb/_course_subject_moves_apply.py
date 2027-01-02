#!/usr/bin/env python3
"""The ruled courses take their new common subject: the apply, its rollback file and its undo. The plan is kb/_course_subject_moves.py.

Sam typed in session on January 1, 2027, 4:32 PM Pacific: "y to all 551 as recommended!"
(r-move-551-as-recommended-by-kind-sam-2027-01-01), for the next renumbering; RULING in the plan names the two rulings beside it. It covers the classes of the ruled list, and the classes
that stand with them on a common course that moves whole. docs/coursecontrolnumber_remint.md governs the steps. Nothing here reads or
writes the live table: the live half is one migration and supabase-rekey.yml, after the merge.

  python3 kb/_course_subject_moves_apply.py --select                     the one live read (its one JSON value is READ.json below)
  python3 kb/_course_subject_moves_apply.py [--fresh-read READ.json]     plan on today's ids; write the receipt, the SQL and its undo
  python3 kb/_course_subject_moves_apply.py --apply --fresh-read READ.json   re-key every file, and write rollback.json
  python3 kb/_course_subject_moves_apply.py --undo                       put every file back from rollback.json alone
  python3 kb/_course_subject_moves_apply.py --stand-in OUT.json          a made-up READ from the files here, for --rehearsal
  python3 kb/_course_subject_moves_apply.py --apply --rehearsal --fresh-read OUT.json     the same apply, marked a rehearsal

WHAT --apply DOES, in a clean checkout, or nothing at all
  1  The gates. No ruled common course is parted (M.splits), only the ruled list moves (only_the_ruled), a person's own placement stands (by_hand), the plan made now is the
     reviewed one, and the live read agrees with the overlay (agrees).
  2  The five identity files, through kb/_course_subject_moves.py copied(): the merge rows, a record for each new home, the
     credit records that name a course that leaves by itself (each only with its own course: credit_is_its_own), then
     kb/_eths_remint.py apply_plan for the re-keys, under the stamp `_course_subject_move_from`.
  3  The map joins ALIAS_MAPS in kb/alias_chain.py, and SkyView's points take their new ids.
  4  STEPS: kb/_post_apply_chain.py (the split manifest, the mirrors, the subject seed), then every builder whose file holds an id.
  5  rollback.json: the before-value of every piece of every file that changed, found from git and never from a list kept by hand.

THE UNDO reads rollback.json and nothing else. It works every file out first and compares its sha256 with the one from before the apply;
when one differs, it writes none. After the live half ran, the live undo comes first: see report.md.
"""
import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _apply_curation as sync  # noqa: E402  (FIELDS, RULED_BATCHES: what the nightly sync folds)
import _course_subject_moves as M  # noqa: E402
import _eths_remint as er  # noqa: E402
import _two_course_moves as two  # noqa: E402
import alias_chain  # noqa: E402
import common_title  # noqa: E402
import curation_pointers  # noqa: E402
from discipline_list import split_disciplines  # noqa: E402

OUT = "kb/course_subject_moves_out/" + M.DAY
MAP, UNDO_MAP, READ_SQL, REPORT, RECEIPT, ROLLBACK = (OUT + "/" + f for f in (
    "alias_map.json", "undo_rekey_map.json", "fresh_read.sql", "report.md", "receipt.json", "rollback.json"))
STEM = "kb/migrations/2027-01-02_s881_move_551_courses"
SQL, SQL_BACK = STEM + ".sql", STEM + "_rollback.sql"
CHAIN = "kb/alias_chain.py"
UNIVERSE = "prototype/ccr_universe.json"
STAMP = "_course_subject_move_from"
BULK = sync.BULK_CONFIRM_FIELD
READ_FIELDS = sync.FIELDS | {BULK, "mid_member_confirm"}
GO = "Sam, typed in session on January 1, 2027, " + "; ".join(w + (" (%s)" % slug if slug else "") for w, slug in M.RULING)
PY = sys.executable
LAND_COMMIT = "git log -1 --format=%%H --diff-filter=A -- %s" % (OUT + "/rollback.json")
# What the land leaves for after its daily build, in order: (what it mends, the command, who runs it, how it is undone).
AFTER = (
    ("The live rows are as this pass left them", "`done_when` of `%s` on the live table" % RECEIPT, "the session, one read", "nothing to undo"),
    ("The live copy of the credit records", "`credential-catalog-sync.yml`", "the session dispatches it", "run it again after the undo's daily build"),
    ("The C-ID pattern folds: a course on that list that now sits on its C-ID has landed", "`python3 kb/_build_cid_pattern_folds.py --refresh`",
     "the session, in a small pull request of its own", "`git revert` that commit"),
    ("SkyView's map: most of the courses that took another number still stand on the old subject's island, and a course that stands again has no "
     "point. Five subjects have no island yet; each gets one in open space, and no other island moves",
     "`python3 kb/_skyview_place_new_ids.py --new-islands --write`, then `python3 kb/_build_ccr_universe.py --cid-only`, `python3 kb/_build_ccr_cpl.py "
     "--quiet`, `python3 kb/_build_ccr_sky.py --quiet` and every `tests/ccr_*` test. It writes `prototype/ccr_universe.json`, "
     "`ccr_universe_members.json`, `ccr_universe_cid.json`, `ccr_cpl.json` and `ccr_sky.json`",
     "the session, in a small pull request of its own", "`git revert` that commit"),
    ("*Matches at other colleges* on the program pages, which name a course by its number", "`nice python3 kb/_build_roep_display.py` and "
     "`python3 tests/roep_display_test.py`; after that merge, `program-requirements-college.yml` with `step=display`",
     "the session, in a small pull request of its own, then one dispatch", "`git revert` that commit, then the same dispatch"),
    ("Drafted descriptions written from classes that left; the page shows a draft first", "`python3 kb/draft_descriptions.py stale`, then its `pages`, "
     "`check` and `store` with the word stale", "the session", "`git revert` that commit"))
# Each inner list runs side by side; a list starts when the one before it is done.
STEPS = (
    (("kb/_post_apply_chain.py",),),
    (("kb/_build_retired_cards.py",), ("kb/_build_inactive_cards.py",), ("kb/_build_not_applicable.py",),
     ("kb/_build_noncredit_mirror_pairs.py",)),
    (("kb/_build_misfile_held.py",), ("kb/_misfile_weak_review.py",), ("kb/_statewide_subject_codes.py",), ("kb/_build_ccr_cpl.py", "--quiet")),
    (("kb/_mq_view.py",), ("kb/_outline_hunt.py",), ("kb/_stray_code_rescore.py",), ("kb/_build_remint_blast_radius.py",),
     ("kb/_build_ccr_sky.py", "--quiet"), ("kb/_build_side_by_side.py",), ("kb/_build_local_subject_recommendations.py",)),
)


def is_person(who):
    return not two.is_bot(who)


# ---- the rollback file -----------------------------------------------------------------------------------------------
def pieces(text, by):
    """The text cut into pieces that join back to it: at each line end, and at each comma too where a file is one long line."""
    return re.findall(r"[^,\n]*[,\n]|[^,\n]+$" if by == "comma" else r"[^\n]*\n|[^\n]+$", text)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def cut(text, n=150):
    text = re.sub(r"\s+", " ", re.sub(r"_x000D_|[^\x00-\x7f]+", " ", text or "")).strip()
    return text if len(text) <= n else text[:n].rsplit(" ", 1)[0] + "..."


def delta(before, after):
    """What takes `after` back to `before`: each run of pieces that changed, by its place in `after`, with the pieces it had."""
    by = "comma" if max(map(len, after.split("\n"))) > 5000 else "line"
    a, b = pieces(before, by), pieces(after, by)
    with tempfile.TemporaryDirectory() as tmp:
        names = [os.path.join(tmp, n) for n in "ab"]
        for name, side in zip(names, (a, b)):
            with open(name, "w", encoding="utf-8", newline="") as f:
                f.writelines(p.replace("\n", "\x01") + "\n" for p in side)
        said = subprocess.run(["diff", "--speed-large-files", *names], capture_output=True, text=True, encoding="utf-8", errors="surrogateescape")
    if said.returncode > 1:
        raise SystemExit("diff failed: " + said.stderr[:300])
    hunks = []
    for line in said.stdout.split("\n"):
        m = re.fullmatch(r"(\d+)(?:,(\d+))?([acd])(\d+)(?:,(\d+))?", line)
        if m:
            a0, a1, how, b0, b1 = int(m[1]), int(m[2] or m[1]), m[3], int(m[4]), int(m[5] or m[4])
            hunks.append([b0 if how == "d" else b0 - 1, 0 if how == "d" else b1 - b0 + 1, [] if how == "a" else a[a0 - 1:a1]])
    return {"by": by, "before": hunks}


def put_back(after, d):
    side = pieces(after, d["by"])
    for start, count, was in reversed(d["before"]):
        side[start:start + count] = was
    return "".join(side)


def git(*args):
    return subprocess.run(["git", "-C", ROOT, *args], check=True, capture_output=True).stdout


def changed_files():
    """Every file that differs from the last commit, the rollback file itself left out."""
    out = git("status", "--porcelain=v1", "-z", "--untracked-files=all", "--no-renames").decode("utf-8").split("\0")
    return sorted(x[3:] for x in out if x and x[3:] != ROLLBACK)


def digest(files):
    return sha(json.dumps(files, ensure_ascii=False, sort_keys=True).encode("utf-8"))


def record_rollback():
    """Write rollback.json from what changed since the last commit."""
    files = {}
    for rel in changed_files():
        path = os.path.join(ROOT, rel)
        now = open(path, "rb").read() if os.path.exists(path) else None
        held = subprocess.run(["git", "-C", ROOT, "show", "HEAD:" + rel], capture_output=True)
        was = held.stdout if held.returncode == 0 else None
        e = {"sha256_before": sha(was) if was is not None else None, "sha256_after": sha(now) if now is not None else None}
        if was is not None:
            e.update(delta(was.decode("utf-8"), now.decode("utf-8")) if now is not None else {"whole": was.decode("utf-8")})
        files[rel] = e
    two.write(ROLLBACK, json.dumps({
        "_what": "The before-values of every file the move of the ruled courses changed. `before` holds, for each run of changed pieces, its place "
                 "in the file as the apply left it, how many pieces stand there now, and the pieces that stood there. A file with no "
                 "sha256_before is new, and the undo removes it. python3 kb/_course_subject_moves_apply.py --undo reads this file alone.",
        "_at_commit": git("rev-parse", "HEAD").decode().strip(), "_sha256_of_files": digest(files), "files": files}, ensure_ascii=False, separators=(",", ":")) + "\n")
    return files


def undo(root=ROOT):
    """Put every file back. -> the number put back; it stops before the first write when one file cannot be restored exactly."""
    with open(os.path.join(root, ROLLBACK), encoding="utf-8") as f:
        doc = json.load(f)
    files, ready, bad = doc["files"], {}, []
    if doc["_sha256_of_files"] != digest(files):
        raise SystemExit("UNDO STOPPED, nothing was written: %s is not as the apply wrote it" % ROLLBACK)
    for rel, e in files.items():
        path = os.path.join(root, rel)
        now = open(path, "rb").read() if os.path.exists(path) else None
        if (sha(now) if now is not None else None) != e["sha256_after"]:
            bad.append("%s changed after the apply" % rel)
            continue
        if e["sha256_before"] is None:
            ready[path] = None
            continue
        was = (e["whole"] if "whole" in e else put_back(now.decode("utf-8"), e)).encode("utf-8")
        if sha(was) != e["sha256_before"]:
            bad.append("%s does not come back as it was: the rollback file misses a row" % rel)
        ready[path] = was
    if bad:
        raise SystemExit("UNDO STOPPED, nothing was written:\n" + "\n".join(bad))
    for path, was in ready.items():
        if was is None:
            os.remove(path)
            if not os.listdir(os.path.dirname(path)):
                os.rmdir(os.path.dirname(path))
        else:
            with open(path, "wb") as f:
                f.write(was)
    return len(ready)


# ---- the live read ---------------------------------------------------------------------------------------------------
def ids_of(p):
    """(the ids that take a new one, every other id the read asks about)."""
    moving = set(p["alias"])
    asked = ({c["card"] for c in p["courses"]} | {r["course_id"] for r in p["rows"]} | {e["home"] for e in p["groups"] if e["home"]}
             | {"CN:" + c["control_number"] for c in p["courses"]} | set(p["alias"].values()) | {e["new_id"] for e in p["groups"]})
    return moving, asked - moving


def select(p):
    """One SELECT, one JSON value: every saved row this apply touches or must not override. A person's address reads 'person'."""
    moving, other = ids_of(p)
    fields = sorted(READ_FIELDS)
    return ("with asked as (select string_to_array(%s, ',') as moving, string_to_array(%s, ',') as other)\n"
            "select jsonb_build_object('read_at', now(), 'asked', (select md5(array_to_string(moving || other, ',')) from asked), 'rows',\n"
            " coalesce(jsonb_agg(jsonb_build_array(course_id, field, value, case when reviewer_email like '%%@bot' then reviewer_email else 'person' end,\n"
            "  reviewed_at, validated_at is not null or validated_by is not null) order by course_id, field), '[]'::jsonb))\n"
            "from public.kb_curation, asked\n"
            "where (course_id = any(moving || other) and field in (%s))\n"
            "   or (field in (%s) and value = any(moving))\n"
            "   or (field = 'course_subject_decision' and course_id like 'CRS:%%' and reviewer_email not like '%%@bot');\n"
            % (two.lit(",".join(sorted(moving))), two.lit(",".join(sorted(other))), ", ".join(map(two.lit, fields)),
               ", ".join(map(two.lit, curation_pointers.POINTER_FIELDS))))


def read_of(path):
    """The one JSON value of --select, bare or still in the row and column a client puts it in."""
    with open(path, encoding="utf-8") as f:
        v = json.load(f)
    while not (isinstance(v, dict) and "rows" in v):
        if isinstance(v, str):
            v = json.loads(v)
        elif isinstance(v, (list, dict)) and len(v) == 1:
            v = v[0] if isinstance(v, list) else next(iter(v.values()))
        else:
            raise SystemExit("%s does not hold what --select returns" % path)
    return v


def batch_of(card):
    """The batch that filed a card's bulk approval, from the batch's own file; None when a person saved it by hand."""
    for account, rel in sync.RULED_BATCHES.items():
        if "(%s, %s," % (two.lit(card), two.lit(BULK)) in two.read(rel):
            return account
    return None


def stand_in(p, saved_live=None):
    """A read made from the files here, for a rehearsal. It can show no save made since the last sync."""
    doc, rows = json.loads(two.read(two.OVERLAY)), []
    moving, other = ids_of(p)
    for k, e in doc["curations"].items():
        for f in sorted(set(e) & sync.FIELDS):
            if k in moving | other or (f in curation_pointers.POINTER_FIELDS and e[f] in moving):
                rows.append([k, f, e[f], e.get("reviewed_by") if two.is_bot(e.get("reviewed_by")) else "person", e.get("reviewed_at"),
                             bool(e.get("validated_by"))])
    rows += [[k, BULK, v["discipline"], batch_of(k) or "person", v["at"], False] for k, v in doc["_bulk_confirms"].items() if k in moving | other]
    have = {(r[0], r[1]) for r in rows}
    rows += [[*r, "person", None, False] for r in (saved_live or {}).get("rows", ()) if (r[0], r[1]) not in have]
    return {"stand_in": True, "read_at": doc["_synced_at"], "rows": sorted(rows, key=lambda r: (r[0], r[1]))}


# ---- the plan, with the rows that follow a re-coded common course ------------------------------------------------------
def with_followers(p, overlay, read=None):
    """The plan, plus the saved rows of a re-coded common course that name its old subject, and the second subject a ruling asks for.

    A bulk approval that names the old subject goes (its copy is kept); a person's own stays and is listed. A pass's subject row takes
    the new subject. Sam, December 26, 2026, on Advanced AutoCAD: "it needs to be cross-listed, both architecture and drafting"."""
    name, rows, left = M.disciplines(), [], []
    saved, bulk = overlay["curations"], overlay.get("_bulk_confirms") or {}
    at = {(r[0], r[1]): r for r in (read or {}).get("rows", ())}
    going = {x["card"]: x["to"] for x in p["recode"]}

    def row(kind, card, field, was, after):
        rows.append({"kind": kind, "course_id": card, "field": field, "before": was, "after": after, "numbers": [0], "courses": 0})
    for card, code in sorted(going.items()):
        b = bulk.get(card)
        if b and b["discipline"] != name[code]:
            who = at[(card, BULK)][3] if (card, BULK) in at else batch_of(card)
            if who and two.is_bot(who):
                row("bulk approval", card, BULK, {"value": b["discipline"], "saved_by": who, "saved_at": b["at"]}, None)
            else:
                left.append("%s keeps a person's own bulk approval under %s" % (card, b["discipline"]))
        e = saved.get(card) or {}
        if e.get("discipline") and e["discipline"] != name[code]:
            row("subject", card, "discipline", {"value": e["discipline"], "saved_by": e.get("reviewed_by"), "saved_at": e.get("reviewed_at")}, name[code])
    known, asked = set(name.values()), {x["home"]: list(x["under"]) for x in p["second"]}
    for r in json.loads(two.read("kb/reference/misfile_rulings.json"))["rulings"]:
        if r["ruling"] == "move" and r["mid"] in going:
            asked.setdefault(r["mid"], []).extend(x for x in r.get("secondary") or () if x not in asked.get(r["mid"], ()) and x != name[going[r["mid"]]])
    for card in sorted(set(asked) | set(going)):
        e, also, own = saved.get(card) or {}, asked.get(card, []), name[p["alias"].get(card, card).split(" ")[0]]
        held = split_disciplines(e.get("cross_listed_disciplines"), known)
        after = [x for x in held if x != own] + [x for x in also if x not in held and x != own]        # its own subject is no second one
        more = [x for x in after if x not in held]
        if after != held:
            was = {"value": e["cross_listed_disciplines"], "saved_by": e.get("reviewed_by"), "saved_at": e.get("reviewed_at")} if held else None
            if held and is_person((at.get((card, "cross_listed_disciplines")) or [0, 0, 0, e.get("reviewed_by")])[3]):
                left.append("%s keeps a person's own second subjects, %s; the ruling adds %s" % (card, ", ".join(held), ", ".join(more) or "nothing"))
            else:
                row("also listed", card, "cross_listed_disciplines", was, ", ".join(after) or None)
    for r in p["names"]:
        if (r.get("title") or {}).get("saved"):
            card, e = r["card"], saved[r["card"]]
            live = at.get((card, "unified_title")) or [0, 0, r["title"]["before"], e.get("reviewed_by"), e.get("reviewed_at"), False]
            if is_person(live[3]) or live[5] or live[2] != r["title"]["before"]:
                raise SystemExit("%s: its title was saved since the plan; plan again" % card)
            row("title", card, "unified_title", {"value": live[2], "saved_by": live[3], "saved_at": live[4]}, r["title"]["after"])
    return dict(p, rows=p["rows"] + rows, left_as_saved=left)


# ---- the gates -------------------------------------------------------------------------------------------------------
def rides(p, src):
    """{common course: [the classes on it that the list does not name]} for every common course that moves whole."""
    listed = {c["control_number"] for c in p["courses"] if c["line"] and c["route"] != "stays"}
    on, whole = M.held_on(src["cards"]), {c["card"] for c in p["courses"] if c["how"] == "whole" and c["route"] != "stays"}
    return {card: sorted(on[card] - listed) for card in sorted(whole | {x["card"] for x in p["recode"]}) if on[card] - listed}


def only_the_ruled(p, rows, src):
    """Nothing moves that is not one of the ruled rows. A class beside one is let through when the list moves its whole common course."""
    bad, to, whole = [], defaultdict(set), {}
    for r in rows:
        to[r["control_number"]].add(r["subject_to"])
    for c in p["courses"]:
        if c["line"] and c["how"] == "whole":
            whole[c["card"]] = c["to"]
    for c in p["courses"]:
        if c["route"] != "stays" and c["to"] not in to.get(c["control_number"], ()) and (c["line"] or whole.get(c["card"]) != c["to"]):
            bad.append("%s moves to %s, and the ruled list does not say so" % (c["control_number"], c["to"]))
    for card, cns in rides(p, src).items():
        if card not in whole:
            bad += ["%s would move with %s, and the ruled list does not name it" % (cn, card) for cn in cns]
    return bad


def by_hand(p, read, rows):
    """A person's own placement stands: none of these courses or common courses may be in the plan's moves."""
    bad, name = [], M.disciplines()
    going = {"CN:" + c["control_number"]: c for c in p["courses"] if c["route"] != "stays"}
    cards = {c["card"]: c for c in going.values()}
    for key, field, value, who, _at, checked in read["rows"]:
        if not (is_person(who) or checked):
            continue
        c = going.get(key)
        if c and field in ("merge_into", "mid_member_confirm") and (value != c["home"] or (field == "merge_into" and c["route"] != "recode")):
            bad.append("%s moves, and a person placed it on %s" % (c["control_number"], value))
        elif key in p["alias"] and ((field == "merge_into") or (field == "discipline" and value != name[p["alias"][key].split(" ")[0]])):
            bad.append("%s takes another number, and a person saved its %s" % (key, field))
        elif key in cards and field in ("merge_into", "discipline"):
            bad.append("%s gives a course, and a person saved its %s" % (key, field))
    placed, listed = M.saved_by_person(M.saved_rows(read), [])[1], {i + 2: r for i, r in enumerate(rows)}
    for c in going.values():
        why = M.put_elsewhere(listed[c["line"]], placed) if c["line"] and c["how"] == "some" else None
        bad += ["%s moves, and %s" % (c["control_number"], why)] if why else []
    return bad


def agrees(p, read, overlay, bulk):
    """The live rows are the overlay's, for every id this apply touches; and no row stands on a number that is to be given out."""
    moving, other = ids_of(p)
    fields, ids = sync.FIELDS, moving | other
    live = {(r[0], r[1]): r[2] if isinstance(r[2], str) else json.dumps(r[2]) for r in read["rows"] if r[1] in fields}
    here = {(k, f): e[f] if isinstance(e[f], str) else json.dumps(e[f]) for k, e in overlay.items() for f in set(e) & fields
            if k in ids or (f in curation_pointers.POINTER_FIELDS and e[f] in moving)}
    bad = ["%s %s reads %r live and %r in the overlay" % (*k, live.get(k), here.get(k)) for k in sorted(set(live) | set(here)) if live.get(k) != here.get(k)]
    said = {r[0]: r[2] for r in read["rows"] if r[1] == BULK}
    bad += ["%s has a bulk approval of %r live and %r in the overlay" % (k, said.get(k), (bulk.get(k) or {}).get("discipline"))
            for k in sorted(moving) if said.get(k) != (bulk.get(k) or {}).get("discipline")]
    given = set(p["alias"].values()) | {e["new_id"] for e in p["groups"] if e.get("how") == "new number"}
    return bad + ["%s is to be given out, and a live row stands on it" % r[0] for r in read["rows"] if r[0] in given]


def through_the_chain(p, rows):
    """Every common course the plan names is today's: the id the list was ruled with, carried here by kb/alias_chain.py."""
    since = [m for m in alias_chain.pending_maps(None, baseline_through=M.IDS_THROUGH)[0] if m != MAP]
    maps = alias_chain.load_maps(since)
    now = [alias_chain.resolve_id(r["common_course"], maps) for r in rows]
    return ["%s is on %s today, and the plan says %s" % (c["control_number"], now[c["line"] - 2], c["card"])
            for c in p["courses"] if c["line"] and now[c["line"] - 2] != c["card"]]


def credit_is_its_own(p, filed):
    """Every credit record the plan moves is on file where the plan found it, and names the same course of the same college as the course
    it follows. One that names the course and would stay behind stops it too."""
    at, bad = defaultdict(list), []
    for g in filed:
        at[(g["course_id"], g["exhibit_id"])].append(g)
    going = {(c["college"], c["course"], c["new_id"]): c for c in p["courses"] if c["route"] in ("join", "mint")}
    for r in p["credit"]:
        g, c = at[(r["card"], r["exhibit"])], going.get((r["college"], r["course"], r["goes_to"]))
        say = "%s on %s, for %s %s," % (r["exhibit"], r["card"], r["college"], r["course"])
        if len(g) != 1 or not c or c["record"] != r["card"]:
            bad.append("%s is not on file as the plan read it" % say)
        elif M.own_record(g[0], c) != r["moves"]:
            bad.append("%s %s" % (say, "would move, and it names another course" if r["moves"] else "names this very course, and would stay"))
    return bad


def left_with_no_credit(p, filed):
    """The common courses whose last credit record moves away. Their entries in `identities` stay: dropping one takes a ruling
    (kb/_identities_rebuild.py --drop-orphans)."""
    on, go = Counter(g["course_id"] for g in filed), Counter(r["card"] for r in p["credit"] if r["moves"])
    return sorted(p["alias"].get(k, k) for k, n in go.items() if on[k] == n)


def credit_after(before, after, p):
    """What is wrong with the credit records after the apply: each listed one moved and no other, each new common course has its entry,
    and nothing else in a record changed."""
    to, alias = {(r["card"], r["exhibit"]): r["goes_to"] for r in p["credit"] if r["moves"]}, p["alias"]
    was, now = before["articulations"]["articulations"], after["articulations"]["articulations"]
    if len(was) != len(now):
        return ["%d records were on file and %d are" % (len(was), len(now))]
    entries, bad = after["articulations"].get("identities") or {}, []
    for a, b in zip(was, now):
        new = to.get((a.get("course_id"), a.get("exhibit_id")))
        own = {"course_id", STAMP} | ({"adoption_leverage", "adoption_leverage_count", M.CREDIT_STAMP} if new else set())
        if b.get("course_id") != (new or alias.get(a.get("course_id"), a.get("course_id"))) or (new and new not in entries):
            bad.append("%s on %s" % (a.get("exhibit_id"), b.get("course_id")))
        elif {k: v for k, v in a.items() if k not in own} != {k: v for k, v in b.items() if k not in own}:
            bad.append("%s changed beyond its common course" % a.get("exhibit_id"))
    return bad


def cards_of(docs):
    single, minted = docs["singletons"]["courses"], docs["courses"]["courses"]
    return two.Cards(docs["memberships"]["memberships"], single, docs["curation"]["curations"],
                     {k: v.get("common_title") or "" for k, v in {**single, **minted}.items()})


def after_gates(before, after, p, riding):
    """What is wrong with the five files the apply would write, read from the files themselves. {} when nothing is."""
    bad, alias, name = {}, p["alias"], M.disciplines()
    b, a = cards_of(before), cards_of(after)
    was, now = b.everywhere(), a.everywhere()
    want = {c["control_number"]: c["new_id"] for c in p["courses"] if c["route"] != "stays"}
    was = {(cn, alias.get(r, r)): card for (cn, r), card in was.items()}
    ride, stood = {cn for cns in riding.values() for cn in cns}, {c["control_number"]: c["card"] for c in p["courses"]}
    ours = {k for k, card in was.items() if k[0] in want and card == stood[k[0]]}        # a number can stand on another card too, by an old code
    bad["a course is lost or doubled"] = sorted(map(str, set(was) ^ set(now)))
    bad["a course outside the list changed its common course"] = sorted(
        cn for (cn, r), card in now.items() if (cn, r) not in ours and card != (alias.get(was.get((cn, r))) if cn in ride and cn not in want else was.get((cn, r))))
    bad["a course is not where the plan puts it"] = sorted(cn for (cn, r), card in now.items() if (cn, r) in ours and card != want[cn])
    records = {**after["singletons"]["courses"], **after["courses"]["courses"]}
    saved = after["curation"]["curations"]
    bad["a home is not under its subject"] = sorted(
        k for k in set(want.values()) if ((saved.get(k) or {}).get("discipline") or (records.get(k) or {}).get("discipline")) != name[k.split(" ")[0]])
    bad["an old number is left"] = sorted(set(alias) & (
        set(records) | set(after["memberships"]["memberships"]) | set(saved) | set(after["curation"].get("_bulk_confirms") or {})
        | {g.get("course_id") for g in after["articulations"]["articulations"]} | set(after["articulations"].get("identities") or {})
        | {e.get(f) for e in saved.values() for f in curation_pointers.POINTER_FIELDS}))
    bad["a credit record is not where the plan puts it"] = credit_after(before, after, p)
    new = [e["new_id"] for e in p["groups"] if e.get("how") == "new number"]
    bad["a number is given out that was taken"] = sorted((set(new) | set(alias.values())) & (
        set(before["courses"]["courses"]) | set(before["singletons"]["courses"]) | set(before["curation"]["curations"])))
    n = {k: (len(before[k][f]), len(after[k][f])) for k, f in (("courses", "courses"), ("singletons", "courses"), ("memberships", "memberships"))}
    bad["the count of records is wrong"] = [k for k, (x, y) in n.items() if y - x != (len(new) if k == "courses" else 0)]
    touched = {r["course_id"] for r in p["rows"]}
    flat = {k: curation_pointers.rekey_entry(e, alias)[0] for k, e in before["curation"]["curations"].items()}
    bad["a person's save changed"] = sorted(k for k, e in flat.items() if (is_person(e.get("reviewed_by")) or e.get("validated_by"))
                                            and (k in touched or saved.get(alias.get(k, k)) != e) and e.get("reviewed_by"))
    bad["a C-ID or a common course number changed"] = sorted(k for k in set(alias) | set(alias.values()) | set(new) if not common_title.is_m_id(k))
    return {k: v for k, v in bad.items() if v}


# ---- the files it writes ----------------------------------------------------------------------------------------------
def carried_out(p, docs):
    """The five identity files after the apply, in memory; the overlay in the nightly sync's own order."""
    saved, er.STAMP = er.STAMP, STAMP
    try:
        docs = M.copied(p, docs)
    finally:
        er.STAMP = saved
    o, gone = docs["curation"], {r["course_id"] for r in p["rows"] if r["field"] == BULK}
    o["curations"] = dict(sorted(o["curations"].items()))
    o["count"] = len(o["curations"])
    o["_bulk_confirms"] = dict(sorted((p["alias"].get(k, k), v) for k, v in (o.get("_bulk_confirms") or {}).items() if k not in gone))
    docs["courses"]["count"] = len(docs["courses"]["courses"])
    return docs


def registered(text, day, n):
    """kb/alias_chain.py with this map at the end of ALIAS_MAPS."""
    if '"%s"' % MAP in text:
        raise SystemExit("%s is in ALIAS_MAPS already" % MAP)
    at = text.index("\n]\n", text.index("ALIAS_MAPS = ["))
    line = ('\n    "%s",  # %s (the ruled courses, S881 — stamps: %s; %d common courses take another number; the courses that leave one '
            "travel by merge rows; %s)" % (MAP, day, STAMP, n, ", ".join(slug for _w, slug in M.RULING if slug)))
    return text[:at] + line + text[at:]


def alias_doc(p, applied=None, rehearsal=False):
    name, recode = M.disciplines(), {x["card"]: x for x in p["recode"]}
    return {"_status": "The ruled courses, old number -> new number - " + ("REHEARSAL" if rehearsal else "APPLIED" if applied else "DRY RUN, not applied"),
            "_at": M.DAY, "_go": GO, "_count": len(p["alias"]), **({"_applied_at": applied} if applied else {}),
            "aliases": {old: {"new_id": new, "route": new.split(" ")[0], "discipline": name[new.split(" ")[0]],
                              "why": recode[old]["why"] if old in recode else "an earlier card of the courses that leave, standing again"}
                        for old, new in sorted(p["alias"].items())}}


def undo_map(p):
    """The live re-keys read right to left, for supabase-rekey.yml. It is never registered in ALIAS_MAPS."""
    return {"_status": "The undo of the live re-key: run supabase-rekey.yml with this file, then %s" % SQL_BACK, "_count": len(p["alias"]),
            "aliases": {new: {"new_id": old} for old, new in sorted(p["alias"].items(), key=lambda x: x[1])}}


SAID = {"repoint": "%d change: an earlier card that brings only courses of one new home points to it",
        "release": "%d go: an earlier card, folded away by an automatic pass, stands again with its own courses",
        "return": "%d go: a course is back on the card made for it", "fold": "%d are new: a common course every course leaves folds into their home",
        "course": "%d are new: a course that leaves by itself names its home",
        "bulk approval": "%d go: a bulk approval that names the subject its common course leaves",
        "subject": "%d change: a pass's subject row takes the new subject",
        "also listed": "%d name the second subjects a ruling asks for",
        "title": "%d change: a common course titled by a class that leaves takes the most common title of the classes that stay"}


def added_to(rows):
    """How many second listings are new rows, and how many change one that stands."""
    old = sum(bool(r["before"]) for r in rows if r["kind"] == "also listed")
    return ": %d new, and %d that change a listing already there" % (sum(r["kind"] == "also listed" for r in rows) - old, old)


STILL = """  select string_agg(k.course_id || ' ' || k.field, ', ' order by k.course_id) into bad from public.kb_curation k
   where k.course_id = any(string_to_array({cards}, ',')) and k.field in ('merge_into', 'discipline')
     and k.reviewed_at > {read_at}::timestamptz and (k.reviewer_email not like '%@bot' or k.validated_at is not null or k.validated_by is not null);
  if bad is not null then
    raise exception 'refused by the guard: a person saved one of these common courses since the read: %', bad;
  end if;
end $guard$;"""


def migration(p, read_at):
    """(the SQL, its undo): the merge rows and the rows that follow a re-coded common course, on the numbers of before the re-key."""
    rows = p["rows"]
    was = [r["before"] or {} for r in rows]
    values = ",\n".join("  (%s)" % ", ".join(two.lit(x) for x in (r["course_id"], r["field"], b.get("value"), b.get("saved_by"), b.get("saved_at"), r["after"]))
                        for r, b in zip(rows, was))
    go = [c for c in p["courses"] if c["route"] in ("join", "mint")]
    homes = ",\n".join("  (%s, %s)" % (two.lit("CN:" + c["control_number"]), two.lit(c["home"])) for c in go)
    cards = ",".join(sorted({c["card"] for c in p["courses"] if c["route"] != "stays"}))
    head = "-- declared-rows: public.kb_curation %d\n" % len(rows)
    tail = ("-- It runs only when a pull request names it in kb/migrations/.apply, in one window with supabase-rekey.yml (%s).\n"
            "-- Privacy (Rule 10 a3): course and card numbers and common subjects; no student or staff detail.\n-- RECEIPT: %s\n" % (MAP, RECEIPT))
    forward = (two.FORWARD.replace("end $guard$;", STILL.replace("{cards}", two.lit(cards)).replace("{read_at}", two.lit(read_at)))
               .replace("two_course_", "moved_course_"))
    for k, v in (("{rows}", values), ("{homes}", homes), ("{cohort}", two.lit(M.COHORT))):
        forward = forward.replace(k, v)
    back = two.BACK.replace("two_course_", "moved_course_").replace("{rows}", values).replace("{cohort}", two.lit(M.COHORT))
    n = Counter(r["kind"] for r in rows)
    sql = (head + "-- %d ruled courses leave a common course for a home of their own in another subject; the other moves are whole common courses,\n"
           "-- re-keyed by supabase-rekey.yml AFTER this file: every row below names a number of before the re-key.\n-- %s.\n" % (len(go), GO)
           + "-- The rows:\n" + "".join("--   %s%s.\n" % (SAID[k] % n[k], added_to(rows) if k == "also listed" else "") for k in SAID if n[k])
           + "-- The guard refuses the whole file, naming the rows, when one is not as it was read, when a course was placed or a home merged\n"
             "-- since, or when a person saved one of the common courses since. The runner backs every changed row up first.\n"
           + "-- The %d credit records that follow their course are in kb/coci_articulations.json. Its one live copy, chatbox_peer_articulations,\n-- is written again from that file by credential-catalog-sync.yml after the daily build.\n"
           % sum(r["moves"] for r in p["credit"])
           + tail + "-- ROLLBACK: %s\n" % SQL_BACK + forward)
    return sql, (head + "-- THE ROLLBACK of %s: each row goes back to what it read, with who saved it and when.\n"
                 "-- Run supabase-rekey.yml with %s first: these rows name the numbers of before the re-key.\n" % (SQL, UNDO_MAP) + tail + back)


def differences(old, new, rows):
    """Every course whose route or new number is not the committed plan's, with its cause."""
    a, out = {(c["line"], c["control_number"]): c for c in old["courses"]}, []
    for c in new["courses"]:
        w = a.pop((c["line"], c["control_number"]), None) or {"route": "not in it", "reason": None, "new": True}
        if (w["route"], w.get("new_id")) != (c["route"], c.get("new_id")):
            why = ("it joined its common course since" if w.get("new") else c["reason"] or ("it left the list's hold: " + str(w["reason"]) if w["route"] == "stays" else
                   "the number was taken or freed since" if w["route"] == c["route"] else "its common course changed since"))
            out.append({"control_number": c["control_number"], "college": c["college"], "course": c["course"], "title": c["title"],
                        "planned": [w["route"], w.get("new_id")], "now": [c["route"], c.get("new_id")], "cause": why})
    out += [{"control_number": w["control_number"], "college": w["college"], "course": w["course"], "title": w["title"],
             "planned": [w["route"], w.get("new_id")], "now": ["not in it", None], "cause": "it left its common course since"} for w in a.values()]
    return out


def one(c):
    return "%(college)s %(course)s, %(title)s" % c


def report(p, diffs, riding, src, state):
    n, kinds = p["counts"], Counter(r["kind"] for r in p["rows"])
    hand = [c for c in p["courses"] if c["route"] == "stays" and "a person" in c["reason"]]
    L = ["# The ruled courses: the apply, %s" % state, "", GO + ".", "",
         "| Route | Plan | Now |", "|---|---|---|"]
    L += ["| %s | %d | %d |" % (r, p["_planned"][r], n[r]) for r in M.ROUTES]
    L += ["", "- %d common courses take another number (%d re-coded whole, %d earlier cards that stand again). %d new homes take a number of their own."
          % (len(p["alias"]), sum(x["card"] in p["alias"] for x in p["recode"]), len(set(p["alias"]) - {x["card"] for x in p["recode"]}),
             n["groups_with_a_new_number"]),
          "- %d live rows: %s." % (len(p["rows"]), ", ".join("%d %s" % (v, k) for k, v in kinds.items())),
          "- Courses a person has placed by hand since: %s." % ("; ".join("%s (%s)" % (one(c), c["reason"]) for c in hand) or "none"),
          "- Classes that joined since the ruling and move with their whole common course: %s." % (
              "; ".join("%d with %s %s" % (len(v), k, src["cards"].title(k)) for k, v in sorted(riding.items())) or "none")]
    L += ["- " + x + "." for x in p["left_as_saved"]]
    go = [r for r in p["credit"] if r["moves"]]
    L += ["- Credit records that follow a course that leaves by itself: %d of %d. The other %d name another course and stay." % (
              len(go), len(p["credit"]), len(p["credit"]) - len(go)),
          "- Common courses that take the title of the larger group that joins them: %s."
          % ("; ".join("%s, %s, from %s" % (p["alias"].get(e["home"], e["home"]), e["home_takes_the_title"], e["home_title"]) for e in p["groups"] if e.get("home_takes_the_title")) or "none"),
          "- Common courses that keep an entry and no credit record: %s. `kb/_identities_rebuild.py --drop-orphans` drops an entry, with a ruling."
          % (", ".join(p["_no_credit_left"]) or "none")]
    L += ["", "## Names that left with a class", "",
          "A class leaves, and the common course it leaves still reads its title or its description. Each takes the most common title of the classes that stay, "
          "and a description from them. A title a person chose stands, and so does a fire title.", "",
          "| Common course | Title before | Title after |", "|---|---|---|"]
    L += ["| %s | %s | %s |" % (r["now"], r["title"]["before"], r["title"]["after"]) for r in p["names"] if r.get("title")]
    L += ["", "| Common course | Description before | Description after |", "|---|---|---|"]
    L += ["| %s | %s | %s |" % (r["now"], cut(r["text"]["before"]), cut(p["_texts"][r["now"]]) or "none: no class that stays has one") for r in p["names"] if r.get("text")]
    L += ["", "## Against the committed plan", ""]
    L += ["- %s: %s to %s. %s." % (one(d), " ".join(map(str, d["planned"])), " ".join(map(str, d["now"])), d["cause"]) for d in diffs] or ["No difference."]
    L += ["", "## The land, in this order", "",
          "1. After the night's build is done (its last start is 12:17 UTC): file the live rulings (the playbook's first step). Run `--select` on the live "
          "table and save its value as READ.json. `python3 kb/_course_subject_moves.py --plan --live READ.json`, then its `--dry-run --tmp DIR`; then "
          "this file with `--fresh-read READ.json`; commit. Then `--apply --fresh-read READ.json`, and commit every file it changed in one commit.",
          "2. Add this map to the count in `tests/honors_of_test.py`, run `scripts/check_generated.sh` and refresh what it names.",
          "3. COBIx reviews that pull request. Just before the merge run `before_the_merge` of `%s`; when its answer is not the one written there, start at 1." % RECEIPT,
          "4. The merge. Then a second pull request writes `%s` in `kb/migrations/.apply`; its receipt must read applied before the next step." % SQL,
          "5. `supabase-rekey.yml` with `alias_map_path=%s`." % MAP,
          "6. `daily-dashboard.yml`. The session dispatches steps 4 to 6, and they end before 06:17 UTC, the next build's first start. The run also builds "
          "`kb/row_audit/latest.json`, which this land leaves as `main` has it.",
          "", "## After that build, in this order", "", "| | What | Command | Who | Undo |", "|---|---|---|---|---|"]
    L += ["| %d | %s | %s | %s | %s |" % (i, *x) for i, x in enumerate(AFTER, 7)]
    L += ["", "## The undo, in this order", "",
          "1. `supabase-rekey.yml` with `alias_map_path=%s`." % UNDO_MAP, "2. `%s`, through `kb/migrations/.apply`." % SQL_BACK,
          "3. `python3 kb/_course_subject_moves_apply.py --undo`, one commit. When a file moved since, the undo names it and writes nothing. Then revert the land "
          "itself: `LAND=$(%s)`, `git revert --no-commit $LAND`. Where it stops on a file the daily build or a job on `main` writes, keep `main`'s copy: "
          "`git checkout --ours FILE && git add FILE`. Then `git revert --continue`. `kb/coci_curation.json` is such a file: the next build writes it from the "
          "live rows, which steps 1 and 2 put back. Revert the pull requests of 9 to 12 above first, the newest first." % LAND_COMMIT, "4. `daily-dashboard.yml`, then `credential-catalog-sync.yml`.", ""]
    return "\n".join(L)


def short_list(ids):
    """A SELECT of these M-IDs with each subject written once, so the statement stays short enough to paste."""
    by = defaultdict(list)
    for x in sorted(ids):
        by[x.split(" ")[0]].append(x.split(" M")[1])
    return ("select s || ' M' || n from (values %s) v(s, l), unnest(string_to_array(l, ' ')) n"
            % ", ".join("(%s, %s)" % (two.lit(k), two.lit(" ".join(v))) for k, v in sorted(by.items())))


def done_when(p):
    """One short SELECT for after the land, and what it must read: the rows of this pass as the re-key leaves them, counted and as one md5."""
    gone = [p["alias"].get(r["course_id"], r["course_id"]) for r in p["rows"] if r["after"] is None and r["field"] == "merge_into" and not r["course_id"].startswith("CN:")]
    ours = sorted((p["alias"].get(r["course_id"], r["course_id"]), r["field"], p["alias"].get(r["after"], r["after"]) if r["field"] in curation_pointers.POINTER_FIELDS
                   else r["after"]) for r in p["rows"] if r["after"] is not None)
    return {"sql": "with old as (%s), stand as (%s), ours as (select course_id, field, value from public.kb_curation where reviewer_email = %s) "
                   "select jsonb_build_object('ours', (select count(*) from ours), 'ours_md5', (select md5(string_agg(course_id || '|' || field || '|' || value, chr(10) "
                   "order by course_id collate \"C\", field collate \"C\")) from ours), 'left_on_an_old_number', (select count(*) from public.kb_curation where course_id in "
                   "(select * from old) or (field in ('merge_into', 'honors_of') and value in (select * from old))), 'still_folded_away', (select count(*) from "
                   "public.kb_curation where field = 'merge_into' and course_id in (select * from stand)))"
                   % (short_list(p["alias"]), short_list(gone), two.lit(M.COHORT)),
            "expect": {"ours": len(ours), "ours_md5": hashlib.md5("\n".join("|".join(x) for x in ours).encode("utf-8")).hexdigest(),
                       "left_on_an_old_number": 0, "still_folded_away": 0}}


def last_read(whole):
    """The short SELECT for just before the merge: every saved row of the read's fields as one count and one md5, and any row saved since.
    `whole` is the whole read: {read_at, rows: [id, field, value, who, when, validated]}. The same answer means the plan still stands."""
    rows = sorted((r[0], r[1], r[2] or "", r[3]) for r in whole["rows"])
    who = "case when reviewer_email like '%@bot' then reviewer_email else 'person' end"
    return {"sql": "select jsonb_build_object('rows', count(*), 'md5', md5(string_agg(course_id || '|' || field || '|' || coalesce(value, '') || '|' || %s, chr(10) "
                   "order by course_id collate \"C\", field collate \"C\")), 'saved_since', coalesce(jsonb_agg(jsonb_build_array(course_id, field, value, %s, reviewed_at)) "
                   "filter (where reviewed_at > %s), '[]'::jsonb)) from public.kb_curation where field in (%s) "
                   "or (field = 'course_subject_decision' and reviewer_email not like '%%@bot')"
                   % (who, who, two.lit(whole["read_at"]), ", ".join(map(two.lit, sorted(READ_FIELDS)))),
            "expect": {"rows": len(rows), "md5": hashlib.md5("\n".join("|".join(r) for r in rows).encode("utf-8")).hexdigest(), "saved_since": []}}


def receipt(p, read, state, steps=None):
    return {"_what": "Receipt for %s and for the re-key of %s." % (SQL, MAP), "state": state, "migration": SQL, "rollback": SQL_BACK,
            "filer": "kb/_course_subject_moves_apply.py", "plan": M.PLAN, "list": list(M.LISTS.values()), "table": "public.kb_curation", "cohort_reviewer_email": [M.COHORT],
            "ruling": GO, "live_read_at": read.get("read_at"), "live_read_is_a_stand_in": bool(read.get("stand_in")), "counts": p["counts"],
            "row_count": len(p["rows"]), "rows_by_kind": dict(Counter(r["kind"] for r in p["rows"])), "builders": steps or [],
            "before_the_merge": read.get("last_read"), "done_when": done_when(p), "applied": None,
            "names": [dict(r, text=dict(r["text"], after=p["_texts"][r["now"]])) if r.get("text") else r for r in p["names"]],
            "titles": [{"course": e["home"], "after": e["home_takes_the_title"], "before": e["home_title"], "field": "common_title",
                        "file": "kb/coci_minted_singletons.json" if '"%s": {' % e["home"] in two.read("kb/coci_minted_singletons.json") else "kb/coci_minted_courses.json"}
                       for e in p["groups"] if e.get("home_takes_the_title")],
            "credit": [dict(r, file="kb/coci_articulations.json", before=r["card"], after=r["goes_to"] if r["moves"] else r["card"]) for r in p["credit"]],
            "common_courses_left_with_no_credit_record": p["_no_credit_left"], "rows": p["rows"]}


def write_plan(p, diffs, riding, src, read, state, applied=None, rehearsal=False, steps=None):
    two.write(MAP, json.dumps(alias_doc(p, applied, rehearsal), ensure_ascii=False, indent=1) + "\n")
    two.write(UNDO_MAP, json.dumps(undo_map(p), ensure_ascii=False, indent=1) + "\n")
    two.write(READ_SQL, "-- The live read before the apply: one SELECT, one JSON value. A person's address reads 'person'.\n" + select(p))
    two.write(REPORT, report(p, diffs, riding, src, state))
    two.write(RECEIPT, json.dumps(receipt(p, read, state, steps), ensure_ascii=False, indent=1) + "\n")
    sql, back = migration(p, read["read_at"])
    two.write(SQL, sql)
    two.write(SQL_BACK, back)


def rings(p, filed, points):
    """SkyView's count of credit records on each course that a record leaves or reaches. -> {course: [before, after]}. A course not on the map
    yet takes its count when the map is next laid out."""
    touched = {r[k] for r in p["credit"] if r["moves"] for k in ("card", "goes_to")}
    n, said = Counter(g["course_id"] for g in filed), {}
    for pt in points:
        if pt["i"] in touched and (pt.get("ar") or 0) != n[pt["i"]]:
            said[pt["i"]] = [pt.pop("ar", 0), n[pt["i"]]]
            if n[pt["i"]]:
                pt["ar"] = n[pt["i"]]
    return said


def run_steps():
    """Every builder, in order. -> [[command, seconds]]; it stops at the first that fails."""
    said = []

    def run(cmd):
        t = time.time()
        r = subprocess.run(["nice", PY, *cmd], cwd=ROOT, capture_output=True, text=True)
        return cmd, r.returncode, round(time.time() - t), (r.stdout + r.stderr)[-1500:]
    for group in STEPS:
        with ThreadPoolExecutor(3) as pool:
            for cmd, code, secs, tail in pool.map(run, group):
                print("  %s: %s, %ds" % (" ".join(cmd), "done" if not code else "FAILED", secs), flush=True)
                if code:
                    raise SystemExit("%s failed:\n%s" % (" ".join(cmd), tail))
                said.append([" ".join(cmd), secs])
    for rel in changed_files():                              # the audit is main's own job to build, so the land leaves it as main has it
        if rel.startswith("kb/row_audit/"):
            if subprocess.run(["git", "-C", ROOT, "checkout", "-q", "HEAD", "--", rel], capture_output=True).returncode:
                os.remove(os.path.join(ROOT, rel))
    return said


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    for flag in ("--select", "--apply", "--undo", "--rehearsal"):
        ap.add_argument(flag, action="store_true")
    for name in ("--fresh-read", "--stand-in", "--saves"):
        ap.add_argument(name)
    a = ap.parse_args(argv)
    if a.undo:
        print("put back %d files from %s" % (undo(), ROLLBACK))
        return 0
    committed = json.loads(two.read(M.PLAN))
    if a.select:
        print(select(with_followers(committed, json.loads(two.read(two.OVERLAY)))))
        return 0
    if a.stand_in:
        p = with_followers(committed, json.loads(two.read(two.OVERLAY)))
        with open(a.stand_in, "w", encoding="utf-8") as f:
            json.dump(stand_in(p, json.load(open(a.saves, encoding="utf-8")) if a.saves else None), f, ensure_ascii=False)
        return 0
    if a.apply and not a.fresh_read:
        ap.error("--apply needs --fresh-read")
    if a.apply and changed_files():
        raise SystemExit("--apply starts in a clean checkout, so the rollback file holds the apply and nothing else: %s" % changed_files()[:5])
    if json.load(open(os.path.join(ROOT, MAP), encoding="utf-8")).get("_applied_at") if os.path.exists(os.path.join(ROOT, MAP)) else False:
        raise SystemExit("%s is applied: --undo first" % MAP)
    docs = er.load_docs()
    read = read_of(a.fresh_read) if a.fresh_read else stand_in(with_followers(committed, docs["curation"]))
    if a.apply and bool(read.get("stand_in")) != a.rehearsal:
        raise SystemExit("a made-up read is for --rehearsal, and a rehearsal takes no other")
    p, _kept = M.build(M.saved_rows(read))
    p = with_followers(p, docs["curation"], read)
    p["_planned"] = committed["counts"]
    p["_no_credit_left"] = left_with_no_credit(p, docs["articulations"]["articulations"])
    src, rows = two.sources(), M.listed()
    riding, diffs = rides(p, src), differences(committed, p, rows)
    gates = {"the plan is whole": M.plan_problems(rows, p), "no ruled common course is parted": M.splits(p, M.held_on(src["cards"])),
             "only the ruled courses move": only_the_ruled(p, rows, src),
             "every stored id went through the chain": through_the_chain(p, rows), "a person's own placement stands": by_hand(p, read, rows),
             "a credit record moves only with its own course": credit_is_its_own(p, docs["articulations"]["articulations"]),
             "the live rows are the overlay's": agrees(p, read, docs["curation"]["curations"], docs["curation"].get("_bulk_confirms") or {})}
    before = {k: json.loads(json.dumps(v)) for k, v in docs.items()}
    after = carried_out(p, docs)
    p["_texts"] = {r["now"]: ((after["courses"]["courses"].get(r["now"]) or after["singletons"]["courses"].get(r["now"]) or {}).get("description")) for r in p["names"]}
    gates.update({"after it: no " + k[2:] if k.startswith("a ") else "after it: " + k: v for k, v in after_gates(before, after, p, riding).items()})
    for k, bad in gates.items():
        print("%s: %s" % (k, "ok" if not bad else "STOPPED, %d: %s" % (len(bad), "; ".join(map(str, bad[:5])))))
    if any(gates.values()):
        return 1
    print(json.dumps({"planned": {r: committed["counts"][r] for r in M.ROUTES}, "now": {r: p["counts"][r] for r in M.ROUTES}, "take another number": len(p["alias"]),
                      "live rows": dict(Counter(r["kind"] for r in p["rows"])),
                      "credit records": {"move": sum(r["moves"] for r in p["credit"]), "stay": sum(not r["moves"] for r in p["credit"])}, "differences": len(diffs)}, indent=1))
    if not a.apply:
        write_plan(p, diffs, riding, src, read, "dry run")
        return 0
    reviewed = json.loads(two.read(MAP))["aliases"] if os.path.exists(os.path.join(ROOT, MAP)) else None
    if reviewed != alias_doc(p)["aliases"] or diffs or p["credit"] != committed["credit"]:
        raise SystemExit("the plan made now is not the reviewed one (%d differences): run it again without --apply, and have it read" % len(diffs))
    day = time.strftime("%Y-%m-%d", time.gmtime())
    try:
        for name, f in er.FILES.items():
            er.dump(os.path.join(HERE, f), after[name])
        write_plan(p, diffs, riding, src, read, "a rehearsal" if a.rehearsal else "applied", day, a.rehearsal)
        two.write(CHAIN, registered(two.read(CHAIN), day, len(p["alias"])))
        print("SkyView: %s" % er.rekey_skyview(p["alias"]), flush=True)
        sky = json.loads(two.read(UNIVERSE))
        print("SkyView's credit counts: %s" % rings(p, after["articulations"]["articulations"], [pt for i in sky["islands"] for pt in i["p"]]), flush=True)
        two.write(UNIVERSE, json.dumps(sky, separators=(",", ":")))
        steps = run_steps()
        write_plan(p, diffs, riding, src, read, "a rehearsal" if a.rehearsal else "applied", day, a.rehearsal, steps)
    finally:
        files = record_rollback()
        print("%d files changed; %s holds their before-values" % (len(files), ROLLBACK))
    return 0


if __name__ == "__main__":
    sys.exit(main())
