#!/usr/bin/env python3
"""The 551 credit courses that move to another common subject at the next renumbering: the ruled list, a route for each, a dry run.

Sam typed in session on January 1, 2027, 8:13 AM Pacific: "Move all 551" (r-move-551-courses-at-next-renumbering-sam-2027-01-01).
Each is a course whose common course (M-ID) sits under one subject while two separate reads of the course agree on another. This
file moves nothing: it mints and retires no id, writes no identity file, no alias map and no SQL.

  python3 kb/_course_subject_moves.py --list --read READ.csv   write the list, and the 187 courses it must never name
  python3 kb/_course_subject_moves.py --plan                   route every course on today's ids; write the plan and its page
  python3 kb/_course_subject_moves.py --dry-run --tmp DIR      build the course pages before and after on a copy, and compare
  python3 kb/_course_subject_moves.py --select                 the one read of the live rows a person saved (its answer is --live's)
  python3 kb/_course_subject_moves.py --plan --live READ.json  the same plan, with those saves
  python3 kb/_course_subject_moves.py --check [--read READ.csv]  fail when the committed list and plan disagree

THE ROUTES
  recode  every course on the common course goes to the same new subject, so the common course takes the new code. It keeps its
          number where that number is free. The same for a common course that a standing ruling already moves whole
          (kb/reference/misfile_rulings.json).
  join    part of the common course leaves, and one in the new subject already teaches the same course: a merge_into row.
  mint    part leaves and the new subject has no home for it. Where the course's own earlier card was folded away, that card stands
          again under the new code (`own earlier card`); else it takes a new number. Courses that teach the same course share one.
  stays   with its reason: a C-ID or a common course number, a person's save, a control number that is missing or names two courses.

THE MATCHER behind join reads the title and the catalog description, never units or TOP codes. It answers only when a course of
ANOTHER college on the card has the same title words and a description at SAME_TITLE or closer, or half the title words and a
description at NEAR_TEXT or closer, and no second card comes within MARGIN. recall() measures it on courses already settled: every
course of the same college is taken off the course's card first. Rule 7: docs/coursecontrolnumber_remint.md governs the apply.
"""
import argparse
import csv
import hashlib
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
import _identities_rebuild as identities  # noqa: E402  (derive_entry, refresh_leverage: a card's colleges, and who could adopt)
import _mid_outcomes_compare as outcomes  # noqa: E402  (Space, stems_of, levels_differ)
import _two_course_moves as two  # noqa: E402  (sources, Cards, stays, rows_for, pages)
import alias_chain  # noqa: E402
import common_title  # noqa: E402

DAY = "2027-01-01"
STEM = "kb/reference/course_subject_moves_" + DAY
LIST, APART, PLAN = STEM + ".csv", STEM + "_not_covered.csv", STEM + "_plan.json"
PAGE = "docs/plans/move_551_courses_plan.md"
READ_SHA = "77be871c63636fa1adc9cd7171ddb3aa2166a7903400f2a27e8f45a310e21d81"
LIST_SHA = "5f6634177114f098527d1bc0e71fe80be6db395f8016f6ce32822b432a9bc510"
IDS_THROUGH = "kb/misfile_remint_out/2026-12-22/apply/alias_map.json"    # the newest re-mint when the list was read
ROUTES = ("recode", "join", "mint", "stays")
COLUMNS = ("college", "local_code", "course_number", "title", "control_number", "common_course", "subject_from", "subject_to", "batch",
           "active_in_state_list")
SAME_TITLE, NEAR_TITLE, NEAR_TEXT, MARGIN = 0.2, 0.5, 0.9, 0.2
SAMPLE = 150                                                             # courses of each subject in the recall test
COHORT = "course-subject-moves@bot"
CREDIT_STAMP = "_course_subject_move_credit_from"
OPEN = {"medical terminology": r"medical term", "artificial intelligence": r"artificial intell|\bAI\b",
        "CNC": r"\bCNC\b", "heart rhythm": r"rhythm|dysrhythm|arrhythm|\bE[CK]G\b|electrocardio"}


def key(r):
    return "|".join(r[k] for k in COLUMNS)


def table(rows, columns):
    out = io.StringIO()
    w = csv.DictWriter(out, columns, lineterminator="\n", extrasaction="ignore")
    w.writeheader()
    w.writerows(rows)
    return out.getvalue()


def listed(rel=LIST):
    return list(csv.DictReader(io.StringIO(two.read(rel))))


# ---- the list --------------------------------------------------------------------------------------------------------
def from_read(path):
    """(the list, the courses kept apart) from the read. Another file than the one that was ruled on stops the run."""
    raw = open(path, "rb").read()
    if hashlib.sha256(raw).hexdigest() != READ_SHA:
        raise SystemExit("%s is not the read the ruling names" % path)
    rows = {"agree": [], "disagree": []}
    for r in csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))):
        if r["agrees_with_sky"] == "no" and r["sky_read"] in rows:
            rows[r["sky_read"]].append({
                "college": r["college"], "local_code": r["local_code"], "course_number": r["course_number"], "title": r["course_title"],
                "control_number": two.number(r["control_number"]), "common_course": r["current_mid"],
                "subject_from": r["current_mid_discipline"], "subject_to": r["sky_pick"], "batch": r["batch"],
                "active_in_state_list": {"y": "yes", "n": "no"}[r["active_coci"]]})
    return rows["agree"], rows["disagree"]


def list_problems(rows, apart):
    """What is wrong with the committed list. It reads the two committed files alone."""
    bad = []
    if len(rows) != 551:
        bad.append("the list holds %d courses, and 551 were ruled on" % len(rows))
    said = hashlib.sha256("\n".join(map(key, rows)).encode("utf-8")).hexdigest()
    if said != LIST_SHA:
        bad.append("the list is not the one the read gives (%s)" % said)
    both = {r["control_number"] for r in rows} & {r["control_number"] for r in apart}
    bad += ["%s is on the list, and the two reads differ on it" % cn for cn in sorted(both)]
    if len(apart) != 187:
        bad.append("the courses kept apart number %d, not 187" % len(apart))
    return bad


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
        out |= {r["course_id"] for r in listed("kb/reference/courses_rulings_%s.csv" % f) if r["kind"] == "bulk"}
    return out | {r["course_id"] for r in listed("kb/reference/courses_rulings_saved_live_2026-12-27.csv")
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
        if (code, num) == (r["local_code"], r["course_number"]) and to != r["subject_to"] and college(where) == college(r["college"]):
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


def route(rows, src, said, texts, live=None, shown=()):
    """-> the plan. Nothing is written here. `said` is {control number: (title, college)}; `shown`, shown_on_an_official()."""
    cards, maps = src["cards"], alias_chain.load_maps(alias_chain.pending_maps(None, baseline_through=IDS_THROUGH)[0])
    courses, seen = [], Counter(r["control_number"] for r in rows)
    person, placed = saved_by_person(live, maps)
    for i, r in enumerate(rows):
        cn, card = r["control_number"], alias_chain.resolve_id(r["common_course"], maps)
        c = {"line": i + 2, "control_number": cn, "college": r["college"], "course": "%s %s" % (r["local_code"], r["course_number"]),
             "title": r["title"], "card": card, "to": r["subject_to"], "official": src["official"].get(cn)}
        why, record = two.stays(c, {"card": card, "home": {}}, src)
        if not why and cn in shown:
            why = "the course pages already show it on %s, and a course with a C-ID never moves" % shown[cn]
        why = why or person.get("CN:" + cn) or person.get(card) or put_elsewhere(r, placed)
        if not why and seen[cn] > 1 and any(x["control_number"] == cn and x["route"] != "stays" for x in courses):
            why = "the list names it twice, and it moves once"
        courses.append(dict(c, record=record, route="stays" if why else None, reason=why))
    going = {c["control_number"]: c for c in courses if c["route"] is None}
    on, gone_from = defaultdict(set), defaultdict(list)
    for (cn, _rec), card in cards.everywhere().items():
        on[card].add(cn)
    for c in going.values():
        gone_from[c["card"]].append(c)
    nameless = {card for card, cns in cards.own.items() if "" in cns or None in cns}
    whole, _split = rulings_on(gone_from)

    # 1. the whole cards
    recode = {}
    for card, cs in gone_from.items():
        parts = Counter(c["to"] for c in cs)
        stay = on[card] - {c["control_number"] for c in cs}
        code, why = None, None
        if card in whole and whole[card]["codes"][0] in parts:
            code, why = whole[card]["codes"][0], "the ruling of %s moves the whole common course" % whole[card]["date"]
        elif not stay and card not in nameless:
            if len(parts) == 1:
                code, why = next(iter(parts)), "every course on it goes to this subject"
            else:
                own = {two.number(x) for x in cards.own.get(card, ())}
                code = max(parts, key=lambda t: (sum(c["to"] == t and c["control_number"] in own for c in cs), parts[t], t))
                why = "every course leaves, for two subjects: the number stays with the part that holds its first course"
        if code:
            recode[card] = {"card": card, "title": cards.title(card), "to": code, "why": why, "courses": sum(c["to"] == code for c in cs),
                            "others_on_it": len(stay)}
            for c in cs:
                if c["to"] == code:
                    c["route"], c["home"] = "recode", card
    honors = {h: b for h, b in two.honors_of.honors_map(cards.saved, live=set(cards.titles)).items() if b in recode}

    # 2. the parts that leave: courses of one card that teach the same course stay together
    left = [c for c in going.values() if not c["route"]]
    moving = {c["control_number"] for c in going.values()}
    need = {c["to"] for c in courses}
    held, by_subject = {}, {code: [] for code in need}
    for card, cns in on.items():
        code = recode[card]["to"] if card in recode else card.split(" ")[0]
        stay = sorted(cns if card in recode else cns - moving)
        if code in need and is_home(card) and stay:
            held[card] = stay
            by_subject[code].append(card)
    m = Matcher(held, {cn: said[cn] for cn in {x for v in held.values() for x in v} | {c["control_number"] for c in going.values()}
                       if cn in said}, texts)

    def together(a, b):
        p = m.pair(a["control_number"], b["control_number"])
        if not p or a["to"] != b["to"]:
            return False
        return (p[0] >= NEAR_TITLE or p[1] >= NEAR_TEXT) if a["card"] == b["card"] else same_course(*p)
    groups = []
    for c in sorted(left, key=lambda c: c["line"]):
        mine = [g for g in groups if any(together(c, x) for x in g)]
        groups = [g for g in groups if g not in mine] + [[x for g in mine for x in g] + [c]]
    groups.sort(key=lambda g: min(c["line"] for c in g))

    # 3. a home for each group
    planned, to_read = [], []
    for g in groups:
        code = g[0]["to"]
        found = [(near(m, c["control_number"], by_subject[code]), c) for c in g]
        homes = {answer(f) for f, _c in found} - {None}
        # sections of one college's course: the other half may sit on a card that is re-coded in this same plan
        twins = {card for card in by_subject[code] if card in recode for o in held[card] for c in g
                 if m.said[o][1] == c["college"] for p in [m.pair(c["control_number"], o)] if p and p[0] >= 0.999 and p[1] >= NEAR_TEXT}
        pick = homes or twins
        entry = {"to": code, "courses": [c["control_number"] for c in g], "from": sorted({c["card"] for c in g})}
        if len(pick) == 1:
            home = next(iter(pick))
            best = next((f[0] for f, _c in found if answer(f) == home), None)
            entry.update(route="join", home=home, home_title=cards.title(home), re_coded_first=home in recode,
                         read={"title": round(best[1], 2), "description": round(best[2], 2), "beside": best[3]} if best else
                         {"sections_of_one_college": True})
        else:
            own = [r for r in {c["record"] for c in g} if is_home(r) and r not in recode and r != next(c["card"] for c in g if c["record"] == r)
                   and set(cards.carried(r)) <= {c["control_number"] for c in g} and cards.carried(r)]
            own.sort(key=lambda r: (-len(cards.carried(r)), r))
            entry.update(route="mint", home=own[0] if own else None, how="own earlier card" if own else "new number",
                         title=Counter(c["title"] for c in g).most_common(1)[0][0])
            close = max((f[0] for f, _c in found if f), default=None, key=lambda r: (r[1] + r[2], r[0]))
            if len(pick) > 1 or (close and (close[1] >= 0.999 or close[1] + close[2] >= 1.1)):
                c = next(c for f, c in found if f and f[0] == close)
                to_read.append({"control_number": c["control_number"], "college": c["college"], "course": c["course"], "title": c["title"],
                                "description": (texts.get(c["control_number"]) or "")[:500], "maybe": close[0],
                                "maybe_title": cards.title(close[0]), "beside": "%s (%s)" % m.said[close[3]], "beside_description":
                                (texts.get(close[3]) or "")[:500], "titles": round(close[1], 2), "descriptions": round(close[2], 2)})
        for c in g:
            c["route"] = entry["route"]
        planned.append(entry)
    return number(courses, recode, honors, planned, to_read, cards, m, by_subject, src)


def number(courses, recode, honors, planned, to_read, cards, m, by_subject, src):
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
        new[card] = alloc.place(card, moves[card], prefer_keep=False, reason="course subject moves")
        new[card] = (new[card][0], "next free number")
    for h, base in honors.items():
        new[h] = (new[base][0] + "H", "moves with its base")
    for card, r in recode.items():
        r["new_id"], r["how"] = new[card]
    by_cn = {c["control_number"]: c for c in courses if c["route"] != "stays"}
    for e in planned:
        if e["route"] == "mint":
            if e["home"]:
                e["new_id"] = new[e["home"]][0]
            else:
                colleges = {by_cn[cn]["college"] for cn in e["courses"]}
                e["new_id"] = alloc.place("MISC M1001" if len(colleges) > 1 else "MISC M10AA", e["to"], prefer_keep=False)[0]
        else:
            e["new_id"] = new[e["home"]][0] if e["home"] in new else e["home"]
        for cn in e["courses"]:
            by_cn[cn]["home"] = e["home"] or e["new_id"]
    for c in courses:
        if c["route"] == "recode":
            c["new_id"] = new[c["card"]][0]
        elif c["route"] != "stays":
            c["new_id"] = new[c["home"]][0] if c["home"] in new else c["home"]
    for card, r in recode.items():                                       # a card in the new subject that may teach the same course
        twins = {answer([x for x in near(m, c["control_number"], by_subject[r["to"]]) if x[0] != card]) for c in courses
                 if c["route"] == "recode" and c["card"] == card} - {None}
        r["same_course_as"] = sorted({new[t][0] if t in new else t for t in twins})
    return finish(courses, recode, planned, to_read, {k: v[0] for k, v in new.items() if v[0] != k}, cards, src)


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


def finish(courses, recode, planned, to_read, alias, cards, src):
    going = {c["control_number"]: dict(c, number=0) for c in courses if c["route"] in ("join", "mint")}
    rows = two.rows_for(going, [], cards)
    on, off, bulk = Counter(cards.everywhere().values()), Counter(c["card"] for c in going.values()), bulk_approved()
    travels = {card: sum(len(src["credit"].get(r, ())) for r in {rec_ for (_cn, rec_), at in cards.everywhere().items() if at == card}
                         | {card}) for card in recode}
    for card, r in recode.items():
        r.update(exhibits=travels[card], approved_in_bulk=card in bulk)
    carried = {r["course_id"] for r in rows if not r["course_id"].startswith("CN:")}
    goes = sorted({(rec_, c["college"], c["new_id"]) for c in going.values() for rec_ in [c["record"]] if rec_ in carried and src["credit"].get(rec_)})
    credit = credit_of([c for c in going.values() if c.get("row", "").startswith("CN:")], src["credit"])
    for c in courses:
        c["approved_in_bulk"] = c["card"] in bulk
        c["topic_open"] = next((t for t, pat in OPEN.items() if c["route"] != "stays" and re.search(pat, c["title"], re.I)), None)
    n = Counter(c["route"] for c in courses)
    plan = {
        "counts": {
            "courses": len(courses), **{r: n[r] for r in ROUTES}, "common_courses_that_give": len({c["card"] for c in courses if c["route"] != "stays"}),
            "re_coded_common_courses": len(recode), "re_coded_keep_their_number": sum(r["how"] == "kept number" for r in recode.values()),
            "join_homes": len({e["home"] for e in planned if e["route"] == "join"}),
            "mint_homes": sum(e["route"] == "mint" for e in planned),
            "mint_homes_from_an_own_earlier_card": sum(e.get("how") == "own earlier card" for e in planned),
            "mint_homes_with_a_new_number": sum(e.get("how") == "new number" for e in planned),
            "merge_rows": len(rows), "merge_rows_by_kind": dict(Counter(r["kind"] for r in rows)),
            "on_common_courses_approved_in_bulk": sum(c["approved_in_bulk"] for c in courses),
            "common_courses_approved_in_bulk": len({c["card"] for c in courses if c["approved_in_bulk"]}),
            "credit_records_that_travel": sum(travels.values()) + sum(len(src["credit"][r]) for r in {g[0] for g in goes}),
            "credit_records_that_move_with_a_course": sum(r["moves"] for r in credit),
            "credit_records_that_stay": sum(not r["moves"] for r in credit), "a_person_reads": len(to_read), "ids_changed_now": 0},
        "stays": dict(Counter(re.sub(r"^(it carries|the course pages already show it on) .*", "it carries a C-ID or a common course number, or the course pages show it on one", re.sub(r"CCC\d+|[A-Z]{4} M\w{4}", "...", c["reason"]))
                              for c in courses if c["route"] == "stays")),
        "common_courses_left_empty": sorted(c for c in off if on[c] == off[c] and c not in recode),
        "common_courses_left_with_one": sorted(c for c in off if on[c] - off[c] == 1),
        "mostly_leave": [{"card": c, "title": cards.title(c), "leave": off[c], "on_it": on[c]} for c in sorted(off)
                         if on[c] > off[c] and off[c] * 2 > on[c]],
        "topics_open": dict(Counter(c["topic_open"] for c in courses if c["topic_open"])),
        "credit": credit}
    return dict(plan, alias=dict(sorted(alias.items())), recode=[recode[k] for k in sorted(recode)], groups=planned, to_read=to_read,
                rows=rows, courses=courses)


def plan_problems(rows, p):
    """What is wrong between the committed list and the committed plan."""
    bad, cs = [], p["courses"]
    if [(c["line"], c["control_number"], c["to"]) for c in cs] != [(i + 2, r["control_number"], r["subject_to"]) for i, r in enumerate(rows)]:
        bad.append("the plan does not hold the list's courses, one for one")
    bad += ["%s carries %s, and the plan moves it" % (c["control_number"], c["official"]) for c in cs if c["official"] and c["route"] != "stays"]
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
    for e in p["groups"]:
        if e.get("how") == "new number":                     # a catalog record; its courses reach it by their merge rows
            old = courses.get(by_cn[e["courses"][0]]["card"]) or docs["singletons"]["courses"].get(by_cn[e["courses"][0]]["card"]) or {}
            courses[e["new_id"]] = {"course_id": e["new_id"], "id_system": "M-ID", "ccn_id": None, "c_id": None, "common_title": e["title"],
                                    "subject_4letter": e["to"], "discipline": name[e["to"]], "credit_status": "Credit",
                                    "typical_units": old.get("typical_units"), "origin": "curator mint",
                                    "corroboration_members": len(e["courses"]), "subject_spread": 1,
                                    "source_college_count": len({by_cn[cn]["college"] for cn in e["courses"]}), "confidence": 0.9}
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
    shown = {k[1] for k in was if k[1] in want}
    off = sorted({k[1] for k in now if k[1] in want and now[k] != {want[k[1]]["new_id"]}} | {k[1] for k in was if k[1] in want and k not in now})
    went = {(k[0], c.get("t")): c_home for card, cs in held_b.items() for c in cs for k in [(c.get("c"), c.get("cn"))] if k[1] in want
            for c_home in [want[k[1]]["new_id"]]}
    title = {(c.get("c"), c.get("cn"), c.get("n")): c.get("t") for cs in held_b.values() for c in cs}
    second = sorted([k[1] or "", k[2] or "", sorted(now[k])] for k in was if k[1] not in want and now.get(k) not in (None, was[k])
                    and now[k] == {went.get((k[0], title[k]))})
    other = sorted([k[1] or "", k[2] or "", sorted(was.get(k, ())), sorted(now.get(k, ()))] for k in set(was) | set(now)
                   if k[1] not in want and was.get(k) != now.get(k) and [k[1] or "", k[2] or "", sorted(now.get(k, ()))] not in second)
    ids_b, ids_a = {r["id"] for r in rows_b}, {r["id"] for r in rows_a}
    bare = [{r["id"] for r in rows if not held.get(r["id"])} for rows, held in ((rows_b, held_b), (rows_a, held_a))]
    return {"_what": "The course pages built before and after the plan, on a copy. A re-coded common course counts as the same card.",
            "as_planned": not off and not other, "courses_that_move": len(want), "shown_on_the_pages": len(shown),
            "on_their_new_home": len(shown) - len(off), "not_on_their_new_home": off,
            "other_courses_that_changed_common_course": other,
            "second_listings_that_follow_their_course": second,
            "other_courses_whose_common_course_is_re_coded": len({k for k in first if k[1] not in want and first[k] != was[k]}),
            "common_courses_before": len(ids_b), "common_courses_after": len(ids_a),
            "off_the_page": len({p["alias"].get(i, i) for i in ids_b} - ids_a), "new_on_the_page": len(ids_a - {p["alias"].get(i, i) for i in ids_b}),
            "left_with_no_course": sorted(bare[1] - {p["alias"].get(i, i) for i in bare[0]}),
            "listed_twice": sorted(i for i, n in Counter(r["id"] for r in rows_a).items() if n > 1 and i in ids_a - ids_b)}


# ---- the files -------------------------------------------------------------------------------------------------------
WHAT = ("Where each of the 551 courses goes at the next renumbering (kb/_course_subject_moves.py). Nothing here is applied, and each new "
        "number is a would-be number that nothing reserves: the apply plans again on its own day. `alias` names the common courses that "
        "take another number, `groups` the courses that leave one, `rows` the merge rows that carry them.")


def plan_text(p, kept):
    lists = {k: p[k] for k in ("recode", "groups", "to_read", "rows", "courses")}
    return two.lined(dict({"_what": WHAT, "_rekeyed_through": alias_chain.ALIAS_MAPS[-1]}, **kept,
                          **{k: v for k, v in p.items() if k not in lists}), **lists)


def one(c):
    return "%s %s, %s" % (c["college"], c["course"], c["title"])


def page(p, kept):
    """The one-page plan. Every figure comes from the plan file."""
    n, cs, dry, r = p["counts"], p["courses"], kept.get("dry_run") or {}, kept["recall"]
    going = [c for c in cs if c["route"] != "stays"]
    first = {k: next(c for c in cs if c["route"] == k) for k in ROUTES}
    pairs = Counter((c["card"].split(" ")[0], c["to"]) for c in going)
    name = disciplines()
    L = ["---", 'title: "551 courses move to another common subject at the next renumbering"', "created: " + DAY, "updated: " + DAY,
         "tags: [plan, m-id, remint, subjects]", "kb-status: internal", "obsidian-folder: cpl-project-tracker/plans", "related:",
         '  - "[[coursecontrolnumber_remint]]"', '  - "[[mid_lifecycle]]"', "---", "", "# 551 courses move at the next renumbering", "",
         "Sam typed in session on January 1, 2027, 8:13 AM Pacific: *\"Move all 551\"*. Nothing has moved. Every new number below is a would-be "
         "number that nothing reserves: the apply plans again on its own day. `kb/_course_subject_moves.py` writes this page from the plan "
         "file `%s`; the list is `%s`." % (PLAN, LIST), "", "## Where the courses go", "", "| Route | Courses | What happens | One real course |",
         "|---|---|---|---|"]
    said = {"recode": "The common course takes the new subject's code: %d common courses, %d keep their number and the rest take the next "
                      "free one." % (n["re_coded_common_courses"], n["re_coded_keep_their_number"]),
            "join": "The course joins one that already teaches it: %d homes, no new number." % n["join_homes"],
            "mint": "The course leaves for a home of its own in the new subject: %d homes, %d of them an earlier card that stands again under "
                    "the new code and %d a new number." % (n["mint_homes"], n["mint_homes_from_an_own_earlier_card"], n["mint_homes_with_a_new_number"]),
            "stays": "; ".join("%s (%d)" % (k, v) for k, v in p["stays"].items()) + "."}
    for k in ROUTES:
        c = first[k]
        L.append("| %s | %d | %s | %s: %s%s |" % (k, n[k], said[k][0].upper() + said[k][1:], one(c), c["card"],
                                                 "" if k == "stays" else " to " + c["new_id"]))
    L += ["", "## Largest groups", "", "| From | To | Courses | One real course |", "|---|---|---|---|"]
    for (a, b), k in pairs.most_common(12):
        c = next(c for c in going if (c["card"].split(" ")[0], c["to"]) == (a, b))
        L.append("| %s | %s (%s) | %d | %s |" % (a, name[b], b, k, one(c)))
    L += ["", "## What the common courses look like afterward", "",
          "- **Left empty:** %s. %d keep one course, for example %s." % (
              ", ".join(p["common_courses_left_empty"]) or "none", len(p["common_courses_left_with_one"]), p["common_courses_left_with_one"][0]),
          "- **Mostly leaving:** " + "; ".join("%s %s, %d of %d" % (m["card"], m["title"], m["leave"], m["on_it"]) for m in p["mostly_leave"])
          + ". The courses left behind were not on the list.",
          "- **Approved in bulk on December 26 and 27:** %d courses of the list, on %d common courses. %d of those common courses take a new "
          "code whole: %s. Their bulk approval names the old subject, so the apply retires that row with its copy kept." % (
              n["on_common_courses_approved_in_bulk"], n["common_courses_approved_in_bulk"], sum(x["approved_in_bulk"] for x in p["recode"]),
              ", ".join("%s %s" % (x["card"], x["title"]) for x in p["recode"] if x["approved_in_bulk"])),
          "- **Already ruled to move whole:** " + "; ".join("%s %s, with %d other courses (%s)" % (x["card"], x["title"], x["others_on_it"], x["why"])
                                                          for x in p["recode"] if x["others_on_it"]) + ".",
          "- **Credit on file:** %d records travel with their common course (for example %s). %d more stand on a common course that a listed "
          "course leaves by itself; the table below settles each one." % (
              n["credit_records_that_travel"], next(x["title"] for x in p["recode"] if x["exhibits"]), len(p["credit"])),
          "", "## The %d credit records a course leaves behind, one by one" % len(p["credit"]), "",
          "A record moves only when it names the same course of the same college: %d move with their course and %d stay. Each record that moves "
          "is then offered to the colleges that teach the new common course, which are fewer than those of the old one." % (
              n["credit_records_that_move_with_a_course"], n["credit_records_that_stay"]), "",
          "| Credit record | Course that leaves | Decision | Why |", "|---|---|---|---|"]
    L += ["| %s, %s | %s %s, %s | %s | %s |" % (x["exhibit"], x["credential"], x["college"], x["course"], x["course_title"],
                                              "moves, %s to %s" % (x["card"], x["goes_to"]) if x["moves"] else "stays on %s" % x["card"],
                                              x["why"][0].upper() + x["why"][1:]) for x in p["credit"]]
    L += ["", "## Settled before the land", "",
          "- **Nine courses not on the list travel with ARCH M1009 Advanced AutoCAD.** Sam moved the whole common course to Drafting/CADD on "
          "December 26, 2026, with Architecture as its second subject.",
          "- **Two travel with EDTC M1002 Adobe Illustrator Overview.** Sam, December 22, 2026, lightning round 2: *\"Y all\"* "
          "(`kb/reference/misfile_rulings.json`).",
          "- **San Joaquin Delta A-IND 77M, Air Conditioning, goes to HVAC.** On December 21, 2026, a session's split list "
          "(`kb/_misfile_split_list.py`, #5204) parted MANU M1016 by local department: Los Angeles Pierce A S T 7 to Automotive, Sacramento "
          "City MET 381 to HVAC, and this course stayed in Manufacturing Technology because its local code is A IND. Sam had ruled that mixed "
          "groups be split, not where this course goes, and no person placed it by hand. His *\"Move all 551\"* names it and is newer, so it stands.",
          "- **Modesto VETT 201 and VETT 202 stay where they are.** `kb/reference/course_list_additions.csv` already gives each a home: AGAS "
          "M10VK with ANSC 253 and AGAS M1129 with ANSC 254, the same courses under their earlier codes. Those two are not on the list, so a "
          "VETT home would part each course from its own earlier code.",
          "- **Allan Hancock's four lines (ET 189 twice, ET 389 twice) stay as they are.** They are codes with no title."]
    L += ["", "## How sure a join is", "",
          "The matcher reads titles and catalog descriptions, never units or TOP codes. On %(asked)s courses already settled, with their own "
          "college taken off the card, it was right %(right)s times, wrong %(wrong)s (%(wrong_percent_of_answers)s percent of its answers) "
          "and gave no answer %(no_answer)s times. With the right card taken away altogether it still answered %(card_away_answered)s times "
          "(%(card_away_percent)s percent); some of those are the same course on two cards. Most settled cards were joined by title in the "
          "first place, so the test favors titles." % r,
          "", "%d courses go to a home of their own although a near course exists. `to_read` in the plan file holds both descriptions side by "
          "side. Example: %s, beside %s." % (len(p["to_read"]), "%(college)s %(course)s, %(title)s" % p["to_read"][0], p["to_read"][0]["beside"])]
    if dry:
        L += ["", "## The dry run", "",
              "The course pages were built before and after on a copy. All %(courses_that_move)d courses are on the pages and "
              "%(on_their_new_home)d reach their planned home. " % dry
              + "%d other courses changed common course; %d ride along on a common course already ruled to move whole. " % (
                  len(dry["other_courses_that_changed_common_course"]), dry["other_courses_whose_common_course_is_re_coded"])
              + "%d second listing of a listed course follows it: %s. " % (len(dry["second_listings_that_follow_their_course"]), "; ".join(
                  "%s to %s" % (x[1], x[2][0]) for x in dry["second_listings_that_follow_their_course"]))
              + "No common course is left without a course or listed twice. The copy did not rebuild SkyView, the flags or the side by side."]
    L += ["", "## Steps, each with its undo", "",
          "1. **Read the live saves** (`--select`), file the standing rulings (the playbook's *File the live rulings first*), then run `--plan "
          "--live` and `--dry-run` again. Undo: none needed, nothing live changes.",
          "2. **Plan the apply** with `kb/_course_subject_moves_apply.py --fresh-read`: it writes the map, the live SQL with its undo, and the "
          "order of the land in `kb/course_subject_moves_out/2027-01-01/report.md`. Undo: delete the branch.",
          "3. **Re-key the five identity files in one commit** with the map registered in `kb/alias_chain.py`, then "
          "`kb/_post_apply_chain.py`, the flag builders and the SkyView rebuild (`--apply`). Undo: `--undo`, from `rollback.json` alone.",
          "4. **Write the live rows**, then re-key them: the migration first, since it names the numbers of before the re-key, then "
          "`supabase-rekey.yml`. Undo: the undo map first, then the migration's rollback.",
          "5. **Run the daily build, then** the C-ID pattern folds refresh, and one live SELECT on the receipt. Undo: the next daily build "
          "after steps 3 and 4 are undone.",
          "", "## Travel Services (TRVL to TOUR) in the same run", "",
          "It fits. A keep-number re-code is the same step, and no course on this list goes to or from Travel Services. Two things come "
          "first: the subject table's code changes from TRVL to TOUR in the same commit, and the 12 common courses take back the TOUR "
          "numbers they held until November 28, 2026, which the allocator otherwise reads as used. A 13th, TRVL M9115, came later and is "
          "outside the approved 12. Nothing was changed for it here.",
          "", "## What a person settles", "",
          "- The %d near courses in `to_read`." % len(p["to_read"]),
          "- Topics with no single home yet, on this list: %s. They move as listed." % (
              ", ".join("%s (%d, for example %s)" % (k, v, one(next(c for c in cs if c["topic_open"] == k))) for k, v in p["topics_open"].items()) or "none"),
          "- Whether Modesto's ANSC 253 and ANSC 254 go to VETT, and take VETT 201 and VETT 202 with them.", ""]
    return "\n".join(L)


def build(live=None):
    rows, texts = listed(), __import__("_card_descriptions").coci_descriptions()
    src = two.sources()
    body = two.read("coci_lookup_data.js")
    states = json.loads(body[body.index("=", body.index("window.")) + 1:].strip().rstrip(";"))
    said = {}
    for r in states["rows"]:
        said.setdefault(two.number(r[1]), (r[4], states["colleges"][r[0]]))
    for r in rows:
        said.setdefault(r["control_number"], (r["title"], r["college"]))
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
    for flag in ("--list", "--plan", "--dry-run", "--select", "--check"):
        ap.add_argument(flag, action="store_true")
    for name in ("--read", "--live", "--tmp"):
        ap.add_argument(name)
    a = ap.parse_args(argv)
    if a.list:
        rows, apart = from_read(a.read)
        two.write(LIST, table(rows, COLUMNS))
        two.write(APART, table(apart, COLUMNS))
        print("%d courses listed, %d kept apart" % (len(rows), len(apart)))
        return 0
    if a.check:
        rows, apart, p = listed(), listed(APART), json.loads(two.read(PLAN))
        bad = list_problems(rows, apart) + plan_problems(rows, p)
        if two.read(PAGE) != page(p, p):
            bad.append("%s is not the page the plan writes" % PAGE)
        if a.read and (rows, apart) != from_read(a.read):
            bad.append("the committed files are not the ones the read gives")
        print("\n".join(bad) or "the list and the plan agree: 551 courses")
        return 1 if bad else 0
    if a.select:
        print(select(json.loads(two.read(PLAN))))
        return 0
    if a.plan:
        p, kept = build(saved_rows(json.load(open(a.live, encoding="utf-8"))) if a.live else None)
        bad = plan_problems(listed(), p)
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
    ap.error("say --list, --plan, --dry-run --tmp DIR, --select or --check")


if __name__ == "__main__":
    sys.exit(main())
