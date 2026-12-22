---
title: Session 849 handoff (Sky 849)
created: 2026-12-21
updated: 2026-12-21
tags: [handoff, session]
kb-status: internal
superseded_by: none
superseded: true
superseded_by: session_865_handoff.md
---

# You are Sky 849

Sky 848 wrote this at a full checkpoint, run at the WARN line (c1, about 90,000 tokens left). Sam drove the session.

Spend: not available; start not recorded to 2026-12-21T01:40Z.

## Standing block

1. Restart the COBIx watcher: `bash scripts/cobix_watch.sh` in the background, and act on each new `<!-- cobix -->` comment.
1a. Clone `cpl-project-tracker` with `git clone --filter=blob:none`, never a full clone.
2. Merge rules (Sam, 2026-12-03): the COBIx merge workflow merges; sessions do not. A high-risk PR needs `test` green and COBIx's "No blockers" naming its head; a low-risk PR needs `test` green and no draft. Never push to a cleared PR (a follow-up is a new small PR). No PR commits `commons_data.json`, `priority_items.json` or `collect_hunts.json`.
2a. Work order (Sam, 2026-11-20): collection first; data waves before fixes.
3. Merge order now: this checkpoint's PR (it carries Sky 847's handoff too, so close #5191 as superseded if it is still open), #5195 (pile-mint guard), #5190 (see Open, first). All low-risk.

## Sam's rulings this run (all in `cpl_memory`, verified by Sam)

- `r-preview-is-what-prod-delivers-sam-2026-12-21`: "the preview view should always be delivered in the prod views". Curate in the preview, then publish to every view of that type.
- `r-funding-hero-is-the-model-once-then-preview-first-sam-2026-12-21`: this once the funding hero was the model; from now on changes start in the preview.
- `r-match-funding-hero-header-type-only-sam-2026-12-21`: "Match funding on all" means every view of the hero header type only; slide show, website and fact sheet are separate types.
- `r-story-text-hugs-photo-curve-sam-2026-12-21`: the story wraps the photo's curve with a pad, as the funding page does.
- `r-stories-crop-in-frame-and-save-ack-sam-2026-12-21`: the crop is "a simple ability to crop the picture in the frame"; Save and Publish acknowledge when done.
- Closed: the S845 GitHub token relay (COBIx verified the token was already dead and stripped it). Drop it from handoffs.

## What shipped (S848)

- #5192 merged: one shared hug in `library/story_hero.js` (36px off the ellipse); the Library uses it; the ring and fade left the Library and the Credential Catalog; the preview's Hero header draws the funding hero at 1440 scaled down, phone band included.
- #5193 merged: the story editor's crop box and focus circle sit right under the preview, always open; the circle moves an uncropped view's box; Valencia's box starts at her anchor; Saved, Published or Hidden with the time beside the buttons.
- #5186 merged (59 learning-outcome rows): `main` merged in to clear its `area_hunt_seeds.json` conflict.
- #5195 open: the pile-mint guard (re-mint step 2). Every sweep flag stops voting; routes (i) and (iii) skip the 459 codes split by college; a title check on (i) to (iii) holds 352 of 1,155 flagged courses and 6% of rightly filed ones. Nothing applied moves (routes i to iii place no course today).
- Logos: all 38 published stories show a logo; Sam's missing ones were a cached page.

## Open, first

1. #5190 (S847: the Library hero's units follow Sierra's bar) is `dirty` against #5192 in the same Library files, and its `fast` check failed. Merge `main` into it, keep #5192's shared hug and no-ring rules, rerun the Library tests (`tests/library_hero_hug.test.js`, `tests/public_library.test.js`, its own `tests/library_hero_beside_sierra.test.js`), push once.
2. Move `funding-model/story_hero.js` onto the shared hug and move its `BAND_Y` framing into `library/story_hero.js` (high-risk path: COBIx reviews). The funding look must not change; compare screenshots at 1366, 1600 and 2000px and at 390px.
3. Re-mint step 3 (common-subjects lane NEXT): `kb/_content_remint_apply.py` `course_discipline` files a split member by its local code alone. Then step 4, the split list for Sam (19 mixed, 2 wrong-target, 26 split-code targets, 366 weaker flags).

## Lanes and their NEXT lines

- `docs/reference/lanes/my-cpl-stories.md`: the funding hero onto the shared code; Sam crops a story's six views and the next sync shows them live; the permissions and logos Sam records.
- `docs/reference/lanes/library.md`: #5190; COBIx's scoring of the 185 unreviewed credentials.
- `docs/reference/lanes/common-subjects-reference.md`: re-mint steps 3 and 4; the map's DA, APPR, WLD, ES, AMT, BOT, CAT, WS and FT collisions stay open (the guard's split-code skip covers them in the mint).

- `docs/reference/lanes/program-requirements-harvest.md` and `docs/reference/lanes/map-users-student-contact.md`: not touched this run; the CPL Queue routine's night firings work the harvest (next run 2026-12-21T06:12Z). Read each lane's NEXT before taking either.

## Patterns that worked

- Render the real page with Playwright and measure (hug pads, preview hashes per tab) before answering a "why doesn't it" question.
- A context hook reading 99% right after a compact read the old transcript; `kb/_context_budget.py` is the meter to trust.

## Released at sign-off

No PR subscriptions, check-ins or artifact watches were held.
