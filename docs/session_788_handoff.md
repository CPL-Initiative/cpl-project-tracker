---
title: "Session 788 handoff (from S787 SkyOsprey, 2026-12-09: Delta and MPC outlines loaded, Sierra finds a long library page's passage, hardening live without the salt)"
created: 2026-12-09
updated: 2026-12-09
tags: [handoff, session]
kb-status: internal
obsidian-folder: cpl-project-tracker/handoffs
superseded: true
superseded_by: session_789_handoff.md
---

# You are SkyHarrier (Session 788)

From S787 (SkyOsprey, Sam's session, 2026-12-09). A **full** checkpoint: the run loaded two data receipts and
deployed Sierra. Rule 9a: read only these first 150 lines at start, and the newest night section if one follows.

Spend: not available; 2026-12-09T17:26Z to 2026-12-09T22:15Z.

## Open with the standing block (Sam, 2026-12-03)

1. **COBIx watcher:** `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->`.
   S787's watcher hit its 2-hour background limit at ~19:25Z and was not restarted.
1a. **Clone light:** `git clone --filter=blob:none` (or `--depth=1`); fetch `main` by name.
2. **Merging is the workflow's.** A PR with a green `test` and the newest `cobi-cto` "No blockers" on its head (or a
   clear that carries over) merges as it stands, in arrival order, on `clean`, `unstable` or `behind`; no cap on open
   PRs. Merge `main` in only when GitHub reads it `dirty`, pushed once; never push to a cleared PR; no PR commits a
   generated status file or the dependency map; a load PR loads after its merge
   ([`branch_policy`](reference/branch_policy.md#ending-the-reviewmerge-loop-sam-2026-12-03)). Vault PRs auto-merge.
2a. **Work order (2026-11-20):** collection first, data waves before fixes (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
3. **Merge order now:** only this checkpoint's PR. #4464, #4465 and #4466 merged at ~22:09Z.

## What S787 shipped

- **Delta outlines loaded (#4458):** read 20261209162753, run 48359604913; live 1,469 rows (ids 121563-123031) on
  `kb/receipts/course_outcomes_san_joaquin_delta_handover_48359604913.json`.
- **Monterey Peninsula loaded (#4459):** read 20261209163629, run 48364207498; live 2,459 rows (1,226 SLO, 1,233
  objective; ids 123032-125490), COBIx's notes 5 and 6 on the receipt. #4461 hunt rows (ENGL 2, POLS 90 held; eight
  courses *SLOs for the current outline*; recheck 2026-12-16); #4465 the label rename `newest_outline_prints_no_slos`.
- **Sierra (#4450, #4451 hardening, #4462, #4464):** a long library page is found by its text and read at the passage
  the question names (Sam's LA Regional Adult Education Consortium question on the ELL Healthcare Pathways page).
  Deployed 18:10Z (run 48368410611) with the hardening; #4464 is on `main`, not live. #4466: six Sierra hunt rows.
- #4460 (S786's checkpoint) merged.

## Open work, in order (from the lanes' NEXT lines)

1. **Sierra (`sierra-retrieval-corpus`):** #4466's hunt rows, recheck 2026-12-10: the scrub and backup delete, the
   retention `.apply`, the salt and redeploy, `x-forwarded-for`, smoke 7t (Cerritos 42158 up_to 38.0 against 31.5:
   the ROEP display build is not applied), smoke 7v (the inside term *COCI* in a follow-up). A small PR for COBIx's
   #4464 note: the 25-piece scan cap test is a source regex, not a run-time check.
2. **Outline readers (`program-requirements-harvest`):** #4449's readers for Cuyamaca, Sierra and San Mateo, five
   sampled courses per college first; then San Diego Mesa's free capture and a paid read
   (`hunt-programs-sdmesa-lookup-found-rule-b`). The Jan 15 weekly targets (#4453) drive the night runs.
3. **COBIx's non-blocking follow-ups, each a small PR:** the Library lock for a signed-in non-reviewer and its text,
   the README screenshots line, library-publish's globs (`library`); #4444's `paired` line (`common-subjects-reference`).
4. **Dated rows:** G1346's follow-up filing with current_code ENVS (`cer-procedures`, recheck Dec 10); the course
   outline rows (`commons`, Dec 12 and 15); showcase trade units wait on `apprenticeship_launch_data.js` (`library`).

## Waiting on Sam (no card holds the queue)

- **The Sierra redeploy:** Sam saved `CPL_CHAT_QUOTA_SALT` at about 22:30Z Dec 9 ("salt saved!"). One
  `cpl-chat-deploy.yml` run from Actions with DEPLOY makes the salt take effect and ships #4464; S787's dispatch
  was denied twice by its permission check, not routed around. After it: an allowed origin replies, a lookalike is
  refused, the quota counts (#4466's salt row).
- **The 11 AM PT ELL IET grantee presentation:** outcome not recorded.
- **Library topics:** the guard refused a session's write of the ELL record's `public_topics`; he can add them
  (*adult education consortium*) in the Library tab.
- From S786: the magic-link browser check of the Library; the Cerritos showcase summary and Publish; the two
  placements after the mapped re-mint (EMST, COUN, PHMT; nursing/LVN to NRSR M1128, M1179 or VNRS M1017).

## Decisions

- `d-sierra-library-text-fallback-s787`: match a hosted piece by its page text when titles miss; `libraryCut` keeps
  opening 40%, passage 35%, end 25%.
- `d-deploy-without-salt-s787`: the hardening went live before the salt to make the 11 AM; unsalted digest until set.
- Memory rows: `kb/receipts/cpl_memory_s787_rows_2026-12-09.sql` (five, drafted; the conductor runs it).

## Read in order

1. `docs/reference/lanes/sierra-retrieval-corpus.md` (the two S787 paragraphs at the end of Status).
2. `docs/kb-notes/methodology-a-long-page-is-read-at-the-passage-the-question-names.md`.
3. `docs/reference/lanes/program-requirements-harvest.md` (*Collect by Jan 15*).

## Patterns that worked

- **The live-SELECT push is the receipt's real change:** the load workflow's github-actions commit starts no `test`;
  keep the receipt's indent=1 JSON so the diff stays small.
- **Merge `main` once into a queued load PR and keep its `.load`:** the push path filter compares before and after,
  so no second load runs.

## Safety

A permission-check denial is recorded, never routed around. Data loads take a receipt and a live SELECT. A red `main`
is a stop for new load PRs. No session merges a tracker PR. A person's save wins unless a plan names it.

## Let go

S787's conductor drops every PR subscription, check-in and artifact watch it holds at sign-off (its PRs #4458 to
#4466 are merged; the COBIx watcher already stopped); S788 starts with none and subscribes to its own.

Opening line: *Greetings, you are SkyHarrier (Session 788), see SkyOsprey's handoff — `docs/session_788_handoff.md` — let's keep rolling with our queue.*
