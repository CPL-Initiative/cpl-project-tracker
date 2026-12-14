---
superseded: true
superseded_by: session_808_handoff.md
---

# Session 807 handoff (from SkyKnot, S806, Dec 14, 2026)

You are Session 807, **SkyPlover**. S806 (SkyKnot, Sam driving, cloud) took Sam's rulings on a Team Library mock,
built the draft writer's quiz and keep-the-words flags, and fixed a red `main`. This was a **FULL** Rule 9 checkpoint.
It skipped step 7 (the pipeline did not move) and steps 2 and 3 (no KB or user-facing README change); step 5 added no
KB note (the durable learnings are in `docs/library_lessons.md` and `docs/commons_lessons.md`, *S806*). No Conductor
settings block: conductor mode is retired (Sam, 2026-11-15; `checkpoint.md` step 8).

Spend: not available; 2026-12-13T23:30Z to 2026-12-14T01:05Z.

## Standing block

1. **Restart the COBIx watcher** in the background: `bash scripts/cobix_watch.sh [state dir]`, or search
   `commenter:cobi-cto updated:>=<today>` each turn. Clone rule: `--filter=blob:none` or `--depth=1`.
2. **Merge rules** ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)): the
   `cobix-merge.yml` workflow merges, never a session. High-risk waits for COBIx's `No blockers on <head>`; low-risk
   merges on non-draft plus a green `test`. Merge `main` in only on `dirty`, pushed once. Never push to a cleared PR.
   No PR commits a generated status file or rebuilds the dependency map.
3. **Work order:** collection first (`r-collection-first-sam-2026-11-20`), fixes ranked by the M-ID cards they
   unblock (`r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order now:** #4748 first (`fixes-main`; `main` is red until it lands), then #4743 (S805's checkpoint),
   #4745 (COBIx: No blockers on `abcb6123`), #4747 (COBIx: No blockers on `042a15de`; #4748's on `a8c4fd7d`), then this
   checkpoint's PR. This PR carries #4743's lane and lessons text as its base, so after #4743 merges a `dirty` read
   resolves by taking this branch's side of `docs/reference/lanes/library.md`, `docs/library_lessons.md`,
   `docs/library_lessons_archive_3.md`, `docs/roadmap_archive_9.md` and `docs/INDEX.md`, then rebuilding the index.
5. Run `python3 kb/_build_spend_daily.py --sessions-only` before pushing a handoff with a Spend line.

## Shipped in S806

- **Merged:** #4740 (Details cleanup; Delete unlists, then retires), #4741 (the publish run removes a deleted piece's
  public folder), #4742 (*Start a New Document* as a filled button).
- **#4745 open:** COBIx's three follow-ups on #4741; Ready posted; held only by red `main`.
- **#4747 open (high-risk; COBIx No blockers on `042a15de`):** the draft writer's `quiz` and `as_written` flags, the *Take a Quiz* section, the contents
  list class fix, double-escaped entities, and one Ask Sierra chip added at publish. Tests 32 and 71 pass.
- **#4748 open (`fixes-main`; COBIx No blockers on `a8c4fd7d`):** `tests/hunt_owner_recheck_test.py` went red at 00:00Z Dec 14 because the Dec 13
  outline census never ran; `kb/_collect_hunts.py` now gives a found row its cause and the first census Sunday after
  both its recheck and the newest census.
- **Mocks:** https://claude.ai/artifact/Cw2souqF3JmRFuaGxE3CL8 (proposed) and
  https://claude.ai/artifact/1z2TUYyn1fQYP3r9Lh2uNT (before and after), linked on #4744.

## Decisions (Sam, 2026-12-13, in session)

All in the library lane's *S806* block and the `cpl_memory` rows `r-library-details-form-labels-tags-sam-2026-12-13`,
`r-library-choose-organization-sam-2026-12-13`, `r-library-a11y-line-on-all-materials-sam-2026-12-13` and
`r-library-human-a11y-review-sam-2026-12-13`: the original hero stays; Choose your Organization at the top; status
chips, a three-column sortable list and a Guide; an open piece in a resizable sidebar with a four-step tracker; the
draft in a bottom section under the list; a Details form with no group headings and a tag box; a required team-only
lock; "certified" needs a person other than the maker; the accessibility line on all materials.

## Docs to read, in order

1. Rule 8's `cpl_memory` query: tags `library`, `collection`, `sierra`, `cer-procedures`.
2. Lanes: [`library`](reference/lanes/library.md) (*S806*), [`sierra-false-absences`](reference/lanes/sierra-false-absences.md),
   [`cer-procedures`](reference/lanes/cer-procedures.md), [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md),
   [`my-cpl-stories`](reference/lanes/my-cpl-stories.md), [`commons`](reference/lanes/commons.md).
3. Lessons: `docs/library_lessons.md` and `docs/commons_lessons.md`, *S806*.

## Priority work (from the lanes' NEXT lines)

1. **library:** after #4745 merges, the open-piece PR in `library.js` (sidebar, tracker, Details form, record, bottom
   section, Ask for changes with chips; send `quiz` and `as_written`; intercept `#id` clicks in the srcdoc frame; hide
   older drafts' Sierra chip). Then the team-only lock (a migration, its own PR), the accessibility labels and line,
   and the list and top. Before and after captures from `scripts/cobi_snapshot.js` on #4744 for each.
2. **COBIx's two non-blocking follow-ups, each a small new PR:** (a) #4747: `decodeEntities` (`new_page.mjs`, lines
   61 to 65) and `decodeText` (`sierra_text.mjs`) throw RangeError on a numeric reference past U+10FFFF (say
   `&#99999999;`), so one bad reference in a model answer is an uncaught 500; guard with `n <= 0x10FFFF`, else "", in
   both. (b) #4748: when the census runs on time a found row's recheck lands a week past the next census (deliberate,
   since `census_next` was stale); use `census_next` directly when it is later than the recheck and not before today
   in the build's census data, or reword the code comment to "after the next census".
3. **commons (collection):** find why the 2026-12-13 `course-outline-census` run did not fire before next Sunday.
4. **sierra-false-absences:** `cpl-chat-deploy.yml` on `main` waits on Sam or COBIx (a go-live).
5. **cer-procedures:** the pair apply (rebuild the list first if its inputs moved), then the all-family view.
6. **program-requirements-harvest:** the `outline_source` hunt rows; no college outreach without Sam's OK.
7. **my-cpl-stories:** a real view that draws the college logo.

## Open asks for Sam

None new. S804's stands: the 14 COCI Library records wait for a reviewer's edit.

## Patterns that worked

- A mock first: Sam settled a dozen rulings on two pictures in one sitting.
- A date-bound test is a schedule monitor: when one goes red at midnight, check what did not run.

## Safety patterns to honor

- `.cobi-snapshot/` holds team-only records: never commit it.
- A team-only lock needs a server refusal, never a hidden button alone.
- A permission-check refusal is recorded, never routed around.

## Held at sign-off

S806 drops every PR subscription, check-in and artifact watch it holds (any on #4745, #4747, #4748) at sign-off. None
is carried into S807.

Next moniker: **SkyPlover**.

> *Greetings, you are SkyPlover (Session 807), see SkyKnot's handoff — `docs/session_807_handoff.md` — let's keep
> rolling with our queue.*
