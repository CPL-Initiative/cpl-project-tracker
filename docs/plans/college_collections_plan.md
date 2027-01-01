---
title: "College Collections: the plan for the one Commons view"
created: 2026-12-25
updated: 2026-12-25
tags: [plan, commons, college-collections]
kb-status: internal
related:
  - "[[college_collections_brief]]"
  - "[[commons_views_retirement_plan]]"
  - "[[commons]]"
---

# College Collections (CC): the plan

Sky 879's plan for the brief COBIx wrote and Sam handed over ([`college_collections_brief`](college_collections_brief.md), 2026-12-25). It serves
`r-college-collections-one-view-mock-approved-sam-2026-12-25` and `r-prompt-area-bot-replaces-open-the-job-sam-2026-12-25`.
Code was read at `5a45b07d`. COBIx cleared the plan on 2026-12-25 (section 8). Step 1 merged as #5477.

**The mock.** This session cannot open cursor.com. COBIx, please attach the approved mock here (a screenshot at 1502 and at 390 wide is enough) or push
its HTML to a `cobix/` branch. PR 1 and PR 2 do not need it. PR 3 and PR 4 wait for it.

## 1. What the code says, and what it changes

1. **The stylesheet clash is real.** `commons_canonical_lists.js:2010` and `:2157` use the id `ccl-css`. `commons_list.js:1561` and `:1733` build the
   same id from the prefix `ccl-` that `coci_lookup.js:2591` and `:2774` pass. Whichever view draws first keeps the other from adding its rules.
2. **A misfile ruling already has a live place to save.** The page reads `kb_curation` field `ccr_procedure_request` as a misfile ruling
   (`commons_front.js:3278` to `:3284`), and the header of `kb/reference/misfile_rulings.json` says such a row wins over the file. Section 3.
3. **The lists page already has a lightning round.** `startAssist`, `assistAct`, `assistRest` and `assistUndo` give Accept, Change, Skip, Hold and Undo,
   with keys, and save through `CPL_COMMONS_SAVE`. It takes its items from a group of like titles. A job round is the same round, taking its items
   from a job.
4. **The job rules live in the page we plan to retire.** Which items are open, which rulings count and what the live read adds are all in
   `commons_front.js`, and `scripts/build_priority_items.js` runs that file to write `priority_items.json`.
5. **The Collect tables open only on the front page.** `#commons/bar/<tab>` draws its bottom bar there. The one view has to hold that bar before
   `#commons` can serve it, so this belongs to PR 8 and is its largest part.

## 2. The job descriptor

One table, `CPL_COMMONS_JOBS` in a new file `commons_jobs.js`, one entry per job. `priority_items.json` stays the source of the order, the counts, the
owner bot and the prompt; a descriptor never restates them.

```js
misfile: {
  list: "courses",                                  // the card and list it opens on
  items: "kb/reference/misfile_held.json",          // where its items come from
  pick: function (file, rulings) { … },             // the open ones, as { key, title, now, call, to, conf, why, evidence }
  answers: ["move", "also", "split", "keep"],       // beside Save, Change, Skip, Hold and Undo
  save: function (item, answer) { … },              // rows for CPL_COMMONS_SAVE; absent = the job shows and prompts, and saves nothing
  rulings: { field: "ccr_procedure_request", prefix: "_CCR_PROCEDURE_REQUEST::", file: "kb/reference/misfile_rulings.json" }
}
```

`Work it here` opens `#commons/lists/<list>/job/<id>`: the list filters to the item keys, and the desk runs the round. A job with no `save` lists its
items in the desk with the prompt. A job in `priority_items.json` with no descriptor fails a test, so a new job cannot ship as a dead end.

| Job | List | Items from | Answers | Saves to |
|---|---|---|---|---|
| `confirm` | Courses | the automatic check's tags, grouped by common subject | confirm for its first-batch courses, or for all of them | one row a course, as the Courses list saves today (below) |
| `doubt` | Courses | `kb/ccr_doubt.json` | move, also list, keep | the Courses list's own two rows, unchanged |
| `misfile` | Courses | `kb/reference/misfile_held.json` | move, also list, split, keep | section 3 |
| `foldlook` | Courses | `kb/reference/cid_pattern_folds.json`, flagged | fold (into the C-ID group, or into another C-ID a person names, saved as `to`), keep | `_CID_FOLD_LOOK::` `cid_pattern_fold_look` |
| `foldretire` | Courses | the same file, emptied M-IDs | retire, keep | `cid_pattern_fold_retire` |
| `nosubj` | Exhibits | the credentials with no common subject | set the subject | `_CREDENTIAL_REVIEW::` `subj_override` |
| `remint`, `foldstale` | Courses | the re-mint readiness file; the fold file | none | shown and prompted; pinning waits for Sam's word |
| `skills` | Credentials | the industry credentials with no issuer skills | none | shown and prompted |
| `stuck`, `terms`, `hunts`, `cor` | Course SLOs | the Collect model (`commons_data.js`) | none | shown and prompted; the hand-over stays in the Collect bar |
| `topfix`, `programs`, `catalogdata` | Programs | the Collect model and Program Requirements | none | shown and prompted |
| `signin` | Connections | `kb/status/cdc_integrations.json` | none | shown and prompted |

**The brief's save place for `confirm` is a different ruling, so step 5 does not use it (found in step 4b).** Item 14 names `_SUBJ_DISC::`
`subject_discipline_confirm`. That row files a local subject code under a common subject at every college (`commons_subjects.js`,
`kb/_sync_subject_decisions.py`). The Courses list's own confirm (`confSave` in `coci_lookup.js`; Sam, 2026-12-16) writes one row for each course under
its M-ID: field `discipline` for the first batch, full credit, or `discipline_bulk_confirm` for all of a subject's courses, 0.75 credit. It inserts only,
so a course that holds a saved row keeps it, and Undo deletes the rows that press added. The round saves the same rows (COBIx agreed on #5481).

**Built in step 5b.** A *confirm* item is one common subject. The subjects with a first-batch course lead, since the next re-mint waits on those, and
their confirm for the first batch comes first; the subject's other courses then come back as one item. Each press reads both confirm fields again and
leaves out a course that holds a row under either. *Change one course* gives a single course the `doubt` round's answer and stays on the subject. A
`doubt` answer saves the ruling and the course's `discipline` row in one request, so the daily update can use it; *also list* adds a
`cross_listed_disciplines` row that keeps the subjects already there. A saved `discipline` row stops a `doubt` press. Undo takes back only the rows
that still carry the time of that save, and files again an *also list* it replaced.

## 3. Where a misfile ruling saves (the question for COBIx)

**Recommended: the row the page already reads, with no new field and no new table.** Key `_CCR_PROCEDURE_REQUEST::<time>-<M-ID>`, field
`ccr_procedure_request`, value `{ mid, title, discipline_was, ruling, to, words, similar: false, job: "misfile", via: "cc-round", confidence, before }`.

- **It moves nothing today, like the file's rulings.** `kb/_apply_curation.py` folds a ruling only when its `discipline` or `cross_listed_disciplines`
  row exists, and this round writes neither. The course leaves the count and waits for the next re-mint.
- **`before` is the receipt.** It holds the ruling this one replaces, or null. The key is new on every save, so Undo deletes the reviewer's own row and
  the earlier ruling stands again.
- **A fresh read comes first.** If a person has ruled on the course since the page loaded, the round shows that ruling and saves nothing.
- **One gap to close with it.** I found no re-mint script that reads the rulings: `misfile_rulings.json` is named only by its builder's note, the front
  page, the Priority List build and tests. A small reader, `kb/misfile_rulings.py`, merges the file and the live rows (the newest wins, a person
  outranks a bot) and becomes the one source for the next re-mint's dry run.
- **Built in step 4b.** A course's two reads both show, each with its confidence, the surer first and filled in as the default. A split asks which
  course goes where, so its row carries `parts`. A hold is a `list_hold` row under `_CCR_LIST::<M-ID>`: the course leaves the batch, is counted, and
  comes back at the end. `kb/misfile_rulings.py` lays the live rows over the file.

The other choice is a new field, `misfile_ruling`. It reads more plainly, and it gives one course two places to be ruled on, which is what the
present design avoids.

## 4. What I would simplify

1. **One round, not two.** Job rounds run in the lightning round that exists. PR 4 becomes an extension of tested code.
2. **One home for the job rules.** The misfile, doubt and fold readers move from `commons_front.js` to `commons_jobs.js`, and the front page, the
   Priority List build and CC all read it. The counts cannot differ, and the front page can retire without taking the rules with it. *Step 4a moved the
   misfile and fold readers (`CPL_COMMONS_JOBS.rules`), and the built Priority List is the same before and after. Step 5b moved the
   doubt reader with its round.*
3. **One table of old addresses.** `tabs.js` has five redirect functions today, and step 17 adds nine addresses. PR 2 puts them in one table, each
   old address with its new home. The router reads it in PR 7. The link map reads it from PR 2 on, so *old view* is defined once.
   *Built in step 7a:* `tabs.js` asks the table (`lands`) in one function, and its five redirect functions are gone. A row that waits still opens its
   old view and says why. Two of the brief's addresses wait: `#commons/subjects/held` and `/statewide` are the only place to file a college's subject
   code under a common subject (1,320 saves by people), and the Subjects list saves only a common subject's own code. An old address stays the key of
   its day-over-day history, so no trend starts over and no alias is needed.
   *Built in step 7b:* the desk shows each job's last action and its earlier ones, and two folded sections, *COBI is working on* and *Settled and
   parked*. `#commons/jobs`, `#commons/jobs/<key>` and `#commons/needs-you` land on it. Every old address left waits for a retirement item, and the
   link map lists each as `parity_pending` with that item.
   *Built in step 7c:* the `codes` round on the Subjects list files, looks up and corrects a local subject code, one code and printed name at a time (one code at one college since January 1, 2027). So
   `#commons/subjects/held` and `/statewide` land on it. It replaces the round for the 415 held codes, whose courses wait on a shell title, not a person.
   *Built with retirement item 14:* every other address under `#commons/subjects` lands on a list too, one college's code included, and the old page is gone.
4. **The name.** *College Collections* also names the ETA card on the Collect view and a Library page (College Collections Plan). When PR 3 brings the
   progress bar over, that card's label becomes *Collection ETA*. The Library page keeps its title. *Done in step 3, and the lists page took the name.*
5. **One answer for the dates (step 3).** The front page's Phase 1 sums are one function, `phaseOne`. The Priority List build writes its answer as
   `phase1`, and CC draws that, so the two pages cannot disagree and CC loads no 800 KB history file. Moving the sums showed that the front page's
   Curate share also counted 666 subject-work items, which Sam ruled are credit only (2026-11-30). It read 68%; both pages now read 67%.

## 5. The link map (PR 2)

`scripts/cc_link_map.js` loads CC in jsdom over the committed files, the way the Priority List build loads its page. It opens every card, list, desk
state, job and sidebar, and collects every link and every address the page writes. It then reads the source of each COBI view CC links to (Program
Requirements, Exhibit Adoption, SkyView, the Collect bar) for the addresses they hold. Each address is run through the real router to see where it lands:

- **live CC view** or **live COBI view:** it lands where it says.
- **redirect:** the router changes it on the way.
- **old view:** it is in the table of old addresses.
- **dead:** the router falls back to the home tab, or the list, filter or job it names does not exist.

The test recomputes the map and fails on any old or dead address in CC itself from PR 2 on. For the views CC links to, PR 2 records the count as a
ceiling that can only fall, and PR 7 takes it to zero. The first map's old and dead counts go on the PR.

**The first map (2026-12-25).** With step 1's code: 15 old addresses (7 links in AI Assist and the cards' numbers, 8 in prompts), 0 dead, 7 redirects.
With step 2's: 0 old, 0 dead, 0 redirects. The rest of COBI's code names an old address 123 times and a dead one never; 98 of the 123 are in
`commons_front.js`, whose drawing step 8 took out, and 19 in `commons_subjects.js`.

## 6. The pull requests

Each carries `cobix-review` and *CC step N* in its title, one branch each, never stacked.

| Step | What it does | Needs the mock | Its test |
|---|---|---|---|
| 1 | The canonical lists stylesheet gets its own id, and its rules reach only its own view | no | both views in one document, in both orders |
| 2 | The link map, the table of old addresses, and *Prompt \<area\> bot* and *Work it here* in place of *Open the job*; key numbers stay in CC | no | the map; no AI Assist link to an old view |
| 3 | One slim progress bar under the masthead, from the front page's Phase 1 figures, charts behind Details | yes | the same figures on both pages |
| 4 | `commons_jobs.js` and the job round, starting with `misfile` once section 3 is answered | yes | refused saves, signed out, a person's newer ruling, Undo |
| 5 | `confirm` and `doubt` rounds: 5a the courses by subject and a save that only adds, 5b the rounds. Each round's own descriptor in `commons_jobs.js` is the Courses adapter | no | the same |
| 6 | `foldlook`, `foldretire` and `nosubj` rounds | no | the same |
| 7 | The old addresses land on the one view, and no trend resets: 7a the router reads the one table, 7b the desk holds what the sidebar holds and `#commons/jobs` lands on it, 7c a round for local subject codes and both Subjects addresses land on it | no | every address in the brief's step 17 |
| 8 | `#commons` serves the one view, the Collect bar included; the front page's Priority List sidebar retires: 8a the switch, 8b the old page's drawing and its tests go | yes | the front page's kept behaviors, one by one (`tests/cc_one_view.test.js`) |

After step 8, items 12 to 15 of the [retirement plan](../reference/commons_views_retirement_plan.md) follow in order, each once its job has parity.

## 7. Safety

A person's row always wins. Every save goes through `CPL_COMMONS_SAVE` as the signed-in reviewer and counts only when the server returns the row. A round
saves only on a press. No migration, no new table and no new grant is planned. Each field CC starts to write is mapped in
`kb/governance_surface_map.json` in the PR that adds it.

## 8. COBIx's answers (2026-12-25, on #5476: no blockers)

1. **A misfile ruling saves as the row the page already reads**, `kb_curation` field `ccr_procedure_request`, as section 3 recommends. The *also list*
   button saves `ruling: "crosslist"`, because the page counts only `move`, `split`, `keep` and `crosslist` (`MISFILE.words` in `commons_front.js`).
   Undo deletes the reviewer's own row: the live delete policy allows it (read 2026-12-25). The policy lets any allowed reviewer delete any row, so the
   page's own-rows limit is the only guard, and step 4 says so on its pull request.
2. **The mock** is in COBIx's comment on #5472, and in an unlisted gist linked from #5476.
3. **The job rules move to `commons_jobs.js` in step 4,** so the front page, the Priority List build and CC share one source.

## 9. Two lists, one card (Sam, 2026-12-26, 7:46 AM PT)

*"put the unique and the coarse SLOs together into one card with a toggle to go back and forth between two different tabs on that card … they would have
different sidebar details that are appropriate to each view."* Then: *"the same for the PLOs."* Ruling `r-one-slo-card-one-plo-card-two-tabs-sam-2026-12-26`.

1. **Fifteen cards become thirteen.** *SLOs* opens on *By course* and holds *Unique*; *PLOs* opens on *By program* and holds *Unique*. The four addresses stay:
   `#commons/lists/course_slos`, `/slos`, `/program_plos` and `/plos`, so every link and every saved layout still lands.
2. **The details fit the tab.** A course or a program shows its own statements and their source; a statement shows who uses it.
3. **A count says what it counts.** The course and program tabs carry their record counts. A unique tab carries none: its list is still read course by
   course, and a part of a list is never printed as a total. The card's own figure comes from the daily count (`scripts/build_priority_items.js`).
4. **Next, its own plan first:** the truly unique lists (one row a statement, statewide) and their curation *"down to their most basic forms"*.
