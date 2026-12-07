---
title: "Session 777 handoff (from S776 SkyPotoroo, 2026-12-05: Exhibits production note 1 of 3 applied, 557 title changes; main red until #4211)"
created: 2026-12-05
updated: 2026-12-05
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_778_handoff.md
---

# You are SkyNumbat (Session 777)

From S776 (SkyPotoroo, Sam's session, 2026-12-05). A **full** checkpoint. Done: 0 (lint, `--apply`), 1 (lane
`cer-procedures`, compacted to under 20,000 bytes into `docs/roadmap_archive_9.md`), 4 (*S776* in
`docs/exhibit_canonicalization_lessons.md`, one older section moved to its archive), 5 (one KB note), 6, 8, 11 (vault
note `07-session-notes/2026-12-05-s776-exhibits-production-note1.md`), 12 (`kb/status/exhibit.json`). Skipped: 2 and 3
(no KB structure or README surface changed), 7 (no roadmap row or auditor count moved; the title apply is a rename, not
a re-mint). Step 10 (memory rows) and step 12's headline are the conductor's. No `## Conductor settings` block.

Spend: not available; 2026-12-05T01:58Z to 2026-12-05T04:30Z.

(The start is S775's checkpoint merge; S776 recorded no start time of its own.)

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads the PR `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** no open S776 PR; all of Sam's session's PRs through #4281 merged (02:29Z Dec 7). The night
   run's own PRs are named in its sections below; this checkpoint's PR merges on its gates.

## Decisions this run

- **Sam, Dec 4, 5:03 PM PT (COBIx's relay):** the Exhibits production filing's 557 common title changes, applied.
- **Sam, Dec 4, 8:12 PM PT (COBIx's relay):** the held entry *ASE Bundle — A6 or T6 + L3* becomes exactly *ASE Bundle:
  A6 or T6 + L3*, not folded into his Nov 17 saved *ASE Certificate Bundles: A6 or T6 + L3*.
- Session calls (memory rows): `d-exhibit-held-cards-via-cer-assignment-s776`, `d-automotive-issuer-left-s776`,
  `d-tests-read-titles-through-moves-s776`.

## What shipped (S776)

Merged: #4205 (`scripts/supabase_migrate.py`: a backup whose UPDATE rows all stand unchanged rolls back), #4206 (the
ruled plan `kb/cred_rename_plans/2026-12-04_exhibit_common_titles.json`; apply run 47472089763 landed 6611823f, receipt
`kb/cred_rename_out/2026-12-05/`: 555 applied, 1 held, G0032 done by its Review card; 1 of 519 `kb_curation` moves took a
409), #4208 (4 held Review-card titles as `unified_title_assignment` rows, `exhibits-production-s776@bot`; run
47474724886; live 4/4). Open: #4210 (receipt `verified_live`, COBIx No blockers), #4211 (tests only, COBIx No blockers on
`cb1a626d0c64bae24cd72bc45bc73ce1c90767a0`).

## Read in order

1. `docs/reference/lanes/cer-procedures.md`, *Exhibits production filing, note 1 of 3 (S776)*.
2. `docs/kb-notes/methodology-a-bulk-rename-breaks-tests-that-pin-titles.md`.
3. `docs/exhibit_canonicalization_lessons.md`, *S776*.

## Open work, in order

1. **#4211 (`fixes-main`), red `main` blocks new load PRs.** COBIx cleared head `cb1a626d`. If it is still a draft once
   `test` passes, mark it ready and post "Ready for COBIx review on cb1a626d0c64bae24cd72bc45bc73ce1c90767a0"; the
   workflow merges it.
1b. **COBIx's two non-blocking notes on #4211, one small later PR:** (a) in `tests/exhibit_common_titles_plan_test.py`,
   check that the Review-card `pending` allowance is empty once the CER run has folded the 4 held-card assignments;
   (b) the applied-on-main block's drift tolerances (under 10% drifted, at least 90% unchanged; 43 of 983 today) will
   fail as nightlies touch more groups: retire that live block once the 2026-12-05 receipt ages out.
2. **#4210:** the workflow merges it; nothing to do.
3. **After the 2026-12-05T07:47Z CER run:** confirm the 4 held-card assignments folded and the next dashboard shows
   MAPICI-AAPF-1-001, MAPMM-HW&E-1-001 and MAPCXH-IAMI-1-001 under final titles. Then the subject-fill recount
   (`cer-procedures` NEXT): `exhibit-subject-s638@bot` against 1,492, recorded on a receipt. A check scheduled into S776
   fires at 08:20Z (`trig_01VUYxrc98tDbDKBGwN9RbmC`): take it over.
4. **The ASE plan (Sam's Dec 4 8:12 PM PT ruling).** The one blocker is the overlay's `unified_title_override` (live is
   not new, and not a family) in `kb/ruled_renames.overlay`. New plan
   `kb/cred_rename_plans/2026-12-05_ase_bundle_a6_t6_l3.json` with an entry field naming the one stored value it
   overrules (`"overrules": {"unified_title_override": "ASE Certificate Bundles: A6 or T6 + L3"}`), honored by
   `overlay()` only on that exact value; plus a rule that an earlier plan's entry whose old title a later plan names
   reports done (*superseded by <plan_id>*), so the exhibit plan holds zero. No exhibit carries the Nov 17 title (0 in
   `exhibit_side_by_side`); MAPCXI-ACAO-1-001 and MAPICI-ACAO-1-001 still read the dash title. Leave siblings alone;
   update the "none held" tests (the lane line is already corrected). Dry run in the PR body, apply by
   `cred-rename-apply.yml` `only_plan` after merge, then `daily-dashboard.yml`.
5. **Note 2 of 3, common subjects.** COBIx's full spec is in S776's chat; the CSV
   `20261204-exhibits-common-subject-assignments.csv` was not uploaded: ask Sam to upload it. Write `subj_override` and
   `subj_source` on `_CREDENTIAL_REVIEW::<final title>` for 250 delta rows (155 Sam, 90 Exhibits 60+, 5 Exhibits 90+),
   never "existing" (list mismatches); skip ` | ` keys; hold six multi-group titles (Blueprint Reading 1, Emergency
   Medical Technician, Engineering Design Graphics, Residential Electrician Journeyman Certificate, Microsoft Excel 1,
   Microsoft Word 1); Sam's 97 overwrites as guarded updates with before-images; skip a person-saved row newer than
   Dec 4 5:03 PM PT. Loader modeled on `kb/_exhibit_subject_fill.py` (runner, preview default, live read, receipt
   before write, one cohort, `--undo`); CSV to `kb/reference/exhibits_production_2026-12-04/common_subjects.csv`.
6. **Note 3 of 3, CIP.** CSV on branch `claude/exhibits-note3-cip` (00a0b8134,
   `kb/reference/exhibits_production_2026-12-04/cip_top.csv`, 2,648 rows, 19 "Exhibits 80+"); no PR yet. New stored
   `cip_override` and `cip_source` on `_CREDENTIAL_REVIEW::<final title>`, a loader like the subject fill writing only
   the 19 rows; `listCip` in `exhibits.js` reads `cip_override` first, then the derived sector (no gate, no filter);
   report, never apply, the 11 existing-value differences (G0451, G1043, G1044, G1046, G1047, G1206, G1208, G2312,
   G1905, G1924, G1925); never write TOP. A new write surface: map it in `kb/governance_surface_map.json` (Rule 10 a3).
7. **Sam's call to surface:** *Automotive Maintenance & Light Repair*'s issuer. Both saves are map@rccd.edu's, not
   Sam's (live read S776): Santiago HS on the old key at 2026-07-08 21:43:03Z, Summit HS on the new key at 21:43:15Z.
   The later save shows (Summit). Ask which school is meant.
8. **Other lanes, unchanged since S775:** `repo-size` NEXT 2 (recheck 2026-12-11); `commons` (Butte's report-ID probe);
   `program-requirements-harvest` is the night routine's; `nc-learning-partners` NEXT (1) to (4); `common-subjects-reference` NEXT (2), the code-only titles with no recorded
   print form (Barstow ARTS, San Jose City ART, DANCE, MUSIC), waits on a person.

## Patterns that worked

A ruled CSV becomes one plan and one apply, with a dry run that names what it holds. Held cards take an assignment
row, not a rename. A test reads a title through the moves instead of pinning a new string.

## Safety

A red `main` is a stop: no load PR before #4211 merges. Run the whole suites against a large apply's after-state; CI's
lints job stops at its first red step. Never a bare `git stash`. No session merges a tracker PR. A person's save wins.

## Let go

At sign-off S776 drops its PR subscriptions on #4210 and #4211, the 08:20Z check (`trig_01VUYxrc98tDbDKBGwN9RbmC`,
take it over) and the COBIx watcher (task b4t3n75xv). No artifact watch.

Opening line: *Greetings, you are SkyNumbat (Session 777), see SkyPotoroo's handoff — `docs/session_777_handoff.md` — let's keep rolling with our queue.*

**EMERGENCY CHECKPOINT ADDENDUM (S776, corrected after merge).** Context ran out. #4211 (fixes-main) MERGED at 07:48Z
Dec 5 on f4fd8b3c6, the head COBIx cleared; it carries the cert-link builder fix (kb/_build_exhibit_cert_links.py reads
titles through credential_aliases; 278 links, none lost) and the two acknowledged returned titles. Drop it from the
queue. Main's one open red is what #4216 (fixes-main, 39047b67) fixes: the Automotive issuer call is now a recorded
decision (Summit, the later of two map@rccd.edu saves) in plain words. **S777 item 1:** when #4216's `test` passes in
full mode, post the Ready line (COBIx: No blockers on 39047b67; after it merges, a small PR rewords
kb/status/exhibit.json's answer `by` as the reason: "SkyPotoroo (S776): the later of two saves by the same reviewer
stands", since no "newer-save rule" is recorded); #4213 (cleared on 28e1eefc) merges once main is green. Not refreshed at the emergency:
INDEX, To-Do feed, lessons. The S776 KB note should gain: "fix the generator (a hand table keyed by title), not only
the test." The vault note is merged (CPLBrain #916). S777 takes over the post-CER check (the 08:20Z one was canceled).

## Night run (S776n), 2026-12-05

The CPL queue routine's 06:12Z firing. S776 had worked since handoff 776 and was no longer live, so this run is S776n:
no moniker, no new handoff. S777 still opens with the line above.

**Mode: one session.** Work due at the start: 0 programs due for a read (item 1's reads wait on the lookup taking the
pin, `hunt-programs-i1read-pins-not-tried-s773n`, recheck 2026-12-08), 0 found pages (the finder is exhausted at the
clean cohort), the lookup's remaining colleges not counted, 12 outline colleges on the helper's due list (2 waiting on
an index, 10 with a gap), 3 open PRs. `main` was red, which stops every load PR, and no two lanes had 25 programs due.
Santiago Canyon reads 705 courses left, over the 400-page line, but its offered reread would find nothing new (below).

**Item 1 of this handoff is done: `main` is green.** #4211 merged as `84964cdd` (head f4fd8b3c), and `main`'s JS tests
passed on it (run 47495907662). CI on b4d6e8ce8 had named four more reds behind the first. I ran every lint step of
shards 2, 4 and 5 locally (201 steps) so nothing else was hidden, then fixed each at its source:

- `kb/_build_it_ai_credential_catalog.py` read `ALIASES`, `industry_cer_join_check.json` and
  `credential_engine_top50_map_check.json` by the MAP title of the day. After the apply, ten join checks read
  unmatched, five top-50 joins dropped with no report, and seven Microsoft Office Specialist rows and AP 2-D Art and
  Design left MAP. It now reads through `credential_aliases` (`f-hand-tables-keyed-by-title-break-on-rename-s776n`).
- A retired key may be live again only when a rename names it (*Automotive Maintenance and Light Repair*).
- `kb/exhibits_review.json`, `kb/exhibit_side_by_side.json` and `kb/status/commons.json` were stale after b4d6e8ce8.
- **COBIx's blocker on my first head (9ed0b172), real:** the catalog rebuild renamed two MAP-sourced rows and the
  cert-link hand table's cert-name side left *Cisco Networking Academy: Networking Essentials* and *MCSA: Windows
  Server* with no cert. I had compared titles, not certs. Fixed on f4fd8b3c with a guard test; every link's cert names
  equal b4d6e8ce8's but for the two renames (278 titles, 236 certs, 16 unresolved).
- COBIx traced the two CareerOneStop rows gone from the catalog to the COS authority sync on `main` (90edd04cc).

#4210 and #4212 merged behind it; I marked #4212 ready (cleared, green, left a draft when S776's context ran out).

**Follow-ups from #4211, one small later PR** (with handoff item 1b): COBIx's note 3, ITC ids are positional
(`kb/_build_it_ai_credential_catalog.py`), so a rebuild renumbers them; anything outside the repo that stores one
should key on issuer and name. COBIx's note on b4d6e8ce8: assert that merged hand-table keys hold equal cert lists. The
S776 KB note's added line ("fix the generator, not only the test") is still owed.

**Course outlines (step 11).** The night's one preparation run: Reedley's 12-page trial, run 47490582811 on
`claude/slo-reedley` (draft PR #4213): 12 of 12 pages answered HTTP 200 and all 12 parsed Student Learning Outcomes.
The helper now reads Reedley as *read* (`parts=2`, 722 pages). The full read is the next nightly's: a host takes one
run a night. **No full read tonight**, for a reason each:

- **Santiago Canyon** (705 left): the offered reread uses `index_44253588454` on sac.curriqunet.com, which holds Santa
  Ana's courses and names 251 of Santiago Canyon's 1,079 wanted codes. The Nov 18 read (44258693099) read those 251.
  The census names sccollege.elumenapp.com; an eLumen guest trial is the next preparation run
  (`f-santiago-canyon-outlines-not-on-sac-host-s776n`).
- **Moreno Valley, Norco, Riverside City** (393, 335 and 108 left): two complete reads of rccd.curriqunet.com each
  wanted 1,605 codes. Why courses are still without SLOs is not recorded, so a third read would be a blind rerun.

**Not reached:** the lookup-takes-the-pin PR (a matcher change with its own self-recall test and a second reader),
rereads by district, Butte's index, steps 6 to 10, and this handoff's items 3 to 7 (S777's; the 08:20Z post-CER check
`trig_01VUYxrc98tDbDKBGwN9RbmC` is S777's to take over, and this run did not touch it).

### Hunt rows (in `kb/reference/area_hunt_seeds.json`, this PR)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-reedley-index-run` (rewritten) | The trial passed; the full read (722 pages) is next | The CPL queue (nightly) | 2026-12-06 |
| `hunt-courses-santiago-canyon-outline-host` (new) | Its outlines are not on sac.curriqunet.com; eLumen guest trial next | The CPL queue (nightly) | 2026-12-06 |
| `hunt-courses-rccd-gap-after-two-complete-reads` (new) | Three colleges still show a gap after two complete reads; find the cause before any reread | The CPL queue (nightly) | 2026-12-06 |

The sandbox proxy refused four guessed curriQunet hosts for Santiago Canyon (no answer, not the sites' own); an eLumen
or curriQunet read runs from an Actions runner.

**Counts (live, 06:25Z):** `program_requirement_records` 19,267; `course_outcomes` 90,193. Neither moved this firing.

**Light checkpoint.** Done: the docs lint, this section, three `cpl_memory` rows (`m-collection-s776n` and the two
`f-` slugs above), the hunt rows, the vault note. Skipped: the lane files (no lane's state changed; the outline findings
are in the hunt rows and memory), INDEX, the To-Do feed and lessons.

**Let go.** The #4211 subscription is dropped (merged). No check-in, no artifact watch, no other subscription.

Mode: single (0 programs due, 12 outline colleges due, 3 open PRs). Serving model: not measured: no get_session;
configured: Fable 5.2. Cost: model estimate not measured + $0 paid reads; 06:13-08:20 UTC. Collected: 0/0 rows; outline
rows 0. Substantive PRs merged: 1 (#4211; #4210 and #4212 were S776's, already cleared). Waiting on COBIx: this
section's PR. Hunt rows added: 2 (1 rewritten).

### The 09:12Z firing (S776n)

S776n was no longer live (its last PR merged at 08:22Z, no run in flight), so this firing adds to the section above.
Today (UTC) already had a successful `daily-dashboard.yml` run (47472581580), so none was dispatched.

**Mode: one session.** Work due at the start: 0 programs due for a read, 0 found pages, the lookup's colleges not
counted, 1 outline host ready for a full read (Reedley, 722 pages, held: its trial was tonight's run on that host),
1 open PR. No two lanes had 25 programs due and no host with 400 pages could take a run tonight.

**#4213 (Reedley's index and trial) is out of draft, cleared and green.** COBIx cleared b97d5203 at 06:52Z; the PR
conflicted with `main` on `kb/course_outcomes/.run`, so CI had not run. One merge of `main` keeping the PR's four
lines (28e1eefc, COBIx's note 1); `test` passed; the merge commit started no outline read (the gate skipped). Ready
comment posted on 28e1eefc; the merge workflow lands it. The full read (parts=2) is the next nightly's, on a new branch.

**The RCCD gap has its cause; no reread is owed** (`f-rccd-outline-gap-is-sister-college-rows-s776n`, live read
09:40Z). Of the courses the live count shows without SLOs, Moreno Valley 357 of 393, Norco 311 of 335 and Riverside
City 31 of 108 were read with SLOs by both complete reads and are loaded at a sister college: the district outline
prints where a course is offered, and `colleges_for()` in `kb/_course_outcomes_load.py` files a row only there (ART 15
at Riverside City, named by Moreno Valley's Active programs in COCI). The other 137 hold SLOs at no RCCD college: 94
are not in index 38313849383 (HIS 16, MAT 1A, ECO 7, where the index holds HIST and MATH), and 43 are indexed but no
loaded program record names them, so no read asked (Riverside City's BAK 65, MATH 801). The build item is in the hunt
row: the helper counts a sister-college course apart from the gap, the 43 join the wanted list, the 94 take an alias
or a verdict. Whether a college's count should take a sister college's SLOs for a course its programs name is a
display call for the Commons build session; nothing was loaded or changed. Superseded by #4218: its sister-college load files these rows, and its version of
`hunt-courses-rccd-gap-after-two-complete-reads` stands; this PR leaves that row as `main` has it.

**Reedley's 26 wanted codes with no outline (COBIx's note 2), first sort**, in `hunt-courses-reedley-index-run`: four
are the index's course in another printed form (ANTHRO 2, BIOLOGY 20, BIOLOGY 22, SOCIC 1000); five drop a V or carry
a renamed subject (IS 19V, SURV 19V, WLF 19V, NR 19V, NR 36), to confirm by title; seven predate common course
numbering or a rename (ENGL 1B, 1BH, 2, 2H, MATH 5A, 5B, ART 2); ten have no Active outline in the index.

**Not reached:** Santiago Canyon's eLumen guest trial (tonight's one preparation run was Reedley's), the
lookup-takes-the-pin PR (recheck 2026-12-08), rereads by district, steps 6 to 10, items 1b and 3 to 7 above.

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-rccd-gap-after-two-complete-reads` (rewritten) | Cause recorded; helper and wanted-list build item | Sky (Programs) | 2026-12-09 |
| `hunt-courses-reedley-index-run` (added to) | The 26 codes sorted; #4213 out of draft | The CPL queue (nightly) | 2026-12-06 |

**Counts (live, 10:29Z):** `program_requirement_records` 19,267; `course_outcomes` 90,193. Neither moved this firing.

**Light checkpoint.** Done: the docs lint, this subsection, one `cpl_memory` row, the two hunt rows, the vault note.
Skipped: lane files (no lane's state changed), INDEX, the To-Do feed, lessons.

**Let go.** This firing held no subscription, check-in or artifact watch.

Mode: single (0 programs due, 0 found pages, 1 outline host held to one run a night, 1 open PR). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$12 + $0 paid reads; 09:12-10:45 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: none (#4213 @ 28e1eefc is cleared; the merge workflow holds it). Hunt rows added: 0 (2 rewritten).

### The 12:12Z firing (S776n)

The first firing under the queue lock (#4220): it took `claude/queue-lock` at 12:12Z and released it at the end. The
lock name reads `S777n 2026-12-05T12:12Z`, written before this firing had read who holds the number; the run is S776n.
No session was live (the last PR update was 11:16Z, no run in flight) and no PR was open. Today's dashboard run was
already good (47472581580), so none was dispatched.

**Mode: one session.** Work due at the start: 0 programs due for a read, 0 found pages, the lookup's colleges not
counted, 1 outline load owed (the Riverside district's sister-college rows, #4218's load step), 1 outline host ready
for a full read and held (Reedley, 722 pages: its trial was tonight's run on that host), 0 open PRs. No two lanes had
25 programs due.

**The sister-college rows are live (#4221, run 47518688988).** #4218 merged at 11:02Z with its load not started. This
firing read the whole #4218 thread, ran the standing test (28 of 28) and the dry run on `main` (6,760 rows, 1,572
flagged, the figure COBIx named), read the table (90,193 rows, 0 flagged), then pushed `kb/course_outcomes/.load`
(`host=rccd`) on `claude/s776n-rccd-sister-load`. The load posted 6,760 and inserted 1,563; live after, `course_outcomes`
91,756 and 1,556 rows flagged `listed_by_sister_college` (Moreno Valley 409 SLO and 409 objective, Norco 339 and 323,
Riverside City 38 and 38). The difference from the dry run is explained row by row on the receipt's `verified_live`
block: 16 flagged SLO rows were kept because the college already held the same block, unflagged, from October's read
38318152644 (Moreno Valley's CIS 834 to 839 among them), and 7 inserted rows carry no flag, the November read's own
SLO blocks under the colleges the outline prints (a second version at BIO 19 and Norco CRP 477C; a first SLO row at
Norco ACC 40 and ACC 68 and Moreno Valley GEG 5). Undo: the receipt's `rollback` line. `test` passed; the PR is out
of draft with its Ready line on 23794843b374f872a7c4c8fb051a296034d42b46. COBIx cleared that head and the merge
workflow landed it at 12:32Z (`640612da`); `main` rebuilt the Commons data behind it (run 47520172165).

**For the next firing:** read the three colleges' gap from the helper once its live count is newer than the load
(it still reads 2026-12-05T00:11Z after the rebuild: the live read runs once a day); about 137 should remain (`hunt-courses-rccd-renamed-subject-codes`, recheck 2026-12-08). Two SLO
versions at one course (BIO 19) is the table's design; whether a view shows the newer one is a Commons display check.

**Standing requests read, none new:** no to-do marked done since 2026-12-04; the Library's two requested briefs and
three revise requests and the one Exhibits-tab rule request (2026-11-19) are the ones earlier handoffs carry.

**Not reached:** Reedley's full read and Santiago Canyon's eLumen guest trial (the next nightly's: one run a host and
one preparation run a night), the lookup-takes-the-pin PR (recheck 2026-12-08), rereads by district, steps 6 to 10,
items 1b and 3 to 7 above.

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-rccd-gap-after-two-complete-reads` (rewritten) | The load is live; it stays until the live count shows the gap near 137 | The CPL queue (nightly) | 2026-12-06 |

**Counts (live, 12:20Z):** `program_requirement_records` 19,267 (not moved); `course_outcomes` 91,756 (up 1,563).

**Light checkpoint.** Done: the docs lint, this subsection, one `cpl_memory` row (`m-collection-s776n-3`), the hunt
row, the vault note. Skipped: lane files (the load's state is in the hunt row, the receipt and memory; the harvest
lane is over its size and gains nothing new to ask for), INDEX, the To-Do feed, lessons.

**Let go.** This firing held no PR subscription, check-in or artifact watch. The queue lock is released.

Mode: single (0 programs due, 0 found pages, 1 outline load owed, 1 outline host held to one run a night, 0 open PRs). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$8 + $0 paid reads; 12:12-13:05 UTC. Collected: 1,563/0 rows; outline rows 1,563. Substantive PRs merged: 1 (#4221). Waiting on COBIx: this subsection's PR, #4222. Hunt rows added: 0 (1 rewritten).

## COR wave 1 load (S776), 2026-12-05

#4223 (COR wave w1) merged at 15:02Z on head `daa02825`. The merge deleted `cor-wave/w1`, so the load waited for #4226 (merge first, load from main), which merged at 15:10Z. Load run [47534698743](https://github.com/CPL-Initiative/cpl-project-tracker/actions/runs/47534698743) (mode=load, wave=w1, head_sha=`daa02825f25e478e3e7bb31e7f1c455deb3575a7`) succeeded and inserted 4,887 rows, the dry run's counts exactly:

| College | Inserted | Skipped | Ids |
|---|---|---|---|
| College of the Desert | 1,988 | 0 | 104411–106398 |
| Lassen College | 620 | 0 | 106399–107018 |
| Mt. San Jacinto College | 1,252 | 208 | 107019–108270 |
| Cerro Coso Community College | 408 | 0 | 108271–108678 |
| Evergreen Valley College | 597 | 0 | 108679–109275 |
| Foothill College | 22 | 20 | 109276–109297 |

The receipts are on `cor-wave-receipts/w1-47534698743` (commit `fa258735`), `kb/receipts/course_outcomes_grok_<slug>_47534698743.json`, each with its undo line; that branch needs its receipts-only PR. The live SELECT, `select college, count(*) from public.course_outcomes where id between 104411 and 109297 group by college`, returned the six counts above. The remainder courses are hunt rows (#4225, #4227).

## Night run (S776n), 2026-12-06

The CPL queue routine's 06:12Z firing. A day session worked after handoff 777 (#4228 to #4235, the last merge at
22:30Z on 2026-12-05) and was no longer live, and no numbered handoff followed, so this run is S776n: no moniker, no
new handoff. S777 still opens with the line above. A later firing tonight adds a subsection here.

**The queue lock was stale.** The 13:12Z firing of 2026-12-05 never released `claude/queue-lock` (name
`S777n 2026-12-05T13:12Z`); this firing took it over 17 hours later under the name `S776n 2026-12-06T06:12Z` and
released it at the end. That firing's PR, #4224, read `dirty` and its one finding is settled (#4223 merged, #4226
fixed the wave's two causes, load run 47534698743 inserted 4,887 rows), so #4224 is closed with a pointer and its row
`hunt-courses-cor-wave-w1-not-landed` is not added. Its record, in short: one session, nothing loaded, #4223 found
cleared and unable to land; cost about $6, 13:12 to 14:05 UTC. COBIx's note 1 on #4224 (the `_edits` sentence) is
carried out in this PR.

**`main` was red at the start: three failures, one cleared by a run and two by #4240.** The scheduled `test` of 2026-12-05T23:27Z failed
on `tests/credential_catalog_issuer_key_test.py`: five titles the Dec 5 rename apply (`016ce5b9`, 22:35Z) wrote to
`kb/credentials.json` had not reached `credential_reference_data.js`, because no dashboard run followed the apply
(*United States History Since 1865*, *Certified SolidWorks Associate (CSWA)* and three more). The night's dashboard
dispatch (run 47616895927, the first firing's step 2) rebuilt the file at `0790fbd5`; the test passes on that commit
(19 of 19, run here). **For the day session:** an apply through `cred-rename-apply.yml` needs its
`daily-dashboard.yml` dispatch in the same sitting, or the next scheduled `test` reads red.
The same dashboard commit then showed two more (run 47617900870), both from Dec 5 and 6 data: `issuer_tags.test.js`
(the CER classifier filed three credentials under *California Department of Insurance (CDI)* and *Financial Industry
Regulatory Authority (FINRA)*, which had no tag entry) and `tests/exhibit_common_titles_plan_test.py` (the Dec 5 delta
capitalized a Dec 4 final title, *Investigative report writing for public safety personnel*, so the rebuilt
side-by-side held 0 under the old one). **#4240 (`fixes-main`)** adds the two entries and reads each final title
through the applied renames; both tests, the review build test (141 of 141) and `check_generated.sh` pass here.

**Mode: one session.** Work due at the start: 0 programs due for a read or reread that the lane names without a
reader change, 0 found pages, the lookup's colleges not counted, 1 outline host ready for a full read (Reedley, 722
pages), 1 preparation run (Santiago Canyon's eLumen guest trial), 28 hunt rows at or past their recheck date, 1 open
PR. No two lanes had 25 programs due. Reedley's 722 pages pass the provisional 400-page mark, but an outline read is
one runner dispatch and needs no worker, so the run stayed one session.

**Reedley's full outline read is running:** run 47617130972 on `claude/slo-reedley` (draft PR #4238), 722 pages in 2
parts, one at a time, about 40 minutes each. **For the next firing:** this run is left behind on purpose
(`d-orphan-run-is-not-a-live-session-s768n`: it does not make a session live). When both parts are filed, pull the
branch, run `python3 tests/course_outcomes_objectives_standing_test.py`, push `kb/course_outcomes/.load` as the helper
prints it, and merge on a passing `test` once the receipt is on the branch.

**Santiago Canyon's own outlines answer the eLumen guest road.** #4239 adds the tenant `sccollege` to
`GUEST_TENANTS`. Trial 47617658150 (tonight's one preparation run) signed in as the guest, listed 108 departments and
read 12 of 12 courses: all 12 print SLOs (2 to 4) and objectives (7 to 20). 7 match a loaded record by control number;
the other 5 (ABE 010, ABE 011, ACCT 135, ACCT 136, ACCT 209) carry `no_code_match` at confidence 30. COBIx asked
whether those 5 are a format mismatch: they are not. Each has a control number in the repo's COCI files, and no loaded
Santiago Canyon program record names the code (ACCT 101, ABE 009 and ACCT 035, which matched, are named in 18, 3 and 2
record files). COBIx cleared both heads (`7d0c654e`, then `e4d847d8` with the trial's files). The runner's commit
started no `test`, and `test` on `7d0c654e` failed only on the title test `main` had red, so the next real change
rides on the PR, as `branch_policy` says for a head with no checks: `41c227d7` rewrites the college's hunt row with
the readout. **Next nightly:** the full guest read (`road=guest`, `mode=full`, `tenants=sccollege`) once #4239 is
merged, then its load.

**The Commons' live counts are a day stale, and why.** The census's scheduled run 47582522701 (2026-12-05T23:27Z)
logged "the Commons live counts were not read (upstream 5xx (HTTP 500))" and kept the block read at
2026-12-05T00:11Z. That block predates the Riverside district load (1,563 rows) and COR wave 1 (4,887 rows), so the
outline queue still shows Mt. San Jacinto, Cerro Coso and Lassen at 0 and the Riverside district's gap unchanged.
This firing dispatched the census again on `main` (run 47618060291); it read the counts at 06:30Z and `main`
rebuilt the Commons data (`7a4dad37`). **The Riverside district's gap is 137, the figure expected:** Norco 24 (1,056
of 1,080), Moreno Valley 36 (956 of 992), Riverside City 77 (1,021 of 1,098); those are
`hunt-courses-rccd-renamed-subject-codes` (recheck 2026-12-08). Wave 1's colleges now read Mt. San Jacinto 317 left,
College of the Desert 130, Cerro Coso 88, Lassen 41, Evergreen Valley 13. A green census run does not mean the live
counts were read: check `live.read_at` (`f-commons-live-counts-http-500-kept-old-block-s776n`).

**Not reached this firing** (each keeps its hunt row and its date; a later firing tonight takes them oldest first):
the 25 other hunt rows at or past their recheck date (Saddleback's unlanded capture, Foothill's 404 pages, Long Beach
City's two COR wave rows, the five wave 1 not-in-index rows, the nine item 1 rows of 2026-12-05, Santa Monica's PDF,
Imperial Valley, the census wave, Santa Barbara City, rule W, the Exhibits-tab rule request, the two Subjects rows
that are Sam's), the lookup-takes-the-pin PR (recheck 2026-12-08), rereads by district, steps 6 to 10, and items 1b
and 3 to 7 above.

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-reedley-index-run` (rewritten) | The full read is running (47617130972, #4238); the next step is its load | The CPL queue (nightly) | 2026-12-06 |
| `hunt-courses-santiago-canyon-outline-host` (rewritten, in #4239) | The guest trial read 12 of 12 with SLOs; the full read is the next nightly's | The CPL queue (nightly) | 2026-12-07 |
| `hunt-courses-rccd-gap-after-two-complete-reads` (rewritten) | The recount is done (137 left); it stays for the load's conflict-test follow-up alone | Sky | 2026-12-13 |

**Counts (live, 06:16Z):** `program_requirement_records` 19,267 (not moved); `course_outcomes` 96,643 (not moved
this firing; up 4,887 since the 12:20Z read of 2026-12-05, COR wave 1).

**Open PRs at the end of this firing, and what each waits on:**

- **#4240 (`fixes-main`, head `cb0ffd47`):** its full `test` was running at 07:00Z. Once it passes and COBIx clears
  the head, the merge workflow takes it. Until it merges, every full-mode `test` reads `main`'s two reds.
- **#4239 (Santiago Canyon's tenant and trial, head `41c227d7`, cleared by COBIx at 06:44Z):** a draft. It touches a
  workflow file, so its `test` runs in full mode and reads `main`'s reds. **For the next firing:** after #4240 merges,
  the PR needs one `test` against the fixed `main`; a rerun reuses the old merge commit, so that takes one merge of
  `main` into the branch, pushed once (a status-only change, which carries COBIx's clear). Then mark it ready and
  post the Ready line.
- **#4238 (Reedley's full read):** a draft until the read and the load are filed.
- **This section's PR:** docs and two hunt rows.

**Light checkpoint.** Done: the docs lint, this section, three `cpl_memory` rows (`m-collection-s776n-4`,
`p-rename-apply-needs-dashboard-run-same-sitting-s776n`, `f-commons-live-counts-http-500-kept-old-block-s776n`), the
hunt rows, the vault note (CPLBrain #922, merged). Skipped: lane files (no lane's state changed: the reads' state is
in the hunt rows and memory, and the harvest lane is over its size), INDEX, the To-Do feed, lessons. Not written: the
13:12Z firing's `f-cor-wave-w1-blocked-by-status-file-and-load-order-s776n`, since #4226 fixed both causes and
handoff 777's *COR wave 1 load* section records them.

**Let go.** This firing held no PR subscription, check-in or artifact watch. The queue lock is released. Run
47617130972 (Reedley) is left running for the next firing.

Mode: single (0 programs due, 0 found pages, 1 outline host read, 1 preparation run, 28 hunt rows due, 1 open PR). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$12 + $0 paid reads; 06:12-07:25 UTC. Collected: 0/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #4240 @ cb0ffd4710bbbdce814c600103d1a756098b868e; #4239 @ 41c227d76b98ae4ffb37442abba0e319a32d47b2 (cleared; its `test` waits on #4240); this section's PR. Hunt rows added: 0 (3 rewritten).

### Later in the 06:12Z firing (S776n, 2026-12-06)

The section above was pushed at 07:02Z. What happened after it:

- **#4240 (`fixes-main`) merged at 07:09Z** (`9d5b5264`); `main`'s `test` passed on it at 07:30Z (run 47621420159).
- **#4241 (the section above) merged** once `main` read green.
- **Reedley College's outlines are live.** The read finished early: 722 of 722 pages answered HTTP 200 and every page
  prints SLOs and objectives. The standing test passed 28 of 28, the dry run filed 1,444 rows with 0 skipped, and the
  table held no Reedley row. Load run 47622414509 inserted 1,444 rows (722 SLO, 722 objective, ids 109298 to 110741);
  `course_outcomes` went 96,643 to 98,087 live. The receipt
  (`kb/receipts/course_outcomes_reedley_47622414509.json`) carries the undo line and the live read. #4238 is out of
  draft with its Ready line on `c7d4dba4`, which COBIx cleared. The `.load` push went out at 07:21Z, after #4240 had
  merged and while `main`'s `test` on it was still running.
- **#4239 (Santiago Canyon's tenant):** took one merge of `main` (`5ca20e81`, cleared by COBIx at 07:10Z) so its
  `test` reads the fixed `main`. Its state at the end of the firing is on issue #3358.

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-reedley-index-run` (rewritten again) | The full read is loaded; the row stays for the 26 codes the index does not name | The CPL queue (nightly) | 2026-12-13 |

**Counts (live, 07:24Z):** `program_requirement_records` 19,267 (not moved); `course_outcomes` 98,087 (up 1,444).

One more `cpl_memory` row: `m-collection-s776n-5`. This subsection's line replaces the one above:

Mode: single (0 programs due, 0 found pages, 1 outline host read and loaded, 1 preparation run, 28 hunt rows due, 1 open PR). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$16 + $0 paid reads; 06:12-07:50 UTC. Collected: 1,444/0 rows; outline rows 1,444. Substantive PRs merged: 1 (#4240), with #4238 and #4239 ready or waiting as issue #3358 names. Waiting on COBIx: this subsection's PR. Hunt rows added: 0 (3 rewritten, 1 of them twice).

### The 08:12Z firing (S776n, 2026-12-06)

The start found no open PR, `main` green, today's dashboard run good (47616895927) and the queue lock released by
the 06:12Z firing. This firing took the lock under the name `S777n 2026-12-06T08:12Z` (the name was typed before the
handoff was read; the run is S776n, as above) and released it at the end.

**Mode: one session.** Work due at the start: 0 programs due for a read or reread that the lane names without a
reader change, 0 found pages, the lookup's colleges not counted, 0 outline hosts ready for a full read (Reedley's
ran tonight; Santiago Canyon's full guest read is the next UTC night's, one full read a night), 1 filed outline read
with no load (Mt. San Antonio's objectives), 25 hunt rows at or past their recheck date, 0 open PRs. No two lanes
had 25 programs due.

**Mt. San Antonio College's objectives are live** (COBIx's brief, outline lane item 1, owed four nights). #4243
pushed `kb/course_outcomes/.load` as `host=mtsac_webcms`. The dry run filed 2,086 rows (60,655 items) with 1 skipped
(outline 42543, subject blank, `hunt-courses-mtsac-outline-42543`); the standing test passed 28 of 28; live held 0
objective rows and 1,073 SLO rows for the college. Load run 47627038398 posted 2,086 and inserted 2,086 (ids 110742
to 112827); `course_outcomes` went 98,087 to 100,173 live and the 1,073 SLO rows (read 44710704435) are untouched.
Every row carries `objectives_mixed_with_topics_and_assignments` at confidence 50. The receipt
(`kb/receipts/course_outcomes_mtsac_webcms_47627038398.json`) carries the undo line and the live read. COBIx cleared
both heads and the merge workflow merged #4243 at 08:29Z. The trigger file's `run=` line says 08:35Z; the push went
out at about 08:17Z, and the line stays as pushed because a change to it would start the load again. COBIx's one
standing note: the receipt's `what` label reads "course SLOs as printed" on an objectives-only load, for a later
change to the loader.

**The committed program records exceed the live rows by 189, by count** (COBIx's brief, program lane item 2; Sam's
yes of 2026-12-02, handoff 764 item 3d). `main` holds 19,440 record files and `program_requirement_records` 19,267
rows (08:23Z). By college, the files exceed the rows at 50 colleges: College of the Desert 28, Crafton Hills 26, Long
Beach City 19, Saddleback 10, Cosumnes River 9, MiraCosta 8, Los Angeles Valley 8, and 43 colleges with 5 or fewer.
The rows exceed the files at Glendale (15) and Los Angeles City (1). This is a floor by counts: it does not separate
Active programs, the College of the Desert records behind the robots hold, or Crafton Hills's 26 found-page records
with no load receipt. The add-only loader is not built; the next step is the list by control number from `main` and
live, then one PR with its maximum (`f-committed-records-exceed-live-by-189-s776n`).

**Not reached this firing** (each keeps its hunt row and its date; a later firing takes them oldest first): the 25
hunt rows at or past their recheck date that the 06:12Z section names, the lookup-takes-the-pin PR (recheck
2026-12-08), why the due list reads 0 programs with 2,342 gaps (COBIx's program lane item 1), the census's
`next_wave`, rereads by district, COR wave 1's receipts-only PR and wave 2, steps 6 to 10, and items 1b and 3 to 7
above.

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-job4-item2-filed-not-live` (added) | 189 more record files than live rows at 50 colleges, a floor by counts; the add-only load is not built | The CPL queue (nightly) | 2026-12-07 |
| `hunt-courses-mid-compare-mtsac` (rewritten, in #4243 and here) | The objectives are live; compare run 47627262831 followed the load at 08:19Z, and the recheck confirms it read the six M-IDs | Courses | 2026-12-07 |
| `hunt-courses-mtsac-slo-fetch` (rewritten, in #4243) | Objectives loaded; the fetch of each course's SLO page is not started | Courses (Sky) | 2026-12-09 |

**Counts (live, 08:23Z):** `program_requirement_records` 19,267 (not moved); `course_outcomes` 100,173 (up 2,086).

**Light checkpoint.** Done: the docs lint, this subsection, two `cpl_memory` rows (`m-collection-s776n-6`,
`f-committed-records-exceed-live-by-189-s776n`), the hunt rows, the vault note. Skipped: lane files (no lane's state
changed: the load's state is in the hunt rows and memory, and the harvest lane is over its size), INDEX, the To-Do
feed, lessons.

**Let go.** This firing held no PR subscription, check-in or artifact watch. The queue lock is released. No run is
left in flight.

Mode: single (0 programs due, 0 found pages, 0 outline hosts due, 1 filed read loaded, 25 hunt rows due, 0 open PRs). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$9 + $0 paid reads; 08:12-08:50 UTC. Collected: 2,086/0 rows; outline rows 2,086. Substantive PRs merged: 1 (#4243). Waiting on COBIx: this subsection's PR. Hunt rows added: 1 (2 rewritten).

### The 09:12Z firing (S776n, 2026-12-06)

The start found no open PR, `main` green, today's dashboard run good (47616895927) and the queue lock released by
the 08:12Z firing. This firing took the lock under the name `S777n 2026-12-06T09:12Z` (typed before the handoff was
read, as at 08:12Z; the run is S776n) and released it at the end.

**Mode: one session.** Work due at the start: 0 programs due for a read or reread that the lane names without a
reader change, 0 found pages, the lookup's colleges not counted, 0 outline hosts due (tonight's one full read and
one preparation run are done), 25 hunt rows at or past their recheck date and the filed-not-live row due tomorrow,
0 open PRs. No two lanes had 25 programs due.

**49 filed program records are live: `program_requirement_records` 19,267 to 19,316** (Sam's yes of 2026-12-02,
handoff 764 item 3d). The add-only loader the 08:12Z section calls "not built" exists: the one-college workflow's own
`step=load` inserts a record with no live row and never touches a row already there. The gates that once held these
records were lifted on 2026-11-28 and no load ran after. This firing listed seven colleges by control number against
live (108 record files with no live row; the live lists were checked by count and sum) and ran `load_rows` on
`main` for each: it posts 85 and leaves out 23. Four loads on `claude/s776n-filed-not-live-load`, each receipt equal
to its dry run:

| College | Run | Inserted | Kept | Left out by the loader | Confidence, live |
|---|---|---|---|---|---|
| Crafton Hills | 47632637561 | 26 | 76 | 0 | 35 to 60 |
| Long Beach City | 47632643053 | 13 | 349 | 6 | 9 to 10 |
| Cosumnes River | 47632648496 | 9 | 208 | 0 | 10 |
| MiraCosta | 47632653902 | 1 | 129 | 7 | 9 |

The live read (09:22Z) shows all 49 with `checked` false; no person's save was touched. Undo: the rollback line of
each receipt. The companion receipt `kb/receipts/program_requirement_records_filed_not_live_s776n_2026-12-06.json`
carries the live read and every control number by class. **One thing for Sam's eye:** his yes says Active programs,
and the college-wide load takes no status filter. By the state's status the 49 are 30 Active, 17 Active - Teachout
Only and 2 Approved (Long Beach City 46290, MiraCosta 05130). The table already holds teachout programs; the 19 are
named in the receipts and leave with one line each if he wants Active alone.

**Still filed and not live at the seven colleges:** College of the Desert 28 (23 Active, 5 Approved) and Los Angeles
Valley 8 (3 Active, 5 teachout) would post, and none is in its college's newest capture. Desert sits behind its
robots hold, so this firing did not load its October records. The 23 the loader leaves out as *places none of its
listed courses (another program's page)* are Saddleback 10, MiraCosta 7 and Long Beach City 6. The one opened looks
like a wrong page: Saddleback 04054 *Retailing and Selling* is filed from `pgrm_bus_comm_skills_ca`. Item 3d says
those load anyway; the loader's rule refuses them and that list is Sam's, so they have their own row. The other 43
colleges (81 by count at 08:23Z) are not yet listed by control number: **the next firing** lists them the same way
(one live `string_agg` of control numbers a college, a local `load_rows`), then dispatches `step=load` for each
college whose dry run posts new rows, on one branch from `main`.

**Two free captures are running, left behind on purpose** (`d-orphan-run-is-not-a-live-session-s768n`):
Santa Monica College, run 47632336668 on `claude/s776n-capture-santamonica` (the Dec 2 read timed out on the catalog
PDF), and Saddleback College, run 47632338349 on `claude/s776n-finder-saddleback` (its last capture took about two
hours). Both are `extract=0`: no model call. **For the next firing:** read each filed account; Santa Monica's whole
read goes to the priced extraction under the $40 estimate, and Saddleback's goes to the paid read of 38813 (estimate
$0.10) and its load.

**Not reached this firing** (each keeps its hunt row and its date): the 23 other hunt rows at or past their recheck
date, the lookup-takes-the-pin PR (recheck 2026-12-08), why the due list reads 0 programs with 2,342 gaps, the
census's `next_wave`, rereads by district, COR wave 1's receipts-only PR and wave 2, steps 6 to 10, and items 1b and
3 to 7 above.

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-job4-item2-filed-not-live` (rewritten) | 49 loaded at four colleges; 36 listed at Desert and Los Angeles Valley and about 81 at 43 colleges remain | The CPL queue (nightly) | 2026-12-07 |
| `hunt-programs-filed-not-live-places-none` (added) | 23 records the loader's places-none rule leaves out; Saddleback 04054 looks like a wrong page | Sky (Programs) | 2026-12-10 |
| `hunt-programs-santa-monica-pdf` (rewritten) | Free capture 47632336668 started from a runner | The CPL queue (nightly) | 2026-12-07 |
| `hunt-programs-unlanded-saddleback` (rewritten) | Fresh free capture 47632338349 started | The CPL queue (nightly) | 2026-12-07 |

**Counts (live, 09:22Z):** `program_requirement_records` 19,316 (up 49); `course_outcomes` 100,173 (not moved).

**Light checkpoint.** Done: the docs lint, this subsection, two `cpl_memory` rows (`m-collection-s776n-7`,
`p-step-load-is-the-add-only-loader-s776n`), the hunt rows, the vault note. Skipped: lane files (the load's state is
in the hunt rows and memory, and the harvest lane is over its size), INDEX, the To-Do feed, lessons.

**Let go.** This firing held no PR subscription, check-in or artifact watch. The queue lock is released. Runs
47632336668 (Santa Monica) and 47632338349 (Saddleback) are left running for the next firing.

Mode: single (0 programs due, 0 found pages, 0 outline hosts due, 49 filed records loaded, 2 free captures started, 25 hunt rows due, 0 open PRs). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$10 + $0 paid reads; 09:12-09:50 UTC. Collected: 49/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: this subsection's PR (the four receipts ride on it). Hunt rows added: 1 (3 rewritten).

### The 10:12Z firing (S776n, 2026-12-06)

The start found one open PR (#4246, last updated 09:33Z, cleared and green), no session live, today's dashboard
run good (47616895927) and the queue lock released by the 09:12Z firing. This firing took the lock as
`S776n 2026-12-06T10:12Z`, typed after the handoff was read, and released it at the end.

**`main` was red, and #4246 could not land behind it.** `main`'s `test` had failed since #4243 merged at 08:29Z (runs
47628117939 and 47629041077, lints shard 4): `tests/mtsac_webcms_convert_test.py` pinned
`hunt-courses-mid-compare-mtsac`'s recheck date at 2026-12-09 and #4243 moved the row to 2026-12-07. The merge
workflow left #4246 alone for that reason from 09:38Z. **#4247 (`fixes-main`)** reads the recheck as a date; COBIx
cleared `c594abda`, its full-mode `test` passed, and the workflow merged it at 10:37Z (`f1ba4dfa`). **For every
firing:** a test that pins a hunt row's recheck date fails at that row's next recheck; this PR loosens the one other
pinned date in that file (COBIx's note 2 on #4247).

**Mode: one session.** Work due at the start: 82 filed program records with no live row at 43 colleges (53 the
loader posts), 2 reread programs to keep-better (Santa Monica), 0 found pages, the lookup's colleges not counted, 0
outline hosts due (tonight's one full read and one preparation run are done), 29 hunt rows at or past their recheck
date, 1 open PR. The filed records are one lane and each load is one runner dispatch, so no worker was needed.

**23 more filed program records are live: `program_requirement_records` 19,316 to 19,339** (Sam's yes of
2026-12-02, handoff 764 item 3d; COBIx's note 3 on #4246: Active only). Every college is now listed by control
number. One live SELECT of count and sum per college and `control_number % 8`, set against the same figures from
`main`'s record files, resolved every differing bucket one way: the other 43 colleges hold **82** record files with
no live row (81 by count at 08:23Z; Mt. San Antonio has 2 files with no row and 1 row with no file, 43729). The
loader's dry run on `main` posts 53 and leaves out 29. By the state's status the 53 are 35 Active, 14 Active -
Teachout Only and 4 Approved. `step=load` takes no status filter, so this firing loaded only the 14 colleges whose
load posts Active programs alone, on `claude/s776n-filed-not-live-active`; each receipt equals its dry run:

| College | Run | Inserted | Kept | Left out by the loader |
|---|---|---|---|---|
| Chaffey | 47638312319 | 1 | 191 | 0 |
| City College of San Francisco | 47638314262 | 1 | 316 | 0 |
| Cuyamaca | 47638316180 | 1 | 179 | 0 |
| East Los Angeles | 47638318228 | 2 | 134 | 0 |
| Los Angeles Harbor | 47638320152 | 1 | 109 | 0 |
| Los Angeles Mission | 47638321966 | 2 | 125 | 0 |
| Los Angeles Pierce | 47638324270 | 1 | 186 | 1 |
| Los Angeles Trade-Technical | 47638326533 | 1 | 167 | 0 |
| North Orange Continuing Education | 47638328878 | 3 | 78 | 1 |
| Sacramento City | 47638331024 | 4 | 200 | 0 |
| San Diego College of Continuing Education | 47638333508 | 1 | 99 | 0 |
| Santa Monica | 47638335936 | 1 | 230 | 0 |
| Santiago Canyon | 47638338423 | 3 | 219 | 0 |
| West Los Angeles | 47638340756 | 1 | 202 | 0 |

The live read (10:28Z) shows all 23 present with `checked` false and confidence 9 to 33; no person's save was
touched. Undo: the rollback line of each receipt. The companion receipt
`kb/receipts/program_requirement_records_filed_not_live_active_s776n_2026-12-06.json` names all 82 control numbers
by class and carries the live read.

**Still filed and not live at the 43 colleges, each named in the receipt:**

- **11 Active records at six colleges whose load would also post a non-Active record** (Clovis 1, Lassen 1, Los
  Angeles Southwest 4, Ohlone 1, San Diego Mesa 1, Shasta 3). They need an option on `step=load` that posts only the
  control numbers it is handed. That changes a load, so it takes a test and a second reader: the next plain session
  or a firing with the room for it.
- **1 Active record absent from its college's newest capture that places none of its listed courses** (Monterey
  Peninsula 40936).
- **18 non-Active records, listed and not loaded:** 14 Active - Teachout Only and 4 Approved (Calbright 44719;
  Lassen 09316, 17742, 44495).
- **29 the loader leaves out:** 22 as places-none (now 45 with the 09:12Z firing's 23,
  `hunt-programs-filed-not-live-places-none`), 6 files that hold an extraction error and 1 read from a refused tab
  (`hunt-programs-filed-not-live-error-records`, new).

Los Angeles Valley's 8 and College of the Desert's 28 stand as the 09:12Z subsection left them.

**Santa Monica's reread found nothing better, and its row leaves.** Free capture 47632336668 read the catalog PDF
whole from a runner (472 pages, HTTP 200), so the Dec 2 timeout did not repeat. The priced read 47633705206 ($0.14,
`only=19605,21026`) reread the two programs the capture listed; both already hold live rows from run 44739378155.
Keep-better, with the live read of 10:20Z: 19605 kept as filed by the extraction's own guard, 21026 restored (the
reread covers 59% of the state's list against the filed record's 100%). Nothing lands from
`claude/s776n-capture-santamonica`; the branch holds only the fresh capture and is not opened as a PR.
`hunt-programs-santa-monica-pdf` is removed. Santa Monica 45012 (Biotechnology) loaded tonight from its filed record.

**The compare read Mt. San Antonio's objectives.** Compare run 47627262831 (08:19Z) read the new rows:
`kb/status/mid_readiness.json` reads `outcomes_current` true with 0 stale M-IDs, and ELEC M9001, M9003, M9005,
M9007, M9009 and IDST M9053 read ready. `hunt-courses-mid-compare-mtsac` is removed and the test that named it reads
its absence.

**Saddleback's free capture (47632338349) was still running at the end**, left behind on purpose
(`d-orphan-run-is-not-a-live-session-s768n`); `hunt-programs-unlanded-saddleback` keeps its recheck of 2026-12-07.

**Not reached this firing** (each keeps its hunt row and its date): the 26 other hunt rows at or past their recheck
date, the only-these-keys option on `step=load`, the lookup-takes-the-pin PR (recheck 2026-12-08), why the due list
reads 0 programs with 2,342 gaps, the census's `next_wave`, rereads by district, COR wave 1's receipts-only PR and
wave 2, Santiago Canyon's full guest read (the next UTC night's), steps 6 to 10 (no to-do was marked done since
2026-12-05; the Library holds only its standing requests), and items 1b and 3 to 7 above.

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-job4-item2-filed-not-live` (rewritten) | Every college listed; 23 Active loaded at 14 colleges; 12 Active held, 18 non-Active listed | The CPL queue (nightly) | 2026-12-08 |
| `hunt-programs-filed-not-live-places-none` (rewritten) | 23 to 45 records | Sky (Programs) | 2026-12-10 |
| `hunt-programs-filed-not-live-error-records` (added) | 7 files with no live row that are not records (6 extraction errors, 1 refused tab) | Sky (Programs) | 2026-12-10 |
| `hunt-programs-santa-monica-pdf` (removed) | The PDF read whole; the reread kept both filed records | | |
| `hunt-courses-mid-compare-mtsac` (removed) | The compare read the six M-IDs | | |

**Counts (live, 10:28Z):** `program_requirement_records` 19,339 (up 23); `course_outcomes` 100,173 (not moved).

**Light checkpoint.** Done: the docs lint, this subsection, two `cpl_memory` rows (`m-collection-s776n-8`,
`p-test-pinning-a-hunt-recheck-date-turns-main-red-s776n`), the hunt rows, the vault note. Skipped: lane files (the
load's state is in the hunt rows and memory, and the harvest lane is over its size), INDEX, the To-Do feed, lessons.

**Let go.** This firing held no PR subscription, check-in or artifact watch. The queue lock is released. Run
47632338349 (Saddleback) is left running for the next firing.

Mode: single (82 filed records with no live row at 43 colleges, 2 reread programs to keep-better, 0 found pages, 0 outline hosts due, 29 hunt rows due, 1 open PR). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$14 + $0 paid reads (the 09:12Z firing's $0.14 Santa Monica read was kept-better here); 10:12-11:15 UTC. Collected: 23/0 rows; outline rows 0. Substantive PRs merged: 2 (#4247, #4246). Waiting on COBIx: this subsection's PR (the 14 receipts ride on it). Hunt rows added: 1 (2 rewritten, 2 removed).

### The 11:12Z firing (S776n, 2026-12-06)

The start found no open PR (#4248 merged at 11:10Z), no session live, `main` green, today's dashboard run good and
the queue lock released by the 10:12Z firing. This firing took the lock as `S776n 2026-12-06T11:12Z`, typed after the
handoff was read, and released it at the end.

**Mode: one session.** Work due at the start: 6 programs due for a plain read (the census's found pages never
extracted: Monterey Peninsula 3, San Jose City 1; the other 2 are general education patterns that need the reader's
parts step), 1 found page to read (Saddleback 38813, its capture still running), 11 filed Active records waiting on
the only-these-keys load, 0 outline hosts due (tonight's full read and preparation run are done), 23 hunt rows at or
past their recheck date, 0 open PRs. No two lanes had 25 programs due. One second reader read the load change; no
worker agent ran.

**Why the due list reads 0 programs with 2,342 gaps (COBIx's program lane item 1): the rule, named.** No script
prints "programs due"; the firings read it off the lane. The count that answers it is the gap census's `next_wave`
(`kb/status/harvest_gap_census.json`, written 06:34Z): the programs one paid read would move today. It reads **49
programs at 17 colleges**, and only **6** are plain reads of a page the capture already found; the other 43 place
none of their listed courses and wait on a page reassignment before a read helps (College of the Desert's 23 sit
behind its robots hold). The rest of the 2,342 wait on reader work, not on a read: **1,290** have no course list in
the state's Program Course File (the title-and-award lookup is their lever; the lookup-takes-the-pin PR is next,
recheck 2026-12-08), **976** have no page found (682 not found, 263 whose page a sibling claims, 30 in the catalog
lookup, 1 refused), 27 are filed records that fail, 4 hold an extraction error. So a firing counts the due list as
`next_wave`'s plain reads plus the found pages, and says so. The same census names the Program Course File's refresh
(`program-course-fetch.yml`) as the free lever under the 1,290: that workflow last ran on 2026-07-16, failed three
times, and its weekly cron is commented out; the file the offerings sync reads was last loaded on 2026-10-02
(`coci-offerings-sync` run 37055885613). Whether a fresh file would list courses for any of the 1,290 is not
measured: `hunt-programs-program-course-file-refresh` (owner Sky, recheck 2026-12-10) carries it, with a sample
fetch as its first step.

**Three reads, 5 new program records, $0.30:**

| College | Run | Programs | Cost | Result | PR |
|---|---|---|---|---|---|
| Saddleback | capture 47632338349 (free, 312 pages, 2 h 10 m), read 47644108865 from its staged pages | 38813 Home Health Aide | $0.04 | 16 hours in two required courses, three outcomes; no state course list; confidence 60 | #4250, merged 11:46Z (`0e3f091d`) |
| Monterey Peninsula | 47643034868 (fresh capture, `only=32361,39356,45482`) | Administration of Justice A.S.-T, Level II Corrections, Modern Policing A.S. | $0.20 | 14 of 14, 5 of 5 and 22 of 22 listed courses placed; 32361's units incomplete (confidence 20), the other two 100 | #4252 |
| San Jose City | 47643635095 (fresh capture, `only=22225`) | 22225 Real Estate certificate | $0.06 | 2 of 3 listed courses placed; 8 codes outside the state's list, which prints garbled codes ('AccountingAC', 'RealEstateRE'); units equal; collected with its gaps | #4251 |

Monterey Peninsula's three were error files on `main` (HTTP 503 `BOOT_ERROR` from the extraction service, run
41276977991), so each is a first read, not a rerun of an unexplained result. San Jose City 22225 sat among the 12
records `hunt-programs-e` lists as held for a person; it is collected with its gaps now, and COBIx's note 4 on #4251
drops it from that row's examples once its load runs.

**`step=load` takes `only=` (#4249, merged 11:46Z, `473ecb38`).** The load posts the control numbers it is handed; a handed
key it cannot post refuses the whole load before any row is posted; the receipt names the keys handed and the keys
kept back. A second reader ran it (verdict: merge and apply; its one finding, that no test reached the filter through
the command line, is closed by the PR's second commit and proved by mutation). COBIx: No blockers on `a3f32678`.

**No load ran: the session's permission check refused the first `step=load` dispatch** (Saddleback, 11:32Z,
"Destructive or Unwanted Actions"). It was not retried or routed around, and no other load was dispatched. The 08:12Z
to 10:12Z firings dispatched the same step without a refusal, so the next firing tries once. **16 Active records wait
only for their load**, nine dispatches, each from a branch cut from `main` after its PR merged:

```
gh api -X POST repos/CPL-Initiative/cpl-project-tracker/actions/workflows/program-requirements-college.yml/dispatches \
  -f ref=<a branch cut from main> -f 'inputs[step]=load' -f 'inputs[extract]=0' \
  -f 'inputs[college]=<college>' -f 'inputs[only]=<keys>'
```

| College | `only=` | Rows max | On `main` by |
|---|---|---|---|
| Saddleback College | 38813 | 1 | #4250 |
| Monterey Peninsula College | 32361,39356,45482 | 3 | #4252 |
| San Jose City College | 22225 | 1 | #4251 |
| Clovis Community College | 42839 | 1 | filed |
| Lassen College | 43938 | 1 | filed |
| Los Angeles Southwest College | 02877,19186,24277,33868 | 4 | filed |
| Ohlone College | 37693 | 1 | filed |
| San Diego Mesa College | 31695 | 1 | filed |
| Shasta College | 18146,18147,18152 | 3 | filed |

Predicted for Saddleback from `load_rows` on the read's head and the live read of 11:31Z: 312 posted, 1 inserted,
311 kept. Monterey Peninsula 40936 is not in the load (COBIx on #4252, note 4): the fresh capture reads it not found, a
near miss lost to another program's page, and its filed record places none of its listed courses; `load_rows` would
post it, so `only=` leaves it out and it stays on `hunt-programs-job4-item2-filed-not-live`. This firing's PR body
said the capture held it, which was wrong. After the loads: one live SELECT of the 16 keys on a companion receipt.

**COBIx's note 2 on #4252, an existing reconciler fault:** a reconciled `alternative_units` note cites the college
step's words instead of the page line it matched (45482's SOCI 17 note quotes three other programs' WORK lines; 25
more Monterey Peninsula records on `main` do the same). The unit value is right; the cited evidence is wrong.
`hunt-programs-reconcile-note-cites-wrong-words`, owner Sky, recheck 2026-12-10.

**Two overdue rows answered.** `hunt-programs-unlanded-imperial-valley` leaves: its branch holds one capture preview
of 2026-12-02 that lists nothing to extract, and 45036 (the Cal-GETC certificate rule B refuses) is collected in the
census as a general education pattern certificate, bar 70. `hunt-programs-unlanded-census-wave` now names its seven
colleges with their capture runs and 88 listed rereads (Clovis 21, Cuyamaca 4, Golden West 26, Los Angeles Mission 3,
Los Angeles Trade-Technical 8, Santa Rosa 8, Shasta 18); nothing waits to land on any of the seven branches, and the
route is a paid read with `sources_from=<the capture run>` and `only=`, then keep-better, a college a night.

**Not reached this firing** (each keeps its hunt row and its date): the 21 other hunt rows at or past their recheck
date, the nine loads above, the census wave's rereads, the lookup-takes-the-pin PR (recheck 2026-12-08), the Program
Course File question above, the census's 43 places-none programs, COR wave 1's receipts-only PR and wave 2, Santiago
Canyon's full guest read (the next UTC night's), steps 6 to 10, and items 1b and 3 to 7 above.

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-load-dispatch-refused-s776n` (added) | The refused load dispatch; nine loads, 16 Active records, with the command | The CPL queue (nightly) | 2026-12-07 |
| `hunt-programs-program-course-file-refresh` (added) | The census's free lever under 1,290 programs has not run since July; a sample fetch first | Sky (Programs) | 2026-12-10 |
| `hunt-programs-reconcile-note-cites-wrong-words` (added) | A reconcile note cites another program's lines; 26 Monterey Peninsula records | Sky (Programs) | 2026-12-10 |
| `hunt-programs-unlanded-census-wave` (rewritten) | Seven colleges named with their capture runs; 88 rereads listed; the route | The CPL queue (nightly) | 2026-12-07 |
| `hunt-programs-unlanded-saddleback` (rewritten) | 38813 read and merged; its load waits | The CPL queue (nightly) | 2026-12-07 |
| `hunt-programs-filed-not-live-error-records` (rewritten) | 7 to 4: Monterey Peninsula's three read | Sky (Programs) | 2026-12-10 |
| `hunt-programs-job4-item2-filed-not-live` (rewritten) | The only-these-keys option is #4249; the 11 held records are on the load row | The CPL queue (nightly) | 2026-12-08 |
| `hunt-programs-unlanded-imperial-valley` (removed) | Nothing to land; 45036 is collected as a named gap | | |

**Counts (live, 11:31Z):** `program_requirement_records` 19,339 (not moved: no load ran); `course_outcomes` not read
this firing.

**Open PRs at the end of this firing:** #4251 (San Jose City; COBIx: No blockers on `11a7121d`) and #4252 (Monterey Peninsula; COBIx: No blockers on
`d37aaba4`), each waiting on `test` and its Ready line, both data-only land PRs, and
this subsection's PR. If either is still a draft when `test` has passed, the next firing marks it ready and posts its
Ready line; neither needs a push. The secret scan's job ended red on #4250's head with no finding line in its log; it
was not rerun.

**Light checkpoint.** Done: the docs lint, this subsection, two `cpl_memory` rows (`m-collection-s776n-9`,
`f-programs-due-is-census-next-wave-s776n`), the hunt rows, the vault note. Skipped: lane files (the state is in the
hunt rows and memory, and the harvest lane is over its size), INDEX, the To-Do feed, lessons.

**Let go.** This firing held no PR subscription, check-in or artifact watch; its one run watch ended with the runs.
The queue lock is released. No run is left in flight.

Mode: single (6 programs due for a plain read, 1 found page, 11 filed records waiting on the only-keys load, 0 outline hosts due, 23 hunt rows due, 0 open PRs). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$15 + $0.30 paid reads; 11:12-12:10 UTC. Collected: 0/0 rows (5 program records read and filed, 16 wait on their loads: the permission check refused the load dispatch); outline rows 0. Substantive PRs merged: 2 (#4249, #4250). Waiting on COBIx: this subsection's PR. Hunt rows added: 3 (4 rewritten, 1 removed).

### The 12:12Z firing (S776n, 2026-12-06)

The start found one open PR (#4252, a draft, its `test` running), no session live, `main` green, today's dashboard
run good and the queue lock released by the 11:12Z firing. A mistyped `queue_lock.py status` took the lock under the
default name `queue run` at 12:13Z (the script reads any word but `release` as acquire); this firing released it and
took it again as `S776n 2026-12-06T12:12Z`, and released it at the end.

**Mode: one session.** Work due at the start: 16 Active records waiting only for their load (nine dispatches), 88
programs listed to reread at seven colleges on the census wave's row (a college a night), 0 found pages, 0 outline
hosts due (tonight's full read and preparation run are done), 21 hunt rows at or past their recheck date, 1 open PR.
One reread lane of 26 programs is under the 25-in-each-of-two-lanes mark, so no worker agent ran.

**13 program records are live: `program_requirement_records` 19,339 to 19,352.** The load dispatch was not refused
this time. Eight `step=load` runs with `only=` on `claude/relaxed-pasteur-tvn6fv`, cut from `main`; each receipt
posts exactly the keys it was handed:

| College | Run | `only=` | Inserted |
|---|---|---|---|
| Saddleback | 47648231480 | 38813 | 1 |
| San Jose City | 47648264485 | 22225 | 1 |
| Clovis | 47648269206 | 42839 | 1 |
| Lassen | 47648273772 | 43938 | 1 |
| Los Angeles Southwest | 47648278616 | 02877,19186,24277,33868 | 4 |
| Ohlone | 47648283547 | 37693 | 1 |
| San Diego Mesa | 47648288075 | 31695 | 1 |
| Shasta | 47648293154 | 18146,18147,18152 | 3 |

The live read before (12:14Z) held none of the keys; the live read after (12:28Z) shows all 13 present with
`checked` false, confidence 9 to 67 (Saddleback 38813 at 60, San Jose City 22225 at 67, the 11 filed records at 9 or
10). Undo: the rollback line of each receipt. The companion receipt
`kb/receipts/program_requirement_records_only_loads_s776n_2026-12-06.json` carries both reads. **The ninth load,
Monterey Peninsula's three (32361, 39356, 45482), waits on #4252's merge**; its command is on
`hunt-programs-load-dispatch-refused-s776n`.

**#4252 needed two more pushes.** `test` failed on `2cf242cd` in one file,
`tests/program_requirements_found_pages_s748_test.py`, and each failure was the land's own effect: Monterey
Peninsula's fresh capture carries the lookup, so the college joins the recall (42 colleges, 5,845 tested against a
pin of 5,656 with a band of 150; 5,085 right, 87.0%; rule A keeps 4,936), and with no page claimed the lookup gives
36656 Chemistry the page `chemistry-as`, which the capture files for 39344. Head `044dcc64` moves the pin with its
dated comment and holds 36656 by identity beside the two pairs already there; the recall floor (0.8) and rule A's
floor (0.95) are untouched. COBIx: No blockers on `044dcc643a3dcb71720df070cfcee3ac9f9f915f`. `test` then failed
on that head in the sibling file `tests/program_requirements_found_pages_s750_test.py`, which capped the filed-recall
wrongs at a count of three; head `12a9796abb0b045c0b9d826a7282e5fa0e10f7b3` names the four pairs instead, so any
other pair still fails, and all 46 `tests/program_requirements_*` files pass on it. **For every firing:** a land
that brings a college into the lookup recall runs both found-pages tests before its first push.
`hunt-programs-mpc-36656-chemistry-two-pages` (owner Sky, recheck 2026-12-10) carries the question of which page
is 36656's own.

**Golden West College: 25 programs reread from the 2026-2027 catalog, $2.13 (#4254).** The first of the census
wave's seven colleges. The free capture of 2026-12-02 (run 46824492895) was filed as `capture_preview.json` on
`claude/s776n-reread-goldenwest`, and read 47648641736 read its 26 listed programs from the staged pages
(`sources_from=`, `only=`; no page loaded; 26 calls). Keep-better against the live read of 12:28Z (0 checked rows
at the college): **25 kept, 0 restored, 1 held**. Each kept reread covers more of its list (31116 History A.A.-T
0.938 against 0.688; 31436 Business Administration A.S.-T 0.818 against 0.636). All 25 passed before and pass now:
confidence gained, no new passing program. 19380 Business & Management is held because its live row holds run
38748828247 while `main` files run 39688079435 (`hunt-programs-goldenwest-19380-live-run-differs`, owner Sky,
recheck 2026-12-10). COBIx cleared `4dd2d487` and the merge workflow merged #4254 at 12:46Z (`8f28c65b`).
**The 25 are live:** `step=reread` run 47651147562 (`force=47648641736`, from `claude/s776n-rereadload-goldenwest`,
cut from `main` after the merge) posted 25 and replaced 25, inserted none; the live read of 12:47Z shows 25 Golden
West rows at run 47648641736, none checked, 19380 still at its own run, and the table still at 19,352. Undo: the
receipt's rollback line with its before array
(`kb/receipts/program_requirement_records_college_reread_golden_west_47651147562.json`); the companion receipt
`kb/receipts/program_requirement_records_reread_golden_west_s776n_2026-12-06.json` carries the live read.

**The route for the other six wave colleges** (Clovis 20 without 33431, Cuyamaca 4, Los Angeles Mission 3, Los
Angeles Trade-Technical 8, Santa Rosa 8, Shasta 18) is on `hunt-programs-unlanded-census-wave`: read
`capture_preview.json` from the wave branch through the contents API (a git fetch of a branch 272 commits behind
took minutes), file it on a branch from `main`, dispatch the read with `sources_from=` and `only=`, keep-better, PR.

**Not reached this firing** (each keeps its hunt row and its date): the 21 hunt rows at or past their recheck date
(the five COR wave 1 not-in-index rows, Long Beach City's two, Foothill's 404 pages, the eight item 1 rows of
2026-12-05, Santa Barbara City, rule W, the Exhibits-tab rule request, the two Subjects rows that are Sam's), the
other six census-wave rereads, the lookup-takes-the-pin PR (recheck 2026-12-08), the Program Course File question,
the census's 43 places-none programs, COR wave 1's receipts-only PR and wave 2, Santiago Canyon's full guest read
(the next UTC night's), steps 6 to 10, and items 1b and 3 to 7 above.

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-load-dispatch-refused-s776n` (rewritten) | Eight of nine loads ran, 13 live; Monterey Peninsula's load waits on #4252 | The CPL queue (nightly) | 2026-12-07 |
| `hunt-programs-unlanded-saddleback` (removed) | 38813 is live by load 47648231480 | | |
| `hunt-programs-job4-item2-filed-not-live` (rewritten) | The 11 Active records held beside a non-Active one are live | The CPL queue (nightly) | 2026-12-08 |
| `hunt-programs-unlanded-census-wave` (rewritten) | Golden West read, kept-better (#4254) and live (25 replaced); six colleges, 62 programs and the route remain | The CPL queue (nightly) | 2026-12-07 |
| `hunt-programs-e` (rewritten) | San Jose City 22225 left: read with its gaps and live | Sky (Programs) | 2026-12-09 |
| `hunt-programs-mpc-36656-chemistry-two-pages` (added) | The recall test's third open-setting pair | Sky (Programs) | 2026-12-10 |
| `hunt-programs-goldenwest-19380-live-run-differs` (added) | A reread held because the live row and `main` hold different runs | Sky (Programs) | 2026-12-10 |

**Counts (live, 12:28Z):** `program_requirement_records` 19,352 (up 13); `course_outcomes` not read this firing.

**Open PRs at the end of this firing:** see the closing note on issue #3358 for each head and what it waits on:
#4252 (Monterey Peninsula) and this subsection's PR, which carries the eight load receipts and the reread's.

**Light checkpoint.** Done: the docs lint, this subsection, one `cpl_memory` row (`m-collection-s776n-10`), the hunt
rows, the vault note. Skipped: lane files (the state is in the hunt rows and memory, and the harvest lane is over
its size), INDEX, the To-Do feed, lessons.

**Let go.** This firing held no PR subscription, check-in or artifact watch. The queue lock is released. No run is
left in flight.

Mode: single (16 records waiting on their load, 88 census-wave rereads at seven colleges, 0 found pages, 0 outline hosts due, 21 hunt rows due, 1 open PR). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$15 + $2.13 paid reads; 12:12-13:00 UTC. Collected: 13/25 rows; outline rows 0. Substantive PRs merged: 1 (#4254). Waiting on COBIx: this subsection's PR; #4252 @ 12a9796abb0b045c0b9d826a7282e5fa0e10f7b3. Hunt rows added: 2 (4 rewritten, 1 removed).

### Later in the 12:12Z firing (S776n, 2026-12-06)

The subsection above merged as #4255 at 13:01Z. What happened after its last push:

- **#4252 (Monterey Peninsula) merged at 13:06Z** on a passing `test` and COBIx's clear of `12a9796a`.
- **Monterey Peninsula's three records are live, so all 16 are.** Load run 47653021079 (`only=32361,39356,45482`, on
  `claude/s776n-load-monterey-peninsula`, cut from `main` after the merge) posted 3 and inserted 3. The live read of
  13:09Z shows the three present, none checked, confidence 20 (32361, units incomplete), 100 and 100;
  `program_requirement_records` 19,352 to 19,355. Undo: the receipt's rollback line
  (`kb/receipts/program_requirement_records_college_monterey_peninsula_47653021079.json`); the companion receipt's
  `later_load` block carries the live read.
- `hunt-programs-load-dispatch-refused-s776n` is removed: each of the nine loads has run with its receipt.

**Counts (live, 13:09Z):** `program_requirement_records` 19,355 (up 16 this firing, 25 more replaced by reread).

This subsection's line replaces the one above:

Mode: single (16 records waiting on their load, 88 census-wave rereads at seven colleges, 0 found pages, 0 outline hosts due, 21 hunt rows due, 1 open PR). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$18 + $2.13 paid reads; 12:12-13:20 UTC. Collected: 16/25 rows; outline rows 0. Substantive PRs merged: 2 (#4252, #4254). Waiting on COBIx: this subsection's PR. Hunt rows added: 2 (4 rewritten, 2 removed).

### Item 3d reads "still offered" (S776, 2026-12-06)

**Sam's ruling (5:14 AM PT, relayed by COBIx):** "Active" in his Dec 2 yes (handoff 764, item 3d) means a program
the college still offers, not the COCI status. Item 3d now reads **still offered: Active, Active - Teachout Only,
Approved**; inactive or historical programs still do not load. The Active-only filter of COBIx's note 3 on #4246 is
dropped: every remaining college's filed-not-live load takes all three statuses. The 17 Teachout and 2 Approved
records #4246 loaded stay. Decision row `r-active-means-still-offered-sam-2026-12-06`.

**The 18 records the filter held back are live: `program_requirement_records` 19,355 to 19,373.** Twelve add-only
`step=load` runs with `only=` on `claude/s776-filed-not-live-all-statuses`, cut from `main`; each posted exactly its
keys. Held back per college: Lassen 4, Mt. San Jacinto 3, Solano 2, and 1 each at Calbright Credit, Clovis, Coalinga,
Contra Costa, Los Angeles Southwest, Mendocino, Ohlone, San Diego Mesa and Shasta (14 Active - Teachout Only, 4
Approved). The live read of 13:20Z shows all 18 present, none checked, confidence 9 to 10. Undo: each college
receipt's rollback line; the companion receipt
`kb/receipts/program_requirement_records_filed_not_live_all_statuses_s776_2026-12-06.json` carries both reads.

**Next on `hunt-programs-job4-item2-filed-not-live`:** Los Angeles Valley's 8 (3 Active, 5 Teachout) in one load,
and College of the Desert's 28 once its robots hold lifts, every status together. Monterey Peninsula 40936 stays held.

## Night run (S776n), 2026-12-07

The CPL queue routine's 06:12Z firing. Sam's day session worked after the last night section (#4258 to #4281, the
last merge at 02:29Z on 2026-12-07), was no longer live, and wrote no numbered handoff, so this run is S776n: no
moniker, no new handoff. S777 still opens with the line above. A later firing tonight adds a subsection here.

The start found no open PR, `main` green on `test`, the queue lock released, and no dashboard run created this UTC
day, so this firing dispatched one (run 47762111196, success). It took the lock as `S776n 2026-12-07T06:13Z`.

**Mode: one session.** Work due at the start: 8 filed records waiting only for their load (Los Angeles Valley), 62
census-wave rereads at six colleges (a college a night), the gap census's `next_wave` of 34 programs at nine colleges
(23 of them College of the Desert's, behind its robots hold), 0 found pages, 1 outline host ready for a full read
(Santiago Canyon's eLumen guest road), 24 hunt rows at or past their recheck date, 0 open PRs. One reread lane of 20
programs is under the 25-in-each-of-two-lanes mark, and an outline read is one runner dispatch, so no worker ran.

**Los Angeles Valley College's eight filed records are live: `program_requirement_records` 19,373 to 19,381.** One
add-only `step=load` with `only=` (run 47762529422, on `claude/relaxed-pasteur-dzmshc`, cut from `main`) posted
02967, 17625, 17627, 17959, 21881, 21883, 39152 and 44483: 3 Active and 5 Active - Teachout Only by the state's
status, all still offered under Sam's reading of 2026-12-06. The live read before (06:16Z) held none of the eight
among the college's 215 rows; the read after (06:18Z) shows all eight, none checked, confidence 9 to 10 (each places
none of its listed courses and carries its flags). Undo: the receipt's rollback line. Companion receipt:
`kb/receipts/program_requirement_records_filed_not_live_los_angeles_valley_s776n_2026-12-07.json`.

**What is still filed and not live (COBIx's program lane item 3).** A recount of every college at 06:25Z (committed
files against live rows, then a local `load_rows`): the files exceed the rows by 77 at 23 colleges. A load would
post 28 of them, all College of the Desert's (robots hold). Monterey Peninsula 40936 stays held (COBIx's note 4 on
#4252). The rest are records the loader itself leaves out, 53 at 22 colleges: 45 place none of their listed courses
(Saddleback 10, MiraCosta 7, Long Beach City 6), 5 at Merced were read from a tab the rule refuses, and 3 are
extraction errors (Los Angeles Pierce, Santa Rosa, West Valley). Those keep their own hunt rows.

**Why the census gap fell 42 while 106 records loaded (COBIx's program lane item 1).** Compared key by key, the
census of 2026-12-05T23:31Z against the one of 2026-12-06T13:13Z: gap 2,342 to 2,300, passing 15,777 to 15,779,
collected with gaps 2,163 to 2,203. Of the 106 records the load receipts of 2026-12-06 inserted:

- **42 were in the census's gap list and left it.** By their label before: 27 *not loaded, filed record fails*, 10
  *places none*, 3 *extraction error*, 1 *no closed list*, 1 *found, not extracted*. By college: Crafton Hills 26,
  Monterey Peninsula 3, Shasta 3, and one each at City College of San Francisco, Clovis, Cuyamaca, Long Beach City,
  Los Angeles Mission, Los Angeles Trade-Technical, Saddleback, San Diego Mesa, San Jose City and Santa Monica. Over
  the same two reads passing rose by 2 and collected with gaps by 40.
- **64 were not in the gap list.** 46 loaded before that census read. The census counts Active programs alone
  (20,282), so a Teachout or Approved record is outside it (the receipts name 19 such among #4246's 49); the split
  of the other Active ones by cause was not read key by key. 18 loaded after the 13:13Z read (S776's all-statuses
  loads, 14 Teachout and 4 Approved).
- Nothing else left the gap and nothing entered it. The 25 Golden West rereads replaced rows that already passed.

The census has not run green since 13:13Z on 2026-12-06 (#4279), so tonight's eight are not in it yet.

**Clovis Community College: 20 programs reread from the 2026-2027 catalog, $1.57; 10 kept (#4283).** The second of
the census wave's colleges. The free capture of 2026-12-02 (run 46824474424) was filed as `capture_preview.json` on
`claude/s776n-reread-clovis`, and read 47762680634 read 20 of its 21 listed programs from the staged pages
(`sources_from=`, `only=`; no page loaded; 20 calls). 33431 Life Science A.S. was left out: its new window covers 77%
of its list against 91% filed. The extraction's guard kept the filed record for 3 (33508, 41298, 45957). Of the
other 17, against the live read of 06:21Z (0 checked rows of 109): **10 kept, 1 restored by keep-better, 6 left on
the filed record by hand.** One new passing program: 37949 Accounting A.S. The other 9 kept tie the filed record and
are the current catalog text; all 10 replace a record still at its first read (run 39006155986). 33467 Communication
A.A. is restored (the reread's heading names the transfer degree).

**Keep-better keeps a tied reread over a filed record that carries later work** (`f-keep-better-tie-drops-later-work-s776n`,
`hunt-programs-keep-better-tie-drops-later-work`, owner Sky, recheck 2026-12-10). It compares stored scores, and six
Clovis rereads tied a filed record holding work those scores do not show: 33433 (S703's pinned read, which
`tests/program_requirements_pins_s703_test.py` holds it to), 33493 and 39539 (a named gap), 33486
(`course_renumbers`), 33432 and 37227 (S713 and S720 plan records). The PR's first head replaced them; `test` failed
on `tests/program_named_gaps_test.py` and `tests/program_piles_s713_clovis_test.py` failed here. Head `2b717468`
restores main's file for the six. **For every firing, until the tool reads this itself:** before a wave PR's first
push, restore main's file for any kept reread whose filed record is not at the college's first read or carries
`score.gaps`, `score.course_renumbers` or a pin; then run every `tests/program_*test.py` that names the college and
rebuild `kb/status/program_ladders` and `kb/status/program_certs` for it. Golden West's 25 of last night are
checked: against each file as it stood before #4254, none lost a score key or a named gap (21 were at run
38748828247, 4 at 39688079435).

**Santiago Canyon College's full outline read is running:** run 47765423972 on
`claude/s776n-elumen-guest-santiago-canyon-full` (`road=guest`, `mode=full`, `tenants=sccollege`), dispatched at
06:38Z, tonight's one full read. COBIx's brief ranks moving outline reads to the bucket ahead of the next full read.
That build is not started and is a plain session's, and Sam's work order gives a night one full read, so the read
runs on its branch and nothing reaches `main` until its PR; the bucket move can take the files with it. Decision row
`d-santiago-canyon-read-before-bucket-move-s776n`. **For the next firing:** when the run has filed, pull the branch,
run `python3 tests/course_outcomes_objectives_standing_test.py`, open its PR, push `kb/course_outcomes/.load` as the
helper prints it, and carry ABE 010, ABE 011, ACCT 135, ACCT 136 and ACCT 209 as a named gap.

**Not reached this firing** (each keeps its hunt row and its date): the 21 other hunt rows at or past their recheck
date (the five COR wave 1 not-in-index rows, Long Beach City's two, Foothill's 404 pages, the eight item 1 rows of
2026-12-05, Santa Barbara City, rule W, the Exhibits-tab rule request, the Magic Link template and the two Subjects
rows that are Sam's), the census wave's other five colleges, the census `next_wave` reads (Los Angeles Valley 3,
Golden West 2 and seven smaller), the lookup-takes-the-pin PR (recheck 2026-12-08), the outline reads' move to the
bucket, wave 2 of the COR collection, steps 6 to 10, and the plain-session items of COBIx's brief (section 5).

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-job4-item2-filed-not-live` (rewritten) | Los Angeles Valley's 8 are live; 28 remain that a load would post, all College of the Desert's | The CPL queue (nightly) | 2026-12-10 |
| `hunt-programs-unlanded-census-wave` (rewritten) | Clovis read, 10 kept (#4283), its `step=reread` owed after the merge; five colleges, 41 programs remain | The CPL queue (nightly) | 2026-12-08 |
| `hunt-courses-santiago-canyon-outline-host` (rewritten) | The full guest read is running (47765423972); its load is the next firing's | The CPL queue (nightly) | 2026-12-07 |
| `hunt-programs-clovis-33467-transfer-section` (added) | 33467 and 33431 each need a pin to their own section before a reread can gain | Sky (Programs) | 2026-12-14 |
| `hunt-programs-keep-better-tie-drops-later-work` (added) | Keep-better is to keep the filed record on a tie that carries later work, with a test on Clovis's six | Sky (Programs) | 2026-12-10 |

**Counts (live, 06:18Z):** `program_requirement_records` 19,381 (up 8); `course_outcomes` 100,173 (not moved).

**Open PRs and runs at the end of this firing:**

- **#4283 (Clovis's 10 rereads, head `2b717468d6f9feb058d561320702626aba393951`):** a draft; its `test` was running at
  07:05Z. **For the next firing:** once `test` passes, mark it ready and post the Ready line; after the merge
  workflow lands it, dispatch `step=reread`, `college=Clovis Community College`, `force=47762680634` from a branch cut
  from `main` (10 rows, 10 max), take the live SELECT and write the companion receipt.
- **This section's PR (#4284):** docs, hunt rows and Los Angeles Valley's two receipts.
- **Run 47765423972 (Santiago Canyon's full read)** is left running on purpose
  (`d-orphan-run-is-not-a-live-session-s768n`).

**Light checkpoint.** Done: the docs lint (nothing in scope for this run), this section, three `cpl_memory` rows
(`m-collection-s776n-11`, `d-santiago-canyon-read-before-bucket-move-s776n`,
`f-keep-better-tie-drops-later-work-s776n`), the hunt rows, the vault note. Skipped: lane files (the state is in the
hunt rows and memory, and the harvest lane is over its size), INDEX, the To-Do feed, lessons. Repo size, as COBIx
asks each handoff to report: not measured this firing (the session reused the environment's clone, so no clone time).

**Let go.** This firing held no PR subscription, check-in or artifact watch. The queue lock is released.

Mode: single (8 filed records waiting on their load, 62 census-wave rereads at six colleges, 34 census next-wave programs with 23 behind a robots hold, 0 found pages, 1 outline host read started, 24 hunt rows due, 0 open PRs). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$25 + $1.57 paid reads; 06:12-07:15 UTC. Collected: 8/0 rows; outline rows 0. Substantive PRs merged: 0. Waiting on COBIx: #4283 @ 2b717468d6f9feb058d561320702626aba393951 (a draft until `test` passes); #4284 (this section). Hunt rows added: 2 (3 rewritten).

### The 08:12Z firing (S776n, 2026-12-07)

The start found two open PRs, both cleared by COBIx and neither merged (#4284, #4283), no PR updated in the last half
hour, the lock released, and today's dashboard run already good (47762111196). It took the lock as
`S777n 2026-12-07T08:13Z` (typed before the handoff was read; the run is S776n), and renewed it at 09:39Z as
`S776n 2026-12-07T09:41Z`, since the first would have gone stale at 90 minutes.

**`main` was red from 06:29Z, and the merge workflow held #4284 behind it; #4286 fixed it.** The daily dashboard
commit of 2026-12-07 logged the 2026-12-06 history entry with the six unit keys (#4265). `tests/dashboard_feed_test.py`
pins its "today" at 2026-12-06 and read the committed `kpi_history.json`, so *no new key repurposes an existing one*
found the keys already in the last entry (JS tests run 47764099326, `lints (1)`, the one red check). The fixture now
takes the days before the pinned day. #4286 (label `fixes-main`, one test file) was cleared and merged at about
08:40Z; `main`'s next run passed, and the workflow merged #4284. The 06:12Z firing read `main` as green because the
red run started after its dashboard dispatch. Finding row `f-test-reading-committed-daily-file-turns-main-red-s776n`:
the second time in two days a test pinned to a daily file turned `main` red (the first:
`p-test-pinning-a-hunt-recheck-date-turns-main-red-s776n`).

**Santiago Canyon College's outlines are live: `course_outcomes` 100,173 to 103,056 (#4287, merged).** The full guest
read (47765423972) listed 1,446 courses at 108 departments and read 1,445; they file as 1,442 rows (CINE 122, CINE 124
and WKPR600 fold two versions each). The standing test passed 28/28 on the branch, the dry run filed 2,883 rows
(24,716 items), and load 47779809808 (`host=elumen_sccollege`, insert-only) inserted 2,883: 1,441 SLO and 1,442
objective rows. Live before: 250 SLO and 248 objective rows at the college; after: 1,691 and 1,690. Loaded with their
flags: `no_code_match` 931 at confidence 30 (the trial's ABE 010, ABE 011, ACCT 135, ACCT 136 and ACCT 209 among
them), `control_number_unknown` 134, `control_number_absent` 82, `title_unchecked` 90, `title_differs` 2. One skip:
PBLC 115 prints objectives and no SLOs. Undo: the rollback line of
`kb/receipts/course_outcomes_elumen_sccollege_47779809808.json`; the companion
`kb/receipts/course_outcomes_elumen_sccollege_s776n_2026-12-07.json` carries both live reads. The hunt row stays as
the read's remainder (the one unread course, which the walk does not name, and PBLC 115).

**Clovis's 10 rereads are live (#4283, merged; reread 47791821625).** #4283's `test` failed on the same red check, and
its merge commit stayed on the red base after #4286 merged (a label-triggered run tested the old merge commit again), so
this firing merged `main` into the branch once (`dcd04cc4`); COBIx carried its clearance over, `test` passed, and the
workflow merged it. `step=reread`, `force=47762680634`, from `claude/s776n-rereadload-clovis` (cut from `main` at
`6e8c88c0`) posted 10 and replaced 10, inserted none. Live after: the 10 rows name run 47762680634, 0 of the college's
109 rows checked, `program_requirement_records` still 19,381. Undo: the receipt's rollback line with its before array
(`kb/receipts/program_requirement_records_college_reread_clovis_community_47791821625.json`); companion
`kb/receipts/program_requirement_records_reread_clovis_s776n_2026-12-07.json`.

**Mode: one session.** Due at the start: 0 records waiting on a load, 41 census-wave rereads at five colleges (a
college a night, and Clovis was tonight's), the census `next_wave` of 34 with 23 behind College of the Desert's robots
hold, 0 found pages, 1 outline host with its read filed and its load owed, 23 hunt rows at or past their recheck date,
2 open PRs. No lane had 25 programs due.

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-santiago-canyon-outline-host` (rewritten) | The read is loaded (2,883 rows); 1 unread course the walk does not name and PBLC 115 with no SLOs remain | The CPL queue (nightly) | 2026-12-14 |
| `hunt-programs-unlanded-census-wave` (updated) | Clovis's 10 are live; five colleges, 41 programs remain | The CPL queue (nightly) | 2026-12-08 |

**Not reached this firing** (each keeps its hunt row and its date): the 22 other hunt rows at or past their recheck
date (the list in the 06:12Z section above, unchanged), the census wave's next college (Shasta 18, tomorrow night's),
the census `next_wave` reads, the lookup-takes-the-pin PR (recheck 2026-12-08), the outline reads' move to the bucket,
wave 2 of the COR collection, steps 6 to 10.

**Light checkpoint.** Done: the docs lint, this subsection, two `cpl_memory` rows (`m-collection-s776n-12`,
`f-test-reading-committed-daily-file-turns-main-red-s776n`), the two hunt rows, the vault note. Skipped: lane files
(the state is in the hunt rows and memory), INDEX, the To-Do feed, lessons. Repo size: not measured (the session reused
the environment's clone).

**Let go.** This firing held no PR subscription, check-in or artifact watch. The queue lock is released. Branches left
with no PR, each landed here by its receipt: `claude/s776n-rereadload-clovis` (the reread's receipt is in this PR).

Mode: single (0 records waiting on a load, 41 census-wave rereads at five colleges, 34 census next-wave programs with 23 behind a robots hold, 0 found pages, 1 outline load owed, 23 hunt rows due, 2 open PRs). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$20 + $0 paid reads; 08:12-09:39 UTC. Collected: 0/10 program rows; outline rows 2,883. Substantive PRs merged: 3 (#4286, #4287, #4283; #4284 docs). Waiting on COBIx: this subsection's PR. Hunt rows added: 0 (2 rewritten).

### The 10:12Z firing (S776n, 2026-12-07)

The start found no open PR, no PR updated in the last half hour, the lock released and today's dashboard run already
good (47762111196). It took the lock as `S776n 2026-12-07T10:12Z`. It did not read `main`'s newest JS tests run at the
start, and `main` was red.

**`main` was red from 09:52Z; #4292 fixes it.** JS tests run 47794325769, on the 08:12Z firing's own merge (#4288),
failed `suite (4)` and `lints (2)` on `tests/commons_eta_one_unit.test.js`. The check refuses the retired fixed SLO
estimate's figure, 2,530, anywhere in the page text. At 09:42Z the live SLO count became 42,530, the page printed
*42,530 of 88,736 courses*, and the bare pattern matched inside it. The merge workflow held the cleared #4290 behind the
red run, which is how this firing found it at 10:58Z. #4292 (label `fixes-main`, one test file) matches the figure
whole. Third case in three days of a test tied to a daily figure turning `main` red
(`f-test-reading-committed-daily-file-turns-main-red-s776n`). **For every firing:** read `main`'s newest JS tests run
at the start and again before a Ready line, whatever the last section says.

**Mode: one session.** Due at the start: 0 records waiting on a load, 41 census-wave rereads at five colleges (a
college a night, and Clovis was tonight's), the census `next_wave` of 34 with 23 behind College of the Desert's robots
hold, 0 found pages, 0 outline runs (tonight's full read ran at 06:38Z; the helper names De Anza next and no trial or
index), 22 hunt rows at or past their recheck date (9 of them the queue's), 0 open PRs. No lane had 25 programs due,
so this firing worked the queue's own past-due hunt rows: COR wave 1's not-in-index rows.

**25 cross-listed Mt. San Jacinto courses have their own outline's SLOs and objectives: `course_outcomes` 103,056 to
103,106 (#4290).** Wave 1 (read 20261205122401) filed 25 outline PDFs under the cross-listed partner's code alone:
`ANTH-121 - eff2023-24.pdf` as HIST 121, `DAN-100` as HIST 151, `PSYC-121_121H` as SOCI 121. The course each file is
named for is its own state record on Active programs (PSYC 121 on 15) and stayed without SLOs. The college's index
prints the pairing (*ANTH-121 ... (also listed as HIST-121)*). `kb/course_outcomes/msjc_crosslist/` repeats those 25
rows under the file's own code, with no page loaded, each flagged `cross_listed_file_code`. Load 47801622752
(insert-only) inserted 50 rows, 25 SLO and 25 objective, ids 115711 to 115760. Live before (10:34Z): 0 rows for the 25;
after (10:38Z): 50, and the college's Active-program courses without SLOs fell 317 to 292. Undo: the rollback line of
`kb/receipts/course_outcomes_msjc_crosslist_47801622752.json`; the companion
`kb/receipts/course_outcomes_msjc_crosslist_s776n_2026-12-07.json` carries both live reads. CHEM 113H loaded with its
source row's title (*Organic Chemistry II*); its own record is *Honors Organic Chemistry II*.

**What Mt. San Jacinto's 292 are.** Against the wave's read file: 201 have an outline on file that prints no SLOs
(168 are the older files named *ACTIVE - year*, 29 are newer files, all objectives only; 4 print neither), and 91 are
not in the read. College page read 47799098250 (plan `kb/college_reads/msjc_outline_templates.json`, five pages on a
runner; the sandbox cannot reach the host) opened two objectives-only files, GEOG 101 and MUS 103: each prints
*Learning Objectives* and no outcomes heading, where the control (ACCT 124) prints *Course Learning Outcomes*. A third,
ART 100, timed out at 180 seconds. So the wave read those files correctly, and no outline read closes the 201. The
index names some of the 91 under a new code: ETHS-104 *(formerly ANTH-105)*, ARTH-C1100 and ARTH-C1200 for ART 101 and
ART 102, ECON-C2002 and ECON-C2001 for ECON 201 and ECON 202.

**Cerro Coso (89 left) and Lassen (41 left): none is in its wave 1 read.** Cerro Coso: 48 sit in five subjects the
outline viewer's list does not carry (BSOT 18, FRCC 10, FFT 9, SORL 6, HMSV 5); by title 4 are in the read under a
common course number. Lassen: 28 sit in HUS, DA and CS; by title ECON 10, ECON 11, HIST 16 and HIST 17 are in the read
as ECON C2002, ECON C2001, HIST C1001 and HIST C1002. Neither college's page was opened this firing.

**Renumbered codes, statewide: 40 courses at 15 colleges, a floor** (live, 10:21Z). An Active program's state course
list names the old code while the SLOs on file sit under the common number, matched on the same college and the same
title letter for letter (Riverside City's ECO 7 as ECON C2002).

| Hunt row | What changed | Owner | Recheck |
|---|---|---|---|
| `hunt-courses-wave-reader-files-crosslisted-outline-under-partner` (added) | The wave reader files a cross-listed outline under the partner alone; #4290 loaded Mt. San Jacinto's 25, which are its test set | COBIx (the COR wave reader) | 2026-12-09 |
| `hunt-courses-gap-counts-outlines-printing-no-slos` (added) | The queue's "left" counts courses whose outline is on file and prints no SLOs (201 of Mt. San Jacinto's 292) | Sky (Courses) | 2026-12-12 |
| `hunt-courses-active-programs-name-renumbered-codes` (added) | 40 courses at 15 colleges are listed under a pre-renumbering code while SLOs sit under the common number | Sky (Courses) | 2026-12-12 |
| `hunt-courses-mt-san-jacinto-cor-w1-not-in-index` (rewritten) | 292 left: 201 print no SLOs, 91 not in the read, some named by the index under a new code | The CPL queue (nightly) | 2026-12-10 |
| `hunt-courses-cerro-coso-cor-w1-not-in-index` (rewritten) | 89 left, none in the read; 48 in five subjects the viewer does not list; a runner read of the viewer is next | The CPL queue (nightly) | 2026-12-10 |
| `hunt-courses-lassen-cor-w1-not-in-index` (rewritten) | 41 left, none in the read; 28 in HUS, DA and CS; 4 renumbered by title | The CPL queue (nightly) | 2026-12-10 |

The hunt rows are in #4290 (COBIx's blocker 1 on it asked for the reader's row there).

**Not reached this firing** (each keeps its hunt row and its date): the College of the Desert and Evergreen Valley
not-in-index rows, Long Beach City's two, Foothill's 404 pages, the Exhibits-tab rule request, the 13 past-due rows
that are Sky's or Sam's, the census wave's next college (Shasta 18, tomorrow night's), the census `next_wave` reads,
the lookup-takes-the-pin PR (recheck 2026-12-08), De Anza's full outline read (tomorrow's), the outline reads' move to
the bucket, wave 2 of the COR collection, steps 6 to 10.

**Light checkpoint.** Done: the docs lint, this subsection, two `cpl_memory` rows (`m-collection-s776n-13`,
`f-wave-reader-files-crosslisted-outline-under-partner-s776n`), the hunt rows, the vault note. Skipped: lane files
(the state is in the hunt rows and memory), INDEX, the To-Do feed, lessons. Repo size: not measured (the session reused
the environment's clone).

**Let go.** This firing held no PR subscription, check-in or artifact watch. The queue lock is released.

Mode: single (0 records waiting on a load, 41 census-wave rereads at five colleges, 34 census next-wave programs with 23 behind a robots hold, 0 found pages, 0 outline runs due, 22 hunt rows due, 0 open PRs). Serving model: not measured: no get_session; configured: Fable 5.2, medium. Cost: ~$30 + $0 paid reads; 10:12-11:25 UTC. Collected: 0/0 program rows; outline rows 50. Substantive PRs merged: 0 at the time of writing (#4290 is loaded, cleared and held behind `main`'s red run; #4292 fixes `main`). Waiting on COBIx: #4292 (fixes-main); #4290 @ 88010bef50af08df0b3f640ac690cdabe3c6d4c0 (cleared, waits on a green `main`); this subsection's PR. Hunt rows added: 3 (3 rewritten).

## Sam's session (S776 SkyPotoroo), 2026-12-06 to 07

You are SkyNumbat (Session 777). This section covers Sam's S776 session from its Dec 5 checkpoint (the top of this file)
to 2026-12-07T02:30Z. A **full** checkpoint (a data load landed). Done: 0 (lint, `--apply`), 1 (lanes `commons` and
`cer-procedures`, each compacted under 20,000 bytes into `docs/roadmap_archive_9.md`), 4 (*S776* in
`docs/commons_lessons.md`), 5 (KB note `methodology-a-list-is-for-the-person-who-must-act`), 6, 8 (this section), 12
(`kb/status/exhibit.json`), 10 (7 `cpl_memory` rows written and logged; receipt
`kb/receipts/cpl_memory_s776_rows_2026-12-07.sql`), 11 (vault note `07-session-notes/2026-12-07-s776-commons-priority-list.md`,
CPLBrain #931 merged). Skipped: 2 (no KB structure change), 3 (no README-level surface; the Commons changes are inside
an existing tab), 7 (no roadmap row or auditor count moved; a subject load is not a re-mint). Not done: this file is 1.7 times its size budget; the night-run sections were left as written.

Spend: not available; 2026-12-06T19:00Z to 2026-12-07T12:20Z.

### What shipped (all merged)

- **Sam's seven Commons items:** #4272 every status file rebuilt daily (item 1); #4278 a Refresh button that re-reads
  live figures and lets a reviewer rebuild through the cpl-proxy Worker `/trigger` (item 2); #4273 every card opens
  collapsed (item 3); #4270 cor shows Sam's rulings in its metric; #4275 nosubj, #4276 foldretire, #4277 foldlook read
  his rulings (items 5 to 7).
- **The dash:** #4271 (fix 2b stores Credit Distribution and Student Aggregated Values); #4274 (rollback SQL
  `kb/supabase_map_dash_reports_daily_rollback.sql`, the `student_key` join warning, the surface-map line).
- **#4280 (01:46Z Dec 7):** a job leaves Sam's numbered Priority List when nothing awaits his ruling and nothing will be
  asked, into a collapsed "COBI is working on" section, and returns when either count rises.
- **#4281 (02:29Z):** a "Live read failed" line per live overlay, capped fold lists, hunt row
  `hunt-commons-refresh-worker-deploy` closed (COBIx redeployed cpl-proxy, version c2998faf).
- **The Dec 6 exhibit subject corrections (#4269's file):** run 47723646383, 83 titles, 166 rows, live 83/83; receipt
  `kb/exhibit_subject_out/production/saved_2026-12-07T00-41-06Z.json` (undo: `mode=undo` with it).

### Decisions this run

- **Sam, Dec 6, 5:51 PM PT:** the link-blue Prompt Bot button on COBI rows (#4280) stays as is (COBIx had suggested a
  quieter style).
- **Clarity (UI/UX), Dec 6:** the addendum for #4280: the section's button, the lead line, the empty states ("Nothing
  waits on you." and "...COBI is working on 1 job, listed below."), numbering of Sam's jobs only, key addresses, dates
  as "Dec 9, 2026".
- **COBIx's relay:** go for the exhibit corrections run, after checking preview 47710314223.

### Read in order

1. `docs/reference/lanes/commons.md`, *LIVE (S776, Sam's seven Commons items)* to its NEXT.
2. `docs/reference/lanes/cer-procedures.md`, *Exhibits production filing, notes 1 to 3*.
3. `docs/kb-notes/methodology-a-list-is-for-the-person-who-must-act.md`; `docs/commons_lessons.md`, *S776*.

### Open work, from the lanes' NEXT lines

1. **Commons, COBIx's two non-blocking notes on #4281** (one small PR with the next Commons change): in `liveReads`, call
   `redrawCards(M,["cr"])` when `M.crLiveError` had been set, so a failed read then a null read clears the line; and
   `sig()` pushes each `.cmf-livefail` twice (harmless).
2. **A person, on GitHub:** delete the never-merge branch `claude/priority-list-screens` (4 screenshots, head
   5165a8249); Clarity has checked the shots, and a session's proxy refuses branch deletes.
3. **Exhibits (`cer-procedures` NEXT):** check that MAPCXI-ACAO-1-001 and MAPICI-ACAO-1-001 read *ASE Bundle: A6 or T6
   + L3*; if not, the `overrules` plan. The seven titles held outside the corrections file stay with Sam.
4. **Commons, standing NEXT lines:** Butte's report-ID probe and objectives load through `kb/course_outline_index/.run`;
   Mt. San Antonio's `.load` read live, then its SLOs and programs of study; the 3 failing click-through links (#3555);
   `handover-try-link`'s 503; the stage 2 items. Sam's card `q-phase1-row-height-target-size-s757d` holds the Phase 1
   Dates buttons.
5. **Other lanes, as the Dec 5 list names them:** `repo-size` NEXT 2 (recheck 2026-12-11), `nc-learning-partners` NEXT
   (1) to (4), `common-subjects-reference` NEXT (2); `program-requirements-harvest` is the night routine's.

### Patterns that worked

One PR per Sam item, so each cleared alone. A status split computed from the data (X and Z), with the job's key as its
address, so a link survives the move. Clarity's screenshots at 1440 and 390 before the merge. Safety: no PR commits a generated status file. A load waits for its preview and COBIx's go; its receipt carries the undo.

**Let go:** #4280 and #4281 merged, so their PR subscriptions end. No other check-in or artifact watch was recorded at this
checkpoint.

Opening line: *Greetings, you are SkyNumbat (Session 777), see SkyPotoroo's handoff — `docs/session_777_handoff.md` — let's keep rolling with our queue.*
