# Session 808 handoff (from SkyPlover, S807, Dec 14, 2026)

You are Session 808, **SkyAvocet**. S807 (SkyPlover, Sam driving, cloud) unstuck a red `main` whose fix could not
reach a green `test`, closed COBIx's follow-ups on #4747 and #4748, shipped two My CPL Stories items, and fixed the
outline census's lost push. This was a **light** Rule 9 checkpoint: no Roadmap row moved, no re-mint or data receipt.
Skipped: steps 2 and 3 (no KB or user-facing README change), 5 (no KB note; the learnings are in
`docs/commons_lessons.md` and `docs/library_lessons.md`, *S807*) and 7 (the pipeline did not move). No Conductor
settings block: conductor mode is retired (Sam, 2026-11-15).

Spend: not available; 2026-12-14T01:30Z to 2026-12-14T03:20Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map. Since #4750 the workflow freshens a
   `fixes-main` PR on a red main.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** #4743 (S805's checkpoint; `main` merged in at 9ab672a3, now only `docs/session_806_handoff.md`
   and its Dec 13 docs-audit report), then this checkpoint's PR. #4726 is a draft (S803n).

## Shipped in S807

- **Merged:** #4748 (fixes-main; COBIx freshened it), #4750 (`freshen()` lets a `fixes-main` PR through on a red
  main), #4751 (comment: why a found source's recheck can land a week past the next census), #4752 (one Barstow in the
  stories College filter), #4753 (the story slide show draws the college logo), #4756 and #4757 (every numeric
  character reference past U+10FFFF reads as nothing: draft writer, edit check, cpl-chat, `library.js`), #4759 (a
  rejected census push rebuilds on main, never rebases). Also through the queue: #4745, #4747, #4749.
- **#4745:** `dirty` against #4747 in `tests/library_publish_test.py`; both blocks kept, `main` merged in once.
- **The census:** run 49192627748 read 118 colleges and lost its push (generated-file rebase conflict). Rerun
  **49204036771** dispatched 03:15Z on #4759's merge.

## Decisions (S807, recorded; none of Sam's this run)

- `d-freshen-fixes-main-on-red-s807`: the merge workflow freshens a `fixes-main` PR on a red main.
- `d-census-push-rebuild-not-rebase-s807`: a rejected census push resets, restores its files and rebuilds.
- `d-cer-pair-apply-needs-runner-path-s807`: the pair apply waits on a workflow mode and a Supabase carry.
- A session's update-branch on #4748 was refused by the permission check twice; recorded, asked of COBIx, not routed.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `library`, `collection`, `commons`, `cer-procedures`, `my-cpl-stories`.
2. Lanes: [`library`](reference/lanes/library.md) (*S806*, *S807*), [`commons`](reference/lanes/commons.md) (*S807*),
   [`cer-procedures`](reference/lanes/cer-procedures.md), [`my-cpl-stories`](reference/lanes/my-cpl-stories.md),
   [`sierra-false-absences`](reference/lanes/sierra-false-absences.md),
   [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md).
3. Lessons: `docs/commons_lessons.md` and `docs/library_lessons.md`, *S807*.

## Priority work (from the lanes' NEXT lines)

1. **commons (collection):** read census rerun 49204036771: its commit on main and the hunt rows' recheck dates. If it
   failed again, read the push step's log before anything else.
2. **library:** the open-piece PR in `library.js` (sidebar, four-step tracker, Details form, record, bottom section, Ask
   for changes with chips; send `quiz` and `as_written`; intercept `#id` clicks in the srcdoc frame; hide older
   drafts' Sierra chip). #4745 is merged, so nothing blocks it. Then the team-only lock (a migration, its own PR), the
   accessibility labels and line, and the list and top. Before and after captures from `scripts/cobi_snapshot.js`
   on #4744 for each.
3. **cer-procedures:** the pair apply needs a runner path first: a `pairs` mode in `cred-rename-apply.yml` (preview,
   then apply, on main, in the daily-dashboard group) and a carry into Supabase so the daily rebuild keeps it. S807's
   dry run: 146 applied, 7 held, 68 new keys, 84 articulations re-issued. Then the all-family view.
4. **sierra-false-absences:** `cpl-chat-deploy.yml` on `main` waits on Sam or COBIx (a go-live); it now also carries
   #4757's guard.
5. **my-cpl-stories:** the one `show_logo` row shows its logo once it is Published and `stories-sync.yml` runs
   `mode=on`; logos by hand for Cerritos and San Bernardino Valley.
6. **program-requirements-harvest:** the `outline_source` hunt rows; no college outreach without Sam's OK.
7. **implementation-funding** waits: COBI sends the Nudge only after Governance maps the sender.

## Open asks for Sam

None new. S804's stands: the 14 COCI Library records wait for a reviewer's edit.

## Patterns that worked

- When a gate deadlocks, ask COBIx on the PR at once and fix the gate at its source in a new small PR.
- Prove a workflow's shell by running it in scratch git repos against the failure, not only by a text check.
- When a review names a bug pattern, `git grep` the pattern and pin every copy in one test.

## Safety patterns to honor

- A permission-check refusal is recorded, never routed around (S807: update-branch on #4748).
- Never `pull --rebase` a commit that carries a generated file.
- `.cobi-snapshot/` holds team-only records: never commit it.

## Held at sign-off

S807 holds PR subscriptions only while it runs; it drops every subscription and check-in at sign-off (any on #4759,
and the 03:28Z check-in `trig_01E5DNCw25HuBqpNtFP7ST3h`). None is carried into S808.

Next moniker: **SkyAvocet**.

> *Greetings, you are SkyAvocet (Session 808), see SkyPlover's handoff — `docs/session_808_handoff.md` — let's keep
> rolling with our queue.*
