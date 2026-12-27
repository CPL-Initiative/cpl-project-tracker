#!/usr/bin/env python3
"""kb/_synth_descriptions.py: the source texts a description is written from, and the machine check that holds it to them.

Run: python3 tests/synth_descriptions_test.py
"""
import collections
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "kb"))
import _synth_descriptions as S  # noqa: E402

ok = bad = 0


def check(name, good, got=""):
    global ok, bad
    ok, bad = ok + bool(good), bad + (not good)
    if not good:
        print("FAIL", name, got)


LONG = "Watercolor painting with attention to brushwork, color mixing, composition and critique of finished work. "
coci = {"C1": LONG + "3 units. Transfers to CSU.", "C2": LONG, "C3": "Short.", "C4": "Watercolor technique, paper preparation, washes, composition and the history of the medium in Asia and Europe."}
local = {("Delta", "C5"): {"description": "Watercolor practice in landscape and portrait, with composition, washes and a portfolio of finished paintings.", "public": True},
         ("Echo", "C6"): {"description": LONG + "Kept private by its college until the committee approves the new outline.", "public": False}}
members = [("Alpha", "C1"), ("Bravo", "C2"), ("Charlie", "C3"), ("Charlie", "C4"), ("Delta", "C5"), ("Echo", "C6"), ("Alpha ", "C2")]
got = S.sources(members, coci, {"C4", "C5"}, local)
check("one text a college, Active first, a short or a private one never", [(c, n) for c, n, _ in got] == [("Charlie", "C4"), ("Delta", "C5"), ("Alpha", "C1")], got)
check("⭐ two colleges with one text say it once", sum("brushwork" in t for _, _, t in got) == 1, got)
check("⭐ units and transfer leave a source text", not any(S.NOT_COURSE.search(t) for _, _, t in got), got)
check("a sample is spread over the list, never its first rows", S.spread(list(range(24)), 12) == list(range(0, 24, 2)) and S.spread([1, 2], 12) == [1, 2])
check("one course a subject, the one with the middle count of texts, and only with enough of them",
      S.choose({"ART 1": [0] * 5, "ART 2": [0] * 9, "ART 3": [0] * 30, "BIO 1": [0] * 6, "CHEM 1": [0] * 4}, 5) == ["ART 2", "BIO 1"])

SRC = {"1": "Watercolor brushwork, color mixing and composition. Critique of finished paintings.",
       "2": "Composition, brushwork and washes in watercolor. Critique.",
       "3": "Color mixing, composition and watercolor brushwork, with paper preparation.",
       "4": "Watercolor painting, composition and the history of the medium, with paper preparation."}
GOOD = {"id": "ART 2", "topics": [{"topic": "brushwork", "in": [1, 2, 3]}, {"topic": "composition", "in": [1, 2, 3, 4]}, {"topic": "paper preparation", "in": [3, 4]}],
        "description": "Watercolor painting with brushwork, color mixing and composition. " + "Critique of paintings, with composition and color mixing in watercolor. " * 3,
        "some_also": "Some colleges also include washes and the history of the medium."}
check("a description that keeps to its sources passes", S.judge(dict(GOOD, topics=[dict(t) for t in GOOD["topics"]]), SRC) == [], S.judge(dict(GOOD), SRC))


def broken(**kw):
    one = dict(GOOD, topics=[dict(t) for t in kw.pop("topics", GOOD["topics"])], **kw)
    return " | ".join(S.judge(one, SRC))


check("⭐ a topic cited to a source that does not say it is caught", "cites 4 sources" in broken(topics=[{"topic": "critique", "in": [1, 2, 3, 4]}]))
check("⭐ a topic few colleges teach is kept out of the main sentences", "in the main sentences with 1 of 4" in broken(topics=[{"topic": "washes", "in": [2]}], description=GOOD["description"] + " Washes."))
check("⭐ a word no source uses is caught", "sculpture" in broken(description=GOOD["description"] + " Sculpture.").replace("sculptur ", "sculpture ").replace("sculptur", "sculpture"), broken(description=GOOD["description"] + " Sculpture."))
check("the closing sentence keeps to the sources and to its opening", "no source uses" in broken(some_also="Some colleges also include pottery.") and "opens another way" in broken(some_also="A few include washes."))
check("a unit, an hour or a brand is caught", "limit or transfer word" in broken(description=GOOD["description"] + " 3 units.") and "brand" in broken(description=GOOD["description"] + " PhotoShop."))
check("a description too short or too long is caught", "words, outside" in broken(description="Watercolor brushwork and composition."))
check("⭐ eight words in a row from one college are caught", "eight words in a row from source 3" in broken(description=GOOD["description"] + " Color mixing, composition and watercolor brushwork, with paper preparation."))
check("a simple plural is its singular, and a word that ends in s keeps it", S.stem("maps") == S.stem("map") and S.stem("bass") == "bass" and S.stem("axis") == "axis")
check("a possessive is its noun, and a connecting word is no topic", S.content("children's health") == S.content("children health") and not S.content("studied along together"))

SHEETS = {"1": "Charts and pivot tables in a spreadsheet.", "2": "Charts, functions and pivot tables in a spreadsheet.", "3": "Pivot tables, charts and pivot charts in a spreadsheet.",
          "4": "Functions and charts in a spreadsheet."}
PIVOT = [{"topic": "charts", "in": [1, 2, 3, 4]}, {"topic": "pivot tables", "in": [1, 2, 3]}, {"topic": "pivot charts", "in": [3]}]


def sheets(words):
    return " | ".join(S.judge({"id": "X", "topics": [dict(t) for t in PIVOT], "description": words + " in a spreadsheet." * 9, "some_also": ""}, SHEETS))


check("⭐ two words there for topics most colleges share are not a third topic", "main sentences" not in sheets("Functions, charts, and pivot tables"), sheets("Functions, charts, and pivot tables"))
check("⭐ a topic few colleges teach is caught when its own phrase stands there", "'pivot charts' is in the main sentences with 1 of 4" in sheets("Functions, pivot charts and tables"), sheets("Functions, pivot charts and tables"))

HISTORY = dict(GOOD, topics=[{"topic": "history of the medium", "in": [1, 4]}])
check("⭐ the second reader's yes counts a source that says it in other words", "cites 2 sources, its words stand in 1" in " | ".join(S.judge(dict(HISTORY), SRC))
      and S.judge(dict(HISTORY), SRC, {("history of the medium", "1"): True}) == [])
check("⭐ the second reader's no takes a source away", "cites 2 sources, its words stand in 1" in " | ".join(S.judge(dict(HISTORY), SRC, {("history of the medium", "1"): True, ("history of the medium", "4"): False})))

KEPT = os.path.join(ROOT, "kb", "synth_descriptions")
src, written, verdicts = (json.load(open(os.path.join(KEPT, k + ".json"), encoding="utf-8")) for k in ("sources", "written", "verdicts"))
src, read = {t["id"]: t["sources"] for t in src}, collections.defaultdict(dict)
for v in verdicts:
    read[v["id"]][(v["topic"], str(v["source"]))] = v["verdict"] == "yes"
fails = {w["id"]: why for w in written for why in [S.judge(w, src[w["id"]], read[w["id"]])] if why}
check("⭐ every description kept here passes, with the second reader's answers", len(written) == len(src) == 20 and not fails, fails)

print("synth_descriptions_test.py: %d/%d checks passed" % (ok, ok + bad))
sys.exit(1 if bad else 0)
