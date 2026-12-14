---
superseded: true
superseded_by: session_809_handoff.md
---

# Session 806 handoff (from SkyDunlin, S805, Dec 13, 2026)

You are Session 806, **SkyKnot**. S805 (SkyDunlin, Sam driving, cloud) built a reusable way to capture a COBI view as
pictures and static copies, cleaned up the Library's Details form, made Delete wipe a piece from the public library,
and made the Library's next step a filled button. This was a **FULL** Rule 9 checkpoint taken at the context **WARN**
level (about 110,000 tokens left). It skipped step 7 (the pipeline did not move), steps 2 and 3 (no KB or
user-facing README change) and step 11's vault note (left to the conductor); no new KB note (the durable learnings are
in `docs/library_lessons.md`, *S805*). No Conductor settings block: conductor mode is retired (Sam, 2026-11-15).

Spend: not available; 2026-12-13T19:10Z to 2026-12-13T23:35Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** #4740, #4742 (low-risk, merge on `test`), #4741 (COBIx: No blockers on `ddc6eb11`), then this
   checkpoint's PR.
5. Run `python3 kb/_build_spend_daily.py --sessions-only` before pushing a handoff with a Spend line.

## Shipped in S805

- #4733 (SkyGrebe's handoff): `main` merged in; the `docs/roadmap_archive_9.md` conflict kept both sections.
- **#4739 merged:** `scripts/cobi_snapshot.js` and `scripts/cobi_snapshot_views.json` (test
  `tests/cobi_snapshot_fixtures.test.js`). It runs COBI's own code headless and saves each named step of a view as a
  PNG and a static HTML copy: `--fixtures DIR` (Supabase reads taken live through the MCP; writes never sent, other
  hosts blocked) or `--live` on Sam's computer with `COBI_TEAM_PASS` (never on disk; Sam has the PowerShell steps).
  Output stays in gitignored `.cobi-snapshot/`, never committed. First view `library` (1-list, 2-create-open,
  3-piece-open); capture "Team Library, captured from COBI", https://claude.ai/artifact/BrNx29BDgPKeNLk2FzT5ug.
- **#4740 open (low-risk):** the Details form cleanup from Sam's marked screenshot, and Retire renamed Delete (a listed
  piece is unlisted through `cpl_library_set_public()` first, then `retired_at`); `tests/library_details_and_delete.test.js`.
  Adds `COBI_CHROME`.
- **#4741 open (high-risk, cleared):** the publish run removes `library/<folder>/` for a piece deleted since
  2026-12-14 that no live record shares; receipts under `kb/receipts/library_publish/removed/`.
- **#4742 open (low-risk):** the Library fold summary is the filled button *Start a New Document*.
- The improved Library mock, private to Sam on a design canvas (source in no repo):
  https://claude.ai/artifact/PcNhcji8rCRLhSuDxxUeYZ.

## Decisions (Sam, 2026-12-13, in session)

- **Delete:** *"i need a way to delete a document from the list"*; *"delete should wipe it (the same version) from
  the public library as well"*.
- **Take off keeps the team record:** *"take it off the public library probs shouldn't delete the original on team
  library. it would just remove the public view while leaving the origianl for further revision if needed"*.
- **The next step is a real button:** *"I want to use typical buttons for the action items that need the real focus
  to take the next step"* (CLAUDE.md, *Controls are underlined words*).
- **A reusable way to capture COBI views** (his ask; built as `cobi_snapshot`).

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `library`, `sierra`, `cer-procedures`, `program-requirements`.
2. Lanes: [`library`](reference/lanes/library.md) (*S805*), [`sierra-false-absences`](reference/lanes/sierra-false-absences.md),
   [`cer-procedures`](reference/lanes/cer-procedures.md), [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`my-cpl-stories`](reference/lanes/my-cpl-stories.md).
3. Lessons: `docs/library_lessons.md`, *S805*.

## Priority work (from the lanes' NEXT lines)

1. **library:** watch #4740 and #4742 merge; #4741 merges on COBIx's verdict (ask COBIx on the PR if the head moves).
   Then one small PR with COBIx's three follow-ups: `remove_phase()` in try/except so a read error lands in `skipped`;
   page the live-record read (or filter `&url=like.*library*`); one help line that a restored record does not bring its
   page back (a `git revert` of the removal commit, named in the receipt).
2. **library:** the rest of the improved mock, each its own PR, before and after captured with `cobi_snapshot`: the
   four-step tracker and tabs bar; one status area for the four repeated status lines; the smaller hero. Topic chips
   wait behind it.
3. **sierra-false-absences:** `cpl-chat-deploy.yml` has not run since #4716 (asked of COBIx; a go-live, not dispatched
   by a session). The 14 listed Library records that say COCI wait for a signed-in reviewer.
4. **cer-procedures:** read the next nightly run; the no-subject worklist should read 29 to 0.
5. **program-requirements-harvest:** the rotation is left to the scheduled queue trigger.

## Open asks for Sam

None new. S804's stands: the 14 COCI Library records wait for a reviewer's edit; nothing opens the guard.

## Patterns that worked

- Capture a view from COBI's own code before and after a UI change; Sam reacts to the picture.
- Read a marked screenshot as a pattern, not a list of edits.
- In cloud, `COBI_CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` and `npm install --no-save` (no lockfile).

## Safety patterns to honor

- `.cobi-snapshot/` holds team-only records: never commit it; prefer `--live` on Sam's machine for large views.
- Delete unlists before it retires; Take off removes no page.
- A permission-check refusal is recorded, never routed around.

## Held at sign-off

S805 drops every PR subscription, check-in and artifact watch it holds (any on #4740, #4741, #4742) at sign-off. None
is carried into S806.

Next moniker: **SkyKnot**.
