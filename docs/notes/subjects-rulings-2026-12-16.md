---
title: "Subjects rulings of 2026-12-16: D1, D2 and S1-S16 (the Commons)"
created: 2026-12-17
tags: [subjects, common-subjects-reference, commons]
kb-status: internal
source: "the program lead's Commons rulings of 2026-12-16, relayed to Grok Build; filed by kb/_file_subjects_dec16_rulings.py"
---

# Subjects rulings of 2026-12-16

Approved as recommended. Local subject codes never change; each ruling sets a title, a common subject, or both.

## D1: file the peer-agreed codes

File a common subject statewide for every code no person has filed where the peer vote and the recommender agree; hold
every disagreement. Recomputed on main of 2026-12-17 from `kb/status/statewide_subject_codes.json`: 126 unfiled codes
have peers that agree (3 or more votes, 75% or more on one common code). The recommender agrees on 59 and reads
another code on 67. One of the 59, NDT, fails the record check (its courses are neurodiagnostic, read as Dental
Technology) and is held for a person. **58 codes are filed** (788 courses) as statewide filings (`_SUBJ_DISC::<CODE>`);
**68 are held**. The frozen list, one row per code with its verdict: `kb/reference/subjects_d1_peer_votes_2026-12-16.csv`.

## D2: the shell titles stay held

All 1,337 shell-title courses stay held, released by no decision. They are college- and trade-specific
apprenticeship courses, as Santiago Canyon's AME 021 "Period 1". `kb/_pile_mint_dryrun.py` gives a shell title no
decision; `tests/subjects_dec16_rulings_test.py` applies every row this filing writes and checks the count and that
course stay held.

## S1-S16: the 16 Subject titles to check

| Ruling | College and code | Title | Common subject | Filing |
|---|---|---|---|---|
| S1 | Los Angeles City College E.S.L. | English as a Second Language | ESOL | new save |
| S2 | Los Angeles Mission College BIOL | Anatomy | BIOL | new save, names BIOL alone (BIOL folds onto BIOLOGY, printed Biology) |
| S3 | Los Angeles Southwest College ENG | Science, Engineering and Technology | ENGR | new save |
| S4 | LATTC DEISLTK | Diesel and Related Technology | DIES | live since Dec 3; folds onto DIESLTK |
| S5 | LATTC DIESEL | Diesel and Related Technology | DIES | live since Dec 3; folds onto DIESLTK |
| S6 | LATTC HLTHHOC | Health Occupations | HTEC | live since Dec 3; folds onto HLTHOCC |
| S7 | West Los Angeles College AVIATEK | Aviation Technology | AVIA | new save |
| S8 | West Los Angeles College THEATER | Theater | THTR | new save |
| S9 | Allan Hancock College GEOGR | Geography | GEOG | title added to the Dec 3 save |
| S10 | Allan Hancock College HUMAN | Human Services | COUN | title added to the Dec 3 save |
| S11 | College of Marin H ED | Health Education | ATTR | title added to the Dec 3 save |
| S12 | Cypress College AC/R | Air Conditioning and Refrigeration | HVAC | new save |
| S13 | Cypress College ACR | Automotive Collision Repair | AUTB | new save |
| S14 | Glendale Community College AD ST | Addiction Studies | COUN | live since Dec 3; folds onto ADST |
| S15 | Glendale Community College CS/IS | Computer Science and Information Systems | ITIS | new save, names CS/IS alone |
| S16 | Glendale Community College POL S | Political Science | POLS | new save, names POL S alone |

Why S4-S6, S10 and S14 still showed: a save on a code that folds onto another code carried to that code, and the
folded-from row kept no decision (Hancock HUMAN read HUMA). The Subjects build now shows each folded-from row its own
save (`folded_for` in `kb/subject_decisions.py`). A save can also set `"carry": false` to name its own code's row only,
so S2's "Anatomy" never retitles BIOLOGY.

The writes, one migration under the cohort `subjects-dec16@bot`, apply from main after merge:
`kb/migrations/2026-12-17_subjects_dec16_rulings.sql` (receipt and rollback beside it).
