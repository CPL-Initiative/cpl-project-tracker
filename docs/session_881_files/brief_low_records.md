# The low score of records whose college renumbered its courses

**Goal.** 22 machine-read catalog records show a confidence of 9 or 10 on CPL Pathways because they place none of the courses the
state lists for the program. For most the page is the program's own and the college gave its courses new codes. Mend the rule at its
source, then post the rows again. Rule 10 holds (receipt, undo); the loader's files are high risk, so COBIx reviews.

**What is known** (worked out December 30; the files: `/tmp/claude-0/s/191517059510/scratchpad/low22.json`, `low22_titles.py`):
- Same title or same number under a new subject code for at least half of the state's list: Fresno City 30874, 41110; San Joaquin
  Delta 10257, 32820; Reedley 43050; Santa Barbara City 35508, 36839; Pasadena City 42196; El Camino 15492, 39004, 19860.
- Renumbered or cut codes: Victor Valley 35957, 17586 (AVA 151 is AVA 51); San Jose City 40875, 42654, 44384 (the state's file cuts
  its codes at 12 letters; the page lists as many courses as the state).
- To read by hand on the page's own text: Cabrillo 06362, Modesto 06678, Los Angeles Mission 41447, Allan Hancock 43479, MiraCosta 22006.
- Looks wrong: San Diego College of Continuing Education 40532 (*Intermediate Low*; its two courses are titled *INT HIGH*; the state
  lists ESLA 427A and 427B). Read its page; if the record holds the neighbor's courses, mend or empty it as #5835 did.

**The rule.** `kb/_program_confidence_bar.py`, `assess`: where `S.places_none(sc)` sets `PLACES_NONE_LIST = 10`. A record whose verdict
file entry says the college renumbered its courses, with the evidence beside it (pairs of old and new codes, titles), gets the entry's
bar in place of 10 and a flag in plain words (*The state's list is older than the catalog: these courses carry new codes.*). The
verdicts come from a small script that compares titles and numbers, plus your reading of the five. Never from the title of the page alone.
**The test that guards it:** the 58 emptied and 11 mended wrong-page records (`kb/reference/programs/wrong_page_round_*.json`), as
they stood before #5782 and #5835, must get no such verdict; take one guard out and see it fail.

**Also give each renumbered course its common course,** if it is cheap: the state's list holds the old code's control number, and the
page's display finds a card by control number. Say what it would take if it is not.

**Limits.** Worktree and branch as told; no load, no dispatch, no merge, no comment. Open one draft pull request at the end. A refusal
is reported, never gotten around. No person's name, no model name in any file. The trailer and the footer as in
`missing_records_22.md`. Report in at most 20 lines.
