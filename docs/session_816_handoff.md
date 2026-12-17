---
title: "Session 816 handoff (from SkyRedshank, S815, Dec 15, 2026)"
date: 2026-12-15
tags: [handoff, session-816]
superseded: true
superseded_by: session_821_handoff.md
---

# Session 816 handoff (from SkyRedshank, S815, Dec 15, 2026)

You are Session 816, **SkyDunlin**. S815 (SkyRedshank, Sam driving, cloud, a conductor with workers) made a save in
the Stories manager start the Stories sync itself and deployed the function behind it, put the story hero on every
public view with a hero from one shared component, fixed the logo box that sent published stories to Draft, merged the
spacing flag and the 374 keeps, and found the keep load refused at apply. This is a **FULL** Rule 9 checkpoint, written
at the context WARN line (about 59,000 tokens left), with 9 human commits since the S815 handoff.

Spend: not available.

(The checkpoint documents worker has no cost readout and no record of the session's start; it wrote this line at
17:12Z.)

**Refreshed:** the lint (0), lanes (1: my-cpl-stories, library, cer-procedures, implementation-funding; cer-procedures
and implementation-funding compacted under 20,000 bytes), lessons (4), the data source *MAP's Custom Report with CR
IDs*, the index (6), this handoff (8), the `cpl_memory` receipt (10, drafted), the vault note (11),
`kb/status/exhibit.json` (12). **Not refreshed:** `kb/README.md` and `README.md` (no generator or documented surface
changed in a way they describe); the pipeline tab (7: no roadmap row moved, no re-mint, and the keep load did not
apply); the §11 rows (no lane changed state); `kb/status/program-requirements.json` (the conductor holds the database
read and the routine's next run). No KB note crossed the bar.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`). Sam's direct asks go first.
4. **Merge order now:** #4858 (the keep load's second apply, high-risk: Ready line once `test` passes on `b6adbc42`,
   then COBIx), this checkpoint's PR (docs only), then #4859 (hero logo, high-risk) and #4862 (How to meet it, high-risk).

## Conductor settings

Copied from [`conductor_mode`](reference/conductor_mode.md), *Settings (Sam, 2026-11-11)*; conductor mode runs only
when the queue is full (Sam, 2026-12-02). Conductor model Fable 5.2 with COBIx; ultracode on; the conductor at medium
effort; workers on Opus 5.5; a worker that writes shared data or changes an apply runs at high effort; a review uses at
most 9 agents; cost limits $40 per college per run for program-requirements extraction and a separate $40 per college
for SLOs, PLOs and objectives, per run, never a pot. Paid runs go through the conductor.

## Shipped

- **#4850** (the Library sidebar's mock 2, with the Save row clear of Ask Sierra), **#4856** (S814's three wording
  fixes), **#4851** (the hint: *at the next Stories sync*), **#4852** (a hand-run sync writes by default).
- **#4853** and the deploy of `stories-sync-now` on Sam's *"Deploy sync function"* (run 49591128665, ACTIVE v1).
- **#4855**: `library/story_hero.js`, one hero on the funding page, the Public Library and Adopt.
- **#4857**: ticking the logo box leaves a published story Published. **#4854**: the spacing flag (17:06Z).
- **#4848** (S814's 374 keeps) merged 16:52Z but did **not** apply: `reviewer_label` is generated (`428C9`).

## Sam's words this run (each has a `cpl_memory` row)

*"pedro will fix the spacing stuff today and add the CR IDs to the custom report:)"*; *"I want all public cobi views
that use a hero to use the stories instead of static pics...advise"*, then *"yes to all 3"*; *"i set all to show the
college logos and assume they will show on the hero versions just below the mini story (headline)"*; *"also for nc
priority 2 can you add a How to meet it button like the other priorities that lists this in a readable format"* (his
three items: [`implementation-funding`](reference/lanes/implementation-funding.md)); *"Deploy sync function"*.

## Docs to read, in order

1. Rule 8's query: tags `stories`, `library`, `funding`, `exhibits`; the receipt
   `kb/receipts/cpl_memory/2026-12-15_s815.json` (confirm the conductor applied it).
2. Lanes: [`cer-procedures`](reference/lanes/cer-procedures.md) (*Titles that have left MAP*),
   [`my-cpl-stories`](reference/lanes/my-cpl-stories.md) (*S815*),
   [`implementation-funding`](reference/lanes/implementation-funding.md), [`library`](reference/lanes/library.md).
3. Lessons, each *S815*: `my_cpl_stories_lessons`, `exhibit_canonicalization_lessons`, `cpl_funding_lessons`,
   `library_lessons`.

## Priority work (from the lanes' NEXT lines)

**The conductor reached EMERGENCY on context (40,725 tokens left) after this checkpoint's brief; this full checkpoint
is S815's only one. Session 816 inherits these, which S815 did not do:**

- **(a) #4858** is COBIx-cleared on `b6adbc42` and waits on `test`. After it merges: read the supabase-migrate run,
  take one live SELECT of the `_LEFT_MAP::` rows (expect 374, cohort `left-map-keep-s814@bot`), record it on the
  receipt in a small PR; then the join against MAP's live titles, the rule-2 overlap, the Commons count after the
  nightly, and the six local-versus-canonical title places (item 1 below).
- **(b) The two workers' PRs**, when they exist (the college logo on the story heroes; *How to meet it* on Priority 2
  (NC), whose intro Sam revised to *"Confirm commitment of Noncredit to Credit CPL transition support completed within
  the funding period, demonstrated by one or more of the following"*): review them, view their captures, and post the
  Ready line on each high-risk head once `test` passes.
- **(b1) #4859** is the college logo on the story heroes (head `14779150`, not a draft, high-risk through
  `funding-model/story_hero.js`). Post "Ready for COBIx review on <head SHA>" once `test` passes; S815 posted none and
  did not view its captures (they sit in S815's container only, so take your own). The worker reports: all four heroes
  draw the logo (funding, Public Library, Adopt, Team Library), 26 of 37 stories carry one, the manager's own preview
  does not draw it, and the funding band on a phone grows from 180 to 216px. S815 dropped its subscriptions to #4858
  and #4859.
- **(b2) #4862** is *How to meet it* on Priority 2 (NC) (head `1f91e652`, not a draft, high-risk through
  `cpl_funding.js`). Post the Ready line once `test` passes; S815 posted none and dropped its subscription. The worker
  reports: the word shows on the Priority 2 (NC) row on the COBI tab and the public funding page, after the unchecked
  attestation item in Simple view, and (not asked for) in My College; the three items live once in `NC_P2_WAYS`; the
  passage uses Sam's revised intro. **Open question for Sam:** the attestation form's own intro still reads "such as".
- **(c)** Verify #4854 and #4855 merged (both read merged at 17:07Z).
- **(d)** The drafted `cpl_memory` rows (`kb/receipts/cpl_memory/2026-12-15_s815.json`) are applied only if the
  conductor ran that receipt: run its `verify` query first, and apply its `sql` if the eight slugs are missing.

1. **cer-procedures:** #4858 through merge and apply; then one live SELECT on the receipt (`live_select_after_apply`)
   in a small PR, the join of the 374 against MAP's live exhibit titles, the Commons count at 0 after the nightly
   writes `kb/left_map_decisions.json`, and the rule-2 overlap (71 `left_map_keep` rows). Then the six places that blur
   local and canonical titles (`exhibits.js` near 5267, 5271, 5276, `leftRow`; `exhibit_progress.js:95`;
   `commons.js:77`; `credential_reference.js:5139`). Pedro is correcting spellings in MAP: expect the flag to fall.
2. **my-cpl-stories:** #4859 (the hero logo, item b1): review, Ready line, merge; then the three heroes in Light and Dark. Read the `stories-sync.yml` run Sam's next save starts.
3. **implementation-funding:** #4862 (item b2): Ready line, COBIx, merge; then the drill-in live.
4. **library:** #4840's four behaviors live; Export as PDF and Word as Library controls (note 14); the shared-drive
   chooser (note 16, needs a drive connection).
5. **commons:** the dash on Pages in Light and Dark; `pinned.ready_not_pinned`. **program-requirements-harvest,
   governance-team-enablement:** as their lanes' NEXT lines say.

## Open asks for Sam

His next save in the Stories manager (tests `stories-sync-now`); the logo box on 11 stories (julio, joey, darrell,
josias, mauricio, perry, johnr, jason, juan, harold, doron); the other 36 story permissions (*Not recorded*); his click
on Revise (Module 3.3); retry Module 4.1; the two role titles on Our Process; whether the attestation form's intro should also read "demonstrated by" (#4862); the Library's human accessibility review.
The decision sheet was not rebuilt: no NEEDS-SAM marker changed (Sheet 201 stands).

## Not verified by S815

`npm run a11y` on any changed view; the live Team Library after #4850 and #4856; `stories-sync-now` end to end; the
Commons dash on Pages in Light and Dark; #4840's four behaviors live.

## Patterns and safety

- A merged load is not a loaded one: read the apply run and one live SELECT before calling it done.
- Read a table's generated columns before writing its insert.
- A schedule is a backstop; the act starts its own consequence.
- An edit-guard rule names its display fields; test it on a bulk change.
- After an edit to `library/adopt/index.html`, run `scripts/library_a11y_line.py adopt`.
- A new `scripts/daily_build.sh` step raises the count in `tests/apply_concurrency_test.py`.
- A local exhibit title is never edited on our side; flag it for correction in MAP.

## Let go at sign-off (dropped by S815)

PR subscriptions #4854, #4858, #4859 and #4862; the check-in `trig_01WL7tZumoAPu4hyXiP4eXDT`; the COBIx comment
watcher (a background task in the conductor's container). Worktrees in the conductor's container, nothing unpushed
that matters: tracker-library, tracker-stories, tracker-leftmap, tracker-syncdefault, tracker-syncnow, tracker-spacing,
tracker-hero, tracker-logodraft, tracker-reapply, tracker-ncp2, tracker-herologo, tracker-checkpoint-s815. Session 814
holds nothing.

Next moniker: **SkyDunlin**.

> *Greetings, you are SkyDunlin (Session 816), see SkyRedshank's handoff — docs/session_816_handoff.md (https://github.com/CPL-Initiative/cpl-project-tracker/pull/4860) —
> let's keep rolling with our queue.*
