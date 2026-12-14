# Held exhibit titles: root cause (Dec 14, 2026, read-only analysis)

Source: live kb/exhibits_review.json written 2026-12-14T01:08:23Z (4:08 PM PT Dec 13); procedures run 2026-12-13T23:13:27Z (3:13 PM PT). Code line refs are to the local copy in /workspace/commons-bots/exhibits/_tracker/kb/ (files dated Dec 12); the live nightly may have changed since.

## The count
- Live held list: 103 titles (88 "Proposed", 9 "Two issuers", 6 "Wording check"; 0 "Conflict with the reference").
- Saved since: I read kb_curation (field unified_title_assignment, key _UNCLASSIFIED::<raw>, 3 chunks of 40, 40 and 23 titles, Range-paged with the page's public key, GET only): 0 of the 103 have a saved title, so 103 - 0 = 103. It reproduces exactly.
- By why-held: 88 "the classifier is unsure" (confidence 0.50 to 0.84; 7 at 0.50, 1 at 0.65, 8 at 0.70, 4 at 0.72, 1 at 0.74, 17 at 0.75, 8 at 0.78, 23 at 0.80, 16 at 0.82, 3 at 0.84), 9 "a merge would join two issuers", 4 "a course code left in", 1 "dangling word", 1 "method word left in".
- 67 of the 103 are one college (Los Angeles Trade Technical College); 12 are Mission College; the rest are 1 to 5 each.

## What I found: the classifier is mostly right, the gates are too blunt
Of my 103 calls, 50 equal the title already shown once case, "&" and Roman numerals are ignored, 31 are letter-for-letter the shown title, and 53 differ in wording. Of the 88 held for low classifier confidence, 39 already had the right title. So the hold was for a cheap, mechanical reason in most cases, not a real doubt.

## Root causes (ranked by rows affected)

### RC1. A flat confidence floor holds a local course's own name (about 63 rows)
- kb/_cer_procedures.py:98 `SURE = 0.85`; the hold is at :1003-1004 (`elif prop["confidence"] < SURE: reason = "the classifier is unsure (...)"`).
- Single-course "Credit by Exam - <course name>" titles are not a judgment; the answer is the course's own name. But kb/unclassified_suggestions.json carries `"suggestions": {}` (count 0) today, and the identity rule reads only `suggestions` (identity_proposal, :256-275), so it cannot settle them. The rule only hints the classifier, and the classifier's 0.5 to 0.84 decides.
- The builder's `aligned` list does hold the course for 76 of the 103 (40 college's own title, 32 M-ID, 3 C-ID, 1 CCN), but only as a display (kb/_build_exhibits_review.py:166-185).
- 63 of 103 calls are the stripped raw title, the course title or the credit-line text after tidying, and 55 of the 81 "Credit by Exam" titles are covered this way.

### RC2. The two-issuer guard fires on a pattern Rule 4 already allows (11 rows)
- kb/_cer_procedures.py:338-347 (issuer_conflicts), applied at :935 and :997.
- It holds a "Local High School" or CCC local-course proposal that lands on a live title whose issuers do not include the proposer. 11 rows are in this state: 9 flagged "Two issuers" (rows 18, 82, 83, 84, 87, 88, 89, 92, 93) plus 16 and 46, which sit behind the confidence hold.
- credentials.json already carries the multi-issuer outcome as a design: notes read "Additional issuing agency from the CER triage assignment ... same credential, multiple certifying bodies (Rule 4)" (live "Blueprint Reading 1" has CCC + CTCNC; "Introduction to Engineering" has CCC + 3 high schools).

### RC3. The review builder shows Sam the course title untidied (22 all-caps, 16 Roman numeral, 14 dash or "&" titles)
- kb/_build_exhibits_review.py:180-185 (proposal_of) returns `aligned["title"]` verbatim as the proposed title. The quality gate (_cer_procedures.py residue(), :187-218, called at :1001) only ever sees the classifier's own title, never the one swapped in. So Sam is shown "ADVANCED PROGRAMMABLE CONTROLLERS", "Construction I", "Street Maintenance Vii", which break his own rules (title case, Arabic level numerals, colon not dash, level word last).
- Precedent proves the tidy form is settled: LATTC's Street Maintenance 1-3, Plumbing Code 2-3 and Welding Related Technical Instruction 3-4 were all auto-settled to Arabic numerals.

### RC4. Wrong-course proposals pass the word-overlap check (8 rows I overrode: 22, 23, 27, 34, 44, 56, 60, 74)
- kb/_cer_procedures.py:245-253 (shares_words) returns True when the local title has fewer than 2 distinctive words (`if len(mine) < 2 ... return True`): "Construction Ia" gets "Construction Equipment Operator IA" (M-ID CARP M1072).
- The statewide "in use" lookup (kb/title_in_use.py in_use/related, :200-280) matched 3 unrelated welding titles (Directed Study - Welding Gas and Electric, Flux Cored Arc Welding, WELDING-GAS AND ELECTRIC IA) to "Introduction to Gas Tungsten Arc Welding". Flux cored is a different process; I did not trace the exact overlap test.
- M-ID titles are excluded from the identity rule on purpose (IDENTITY_KINDS = ccn, cid, course, :104, "M-ID once stable"), yet 32 held rows have only an M-ID alignment, and the builder still shows the M-ID title where it wins.

### RC5. The course-code gate misses codes whose number has a letter prefix (5 rows: 5 to 9)
- _CODE_LEFT at kb/_cer_procedures.py:~183 is `\b[A-Z]{2,8}(?:\s[A-Z]{2,4})?[\s-]?\d{1,4}[A-Z]{0,2}\b`. It does not match "COSM G021N" or "CJ G064N" (the number starts with G), so the classifier's "Cosmetology (COSM G021N)" and "Criminal Justice (CJ G064N)" passed the code gate and were held only on confidence (0.50). I confirmed the regex returns False on both and True on "ENGR 50" and "ABT 131".
- The classifier also uses the certification form "Title (CODE)" for a college's own course code. That form is Sam's rule for certifications only.

### RC6. Certifications with no official name on file (5 rows: 4, 80, 95, 98, 103)
- builder's needs_official_name flag (settle(), _build_exhibits_review.py:265+). I checked sources: CDI (row 4), FINRA/NASAA (80) and CA-NV AWWA AWTO (103) confirm names; Hyundai (95) and Kia (98) I could not confirm from a first-party page.

## Proposed fixes (for COBIx to route to Sky; nothing is applied)

F1 (RC1). In kb/_cer_procedures.py add a rule procedure "course-exam-title" ahead of the classifier. For a raw that matches `^(HS )?Credit by Exam\s*[-:]\s*(.+)$`, `Credit by Exam--\s*<code>`, or `Industry Training Evidence for <code>`, take the aligned course of any kind (ccn, cid, mid, course) and settle when the tidied remainder equals the tidied course title or credit-line text (case, "&"/"and", punctuation, Roman to Arabic ignored; "Advance(d)/Beginning/Intermediate" moved last). Output `restyle_title(_title_case(course title))`, issuer CCC (or the school under the existing school rule), confidence 1.0. Skip the SURE floor for a title that equals the course's own name. Expected effect on today's list: about 55 rows settle.

F2 (RC2). In issuer_conflicts, skip the hold when the proposal's issuer is California Community Colleges or a school (HS_ROP match / Local High School) and the live title already has a CCC or school issuer record, or when the live title came from a Rule 4 additional-issuer assignment; write the new issuer as an "additional issuing agency" the way the CER triage does. Keep the hold when two real certifying bodies differ (CompTIA vs another vendor). Expected effect: 11 rows.

F3 (RC3). In kb/_build_exhibits_review.py proposal_of (:180), pass the aligned course title through the same tidy step (title case when over 85 percent capitals, level numerals to Arabic, "&" to "and", dash to colon, level word last) and then through residue(). If residue still fails, fall back to the classifier's title.

F4 (RC4). In shares_words, replace `if len(mine) < 2 ... return True` with a check on the stripped raw: when the raw has 0 or 1 distinctive words, require the identity title to contain the raw's remaining word and add no more than 1 new distinctive word. In title_in_use.in_use, require at least half the words of the proposed title to appear in the matched in-use title. Treat an M-ID title as a hint, never the shown title, when it shares fewer than half the course title's distinctive words (rows 22, 23, 44, 56, 60).

F5 (RC5). Extend _CODE_LEFT with an optional letter prefix on the number: `[\s-]?[A-Z]?\d{1,4}[A-Z]{0,2}`, and make the classifier's "Title (CODE)" cert form conditional on the exhibit being an industry certification (cert_naming), not a local course code.

F6 (RC6). Add Hyundai Motor America's and Kia America's official certification names to the credential watch catalog (kb/it_ai_credential_catalog.json) so needs_official_name stops firing; until then Sam rules on 95 and 98.

## Why this will not hold them again
After F1 to F3 the LATTC "Credit by Exam" family (67 rows) and Mission College's HS family (12 rows) settle on their own, and only real judgment calls (13 rows today, 8 decisions) reach Sam.
