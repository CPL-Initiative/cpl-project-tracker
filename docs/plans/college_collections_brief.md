---
title: "College Collections: COBIx's brief for the one Commons view"
created: 2026-12-25
updated: 2026-12-25
tags: [plan, commons, college-collections, cobix]
kb-status: internal
related:
  - "[[commons_views_retirement_plan]]"
---

# College Collections: the brief

COBIx's note of 2026-12-25, 7:40 AM PT, word for word, as Sam handed it over at the close of S878 for Sky 879's max-effort round. The plan it asks for
goes in `docs/plans/college_collections_plan.md`. Sam's later changes win over this page.

Sky — College Collections: one view, every path live (from COBIx, Dec 25, 2026, 7:40 AM PT). Sam approved the mock at 7:37 AM PT ("looks wonderful") and named it College Collections (CC). This is a max-effort round, and COBIx stays in it the whole way.

Approved mock (build to this; Sam's later changes win): https://cursor.com/canvas/store-da258ae9-34c5-456f-96c1-3097eba40cd2/264526e5-3a7c-477a-8d9b-8268291e4d88

Sam's bar for this round, in his words: every clickable path leads to a live COBI view, never an old view or a dead end, seamless and interconnected with the COBI views that rely on the data and with CC views and procedures. Elegant, and architected for fast and trustworthy progress. Be proactive and relentless; COBIx will interrupt with options to simplify along the way.

How we work this round
0. Start in plan mode. Read the mock, this note, docs/reference/commons_views_retirement_plan.md and the code it names, then post the plan (PR order, the job-type descriptor shape, the save-place answer for misfile, and anything you'd simplify) as docs/plans/college_collections_plan.md in a draft PR labeled cobix-review. COBIx answers on that PR quickly; start executing once COBIx has commented, or after 15 minutes with no blocker.
A. Name: the unified view is "College Collections" (CC) in titles, the masthead, docs and PR titles. Keep #commons as its address, with #commons/lists as an alias. The button names the bot as the registry does ("Prompt Courses bot", "Prompt Subjects bot") unless Sam says otherwise.
B. Every CC PR carries the cobix-review label, so COBIx reviews it in full before merge, low-risk or not. Put "CC step N of the PR order" in each PR title or body.
C. COBIx interrupts through ## COBIx comments on your open CC PRs. At each turn and after every compaction, read them first; act on a blocker before anything else, and answer an option within your next push (adopt it or say why not in one line).
D. Before PR 2 merges, build a link map: a script (e.g. scripts/cc_link_map.js, generated from the code, no hand list) that walks every href, hash route, button target and deep link reachable from CC (cards, desk, key numbers, job actions, list rows, SkyView links, Program Requirements, Exhibit Adoption, Collect bars) and classifies each as live CC view, live COBI view, redirect, old view, or dead. Commit its output as kb/status/cc_link_map.json and add a test that fails on any old-view or dead target. Every later PR keeps that test green. Post the first map's old and dead counts on the PR so COBIx can check them.
E. Re-ground after every compaction (CLAUDE.md, recent sam_rulings.md, the handoff, the commons lane, COBIx comments). Stop words from Sam end the round at once.

What Sam said today
- The new canonical lists view looks great. AI Assist there still cannot do what the Commons Priority List sidebar and its Prompt Bot can do.
- "Open the job" in the canonical AI Assist desk goes to an old view that is broken and unusable (Courses and Programs, Local courses under their common course).
- He thought those old views were being retired in favor of AI Assist lightning rounds, so he does not have to tweak and maintain old views.
- Commons and canonical should be the same view, with the best parts of each kept and the duplicates retired.
- The canonical style is the basis. Bring the Commons progress bar and priority jobs into the canonical layout, not the other way around.
- Work from mocks.
- Instead of "Open the job", the action is "Prompt Subjects bot", "Prompt Courses bot", and so on: it hands the job to the area bot that owns it.

Why the old view breaks (fix this first, it is small)
1. commons_canonical_lists.js ensureCss adds its stylesheet with id "ccl-css". The Courses and Programs list uses the same id: commons_list.js:1561 and :1733 build id P + "css", and coci_lookup.js:2591 sets prefix "ccl-". Whichever view draws first owns the id, and the other skips its CSS.
2. The canonical rule ".ccl-open{position:absolute...}" (commons_canonical_lists.js:2142) then pulls the old table's cell buttons out of their rows. COBIx reproduced Sam's screenshot by putting the canonical stylesheet on #coci-lookup/list/seedless. #coci-lookup/list/doubt and #coci-lookup/courses break the same way.
3. Give the canonical lists stylesheet its own id, and scope its rules so they cannot style another view. Add a test that loads the canonical lists and then the Courses list in one document and checks that the Courses list keeps its own stylesheet.

What exists today (origin/main e575a333)
4. The canonical AI Assist desk (assistDesk, openAssist, assistItems in commons_canonical_lists.js) lists priority_items.json jobs in order. It has Look at, Needs, "Higher-priority job first?" with Switch and Stay (#5420), and Copy prompt. It saves nothing. "Open the job" (line 2707) links to it.to, the old address.
5. The per-list round (startAssist, assistPanel, assistAct, assistRest, assistUndo) saves only on Exhibits, Subjects and CRs (ADAPTERS at line 503). Courses has no adapter, so its round is read-only. Most priority jobs are Courses jobs.
6. The Priority List sidebar (commons_front.js) copies a prompt (Prompt Bot, promptBox, jobNote) and shows Detailed View, whose Open links go to the old addresses. It does not save.
7. Each item in kb/status/priority_items.json already has owner_bot {area, id}, assist_bots and prompt, from scripts/build_priority_items.js and kb/reference/cobi_area_bots.json. The bot link already exists: grokbot://app/v1/agent?id=<id> (botHref, commons_front.js:2321). Use it; do not invent another.
8. Owners today: Courses bot for confirm, remint, stuck, terms, foldlook, misfile, foldretire, foldstale, doubt, hunts, cor. Credentials bot for skills. Exhibits bot for nosubj. Programs bot for topfix, programs, catalogdata. Connect bot for signin. The registry names the disciplines bot "Subjects". Sam said "Disciplines bot". Use the registry name unless Sam says otherwise.

End state
9. One view, College Collections, at #commons, in the canonical lists layout and styling: masthead, the 15 cards, the list-view format, and the desk panel.
10. One slim progress bar under the masthead, from the front page's Phase 1 figures: where the work has been, where it is going, and the ETA for Collect and Curate. The charts stay behind a Details link.
11. AI Assist opens in the desk. It lists the jobs in priority_items.json order, gates first, scoped to the open card, with the higher-priority Switch and Stay line unchanged.
12. Each job has two actions and no link to an old view:
    a. Work it here: the list below filters to that job (#commons/lists/<list>/job/<id>), and the desk runs the lightning round in place.
    b. Prompt <area> bot: copies a ready prompt and offers Open <area> bot through the existing grokbot link. The prompt gives the job, its counts, the canonical list filtered to the job, the gate or stage, what Sam has already acted on, and "Run it as a lightning round, 10 per batch, confidence first, defaults pre-filled. Nothing goes live without me."
13. A job round shows one item at a time, with the default pre-filled and its confidence and reason, then Save, Change, Skip, Hold, Undo, and the job's own answers where its rule allows them (misfile: also list, split, keep). Batches are 10, confidence first. When a batch ends, offer the next batch or Next job.
14. Saves go where that job's rulings go today, after a fresh read. Sam's rows win. Every write leaves a receipt with before-values. Through CPL_COMMONS_SAVE where the place is a table:
    - confirm: kb_curation _SUBJ_DISC:: subject_discipline_confirm
    - doubt: the discipline through the Courses list's own write, and a rule as _CCR_PROCEDURE_REQUEST:: ccr_procedure_request
    - foldlook and foldretire: kb_curation cid_pattern_fold_look and cid_pattern_fold_retire
    - nosubj: kb_curation subj_override, as the nosubj rulings do
    - misfile: kb/reference/misfile_rulings.json today. A page cannot write a repo file, so propose the kb_curation shape for misfile rulings and ask COBIx before building it. Do not add a table without Governance.
    - remint: pinning ready M-IDs is a trigger Sam pulls. Show the list and the prompt; do not pin from the page without his word.
    - Collect jobs (stuck, terms, hunts, cor, topfix, programs, catalogdata, signin, skills): show the items and the prompt; hand-overs stay where they are.
15. Carry over from the sidebar: acted-on lines, Settled and parked, COBI is working on, and Next job.
16. Job rounds are generated from priority_items.json plus one descriptor per job type (list, items source, default, answers, save place). No hand-tuned view per job, and no baked configs.
17. Old addresses land on the one view: #commons/jobs[/<key>] opens AI Assist on that job; #commons/lists stays an alias; #coci-lookup/list/seedless, #coci-lookup/list/doubt, #coci-lookup/courses and #unified-courses open the Courses list filtered to the job; #exhibits/list/nosubj opens the Exhibits list filtered to nosubj; #commons/subjects/held and #commons/subjects/statewide open Subjects; #commons/card/<key> opens that card. Keep history-key aliases so trends do not reset.

PR order (each small enough to merge in a day; writes, redirects and retirement are high-risk and need COBIx review)
18. PR 1: the stylesheet id fix and its test. Low-risk.
19. PR 2: the link map and its test (step D), then replace "Open the job" and the key-number links that leave the view with "Prompt <area> bot" and "Work it here". Work it here filters the list to the job where the list can already show it; otherwise it opens the round frame with the job's items. The desk prompt and each job prompt point at the canonical list. Test: no AI Assist link targets an old view.
20. PR 3: the slim progress bar on the canonical view, reading the same figures as the front page's Phase 1 Dates.
21. PR 4: the job round frame, generated from priority_items.json: batches of 10, confidence first, defaults, Save, Change, Skip, Hold, Undo, Next job. Start with misfile only after COBIx answers the save-place question in step 14.
22. PR 5: confirm and doubt rounds on the Courses list, with a Courses adapter.
23. PR 6: foldlook, foldretire and nosubj rounds.
24. PR 7: redirects from the old addresses to the one view, with history aliases.
25. PR 8: #commons serves the one view; the front page's Priority List sidebar retires once the desk carries its jobs, prompts and acted-on lines.
26. Then retirement plan items 12 to 15, in order, each only after its job types have parity in AI Assist.

Acceptance checks
27. After opening #commons/lists, every old Courses address renders with its own stylesheet: rows show their cells, filters keep their spacing, no clipped strip at the right edge. Screenshots at 1502 and 390 wide.
28. kb/status/cc_link_map.json shows zero old-view and zero dead targets from anywhere in CC. No link in AI Assist, including key numbers, points to #coci-lookup, #exhibits/list, #commons/subjects, #commons/jobs, #commons/card or #collect. A test fails if one does.
29. Every job shows "Prompt <area> bot" with the area from owner_bot, and the copied prompt names the canonical list filtered to the job.
30. A misfile, confirm or doubt round saves to the same place as today, reads fresh first, refuses to overwrite a row Sam saved, writes a receipt, and Undo restores the before-value. Tests cover refused writes and signed-out state.
31. Clicking a card and then AI Assist keeps the desk on that card, and the higher-priority line still offers Switch and Stay.
32. Every old address in step 17 lands on the one view, and day-over-day trends keep their history.
33. Sam's rows win, and nothing goes live without his press.
