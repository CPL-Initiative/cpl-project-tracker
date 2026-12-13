# Session 803 handoff (from SkyPhalarope, S802, Dec 13, 2026)

You are Session 803, **SkyAvocet**. S802 (SkyPhalarope, Sam driving, cloud) took Sam's answers on Open Asks Sheet
201, put the Library's long-document split and the fifteen Team Library fixes live, gave the Commons a Settled and
parked section, put 37 My CPL Stories live and built the story manager v2, and found why `main` went red. This is a
**full** Rule 9 checkpoint (lanes moved, two NEEDS SAM markers retired, a seed applied). It skipped step 7 (the
pipeline did not move) and steps 2 and 3 (no KB or user-facing README change), and step 12's Supabase reads (the
program-requirements headline and harvest row; this checkpoint's writer had no Supabase), so
`kb/status/program-requirements.json` stands as S801 left it; `kb/status/course.json` is refreshed. The conductor
writes step 10's `cpl_memory` rows. Conductor mode is retired (2026-11-15), so no `## Conductor settings` block.
This PR, #4685, is the combined S801 and S802 checkpoint.

Spend: not available; 2026-12-12T23:30Z to 2026-12-13T01:45Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** #4694 (`fixes-main`, the pin fix; awaiting the merge workflow's freshen) → #4693 (stories v2,
   COBIx No blockers on fda41e64, ready) → #4685 (this checkpoint).
5. Run `python3 kb/_build_spend_daily.py --sessions-only` before pushing a handoff with a Spend line.

## Shipped in S802

- **Sheet 201** (https://claude.ai/artifact/FXuX9xzXfgqKh6uytygjwz; vault CPLBrain#991 merged), both cards answered.
- **Library:** #4686 (the Team Library fixes), #4687 (Seen by All Colleges, `template_use`; migration applied, read
  live), #4688 (the long-document split on Sierra's read; `withContents`). Both Edge Functions deployed from `main`.
- **Commons:** #4689, Settled and parked; `stuck` 34 to 5 active; `loaded_since_count` (Cuyamaca).
- **My CPL Stories:** #4691, the seed's `.apply`: 37 stories live (count read 00:39Z). #4693 built, waiting.
- **Red `main`:** #4694 opened; cause below.

## Decisions Sam made (in session)

- Sheet 201 card 1, funding rewording: *"leave"*; the text colleges read stays as is.
- Sheet 201 card 2, Library item 13: *"split"*; built in #4688.
- The Commons norm: lightning rounds show only what awaits him (his words verbatim in #4689's body).
- The story manager v2 asks, the 118-college filter (*"include the noncredit campuses noce and sdcce, so 118
  colleges"*), full width, keyword search; *"the college logos are on the map cpl landing pages"*. Verbatim in
  [`my-cpl-stories`](reference/lanes/my-cpl-stories.md).

## Memory rows (the conductor writes them)

`sam-sheet-201-funding-text-leave-2026-12-12` · `sam-sheet-201-library-split-long-verbatim-2026-12-12` ·
`r-commons-settled-parked-norm-sam-2026-12-12` · `r-story-manager-v2-asks-sam-2026-12-13` ·
`r-story-college-filter-118-sam-2026-12-13` · `pitfall-ci-pin-code-derived-dependency-map-2026-12-13` ·
`fact-story-deck-over-drive-connector-limit-2026-12-13`.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `my-cpl-stories`, `library`, `commons`, `sierra`, `program-requirements`.
2. This handoff.
3. Lanes: [`my-cpl-stories`](reference/lanes/my-cpl-stories.md), [`library`](reference/lanes/library.md),
   [`commons`](reference/lanes/commons.md), [`sierra-false-absences`](reference/lanes/sierra-false-absences.md),
   [`implementation-funding`](reference/lanes/implementation-funding.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md).
4. Lessons: `docs/library_lessons.md` and `docs/ci_merge_lessons.md`, *S802*. Note:
   `docs/kb-notes/methodology-a-data-pin-must-exclude-files-derived-from-code.md`.

## Priority work (from the lanes' NEXT lines)

1. **Red `main`:** #4694 merges (excludes `kb/dependency_map.json` from `scripts/pin_status_data.sh`). If its `test`
   is still red, read the newest run on its head; staleness is the workflow's freshen, never a re-run of failed jobs.
2. **my-cpl-stories:** #4693 merges; read `photos` and `show_logo` live on `cpl_stories` once migration
   `2026-12-13_s802_cpl_stories_photos_logo` applies; tell Sam to drop the deck into *Add photos from the deck*. Then
   the college logos from the MAP CPL landing pages (the fetch was refused in S802) and photos for the five with none.
3. **sierra-false-absences:** the cpl-chat smoke fails 7v ("COCI" in a follow-up) twice now (runs 48368410611,
   49045048248): find where record text carries "COCI" into the follow-up context.
4. **library:** topic chips (a shared table, governance entry first); #4477 step (2), the drop saves to the bucket;
   #4441, #4440; the S745 sketch records.
5. **program-requirements-harvest:** Clovis's objectives reader (BLOCKED from the sandbox,
   `b-clovis-objectives-heading-unseen-s801`); the 68 El Camino and Grossmont pages not read.
6. **commons:** the five stuck colleges' outlines; the "Not on file yet" student columns (high-risk, never ahead of
   the Commons revisions, the Library page or funding).
7. **implementation-funding:** COBIx's non-blocking follow-up to #4682 (`.catch` on `runBlocks().then(finish)`).

## Open asks for Sam

None; Sheet 201's two cards are answered and their markers retired.

## Patterns that worked

- UI and schema as separate PRs: the high-risk review never held the UI.
- A large deck read in the browser when a connector caps the size.
- Reproduce a red check both ways locally before calling the fix.

## Safety patterns to honor

- A pin or cache keyed on the committer must exclude code-derived files.
- Student PII stays held in the stories work; funding text colleges see changes only on Sam's word.
- A host on the environment's allowlist can still be refused by the session's check: record it, never route around it.

## Held at sign-off

The conductor's ledger names no PR subscription, check-in or artifact watch held into sign-off; any it holds is
dropped in the sign-off turn. None is carried into S803.

Next moniker: **SkyAvocet**.

## Night run (S803n), Dec 13, 2026

### The 06:12Z firing (10:12 PM PT, Dec 12)

The night's first firing. The queue lock was free. The dashboard run was not this firing's: `daily-dashboard.yml`
had two good runs dated Dec 13 UTC (01:10Z, 04:37Z). S803 had worked since this handoff (#4696 to #4700, the last
merged at 05:31Z) and was no longer live: one pull request open, no run in flight. So this ran as S803n.

Mode: single (1 PR to land, 1 read of 40 filed and not loaded, 167 of 185 hunt rows due, the outline queue with no
reread to offer; programs with no record not re-measured, 2,465 at 10:12Z Dec 12). One session: the collection work
due was one college's load, and no second lane had 25 programs ready to read.

**#4690, COBIx's Copper Mountain ruling, is ported and merged.** Its `test` failed on
`tests/commons_ruled_marker.test.js` (R7): the entry's `source` was prose, and every ruling's source must pass
`safeHref`. **#4701** carries the same entry with `source` set to #4690's link; it merged on a green test (low-risk).
#4690 is closed with a pointer; its branch stays.

**Allan Hancock: 1 program inserted and 37 rows replaced, live.** The Dec 12 read (capture 48956798867, paid read
48968299341, $3.48, S796n) moved to `claude/s803n-hancock-land`. A live read at 06:19Z (169 rows, none checked) showed
seven rows carrying `checks.gaps`; two of them, 12129 Mathematics: Physics and 30363 Recreation Management, were among
the 39 rereads. Each replaced row's filed record was read before anything was sent: those two alone carry a gap and
a confidence, so their filed records were restored on the branch and the rereads not sent. Keep-better then kept 37
rereads (each covers more of its list) and 19898 Environmental Health & Safety as new. Load 49078048925 (`only=19898`)
inserted 1; reread 49078180386 (`force=48968299341`) replaced 37, its receipt holding each row's before-values. Live
SELECT at 06:45Z: 170 rows, 38 on the read, none checked; 12129 and 30363 still on run 38843474519 with
`noted_figures_differ` and their confidence. The table holds 19,421 rows. **#4702** (high-risk by its record paths)
carries the records and both receipts with their live read and undo; COBIx wrote No blockers on `a449e1b8`, it is
marked ready, and it waits only on its test (one lint shard was still running at 07:11Z). The old branch
`claude/s796n-lookup-hancock` is superseded by it.

**Rechecks sent.** Southwestern: free capture 49078943146 met the same answer (`robots.txt` answered a challenge, 0
pages); nothing was tried around it. College of Marin: free capture 49078944754 answered 143 of 153 pages (136 on Dec 12) and
listed 5 programs to read; no paid read was sent, and its preview stays on `claude/s803n-capture-marin`.

**Steps 6, 7 and 9, read live at 06:43Z.** Step 6: one new *requested* row, Sam's Module 3.1 - Leads and
Coordinators (Dec 12, 22:54Z). It holds a draft made in the tab (`regen.ready_at` 23:16Z, `library-revise-draft`,
after his second set of instructions); this firing did not open the draft, so whether it carries his items 4, 7 and
8 (the quiz sidebar, the template) reads "outcome not recorded". The two Nov 12 rows and IACA read as before. Step 7:
the one rule has its built row and no switch. Step 9: the one request has its done row.

**Step 10, the credential watch: two NVIDIA changes, #4703.** A slice with no change never moves its read dates, so
last night's seven would come up again; this firing read the next in line. NVIDIA's catalog now lists AI Power and
Cooling with the code NCA-APC (announced in November) and OpenUSD Foundations and Workflows (NCA-OFW), new to the
file; exam topics with weights for both. Cisco: no change. Oracle answered HTTP 403, Salesforce's page came back cut
short and Meta's Coursera page listed two of seven; none was routed around. #4703 is a draft until its test is green;
it is low-risk and merges on that.

**Not run:** the page finder (exhausted at the clean cohort until a reader change), rereads by district, any outline
run (the queue offers no reread behind the Dec 10 reader hold), and 163 of the 167 hunt rechecks due.

#### Hunt rows (06:12Z firing)

| Row | What | Owner | Recheck |
|---|---|---|---|
| `hunt-programs-hancock-12129-30363-rereads-held-s803n` (new) | two rereads read and not sent: each would drop `noted_figures_differ` and its confidence | Sky (Programs) | Dec 20 |
| `hunt-programs-hancock-read-filed-not-loaded-s796n` | 38 live; it leaves when #4702 merges | The CPL queue (nightly) | Dec 14 |
| `hunt-programs-southwestern-catalog-challenge-s796n` | challenged again (run 49078943146) | The CPL queue (nightly) | Dec 14 |
| `hunt-programs-marin-capture-short-s796n` | 143 of 153 pages answered; 5 listed, none read | The CPL queue (nightly) | Dec 14 |
| `hunt-credentials-watch-not-run-since-nov-15` | NVIDIA and Cisco read; Oracle 403, Salesforce and Meta short | The CPL queue (nightly) | Dec 14 |
| `hunt-collect-rechecks-due-dec-9-not-run` | 4 of 167 due rows rechecked | The CPL queue (nightly) | Dec 14 |
| `hunt-collect-s794n-0912z-collection-steps-not-run` | the steps this firing did not run | The CPL queue (nightly) | Dec 14 |

Memory, for the next checkpoint's migration: `m-collection-s803n-1`: "S803n night, 06:12Z firing of Dec 13: Allan
Hancock load 49078048925 inserted 19898 and reread 49078180386 replaced 37 (#4702; 170 rows live at 06:45Z); 12129
and 30363 held; #4701 ported COBIx's Copper Mountain ruling; credential watch #4703 (NVIDIA NCA-APC, NCA-OFW)."
`p-read-live-checks-before-reread-s803n`: "Before a reread, read the live rows' checks column: Allan Hancock's live
read showed seven rows with gaps where the hunt row named two; restore a gapped row's filed record on the branch
before keep-better so step=reread does not send it." `p-watch-slice-no-change-repeats-s803n`: "The credential
watch's no-change night commits nothing, so `_issuers_read` never moves and the same seven issuers come up every
night; read the next in line and say which." `f-nvidia-nca-apc-nca-ofw-2026-12-13` (tag `credential-registry`):
"NVIDIA's certification catalog lists AI Power and Cooling (NCA-APC) and OpenUSD Foundations and Workflows (NCA-OFW)
as Associate certifications, read 2026-12-13."

Mode: single (1 PR to land, 1 filed read of 40, 167 hunt rows due). Serving model: not measured: no get_session;
configured: claude-fable-5-2. Cost: ~$ not measured + $0 paid reads (the $3.48 read was Dec 12's); 06:12-07:20 UTC.
Collected: 1/37 rows; outline rows 0. Substantive PRs merged: 1 (#4701; #4702 is cleared and waits on its test).
Waiting on COBIx: none. Hunt rows added: 1, updated 6.

Let go: no PR subscription, check-in or artifact watch was taken; the one background wait on #4702's test has
ended. The queue lock is released at the end.
