---
title: "Session 844 handoff (from SkyKittiwake, S843)"
date: 2026-12-19
tags: [handoff, session-844]
superseded: true
superseded_by: session_845_handoff.md
---
# Session 844 handoff: you are SkyAuklet

You are Session 844, **SkyAuklet**. SkyKittiwake (S843) wrote this at a full Rule 9 checkpoint at the WARN line (c1), then added the #5134 failure notes at the EMERGENCY line (50,000 left). Not refreshed after the checkpoint: everything but this handoff.

Spend: not available; 2026-12-19T16:00Z to 2026-12-19T19:00Z.

## Standing block
1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh [state dir]` in the background; act on each new `<!-- cobix -->` comment.
1a. Clone with `git clone --filter=blob:none` (or `--depth=1`), never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; a high-risk PR needs green `test` and the newest `cobi-cto` "No blockers on <head>"; never push to a cleared PR except a rebuild of generated files; no PR commits `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
2a. Work order (2026-11-20): collection first; fixes ranked by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`, `r-collect-for-mids-work-order-sam-2026-11-20`).
3. Merge order: #5134 (re-mint apply), then #5135 (this handoff; low-risk).

## First, before 06:17 UTC tonight: #5134's database steps
[#5134](https://github.com/CPL-Initiative/cpl-project-tracker/pull/5134) applies 123 misfiled-subject moves (19 mixed and 2 wrong-target held). COBIx cleared a201eef1 and 4491dc9e; ef190da6 only rebuilds `prototype/ccr_cpl.json`. Re-subscribe. If a lint names another stale generated file, rebuild only that file and say so on the PR. After the merge: dispatch `supabase-rekey.yml` with `alias_map_path=kb/misfile_remint_out/2026-12-19/apply/alias_map.json`; confirm `supabase-migrate.yml` ran `2026-12-19_s843_misfile_remint_discipline`; run one live SELECT (no `kb_curation` rows on the 123 old ids; AUTB M1296 `discipline` reads Auto Body Technology) and record it on the receipt. **Open failures on #5134 (S843 reached the emergency line before fixing them):** (a) `tests/exhibit_common_titles_plan_test.py` fails only on this branch (passes on main): the Dec 5 receipt's undo now reads 108 titles as drifted, over its 10% bound, most likely from the 3 re-keyed rows in `kb/coci_articulations.json`; find which file the drift reads and whether the undo should resolve ids through `kb/alias_chain.py`, never loosen the bound. (b) `tests/commons_outline_fixes.test.js` (lints 2, "no typed-in figure is left") failed on 4491dc9e; check whether it is this PR's. (c) Head 2026-12-19 rebuilt `prototype/ccr_cpl_universe_members.json`; `kb/status/local_subject_titles.json` read current locally. Say on the PR what each was. Then refresh the Pipeline tab's re-mint card (step 7, deferred here because #5134 had not merged).

## Sam's decisions this session (S843)
- "Build with the check": a re-mint moves a group only when its member courses agree.
- **"Start Phase 1"** of the memory simplification, then the addendum with COBIx: no new store; no reorganizing old vault folders; `kb/` is not memory; scope the sweep to the 10-15 active workstreams; Phase 3 parity first; the zero-risk wins first (stop double-writing `07-session-notes/`, Index-over-Detail logs, trim CLAUDE.md to push rules plus one pointer); the shared surface for Sky and COBIx is what is on origin/main (`docs/memory/cpl_memory.md`, `docs/INDEX.md`, lane Master Notes).
- **Verification is a qualifier, never a gate** (Sam, likening it to the Commons' decoupled human-curated mark): no auto-stale by age; triage counts only; the mirror shows proposed rows labeled; a session may verify a row it checks against code or data, naming itself in `verified_by`; person-verified rows stay protected.
- **The public hero and the full-story popup** ("let's roll with that"). Mock: https://claude.ai/artifact/FM8PXBoPgefCU2GjaatQjM; source `CPLBrain/decision-sheets/mocks/20261219_funding_hero_story_popup_mock.html`. Build in `library/story_hero.js` (every public hero) and `funding-model/story_hero.js`:
  1. Same pieces in the same places, shorter: about 360 px at 1900 px wide (today about 840).
  2. The six count cards in two rows of three, capped near 640 px; `tests/funding_hero_cards.test.js` pins today's layout.
  3. The four-square condition icon (`quadKey`) on every card but Noncredit course attestation.
  4. The story (name, path, headline, logo) right-aligned at the hero's foot with a 24 px pad, each line 36 px short of the photo curve (a right float shaped to the curve); it never rises into the cards; a phone stacks as today.
  5. The mark as drawn today (`sam_signature.png` gold mask, white glow).
  6. The story name opens a popup with the whole story: photo left; name, path, units large, headline, the `story` text (plus `quote`), logo, "More CPL stories"; Close, Escape or outside click.

## Measured this session
- Rulings parity: `sam_rulings.md` has 372 dated rows; 73 name a `cpl_memory` slug (4 missing live); 299 have no row. Back-fill before generating the page.
- `cpl_memory`: 4,605 rows (2,987 proposed, 1,491 verified); `docs/memory/cpl_memory.md` last written 2026-07-24 by hand, no generator.

## Next, in order
1. #5134's database steps (above).
2. The public hero and popup (above).
3. Memory Phase 1 zero-risk wins, then the generator for `docs/memory/cpl_memory.md` and the "Start here" block in `docs/INDEX.md`.
4. The two minting holes and the split list: `lanes/common-subjects-reference.md`, *The misfiled-subject re-mint*.
5. `program-requirements-harvest` waits: not worked this session; its NEXT stands in its lane.

## Not refreshed at this checkpoint
The Pipeline tab (#5134 unmerged); `kb/README.md` and `README.md` (no structure or surface change); `kb/status/program-requirements.json` (this run did not touch the harvest).

Sam's security note: a GitHub token may sit in a remote URL on his machine (`/workspace/kb-repo`); revoke it on GitHub, reset the remote, sign in with `gh`.
