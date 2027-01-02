---
title: A test that pins a figure from a regenerated artifact fails on a data refresh, not on a defect
created: 2026-09-17
updated: 2027-01-02
tags: [methodology, testing, funding, daily-pipeline]
kb-status: published
obsidian-folder: cpl-project-tracker/kb-notes
related:
  - "[[CLAUDE]]"
  - "[[docs/reference/lanes/implementation-funding]]"
  - "[[docs/kb-notes/methodology-a-ban-is-only-as-wide-as-the-files-it-opens]]"
artifacts:
  - tests/cpl_funding_measure_picker.test.js
  - tests/cpl_funding_metric_pin.test.js
  - tests/commons_card_format.test.js
  - cpl_funding_performance.js (regenerated daily)
  - tests/csr_quarterly_probe_test.py
  - kb/reference/csr_quarterly_baseline.json
  - tests/commons_front.test.js
  - tests/commons_phase1_widget.test.js
  - tests/commons_page_clarity.test.js
  - tests/priority_row_acts.test.js
  - tests/nc_subject_saves_test.py
  - tests/subjects_college_saves_s761_test.py
  - tests/ccr_rules_g_m_test.py
  - tests/priority_order_of_operations.test.js
  - tests/newest_subject_answer.py
---

# A test that pins a figure from a regenerated artifact fails on a data refresh, not on a defect

> **One-sentence summary** — When an assertion hard-codes a number that a
> scheduled job recomputes, the test stops describing the code and starts
> describing yesterday's data, and it goes red on a day nobody touched the
> repository.

## What happened

On 2026-09-16 `main` went red on `test` with no code change behind it. Three
assertions across two funding suites:

| Assertion | Pinned | After the daily run |
|---|---|---|
| `cpl_funding_measure_picker` `4c` | `826.8 CPL FTES` | `pac_u` 24,804.45 → 24,847.45 units = **828.2** |
| `cpl_funding_metric_pin` `7b` | "at most the **3** `pp_u` carriers" | **4** — Modesto, Moreno Valley, Solano, West LA |
| `cpl_funding_metric_pin` `7b2` | `25 units` | `pp_u` 25 → **63.5**, printed as 64 |

All three read `cpl_funding_performance.js`, which the daily dashboard workflow
rewrites. Three consecutive `Daily dashboard update` commits regenerated it; the
statewide measures moved by ordinary amounts, and the assertions moved with
nothing.

## Why it cost more than a red check

A session working an unrelated crosswalk PR hit the failure on its own branch,
reproduced it against `origin/main` in a worktree, established that its diff
touched no funding file, wrote the finding up on its PR and stood down — the
correct call, and roughly an hour of work that existed only because the tests
lied about what was broken. Red `main` also taxes every PR opened until it is
fixed, because the first thing any session must do with a red check is prove it
is not theirs.

A bisect settled the attribution: both suites are green at `d906cf2` (before
the funding explainer merge) and green at `4a00bd9` (the merge itself), and red
only after the cron commits. The code was never wrong.

## The rule

**An expectation may not be a literal copy of a number some other process
computes.** Derive it from the same artifact the code reads, at test time.

This is the same principle the surrounding file already applied to its *option
set* — `cpl_funding_measure_picker` rebuilds `METRIC_SOURCES` out of the
consumer "rather than a copy that can drift from it" — extended from the shape
of the data to its values.

## Deriving without making the test vacuous

The obvious objection is real: if the expectation is computed from the same data
the code reads, what is left to fail? The answer is that the test must still
name **which** value is correct, and prove it can tell the difference:

```js
const chosen = statewideFtes(window, "pac_u");   // what the card must now read
const rival  = statewideFtes(window, "ppa_u");   // the measure it moved OFF
check("…the counselor measure's own statewide figure, not the origin measure's",
  chosen !== rival &&                 // ⚠️ the check can discriminate at all
  rx(chosen + " CPL FTES").test(after) &&
  !rx(rival + " CPL FTES").test(after));
```

Three properties make this a guard rather than a tautology:

1. **The expectation is keyed to a specific source.** Reading the wrong measure
   still fails, because the wrong measure's number is different.
2. **The rival is asserted absent**, not merely unmentioned.
3. **`chosen !== rival` is asserted explicitly.** If the two lanes ever produced
   the same figure the comparison would pass no matter what the code read, and a
   check that cannot fail must say so out loud rather than wait to be trusted.

For a *count* rather than a figure, the same shape applies with a structural
comparison instead of a literal: `7b` now asserts the non-zero column equals the
`pp_u` carrier count derived from the artifact, **and** that the portal lane is
several times thinner than the applied lane — which is the actual claim ("the
prose landed on the thin lane"), stated in a form the daily run cannot move.

## Verifying the rewrite

Deriving an expectation is exactly the kind of change that can quietly turn a
guard into a decoration, so each one was mutated against the defect it exists
for:

- Neuter the measure picker's write path → `4c` fails by name (along with 4b,
  4e, 5a, 5c, 5d).
- Point the portal prose rule at the applied lane → `7b` and `7b2` fail by name
  (along with 1a, 3b, 7a, 7d).

⚠️ One earlier mutation attempt passed and was **not** evidence the guard was
weak: forcing `earnFraction`'s statewide lookup to a fixed key left the card's
figure unchanged, because that particular number is rendered from a different
path. A mutation that does not move the thing under test proves nothing in
either direction — check that the mutation actually changed the output before
concluding anything from a green run.

## Where else to look

Any assertion naming a number that the daily workflow regenerates. The funding
suites are the dense case because the performance artifact is rebuilt every day,
but the same shape exists wherever a test pins a KPI, a college count, a row
total or a percentage that a pipeline recomputes. The tell is a literal with a
decimal point and a unit in an assertion's name.

## A second instance: a count that forgot its own drain (2026-09-27, S295)

`tests/legacy_anchor_duplicates_test.py` held two checks over one population, the Z-band
receipt's anchors. The first accounted for each anchor as grouped, already merged, or explained;
the second compared the lane's group count with the receipt minus the explained ones alone. When the
ESL apply folded 8 receipt anchors, `main` read 122 < 129 while every anchor was accounted for.
#1709 subtracts the merged anchors (122 ≥ 121), which section 6's own unit check already expected.
**Two checks that describe one population derive from the same partition of it.**

## A third instance: a held card a person ruled on (2026-11-12, S643)

`tests/exhibits_related_actions.test.js` read four real held cards from `kb/exhibits_review.json`. A reviewer ruled
on one, the nightly rebuild dropped it from the list, and daily commit `6ff6ab3a` failed `suite (6)` on `main` and on
every open PR. Nothing was broken: a person did the work the file records. The fix (#3178, `c44fdb73`) runs each
real-data block only while its card is still held, lets a skipped block still report its checks so the ledger's floor
holds, and fails one check when no card is left, so the guard cannot go quietly vacuous. Data a curator acts on moves
as surely as data a generator rewrites. Pin the rule to a fixture, and let a live-data block prove only that the
fixture still looks like the data.

## A fourth instance: a committed value a session updated correctly (2026-11-24, S719)

`tests/csr_quarterly_probe_test.py` asserted that the quarterly MQ baseline in
`kb/reference/csr_quarterly_baseline.json` was the 19th edition. No pipeline rewrites that file: a session does, when
the Chancellor's Office prints a new handbook. #3744 re-based it on the 20th edition, the one
`kb/reference/mq_handbook_20th.json` was read from (dispatch run 45311236371 printed COMPARE `same`, 2,983,718
bytes), and the test failed on the correct change. The rewrite asserts the relation instead: the baseline's edition and
sha256 equal the ones the committed handbook file records in its `_source`. A re-baseline that leaves the two apart
still fails, and the next edition's re-baseline passes when the handbook file moves with it. **A committed value a
person or session is expected to update is pinned to the file it must agree with, never to its current literal.**

## A fifth instance: three Commons tests on a census day (2026-12-01, S759)

`tests/commons_front.test.js`, `tests/commons_phase1_widget.test.js` (three cases) and `tests/commons_page_clarity.test.js`
read the live, committed Collect series that the harvest gap census rewrites each morning. The 07:59Z census turned
`main` red without a code change, the third data-day break that day (#4028 and #4032 fixed the two before it). The
fix is the rule above, stated for a series: **a test pins its own fixture, a small committed copy of the series shaped
like the real one, and the live series is read only by a test that asserts shape, never a figure.** Two lessons ride
with it. A fix split across two PRs can deadlock, each red on the failure the other fixes; put the fixes for one red
`main` in one PR. And a red `main` is a stop for new load PRs (Sam, 2026-12-01), so a figure pinned to live data
blocks the data work itself, which is the strongest reason to pin a fixture.

## A sixth instance: a generator change, not a data day (2026-12-04, S772)

`tests/commons_card_format.test.js` F3 read `kb/status/local_subject_titles.json`, which main rebuilds nightly. #4142
changed the generator itself (a code with no printed heading gets a generated title and leaves the Subjects queue), so
the next rebuild moved the file and `main` went red with no change to the test or the view. #4149 gives F3 its own
fixture. The trigger differs from the five above, a code change in a different PR rather than fresh data, and the rule
is the same: a test that reads a file main rebuilds is coupled to every PR that touches that file's generator, so it
reads a fixture it owns (`p-test-reads-nightly-rebuilt-status-s772`).

## A seventh instance: a load that empties the set it reads (2026-12-07, S779)

The exhibit common-subjects load at `eab2f2d1` filed every no-subject exhibit, and #4307 moved Citrus and Gavilan into
`cor_found`. Both were the intended outcome, and both turned `main` red: `commons_live_fail_line` (L1 nosubj, L3),
`commons_cor_still_needed` and `commons_status_build_test` (the nosubj routine count) read the live committed sets and
expected each to hold something. #4326 (`fixes-main`) gives each its own fixture. **A test that reads a committed
worklist goes red the day a load finishes the work the list tracks; the better the load, the surer the break.** Pin a
fixture, and let the live list be read only by a test that accepts an empty list
(`p-test-reads-live-committed-set-goes-red-s779`).

## An eighth instance: a pattern wider than the line it planted (2026-12-27, S880)

`tests/priority_row_acts.test.js` plants one ruling about Copper Mountain College, then looks for it by the college's
name, in rows drawn from the live rulings files. #5625 filed 232 of Sam's Courses rulings in one of them
(`kb/reference/foldlook_rulings.json`), and one is on that college's CS 86. A second line then matched the pattern, and
the check failed on a correct filing. It now looks for the words of the line it plants, *Copper Mountain College for an
export*. Two fold tests failed in the same pull request because they assumed no ruling was on file, and they now start
from a kept copy of the file as it stood. **A test that plants a row beside live rows looks for that row's own words,
never for a name another row may carry** (`p-test-on-live-rulings-matches-its-own-planted-line-s880`).

## A ninth instance: the day a person's rulings reach the build (2026-12-28, S880)

The site build of 01:53Z carried Sam's Courses rulings into the published files, and eight test files turned `main` red for
about seven hours. Each fit the figures of the day before. One named two cards, and a card leaves the pile when a person rules on
it: BUSI M1137 failed on a right ruling, and BUSI M1035 passed with no row left to read. Two expected a gate to stand open
on the day it was met. Two had never met a ruling on a whole common subject. #5645 mends each at its cause: named cards are
read from a run with nobody's ruling in it, a gate's state is given to the check, and both states are tried. **Before
rulings or loads reach the build, rehearse that build in a scratch copy and run the tests there** (#5646 did).

## A tenth instance: the first night a list rebuilds itself (2027-01-01, S881)

#6109 put the College Courses list into the daily build, and its first night turned `main` red. Two of the red checks pinned
what that build now moves. `tests/nc_subject_saves_test.py` compared a flags file of November 30 with a new build; no code
reads the file, so the check now asks that the record stands whole (1,811 rows). `tests/subjects_college_saves_s761_test.py`
pinned the common course of four Allan Hancock photography courses, and one had joined its credit course on ARTS 260; the
check now asks that each stands on a common course, and that the saves move none of them. The third red check was right: the
Adult Ed page took five issuers from the raw catalog, and not from the file that settles them. **A test written while a file
stood still pins what it saw. When the file joins a nightly build, list the tests that read it in the same pull request, and
ask of each what the file answers for** (#6119).

## An eleventh instance: a day's answers that meet the tests at night (2027-01-02, S881)

391 subject listings went live at 8:45 PM PT on January 1, and their own pull requests were green. The daily build carried them
into the committed files two hours later, and `main` turned red: four tests asked for the answer that a listing had just
replaced (STEM at Citrus, *Film Studies* at Moreno Valley and Riverside City, a title at Clovis). Each had been right when it
was written, and each held a dated ruling as a literal. **A check that carries a ruling reads the newest saved answer for its key,
and the ruled value where none is saved** (`tests/newest_subject_answer.py`, #6228). It stays exact, since it still names one
value, and the next answer moves it. The rehearsal that the ninth instance asks for would have shown all four before anything
went live: the effect of a data file that arrives with a build is tested on a built copy, never in the file's own pull request.
