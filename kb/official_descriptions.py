#!/usr/bin/env python3
"""The description a common course shows: the official text whenever it carries a C-ID or a common course number (CCN).

Sam, 2026-12-27: "on the course descriptions, any time there is a CID or CCN, we just go with the official text. We only need to draft
descriptions for MIDs and standalones."

The one place the rule stands. The dashboard's builder asks choose() for every row of unified_courses_details.js, which the Courses List (its
Move table), Gather and the Commons course list read; SkyView's outline reads the same two files in the browser (olOfficial in
prototype/ccr_universe.js). A script that drafts a description asks official() first and drafts nothing where it answers.

THE OFFICIAL TEXT, word for word:
  C-ID   kb/reference/cid_descriptors.json   the approved descriptor's description
  CCN    kb/reference/ccn_courses.json       the template's description, Part 1 (Identical and Required), read by kb/_read_ccn_templates.py
Not among them: kb/reference/coci_courses.json, whose `description` is the most common college catalog text under a number. The pages showed that
text under the label "C-ID" until this rule.

AN M-ID shows the description a person saved, else a draft (kb/drafted_descriptions.json, always labeled a draft), else the college text it had.

A row whose id carries two numbers ("CHEM 150, CHEM 160 S") shows both texts, each led by its number. A C-ID or CCN with no official text on
file keeps the text it had and is labeled NO_OFFICIAL, never as official; the build prints those by name.

A COLLEGE'S TEXT passes through kb/description_text.py on its way to the page: raw codes out, and the opening lines that are not the course
(number and title, prerequisite, units, hours) taken off. An official text, a draft and a person's text stay word for word.
"""
import json
import os

import description_text

REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reference")
NUMBERED = ("C-ID", "CCN-ID")   # the id_system of a row that carries an official number
CID = "C-ID descriptor, the official text word for word"
CCN = "Common course number (CCN) template, the official text word for word"
EACH = "The official text of each number, word for word"
NO_OFFICIAL = "College catalog text; no official text is on file for this number"
CURATED = "curated"   # the builder's word for a description a person saved in the Commons
DRAFT = "Draft from %d college catalog texts, for faculty to revise"
DRAFTS = os.path.join(os.path.dirname(REF), "drafted_descriptions.json")   # kb/draft_descriptions.py writes it
_drafted = {}


def _key(number):
    return " ".join(str(number or "").split()).upper()


def _read(ref, name):
    """A file that is not there holds nothing (the test seam's small folders). A file that is there and broken stops the build."""
    path = os.path.join(ref, name)
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def load(ref=REF):
    """{number: {"d": the official text, "s": which text it is}}."""
    cids, ccns = _read(ref, "cid_descriptors.json"), _read(ref, "ccn_courses.json")
    table = {_key(d["descriptor"]): {"d": d["description"], "s": CID} for d in cids.get("descriptors", []) if d.get("description")}
    table.update({_key(c["ccn"]): {"d": c["description"], "s": CCN}
                  for c in ccns.get("courses", []) + ccns.get("templates_only", []) if c.get("description")})
    return table


def official(course_id, table):
    """The official text for a course id, or None."""
    key = _key(course_id)
    if key in table:
        return dict(table[key])
    numbers = [n.strip() for n in key.split(",")]
    if len(numbers) > 1 and all(n in table for n in numbers):
        return {"d": "\n\n".join("%s: %s" % (n, table[n]["d"]) for n in numbers), "s": EACH}
    return None


def _today(doc):
    """The drafts under today's ids. The store names the last re-mint its ids know; a later one is followed (kb/alias_chain.py), and where two
    courses became one, the draft that stands on more texts is kept."""
    drafts, through = doc.get("drafts") or {}, doc.get("ids_through")
    if not through:
        return drafts
    import alias_chain
    maps, out = alias_chain.load_maps(alias_chain.pending_maps([], baseline_through=through)[0]), {}
    for old, one in drafts.items():
        i = alias_chain.resolve_id(old, maps) if maps else old
        if i and (i not in out or len(one["from"]) > len(out[i]["from"])):
            out[i] = one
    return out


def drafted(path=DRAFTS):
    """{M-ID: {"d", "s"}} of the drafted descriptions, each labeled a draft with the number of college texts behind it."""
    if path not in _drafted:
        doc, now = _read(*os.path.split(path)), {}
        for i, one in _today(doc).items():
            now[i] = {"d": (one["d"] + " " + (one.get("also") or "")).strip(), "s": DRAFT % len(one["from"]), "from": one["from"]}
        _drafted[path] = now
    return _drafted[path]


def stands(numbers, here):
    """A draft speaks for a card while two thirds of the courses it was written from are still on it. A move can take them away: a card that kept
    only its appraisal courses read *the management of real property* until its draft was written again (S880, 2026-12-29)."""
    return not numbers or 3 * sum(n in here for n in numbers) >= 2 * len(numbers)


def choose(course_id, id_system, table, fallback, drafts=None, here=None):
    """What a course shows: the official text; on an M-ID a description a person saved, then the draft; else `fallback` ({"d", "s"} or None) with its
    codes and opening lines off, relabeled when the course carries an official number. `here`: a call that names the control numbers on the card
    now; a draft whose courses have left it waits for `python3 kb/draft_descriptions.py pages DIR stale`."""
    said = official(course_id, table)
    if said:
        return said
    if id_system in NUMBERED:   # an official number never takes a draft, its text on file or not
        said = description_text.show(course_id, fallback)
        return said and {"d": said["d"], "s": NO_OFFICIAL}
    draft = (drafted() if drafts is None else drafts).get(course_id) if id_system == "M-ID" else None
    if draft and not (fallback and fallback.get("s") == CURATED) and (here is None or stands(draft.get("from"), here())):
        return {"d": draft["d"], "s": draft["s"]}
    return description_text.show(course_id, fallback)   # a person's text comes back as it was saved
