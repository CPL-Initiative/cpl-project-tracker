#!/usr/bin/env python3
"""The course moves ruled on January 1, 2027: whole common courses, or some of their classes, take another common subject.

Sam typed in session on January 1, 2027, 4:32 PM Pacific, with the list by kind of class before him: "y to all 551 as recommended!"
(r-move-551-as-recommended-by-kind-sam-2027-01-01). At 6:20 PM he put three of his December answers ahead of three of its rows: "Yes
follow my Dec answers". At 3:30 PM: "put all nurse aide courses under health care ancillaries"; that is the second list. A ruled list
holds one row for each class that goes. This file moves nothing:
it retires no id, writes no identity file, no alias map and no SQL (kb/_course_subject_moves_apply.py does).

  python3 kb/_course_subject_moves.py --plan                   route every class on today's ids; write the plan and its page
  python3 kb/_course_subject_moves.py --dry-run --tmp DIR      build the course pages before and after on a copy, and compare
  python3 kb/_course_subject_moves.py --select                 the one read of the live rows a person saved (its answer is --live's)
  python3 kb/_course_subject_moves.py --plan --live READ.json  the same plan, with those saves
  python3 kb/_course_subject_moves.py --check                  fail when the committed list and plan disagree

THE GUARD (splits). A common course that moves whole takes every class it holds at the read with it, one that joined since the ruling
included, and all of them end on one common course. Only a common course ruled "some" gives up classes and keeps the rest. The first plan
(January 1, in the morning) would have parted 147 classes from the same class at another college.

THE ROUTES
  recode  the common course takes the new subject's code, and its number where that one is free.
  join    the new subject already holds the same common course: the classes go there by merge rows, and no number is used.
  mint    some classes leave for a home of their own: their own earlier card stands again under the new code, else a new number. The
          classes of one common course that go to one subject stay together.
  stays   a class the list names and the plan leaves, with its reason.

THE MATCHER behind join reads the title and the catalog description, never units or TOP codes. It answers only when a course of
ANOTHER college on the card has the same title words and a description at SAME_TITLE or closer, or half the title words and a
description at NEAR_TEXT or closer, and no second card comes within MARGIN. recall() measures it on courses already settled: every
course of the same college is taken off the course's card first. A whole common course joins when at least half its classes give the
same answer and none gives another; the page lists each join. Rule 7: docs/coursecontrolnumber_remint.md governs the apply.
"""
import argparse
import csv
import io
import json
import os
import random
import re
import subprocess
import sys
from collections import Counter, defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
import _authority_recode_dryrun as rec  # noqa: E402  (Allocator, parse_id, kept_number, load_id_reservations)
import _closest_mid as closest  # noqa: E402  (tokens)
import _eths_remint as er  # noqa: E402  (load_docs, apply_plan, ever_minted_ids, skyview_ids)
import _card_descriptions as described  # noqa: E402  (carry: a new home takes the description its courses carry)
import _join_credit_status as credit_type  # noqa: E402  (derive_status, parse_units: a class's credit status, from the state list)
import _identities_rebuild as identities  # noqa: E402  (derive_entry, refresh_leverage: a card's colleges, and who could adopt)
import _mid_outcomes_compare as outcomes  # noqa: E402  (Space, stems_of, levels_differ)
import _two_course_moves as two  # noqa: E402  (sources, Cards, stays, rows_for, pages)
import alias_chain  # noqa: E402
import common_title  # noqa: E402
import course_list  # noqa: E402  (additions: the courses kept beside the state list)
from discipline_list import split_disciplines  # noqa: E402

DAY = "2027-01-02"
LISTS = {"551": "kb/reference/course_subject_moves_2027-01-02.csv", "nurse_aides": "kb/reference/course_subject_moves_2027-01-02_nurse_aides.csv"}
DECEMBER = "r-three-551-courses-follow-december-answers-sam-2027-01-01"    # CNST M1181, ARCH M1009, Rio Hondo VN 73 and Madera LVN 200
RULING = (('4:32 PM Pacific: "y to all 551 as recommended!"', "r-move-551-as-recommended-by-kind-sam-2027-01-01"),
          ('6:20 PM Pacific: "Yes follow my Dec answers"', DECEMBER),
          ('3:30 PM Pacific: "put all nurse aide courses under health care ancillaries"', "r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01"))
STEM = LISTS["551"][:-4]
STAYS_WHOLE = {"CNST M1181": "Blueprint Reading (Metal Trades) stays in Construction Technology, with the trades listed second "
                             "(Sam, December 17, 2026; `%s`)" % DECEMBER}
HELD = (("HLTH M90AS", "Santa Barbara City College CNAV NC205, Abuse Reporting", "its text teaches any mandated reporter"),
        ("HLTH M90FP", "Santa Barbara City College CNAV NC206, Risk Management", "its text teaches safety at work and disaster readiness, for any health worker"),
        ("HLTH M90FO", "Santa Barbara City College CNAV NC207, Infection Prevention", "its text teaches precautions, protective equipment and handwashing, for any health worker"))
PLAN = STEM + "_plan.json"
PAGE = "docs/plans/move_551_courses_plan.md"
IDS_THROUGH = "kb/misfile_remint_out/2026-12-22/apply/alias_map.json"    # the newest re-mint when the list was ruled
ROUTES = ("recode", "join", "mint", "stays")
SAME_TITLE, NEAR_TITLE, NEAR_TEXT, MARGIN = 0.2, 0.5, 0.9, 0.2
SAMPLE = 150                                                             # courses of each subject in the recall test
COHORT = "course-subject-moves@bot"
CREDIT_STAMP = "_course_subject_move_credit_from"
TITLE_STAMP = "_course_subject_move_title_from"
SETTLED = "kb/mid_titles_out/2026-12-28/settled.json"                    # the titles a person, or a ruled batch, chose
ANSWERED = "kb/mid_titles_out/2026-12-28/answers.json"                   # and those Sam kept as they were


def listed(blocks=tuple(LISTS)):
    """The ruled classes of the lists that land together, one row each, in the words the plan uses."""
    out, seen = [], set()
    for b in blocks:
        for r in csv.DictReader(io.StringIO(two.read(LISTS[b]))):
            if b == "551" or r["control_number"] not in seen:             # the 551 name a few of the nurse aide classes themselves
                out.append({"control_number": r["control_number"], "college": r["college"], "course": r["code"], "title": r["title"],
                            "common_course": r["common_course"], "subject_from": r["from"], "subject_to": r["to"], "how": r["whole_or_some"],
                            "kind": r["kind"], "confidence": int(r["confidence"]), "second": r["second_listing"]})
            seen.add(r["control_number"])
    return out


def filed(rel):
    return list(csv.DictReader(io.StringIO(two.read(rel))))


# ---- the matcher -----------------------------------------------------------------------------------------------------
class Matcher:
    """Which card of one subject teaches this course? `held` is {card: [control number]}, `said` {control number: (title, college)}."""

    def __init__(self, held, said, texts):
        self.held, self.said = held, said
        every = {cn for cns in held.values() for cn in cns} | set(said)
        self.words = {cn: set(closest.tokens(said[cn][0])) for cn in every if cn in said}
        self.space = outcomes.Space({cn: outcomes.stems_of(texts[cn]) for cn in every if texts.get(cn)})

    def pair(self, a, b):
        """(share of title words in common, closeness of the two descriptions); None where the titles name two levels."""
        x, y = self.words.get(a), self.words.get(b)
        if not x or not y or outcomes.levels_differ(self.said[a][0], self.said[b][0]):
            return None
        return len(x & y) / len(x | y), self.space.sim(a, b) or 0.0

    def ranked(self, cn, cards, hide=()):
        """The three closest cards, each by its closest course of another college. `hide` are courses left out."""
        out, college = [], self.said[cn][1]
        for card in cards:
            best = max((p + (o,) for o in self.held[card] if o != cn and o not in hide and o in self.said
                        and self.said[o][1] != college for p in [self.pair(cn, o)] if p), default=None,
                       key=lambda p: (p[0] + p[1], p[2]))
            if best and best[0] + best[1] >= 0.5:
                out.append((card,) + best)
        return sorted(out, key=lambda r: (-(r[1] + r[2]), r[0]))[:3]


def same_course(title, text):
    return (title >= 0.999 and text >= SAME_TITLE) or (title >= NEAR_TITLE and text >= NEAR_TEXT)


def answer(ranked):
    """The card it joins, or None. Two cards that read alike get no answer."""
    if not ranked or not same_course(*ranked[0][1:3]):
        return None
    if len(ranked) > 1 and sum(ranked[0][1:3]) - sum(ranked[1][1:3]) < MARGIN:
        return None
    return ranked[0][0]


def is_home(card):
    """A credit M-ID that is no Honors card: a C-ID's own course is never handed to a matcher."""
    return common_title.is_m_id(card) and rec.parse_id(card)[4] is not None and rec.parse_id(card)[2] != "9"


def recall(m, by_subject):
    """The self-recall gate. Each course's own college is off its card; `card_away` counts an answer when the whole card is gone."""
    rnd, n = random.Random(551), Counter()
    for code in sorted(by_subject):
        cards = by_subject[code]
        pool = sorted({(card, cn) for card in cards if len(m.held[card]) > 1 for cn in m.held[card] if cn in m.said})
        for card, cn in rnd.sample(pool, min(SAMPLE, len(pool))):
            ranked = [r for r in near(m, cn, cards)]
            said = answer(ranked[:3])
            other = any(m.said[o][1] != m.said[cn][1] for o in m.held[card] if o in m.said)
            n["asked"] += 1
            n["no_answer" if said is None else "right" if said == card and other else "wrong"] += 1
            n["card_away_answered"] += answer([r for r in ranked if r[0] != card][:3]) is not None
    return {"asked": n["asked"], "right": n["right"], "wrong": n["wrong"], "no_answer": n["no_answer"],
            "wrong_percent_of_answers": round(100 * n["wrong"] / max(1, n["right"] + n["wrong"]), 2),
            "card_away_answered": n["card_away_answered"],
            "card_away_percent": round(100 * n["card_away_answered"] / max(1, n["asked"]), 2)}


def near(m, cn, cards):
    """`ranked`, over the cards that share a title word with the course: the others cannot answer."""
    index = m.__dict__.setdefault("index", {})
    if id(cards) not in index:
        by = index[id(cards)] = defaultdict(set)
        for card in cards:
            for o in m.held[card]:
                for w in m.words.get(o, ()):
                    by[w].add(card)
    some = set().union(*[index[id(cards)].get(w, set()) for w in m.words.get(cn, ())] or [set()])
    return m.ranked(cn, sorted(some))


# ---- the plan --------------------------------------------------------------------------------------------------------
def rulings_on(cards):
    """{card: the code a standing ruling moves the whole card to}, and the same for the splits."""
    seed = json.loads(two.read("kb/discipline_canonical_subj4.json"))["disciplines"]
    whole, split = {}, {}
    for r in json.loads(two.read("kb/reference/misfile_rulings.json"))["rulings"]:
        if r["mid"] in cards:
            to = [(seed.get(t) or {}).get("canonical_subj4") for t in ([r["to"]] if isinstance(r["to"], str) else r["to"] or [])]
            (whole if r["ruling"] == "move" else split)[r["mid"]] = dict(r, codes=to)
    return whole, split


def bulk_approved():
    """The common courses whose subject was approved in bulk on December 26 and 27, 2026."""
    out = set()
    for f in ("2026-12-26_subjects", "2026-12-27_subjects"):
        out |= {r["course_id"] for r in filed("kb/reference/courses_rulings_%s.csv" % f) if r["kind"] == "bulk"}
    return out | {r["course_id"] for r in filed("kb/reference/courses_rulings_saved_live_2026-12-27.csv")
                  if r["field"] == "discipline_bulk_confirm"}


def disciplines():
    """{code: the common subject it stands for}."""
    out = {}
    for name, v in json.loads(two.read("kb/discipline_canonical_subj4.json"))["disciplines"].items():
        for code in [v.get("canonical_subj4")] + list(v.get("umbrella_codes") or []):
            out.setdefault(code, name)
    return out


def saved_by_person(live, maps):
    """({control number or card: what a person saved there}, [(college words, local code, number, common subject)]) on file and live."""
    out, placed = {}, []
    for c in json.loads(two.read("kb/status/subject_decisions.json"))["courses"]:
        placed.append((c["college"], c["code"], c["number"], c["common_code"]))
    for course_id, field, value in (live or {}).get("rows") or ():
        if field == "course_subject_decision":
            value = value if isinstance(value, dict) else json.loads(value)
            placed.append(tuple(course_id[len("CRS:"):].split("|")) + (value.get("common_code"),))
        else:
            out.setdefault(alias_chain.resolve_id(course_id, maps), "a person saved its %s (%s)" % (field, str(value)[:80]))
    return out, placed


def put_elsewhere(r, placed):
    """Why a person's own save for this one course keeps it where they put it, or None."""
    def college(name):
        return set(re.findall(r"[a-z]+", name.lower().replace("ñ", "n"))) - {"college", "community", "of", "the"}
    for where, code, num, to in placed:
        if "%s %s" % (code, num) == r["course"] and to != r["subject_to"] and college(where) == college(r["college"]):
            return "a person placed this course under %s" % to
    return None


def shown_on_an_official():
    """{control number: the C-ID or common course number the course pages show it on}: its M-ID folds into that one on the page."""
    import _assign_from_panel_dryrun as seam
    out = {}
    for card, cs in alias_chain.catch_up(seam.members_of(ROOT)).items():
        if two.is_official(card):
            out.update({two.number(c.get("cn")): card for c in cs if c.get("cn")})
    return out


def route(rows, src, said, texts, live=None, shown={}):
    """-> the plan. Nothing is written here. `said` is {control number: (title, college)}; `shown`, shown_on_an_official()."""
    cards, maps = src["cards"], alias_chain.load_maps(alias_chain.pending_maps(None, baseline_through=IDS_THROUGH)[0])
    by_person, placed = saved_by_person(live, maps)
    on, by_list = held_on(cards), {two.number(a["CourseControlNumber"]): a["card"] for a in course_list.additions() if a["card"]}
    courses, whole = [], {}

    def entry(line, cn, card, to, how, title, college, course, **more):
        return dict({"line": line, "control_number": cn, "college": college, "course": course, "title": title, "card": card, "to": to,
                     "how": how, "official": src["official"].get(cn) or shown.get(cn)}, **more)
    for i, r in enumerate(rows):
        cn, card = r["control_number"], alias_chain.resolve_id(r["common_course"], maps)
        c = entry(i + 2, cn, card, r["subject_to"], r["how"], r["title"], r["college"], r["course"], kind=r["kind"], confidence=r["confidence"],
                  second=r["second"])
        why, record = two.stays(c, {"card": card, "home": {}}, src)
        here = [rec for rec in cards.records.get(cn, ()) if cards.way(cn, rec)[-1] == card]
        if why and cn in src["shared"] and len(src["names"].get(cn, ())) == 1 and len(here) == len(cards.records[cn]) == 1 and not c["official"]:
            why, record = two.clash(cards, cn, cards.way(cn, here[0])), here[0]        # one class under two codes: it goes as one
        if r["how"] == "whole":
            whole[card] = r["subject_to"]
            why = None if cn in on[card] else "it is not on %s today" % card
            c["by_list"] = by_list.get(cn) == card and not cards.records.get(cn)    # its one record is the added list's, which names the common course
        else:
            why = why or ("the course pages show it on %s" % shown[cn] if cn in shown else None) or by_person.get("CN:" + cn) or put_elsewhere(r, placed)
        courses.append(dict(c, record=record, route="stays" if why else None, reason=why))
    named = {(c["control_number"], c["card"]) for c in courses}
    for card, to in sorted(whole.items()):                       # a class that joined since the ruling goes with its common course
        for cn in sorted(on[card]):
            if (cn, card) not in named:
                title, college = said.get(cn, ("", ""))
                courses.append(entry(None, cn, card, to, "whole", title, college, src["course"].get(cn, ""), kind="joined since the ruling",
                                     confidence=None, second="", record=two.stays({"control_number": cn}, {"card": card, "home": {}}, src)[1],
                                     route=None, reason=None))
    going = [c for c in courses if c["route"] is None]
    gone_from = defaultdict(list)
    for c in going:
        gone_from[c["card"]].append(c)
    nameless = {card for card, cns in cards.own.items() if "" in cns or None in cns}

    # 1. the common courses that take the new code
    recode = {}
    for card, cs in gone_from.items():
        parts = Counter(c["to"] for c in cs)
        if card in whole:
            code, why = whole[card], "the whole common course moves"
        elif on[card] == {c["control_number"] for c in cs} and card not in nameless:
            own, title = {two.number(x) for x in cards.own.get(card, ())}, closest.tokens(cards.title(card))
            code = max(parts, key=lambda t: (sum(c["to"] == t and closest.tokens(c["title"]) == title for c in cs), parts[t],
                                             sum(c["to"] == t and c["control_number"] in own for c in cs), t))
            why = "every class leaves, for %d subjects: the number stays with the part its title fits" % len(parts)
        else:
            continue
        recode[card] = {"card": card, "title": cards.title(card), "to": code, "why": why, "courses": sum(c["to"] == code for c in cs)}
        for c in cs:
            if c["to"] == code:
                c["route"], c["home"] = "recode", card

    # 2. the homes: what stands in each new subject after the moves
    moving = {(c["control_number"], c["card"]) for c in going}
    need = {c["to"] for c in courses}
    held, by_subject = {}, {code: [] for code in need}
    for card, cns in on.items():
        code = recode[card]["to"] if card in recode else card.split(" ")[0]
        stay = sorted({c["control_number"] for c in gone_from[card] if c["route"] == "recode"} if card in recode else
                      {cn for cn in cns if (cn, card) not in moving})
        if code in need and is_home(card) and stay:
            held[card] = stay
            by_subject[code].append(card)
    m = Matcher(held, {cn: said[cn] for cn in {x for v in held.values() for x in v} | {c["control_number"] for c in going} if cn in said}, texts)
    settled = {code: [k for k in v if k not in recode] for code, v in by_subject.items()}

    # 3. a whole common course joins the one its new subject already holds
    planned, to_read, joined = [], [], {}

    def side(c, best):
        return {"control_number": c["control_number"], "college": c["college"], "course": c["course"], "title": c["title"],
                "description": (texts.get(c["control_number"]) or "")[:500], "maybe": best[0], "maybe_title": cards.title(best[0]),
                "beside": "%s (%s)" % m.said[best[3]], "beside_description": (texts.get(best[3]) or "")[:500], "titles": round(best[1], 2),
                "descriptions": round(best[2], 2)}

    def measured(best):
        return {"title": round(best[1], 2), "description": round(best[2], 2), "beside": best[3]}
    for card in sorted(recode):
        cs = [c for c in gone_from[card] if c["route"] == "recode"]
        found = [(near(m, c["control_number"], settled[recode[card]["to"]]), c) for c in cs if c["control_number"] in m.said]
        answers = Counter(a for a in (answer(f) for f, _c in found) if a)
        row = cards.saved.get(card) or {}
        by_hand = row.get("validated_by") or (row.get("reviewed_by") and not two.is_bot(row["reviewed_by"]))
        fits = len(answers) == 1 and 2 * sum(answers.values()) >= len(cs) and card in whole
        free = not by_hand and card not in nameless and all(c["record"] and not c["official"] for c in cs)
        close = max(((f[0], c) for f, c in found if f), default=None, key=lambda x: (x[0][1] + x[0][2], x[0][0]))
        if fits and free:
            home = next(iter(answers))
            best = max((f[0] for f, _c in found if answer(f) == home), key=lambda x: (x[1] + x[2], x[3]))
            del recode[card]
            joined[card] = home
            by_subject[home.split(" ")[0]].remove(card)                   # its classes are the home's now
            planned.append({"to": home.split(" ")[0], "courses": [c["control_number"] for c in cs], "from": [card], "whole": True, "route": "join",
                            "home": home, "home_title": cards.title(home), "re_coded_first": False, "said_so": "%d of %d" % (sum(answers.values()), len(cs)),
                            "read": measured(best)})
            for c in cs:
                c["route"] = "join"
        elif answers or (close and close[0][1] >= 0.999):
            f, c = close
            to_read.append(dict(side(c, f), common_course=card, said_so="%d of %d" % (sum(answers.values()), len(cs)),
                                why="; ".join(sorted("%s %s" % (k, cards.title(k)) for k in answers)) if answers else "the same title alone"))
    alike = set()                                                # two common courses of the list that read alike after the move: listed, never joined
    for card in sorted(recode):
        near_it = [k for k in by_subject[recode[card]["to"]] if k in recode and k != card]
        found = [(near(m, c["control_number"], near_it), c) for c in gone_from[card] if c["route"] == "recode" and c["control_number"] in m.said]
        for home, n in sorted(Counter(a for a in (answer(f) for f, _c in found) if a).items()):
            if (home, card) not in alike:
                alike.add((card, home))
                f, c = max(((f[0], c) for f, c in found if answer(f) == home), key=lambda x: (x[0][1] + x[0][2], x[0][0]))
                to_read.append(dict(side(c, f), common_course=card, said_so="%d of %d" % (n, len(found)), why="both move here, and they read alike"))

    # 4. a home for the classes that leave: those of one common course that go to one subject stay together
    groups = defaultdict(list)
    for c in going:
        if not c["route"]:
            groups[(c["card"], c["to"])].append(c)
    for (card, code), g in sorted(groups.items()):
        found = [(near(m, c["control_number"], by_subject[code]), c) for c in g if c["control_number"] in m.said]
        homes = {joined.get(a, a) for a in (answer(f) for f, _c in found) if a}
        e = {"to": code, "courses": [c["control_number"] for c in g], "from": [card]}
        if len(homes) == 1:
            home = next(iter(homes))
            best = max((f[0] for f, _c in found if joined.get(answer(f), answer(f)) == home), key=lambda x: (x[1] + x[2], x[3]))
            e.update(route="join", home=home, home_title=cards.title(home), re_coded_first=home in recode,
                     said_so="%d of %d" % (sum(answer(f) is not None for f, _c in found), len(g)), read=measured(best))
        else:
            own = [r for r in {c["record"] for c in g} if is_home(r) and r not in recode and r != card
                   and set(cards.carried(r)) <= {c["control_number"] for c in g} and cards.carried(r)]
            own.sort(key=lambda r: (-len(cards.carried(r)), r))
            e.update(route="mint", home=own[0] if own else None, how="own earlier card" if own else "new number",
                     title=Counter(c["title"] for c in g).most_common(1)[0][0])
            close = max(((f[0], c) for f, c in found if f), default=None, key=lambda x: (x[0][1] + x[0][2], x[0][0]))
            if len(homes) > 1 or (close and (close[0][1] >= 0.999 or close[0][1] + close[0][2] >= 1.1)):
                to_read.append(dict(side(close[1], close[0]), common_course=card, said_so="0 of %d" % len(g),
                                    why="two homes read alike" if len(homes) > 1 else "near, and not near enough"))
        for c in g:
            c["route"] = e["route"]
        planned.append(e)
    titles_of_joins(planned, cards, {alias_chain.resolve_id(r[0], maps) for r in (live or {}).get("rows") or () if r[1] == "unified_title"})
    honors = {h: b for h, b in two.honors_of.honors_map(cards.saved, live=set(cards.titles)).items() if b in recode}
    p = number(courses, recode, honors, planned, to_read, cards, src)
    p["names"] = names_left_behind(p, on, cards, src["minted"], said, texts)
    return p


def names_left_behind(p, on, cards, minted, said, texts):
    """The common courses that lose some of their classes and keep a name one of those gave them: [{card, now, title, text}].

    A title that a class which leaves prints, and no class on the common course prints afterward, gives way to the most common title of
    the classes there then. A description goes the same way. A title a person or a ruled batch chose stands, and so does a fire title,
    which stays as it is (Sam, 2026-12-28)."""
    gone, here, out = defaultdict(set), {k: set(v) for k, v in on.items()}, []
    for c in p["courses"]:
        if c["route"] in ("join", "mint"):
            gone[c["card"]].add(c["control_number"])
            here.setdefault(c["card"], set()).discard(c["control_number"])
            here.setdefault(c["home"], set()).add(c["control_number"])
    settled = set(json.loads(two.read(SETTLED))["settled"]) | {r["id"] for r in json.loads(two.read(ANSWERED))["kept_as_they_are"]}
    key, plain = common_title.title_key, described.clean
    for card in sorted(gone):
        left, entry, record = sorted(here[card]), cards.saved.get(card) or {}, minted.get(card) or {}
        if not left:
            continue
        row, title = {"card": card, "now": p["alias"].get(card, card), "courses": len(left)}, entry.get("unified_title") or record.get("common_title") or ""
        prints = [{key(said[cn][0]) for cn in cns if cn in said} for cns in (gone[card], left)]
        if key(title) in prints[0] and key(title) not in prints[1] and card not in settled and not card.startswith("FIRE ") and not entry.get("validated_by") and (
                two.is_bot(entry.get("reviewed_by")) or not entry.get("unified_title")):
            heads = [re.sub(r"(?<=[a-z] )l(?= |$)", "I", said[cn][0]) for cn in left if cn in said]      # "Welding l" is Welding I, typed with an L
            row["title"] = {"before": title, "after": common_title.pick(heads).title, "saved": bool(entry.get("unified_title"))}
        says = [{plain(texts.get(cn) or "") for cn in cns} for cns in (gone[card], left)]
        text = plain(record.get("description") or "")
        if text and text in says[0] and text not in says[1]:
            same = key((row.get("title") or {}).get("after") or title)
            first = [cn for cn in left if cn in said and key(said[cn][0]) == same]          # the classes that print its title speak first
            row["text"] = {"before": text, "from": next((cns for cns in (first, left) if any(plain(texts.get(cn) or "") for cn in cns)), [])}
        if len(row) > 3:
            out.append(row)
    return out


def standing_of(cns, listed):
    """What the classes of a new home are on the state list: their most common credit status and units, and whether the statuses differ.
    On a tie the credit class speaks."""
    says = [(credit_type.derive_status(*listed[cn]), credit_type.parse_units(listed[cn][1])) for cn in cns if cn in listed]
    if not says:
        raise SystemExit("no class of a new home is on the state list: %s" % ", ".join(cns))
    top, status = lambda n: min(n, key=lambda k: (-n[k], k)), Counter(s for s, _u in says)  # noqa: E731
    units = Counter(u for s, u in says if u is not None and s == top(status))
    return {"credit_status": top(status), "credit_status_mixed": len(status) > 1, "typical_units": top(units) if units else None}


def titles_of_joins(planned, cards, named):
    """Where more classes join a common course than it holds, it takes the title of the larger group. A title saved on it stands."""
    held, came = held_on(cards), defaultdict(list)
    for e in planned:
        if e["route"] == "join":
            came[e["home"]].append(e)
    for home, es in came.items():
        e = max(es, key=lambda x: (len(x["courses"]), x["from"]))
        title = cards.title(e["from"][0])
        if len(e["courses"]) > len(held.get(home, ())) and home not in named and not (cards.saved.get(home) or {}).get("unified_title") and title != e["home_title"]:
            e["home_takes_the_title"] = title


def number(courses, recode, honors, planned, to_read, cards, src):
    """The would-be numbers, in memory: the re-coded cards first, then the cards that stand again, then the new ones."""
    used = {k for k in cards.titles if common_title.is_m_id(k)} | {k for k in cards.saved if common_title.is_m_id(k)}
    stands = {e["home"]: e["to"] for e in planned if e["route"] == "mint" and e["home"]}
    moves = dict({card: r["to"] for card, r in recode.items()}, **stands)
    alloc = rec.Allocator(used | er.ever_minted_ids() | er.skyview_ids(), rec.load_id_reservations())
    new = {card: (card, "already under this code") for card in moves if card.split(" ")[0] == moves[card]}    # its id never changes
    for card in sorted(set(moves) - set(new)):
        want = rec.kept_number(card, moves[card])
        if alloc.free(want):
            new[card] = (want, "kept number")
            alloc.taken.add(want)
    for card in sorted(set(moves) - set(new)):
        new[card] = (alloc.place(card, moves[card], prefer_keep=False, reason="course subject moves")[0], "next free number")
    for h, base in honors.items():
        new[h] = (new[base][0] + "H", "moves with its base")
    for card, r in recode.items():
        r["new_id"], r["how"] = new[card]
    at = {(c["control_number"], c["card"]): c for c in courses if c["route"] != "stays"}
    for e in planned:
        cs = [at[(cn, e["from"][0])] for cn in e["courses"]]
        if e["route"] == "mint" and not e["home"]:
            e["standing"] = standing_of(e["courses"], src["listed"])
            band = "M9" if e["standing"]["credit_status"].startswith("Noncredit") else "M1"
            e["new_id"] = alloc.place("MISC %s%s" % (band, "001" if len({c["college"] for c in cs}) > 1 else "0AA"), e["to"], prefer_keep=False)[0]
        else:
            e["new_id"] = new[e["home"]][0] if e["home"] in new else e["home"]
        for c in cs:
            c["home"], c["new_id"] = e["home"] or e["new_id"], e["new_id"]
    for c in courses:
        if c["route"] == "recode":
            c["new_id"] = new[c["card"]][0]
    return finish(courses, recode, planned, to_read, {k: v[0] for k, v in new.items() if v[0] != k}, cards, src)


def splits(p, on):
    """The guard: what this plan would part. `on` is {common course: every class on it at the read}.

    A common course ruled whole ends on one common course with every class it holds. One ruled "some" gives up the classes the list names
    and no other, and those that go to one subject end on one common course."""
    bad, goes, how = [], defaultdict(dict), {}
    for c in p["courses"]:
        how[c["card"]] = c["how"]
        if c["route"] != "stays":
            goes[c["card"]][c["control_number"]] = c
    for card, cs in sorted(goes.items()):
        stay = sorted(on[card] - set(cs))
        ends = {c["new_id"] for c in cs.values()}
        if how[card] != "some" and (stay or len(ends) > 1):
            bad.append("%s moves whole, and the plan parts it: %d go to %s, %d stay (%s)" % (
                card, len(cs), ", ".join(sorted(ends)), len(stay), ", ".join(stay[:4])))
        for to in {c["to"] for c in cs.values()} if how[card] == "some" else ():
            ends = {c["new_id"] for c in cs.values() if c["to"] == to}
            if len(ends) > 1:
                bad.append("%s: its classes that go to %s end on %s" % (card, to, ", ".join(sorted(ends))))
        bad += ["%s: %s goes, and the list does not name it" % (card, cn) for cn, c in cs.items() if how[card] == "some" and c["line"] is None]
    return bad


def held_on(cards):
    """{common course: every class on it}, those kept beside the state list (kb/reference/course_list_additions.csv) included."""
    on = defaultdict(set)
    for (cn, _rec), card in cards.everywhere().items():
        on[card].add(cn)
    for a in course_list.additions():
        cn = two.number(a["CourseControlNumber"])
        if a["card"] and not cards.records.get(cn):
            on[a["card"]].add(cn)
    return on


def own_record(record, c):
    """A credit record is this course's own when it names one college and one local course, and they are this course's. A record that
    names another course beside it, or instead of it, stays where it is."""
    code = lambda *parts: re.sub(r"[\s-]+", "", "".join(str(x or "") for x in parts)).upper()
    college = two.cid_pattern_folds.norm_college
    return ({college(x) for x in record["earned_by_colleges"]} == {college(c["college"])}
            and {code(x["subject"], x["number"]) for x in record["local_courses"]} == {code(c["course"])})


def credit_of(going, credit):
    """Every credit record on a common course that a listed course leaves by itself, earned at that course's college: it moves with the
    course when it is the course's own, and stays when it is not. `goes_to` is where the course goes, `moves` whether the record does."""
    out, college = [], two.cid_pattern_folds.norm_college
    for c in going:
        for g in credit.get(c["record"], ()):
            if college(c["college"]) in {college(x) for x in g["earned_by_colleges"]}:
                names = ", ".join("%s %s, %s" % (x["subject"], x["number"], x["title"]) for x in g["local_courses"]) or "no course"
                own = own_record(g, c)
                out.append({"card": c["record"], "exhibit": g["exhibit_id"], "credential": g.get("unified_title"),
                            "college": c["college"], "course": c["course"], "course_title": c["title"], "goes_to": c["new_id"], "names": names,
                            "moves": own, "why": "it names this course of this college" if own else "it names %s" % names})
    return out


def offers_of(courses, rows, credit, cards, src):
    """Every credit record whose offers change: the colleges that teach its common course and have not awarded it, before and after."""
    after, college = cards.with_rows(rows), two.cid_pattern_folds.norm_college
    moved = {(r["card"], r["exhibit"]): r for r in credit if r["moves"]}
    ends = {c["new_id"]: c["home"] for c in courses if c["route"] != "stays"}

    def at(cards_):
        on = defaultdict(set)
        for (cn, _record), card in cards_.everywhere().items():
            on[card].add(college(src["college"].get(cn, "")))
        return on
    was, now = at(cards), at(after)
    out, total = [], [0, 0]
    gives = Counter(c["card"] for c in courses if c["route"] in ("join", "mint"))
    for record, filed in sorted(src["credit"].items()):
        for g in filed:
            earned, own = {college(x) for x in g["earned_by_colleges"]}, moved.get((record, g["exhibit_id"]))
            a = cards.path(record)[-1]
            b = ends[own["goes_to"]] if own else after.path(record)[-1]
            x, y = len(was[a] - earned - {""}), len(now[b] - earned - {""})
            total[0] += x
            total[1] += y
            if x != y or a != b:
                out.append({"exhibit": g["exhibit_id"], "credential": g.get("unified_title"), "was_on": a, "on": b, "before": x, "after": y,
                            "why": "it follows its own class" if own else "it follows its earlier card, which stands again" if a != b
                            else "%d class%s its common course" % (gives[a], " leaves" if gives[a] == 1 else "es leave") if gives[a] else "classes join its common course"})
    return {"before": total[0], "after": total[1], "records": out}


def second_subjects(courses):
    """The second subjects the ruling lists on each home, by the id the home has before the re-key."""
    name, asked, homes = disciplines(), defaultdict(list), {}
    for c in courses:
        for s in split_disciplines(c["second"], set(name.values())) if c["route"] != "stays" else ():
            if s != name[c["to"]] and s not in asked[c["home"]]:
                asked[c["home"]].append(s)
                homes[c["home"]] = c["new_id"]
    return [{"home": h, "new_id": homes[h], "under": asked[h]} for h in sorted(homes)]


def finish(courses, recode, planned, to_read, alias, cards, src):
    going = {c["control_number"]: dict(c, number=0) for c in courses if c["route"] in ("join", "mint")}
    rows = two.rows_for(going, [], cards)
    at, bulk, credit_on = defaultdict(set), bulk_approved(), src["credit"]
    for (_cn, record), card in cards.everywhere().items():
        at[card].add(record)
    for card, r in recode.items():
        r.update(exhibits=sum(len(credit_on.get(x, ())) for x in at[card] | {card}), approved_in_bulk=card in bulk)
    carried = {r["course_id"] for r in rows if not r["course_id"].startswith("CN:")}
    goes = sorted({(c["record"], c["card"], c["new_id"]) for c in going.values() if c["record"] in carried and credit_on.get(c["record"])})
    credit = credit_of([c for c in going.values() if c.get("row", "").startswith("CN:")], credit_on)
    second, offers = second_subjects(courses), offers_of(courses, rows, credit, cards, src)
    n = Counter(c["route"] for c in courses)
    how = {c["card"]: c["how"] for c in courses if c["route"] != "stays"}
    plan = {
        "counts": {
            "courses": len(courses), **{r: n[r] for r in ROUTES}, "common_courses_that_give": len(how),
            "move_whole": sum(v == "whole" for v in how.values()), "give_some": sum(v == "some" for v in how.values()),
            "joined_since_the_ruling": sum(c["line"] is None for c in courses),
            "re_coded_common_courses": len(recode), "re_coded_keep_their_number": sum(r["how"] == "kept number" for r in recode.values()),
            "whole_common_courses_that_join": sum(bool(e.get("whole")) for e in planned),
            "groups_that_join": sum(e["route"] == "join" and not e.get("whole") for e in planned),
            "groups_with_an_own_earlier_card": sum(e.get("how") == "own earlier card" for e in planned),
            "groups_with_a_new_number": sum(e.get("how") == "new number" for e in planned),
            "merge_rows": len(rows), "merge_rows_by_kind": dict(Counter(r["kind"] for r in rows)),
            "homes_with_a_second_subject": len(second), "ids_that_change": len(alias),
            "credit_records_that_travel": sum(r["exhibits"] for r in recode.values()) + sum(len(credit_on[g[0]]) for g in goes),
            "credit_records_that_move_with_a_course": sum(r["moves"] for r in credit),
            "credit_records_that_stay": sum(not r["moves"] for r in credit), "offers_before": offers["before"], "offers_after": offers["after"],
            "a_person_reads": len(to_read)},
        "stays": dict(Counter(re.sub(r"CCC\d+|[A-Z]{2,5} M?[\dA-Z]+( X)?", "…", c["reason"]) for c in courses if c["route"] == "stays")),
        "second": second, "offers": offers, "credit_on_a_folded_card": [list(g) for g in goes], "credit": credit}
    return dict(plan, alias=dict(sorted(alias.items())), recode=[recode[k] for k in sorted(recode)], groups=planned, to_read=to_read,
                rows=rows, courses=courses)


def plan_problems(rows, p):
    """What is wrong between the committed list and the committed plan."""
    bad, cs = [], p["courses"]
    if [(c["line"], c["control_number"], c["to"], c["how"]) for c in cs if c["line"]] != [
            (i + 2, r["control_number"], r["subject_to"], r["how"]) for i, r in enumerate(rows)]:
        bad.append("the plan does not hold the list's classes, one for one")
    bad += ["%s is on %s: %s" % (r["control_number"], r["common_course"], STAYS_WHOLE[r["common_course"]]) for r in rows if r["common_course"] in STAYS_WHOLE]
    bad += ["%s carries %s, and the plan moves it by itself" % (c["control_number"], c["official"]) for c in cs
            if c["official"] and c["route"] in ("join", "mint")]
    bad += ["%s stays with no reason" % c["control_number"] for c in cs if c["route"] == "stays" and not c["reason"]]
    bad += ["%s goes to %s, which is not in %s" % (c["control_number"], c.get("new_id"), c["to"]) for c in cs
            if c["route"] != "stays" and str(c.get("new_id")).split(" ")[0] != c["to"]]
    bad += ["%s has the route %s" % (c["control_number"], c["route"]) for c in cs if c["route"] not in ROUTES]
    twice = [cn for cn, n in Counter(c["control_number"] for c in cs if c["route"] != "stays").items() if n > 1]
    bad += ["%s moves twice" % cn for cn in twice]
    given = Counter(list(p["alias"].values()) + [e["new_id"] for e in p["groups"] if e.get("how") == "new number"])
    bad += ["%s is given to two common courses" % k for k, n in given.items() if n > 1]
    n = Counter(c["route"] for c in cs)
    bad += ["the count of %s is wrong" % r for r in ROUTES if p["counts"][r] != n[r]]
    return bad


# ---- the live read ---------------------------------------------------------------------------------------------------
def select(p):
    """One SELECT, one JSON value: where a person placed one of these courses, or saved a subject on its common course. It names no one."""
    cards = ",".join(sorted({c["card"] for c in p["courses"]}))
    names = sorted({c["control_number"] for c in p["courses"]})
    start = os.path.commonprefix(names)
    return ("with asked as (select array(select %s || c from unnest(string_to_array(%s, ',')) as c) as courses,\n"
            " string_to_array(%s, ',') as cards)\n"
            "select jsonb_build_object('read_at', now(), 'rows',\n"
            " coalesce(jsonb_agg(jsonb_build_array(course_id, field, value) order by course_id, field), '[]'::jsonb))\n"
            "from public.kb_curation, asked\n"
            "where (reviewer_email not like '%%@bot' or validated_at is not null or validated_by is not null)\n"
            " and ((field in ('merge_into', 'mid_member_confirm') and course_id = any(courses))\n"
            "   or (field in ('discipline', 'merge_into') and course_id = any(cards))\n"
            "   or (field = 'course_subject_decision' and course_id like 'CRS:%%'));\n"
            % (two.lit("CN:" + start), two.lit(",".join(n[len(start):] for n in names)), two.lit(cards)))


def saved_rows(read):
    """A live read in the shape route() takes: [id, field, value] for each row a person saved. The apply's read names who saved each row
    and when, and holds the passes' rows too; those fall away here."""
    fields = {"merge_into", "mid_member_confirm", "discipline", "course_subject_decision"}
    return {"read_at": read["read_at"], "rows": [r[:3] for r in read["rows"] if len(r) == 3 or r[1] in fields and (not two.is_bot(r[3]) or r[5])]}


# ---- the pages before and after --------------------------------------------------------------------------------------
KEYED = ("promotions.json", "crnc_mirrors.json", "coci_unified_courses.json", "desc_consolidation_out/candidates.json",
         "title_consolidation_out/candidates.json")


def copied(p, docs):
    """The five identity files as the apply would leave them, in memory."""
    name = disciplines()
    saved, courses = docs["curation"]["curations"], docs["courses"]["courses"]
    for r in p["rows"]:
        entry = saved.setdefault(r["course_id"], {})
        if r["after"] is None:
            entry.pop(r["field"], None)
        else:
            entry.update({r["field"]: r["after"], "reviewed_by": COHORT, "reviewed_at": DAY + "T23:59:59+00:00"})
        if not set(entry) - {"reviewed_by", "reviewed_at"}:
            del saved[r["course_id"]]
    by_cn = {c["control_number"]: c for c in p["courses"] if c["route"] != "stays"}
    texts = [f() for f in (described.coci_descriptions, described.active_controls, described.local_rows)] if p["names"] or any(e.get("how") == "new number" for e in p["groups"]) else []
    for e in p["groups"]:
        if e.get("how") == "new number":                     # a catalog record; its courses reach it by their merge rows
            courses[e["new_id"]] = {"course_id": e["new_id"], "id_system": "M-ID", "ccn_id": None, "c_id": None, "common_title": e["title"],
                                    "subject_4letter": e["to"], "discipline": name[e["to"]], **e["standing"], "origin": "curator mint",
                                    "corroboration_members": 0, "subject_spread": 1,       # the page adds each class a merge row brings
                                    "source_college_count": len({by_cn[cn]["college"] for cn in e["courses"]}), "confidence": 0.9}
            described.carry(courses[e["new_id"]], [(by_cn[cn]["college"], cn) for cn in e["courses"]], *texts)
        if e.get("home_takes_the_title"):
            record = courses.get(e["home"]) or docs["singletons"]["courses"][e["home"]]
            record.update({TITLE_STAMP: record.get("common_title"), "common_title": e["home_takes_the_title"]})
    for r in p["names"]:
        record = courses.get(r["card"]) or docs["singletons"]["courses"][r["card"]]
        if r.get("title"):
            record.update({TITLE_STAMP: record.get("common_title"), "common_title": r["title"]["after"]})
            if r["title"]["saved"]:
                saved[r["card"]]["unified_title"] = r["title"]["after"]
        if r.get("text"):
            described._set(record, dict(described.describe([("", cn) for cn in r["text"]["from"]], *texts) or described.legacy_fields(),
                                        description_filled_by=described.FILLED_BY))
    filed = docs["articulations"]
    to = {(r["card"], r["exhibit"]): r["goes_to"] for r in p["credit"] if r["moves"]}
    for g in filed["articulations"]:
        new = to.get((g.get("course_id"), g.get("exhibit_id")))
        if new:
            g.update({"course_id": new, CREDIT_STAMP: g["course_id"]})
    target = {k: v.split(" ")[0] for k, v in p["alias"].items()}
    for k, code in target.items():
        if (saved.get(k) or {}).get("discipline"):
            saved[k]["discipline"] = name[code]
    docs, _counts = er.apply_plan(docs, {"alias": p["alias"], "moves": {k: {"discipline": name[c]} for k, c in target.items()}})
    colleges = defaultdict(list)
    for c in p["courses"]:
        if c["route"] != "stays":
            colleges[c["new_id"]].append({"college": c["college"]})
    known = docs["articulations"]["identities"]
    for new in sorted(set(to.values()) - set(known)):       # the entry the export reads a card's colleges from
        known[new] = identities.derive_entry(new, docs["courses"]["courses"], docs["singletons"]["courses"], colleges)
    if to:
        touched = [g for g in docs["articulations"]["articulations"] if g["course_id"] in set(to.values())]
        identities.refresh_leverage({"identities": known, "articulations": touched}, maps=[])
        every = docs["articulations"]["articulations"]
        docs["articulations"].update({"identities_with_articulations": len({g["course_id"] for g in every}),
                                      "records_with_nonempty_leverage": sum(1 for g in every if g.get("adoption_leverage_count")),
                                      "total_adoption_leverage": sum(g.get("adoption_leverage_count") or 0 for g in every)})
    return docs


def rehearse(p, tmp):
    """Build the course pages twice and compare every course's card, on today's numbers."""
    farm, was, now = (os.path.join(tmp, x) for x in ("kb_after", "before", "after"))
    for d in (farm, was, now):
        os.makedirs(d)
    docs, owned = copied(p, er.load_docs()), set(er.FILES.values())
    for name in os.listdir(HERE):
        if name not in owned | {k.split("/")[0] for k in KEYED}:
            os.symlink(os.path.join(HERE, name), os.path.join(farm, name))
    for name, f in er.FILES.items():
        with open(os.path.join(farm, f), "w", encoding="utf-8") as out:
            json.dump(docs[name], out, ensure_ascii=False)
    pat = re.compile(r"(?<![A-Za-z0-9])(" + "|".join(sorted(map(re.escape, p["alias"]), key=len, reverse=True)) + r")(?![A-Za-z0-9])")
    for f in KEYED:
        if os.path.exists(os.path.join(HERE, f)):
            os.makedirs(os.path.dirname(os.path.join(farm, f)), exist_ok=True)
            with open(os.path.join(farm, f), "w", encoding="utf-8") as out:
                out.write(pat.sub(lambda m: p["alias"][m.group(1)], two.read("kb/" + f)))
    kept = {q: two.read(q) for q in two.QUEUES}              # the export writes its queue files here whatever folder it is given
    import _assign_from_panel_dryrun as seam
    try:
        jobs = [subprocess.Popen([sys.executable, "-c", seam._EXPORT.format(root=ROOT)], env=dict(os.environ, UC_KB_DIR=k, UC_OUT_DIR=o),
                                 stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True) for k, o in ((HERE, was), (farm, now))]
        for j in jobs:
            _out, err = j.communicate()
            if j.returncode:
                raise SystemExit("the export failed: " + (err or "")[-800:])
    finally:
        for q, text in kept.items():
            if two.read(q) != text:
                two.write(q, text)
    return compared(two.pages(was), two.pages(now), p)


def compared(before, after, p):
    (rows_b, held_b), (rows_a, held_a) = before, after

    def where(held, alias):
        at = defaultdict(set)
        for card, cs in held.items():
            for c in cs:
                at[(c.get("c"), c.get("cn"), c.get("n"))].add(alias.get(card, card))
        return at
    was, now = where(held_b, p["alias"]), where(held_a, {})
    first = where(held_b, {})
    want = {c["control_number"]: c for c in p["courses"] if c["route"] != "stays"}
    ours = {k for k in first if k[1] in want and want[k[1]]["card"] in first[k]}
    on_its_c_id = {k for k in first if k[1] in want and k not in ours and want[k[1]]["official"]                # its page is the C-ID's, before and after
                   and not any(common_title.is_m_id(x) for x in first[k]) and now.get(k) == first[k]}
    ours |= {k for k in first if k[1] in want and not any(j[1] == k[1] for j in ours | on_its_c_id)}
    shown = {k[1] for k in ours | on_its_c_id}
    off = sorted({k[1] for k in ours if now.get(k) != {want[k[1]]["new_id"]}})
    went = {(k[0], c.get("t")): c_home for card, cs in held_b.items() for c in cs for k in [(c.get("c"), c.get("cn"))] if k[1] in want
            for c_home in [want[k[1]]["new_id"]]}
    title = {(c.get("c"), c.get("cn"), c.get("n")): c.get("t") for cs in held_b.values() for c in cs}
    second = sorted([k[1] or "", k[2] or "", sorted(now[k])] for k in was if k not in ours and now.get(k) not in (None, was[k])
                    and now[k] == {went.get((k[0], title[k]))})
    other = sorted([k[1] or "", k[2] or "", sorted(was.get(k, ())), sorted(now.get(k, ()))] for k in set(was) | set(now)
                   if k not in ours and was.get(k) != now.get(k) and [k[1] or "", k[2] or "", sorted(now.get(k, ()))] not in second)
    ids_b, ids_a = {r["id"] for r in rows_b}, {r["id"] for r in rows_a}
    bare = [{r["id"] for r in rows if not held.get(r["id"])} for rows, held in ((rows_b, held_b), (rows_a, held_a))]
    on_page = {r["id"]: r for r in rows_a}
    new = {e["new_id"]: e for e in p["groups"] if e.get("how") == "new number"}
    misread = sorted("%s reads %s classes and %s, and lists %d" % (k, on_page[k].get("members"), on_page[k].get("credit"), len(held_a.get(k, ()))) for k, e in new.items()
                     if k in on_page and (on_page[k].get("members") != len(held_a.get(k, ())) or on_page[k].get("credit") != e["standing"]["credit_status"]))
    names = sorted(r["now"] for r in p["names"] if r.get("title") and r["now"] in on_page and on_page[r["now"]]["title"] != r["title"]["after"])
    return {"_what": "The course pages built before and after the plan, on a copy. A re-coded common course counts as the same card.",
            "as_planned": not off and not other and not misread and not names,
            "new_homes_that_miscount_their_classes": misread, "titles_not_taken": names, "courses_that_move": len(want), "shown_on_the_pages": len(shown),
            "on_their_new_home": len(shown) - len(off) - len({k[1] for k in on_its_c_id}), "shown_on_their_c_id": sorted({k[1] for k in on_its_c_id}), "not_on_their_new_home": off,
            "other_courses_that_changed_common_course": other,
            "second_listings_that_follow_their_course": second,
            "other_courses_whose_common_course_is_re_coded": len({k for k in first if k[1] not in want and first[k] != was[k]}),
            "common_courses_before": len(ids_b), "common_courses_after": len(ids_a),
            "off_the_page": len({p["alias"].get(i, i) for i in ids_b} - ids_a), "new_on_the_page": len(ids_a - {p["alias"].get(i, i) for i in ids_b}),
            "left_with_no_course": sorted(bare[1] - {p["alias"].get(i, i) for i in bare[0]}),
            "listed_twice": sorted(i for i, n in Counter(r["id"] for r in rows_a).items() if n > 1 and i in ids_a - ids_b)}


# ---- the files -------------------------------------------------------------------------------------------------------
WHAT = ("Where each class of the ruled list goes at the next renumbering (kb/_course_subject_moves.py). Nothing here is applied, and each "
        "new number is a would-be number that nothing reserves: the apply plans again on its own day. `alias` names the common courses that "
        "take another number, `groups` the classes that go to another common course, `rows` the merge rows that carry them.")


def plan_text(p, kept):
    lists = {k: p[k] for k in ("recode", "groups", "to_read", "rows", "courses")}
    return two.lined(dict({"_what": WHAT, "_rekeyed_through": alias_chain.ALIAS_MAPS[-1]}, **kept,
                          **{k: v for k, v in p.items() if k not in lists}), **lists)


def one(c):
    return "%s %s, %s" % (c["college"], c["course"], c["title"])


def page(p, kept):
    """The one-page plan. Every figure comes from the plan file."""
    n, cs, dry, r, name = p["counts"], p["courses"], kept.get("dry_run") or {}, kept["recall"], disciplines()
    going = [c for c in cs if c["route"] != "stays"]
    line = {c["control_number"]: c for c in cs}
    L = ["---", 'title: "The ruled courses move to another common subject at the next renumbering"', "created: 2027-01-01", "updated: " + DAY,
         "tags: [plan, m-id, remint, subjects]", "kb-status: internal", "obsidian-folder: cpl-project-tracker/plans", "related:",
         '  - "[[coursecontrolnumber_remint]]"', '  - "[[mid_lifecycle]]"', "---", "", "# The ruled courses move at the next renumbering", "",
         "Sam typed in session on January 1, 2027, %s. "
         "Nothing has moved. Every new number below is a would-be number that nothing reserves: the apply plans again on its own day. "
         "`kb/_course_subject_moves.py` writes this page from `%s`; the ruled lists are %s." % ("; ".join("*%s*" % w for w, _slug in RULING), PLAN, " and ".join("`%s`" % f for f in LISTS.values())),
         "", "## Where the classes go", "",
         "%d classes go, from %d common courses: %d common courses move whole, and %d give some of their classes." % (
             len(going), n["common_courses_that_give"], n["move_whole"], n["give_some"]), "",
         "| Kind of class | Classes | Common courses | To | One real class |", "|---|---|---|---|---|"]
    kinds = defaultdict(list)
    for c in going:
        kinds[c["kind"]].append(c)
    for k, v in sorted(kinds.items(), key=lambda x: (-len(x[1]), x[0])):
        to = [name[t] for t, _n in Counter(c["to"] for c in v).most_common()]
        L.append("| %s | %d | %d | %s | %s |" % (k, len(v), len({c["card"] for c in v}), ", ".join(to[:3]) + (", and %d more" % (len(to) - 3) if len(to) > 3 else ""), one(v[0])))
    L += ["", "## What keeps a common course together", "",
          "- A common course that moves whole takes every class it holds on the day, one that joined since the ruling included (%d so far), and they "
          "all end on one common course. `splits()` in the plan's code stops the plan otherwise." % n["joined_since_the_ruling"],
          "- The classes of one common course that go to one subject stay together.",
          "- %d common courses take the new code; %d keep their number and the rest take the next free one." % (
              n["re_coded_common_courses"], n["re_coded_keep_their_number"]),
          "- %d groups of classes leave for a home of their own: %d earlier common courses stand again, and %d take a new number." % (
              n["groups_with_an_own_earlier_card"] + n["groups_with_a_new_number"], n["groups_with_an_own_earlier_card"], n["groups_with_a_new_number"]),
          "- %d homes are listed under a second subject too." % n["homes_with_a_second_subject"],
          "", "## The joins, each read by hand", "", "| Classes | Join | Alike |", "|---|---|---|"]
    for e in p["groups"]:
        if e["route"] == "join":
            L.append("| %s: %s%s | %s %s | %s of the classes say so; titles %.2f, descriptions %.2f |" % (
                e["from"][0], one(line[e["courses"][0]]), " and %d more" % (len(e["courses"]) - 1) if len(e["courses"]) > 1 else "", e["home"],
                e["home_title"] + (", which takes the title %s" % e["home_takes_the_title"] if e.get("home_takes_the_title") else ""),
                e["said_so"], e["read"]["title"], e["read"]["description"]))
    L += ["", "## Every class leaves, for two subjects", ""]
    for x in p["recode"]:
        if x["why"].startswith("every class"):
            parts = Counter((c["to"], c["new_id"]) for c in cs if c["card"] == x["card"])
            L.append("- %s %s: %s. Its number goes with %s." % (x["card"], x["title"], ", ".join("%d to %s" % (v, k[0]) for k, v in parts.most_common()), x["to"]))
    o = p["offers"]
    L += ["", "## The credit on file", "",
          "%d records travel with their common course. %d more follow a class that leaves by itself, and %d stay." % (
              n["credit_records_that_travel"], n["credit_records_that_move_with_a_course"], n["credit_records_that_stay"]), "",
          "A record is offered to the colleges whose classes stand on its common course. Counted that way, offers go from %s to %s: %d records lose some, each because its common "
          "course was ruled to give up classes." % (format(o["before"], ","), format(o["after"], ","), sum(x["after"] < x["before"] for x in o["records"])), "",
          "| Credit record | Offers before | After | Why |", "|---|---|---|---|"]
    L += ["| %s, %s | %d | %d | %s |" % (x["exhibit"], x["credential"], x["before"], x["after"], x["why"][0].upper() + x["why"][1:])
          for x in o["records"] if x["before"] != x["after"]]
    L += ["", "## How sure a join is", "",
          "The matcher reads titles and catalog descriptions, never units or TOP codes. On %(asked)s courses already settled, with their own "
          "college taken off the card, it was right %(right)s times, wrong %(wrong)s (%(wrong_percent_of_answers)s percent of its answers) "
          "and gave no answer %(no_answer)s times. With the right card taken away altogether it still answered %(card_away_answered)s times "
          "(%(card_away_percent)s percent); some of those are the same course on two cards." % r,
          "", "%d groups have a near common course in their new subject and did not join it. `to_read` in the plan file holds both descriptions side by side: %s."
          % (len(p["to_read"]), "; ".join("%s %s beside %s %s" % (x["common_course"], x["title"], x["maybe"], x["maybe_title"]) for x in p["to_read"]))]
    stay = [c for c in cs if c["route"] == "stays"]
    L += ["", "## Classes of the list that stay", "", "; ".join("%s (%s)" % (one(c), c["reason"]) for c in stay) + "." if stay else "None."]
    L += ["", "## Common courses that stay by name", ""] + ["- %s. %s." % (k, v) for k, v in STAYS_WHOLE.items()]
    L += ["", "## Three courses that follow the December answers", "", "`%s` governs these rows, and the common course above that stays by name." % DECEMBER, ""]
    for k, v in sorted(Counter((c["card"], name[c["to"]], "the whole common course" if c["how"] == "whole" else one(c)) for c in going if c["kind"] == "Answered in December").items()):
        L.append("- %s: %s, to %s (%d class%s)." % (k[0], k[2], k[1], v, "" if v == 1 else "es"))
    L += ["", "## Held for a person", "", "Three classes of one nurse aide series stay until a person confirms them. Only the college's own course code says nurse aide.", ""]
    L += ["- %s (%s): %s." % (one_, k, why) for k, one_, why in HELD]
    if dry:
        L += ["", "## The dry run", "",
              "The course pages were built before and after on a copy. %(shown_on_the_pages)d of the %(courses_that_move)d classes are on the pages and "
              "%(on_their_new_home)d reach their planned home. " % dry
              + "%d more carry a C-ID or a common course number: their common course moves, and the page shows them on that number before and after. " % len(
                  dry["shown_on_their_c_id"])
              + "%d other classes changed common course. " % len(dry["other_courses_that_changed_common_course"])
              + "%d second listings of a class follow it. " % len(dry["second_listings_that_follow_their_course"])
              + "No common course is left without a class or listed twice." * (not dry["left_with_no_course"] and not dry["listed_twice"])]
    L += ["", "## Steps, each with its undo", "",
          "1. **Read the live saves** (`kb/_course_subject_moves_apply.py --select`), file the standing rulings (the playbook's *File the live rulings "
          "first*), then run `--plan --live` and `--dry-run` again. Undo: none needed, nothing live changes.",
          "2. **Plan the apply** with `kb/_course_subject_moves_apply.py --fresh-read`: it writes the map, the live SQL with its undo, and the "
          "order of the land in `kb/course_subject_moves_out/%s/report.md`. Undo: delete the branch." % DAY,
          "3. **Re-key the five identity files in one commit** with the map registered in `kb/alias_chain.py`, then "
          "`kb/_post_apply_chain.py`, the flag builders and the SkyView rebuild (`--apply`). Undo: `--undo`, from `rollback.json` alone.",
          "4. **Write the live rows**, then re-key them: the migration first, since it names the numbers of before the re-key, then "
          "`supabase-rekey.yml`. Undo: the undo map first, then the migration's rollback.",
          "5. **Run the daily build, then** the C-ID pattern folds refresh, and one live SELECT on the receipt. Undo: the next daily build "
          "after steps 3 and 4 are undone.", ""]
    return "\n".join(L)


def build(live=None):
    rows, texts = listed(), __import__("_card_descriptions").coci_descriptions()
    src = two.sources()
    src["names"] = {two.number(d["control_number"]): {x["title"].strip().lower() for x in d["courses"]}
                    for d in json.loads(two.read("kb/coci_duplicate_control_numbers.json"))["duplicates"]}
    body = two.read("coci_lookup_data.js")
    states = json.loads(body[body.index("=", body.index("window.")) + 1:].strip().rstrip(";"))
    said, src["course"] = {}, {}
    for r in states["rows"]:
        said.setdefault(two.number(r[1]), (r[4], states["colleges"][r[0]]))
        src["course"].setdefault(two.number(r[1]), "%s %s" % (r[2], r[3]))
    for r in rows:
        said.setdefault(r["control_number"], (r["title"], r["college"]))
    for a in course_list.additions():
        cn = two.number(a["CourseControlNumber"])
        said.setdefault(cn, (a["CourseTitle"], a["College"]))
        src["course"].setdefault(cn, "%s %s" % (a["Subject"], a["Course_Number"]))
    src["college"] = {cn: v[1] for cn, v in said.items()}
    src["listed"] = {two.number(r[1]): (r[6], r[5]) for r, _added in course_list.rows()}
    src["minted"] = {**json.loads(two.read("kb/coci_minted_singletons.json"))["courses"], **json.loads(two.read("kb/coci_minted_courses.json"))["courses"]}
    p = route(rows, src, said, texts, live, shown_on_an_official())
    held, by = defaultdict(list), defaultdict(list)
    need = {r["subject_to"] for r in rows}
    for (cn, _rec), card in src["cards"].everywhere().items():
        if card.split(" ")[0] in need and is_home(card):
            held[card].append(cn)
    for card in held:
        by[card.split(" ")[0]].append(card)
    return p, {"recall": recall(Matcher(held, {cn: said[cn] for v in held.values() for cn in v if cn in said}, texts), by),
               "_read": {two.OVERLAY + " synced": src["synced_at"], "live rows read": (live or {}).get("read_at")}}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    for flag in ("--plan", "--dry-run", "--select", "--check"):
        ap.add_argument(flag, action="store_true")
    for name in ("--live", "--tmp"):
        ap.add_argument(name)
    a = ap.parse_args(argv)
    if a.check:
        p = json.loads(two.read(PLAN))
        bad = plan_problems(listed(), p) + splits(p, held_on(two.sources()["cards"]))
        if two.read(PAGE) != page(p, p):
            bad.append("%s is not the page the plan writes" % PAGE)
        print("\n".join(bad) or "the list and the plan agree: %d classes" % len(p["courses"]))
        return 1 if bad else 0
    if a.select:
        print(select(json.loads(two.read(PLAN))))
        return 0
    if a.plan:
        p, kept = build(saved_rows(json.load(open(a.live, encoding="utf-8"))) if a.live else None)
        bad = plan_problems(listed(), p) + splits(p, held_on(two.sources()["cards"]))
        if bad:
            raise SystemExit("not written, the plan is wrong:\n" + "\n".join(bad[:20]))
        two.write(PLAN, plan_text(p, kept))
        two.write(PAGE, page(p, kept))
        print(json.dumps(dict(p["counts"], recall=kept["recall"], stays=p["stays"]), indent=1))
        return 0
    if a.dry_run and a.tmp:
        p = json.loads(two.read(PLAN))
        p["dry_run"] = rehearse(p, a.tmp)
        kept = {k: p.pop(k) for k in ("recall", "_read", "dry_run")}
        p = {k: v for k, v in p.items() if not k.startswith("_")}
        two.write(PLAN, plan_text(p, kept))
        two.write(PAGE, page(p, kept))
        print(json.dumps({k: v if not isinstance(v, list) else (len(v), v[:6]) for k, v in kept["dry_run"].items()}, indent=1))
        return 0 if kept["dry_run"]["as_planned"] else 1
    ap.error("say --plan, --dry-run --tmp DIR, --select or --check")


if __name__ == "__main__":
    sys.exit(main())
