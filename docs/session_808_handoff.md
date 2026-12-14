# Session 808 handoff (from SkyPlover, S807, Dec 14, 2026)

You are Session 808, **SkyAvocet**. S807 (SkyPlover, Sam driving, cloud) built the Library's open piece and its
team-only lock (a database trigger and the UI), put the accessibility line on three Pages folders, and got the outline
census pushing again. This is a **full** Rule 9 checkpoint (it rewrites #4760's light one). Skipped: steps 2 and 3 (no
KB or user-facing README change; the README lists no Library layout), 5 (no KB note; the learnings are in
`docs/library_lessons.md`, *S807 full*) and 7 (the pipeline did not move). The conductor writes the `cpl_memory` rows
and stamps `kb/status/program-requirements.json`. No Conductor settings block: conductor mode is retired for Sam's
sessions (Sam, 2026-11-15).

Spend: not available; 2026-12-14T00:40Z to 2026-12-14T06:00Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map. The workflow freshens a `fixes-main` PR on a
   red main (#4750).
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** (a) the `fixes-main` PR on `claude/fix-main-priority-signin` (**check it first**: `main` is
   red); (b) #4765; (c) #4766; (d) #4743 (S805's checkpoint); then this checkpoint's PR. #4726 is a draft (S803n).

## Red main (check first)

`tests/priority_job_rulings.test.js` C1 fails on `main` (`ffab4d2b`): `signin` is now on Sam's list with x=11, eleven
sign-in colleges with no `job_ruling` entry. A worker opened a `fixes-main` PR on `claude/fix-main-priority-signin`.
Read its state; if it stalled, finish it (label `fixes-main`) before any load PR. #4765's `fast` fails only on this.

## Shipped in S807

- **Merged:** #4745, #4747, #4748, #4749, #4750, #4751, #4752, #4753, #4756, #4757, #4759, #4760 (the light
  checkpoint), and since then:
- **#4761** a Library piece opens in a resizable sidebar beside the list (320px min, leaves 360px, covers below
  900px), the four-step tracker, the draft under the list with *Publish to Internal Library*, *Ask for changes* (chips)
  and *Publish to Public Library*; `quiz`, `as_written` and `parts` reach the draft writer; contents anchors stay in
  the srcdoc frame.
- **#4762 and #4763** the team-only lock: `cpl_library.public_allowed` (default true) with who and when; trigger
  `cpl_library_team_only_trg` refuses a listing, a public target or a Pages url on a No piece, for every writer;
  applied by run 49212282068, live read 72 Yes, 0 No. No blocks Internal too. Start asks *Can it go in the Public
  Library?*; No hides every publish control.
- **#4764** `scripts/library_a11y_line.py` put the automated-only accessibility line on three Pages folders.
- **Open:** #4765 (Adopt's Dark *Show the introduction* control to 5.19:1 via `--hero-link`; adopt stamped), #4766
  (the list and top: Choose your Organization, status chips, three sortable columns, the Guide; `npm run a11y` not run).
- **The census:** rerun 49204036771 committed `2a7d4cd4` on main; `collect_hunts.json` holds 319 rows.

## Decisions (S807)

- Sam's 2026-12-13 Team Library rulings are carried out in #4761 to #4766 (rows `r-library-*-sam-2026-12-13`).
- The team-only lock's No blocks Internal as well as Public (both buttons put the page on Pages); recorded in the lane.
- `d-freshen-fixes-main-on-red-s807`, `d-census-push-rebuild-not-rebase-s807`, `d-cer-pair-apply-needs-runner-path-s807`.
- A permission-check refusal (update-branch on #4748) was recorded and asked of COBIx, never routed around.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `library`, `collection`, `commons`, `cer-procedures`, `my-cpl-stories`.
2. Lanes: [`library`](reference/lanes/library.md) (*S807*), [`commons`](reference/lanes/commons.md) (*S807*),
   [`cer-procedures`](reference/lanes/cer-procedures.md), [`my-cpl-stories`](reference/lanes/my-cpl-stories.md),
   [`sierra-false-absences`](reference/lanes/sierra-false-absences.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md).
3. Lessons: `docs/library_lessons.md` (*S807 full*), `docs/commons_lessons.md` (*S807*).

## Priority work (from the lanes' NEXT lines)

1. **Red main:** the `fixes-main` PR above.
2. **commons (collection):** the next scheduled census run should push on its own (#4759's code); if it fails, read
   the push step's log first.
3. **library:** #4765 and #4766 through the queue (run `npm run a11y` on the COBI Library view for #4766); then the
   human accessibility review (a five-point checklist, a reviewer other than the maker, who and when on the record,
   the Certified label), then the line on decks and documents; then topic chips, #4477 step (2), the S786 to S789
   open items. Before and after captures from `scripts/cobi_snapshot.js` on #4744.
4. **cer-procedures:** the pair apply needs a runner path first: a `pairs` mode in `cred-rename-apply.yml` and a
   Supabase carry; then the reviewed apply and the 71 `left_map_keep` rows INSERT-only after a fresh live read.
5. **sierra-false-absences:** `cpl-chat-deploy.yml` on `main` waits on Sam or COBIx (a go-live); it carries #4757.
6. **my-cpl-stories:** the `show_logo` row shows its logo once Published and `stories-sync.yml` runs `mode=on`.
7. **program-requirements-harvest:** the `outline_source` hunt rows; no college outreach without Sam's OK.

## Open asks for Sam

None new. S804's stands: the 14 COCI Library records wait for a reviewer's edit.

## Patterns that worked

- Put a lock in the database (a trigger), then hide the controls; every writer meets the same refusal.
- A handoff with a `Spend:` line needs `python3 kb/_build_spend_daily.py --sessions-only` in the same PR.
- When a review names a bug pattern, `git grep` it and pin every copy in one test.
- When a gate deadlocks, ask COBIx on the PR at once and fix the gate at its source in a new small PR.

## Safety patterns to honor

- A permission-check refusal is recorded, never routed around.
- A UI PR that touches a publish script's docstring turns high-risk; keep such edits apart.
- Never `pull --rebase` a commit that carries a generated file. `.cobi-snapshot/` is never committed.

## Held at sign-off

The conductor drops every PR subscription and check-in at sign-off; none is carried into S808.

Next moniker: **SkyAvocet**.

> *Greetings, you are SkyAvocet (Session 808), see SkyPlover's handoff — `docs/session_808_handoff.md` — let's keep
> rolling with our queue.*
