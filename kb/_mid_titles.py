#!/usr/bin/env python3
"""Give each common course (M-ID) the title most of its courses use, where that title is clearly ahead (kb/common_title.py).

  python3 kb/_mid_titles.py             dry run: judge every card, print the counts, write the plan (no title moves)
  python3 kb/_mid_titles.py --apply     carry the committed plan out in the two places a title lives, below
  python3 kb/_mid_titles.py --check     the plan, the migration, its rollback, its receipt and the catalog agree
  python3 kb/_mid_titles.py --recall    how often the rule picks the title a person saved (reads; writes nothing)

WHERE A TITLE LIVES
  live     public.kb_curation, field unified_title. The page shows it on a card other cards were merged into. The daily build
           copies the table over kb/coci_curation.json, so an edit to that file is gone the next morning: the change is a
           migration file, with its receipt and rollback. Merging it applies nothing.
  catalog  kb/coci_minted_courses.json, common_title. The page shows it on every other card, and the scripts under kb/ read it.
           --apply edits it here, and the merge carries it.

WHAT IS NEVER CHANGED
  * a C-ID or a common course number (common_title.is_m_id): its title is the official one
  * a card whose title a person saved, or any save the two automatic merge passes of June 2026 did not write. The list is
    read live (SETTLED_SQL) into settled.json beside the plan; the migration's own WHERE holds the same line at the apply
  * a locked card of kb/common_courses.json (the list of May 2026; all but 4 of the 206 have no course of their own), or a
    card named when a reviewed split or re-mint made it
  * a fire title (FIRE), as Sam asked on December 28, 2026

WHO SAYS YES. Sam reads a round's changes thirty at a time. answers.json, beside the plan, holds the title he said yes to for
each card and the ones that stay. With that file the plan carries only a change he said yes to, word for word; --apply
refuses without it; and a yes the plan no longer carries is named in its counts with the reason, so none goes missing.

WHAT IS HELD, beside judge()'s own reasons
  title_on_another_card          a card in the same subject reads the new title already, or would after this plan: the two
                                 may be one course, which is a merge for a person to decide. `pairs` names the other card
  official_link_reads_this_title the link from this card to a C-ID or a common course number is checked against the card's
                                 catalog title (kb/_analyze_witness_kinship.py), and the new title would change the answer

  sam_keeps_this_title           he read the change and today's title stays
  no_yes_to_this_title           he has not said yes to these words

It moves titles only. It never merges, splits, re-mints or moves a course.
"""
import argparse
import hashlib
import json
import os
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import alias_chain  # noqa: E402
import common_title as ct  # noqa: E402

DAY = "2026-12-28"          # one round; the next one takes its own day, and reads the saved titles again (SETTLED_SQL)
OUT = "kb/mid_titles_out/%s" % DAY
PLAN, SETTLED, ANSWERS = OUT + "/plan.json", OUT + "/settled.json", OUT + "/answers.json"
STEM = "kb/migrations/%s_s880_mid_titles" % DAY
CATALOG = "kb/coci_minted_courses.json"
OVERLAY = "kb/coci_curation.json"
MACHINE = ("automerge-titlelane-v1@bot", "automerge-v1@bot")
SOURCE = "local catalog (most common printed title)"
MACHINE_NAMED = (SOURCE, "local catalog (representative/modal)", "curation unified_title (machine cluster)")
SETTLED_SQL = ("select course_id, case when reviewer_email like '%@bot' then reviewer_email else 'person' end as saved_by "
               "from public.kb_curation where field = 'unified_title' and reviewer_email not in ('automerge-v1@bot', "
               "'automerge-titlelane-v1@bot') order by course_id")


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def js(rel):
    """The object a page data file assigns to window."""
    body = read(rel)
    return json.loads(body[body.index("=", body.index("window.")) + 1:].strip().rstrip(";"))


def write(rel, text):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


# ---- what the plan reads ---------------------------------------------------------------------------------------------
def moved(keyed, hops):
    """{id: value} on today's ids: a file built before the newest re-mints is carried over them (kb/alias_chain.py)."""
    for hop in hops:
        keyed = {hop.get(k, k): v for k, v in keyed.items()}
    return keyed


def answers(text):
    """Sam's answers to the round: ({id: the title he said yes to}, {id: why today's title stays})."""
    a = json.loads(text)
    yes, stay = {r["id"]: r["after"] for r in a["approved"]}, {r["id"]: r["why"] for r in a["kept_as_they_are"]}
    if set(yes) & set(stay):
        raise SystemExit("%s says yes and no to the same card: %s" % (ANSWERS, ", ".join(sorted(set(yes) & set(stay)))))
    return yes, stay


def state():
    """Every input, on today's ids."""
    maps = alias_chain.load_maps(alias_chain.ALIAS_MAPS)
    data, members = js("unified_courses_data.js"), js("unified_courses_members.js")["members"]
    overlay, settled = json.loads(read(OVERLAY)), json.loads(read(SETTLED))
    if overlay["_synced_at"] > settled["_read_at"]:
        raise SystemExit("settled.json was read before the last sync of %s: a title saved since is not on it. Read it again:\n%s"
                         % (OVERLAY, SETTLED_SQL))
    hops = alias_chain.lagging(members, maps)
    rows = moved({r["id"]: r for r in data["rows"]}, hops)
    titles = {k: v["unified_title"] for k, v in overlay["curations"].items() if isinstance(v, dict) and v.get("unified_title")}
    late = alias_chain.lagging(titles, maps)
    return {"generated_at": data["generated_at"], "synced_at": overlay["_synced_at"], "read_at": settled["_read_at"],
            "rows": {i: dict(r, id=i) for i, r in rows.items()}, "members": moved(members, hops),
            "live": moved(titles, late), "settled": moved(settled["settled"], late),
            "catalog": json.loads(read(CATALOG))["courses"],
            "answers": answers(read(ANSWERS)) if os.path.exists(os.path.join(ROOT, ANSWERS)) else None}


def _texts():
    """{control number: catalog description} (the reader is kb/_card_descriptions.py's)."""
    import _card_descriptions
    return _card_descriptions.coci_descriptions()


def judged(card, members, texts, on_file=""):
    return ct.judge(card["title"], [(m.get("c"), m.get("t") or "") for m in members],
                    [texts.get(str(m.get("cn") or "").upper(), "") for m in members], on_file)


# ---- the two holds a card's own courses cannot show ------------------------------------------------------------------
def same_subject(a, b):
    return a["id"].split()[0] == b["id"].split()[0] or bool(a.get("disc") and a.get("disc") == b.get("disc"))


def twins(cards, wanted):
    """{id: [(other id, the title it reads or would read), ...]} for each wanted title a card of the same subject has too.

    A held card keeps its present title, which can free or block another, so the pass repeats until nothing moves."""
    found, wanted = {}, dict(wanted)
    while True:
        at = defaultdict(list)
        for i, c in cards.items():
            at[ct.words(wanted.get(i, c["title"]))].append(i)
        new = {}
        for i, title in wanted.items():
            others = [j for j in at[ct.words(title)] if j != i and same_subject(cards[i], cards[j])]
            if others:
                new[i] = [(j, wanted.get(j, cards[j]["title"])) for j in sorted(others)]
        if not new:
            return found
        found.update(new)
        for i in new:
            del wanted[i]


def link_answers(titles, promotions, claims, official):
    """{(official id, college): does the name check pass}, for one card title. The check is kb/_analyze_witness_kinship.py's."""
    import _analyze_witness_kinship as kin
    mine, out = kin.toks(titles), {}
    for oid, w in (promotions.get("official_targets") or {}).items():
        named = kin.jac(mine, kin.toks(official.get(oid, ""))) >= 0.5
        for college in (w or {}).get("colleges") or [""]:
            said = claims.get((oid, kin.slug(college)), [])
            out[(oid, college)] = named or any(kin.jac(mine, kin.toks(t)) >= 0.5 for t in said)
    return out


def official_titles():
    out = {}
    for d in json.loads(read("kb/reference/cid_descriptors.json"))["descriptors"]:
        out["C-ID:" + " ".join(str(d.get("descriptor") or "").split()).upper()] = d.get("title") or ""
    for c in json.loads(read("kb/reference/ccn_courses.json"))["courses"]:
        if c.get("ccn"):
            out["CCN:" + " ".join(c["ccn"].split()).upper()] = c.get("title") or ""
    return out


def college_claims(targets):
    """{(official id, college slug): [local course titles]} for these official ids, from the state course list."""
    import _analyze_witness_kinship as kin
    from openpyxl import load_workbook
    out = defaultdict(list)
    book = load_workbook(os.path.join(ROOT, "kb/reference/coci_course_list.xlsx"), read_only=True)
    lines = book[book.sheetnames[0]].iter_rows(values_only=True)
    next(lines)
    for r in lines:
        for space, cell in (("C-ID:", r[9]), ("CCN:", r[11])):
            oid = space + " ".join(str(cell or "").split()).upper()
            if oid in targets and r[0]:
                out[(oid, kin.slug(r[0]))].append(str(r[4] or ""))
    book.close()
    return out


def link_changes(changes, catalog):
    """{id: [official ids]} where the new catalog title would answer the name check differently."""
    promotions = json.loads(read("kb/promotions.json"))["promotions"]
    asked = {c["id"]: promotions[c["id"]] for c in changes if "catalog" in c["stores"] and c["id"] in promotions}
    if not asked:
        return {}
    claims = college_claims({oid for p in asked.values() for oid in p.get("official_targets") or {}})
    official, out = official_titles(), {}
    for i, p in asked.items():
        was = link_answers(catalog[i]["common_title"], p, claims, official)
        now = link_answers(next(c["after"] for c in changes if c["id"] == i), p, claims, official)
        moved_links = sorted({oid for (oid, college), v in now.items() if v != was[(oid, college)]})
        if moved_links:
            out[i] = moved_links
    return out


# ---- the plan --------------------------------------------------------------------------------------------------------
KEEP = ("courses_with_title", "courses", "share", "runner_up_count", "colleges", "confidence")


def paired(near, s):
    return [{"id": a, "title": t, "courses": len(s["members"].get(a, []))} for a, t in near]


def plan(s, texts):
    """The plan for these inputs: {counts, changes, holds}. Nothing is written here."""
    left, asked = Counter(), {}
    for i, card in s["rows"].items():
        source = (s["catalog"].get(i) or {}).get("common_title_source")
        if not ct.is_m_id(i):
            left["official title (C-ID or common course number)"] += 1
        elif i in s["settled"]:
            left["saved by a person or a reviewed pass"] += 1
        elif i.startswith("FIRE "):
            left["a fire title, which stays as it is (Sam, 2026-12-28)"] += 1
        elif card.get("locked"):
            left["a locked card of kb/common_courses.json"] += 1
        elif source and source not in MACHINE_NAMED:
            left["named by a reviewed split or re-mint"] += 1
        elif not s["catalog"].get(i) and i not in s["live"]:
            left["no stored title to change"] += 1
        else:
            asked[i] = judged(card, s["members"].get(i, []), texts, (s["catalog"].get(i) or {}).get("common_title") or "")
    changes, holds, keeps = [], [], Counter()
    for i, j in sorted(asked.items()):
        card = s["rows"][i]
        if j["decision"] == "keep":
            keeps[j["reason"]] += 1
            continue
        row = {"id": i, "before": card["title"], "after": j["to"], **{k: j[k] for k in KEEP}}
        if j["decision"] == "hold":
            holds.append(dict(row, reason=j["reason"], **{k: j[k] for k in ("title_with_that_level",) if j.get(k)}))
            continue
        cat = (s["catalog"].get(i) or {}).get("common_title")
        row["stores"] = [n for n, t in (("live", s["live"].get(i)), ("catalog", cat)) if t and t != j["to"]]
        if cat and cat not in (card["title"], j["to"]):
            row["catalog_before"] = cat
        changes.append(row)
    said = s.get("answers")
    if said is not None:        # only the approved titles move, so only they are looked at for a twin below
        yes, stay = said
        near = twins(s["rows"], {c["id"]: c["after"] for c in changes})
        for c in changes:
            if c["id"] not in stay and yes.get(c["id"]) == c["after"]:
                continue
            row = {k: v for k, v in c.items() if k not in ("stores", "catalog_before")}
            if c["id"] in stay:
                holds.append(dict(row, reason="sam_keeps_this_title"))
            elif c["id"] in near:
                holds.append(dict(row, reason="title_on_another_card", pairs=paired(near[c["id"]], s)))
            else:
                holds.append(dict(row, reason="no_yes_to_this_title"))
        changes = [c for c in changes if c["id"] not in stay and yes.get(c["id"]) == c["after"]]
    both = twins(s["rows"], {c["id"]: c["after"] for c in changes})
    links = link_changes([c for c in changes if c["id"] not in both], s["catalog"])
    for c in changes:
        if c["id"] in both:
            holds.append(dict({k: v for k, v in c.items() if k not in ("stores", "catalog_before")},
                              reason="title_on_another_card", pairs=paired(both[c["id"]], s)))
        elif c["id"] in links:
            holds.append(dict({k: v for k, v in c.items() if k not in ("stores", "catalog_before")},
                              reason="official_link_reads_this_title", links=links[c["id"]]))
    held = {h["id"] for h in holds}
    changes = [c for c in changes if c["id"] not in held]
    changes.sort(key=lambda c: (-c["confidence"], c["id"]))
    holds.sort(key=lambda h: (h["reason"], -h["confidence"], h["id"]))
    counts = {"cards": len(s["rows"]), "not_judged": dict(sorted(left.items())), "judged": len(asked),
              "keep": dict(keeps.most_common()), "change": len(changes),
              "change_by_store": dict(Counter(n for c in changes for n in c["stores"])),
              "hold": len(holds), "hold_by_reason": dict(Counter(h["reason"] for h in holds).most_common())}
    if said is not None:
        carried, why = {c["id"] for c in changes}, {h["id"]: h["reason"] for h in holds}
        counts["yes_from_sam"] = len(yes)
        counts["yes_not_carried"] = {i: why.get(i) or (asked[i]["reason"] if i in asked else "not judged")
                                     for i in sorted(set(yes) - carried)}
    return {"counts": counts, "changes": changes, "holds": holds}


WHAT = ("Which common courses (M-IDs) take the title most of their courses use (kb/_mid_titles.py; the rule is "
        "kb/common_title.py). Each change names the title before and after, how many of the card's courses use the new one, the "
        "confidence from 0 to 100, and the store that holds it. Each hold gives its reason. A dry run: no title moves here.")


def plan_text(p, s, recalled):
    head = {"_what": WHAT, "_rule": {"confidence_at_least": ct.BAR, "courses_ahead_at_least": ct.LEAD,
                                    "a_word_used_by_this_share_or_more_is_never_dropped": "1/3"},
            "_read": {"unified_courses_data.js built": s["generated_at"], OVERLAY + " synced": s["synced_at"],
                      "saved titles read live": s["read_at"]}, "counts": p["counts"], "self_recall": recalled}
    lines = [json.dumps(head, ensure_ascii=False, indent=1)[:-2] + ","]
    for name in ("changes", "holds"):
        rows = ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in p[name])
        lines.append(' "%s": [\n%s\n ]%s' % (name, rows, "," if name == "changes" else ""))
    return "\n".join(lines) + "\n}\n"


# ---- the apply -------------------------------------------------------------------------------------------------------
def lit(text):
    return "'" + str(text).replace("'", "''") + "'"


def catalog_text(text, changes):
    """The catalog with these titles in it, every other byte as it was."""
    todo = {c["id"]: c for c in changes if "catalog" in c["stores"]}
    out, card = [], None
    for line in text.split("\n"):
        if line.startswith('    "') and line.endswith(": {"):
            card = todo.get(json.loads(line.strip()[:-3]))
        if card and line.startswith('      "common_title": '):
            was = json.loads(line.strip()[len('"common_title": '):].rstrip(","))
            if was not in (card.get("catalog_before") or card["before"], card["after"]):
                raise SystemExit("%s: the catalog reads %r, not the title the plan was made from" % (card["id"], was))
            line = '      "common_title": %s,' % json.dumps(card["after"], ensure_ascii=False)
        elif card and line.startswith('      "common_title_source": '):
            line = '      "common_title_source": %s,' % json.dumps(SOURCE)
            todo.pop(card["id"])
            card = None
        out.append(line)
    if todo:
        raise SystemExit("not found in the catalog: %s" % sorted(todo))
    return "\n".join(out)


HEADER = """-- declared-rows: public.kb_curation {n}
-- {n} common courses (M-IDs) take the title most of their courses use, in place of one member's longer title.
-- {title_line}
-- Written by kb/_mid_titles.py from {plan}; rows md5 {md5}.
-- UPDATE of the value only, on a row one of the two automatic merge passes of June 2026 wrote and nobody has saved since: the
-- WHERE names the row, its title as it was read, and those two reviewers. A row saved since leaves the count short, and the
-- exact count rolls the whole file back. A title a person saved, a C-ID and a common course number are not in this file.
-- The row keeps its reviewer and its date, so no page reads it as reviewed by a person.
-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).
-- Privacy (Rule 10 a3): a course number and two course titles per row; no student or staff detail.
-- RECEIPT: {stem}_receipt.json
"""
UPDATE = """
update public.kb_curation k
   set value = m.new_title
  from (values
{rows}
  ) as m(course_id, old_title, new_title)
 where k.course_id = m.course_id
   and k.field = 'unified_title'
   and k.value = m.old_title
   and k.reviewer_email in ({who});
"""


def migration(changes, live):
    """(sql, rollback, receipt) for the rows of the plan that live in the table. `live` holds each row's title as read."""
    rows = sorted((c["id"], live[c["id"]], c["after"]) for c in changes if "live" in c["stores"])
    who = ", ".join(lit(m) for m in MACHINE)
    md5 = hashlib.md5("\n".join("\t".join(r) for r in rows).encode("utf-8")).hexdigest()
    fill = {"n": len(rows), "plan": PLAN, "md5": md5, "stem": STEM}

    def body(pairs):
        return UPDATE.format(rows=",\n".join("  (%s, %s, %s)" % tuple(lit(x) for x in p) for p in pairs), who=who)
    sql = (HEADER.format(title_line='"Fix a wrong rule at its source" (CLAUDE.md): the merges of June 2026 took the longest title.', **fill)
           + "-- ROLLBACK: %s_rollback.sql\n" % STEM + body(rows))
    back = (HEADER.format(title_line="THE ROLLBACK of %s.sql: each row goes back to the title it had." % STEM, **fill)
            + body([(i, new, old) for i, old, new in rows]))
    receipt = {
        "_what": "Receipt for %s.sql: %d common courses take the title most of their courses use." % (STEM, len(rows)),
        "migration": STEM + ".sql", "rollback": STEM + "_rollback.sql", "filer": "kb/_mid_titles.py", "plan": PLAN,
        "table": "public.kb_curation", "field": "unified_title", "reviewers_whose_rows_change": list(MACHINE),
        "decided_at": DAY, "rows": len(rows), "rows_md5": md5,
        "before_and_after": [{"course": i, "before": old, "after": new} for i, old, new in rows],
        "done_when": {"sql": "select count(*) from public.kb_curation k join (values ...) as m(course_id, new_title) on "
                             "k.course_id = m.course_id and k.value = m.new_title where k.field = 'unified_title'",
                      "expect": len(rows)},
        "applied": None}
    text = json.dumps({k: v for k, v in receipt.items() if k != "before_and_after"}, ensure_ascii=False, indent=2)
    listed = ",\n".join("    " + json.dumps(r, ensure_ascii=False) for r in receipt["before_and_after"])
    return sql, back, text[:-2] + ',\n  "before_and_after": [\n%s\n  ]\n}\n' % listed


def problems(p, settled, sql, back, receipt, said=None):
    """What is wrong between the committed plan and the files written from it (tests/mid_titles_test.py). [] when nothing is."""
    bad = []
    for c in p["changes"]:
        if not ct.is_m_id(c["id"]):
            bad.append("%s is a C-ID or a common course number" % c["id"])
        if c["id"] in settled:
            bad.append("%s: a person or a reviewed pass saved its title" % c["id"])
        if c["id"].startswith("FIRE "):
            bad.append("%s is a fire title, which stays" % c["id"])
        if said is not None and (c["id"] in said[1] or said[0].get(c["id"]) != c["after"]):
            bad.append("%s: Sam has not said yes to this title" % c["id"])
        if c["confidence"] < ct.BAR or not c["stores"] or c["before"] == c["after"]:
            bad.append("%s should not be in the plan" % c["id"])
    listed = {c["id"]: c for c in p["changes"] if "live" in c["stores"]}
    rows = {r["course"]: r for r in receipt["before_and_after"]}
    if set(rows) != set(listed) or receipt["rows"] != len(listed):
        bad.append("the receipt and the plan list different rows")
    for i, r in rows.items():
        there = "(%s, %s, %s)" % (lit(i), lit(r["before"]), lit(r["after"]))
        undo = "(%s, %s, %s)" % (lit(i), lit(r["after"]), lit(r["before"]))
        if sql.count(there) != 1 or back.count(undo) != 1 or r["after"] != listed.get(i, {}).get("after"):
            bad.append("%s: the migration, its rollback and the plan disagree" % i)
    for name, text in (("migration", sql), ("rollback", back)):
        if text.count("\n  ('") != len(rows) or "-- declared-rows: public.kb_curation %d\n" % len(rows) not in text:
            bad.append("the %s does not list the %d rows it declares" % (name, len(rows)))
        if "\n   and k.value = m.old_title\n   and k.reviewer_email in (%s);\n" % ", ".join(lit(m) for m in MACHINE) not in text:
            bad.append("the %s would write over a title someone saved" % name)
    return bad


# ---- the self-recall test --------------------------------------------------------------------------------------------
def recall(s, texts):
    """The rule on the cards whose title someone saved, as if nobody had. Right is the same words as the saved title.

    The page offered the longest title when most of these were saved, so many saves only confirm it: `typed_another_title`
    counts the cards where the person wrote something else. `from_the_longest_title` runs the whole rule on what the June
    merges had written: what it would change, and whether the person's title is what came out."""
    out, misses = {}, []
    for who in ("person", "reviewed pass"):
        n = Counter()
        for i, by in sorted(s["settled"].items()):
            card, courses = s["rows"].get(i), [m for m in s["members"].get(i, []) if ct.title_key(m.get("t") or "")]
            if not card or not courses or not ct.is_m_id(i) or (by == "person") != (who == "person"):
                continue
            saved = s["live"].get(i, card["title"])
            longest = ct.tidy(max((m["t"] for m in courses), key=len))
            j = judged({"title": longest}, courses, texts)
            right, old_right = ct.words(j["to"]) == ct.words(saved), ct.words(longest) == ct.words(saved)
            n["cards"] += 1
            n["most_common", right] += 1
            n["longest", old_right] += 1
            n["typed", right] += not old_right
            n["change", right] += j["decision"] == "change"
            n["change_kept"] += j["decision"] == "change" and old_right
            n["no_change"] += j["decision"] != "change"
            if not right:
                misses.append({"id": i, "saved_by": by, "saved": saved, "most_common": j["to"],
                               "courses_with_it": j["courses_with_title"], "courses": j["courses"]})
        out[who] = {"cards": n["cards"],
                    "the_most_common_title": {"right": n["most_common", True], "wrong": n["most_common", False]},
                    "the_longest_title": {"right": n["longest", True], "wrong": n["longest", False]},
                    "typed_another_title": {"right": n["typed", True], "wrong": n["typed", False]},
                    "from_the_longest_title": {"changes_right": n["change", True], "changes_wrong": n["change", False],
                                               "of_those_wrong_the_person_kept_the_longest": n["change_kept"],
                                               "leaves_alone": n["no_change"]}}
    return out, misses


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    for flag in ("--apply", "--check", "--recall"):
        ap.add_argument(flag, action="store_true")
    a = ap.parse_args(argv)
    if a.recall:
        counts, misses = recall(state(), _texts())
        print("\n".join(json.dumps(m, ensure_ascii=False) for m in misses))
        print(json.dumps(counts, indent=1))
        return 0
    if a.check:
        p, settled = json.loads(read(PLAN)), json.loads(read(SETTLED))["settled"]
        bad = problems(p, settled, read(STEM + ".sql"), read(STEM + "_rollback.sql"), json.loads(read(STEM + "_receipt.json")),
                       answers(read(ANSWERS)))
        courses = json.loads(read(CATALOG))["courses"]
        bad += ["%s: the catalog reads %s" % (c["id"], courses[c["id"]]["common_title"]) for c in p["changes"]
                if "catalog" in c["stores"] and courses[c["id"]]["common_title"] != c["after"]]
        print("\n".join(bad) or "the plan, the migration, its rollback, its receipt and the catalog agree: %d changes" % len(p["changes"]))
        return 1 if bad else 0
    if a.apply:
        if not os.path.exists(os.path.join(ROOT, ANSWERS)):
            raise SystemExit("no title moves without Sam's yes: %s does not exist" % ANSWERS)
        p, live = json.loads(read(PLAN)), {k: v.get("unified_title") for k, v in json.loads(read(OVERLAY))["curations"].items()}
        write(CATALOG, catalog_text(read(CATALOG), p["changes"]))
        for end, text in zip((".sql", "_rollback.sql", "_receipt.json"), migration(p["changes"], live)):
            write(STEM + end, text)
        print("%d titles in the catalog; %d rows in %s.sql, which nothing has applied"
              % (sum("catalog" in c["stores"] for c in p["changes"]), sum("live" in c["stores"] for c in p["changes"]), STEM))
        return 0
    s, texts = state(), _texts()
    p = plan(s, texts)
    print(json.dumps(p["counts"], ensure_ascii=False, indent=1))
    if os.path.exists(os.path.join(ROOT, STEM + ".sql")):
        print("the plan of %s is carried out already, so it stays as it is: set DAY for another round" % DAY)
        return 0
    write(PLAN, plan_text(p, s, recall(s, texts)[0]))
    print("%s written; no title moved" % PLAN)
    return 0


if __name__ == "__main__":
    sys.exit(main())
