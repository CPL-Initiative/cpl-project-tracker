#!/usr/bin/env python3
"""Move the courses that sit on the wrong common course card (M-ID) to the home approved for each: one file, one undo.

The title passes of June 2026 joined cards on their titles, and some cards came out holding two different courses. Those cards were
read course by course, and the list is approved in session by number (from December 28, 2026). This script turns each yes into
rows, so a later yes only adds rows. It writes files; it reads no database and applies nothing.

  python3 kb/_two_course_moves.py --plan --answers ANSWERS.json --list LIST.json
                                            copy the approved numbers in, plan every course, write the SQL, its undo, its receipt
  python3 kb/_two_course_moves.py --plan [--live READ.json]
                                            plan again from the numbers already here: after a sync, or with the live read
  python3 kb/_two_course_moves.py --dry-run [--tmp DIR]
                                            the same plan, printed; with DIR, build the course pages before and after in it, on a
                                            copy, and compare every course's card (about two minutes; writes dry_run.json only)
  python3 kb/_two_course_moves.py --select  the one read of the live rows to run before the apply (its answer is --live's READ)
  python3 kb/_two_course_moves.py --check   fail when a committed file differs from what its plan says

A yes that comes after a file is applied takes a file of its own: add --day 2027-01-05 to the first command.

HOW A MOVE IS STORED: a `merge_into` row of public.kb_curation, the row a person's Move writes. No id changes, nothing is minted
and nothing is retired, so Rule 7's re-mint never starts, and one file undoes it all.
  repoint  an earlier card was merged into the card, and every course it brings goes to one home: its own row names the home. Its
           courses, its credit recommendations and its title go together, and nothing of it stays behind on the old card. The same
           for a course an earlier pass moved by a row of its own.
  release  an approved new card is one that exists already, folded away in June: its merge row is removed and it stands again.
  return   a course that a row of its own took from the one card made for it: that row is removed, and it is back on its card.
  fold     every course leaves a card, and the card's own all go to one home: the card folds into that home, so no empty card stays
           on the page. It is the merge row again; the id is not retired, and removing the row brings the card back.
  course   any other course: a new row keyed by its control number (CN:<control number>) names the home.
  join     the one-college card an approved new card is shared with.
  title    the approved title of a new card, where its own reads otherwise.
"A standalone course" is one card too: a noncredit version or a second listing of the same course stands on it with the first.

WHAT NEVER MOVES (each course left out is printed with its reason, and kept in the plan)
  * a course that carries a C-ID or a common course number, in the state course list or in C-ID's own list
  * a course a person placed: a merge a person saved, or "this course belongs here". It is listed as a clash
  * a course that is not on the card the list names, or whose control number names two courses
  * a course whose home needs a new id: a mint is the re-mint playbook's (docs/coursecontrolnumber_remint.md)
Units and TOP codes are not read at all: neither decides which course this is.
"""
import argparse
import hashlib
import json
import os
import re
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import alias_chain  # noqa: E402
import cid_pattern_folds  # noqa: E402
import common_title  # noqa: E402
import honors_of  # noqa: E402

DAY = "2026-12-28"
OUT = "kb/two_course_moves_out"
COHORT = "two-course-moves-s880@bot"
OVERLAY = "kb/coci_curation.json"
SHARED = ("a card of its own", "a new card, shared with a course that is alone on its card")
NEW = SHARED + ("standalone course",)          # one card for every course of the number; a later number joins a SHARED one by its title
EACH = "standalone courses, one card each"
MINT = "its home needs a new id, which is minted under docs/coursecontrolnumber_remint.md"
KINDS = ("repoint", "release", "return", "fold", "course", "join", "title")


def names(day):
    out, stem = "%s/%s" % (OUT, day), "kb/migrations/%s_s880_two_course_moves" % day
    return {"approved": out + "/approved.json", "plan": out + "/plan.json", "dry_run": out + "/dry_run.json",
            "sql": stem + ".sql", "rollback": stem + "_rollback.sql", "receipt": stem + "_receipt.json"}


def days():
    """Every day that has a file, oldest first."""
    path = os.path.join(ROOT, OUT)
    return sorted(d for d in (os.listdir(path) if os.path.isdir(path) else ())
                  if os.path.exists(os.path.join(ROOT, names(d)["plan"])))


def read(rel):
    with open(os.path.join(ROOT, rel), encoding="utf-8") as f:
        return f.read()


def write(rel, text):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def lined(head, **lists):
    """JSON text with each row of a list on a line of its own, so a diff shows the rows that changed."""
    out = json.dumps(head, ensure_ascii=False, indent=1)[:-2]
    for name, rows in lists.items():
        out += ',\n "%s": [\n%s\n ]' % (name, ",\n".join("  " + json.dumps(r, ensure_ascii=False) for r in rows))
    return out + "\n}\n"


def number(cn):
    return " ".join(str(cn or "").split()).upper()


def is_bot(account):
    return str(account or "").strip().lower().endswith("@bot")


# ---- the approved numbers --------------------------------------------------------------------------------------------
def approve(answers, listed, settled=None):
    """The approved part of the list, copied, never typed.

    A number no answer names is not here, and neither is one an earlier file holds (`settled`, {number: day}). A course an answer
    keeps back (`without`) is dropped with the answer's words, one it asks for by control number (`with`) must be there, and a
    number the list does not hold stops the run."""
    by, asked, back, out = {r["number"]: r for r in listed}, {}, [], []
    for a in answers["answers"]:
        for n in list(range(a["from"], a["to"] + 1)) + list(a.get("also") or []):
            asked.setdefault(n, a)
    unknown = sorted(set(asked) - set(by))
    if unknown:
        raise SystemExit("approved numbers the list does not hold: %s" % unknown)
    for n, a in sorted(asked.items()):
        if n in (settled or {}):
            continue
        r, said, courses, dropped = by[n], " ".join((a.get("without") or {}).get(str(n)) or []), [], []
        for c in r["courses"]:
            keeps = said and c["course"] in said and c["college"].split()[0] in said
            (dropped if keeps else courses).append({"control_number": number(c["control_number"]), "college": c["college"],
                                                    "course": c["course"], "title": c["title"]})
        short_of = set((a.get("with") or {}).get(str(n)) or []) - {c["control_number"] for c in courses}
        if short_of:
            raise SystemExit("number %d: the answer names %s, which the list does not hold" % (n, sorted(short_of)))
        if said:
            back.append({"number": n, "card": r["card"], "words": said, "still_on_the_list": [c["control_number"] for c in dropped]})
        home = {k: r["home"][k] for k in ("kind", "id", "title", "titles", "common_subject", "shared_with") if r["home"].get(k)}
        if home.get("shared_with"):
            home["shared_with"] = {k: home["shared_with"][k] for k in ("card", "control_number", "college", "course", "title")}
        out.append({"number": n, "card": r["card"], "card_title": r["card_title"], "home": home, "courses": courses})
    return {"_what": "The approved numbers of the list of cards that hold two different courses, copied from it by "
                     "kb/_two_course_moves.py: the card, the courses that leave it, and the home approved for them.",
            "answers": [{k: a[k] for k in ("batch", "from", "to", "also", "asked", "words", "typed") if a.get(k)}
                        for a in answers["answers"] if any(asked.get(r["number"]) is a for r in out)],
            "_rekeyed_through": alias_chain.ALIAS_MAPS[-1], "kept_back": back, "numbers": out}


def since(doc):
    """The re-mints applied since this file's ids were copied; an id follows these alone (kb/alias_chain.py)."""
    return alias_chain.load_maps(alias_chain.pending_maps(None, baseline_through=doc["_rekeyed_through"])[0])


def today(doc):
    """The approved numbers on today's ids."""
    maps, out = since(doc), json.loads(json.dumps(doc))
    for r in out["numbers"]:
        for held, key in ((r, "card"), (r["home"], "id"), (r["home"].get("shared_with") or {}, "card")):
            if held.get(key):
                held[key] = alias_chain.resolve_id(held[key], maps)
    return out


# ---- where each course sits ------------------------------------------------------------------------------------------
class Cards:
    """Every course's own record, and the merge rows that carry it to the card the page shows it on."""

    def __init__(self, memberships, singletons, saved, titles):
        self.saved, self.titles = saved, titles
        self.records, self.own, self.under = defaultdict(set), defaultdict(list), defaultdict(set)
        for card, rows in memberships.items():
            for r in rows:
                self.own[card].append(number(r.get("control_number")))
        for card, r in singletons.items():
            self.own[card].append(number(r.get("control_number")))
        for card, held in self.own.items():
            for cn in held:
                self.records[cn].add(card)
        for key, row in saved.items():
            if row.get("merge_into") and not key.startswith("CN:"):
                self.under[row["merge_into"]].add(key)

    def into(self, key):
        return (self.saved.get(key) or {}).get("merge_into")

    def path(self, key):
        """The ids from this one to the card it ends on; a circle ends where it closes."""
        steps = [key]
        while self.into(steps[-1]) and self.into(steps[-1]) not in steps:
            steps.append(self.into(steps[-1]))
        return steps

    def way(self, cn, record):
        """How the course reaches its card: by the row of its own when it has one, else by its record."""
        mine = self.into("CN:" + cn)
        return ["CN:" + cn] + self.path(mine) if mine else self.path(record)

    def carried(self, record):
        """Every course that reaches the page through this record: its own, and those of the cards merged into it. A course with a
        row of its own goes its own way. One without a control number reads None: nothing can name it, so it is never "all"."""
        out, todo, seen = [], [record], set()
        while todo:
            r = todo.pop()
            if r not in seen:
                seen.add(r)
                out += [cn or None for cn in self.own.get(r, []) if not self.into("CN:" + cn)]
                todo += sorted(self.under.get(r, ()))
        return out

    def title(self, card):
        return (self.saved.get(card) or {}).get("unified_title") or self.titles.get(card) or ""

    def saver(self, key, field):
        """(who saved this row, when). The overlay keeps one name for all of a card's rows; the live read names each."""
        row = self.saved.get(key) or {}
        return (row.get("_by") or {}).get(field) or (row.get("reviewed_by"), row.get("reviewed_at"))

    def everywhere(self):
        """{(control number, record): the card it shows on}."""
        return {(cn, r): self.way(cn, r)[-1] for cn, held in self.records.items() if cn for r in held}

    def with_rows(self, rows):
        """The same cards after these rows."""
        saved = dict(self.saved)
        for r in rows:
            row = saved[r["course_id"]] = dict(saved.get(r["course_id"]) or {})
            row["_by"] = dict(row.get("_by") or {}, **{r["field"]: (COHORT, None)})
            if r["after"] is None:
                row.pop(r["field"], None)
            else:
                row[r["field"]] = r["after"]
        c = Cards({}, {}, saved, self.titles)
        c.own, c.records = self.own, self.records
        return c


def lay(live, saved):
    """The live read over the overlay's rows: what was saved since the sync, and what the overlay leaves out."""
    for key, field, value, by, at, checked in live["rows"]:
        row = saved[key] = dict(saved.get(key) or {})
        row[field] = value
        row["_by"] = dict(row.get("_by") or {}, **{field: ("person" if checked else by, at)})
    return saved


def sources(live=None):
    """Every input of the plan: the cards, what carries a C-ID, the control numbers that name two courses, the credit on file."""
    doc = json.loads(read(OVERLAY))
    if alias_chain.lagging(doc["curations"]):
        raise SystemExit("%s was synced before the newest re-mint, so its ids are the old ones: plan after the next sync" % OVERLAY)
    minted = json.loads(read("kb/coci_minted_courses.json"))["courses"]
    single = json.loads(read("kb/coci_minted_singletons.json"))["courses"]
    titles = {k: v.get("common_title") or "" for k, v in {**single, **minted}.items()}
    for d in json.loads(read("kb/reference/cid_descriptors.json"))["descriptors"]:
        titles.setdefault(" ".join(str(d.get("descriptor") or "").split()).upper(), d.get("title") or "")
    saved = lay(live, doc["curations"]) if live else doc["curations"]
    cards = Cards(json.loads(read("kb/coci_minted_memberships.json"))["memberships"], single, saved, titles)
    credit = defaultdict(list)
    for g in json.loads(read("kb/coci_articulations.json"))["articulations"]:
        credit[g["course_id"]].append(g)
    return {"cards": cards, "synced_at": doc["_synced_at"], "read_at": (live or {}).get("read_at"),
            "official": carries_an_official_number(), "credit": credit,
            "shared": {number(d["control_number"]) for d in
                       json.loads(read("kb/coci_duplicate_control_numbers.json"))["duplicates"]}}


def carries_an_official_number():
    """{control number: "FIRE 130 X, in C-ID's own list"} for every course that carries a C-ID or a common course number."""
    out, by_course = {}, defaultdict(set)
    for j in json.loads(read("kb/cid_articulation_joins.json"))["joins"]:
        out[number(j["control_number"])] = "%s, in C-ID's own list" % j["cid"]
    body = read("coci_lookup_data.js")
    states = json.loads(body[body.index("=", body.index("window.")) + 1:].strip().rstrip(";"))
    for r in states["rows"]:
        cn = number(r[1])
        by_course[cid_pattern_folds.course_key(states["colleges"][r[0]], "%s %s" % (r[2] or "", r[3] or ""))].add(cn)
        for value in (r[8], r[9]):
            if re.search(r"[A-Z]{2,5}[- ]+C?\d{2,4}", str(value or "").upper()):
                out[cn] = "%s, in the state course list" % value
    for a in json.loads(read("kb/reference/cid_articulations.json"))["articulations"]:
        for cn in by_course.get(cid_pattern_folds.course_key(a["college"], "%s %s" % (a["subject"], a["number"])), ()):
            out.setdefault(cn, "%s, in C-ID's own list" % a["cid"])
    return out


# ---- the plan --------------------------------------------------------------------------------------------------------
def is_official(card):
    return not common_title.is_m_id(card) and not card.startswith(("CN:", "UC-"))


def before(cards, key, field):
    value, (by, at) = (cards.saved.get(key) or {}).get(field), cards.saver(key, field)
    return {"value": value, "saved_by": by, "saved_at": at} if value else None


def clash(cards, cn, steps, home=None):
    """Why a person's save keeps this course where it is, or None. The live read carries the saves the overlay leaves out."""
    said = (cards.saved.get("CN:" + cn) or {}).get("mid_member_confirm")
    if said and said != home:
        return "a person said this course belongs on %s" % said
    for a, b in zip(steps, steps[1:]):
        if cards.into(a) == b and (not is_bot(cards.saver(a, "merge_into")[0]) or cards.saved[a].get("validated_by")):
            return "a person saved %s into %s" % (a, b)
    return None


def stays(c, r, src):
    """(why this course does not move, None), or (None, its record)."""
    cards, cn = src["cards"], c["control_number"]
    records = sorted(cards.records.get(cn, ()))
    here = [rec for rec in records if cards.way(cn, rec)[-1] == r["card"]]
    if src["official"].get(cn):
        return "it carries %s, and such a course never moves" % src["official"][cn], None
    if not records:
        return "no record holds this control number", None
    if not here:
        return "not on %s today: it is on %s" % (r["card"], ", ".join(cards.way(cn, rec)[-1] for rec in records)), None
    if len(records) > 1 or cn in src["shared"]:
        return "its control number names more than one course", None
    why = clash(cards, cn, cards.way(cn, here[0]), r["home"].get("id"))
    return (why, None) if why else (None, here[0])


def words(title):
    return set(re.findall(r"[a-z0-9]+", title.lower().replace("’", "'").replace("'s", "")))


def new_card(r, movers, cards, kept, away):
    """(the card an approved new title takes, how it was chosen), or (None, why not). It is one that exists: an earlier card, or the
    one-college card the list names beside it, that brings no course but the approved ones, and those that leave for another home in
    this same plan (`away`). Its subject comes first, then its title, then how many of the courses it holds. One an earlier plan
    chose (`kept`) stays while it still fits."""
    beside = r["home"].get("shared_with") or {}
    asked = {c for c, _rec in movers} | {number(beside.get("control_number"))}
    want, code, ranked = words(r["home"]["title"]), str(r["home"].get("common_subject") or "").split(" ")[0], []
    for card in sorted({rec for _c, rec in movers} | ({beside["card"]} if beside else set())):
        brings = cards.carried(card) + [cn for cn in cards.own.get(card, ()) if cn in asked and cards.into("CN:" + cn)]
        if card == r["card"] or not set(brings) & asked or None in brings or set(brings) - asked - set(away):
            continue
        near = len(want & words(cards.title(card))) / max(1, len(want | words(cards.title(card))))
        ranked.append((card != kept, bool(code) and card.split(" ")[0] != code, -round(near, 3), -len(set(brings) & asked),
                       not re.search(r"M\d{4}$", card), card))
    if not ranked:
        return None, MINT
    card, held = min(ranked)[-1], -min(ranked)[3]
    return card, "it exists, holds %d of the approved courses, and reads %s" % (held, cards.title(card))


def home_problem(home, r, cards):
    """Why this home cannot take a course today, or None."""
    if home == r["card"]:
        return "its home is the card it is on"
    if cards.path(home)[-1] != home:
        return "its home %s was itself merged into %s" % (home, cards.path(home)[-1])
    if home not in cards.titles:
        return "its home %s is not %s" % (home, "on the C-ID list" if is_official(home) else "a card today")
    return None


def plan(approved, src, chosen=None, made=None):
    """Every row the approved numbers need, and every course that stays, with its reason. Nothing is written here.

    `chosen` holds the new cards an earlier plan of these numbers settled ({number: id}), and `made` those of the earlier files
    ({title: id}), so a later number with the same new title joins the same card."""
    cards, left, moving, new, going, away = src["cards"], [], {}, [], {}, {}
    chosen, made = {str(k): v for k, v in (chosen or {}).items()}, {k.lower(): v for k, v in (made or {}).items()}
    asked_for = defaultdict(set)
    for r in approved["numbers"]:
        for c in r["courses"]:
            asked_for[c["control_number"]].add((r["number"], r["home"].get("id") or r["home"]["title"]))
    for r in approved["numbers"]:
        for c in r["courses"]:
            wanted = asked_for[c["control_number"]]
            why, rec = stays(c, r, src)
            if not why and len({h for _n, h in wanted}) > 1:
                why = "approved for two homes: numbers %s" % " and ".join(str(n) for n, _h in sorted(wanted))
            if not why and c["control_number"] in going:
                why = "the list names it twice, and it moves once"
            if why:
                left.append(dict(c, number=r["number"], card=r["card"], reason=why))
            else:
                going[c["control_number"]] = (r["number"], c, rec)
    movers = {r["number"]: [(c, rec) for n, c, rec in going.values() if n == r["number"]] for r in approved["numbers"]}
    trouble = {r["number"]: home_problem(r["home"]["id"], r, cards) for r in approved["numbers"] if r["home"]["kind"] not in NEW + (EACH,)}
    for n in (n for n, why in trouble.items() if not why):
        away.update({c["control_number"]: n for c, _rec in movers[n]})
    for r in approved["numbers"]:
        n, kind, title, mine = r["number"], r["home"]["kind"], r["home"].get("title") or "", movers[r["number"]]
        if kind in NEW and mine:
            card, how = made.get(title.lower()) if kind in SHARED else None, None
            if not card:
                card, how = new_card(r, [(c["control_number"], rec) for c, rec in mine], cards, chosen.get(str(n)), away)
                if card:
                    made.update({title.lower(): card} if kind in SHARED else {})
                    new.append({"number": n, "id": card, "title": title, "how": how, "beside": r["home"].get("shared_with")})
            homes = {c["control_number"]: (card, how) for c, _rec in mine}
        elif kind == EACH:
            homes = {}
            for c, rec in mine:
                cn = c["control_number"]
                alone = rec != r["card"] and cards.own.get(rec) == [cn] and cards.carried(rec) in ([cn], [])
                homes[cn] = (rec if alone else None, MINT)
                named = (r["home"].get("titles_by_course") or {}).get(cn)
                if alone:
                    new.append({"number": n, "id": rec, "title": named or cards.title(rec), "beside": None, "how": "it exists, for this one course"
                                + ("" if named else "; the list does not say which of its titles is this course's, so none is written")})
        else:
            homes = {c["control_number"]: (None if trouble[n] else r["home"]["id"], trouble[n]) for c, _rec in mine}
        for c, rec in mine:
            home, why = homes[c["control_number"]]
            if home:
                moving[c["control_number"]] = dict(c, number=n, card=r["card"], home=home, record=rec)
            else:
                left.append(dict(c, number=n, card=r["card"], reason=why))
    left.sort(key=lambda c: c["number"])
    p = {"rows": rows_for(moving, new, cards), "courses": list(moving.values()), "left_out": left, "new_cards": new}
    return finish(p, src, approved)


def rows_for(moving, new, cards):
    """The rows that carry these courses: one for a whole card where one will do, else one for each course.

    A new card stands again first, so nothing below is sent to a card that is still folded away under the card it leaves."""
    rows, open_ = {}, set(moving)

    def add(kind, key, field, after, courses, numbers=None):
        rows[(key, field)] = {"kind": kind, "course_id": key, "field": field, "before": before(cards, key, field), "after": after,
                              "numbers": sorted({c["number"] for c in courses}) or numbers, "courses": len(courses)}
        for c in courses:
            c["row"] = key
            open_.discard(c["control_number"])
    homes = {c["home"] for c in moving.values()}
    for cn in sorted(moving):
        if cards.into("CN:" + cn) and moving[cn]["record"] == moving[cn]["home"]:
            add("return", "CN:" + cn, "merge_into", None, [moving[cn]])
    for home in sorted(h for h in homes if cards.into(h)):
        add("release", home, "merge_into", None, [moving[x] for x in cards.carried(home) if x in moving and moving[x]["home"] == home],
            sorted({c["number"] for c in moving.values() if c["home"] == home}))
    now = cards.with_rows(rows.values())
    for cn in sorted(moving):
        if now.way(cn, moving[cn]["record"])[-1] == moving[cn]["home"]:       # it stands on its home by the release alone
            open_.discard(cn)
        elif now.into("CN:" + cn):
            add("repoint", "CN:" + cn, "merge_into", moving[cn]["home"], [moving[cn]])

    def all_for_one(brings):
        """The home every one of these courses goes to, or None when one stays, goes elsewhere or cannot be named."""
        to = {moving[x]["home"] if x in open_ else None for x in brings}
        return to.pop() if len(to) == 1 else None
    # The card nearest the top that brings only courses going to one home carries them all; else the one below it.
    for cn in sorted(moving):
        for key in reversed(now.path(moving[cn]["record"])[:-1]) if cn in open_ else ():
            brings = now.carried(key)
            if all_for_one(brings):
                add("repoint", key, "merge_into", moving[cn]["home"], [moving[x] for x in brings])
                break
    # A card every course leaves folds into the home its own courses go to, unless a person saved something on it.
    on = defaultdict(set)
    for (cn, _rec), card in cards.everywhere().items():
        on[card].add(cn)
    for card in sorted({c["card"] for c in moving.values()} - homes):
        own = [cn or None for cn in cards.own.get(card, []) if not cards.into("CN:" + cn)]
        row = cards.saved.get(card) or {}
        if (own and on[card] <= set(moving) and None not in cards.carried(card) and all_for_one(own) and not is_official(card)
                and not cards.into(card) and not row.get("validated_by") and (not row.get("reviewed_by") or is_bot(row["reviewed_by"]))):
            add("fold", card, "merge_into", moving[own[0]]["home"], [moving[x] for x in own])
    for cn in sorted(open_):
        add("course", "CN:" + cn, "merge_into", moving[cn]["home"], [moving[cn]])
    for n in new:
        if n.get("beside") and n["beside"]["card"] != n["id"]:
            add("join", n["beside"]["card"], "merge_into", n["id"], [], [n["number"]])
        if cards.title(n["id"]) != n["title"]:
            add("title", n["id"], "unified_title", n["title"], [], [n["number"]])
    return sorted(rows.values(), key=lambda r: (KINDS.index(r["kind"]), r["numbers"][0], r["course_id"]))


def finish(p, src, approved):
    """What the rows leave behind, read from the cards after them, and the proof that only the approved courses changed card."""
    cards = src["cards"]
    done = cards.with_rows(p["rows"])
    was, now = cards.everywhere(), done.everywhere()
    changed = {k: (was[k], now[k]) for k in was if was[k] != now[k]}
    joined = {number(n["beside"]["control_number"]): n["id"] for n in p["new_cards"] if n.get("beside")}
    want = {c["control_number"]: (c["card"], c["home"]) for c in p["courses"]}
    p["wrong"] = sorted("%s would go from %s to %s, which nobody approved" % (cn, a, b) for (cn, _r), (a, b) in changed.items()
                        if want.get(cn) != (a, b) and joined.get(cn) != b)
    p["wrong"] += sorted("%s would stay on %s" % (cn, a) for cn, (a, _b) in want.items() if not any(k[0] == cn for k in changed))
    p["wrong"] += ["a person saved the %s of %s, and the plan would write over it" % (r["field"], r["course_id"])
                   for r in p["rows"] if r["before"] and not is_bot(r["before"]["saved_by"])]
    p["wrong"] += sorted("%s and %s are kept apart (%s), and the row of %s joins them" % (a, b, key, r["course_id"])
                         for key, row in cards.saved.items() if row.get("merge_dismissed")
                         for r in p["rows"] if r["field"] == "merge_into" and r["after"]
                         for a, b in [(r["course_id"], r["after"])] if {a, b} <= set(row["merge_dismissed"].split("|")))
    pairs = honors_of.honors_map(cards.saved, live=set(cards.titles)) if any(v.get("honors_of") for v in cards.saved.values()) else {}
    if pairs:
        held = [honors_of.hold_merges({k: v["merge_into"] for k, v in s.saved.items() if v.get("merge_into")}, pairs)[1]
                for s in (cards, done)]
        p["wrong"] += ["%s would join an Honors course and its base" % h["merge_source"] for h in held[1] if h not in held[0]]
    there, after = Counter(was.values()), Counter(now.values())
    gave, whole = sorted({c["card"] for c in p["courses"]}), {r["course_id"] for r in p["rows"] if r["kind"] == "fold"}
    p["cards_folded"] = [{"card": r["course_id"], "title": cards.title(r["course_id"]), "into": r["after"]}
                         for r in p["rows"] if r["kind"] == "fold"]
    p["cards_left_empty"] = [{"card": c, "title": cards.title(c), "courses_before": there[c]} for c in gave
                             if not after[c] and c not in whole]
    p["cards_that_keep_none_of_their_own"] = [
        {"card": c, "title": cards.title(c), "courses_left": after[c]} for c in gave
        if after[c] and cards.own.get(c) and not any(now.get((cn, c)) == c for cn in cards.own[c])]
    p["credit_left_on_the_old_card"] = [
        {"card": c["record"], "exhibit": g["exhibit_id"], "credential": g.get("unified_title"), "college": c["college"],
         "course": c["course"], "home": c["home"]}
        for c in p["courses"] if c["row"] == "CN:" + c["control_number"] and c["record"] != c["home"]
        for g in src["credit"].get(c["record"], ())
        if cid_pattern_folds.norm_college(c["college"]) in {cid_pattern_folds.norm_college(x) for x in g["earned_by_colleges"]}]
    p["kept_back"] = approved.get("kept_back") or []
    p["counts"] = {
        "numbers": len(approved["numbers"]), "courses_approved": sum(len(r["courses"]) for r in approved["numbers"]),
        "courses_moving": len(p["courses"]), "courses_left_out": len(p["left_out"]), "cards_that_give": len(gave),
        "homes": len({c["home"] for c in p["courses"]}), "rows": len(p["rows"]),
        "rows_by_kind": {k: n for k in KINDS for n in [sum(r["kind"] == k for r in p["rows"])] if n},
        "new_cards": len(p["new_cards"]), "ids_minted": 0, "ids_retired": 0}
    return p


# ---- the files -------------------------------------------------------------------------------------------------------
WHAT = ("Where each approved course goes, and the rows that carry it there (kb/_two_course_moves.py). Each row names what the live "
        "row read before, who saved it (a bot cohort, never a person) and what it reads after; `courses` names the card, the home "
        "and the row of each course. Nothing here is applied: the SQL beside the receipt is, once its pull request names it.")
AFTER = (
    ("the course pages, the overlay, the exhibits side by side, CPL Pathways, SkyView's credit layers, the course flags and counts",
     "nothing to run: the next daily build reads the rows (daily-dashboard.yml; dispatch it to see them the same day)"),
    ("SkyView's map: a card that stands again has no point on it, and a folded one still has",
     "python3 kb/_skyview_place_new_ids.py --write, after that build: it moves no other point"),
    ("the C-ID pattern folds: a course on that list that now sits on its C-ID has landed",
     "python3 kb/_build_cid_pattern_folds.py --refresh, after that build"),
    ("the program pages' credit facts, which read each course's card",
     "python3 kb/_build_roep_display.py, after that build, then the display job of program-requirements-college.yml"),
    ("titles: a card whose title only the courses that left use (the `titles` of dry_run.json)",
     "python3 kb/_mid_titles.py, with a new DAY and its saved titles read again, after that build"),
    ("descriptions: a card that keeps the catalog text of a course that left (the `descriptions` of dry_run.json)",
     "python3 kb/_card_descriptions.py --refill \"THE CARDS\" --apply, after that build"),
    ("credit recommendations filed on a card whose course left by a row of its own (`credit_left_on_the_old_card` of the plan)",
     "no command: a course's own Move never carries its credit, so a person changes the card each record names in "
     "kb/coci_articulations.json, then python3 kb/_identities_rebuild.py --apply"),
    ("a card that reads Verified today and takes its first merged course (the `verified_marks_that_go` of dry_run.json)",
     "a person's Verify on the card: a merged card reads Verified only after someone looks at it"))
# Found after a day's receipt was applied, which stays as it was written: a later day's receipt names it.
SINCE = {"2026-12-29": (
    ("drafted descriptions: a draft written from courses that left, on the card they left and on the one they joined; the page shows a draft first",
     "python3 kb/draft_descriptions.py stale, after that build; then its `pages`, `check` and `store` with the word stale"),)}


def plan_text(p, src):
    keys = ("counts", "new_cards", "cards_folded", "cards_left_empty", "cards_that_keep_none_of_their_own",
            "credit_left_on_the_old_card", "kept_back", "left_out")
    head = {"_what": WHAT, "_read": {OVERLAY + " synced": src["synced_at"], "live rows read": src["read_at"]}}
    return lined(dict(head, **{k: p[k] for k in keys}), rows=p["rows"], courses=p["courses"])


def lit(value):
    return "null" if value is None else "'" + str(value).replace("'", "''") + "'"


def spans(numbers):
    """1 to 90 and 564."""
    out = []
    for n in sorted(numbers):
        if out and out[-1][1] == n - 1:
            out[-1][1] = n
        else:
            out.append([n, n])
    parts = ["%d" % a if a == b else "%d to %d" % (a, b) for a, b in out]
    return parts[0] if len(parts) == 1 else ", ".join(parts[:-1]) + " and " + parts[-1]


ROWS = """
create temp table two_course_rows (course_id text, field text, old_value text, saved_by text, saved_at timestamptz, new_value text)
  on commit drop;
insert into two_course_rows values
{rows};
"""
AS_READ = """k.course_id = r.course_id and k.field = r.field and k.value = r.old_value
   and k.reviewer_email = r.saved_by and k.reviewed_at = r.saved_at and k.validated_at is null and k.validated_by is null"""
FORWARD = ROWS + """
create temp table two_course_homes (course_id text, home text) on commit drop;
insert into two_course_homes values
{homes};

do $guard$
declare bad text;
begin
  select string_agg(r.course_id || ' ' || r.field, ', ' order by r.course_id) into bad
    from two_course_rows r left join public.kb_curation k on k.course_id = r.course_id and k.field = r.field
   where case when r.old_value is null then k.course_id is not null
              else (k.value, k.reviewer_email, k.reviewed_at) is distinct from (r.old_value, r.saved_by, r.saved_at)
                   or k.validated_at is not null or k.validated_by is not null end;
  if bad is not null then
    raise exception 'refused by the guard: a row is not as it was read: %', bad;
  end if;
  select string_agg(k.course_id || ' ' || k.field, ', ' order by k.course_id) into bad
    from public.kb_curation k join two_course_homes h on h.course_id = k.course_id
   where (k.field = 'merge_into' and not exists (select 1 from two_course_rows r where r.course_id = k.course_id))
      or (k.field = 'mid_member_confirm' and k.reviewer_email not like '%@bot' and k.value is distinct from h.home);
  if bad is not null then
    raise exception 'refused by the guard: a course was placed since: %', bad;
  end if;
  select string_agg(distinct k.course_id, ', ') into bad
    from public.kb_curation k join two_course_homes h on h.home = k.course_id
   where k.field = 'merge_into'
     and not exists (select 1 from two_course_rows r where r.course_id = k.course_id and r.new_value is null);
  if bad is not null then
    raise exception 'refused by the guard: a home was merged into another card since: %', bad;
  end if;
  select string_agg(distinct k.course_id, ', ') into bad
    from public.kb_curation k join two_course_rows r on string_to_array(k.value, '|') @> array[r.course_id, r.new_value]
   where k.field = 'merge_dismissed' and k.reviewer_email not like '%@bot';
  if bad is not null then
    raise exception 'refused by the guard: a person keeps two of these cards apart: %', bad;
  end if;
end $guard$;

update public.kb_curation k
   set value = r.new_value, reviewer_email = {cohort}, reviewed_at = now()
  from two_course_rows r
 where r.new_value is not null and """ + AS_READ + """;

delete from public.kb_curation k
 using two_course_rows r
 where r.new_value is null and """ + AS_READ + """;

insert into public.kb_curation (course_id, field, value, reviewer_email)
select r.course_id, r.field, r.new_value, {cohort}
  from two_course_rows r
 where r.old_value is null
on conflict do nothing;
"""
OURS = "k.course_id = r.course_id and k.field = r.field and k.value = r.new_value and k.reviewer_email = {cohort}"
BACK = ROWS + """
update public.kb_curation k
   set value = r.old_value, reviewer_email = r.saved_by, reviewed_at = r.saved_at
  from two_course_rows r
 where r.old_value is not null and """ + OURS + """;

delete from public.kb_curation k
 using two_course_rows r
 where r.old_value is null and """ + OURS + """;

insert into public.kb_curation (course_id, field, value, reviewer_email, reviewed_at)
select r.course_id, r.field, r.old_value, r.saved_by, r.saved_at
  from two_course_rows r
 where r.new_value is null
on conflict do nothing;
"""
SAID = {"repoint": "%d change: a card or a course that an automatic pass folded into the wrong card names its own home, and brings its courses",
        "release": "%d go: a card folded away in June stands again, as an approved new card",
        "return": "%d go: a course that a row of its own took from its card is back on it",
        "fold": "%d are new, on a card every course leaves: it folds into the home its own courses go to",
        "course": "%d are new, one for a course that leaves by itself",
        "join": "%d are new, for a one-college card that joins an approved new card",
        "title": "%d are new titles of approved new cards"}


def migration(p, approved, day):
    """(sql, rollback, receipt) for this plan: the same rows in each, and the same count declared in both files."""
    f, rows = names(day), p["rows"]
    was = [r["before"] or {} for r in rows]
    values = ",\n".join("  (%s)" % ", ".join(lit(x) for x in (r["course_id"], r["field"], b.get("value"), b.get("saved_by"),
                                                             b.get("saved_at"), r["after"])) for r, b in zip(rows, was))
    homes = ",\n".join("  (%s, %s)" % (lit("CN:" + c["control_number"]), lit(c["home"])) for c in p["courses"])
    md5 = hashlib.md5(values.encode("utf-8")).hexdigest()
    numbers = spans(r["number"] for r in approved["numbers"])
    said = "; ".join('"%s" (numbers %s)' % (a["words"], spans(list(range(a["from"], a["to"] + 1)) + list(a.get("also") or [])))
                     for a in approved["answers"])
    head = "-- declared-rows: public.kb_curation %d\n" % len(rows)
    tail = ("-- Merging this file applies nothing: a later one-line pull request names it in kb/migrations/.apply (supabase-migrate.yml).\n"
            "-- Privacy (Rule 10 a3): course and card numbers and course titles; no student or staff detail.\n"
            "-- RECEIPT: %s\n" % f["receipt"])
    sql = (head + "-- %d courses leave a card that holds two different courses for the home approved for each: numbers %s.\n"
           % (len(p["courses"]), numbers)
           + "-- Approved in session, word for word: %s.\n" % said
           + "-- Written by kb/_two_course_moves.py from %s; rows md5 %s.\n" % (f["plan"], md5)
           + "-- The rows:\n" + "".join("--   %s.\n" % (SAID[k] % n) for k, n in p["counts"]["rows_by_kind"].items())
           + "-- The guard refuses the whole file, naming the rows, when one is not as it was read, when a course was placed or a home\n"
             "-- merged since, or when a person keeps two of the cards apart. Each statement tests its row again, and the exact count\n"
             "-- rolls the file back when one is missed. Every row changed or removed was a bot's. No id is minted or retired.\n"
           + tail + "-- ROLLBACK: %s\n" % f["rollback"]
           + FORWARD.format(rows=values, homes=homes, cohort=lit(COHORT)))
    back = (head + "-- THE ROLLBACK of %s: each row goes back to what it read, with who saved it and when.\n" % f["sql"]
            + "-- Read live first (docs/reference/data_write_rollback.md) and set the count above to the rows this will touch: a row a\n"
              "-- person saved since is theirs, stays, and leaves the count short.\n" + tail
            + BACK.format(rows=values, cohort=lit(COHORT)))
    freed = [r["course_id"] for r in rows if r["after"] is None]
    receipt = {
        "_what": "Receipt for %s: %d courses leave a card that holds two different courses for the home approved for each."
                 % (f["sql"], len(p["courses"])),
        "migration": f["sql"], "rollback": f["rollback"], "filer": "kb/_two_course_moves.py", "plan": f["plan"],
        "approved": f["approved"], "table": "public.kb_curation", "fields": sorted({r["field"] for r in rows}),
        "cohort_reviewer_email": [COHORT], "decided_at": sorted({a["typed"][:10] for a in approved["answers"]}),
        "answers": approved["answers"], "counts": p["counts"], "rows": len(rows), "rows_md5": md5,
        "kept_back": p["kept_back"], "left_out": p["left_out"], "new_cards": p["new_cards"], "cards_folded": p["cards_folded"],
        "before_the_apply": ["python3 kb/_two_course_moves.py --select, run on the live table; save its one JSON value",
                             "python3 kb/_two_course_moves.py --plan --live THAT.json; commit what changed",
                             "python3 kb/_two_course_moves.py --dry-run --tmp DIR"],
        "done_when": {"sql": "select jsonb_build_object('ours', (select count(*) from public.kb_curation where reviewer_email = %s), "
                             "'still_folded_away', (select count(*) from public.kb_curation where field = 'merge_into' and course_id "
                             "in (%s)))" % (lit(COHORT), ", ".join(map(lit, freed)) or "null"),
                      "expect": {"ours": len(rows) - len(freed), "still_folded_away": 0}},
        "goes_stale": [{"what": a, "rebuild": b} for a, b in AFTER + tuple(x for d in sorted(SINCE) if d <= day for x in SINCE[d])],
        "applied": None}
    pairs = [{"row": r["course_id"], "field": r["field"], "before": r["before"], "after": r["after"]} for r in rows]
    return sql, back, lined(receipt, before_and_after=pairs)


def problems(approved, p, sql, back, receipt, dry=None):
    """What is wrong between a committed plan and the files written from it (tests/two_course_moves_test.py). [] when nothing is.

    It reads the committed files alone, never one the daily build writes, so it cannot go red by itself overnight."""
    bad, asked = [], {}
    for r in approved["numbers"]:
        for c in r["courses"]:
            asked[c["control_number"]] = r["number"]
    moving = Counter(c["control_number"] for c in p["courses"])
    left = {c["control_number"] for c in p["left_out"]}
    bad += ["%s is moved twice" % cn for cn, n in moving.items() if n > 1]
    bad += ["%s moves, and no answer approves it" % cn for cn in moving if cn not in asked]
    bad += ["%s is approved, and neither moves nor has a reason to stay" % cn for cn in asked if cn not in moving and cn not in left]
    bad += ["%s both moves and stays" % cn for cn in moving if cn in left]
    carried = {r["course_id"]: r for r in p["rows"] if r["field"] == "merge_into"}
    for c in p["courses"]:
        row = carried.get(c["row"])
        if not row or (row["after"] or (c["record"] if c["row"].startswith("CN:") else c["row"])) != c["home"]:
            bad.append("%s: no row takes it to %s" % (c["control_number"], c["home"]))
    keys = Counter((r["course_id"], r["field"]) for r in p["rows"])
    bad += ["%s %s is written twice" % k for k, n in keys.items() if n > 1]
    for r in p["rows"]:
        if r["before"] and not is_bot(r["before"]["saved_by"]):
            bad.append("%s: the row was saved by a person" % r["course_id"])
        if (r["before"] or {}).get("value") == r["after"]:
            bad.append("%s: the row would not change" % r["course_id"])
        if is_official(r["course_id"]) and not r["course_id"].startswith("CN:"):
            bad.append("%s is a C-ID or a common course number" % r["course_id"])
    want = migration(p, approved, re.search(r"\d{4}-\d\d-\d\d", receipt["migration"]).group(0))
    for name, text, now in (("migration", sql, want[0]), ("rollback", back, want[1])):
        if text != now:
            bad.append("the %s is not the one this plan writes: run --plan again" % name)
    if {k: v for k, v in receipt.items() if k != "applied"} != {k: v for k, v in json.loads(want[2]).items() if k != "applied"}:
        bad.append("the receipt is not the one this plan writes: run --plan again")
    if dry and dry["rows_md5"] != receipt["rows_md5"]:
        bad.append("the pages were rehearsed with other rows: run --dry-run --tmp again")
    return bad


def on_file(day):
    """The committed files of one day, in the order problems() takes them."""
    f = names(day)
    dry = json.loads(read(f["dry_run"])) if os.path.exists(os.path.join(ROOT, f["dry_run"])) else None
    return json.loads(read(f["approved"])), json.loads(read(f["plan"])), read(f["sql"]), read(f["rollback"]), json.loads(read(f["receipt"])), dry


# ---- the live read ---------------------------------------------------------------------------------------------------
def asked(p):
    """(the cards, the courses' shared beginning, the rest of each course) the live read asks about: one string each, so it copies short."""
    cards = sorted({r["before"]["value"] for r in p.get("rows", []) if r["before"] and r["field"] == "merge_into"})
    courses = sorted("CN:" + c["control_number"] for c in p.get("courses", []) + p.get("left_out", []))
    start = os.path.commonprefix(courses)
    return ",".join(cards), start, ",".join(c[len(start):] for c in courses)


def select(p, synced_at):
    """One SELECT that returns one JSON value: all the overlay cannot show, and all the guard would refuse. The hour covers a save made
    while the overlay was being read. A person's address reads 'person'. It holds no word that scripts/supabase_sql_guard.py takes for a write."""
    cards, start, courses = asked(p)
    june = " and ".join("not (reviewer_email = %s and reviewed_at = %s)" % (lit(a), lit(b)) for a, b in sorted(
        {(r["before"]["saved_by"], r["before"]["saved_at"]) for r in p["rows"] if r["before"]})) or "true"
    return ("with asked as (select %(cards)s::text as cards,\n"
            " %(courses)s::text as courses)\n"
            "select jsonb_build_object('read_at', now(), 'courses_asked', md5(courses),\n"
            " 'merges_into', (select jsonb_object_agg(card, n) from (select card, count(k.course_id) as n\n"
            "   from unnest(string_to_array(cards, ',')) as card left join public.kb_curation k on k.field = 'merge_into' and k.value = card\n"
            "   group by card) as each_card),\n"
            " 'rows', (select coalesce(jsonb_agg(jsonb_build_array(course_id, field, value, case when reviewer_email like '%%@bot'\n"
            "   then reviewer_email else 'person' end, reviewed_at, validated_at is not null or validated_by is not null)\n"
            "   order by course_id, field), '[]'::jsonb)\n"
            "   from public.kb_curation\n"
            "  where (field in ('merge_into', 'unified_title', 'merge_dismissed', 'honors_of')\n"
            "         and reviewed_at > %(synced)s::timestamptz - interval '1 hour')\n"
            "     or (field = 'merge_into' and value = any(string_to_array(cards, ','))\n"
            "         and (validated_at is not null or validated_by is not null or (%(june)s)))\n"
            "     or (field = 'mid_member_confirm' and reviewer_email not like '%%@bot'\n"
            "         and course_id = any(array(select %(start)s || c from unnest(string_to_array(courses, ',')) as c)))))\n"
            "from asked;\n" % {"cards": lit(cards), "courses": lit(courses), "start": lit(start), "june": june, "synced": lit(synced_at)})


def answer(path, p):
    """The one JSON value that SELECT returns, saved bare or still in the row and column a client puts it in, and proof that it was
    asked about every card and course of this plan."""
    value = json.loads(open(path, encoding="utf-8").read())
    while not (isinstance(value, dict) and "rows" in value):
        if isinstance(value, str):
            value = json.loads(value)
        elif isinstance(value, (list, dict)) and len(value) == 1:
            value = value[0] if isinstance(value, list) else next(iter(value.values()))
        else:
            raise SystemExit("%s does not hold what --select returns" % path)
    cards, _start, courses = asked(p)
    unasked = sorted(set(cards.split(",")) - set(value["merges_into"] or {}) - {""})
    if unasked or value["courses_asked"] != hashlib.md5(courses.encode("utf-8")).hexdigest():
        raise SystemExit("%s does not answer the SELECT of the plan on file (%s): run what --select prints"
                         % (path, "it says nothing of " + ", ".join(unasked) if unasked else "it was asked about other courses"))
    return value


def unexplained(live, cards):
    """{card: merge rows into it on the live table, less those the overlay and this read show}. A deleted row leaves no other trace."""
    shown = Counter((row or {}).get("merge_into") for row in cards.saved.values())
    return {card: n - shown[card] for card, n in sorted(live["merges_into"].items()) if n != shown[card]}


# ---- the pages, before and after -------------------------------------------------------------------------------------
QUEUES = ("kb/coci_title_corrections.json", "kb/coci_duplicate_control_numbers.json", "kb/coci_false_college_rows_dropped.json")


def overlay_with(rows):
    """The overlay as the first sync after the apply writes it."""
    doc = json.loads(read(OVERLAY))
    for r in rows:
        entry = doc["curations"].setdefault(r["course_id"], {})
        if r["after"] is None:
            entry.pop(r["field"], None)
        else:
            entry.update({r["field"]: r["after"], "reviewed_by": COHORT, "reviewed_at": DAY + "T23:59:59+00:00"})
        if not set(entry) - {"reviewed_by", "reviewed_at"}:
            del doc["curations"][r["course_id"]]
    doc["count"] = len(doc["curations"])
    return doc


def pages(folder):
    """(every row of the course pages in order, {card: its courses}) from one export."""
    import _assign_from_panel_dryrun as seam
    rows = [r for name in ("unified_courses_data.js", "unified_courses_standalone.js")
            for r in seam.js_payload(os.path.join(folder, name))["rows"]]
    return rows, seam.members_of(folder)


def compared(before_, after_, p, texts):
    """What the pages show once the rows are in: the approved courses, everything else that changed card, and what reads wrong."""
    import _mid_titles
    (rows_b, held_b), (rows_a, held_a) = before_, after_

    def where(held):
        at = defaultdict(set)
        for card, courses in held.items():
            for c in courses:
                at[c.get("cn")].add(card)
        return at
    was, now = where(held_b), where(held_a)
    want = {c["control_number"]: c for c in p["courses"]}
    twice = [{i for i, n in Counter(r["id"] for r in rows).items() if n > 1} for rows in (rows_b, rows_a)]
    bare = [{r["id"] for r in rows if not held.get(r["id"])} for rows, held in ((rows_b, held_b), (rows_a, held_a))]
    row_b, row_a = {r["id"]: r for r in rows_b}, {r["id"]: r for r in rows_a}
    titles, described = [], []
    catalog = json.loads(read("kb/coci_minted_courses.json"))["courses"]
    for card in sorted({c["card"] for c in want.values()} & set(row_a)):
        own = common_title.title_key(row_a[card]["title"])
        said = [sum(common_title.title_key(c.get("t")) == own for c in held.get(card, [])) for held in (held_b, held_a)]
        if said[0] and not said[1] and held_a.get(card) and not card.startswith("FIRE "):          # fire titles stay
            j = _mid_titles.judged(row_a[card], held_a.get(card, []), texts)
            titles.append({"id": card, "reads": row_a[card]["title"], "most_courses_read": j["to"], "confidence": j["confidence"],
                           "courses_with_it": j["courses_with_title"], "courses": j["courses"]})
        text = " ".join(str((catalog.get(card) or {}).get("description") or "").split())
        stay = {" ".join(str(texts.get(c.get("cn")) or "").split()) for c in held_a.get(card, [])}
        gone = [cn for cn, c in want.items() if c["card"] == card and " ".join(str(texts.get(cn) or "").split()) == text]
        if text and gone and text not in stay:
            described.append({"id": card, "reads": row_a[card]["title"], "text_of": gone[0], "now_on": want[gone[0]]["home"]})
    return {
        "courses_on_their_home": sum(was.get(cn) == {c["card"]} and now.get(cn) == {c["home"]} for cn, c in want.items()),
        "courses_not_on_their_home": sorted(cn for cn, c in want.items() if now.get(cn) != {c["home"]}),
        "other_courses_that_changed_card": sorted([cn, sorted(was.get(cn, ())), sorted(now.get(cn, ()))]
                                                  for cn in set(was) | set(now) if cn not in want and was.get(cn) != now.get(cn)),
        "cards_new_on_the_page": sorted(set(row_a) - set(row_b)), "cards_off_the_page": sorted(set(row_b) - set(row_a)),
        "cards_listed_twice": sorted(twice[1] - twice[0]), "cards_left_with_no_course": sorted(bare[1] - bare[0]),
        "verified_marks_that_go": sorted(i for i in set(row_a) & set(row_b) if (row_b[i].get("flags") or {}).get("reviewed")
                                         and not (row_a[i].get("flags") or {}).get("reviewed")),
        "titles": titles, "descriptions": described}


def rehearse(p, tmp, day, md5):
    """Build the pages twice on a copy of the overlay, compare them, and write dry_run.json. True when they read as planned."""
    import _assign_from_panel_dryrun as seam
    import _card_descriptions
    kept = {q: read(q) for q in QUEUES}          # the export writes its queue files here whatever folder it is given
    try:
        folders = seam.run_exports(tmp, overlay_with(p["rows"]))
    finally:
        for q, text in kept.items():
            if read(q) != text:
                write(q, text)
    found = compared(pages(folders[0]), pages(folders[1]), p, _card_descriptions.coci_descriptions())
    joined = {number(n["beside"]["control_number"]) for n in p["new_cards"] if n.get("beside")}
    wrong = {"courses_not_on_their_home": found["courses_not_on_their_home"],
             "other_courses_that_changed_card": [c for c in found["other_courses_that_changed_card"] if c[0] not in joined],
             "cards_listed_twice": found["cards_listed_twice"], "cards_left_with_no_course": found["cards_left_with_no_course"]}
    head = {"_what": "The course pages built before and after these rows, on a copy (kb/_two_course_moves.py --dry-run --tmp): where "
                     "each approved course shows, what else changed, and what a person or a later pass still has to look at.",
            "rows_md5": md5, "as_planned": not any(wrong.values())}
    lists = {k: found.pop(k) for k in ("titles", "descriptions")}
    write(names(day)["dry_run"], lined(dict(head, **found), **lists))
    print(json.dumps(dict(head, **found, titles=len(lists["titles"]), descriptions=len(lists["descriptions"])),
                     ensure_ascii=False, indent=1))
    return head["as_planned"]


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    for flag in ("--plan", "--dry-run", "--check", "--select"):
        ap.add_argument(flag, action="store_true")
    for name in ("--answers", "--list", "--live", "--tmp", "--day"):
        ap.add_argument(name)
    a = ap.parse_args(argv)
    if a.check:
        bad = [(d, b) for d in days() for b in problems(*on_file(d))]
        print("\n".join("%s: %s" % b for b in bad) or "each plan and the files written from it agree: %s" % ", ".join(days()))
        return 1 if bad else 0
    day = a.day or (days() or [DAY])[-1]
    f, old = names(day), json.loads(read(names(day)["plan"])) if day in days() else {}
    if a.select:
        print(select(old, old["_read"][OVERLAY + " synced"]))
        return 0
    if not (a.plan or a.dry_run):
        ap.error("say --plan, --dry-run, --select or --check")
    if old and json.loads(read(f["receipt"])).get("applied"):
        raise SystemExit("%s is applied: a later yes takes a file of its own (--day)" % f["sql"])
    others = {d: (json.loads(read(names(d)["approved"])), json.loads(read(names(d)["plan"]))) for d in days() if d != day}
    if bool(a.answers) != bool(a.list):
        ap.error("--answers and --list go together")
    if a.answers:
        settled = {r["number"]: d for d, (doc, _p) in others.items() for r in doc["numbers"]}
        approved = approve(json.load(open(a.answers, encoding="utf-8")), json.load(open(a.list, encoding="utf-8")), settled)
    else:
        approved = json.loads(read(f["approved"]))
    live = answer(a.live, old) if a.live else None
    src = sources(live)
    kept = {n["number"]: alias_chain.resolve_id(n["id"], since(json.loads(read(f["approved"])))) for n in old.get("new_cards") or []}
    p = plan(today(approved), src, kept,
             {n["title"]: alias_chain.resolve_id(n["id"], since(doc)) for doc, q in others.values() for n in q["new_cards"]})
    print(json.dumps(p["counts"], ensure_ascii=False, indent=1))
    for n in p["new_cards"]:
        print("number %d, the new card %s: %s; %s" % (n["number"], n["title"], n["id"], n["how"]))
    for k in p["kept_back"]:
        print("kept back by the answer, number %d: %s" % (k["number"], k["words"]))
    for c in p["left_out"]:
        print("left out, number %d: %s %s, %s: %s" % (c["number"], c["college"], c["course"], c["control_number"], c["reason"]))
    for card, n in (unexplained(live, src["cards"]) if live else {}).items():
        print("%s: the live table has %d merge row%s into it %s than the overlay and this read show: plan again after the next sync"
              % (card, abs(n), "" if abs(n) == 1 else "s", "more" if n > 0 else "fewer"))
    if p["wrong"]:
        raise SystemExit("not written, the plan is wrong:\n" + "\n".join(p["wrong"]))
    if a.dry_run:
        return 0 if not a.tmp or rehearse(p, a.tmp, day, json.loads(migration(p, approved, day)[2])["rows_md5"]) else 1
    write(f["approved"], lined({k: v for k, v in approved.items() if k != "numbers"}, numbers=approved["numbers"]))
    write(f["plan"], plan_text(p, src))
    for name, text in zip(("sql", "rollback", "receipt"), migration(p, approved, day)):
        write(f[name], text)
    print("%s written, %d rows for %d courses; nothing is applied" % (f["sql"], len(p["rows"]), len(p["courses"])))
    return 0


if __name__ == "__main__":
    sys.exit(main())
