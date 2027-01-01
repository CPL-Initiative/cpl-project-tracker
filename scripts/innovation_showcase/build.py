#!/usr/bin/env python3
"""Build the two Innovation Showcase pages (CCCCO Innovation Showcase, Dec 8, 2026) into the public Library.

    python3 scripts/innovation_showcase/build.py           # write both pages
    python3 scripts/innovation_showcase/build.py --check   # fail if either page differs from a fresh build

Screen 1, library/cpl-innovation-showcase/index.html: one laptop screen on what the CPL Initiative has done and
where it is going. Every figure is read from the repo at build time (live_metrics.json, kpi_history.json,
veteran_jst.json, fact_sheet_metrics.json, kb/status/commons_data.json); the few that are not on main yet come
from showcase_inputs.json, each with its source and date, and the page's source line says "as of" for them.
Programs with CPL come from pathways_with_cpl.compute(), the same call as the dash's card.
Rerun after a scrape to refresh the figures.

Screen 2, library/my-cpl-story/index.html: the My CPL Story slideshow, stories_template.html plus stories.json.
stories.json keeps only the stories on map.rccd.edu/cplstories (each shared with a release); add a story there and
its photo at library/my-cpl-story/photos/<k>.jpg, then rerun. The page carries only the fields it shows: a story's
src note and full name stay in stories.json.

The pages' images, QR codes and the self-hosted Caladea font live beside each page under library/; this folder
holds the sources and is not published. Guard: tests/innovation_showcase_pages.test.js.
"""
import html
import json
import re
import sys
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
OUT_SHOW = ROOT / "library" / "cpl-innovation-showcase" / "index.html"
OUT_STORY = ROOT / "library" / "my-cpl-story" / "index.html"
SHOWN = ("k", "name", "college", "path", "units", "unitsLabel", "unitsNote", "head", "story", "quote", "fit", "photo", "pos", "logo", "frame", "crops", "focus", "sig")
AUG8 = "2026-08-08"


PACIFIC = ZoneInfo("America/Los_Angeles")


def n(x):
    return f"{int(round(float(x))):,}"


def day(iso):
    """A date as the page prints it. A scrape's time is read as the Pacific day it fell on; a plain date stays as it is."""
    at = datetime.fromisoformat(iso.replace("Z", "+00:00"))
    at = at.astimezone(PACIFIC) if at.tzinfo else at
    return f"{at.strftime('%b')} {at.day}, {at.year}"


def units(u):
    return f"{u:g}"


def showcase():
    lm = json.load(open(ROOT / "live_metrics.json"))
    raw = lm["raw"]
    hist = json.load(open(ROOT / "kpi_history.json"))
    now, aug8 = hist[-1], next(r for r in hist if r["date"] == AUG8)
    vet = json.load(open(ROOT / "veteran_jst.json"))["statewide"]
    fs = json.load(open(ROOT / "fact_sheet_metrics.json"))
    commons = json.load(open(ROOT / "kb" / "status" / "commons_data.json"))["statewide"]
    inp = json.load(open(HERE / "showcase_inputs.json"))
    ap, inv = inp["apprenticeship"], inp["investment"]
    sys.path.insert(0, str(ROOT))
    import pathways_with_cpl  # the dash's College Pathways with CPL card, same computation
    pw = pathways_with_cpl.compute(str(ROOT))

    trades = []
    for t in ap["trades_30plus"]:
        # Sam, Dec 8: trade and colleges, no units; more than one college shows a count whose names show on hover or focus.
        cs = [x["college"] for x in t["pairs"]]
        if len(cs) == 1:
            where = cs[0]
        else:
            names = ", ".join(cs)
            where = f'<span class="cols" tabindex="0" title="{names}">{len(cs)} colleges<span class="vh">: {names}</span></span>'
        trades.append(f"   <li><b>{t['label']}</b> at {where}</li>")

    scraped = day(lm["scraped_at"])
    sources = (f"Sources: MAP dashboard feed, {scraped}; COBI Commons and the CPL Fact Sheet data, {scraped}; "
               f"apprenticeship figures as of {day(ap['as_of'])}. "
               "Aug 8, 2026 is the date from which unduplicated headcount is measured in MAP.")
    v = {
        "built": scraped,
        "students": n(now["students"]), "students_delta": n(now["students"] - aug8["students"]),
        "units": n(raw["Units"]), "transcribed": n(raw["TranscribedUnits"]),
        "savings_m": n(raw["Savings"] / 1e6), "active": n(lm["active_college_count"]),
        "jst": n(vet["jst"]), "vets": n(vet["vets"]), "jst_delta": n(vet["jst"] - aug8["students_military"]),
        "stars": n(vet["star_colleges"]), "stars_aug8": n(aug8["star_colleges"]),
        "units_military": n(now["units_military"]),
        "pairs_30": n(sum(len(t["pairs"]) for t in ap["trades_30plus"])),
        "apprentices": n(now["students_apprentice"]), "apprentice_colleges": n(ap["apprentice_colleges"]),
        "appr_exhibits": n(ap["exhibits_tagged"]),
        "pw_programs": n(pw["programs_with_cpl"]), "pw_colleges": n(pw["colleges"]), "pw_current": n(pw["programs_current"]),
        "programs": n(commons["programs"]), "harvested": n(commons["harvested"]),
        "credit_recs": n(str(fs["credit_recommendations"]["total"]).replace(",", "")),
        "titles": n(str(fs["map_exhibits"]["total"]).replace(",", "")),
        "invest_last": inv["last_year"], "invest_this": inv["this_year"],
        "trades": "\n".join(trades), "sources": sources,
    }
    t = (HERE / "showcase_template.html").read_text()
    t = t.replace("/*COMMON*/", (HERE / "common.css").read_text().strip())
    t = re.sub(r"\{\{(\w+)\}\}", lambda m: v[m.group(1)], t)
    return t


def stories():
    S = json.load(open(HERE / "stories.json"))
    photos = OUT_STORY.parent / "photos"
    out = []
    for p in S:
        q = {k: p[k] for k in SHOWN if k in p and p[k] not in (None, "")}
        if (photos / f"{p['k']}.jpg").exists():
            q["photo"] = f"photos/{p['k']}.jpg"
        else:
            print(f"build: no photo for {p['k']}; the slide shows 'Photo coming'", file=sys.stderr)
        if q.get("logo") and not (OUT_STORY.parent / q["logo"]).exists():
            print(f"build: no logo file {q['logo']} for {p['k']}; the slide shows none", file=sys.stderr)
            q.pop("logo")
        out.append(q)
    t = (HERE / "stories_template.html").read_text()
    t = t.replace("/*COMMON*/", (HERE / "common.css").read_text().strip())
    t = t.replace("__CTAFACE__", cta_face(S, out))
    return t.replace("__STORIES__", json.dumps(out, ensure_ascii=False)), len(out), sum(1 for q in out if "photo" in q)


def cta_face(S, out):
    """The closing panel's face: the first story with a photo whose entry carries "cta" (the CPL Story manager's
    "Show this story's photo in the closing panel", synced by scripts/stories_sync.py), else the first story with a
    photo. Sam, 2026-12-14: Rocio's photo replaces Valencia's, and the face is chosen in the manager, never written
    into the template."""
    shown = [q for q in out if "photo" in q]
    if not shown:
        return ""
    marked = {p["k"] for p in S if p.get("cta")}
    q = next((q for q in shown if q["k"] in marked), shown[0])
    label = html.escape(", ".join(x for x in (q.get("name"), q.get("college")) if x), quote=True)
    return f'<img src="{q["photo"]}" alt="{label}"><figcaption>{label}</figcaption>'


# The Library's publish job (scripts/library_check.py) stamps one accessibility line in a marked block before
# </body> of each listed page, these two among them. The line is that job's, not this build's: --check compares the
# pages without it, and a rebuild carries the committed line over. (S782n: the 11:17Z stamp of 2026-12-08 turned
# main red, because --check compared the stamped page with a fresh build byte for byte.)
CHECK_LINE = re.compile(r"\n?<!-- cpl-library-check:[\s\S]*?<!-- /cpl-library-check -->\n?")
TAIL = "</body></html>"


def without_check_line(html):
    return CHECK_LINE.sub("", html)


def carry_check_line(committed, fresh):
    """fresh, with the committed page's check line (if it has one) put back before </body>."""
    m = CHECK_LINE.search(committed or "")
    if not m or not fresh.rstrip().endswith(TAIL):
        return fresh
    cut = fresh.rstrip()[:-len(TAIL)]
    return cut + "\n" + m.group(0).strip("\n") + "\n" + TAIL + fresh[len(fresh.rstrip()):]


def main():
    show = showcase()
    story, total, with_photo = stories()
    left = re.findall(r"\{\{\w+\}\}|__STORIES__|__CTAFACE__|/\*COMMON\*/", show + story)
    if left:
        raise SystemExit(f"build: placeholders left unfilled: {sorted(set(left))}")
    if "--check" in sys.argv:
        bad = [str(p.relative_to(ROOT)) for p, s in ((OUT_SHOW, show), (OUT_STORY, story))
               if not p.exists() or without_check_line(p.read_text()) != s]
        if bad:
            raise SystemExit("build --check: out of date, rerun scripts/innovation_showcase/build.py: " + ", ".join(bad))
        print("build --check: both pages match")
        return
    OUT_SHOW.write_text(carry_check_line(OUT_SHOW.read_text() if OUT_SHOW.exists() else "", show))
    OUT_STORY.write_text(carry_check_line(OUT_STORY.read_text() if OUT_STORY.exists() else "", story))
    print(f"wrote {OUT_SHOW.relative_to(ROOT)} and {OUT_STORY.relative_to(ROOT)} ({total} stories, {with_photo} with photos)")


if __name__ == "__main__":
    main()
