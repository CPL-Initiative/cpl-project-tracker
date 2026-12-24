---
title: "Session 870 handoff (written by Sky 869)"
tags: [handoff, session]
superseded: true
superseded_by: session_873_handoff.md
---

# Session 870 handoff (from Sky 869, 2026-12-23)

You are Sky 870. This was a FULL checkpoint, run at the c1 WARN line. Not moved, so not touched: the Pipeline tab, the
root README (its line on the retired tab is in #5357), the Roadmap rows, `kb/status/program-requirements.json` (no
Program Requirements work). No KB note was added.

Spend: not available; 2026-12-23T16:54Z to the checkpoint.

## Standing block
1. Restart the COBIx watcher in the background: `bash scripts/cobix_watch.sh [state dir]`; act on each new
   `<!-- cobix -->` comment. Clone with `git clone --filter=blob:none` (or `--depth=1`), never in full. In a shallow
   clone fetch branches by name; a bare `git fetch` starts pulling the whole history.
2. **Merges are the workflow's.** Low-risk: not a draft and `test` green. High-risk or labeled `cobix-review`: also the
   newest `cobi-cto` "No blockers" on the head. Never push to a cleared PR; merge `main` in only when GitHub reads it
   `dirty`; commit no generated status file and no dependency map; a load PR loads after its merge.
3. Collection comes first, and its fixes rank by the M-ID cards they unblock (`r-collection-first-sam-2026-11-20`,
   `r-collect-for-mids-work-order-sam-2026-11-20`).
4. **Merge order:** #5355 (Sky 868's checkpoint) and #5358 (this one) both rebuild `docs/catalog/`; so does #5357. The
   later ones may read `dirty`: merge `main` in once, run `python3 kb/_build_docs_index.py`, and push.
5. **Open every reply with the first line of `python3 kb/_context_budget.py`, word for word** (#5356, merged).

## Sam's words
None new this session. His December 23 words on SkyView, the matching view and the order of work are in
`docs/session_869_handoff.md` (#5355): *"finish the memory and commons retirement"* comes before the matching view.

## What shipped
- **#5356, merged:** every reply opens with a plain line, *Still working* or *Ending now*, printed by the meter.
- **#5357:** the old Common Course Reference tab is deleted; its addresses open the Courses List. COBIx removed
  the one line in the dashboard generator, with Sam's approval.
  Ready. `npm run a11y -- cobi` ran on it: 39 of 40 views pass. The one failure is the CPL Commons front page's row-name
  buttons (4, under 24px), which this PR does not touch; it matches the open question
  `q-phase1-row-height-target-size-s757d`, not re-measured on `main`.
- **#5358:** the public memory digest (verified decisions and pitfalls already named in the repo), a memory row for the
  five December 21 rulings that had none, a sweep of the 99 open proposed rows (10 settled), and this checkpoint.

## Next, in order
1. **Land #5357, #5358 and #5355.** After #5357 merges, open `#unified-courses` on the live site and confirm it lands on
   the Courses List.
2. **Wave 3 item 11: exhibit title and issuer assignments move into `#commons/lists/exhibits`**
   (`docs/reference/commons_views_retirement_plan.md`). Read and scoped, not started:
   - **What people still do there** (30 days, people only): 109 title assignments, 10 *keep current title*, 4 issuers, 4
     replacements, 1 re-analysis request; the last on December 15.
   - **What waits today:** 11 held titles in `kb/exhibits_review.json` and 45 *Another look* cards in
     `kb/exhibits_sweep.json`. `loadExhibits()` in `commons_canonical_lists.js` reads only `kb/unified_titles.json`, so
     the list shows neither. Exhibits has no save adapter yet; only Subjects and CRs do (`ADAPTERS`, about line 414).
   - **PR one, the writes (label `cobix-review`):** load the held titles as rows still to curate, with the proposed title
     and issuer. Confirm saves both under `_UNCLASSIFIED::<local title>` (`unified_title_assignment`,
     `issuing_agency_assignment`), Edit saves an edited title, Hold uses `list_hold`. The shapes are `saveAssignment`,
     `saveRevision` and `sweepRows` in `exhibits.js`; `kb/_fold_unclassified.py` folds them unchanged.
   - **The trap:** an upsert keeps a row's first `reviewed_at`, and the fold replaces a reviewed title only for a newer
     save. So a conflict or an *Another look* change must send `reviewed_at` and `unified_title_supersedes` with it, and
     `commons_save.js` sends no `reviewed_at` today.
   - **PR two:** Review and *Another look* leave the Exhibits tab and their addresses redirect. Requests and CPL-AI stay
     as small views opened from the sidebar. The overrides and the graded and cert-based guard (`foldWrite`) are item 12.
3. **Items 12 to 15 of the same plan,** in order, which leaves one course editor.
4. **Then the matching view:** a mockup for Sam with real records (a Claude artifact, First Light), before any build.
   The whole brief, his words and the measured material are item 4 of `docs/session_869_handoff.md`. The PR that stops
   generating the standalone and suggestions files waits on it.
5. **#5354 is merged:** add its DONE line to [`skyview-ccr-interface`](reference/lanes/skyview-ccr-interface.md), which
   is at its 20,000-byte budget, so retire a finished line first. Beside it: SkyView shows Cañada College with garbled
   letters; `prototype/ccr_universe.js` near line 1637 already repairs the name for one reader.
6. **#5351, a newer approved row beats the AI-checked stamp** (draft; four questions wait on COBIx). After it merges,
   dispatch `cer-decision-apply.yml` with `plan_dir=kb/cer_decisions_out/2026-12-23-2`, `dry-run` then `commit`, and
   record one live SELECT.
7. **Misfiled courses with Sam:** items 110 to 130, five at a time (`misfile_held.json` order), then the re-mint under
   Rule 7's playbook after adding CNMH, DSPN and UAS Technology to `kb/reference/mq_disciplines.json`.
8. **Thirteen old vault pull requests wait on Sam** (recheck Dec 30).
9. **Check the five exhibit titles after tonight's fold** (California Water, College Algebra, Communications in Criminal
   Justice, Dairy Management, Diesel Engine Principles) on the Exhibits tab.
10. **Not before 00:00Z Dec 24 (night runs):** City College of San Francisco's fresh index and new-only reread, then
    Golden West's reread, with the loader's `--dry` first.
11. **The lanes' own NEXT lines:** [`memory-tab`](reference/lanes/memory-tab.md): reread the open rows at a full
    checkpoint · [`common-subjects-reference`](reference/lanes/common-subjects-reference.md) (item 7) ·
    [`cer-procedures`](reference/lanes/cer-procedures.md) (item 6) ·
    [`program-requirements-harvest`](reference/lanes/program-requirements-harvest.md): Thursday's rotation at 06:12Z
    Dec 25 · [`library`](reference/lanes/library.md): COBIx's scoring of the 185 unreviewed credentials ·
    [`nc-learning-partners`](reference/lanes/nc-learning-partners.md) ·
    [`repo-size`](reference/lanes/repo-size.md): the Noncredit Summit film needs a SharePoint copy from Sam ·
    [`commons`](reference/lanes/commons.md) (items 2 and 3) ·
    [`workplan-annual-goals`](reference/lanes/workplan-annual-goals.md).

## What worked
- The browser scripts need `PLAYWRIGHT_CHROMIUM=/opt/pw-browsers/chromium`. A new worktree has no `node_modules`: run
  `npm install --no-package-lock` in the main clone once and link it in.
- When a tab retires, search the tests for its CSS classes and for counts of modules, as well as its file name. The full
  suite found two such tests (`retheme_tokens`, `session_one_refresher`) that a search by name had missed.

## Safety patterns to honor
- COBI and sessions send no email; drafts only.
- The privacy plugin refuses a shell command that touches or names the dashboard generator, because the file holds a
  contact email. Respect a refusal; do not reword a command to get past it. Ask COBIx or Sam for the edit.
- `kb/_fold_unclassified.py` with no flag still rewrites the day's report; restore it before committing.

## Watches
The COBIx watcher is dropped at sign-off. No PR subscription, check-in or artifact watch remains.

## Next session
Sky 870.
