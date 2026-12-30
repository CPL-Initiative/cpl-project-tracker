---
title: "Sierra: false absences + the statewide flag — lane state"
created: 2026-08-28
updated: 2026-12-26
tags: [reference, roadmap-lane]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
---

# Sierra: false absences + the statewide flag

> **Relocated verbatim from `CLAUDE.md` §11 on 2026-08-28** (Session 206, the
> consolidation). This is **always-current lane state, not an archive** —
> update it at every checkpoint that moves this lane, exactly as you used to
> update the §11 cell. `CLAUDE.md` keeps the one-line pointer; the detail is
> here.

**What this lane is:** Why Sierra says "none" when there is plenty, why she disagreed with the Fact Sheet, and why she reported three colleges out of nine.

## Status

**Who gives credit is one rule (S879, #5533 and #5534, Dec 26, 2026).** `kb/who_gives_credit.py` reads MAP's nightly record for
the assistant and for College Collections alike. Before it, the assistant said *none yet* for 1,457 credentials that colleges
give credit for. Only community colleges count, and Cañada College is spelled right. The live table takes both at the daily
sync. **NEXT:** repair the college names in the builder of `credential_reference_data.js`, with COBIx (option 2 on #5534).

**Sierra's ghost rows are gone (S642, 2026-11-12; Sam, Sheet 183 card 6, "delete").** 230 rows of `chatbox_credentials` the reference no longer emits, which Sierra read as live credentials, were deleted at 13:46Z; live 2,719, the reference's count. The record, the guards and the undo are in [cer-procedures](cer-procedures.md); the sync prints the ghost count each night.

✅ **THREE FALSE-ABSENCE CLASSES FIXED.** ① **Cerritos ironworker** (#1162, v44) — the raw corpus abbreviates, there was **no college-scoped curated route at all**, `search_credentials_any` never searched **`issuer`/`trainer`** and failed on plurals, and the local route had the narrowest probe budget. Now `search_college_credentials()` + a shared tier ladder (**new tier 5 issuer/trainer**, below the title tiers) + plural folding + 4/4/8 probes → all **13** return, **three reachable ONLY via issuer**. ⭐ **90% of credentials have an issuer word absent from the title**; 30% carry a curated word absent from every raw variant. ② **Statewide flag** — synced from the wrong file, so **42 credentials read as LOCAL** and Sierra contradicted the public Fact Sheet. Now UNIONs both (**126, up from 84**). ⚠️ `cpl_memory` already said *"use the adoption file"*: a settled ruling does not enforce itself, the consumer has to change. ③ **The census defect** (#1277, **v52**) — asked what LACCD should do, Sierra said **"Three LACCD colleges appear in the MAP platform data"** then closed with *"across all nine"*. **Nothing was missing**: all 9 are in `map_colleges` AND `chatbox_college_profiles`. Three came from a `.slice(0, 3)` on the tie list (the query reduces to `["angeles","district"]`, so all nine tie). ⚠️ **The identical bug was fixed 34 lines above and its twin left standing.** ⭐ **Raising the cap is NOT the fix** — it yields *"Nine colleges…"*, still false and **harder to spot**; the load-bearing half is the **disclosure** (rows stamped `_match`; context ships shown-of-total and forbids the sentence). ④ **The district roster** (SkyApply, #1280) — the *"cannot enumerate a district"* caveat was obsolete the day it was written: #1278 landed `district`/`mis_district_code` on `map_colleges` hours later. `resolveDistrict()` now answers a district question from the roster (LACCD = 9, MIS 740), **alphabetically**, and the caveat survives ONLY on the name-match path. ⭐ **The caveat was the small half** — **four districts have ZERO colleges named after them** (Los Rios · Peralta · State Center · Kern), so a name match returned nothing at all for them. ⚠️ **Complete only because the join was MEASURED** (116/116 have a profile row); a partial roster names who is absent. ⚠️ **Intent is required** — a bare stem would answer a Los Angeles *City College* question with nine colleges. ⑤ **The sub-region** (#1624, **v73**, 2026-09-18) — a visitor wrote *"I live in the San Gabriel Valley"* and Sierra offered **Los Medanos College, 346 miles away**, as *"one of the nearer matches I can confirm"* while stating the catalog showed no San Gabriel Valley college with an LVN entry program. **FIVE teach one, 87 course rows between them** — Pasadena City NURS 102/125 (28 rows), Citrus VNRS 150 (20), Glendale NS 110 (19), Mt. San Antonio VOC VN101 (12), Rio Hondo VN 61 (8). `resolveAskedPlace` knew only `<county> county`, three aliases and bare REGION names, and **"Los Angeles" is skipped as a region because nine colleges carry it in their name** — so `askedGeo` was null and both catalog RPCs fell back to VOLUME order. ⭐ **The tell was the answer contradicting itself**: it named Pasadena and Rio Hondo from the model's own knowledge, then said *"my data doesn't confirm their course lists here"* while the catalog held 28 rows and 8. `SUBREGIONS` (13 names) gives each its own anchor campuses: the county sets the band, their centroid orders within it. ⚠️ **A COUNTY IS NOT A FINE ENOUGH ANCHOR** — Los Angeles County runs Lancaster to Long Beach, so its centroid puts the San Gabriel Valley's own colleges no closer than anyone else's. ⚠️ **"IN" A SUB-REGION MEANS ITS OWN CAMPUSES (S311, #1804).** The four catalog sections counted "In <place>" by band, and a sub-region's band is its county, so Sierra wrote "taught at 20 San Gabriel Valley colleges" (it has six). `inAskedPlace()` counts a sub-region by `askedGeo.colleges`; a county or region keeps the band, and the lists still rank the county first. It surfaced only once #1800 had Sierra name the place in full: "SGV" had hidden both the miscount and an absence sentence from smoke 7s. ⚠️ **AN AMBIGUOUS NAME IS LEFT OUT**: *South Bay* is Torrance to a Los Angeles student and San Jose to a Bay Area one, and a confidently wrong anchor is worse than none. ⚠️ **THE FIRST GUARD PASSED AGAINST UNFIXED PRODUCTION** — it banned v72's three exact disclaimer phrasings and asked only for a college NAME, which the model supplies from its own knowledge; it now bans the family and requires a course BY NUMBER. ⚠️ **A false zero is the worst answer she gives** — it closes the conversation and nobody files feedback about a door they were told wasn't there. ⑥ **The initialism and the in-word alias** (S342, 2026-10-07) — Sam asked *"Does NOCE teach any noncredit courses designed to help students get IT certs…?"* and Sierra said she had no NOCE catalog data, while the catalog held 1,060 NOCE courses and the **Google IT Support Professional Pre-Apprenticeship** (control 43318, CIST 100-120). Three causes: no alias for **NOCE** (an initialism shares no word with the name, so the name match finds nothing; SDCCE/SDCE added beside it); the alias test was a **substring** test, so his follow-up *"…in COCI…"* read **College of the Canyons** ("coc"); and ask-shape words were search terms, so "teach" ranked three ECE *Teacher* programs ahead of the Google program and the three-list course block cut its courses. ⭐ **13 of 7,504 logged questions hit an alias only inside a word, and all 13 resolved wrong** ("coding" → Desert, "search" → American River, "NOCCD" → Orange Coast, *Allan Hancock* → Canyons). Aliases now match as whole words; `teach`, `designed`, `students`, `others`, `like`, `coci`, `mis`, `dataset`, `let`, `know` are stop words, which also makes his follow-up a refinement that folds the NOCE question back in. Guards: `tests/sierra_alias_word_match.test.js` (fails 18 of 23 on the old code), smoke **7v**. **Live** (#1897, deployed 2026-10-07 19:23Z; preview A/B on `main` all modes OK; production smoke 37674213394 green). Open: her answer calls the Google program a lead-in to CompTIA A+ and Network+ (unsupported), and reads the course list's duplicate *North Orange Continuing Education Credit* as a sibling site; *Calbright* alone still ties its two profiles. ✅ **MODE 7 FIXED (Sky185, 2026-08-23).** Its part-3 prose grep — six LA-basin college names — had been red since **Session 125** while Sierra answered correctly: she leads with the colleges that have ARTICULATED NCCER (Norco, Barstow) rather than the ones that merely TEACH the trades, a choice of EMPHASIS between two true things. **Measured at the retrieval layer instead:** the function's own tsquery for that question returns **150 rows / 78 colleges, FIVE of the six LA-basin colleges present** — the data reaches her, so the assertion was testing wording, not capability. New mode **7r** calls `search_college_offerings` with a NEGATIVE control first, a positive control, and a **threshold (3 of 6, never a named college** — mode 14's lesson: an assertion pinned to a value that can leave the data stops being a guard the moment it does). ⚠️ **The query is a TRANSCRIPTION and transcriptions drift** — `tests/sierra_offerings_retrieval.test.js` re-derives the term set from `index.ts` and fails the moment `TOPIC_SYNONYMS` changes. ⚠️ **The offerings query FILLS its 150-row limit exactly**, so truncation is live; ordering is guarded by `sierra_geo_ranking`, not by 7r. **Open:** 12 adoption-file statewide titles absent from `chatbox_credentials`; the M-ID leverage layer still omits Cerritos from welding adoption (a *different* question). Story: `docs/sierra_credential_naming_lessons.md`.

**Sierra names no tool the public cannot open (Sam, 2026-10-26 ~15:30Z; done S490):** *"I told Sierra to check COCI
Lookup and the Catalog Commons to get the info and she referred to those tabs as a resource for the user...but those are
not publicly available tabs ... She should reference the information from the resources but not name them."* She can
search what colleges teach (`search_college_offerings` over course titles; *healthcare & ethics* returns Chabot HIT 46,
Fresno City AHLTH 11, Butte HIM 58 and ten more, read 15:35Z), so his row 910ebe25 now says to search the course titles
and answer with the colleges and courses, naming no tool; and a standing directive (`created_by` sierra-s490@bot) says
she names only what the reader can open and links only public pages. Receipt
`kb/receipts/sierra_guidance_no_internal_names_2026-10-26_s490.sql` (before-values and rollback in it), applied by
supabase-migrate run 40349711114 and read back: the row reworded, the directive `ee287020`, 18 active directives at 8,599
of 9,000 characters. Sierra reads them on every answer, so no deploy.

**Wording help for Sierra's instructions (Sam, 2026-10-26 ~15:40Z, S490):** *"If there is a way for you to analyze an
instruction I add to see if it can be worded better for Sierra, let's do that."* S491 mocked it
([Sierra Suggest Wording](https://claude.ai/artifact/KTxz6o8byt2oioPZof73HZ)) and built the half that needs no model:
`sierra_wording_check.js` reads a draft by rule (a link the public can open, closed quotations, a finished last sentence,
no website for Sierra to open, no internal tool named, a sentence another instruction already says) and names any
instruction that would stop reaching Sierra, counted the way `guidanceBlock()` counts: newest first, 9,000 characters,
**a break at the first that does not fit**, so the oldest go silently. Run on the 18 switched-on instructions it found
four faults, corrected on the recommendation (receipt `sierra_guidance_wording_fixes_2026-10-26_s491.sql`,
supabase-migrate run 40366680106, read back the same hour).
⚠️ **The naming rule (cb226a48) was the oldest and lived nowhere else in cpl-chat:** on My College the set read 8,693 of
9,000, so a new instruction over about 300 characters would have dropped it. It now lives in cpl-chat's stable prompt.
**Sam's rulings ([Open Asks Sheet 132](https://claude.ai/artifact/84gYwWMaFVYKGo461YLLnT), 18:13Z 2026-10-26, each
his own call):** 1 *build*, 2 *move*, 3 *keep*. Built by S491: *Suggest wording* beside Save (the `guidance-wording`
drafting caller in cpl-chat, as `memory-autogen` is; `tests/sierra_suggest_wording.test.js`), and `NAMING_RULE` in
cpl-chat's stable prompt; row cb226a48 is **off** (S492, supabase-migrate run 40394964778, read back inactive; #2480).
The four corrections stand. **Deployed** from main 715788ca at 19:08Z (cpl-chat-deploy run 40383727809). The smoke after the
switch-off (run 40396104138) passed 7y and 7z: Sierra expands MAP from the built-in rule alone. Note the column limit:
`sierra_guidance.note` holds 300 characters (`sierra_guidance_note_len`), which failed one migrate run.
**COCI in Sierra's answers (S802 to S803, 2026-12-13).** Smoke 7q slipped once (2026-10-26); 7v failed twice (runs
48368410611, 49045048248); after #4697's deploy (run 49130355360, dispatched by Sam) 7v passed and mode 17 (Norco Quick
Adopt) failed. Two causes: the visitor's own words echoed (below), and a library page's own text (#4716, below).
**MERGED (S804):** #4716 at 16:24Z. **NEXT:** Sam or COBIx dispatches `cpl-chat-deploy.yml` on `main` (asked of COBIx on
#4716, 17:56Z; no run since 15:51Z); smoke 7v and 17 green twice closes this. **The `cpl-opportunity` page (S804):** its
meta description no longer says COCI (#4729). The 14 `cpl_library` records whose `summary`/`public_summary` say it (12
`cpl-opportunity-*-visual`, the two ELL IET starting-points records) are all publicly listed, and the migration was
refused by `cpl_library_guard_public` (run 49147696881; nothing written, 14 still read COCI live). Public text changes
only with the team phrase or a reviewer sign-in. **WAITS ON A SIGNED-IN REVIEWER** (asked of Sam in session, S804): a reviewer rewords those 14 in the Library tab
("<College>'s programs and courses"; "read from the MAP platform and the state's course inventory"), or Sam approves a
migration that opens the guard for this one update. Lesson:
[`my_cpl_stories_lessons`](../../my_cpl_stories_lessons.md), *S803*, lesson 3.
**FOUND (S803, 2026-12-13):** no record text carried it. The visitor's own follow-up says *"COCI and the MIS program and
course dataset"*, and run 49045048248's answer echoed it while denying it: *"I don't have access to a system called "COCI"
or "MIS" by name"*, then answered from the catalog. The offerings rule now says that when the visitor names that system or
MIS, they mean the data she has: never deny it, never repeat the name (pinned in `tests/sierra_prospective_credit.test.js`
(11)). Closes with the deploy smoke above.
- **FOUND (S803, smoke 17, deploy run 49130355360):** 7v passed after the deploy; mode 17 (Norco Quick Adopt) failed on COCI unprompted: she read "COCI programs" off the CPL Opportunity Analysis library page and repeated it. The ban sat only in OFFERINGS_RULE (sent with catalog data). It now also rides the always-sent NAMING_RULE and names library text, records and the visitor's words (#4716, merged). Closes with the deploy smoke above.

**S880, December 29: one answer on a credential, and no endless wait.** The service works out in code whether a credential counts toward the program asked about and places the verdict last in the prompt; a rule told to her in words had not held (#5809, live). Her page ends a silent wait with *Try again* (#5816); the service answers `database_unavailable` before the paid call when no read is heard (#5820). A table read cut by our own limit was tried four times by the database library until it was thrown as an `AbortError`. **The exhibit search has its three indexes (#5822, #5825): 2.5 seconds to 76 ms, 653 ms inside a live answer.** Her page names a silent database in its own words (#5823). Her program search reads four indexes (#5838, #5841): the LVN question 436 to 16 ms. **Her count of colleges with a program is worked out in code and placed last in the prompt (#5852, live December 30):** 38 have an active LVN program of their own, 12 more only a bridge. **NEXT:** her program search reads 150 rows of a subject that can hold 673 (`claude/sierra-program-rows-s880`: 1,000 rows, *California* left out of the words, a bridge never under *AWARDS THIS*). Then two warnings that stood in both last quick-test runs: 7c drops Chaffey's NURVN 414, which the data holds, and 18 no longer names CISS 310, 316 or 327.
