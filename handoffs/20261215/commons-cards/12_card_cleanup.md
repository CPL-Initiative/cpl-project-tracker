# Credentials card cleanup: what is measured, what is stuck, what to change

Run: Dec 15, 2026, about 4:40 PM PT. Read-only. Repo `CPL-Initiative/cpl-project-tracker` at main `856f3618` (committed Dec 15, 3:35 PM PT), cloned to `/tmp/cobi-repo`. Live site checked: the live `credential_reference_data.js`, `kb/it_ai_credential_catalog.json`, `commons_card_goals.json`, `priority_items.json` and `commons_front.js` are byte-for-byte the same as main (sha256 match); `commons.json` differs only by its rebuild stamp. Supabase `hvuwhnbuahrtptokpqfh`, SELECT only. Nothing pushed, posted or filed. Sky not contacted.

"CPL-face" = the 3,130 credentials in `credential_reference_data.js`. "Industry" = the 7,495 rows in `kb/it_ai_credential_catalog.json`. The card mixes the two lists; see D below.

---

## (1) What I cleared or measured

Every "not measured yet" line on the Credentials card can be computed from files already in the repo. Two of them are honestly "0" (no field exists), not "unknown".

| Card line (kb/reference/commons_card_goals.json, credentials) | Definition | Formula and source | Value today |
|---|---|---|---|
| Stable id | An id that still points at the same credential after the next rebuild: a Credential Engine CTID. | `ctid` present / rows. Industry `it_ai_credential_catalog.json` (stats.with_ctid); CPL-face has no id field at all (the key is the title, `ut`). | Industry **51 of 7,495 (0.7%)**. CPL-face **0 of 3,130**. |
| ...the ITC ids on the industry list | `id` = ITC0001... | Built by position: `kb/_build_it_ai_credential_catalog.py:1188` (`f"ITC{i:04d}"`). Compared the Nov 30 build (`c436cccca`) with main. | **76 of 7,495 (1.0%)** ids still name the same issuer and credential. 7,419 now name a different one. Cause: the Dec 3 cleanup (#4106) removed 233 rows and everything after them shifted. |
| Credit status (potential, has a credit recommendation, or articulated) | Beyond "potential": articulated, or a statewide credit recommendation on file. | articulated = titles with an articulation (`credential_reference_data.js`, same count as the headline). Recommendation = Supabase `chatbox_credential_recs` rows with `rec_kind='statewide_authoritative'` joined on current titles, not articulated. Potential = the rest. | Articulated **1,576**; recommendation only **60**; potential **1,494** of 3,130. Beyond potential: **1,636 (52.3%)**. Caveat: the recs table is a Oct 1 snapshot and 3,329 of its 6,190 rows sit on titles that are not in the current list. |
| Training locations | Where a person can train for it. | No field in either list. Nearest: `trainer` (training agency, not a place). ETPL workbook gives provider names, no addresses. | Locations **0 of 3,130**, **0 of 7,495**. Training agency named: 351 of 3,130 (11.2%). |
| Issuing agency | A named issuer. | CPL-face: `issuer` not blank. Industry: `issuer` not blank. | CPL-face **3,009 of 3,130 (96.1%)**. The 121 blank have 0 students and 0 articulations. Of the 3,009: 1,591 are the generic "California Community Colleges", 47 "Local High School", 1,371 a specific agency (43.8% of 3,130). Industry **7,495 of 7,495**, but as 1,505 spellings (1,499 after case and punctuation). |
| CIP and SOC sectors | A CIP code and a SOC code. | Industry `cip.code` present; CPL-face has no CIP (it has a TOP code, `top_modal`); no SOC field in either list. | CIP: industry **4,949 of 7,495 (66.0%)**, every one set by a COBI text rule, none from the issuer; CPL-face **0 of 3,130** (1,427 = 45.6% have a TOP code that the CIP crosswalk could convert). SOC: **0 of 10,625**. |

Other numbers I re-measured (all on main):

- **Duplicates.** The Dec 3 cleanup (#4106) merged the CareerOneStop/Credential Engine pairs: industry rows went 7,728 to 7,495. Of my 224 Dec 2 pairs, 218 are now one row. **4 same-name, same-issuer pairs are left** (issuer spelled with and without a final "."): ITC2236/ITC2247 EVTCC "Management Level II Supervisor"; ITC4774/ITC4779 "Certified BMC Professional"; ITC5430/ITC5437 "National Green Infrastructure Certified Practitioner"; ITC5431/ITC5438 "Qualified Stormwater Manager". Same name under different issuer spellings: 219 groups (the repo's own list says 215, `issuer_review_groups.json`). CPL-face: 4 of my 40 Dec 2 duplicate groups are still intact by title; the other 36 had a title renamed or merged by the Dec 4 rename apply, so the Dec 2 count is out of date. One of my rules (parenthetical dropped) finds 13 groups today.
- **Skills.** Industry catalog rows that carry a skills block: **221 of 7,495 (2.9%)**. The card says 223. CPL-face: 0 of 3,130.
- **Missing issuer, CPL-face.** 121 blank (was 40) and 47 "Local High School" (was 28). The Dec 2 hunt row says 68.
- **Stale database rows.** `chatbox_credentials` has 3,790 rows against 3,130 titles: **660 (17.4%) are on titles that no longer exist** (was 89 on Dec 2). 368 are from Aug 10, 89 from Nov 14, the rest scattered. The Dec 4 rename apply and an upsert-only sync explain the growth.
- **Credentials by college.** 86 of 118 colleges and campuses have at least one credential giving credit: 2,995 college-and-credential pairs, median 16 per college, most 260 at one college. Source: articulations in `credential_reference_data.js`. This clears the "TBA" on the College Data Collection credentials line (`commons_front.js:4008-4010`).
- **Skills in my sidebar preview (CRE-3).** Tier A 146, B 232, C 79 (457 of 10,437). On today's main, 438 of those 457 still match by name. The preview uses industry ids (ITC####) from before the renumbering: 7,190 of its 7,487 industry ids now name a different credential and 222 no longer exist. **The preview needs a rebuild keyed on issuer plus name before it goes to the real site.** My miss: I keyed it on those ids. Owner: Credentials. Proposed date: Dec 18, 2026. It also lacks 393 CPL-face titles that were added or renamed since Dec 2.

---

## (2) What is still stuck (card says vs. data shows)

1. **"Issuer-published skills: 223 of 7,495"** (`commons_front.js:4398`; `priority_items.json` "7,272 credentials").
   - Data: 221 catalog rows carry skills. The builder counts every attach (`kb/_build_it_ai_credential_catalog.py:1040-1054`, stat at 1215). `kb/reference/industry_credential_skills.json` holds two rows each for CCNA (ids "CCNA" and "CCNA Certification", both code 200-301) and Certified Ethical Hacker (with and without "(CEH)"), and both pairs land on one catalog row (ITC0867, ITC1671). Third example: "Claude Certified Architect - Foundations" (ITC0091) is in the file but unverified, so its catalog row carries none.
   - Effect: card overstates by 2; the sidebar's "7,272" should read 7,274.
2. **"Collect: done" on the skills job** (`priority_items.json`, job `skills`; `commons_front.js:1883` has `pillar: "Curate"`). The same item's rule line says "this is collection work for issuer skills". Collect is "done" only because the job leads with Curate (`commons_front.js:3869-3870` marks every earlier pillar done). Data: 2.9% of industry and 0% of CPL-face credentials have issuer wording, and the nightly credential harvest has not run since Nov 15 (hunt row `hunt-credentials-watch-not-run-since-nov-15`, owner "The CPL queue", recheck Dec 16).
3. **"Stable id", "Credit status", "Issuing agency", "CIP and SOC", "Training locations": "not measured yet"** and the stage line "Each credential's credit-recommendation status: TBA" (`commons_front.js:4393`). All measurable, see (1). The stage line says the split "waits on a stable credential id". It does not: the split can be counted today from titles (1,576 / 60 / 1,494).
4. **"Every credential counted once"** (goal, Why line `:4384`, Finished when `:4385`). No line measures it, and it is false in two places: 4 same-issuer pairs and 219 same-name groups in the industry list; and about 220 industry rows (`map_status` "in MAP") are the same credential as a CPL-face one, so the two lists add to 10,625 but hold fewer credentials.
5. **Eight Credentials hunt rows are six days past their recheck date** (all `recheck_on: 2026-12-09`, found Dec 2, owner "Credentials area bot"): `hunt-credentials-links-unverified` (700), `-issuer-review` (456), `-bundles` (135), `-cer-dups` (83), `-issuer-missing` (68), `-recs-ghosts` (59), `-cdi-issuer` (8), `-x1-review` (8). No outcome recorded. That is mine to fix. New numbers are in (1); my proposed new dates are in (3).
6. **Link check never runs.** `kb/reference/credential_link_checks.json` has `"checks": 0` and `_checked_on: null`; no workflow runs `kb/_check_credential_links.py` (searched `.github/workflows`). The hunt row promises "recheck nightly via the link check". My Dec 2 count (134 broken, 700 unverified of 4,921) is the only measure and is 13 days old.
7. **Orphaned recommendation rows.** `chatbox_credential_recs`: 3,329 of 6,190 rows are on titles not in the current list (2,742 are also not in `chatbox_credentials`). The Dec 2 hunt row said 59. Same definition gives a much larger number now; I have not found why (369 differ only by case or punctuation). Owner: Credentials; recheck Dec 22.
8. **Person's name in public wording**: `commons_front.js:4375`, the Interconnect card, the CTID line ends "ask <a first name>". The integration list already uses a role ("the MAP team's lead for Credential Engine", `kb/status/cdc_integrations.json`, id `credential_registry`, status "proposed").
9. **Exhibit titles card duplicates four Credentials lines** (`commons_card_goals.json`, `exhibit.lines`: Skills on each credential; Training locations; Issuing agency; CIP and SOC sectors). Two cards, two owners, same unmeasured lines. Exhibits owns that card; I recommend it drops them.

---

## (a)(b)(c)(d) Added scope from COBIx

### (b) What the Curate "needs action" is, who owns it, and the chip text

- The item: "Industry credentials with no issuer-published skills", job `skills`, owner field "COBI", owner bot "Credentials", recheck Dec 21, `needs_sam.ruling: false`.
- The action is not a Curate decision. It is **collecting the issuer's own words about what a holder can do**, for 7,274 industry credentials and all 3,130 CPL-face credentials. Nobody has to rule on anything; Sam has nothing to decide on this job.
- Two real blockers sit under it: (i) the nightly credential harvest has not run since Nov 15 (owner The CPL queue, recheck Dec 16); (ii) wording I collected for the preview (about 438 credentials) is not loaded into `industry_credential_skills.json`, which needs a reviewed PR.
- Replace the chips. Change `commons_front.js:1883` to `pillar: "Collect"` and drop the Curate wording. Because the chips come from one rule (`:3869`), that gives:
  - **Collect: needs action**
  - **Curate: waits on Collect**
  - **Connect: waits on Collect**
- If the harvest is running again by the recheck, flip the item to `cobi: true` and the chip becomes "Collect: COBI is working on it". Today it is not running, so "needs action" is the true word.
- Owner line to show beside it: "Credentials bot; recheck Dec 21."

### (c) Failing nightly "Credential catalog sync (Sierra)", issue #4232

- #4232 is an **issue**, not a PR (PR lookup returns none). Opened Dec 5, 2026, 1:20 PM PT by the failure watcher; open, no assignee, no linked PR. Label `workflow-failure`. One comment per failed night.
- **Last success:** run 47429169843, Dec 4, 2026, 1:29 PM PT (21:29Z). **First failure:** run 47570444590, Dec 5, 1:18 PM PT. **Latest failure:** run 49522986096, Dec 15, 2:51 AM PT (10:51Z). That is 10 scheduled runs in a row (the earlier failures on Nov 13 and Nov 24 cleared the next night).
- **Failing step:** step 6, "Sync peer articulations" (`.github/workflows/credential-catalog-sync.yml:106-115`). Step 7 "Sync per-college course catalogue" is skipped. Steps 4 and 5 (credentials, credit recommendations) pass; `chatbox_credentials` and `chatbox_credential_recs` were refreshed Dec 15, 2:52 AM PT.
- **Log lines (identical on Dec 5 and Dec 15):**
  `ACCEPTANCE — ASME BPVC Section IX — FCAW Welder Qualification: 0 row(s)`
  `⚠ NO ROWS — the (unified_title, cid) join did not land.`
  `##[error]Process completed with exit code 1.`
- **Cause:** `kb/_build_peer_articulations.py:192` hard-codes the probe title "ASME BPVC Section IX — FCAW Welder Qualification". The credential rename apply on Dec 4, 7:18 PM PT (commit `6611823ff`, "Cred-Ref PR-5b/1") renamed it to "ASME BPVC Section IX Welder Qualification: FCAW". The probe finds 0 rows and exits 1. The build itself is healthy: I ran it in my clone, it built 9,372 rows (1,501 credentials, 82 colleges) and the new title has 5 rows (for example Bakersfield College WELD B74A, Santa Ana College WELD 244).
- **Effect:** `chatbox_peer_articulations` newest row is Nov 18 (9,863 rows); `chatbox_college_courses` newest is Sep 18. Sierra's "who else gave credit for this" answers are not refreshing. The sync also never prunes: chat tool rows for renamed titles pile up (660 stale credential rows today).
- **Proposed fix (for COBIx to hand to Fable; I do not push):** in `kb/_build_peer_articulations.py`, change `TITLE` to the new name now, and make the probe read a title from the rename map or accept "any credential with peer rows" so the next rename cannot break it. Add a test that fails if the probe title is not in `credential_reference_data.js`.
- **No one owns it:** issue unassigned, no fix PR. Proposed owner: Credentials bot (catalog and sync); fix by Fable via COBIx. Recheck: **Dec 17, 2026**.

Proposed card wording (computed by the nightly status build from the Actions API, never typed in): new line in "Scale":
> Catalog sync to the chat tools: failing since Dec 5, 1:18 PM PT (last full success Dec 4, 1:29 PM PT; 10 nights in a row). Credentials and credit recommendations still load; peer articulations and per-college courses do not. Owner: Credentials bot. Recheck: Dec 17.

### (d) Card numbers against the data

| Card number | Source | Today | Verdict |
|---|---|---|---|
| 3,130 credentials | `credential_reference_data.js` unified_titles; `commons.json` credential_list.of | 3,130 | Matches. It was 2,950 on Dec 2; 180 net new titles. |
| 4,228 articulation lines | sum of `n_articulation_lines`; `_stats.total_articulation_lines` | 4,228 | Matches. The same data is 2,995 college-and-credential pairs; "lines" is the right word, keep it. |
| 7,495 industry credentials | catalog `_stats.credentials` | 7,495 | Matches the file. Counted once? No: 4 same-issuer pairs and 219 same-name groups remain; about 220 overlap the CPL-face list. |
| 1,505 issuers | catalog `_stats.issuers` | 1,505 distinct strings; 1,499 after case and punctuation | Matches as spellings. Real issuers are fewer (209 spelling clusters on Dec 2). Say "issuer names". |
| 1,576 credentials with a college giving credit | titles with an articulation | 1,576 | Matches. |
| 223 with issuer skills | builder counter | 221 distinct rows | **Wrong by 2** (two duplicated rows in the skills file). |

Contradictions: (i) the goal says "every credential" but the two measured lines count different lists (3,130 CPL-face for credit, 7,495 industry for skills); (ii) "Collect: done" against 2.9% collected; (iii) the "Finished when" line promises "a stable id" while the card's own data has 1.0% stable industry ids and none for CPL-face; (iv) "100% means" holds "where possible" clauses, which cannot be 100; (v) the status stage line says the split waits on an id it does not need.

---

## (3) Exact wording changes

### Credentials card, `kb/reference/commons_card_goals.json` -> `cards.credentials`

Goal, current:
> Every credential counted once, with a stable id, a credit status (potential, has a credit recommendation, or articulated) and skills, and where possible training locations, issuing agency, and CIP and SOC sectors.

Goal, proposed (drops "where possible" and training locations; adds the missing "counted once" and issuer; skills stay):
> Every credential counted once, with a stable id, a named issuing agency, a credit status (potential, has a credit recommendation, or articulated), a CIP code and a SOC code, and the issuer's own words for what a holder can do.

Lines (current -> proposed). New metric keys go in `GOAL_METRICS` (`commons_front.js:4140-4180`); all values computed.

| Current line | Proposed line | Measure (current value) |
|---|---|---|
| (none) | **Duplicates left to resolve** | Industry same-issuer pairs (4) plus same-name groups under different issuer spellings (219); key = lowercase, punctuation stripped. Cross-list overlap (about 220) listed as a tail. |
| Credit at one or more colleges | keep | `credentials_with_credit`: 1,576 of 3,130 |
| Issuer-published skills: 223 of 7,495 industry credentials | **Issuer wording on a credential: industry 221 of 7,495; CPL-face 0 of 3,130** | distinct catalog rows with a `skills` block; CPL-face rows with sourced wording (0 in the repo; about 438 in the preview, not loaded) |
| Stable id: not measured yet | **Stable id (a Credential Engine CTID): industry 51 of 7,495; CPL-face 0 of 3,130** | `ctid` present / rows |
| Credit status (potential, or has a credit recommendation): not measured yet | **Credit status beyond potential: 1,636 of 3,130** (1,576 articulated, 60 recommendation only, 1,494 potential) | formula in (1) |
| Training locations: not measured yet | **drop** | no field in any file, not a CTDL required field. Reason: no source. Owner: Credentials. Recheck Jan 5, 2027 (re-add when the Credential Registry feed, `credential_registry`, is live). |
| Issuing agency: not measured yet | **Issuing agency named: CPL-face 3,009 of 3,130; industry 7,495 of 7,495** | non-blank `issuer`; tail: "1,591 are the general 'California Community Colleges'" |
| CIP and SOC sectors: not measured yet | split in two: **CIP code: industry 4,949 of 7,495; CPL-face 0 of 3,130** and **SOC code: 0 of 10,625** | `cip.code` present; no SOC field. Honest zero, not "not measured". |

Card text in `commons_front.js`:

- Line 4383 sub-line. Current: "A stable id and a credit status for each credential: not measured yet". Proposed: "Credit status beyond potential: 1,636 of 3,130 · stable id (CTID): 51 of 7,495 industry, 0 of 3,130 CPL-face" (computed).
- Line 4393 stage "Each credential's credit-recommendation status": current fig "TBA" and line "...not counted yet; the split waits on a stable credential id and a link from each credential to its exhibits." Proposed fig "1,636 of 3,130" and line "1,576 articulated, 60 with a statewide credit recommendation and no articulation yet, 1,494 potential. The recommendation count reads a snapshot of the chat-tool table and will move when that table is cleaned."
- Line 4398. Current: "Issuer-published skills on 223 of 7,495 industry credentials so far." Proposed: "Issuer wording on 221 of 7,495 industry credentials (2.9%) and 0 of 3,130 CPL-face credentials so far."
- Line 4384 (Why): current "one list, counted once per credential under one name and issuer". Keep once duplicates are measured, but add: "Two lists today, with about 220 credentials on both."
- Line 4386 (Scale): add the sync-status sentence from (c). Say "1,505 issuer names" in place of "1,505 issuers".
- Line 4375. Current: "Credential Engine ID (CTID) for credentials and credit recommendations · ask <first name>". Proposed: "Credential Engine ID (CTID) for credentials and credit recommendations · 51 of 7,495 industry and 0 of 3,130 CPL-face carry one; owner: Credentials bot, with the MAP team's lead for Credential Engine; recheck Jan 5, 2027".
- Lines 4008-4010 (College Data Collection, "Credentials at every college"). Current: fig "TBA"; "Credentials (issuer, skills): TBA, since the College Data Collection file holds no credential count by college. ETA: TBA." Proposed fig "86 of 118"; "Credentials giving credit, by college: 86 of 118 colleges and campuses have at least one (2,995 college-and-credential pairs, most at one college 260, median 16 per college). Issuer and skills by college: not a count anyone needs yet; dropped." Source `credential_reference_data.js` articulations. (This is the Collect side; flag to the owner of that card.)

### Chips and sidebar item (`commons_front.js:1881-1886`, `priority_items.json` job `skills`)

- Chips. Current: "Collect: done · Curate: needs action · Connect: waits on Curate". Proposed: "Collect: needs action · Curate: waits on Collect · Connect: waits on Collect" (change `pillar: "Curate"` to `pillar: "Collect"`).
- Name. Current: "Industry credentials with no issuer-published skills". Proposed: "Credentials with no issuer wording on what a holder can do".
- Metric. Current: "7,272 credentials" (`counted`: "223 of 7,495 with skills"). Proposed: "7,274 industry credentials and all 3,130 CPL-face credentials" (`counted`: "221 of 7,495 industry rows carry skills; the skills file holds 223 verified rows, with two credentials entered twice"). Fix the count in `kb/_build_it_ai_credential_catalog.py:1054` to count distinct rows.
- Holds. Current: "Last in your Nov 20 curation order." Proposed: "Collection work, nothing waits on a ruling. The nightly credential harvest has not run since Nov 15 (recheck Dec 16)."
- Owner. Current: "COBI". Proposed: "Credentials bot". Recheck Dec 21 stays.

### Exhibit titles card (Exhibits' call; recommend)

Drop the four lines "Skills on each credential", "Training locations", "Issuing agency", "CIP and SOC sectors" and the matching words in its goal. They live on the Credentials card.

### My overdue hunt rows (`kb/status/collect_hunts.json`): new numbers and dates

| Row | Dec 2 figure | Today | New recheck | Note |
|---|---|---|---|---|
| `hunt-credentials-links-unverified` | 700 unverified | not re-run: no job runs the check | Dec 22 | Needs a scheduled workflow (decision 3 below). |
| `-issuer-review` | 456 rows | 215 groups listed; 219 by my rule | Dec 22 | |
| `-bundles` | 135 identities | 130 of the 173 Dec 2 rows still present by title; rules need re-running | Dec 22 | |
| `-cer-dups` | 40 groups | 4 groups intact; 13 groups under one rule today | Dec 22 | |
| `-issuer-missing` | 68 | 168 (121 blank, 47 "Local High School") | Dec 22 | |
| `-recs-ghosts` | 59 | 3,329 of 6,190 not on a current title | Dec 22 | cause not found |
| `-cdi-issuer`, `-x1-review` | 8 and 8 | not re-measured | Dec 22 | |

---

## (4) Decisions only Sam can make

1. Should "Training locations" leave the Credentials card's "100% means" until the Credential Registry feed is live? (yes or no)
2. Should the card's goal count two lists (3,130 CPL-face credentials and 7,495 industry credentials, about 220 on both) until they are merged into one list? (yes or no)
3. Should a nightly link-check job be added so broken issuer links are measured and flagged on the public page? (yes or no)
4. Should the skills sidebar preview wait until I rebuild it on issuer-plus-name keys (Dec 18) before it goes to the site team? (yes or no)

Everything else above is a wording or data fix with no policy choice in it. COBIx batches it; no one else needs to rule.

## Limits

- Duplicate and bundle counts are text rules; a person should read each pair before a merge.
- Credit-recommendation split reads a Supabase snapshot (Oct 1); the repo has no per-credential recommendation file.
- CIP and SOC measures are field presence, not correctness; every industry CIP code is a COBI rule guess.
- I did not re-run the link check or the CTID match against today's titles. The Dec 2 file has 590 high-confidence CTID candidates (487 exact name and issuer, 103 exact name with issuer unknown). Three CTIDs I opened return 200 and "ceterms:Certification" at credentialengineregistry.org (for example ce-4ef1a49a-5fdf-473d-94c8-3ab201ad817a, ce-c80218cf-b7c2-4d9d-9454-b16de91a3ab6, ce-eced2f11-72c9-441b-9724-efb3277d9a3e).
- Live examples were checked against the live site files (sha256 match to main). Rendering of the chips was not checked in a browser; I read the code that draws them.
