# MID re-clustering, Step 1: outcomes and objectives against the M-IDs (2027-01-01)

Issue #2962, COBIx's operational brief of 2026-11-12, Sam's go relayed by COBIx ("yes, let's roll!", cpl_memory sam-mid-reclustering-step-1-go-2026-11-12). A no-write comparison: nothing here changes an M-ID, a table or a generated file. Built by `kb/_mid_outcomes_compare.py`; every M-ID's result is in the JSON beside this file.

Source of the outcomes text: the live `course_outcomes` table (source: live; PostgREST with the anon key, read-only, 186073 rows after the newest read per course, the exact count matched). Membership: `unified_courses_members.js` (generated 2027-01-01 08:14), descriptions `unified_courses_member_desc.js`, titles `unified_courses_index.js`, exhibit reach `unified_courses_aligned.js` and `kb/exhibits_review.json`, districts `kb/college_identity/2026-11-10/crosswalk.json`, subjects `kb/reference/subject_discipline_map.json`.

This report replaces the first run of this date (#3165, `41eeb44a`). COBIx read it and gave four findings (#2962, comment 6829696579), taken as given: the district guard now covers splits and merges, every case carries its exhibit reach, the cases for Sam are chosen by that reach, and a structural check reads subject codes. The first run's six cases stay below as examples, re-rated.

## Inventory

Course outcomes live in one table, `course_outcomes` on Supabase, and every row in it is loaded from a read committed under `kb/course_outcomes/<host>/` (the load receipts in `kb/receipts/course_outcomes_*.json` add up to the same rows, an older Orange Coast read aside). No program learning outcomes (PLOs) have been harvested: the table holds two kinds, `slo` and `objective`. Descriptions come from COCI through `unified_courses_member_desc.js` for every M-ID member.

| Source | Rows | Courses | Colleges |
|---|---|---|---|
| SLOs | 97550 | 95629 | 116 |
| Course objectives | 88523 | 86572 | 116 |
| PLOs | 0 | 0 | 0 |
| Descriptions (COCI) | one per member | 114498 members in the M-IDs read here | statewide |

Of 99574 courses with outcomes text, 89994 match a member of an M-ID (college and code). 33147 M-IDs hold at least one member with text; 9833 hold two or more (the scope of this pass), and 4713 of those are same-college suites, two or more members from one college. That is 19.9% of the 49448 M-IDs.

## Method

Each course's outcome and objective statements become word stems, with the lead-ins and generic verbs removed and each stem weighted by how rare it is across all harvested courses; two courses agree when the cosine of their weighted stems reaches 0.30. Inside an M-ID the agreeing courses form groups, and more than one group is a proposed split only when the descriptions or the titles also disagree.

Thresholds: agree at 0.30; strong confirmation at a mean of 0.50 with a second signal; merge candidate at 0.55 across two M-IDs of one Common SUBJ; descriptions agree at 0.30; titles agree at a stem overlap of 0.50, and a strong merge of two titles that each name something the other lacks needs descriptions at 0.50. A course with fewer than 12 stems after stripping is thin and treated as having no text; 13280 statements printed word for word by 4 or more courses were dropped as outline boilerplate.

Where the data is strong, the method agrees with the M-IDs: 338645 pairs of same-titled courses at two colleges inside one M-ID score a median of 0.301, and 50% of them reach the agree line. 2285 sampled pairs of differently titled courses in different M-IDs of one Common SUBJ score a median of 0.052, and 1% of them reach it (95th percentile 0.224).

Confidence uses Sam's three match levels (Open Asks Sheet 181, 2026-11-11): strong, partial and limited. A split the outcomes alone propose is limited, a flag for a person, since an SLO never overrides on its own. A member with no text joins no group and is never the reason for a split. TOP and units are shown and read by nothing.

Blind spots. Word overlap misses a paraphrase: two colleges can teach the same course in different words and read as a weak pair, which is why a split needs a second signal. Shared vocabulary can join different levels of one subject (Spanish 1 and Spanish 2 use the same words), so a confirmation does not prove a level is right. Thin outlines (one or two statements) are set aside, not judged. Objectives exist for four colleges only, so most courses are read on SLOs alone.

One district is one voice. District outlines printed once for several colleges (RCCD, SDCCD, LACCD) agree by construction, so a pair of colleges inside one district counts as one voice everywhere: it never makes a confirmation strong or partial, a merge pair inside one district is limited, and a split is strong only when a group holds outlines from two or more districts. The district is the committed college identity crosswalk's (`kb/_college_identity_latest.py`); a college it does not name is its own voice. The calibration above counts only same-titled pairs from two districts.

## Counts by class and confidence (the 9833 M-IDs in scope)

| Class | Strong | Partial | Limited | All | First run (no district guard) |
|---|---|---|---|---|---|
| Confirmed | 389 | 1275 | 2093 | 3757 | 557 (221 strong) |
| Split | 28 | 2180 | 2308 | 4516 | 760 (19 strong) |
| Merge candidate | 265 | 1156 | 0 | 1421 | 221 (63 strong) |
| Not enough text | 0 | 0 | 0 | 139 | 319 |

What moved, and why: the district guard. A confirmation or a merge that rested on one district's shared outline is one voice now, so strong confirmations and merge candidates fall the most; an M-ID that had been a merge candidate only through such a pair returns to its own class. The guard changes a split's level, never whether its groups disagree, so the split count is unchanged; its strong splits fall where every group sat inside one district. A second correction moves the merges too: the first run read a title's level word alone, so *Elementary Spanish II* and *Spanish: Beginning I* read as one level and could pair; the level reader now reads the word and the numeral, and a lecture never pairs with its laboratory.

A Merge candidate here is an M-ID whose outcomes otherwise confirm it and whose courses also agree, at partial or strong, with a course in another M-ID of the same Common SUBJ. A Not enough text M-ID in scope holds two members with outcomes text, one or both too thin to judge.

Outliers. 20135 single-member M-IDs carry outcomes text; the outcomes place 1383 of them beside a course in another M-ID of the same Common SUBJ at partial or strong, and leave 18752 alone.

## AGAB M1002, Agricultural Ambassadors

AGAB M1002 resolves to itself through `kb/alias_chain.py` (the maps applied after its era, 2026-11-08's anchor re-key the last). Its title in the index is *Agricultural Ambassadors - Public Relations*. Its 3 members, from Merced College: AGAB 31A Agricultural Ambassadors - Introduction, Merced College; AGAB 31C Agricultural Ambassadors - Public Relations, Merced College; AGAB 31B Agricultural Ambassadors - Recruitment, Merced College. Units 2, TOP 0112.00.

Class: Confirmed. the members that agree sit in one district (or print one shared outline), so the agreement is one voice.

## Cases for Sam, by exhibit reach

Sam's rule of 2026-11-12, relayed by COBIx (6829696579 point 2): order a batch by student blast radius, how many students or members of the public a correct call would help. The cases below come from the strong and partial splits and merges, ordered by exhibit reach first and strength second. Reach is the credit-by-exam credentials whose title comes from the M-ID, since a split or a rename retitles them; certifications keep their official names (Sam, 2026-11-12) and are shown, never counted (the two columns agreed on #3111, 6827702046). Of the 9833 M-IDs in scope, 307 carry credit-by-exam reach and 375 carry certifications; 26 strong or partial splits and 686 strong or partial merge pairs reach any credit-by-exam credential.

Potential-CPL blast radius. The repo holds no committed per-M-ID measure of the students or members of the public a call would reach: `prototype/ccr_cpl.json` and `unified_courses_aligned.js` count credentials and colleges, structural counts only, and students per title (`exhibit_title_students`) are a reviewer-only read in Supabase. So this report shows no such column and orders by credit-by-exam reach, the nearest committed measure; the earning colleges behind each credential are shown beside it.

| # | Case | Level | Credit-by-exam credentials | Earning colleges | Certifications (not counted) |
|---|---|---|---|---|---|
| 1 | COMP 122 and COMP M1054 merge | strong | 4 | 5 | 0 |
| 2 | MATH 240 and MATH 250 merge | partial | 4 | 5 | 0 |
| 3 | MUS 110 and MUS 170 merge | partial | 4 | 4 | 0 |
| 4 | HOSP 100 and HOSP 120 merge | partial | 3 | 4 | 0 |
| 5 | REAL M1022 and REAL M1040 merge | partial | 2 | 9 | 5 |
| 6 | FIRE 140 X and FIRE M1268 merge | strong | 2 | 6 | 15 |

### 1. COMP 122 and COMP M1054: proposed merge (strong)

COMP 122, *Programming Concepts and Methodology I* (178 members) and COMP M1054, *Introduction to Computer Science* (17 members), one Common SUBJ. The closest pair across two districts: CSCI 110 Introduction to Computer Science I (C++), Crafton Hills College and CSCIC 252 Introduction to Computer Science, Cerro Coso Community College, outcomes 0.61, descriptions 0.38, titles 1.00; 5 course pairs reach the merge line.

- Crafton Hills College (CSCI 110 Introduction to Computer Science I (C++)): "Analyze and explain the behavior of C++ programs involving fundamental programming constructs."
- Crafton Hills College (CSCI 110 Introduction to Computer Science I (C++)): "Distinguish between structured programming and object-oriented programming."
- Crafton Hills College (CSCI 110 Introduction to Computer Science I (C++)): "Design, implement, test, and debug C++ programs using fundamental programming constructs: basic computation, simple I/O, standard conditional and iterative control structures, and functions."
- Cerro Coso Community College (CSCIC 252 Introduction to Computer Science): "Design, implement, test, and debug a program using fundamental programming and fundamental data structures including basic computation, simple I/O, conditional and iterative structures, and functions."
- Cerro Coso Community College (CSCIC 252 Introduction to Computer Science): "Choose professional behavior in response to ethical issues inherent in computing."
- Cerro Coso Community College (CSCIC 252 Introduction to Computer Science): "Differentiate between object oriented, structured, and functional programming methodologies using the history of programming languages."

Student test: someone who completed CSCI 110 Introduction to Computer Science I (C++), Crafton Hills College would be repeating much of CSCIC 252 Introduction to Computer Science, Cerro Coso Community College; the two outlines name the same outcomes in close to the same words.

Exhibit reach: COMP 122: 3 credit-by-exam credentials titled from it (3 earning colleges), *C++ Programming*; *Programming Concepts and Methodology (C++)*; *Programming Concepts and Methodology 1*; 0 certifications, not counted, since a certification keeps its official name. COMP M1054: 1 credit-by-exam credential titled from it (2 earning colleges), *Introduction to Computer Science*; 0 certifications, not counted, since a certification keeps its official name.

### 2. MATH 240 and MATH 250: proposed merge (partial)

MATH 240, *Ordinary Differential Equations* (106 members) and MATH 250, *Introduction to Linear Algebra* (100 members), one Common SUBJ. The closest pair across two districts: MATH 17 Differential Equations and Linear Algebra, Fresno City College and MATH 3 Linear Algebra, Woodland Community College, outcomes 0.71, descriptions 0.15, titles 0.50; 35 course pairs reach the merge line.

- Fresno City College (MATH 17 Differential Equations and Linear Algebra): "2. Verify solutions of differential equations."
- Fresno City College (MATH 17 Differential Equations and Linear Algebra): "3. Identify the type of a given differential equation and select and apply the appropriate analytical technique for finding the solution of first order and selected higher order ordinary differential equations."
- Fresno City College (MATH 17 Differential Equations and Linear Algebra): "4. Apply the existence and uniqueness theorems for ordinary differential equations."
- Woodland Community College (MATH 3 Linear Algebra): "Lecture - Prove basic results in linear algebra using appropriate proof-writing techniques such as linear independence of vectors; properties of subspaces; linearity, injectivity and surjectivity of functions; and properties of eigenvectors and eigenvalues."
- Woodland Community College (MATH 3 Linear Algebra): "Lecture - Use bases and orthonormal bases to solve problems in linear algebra."
- Woodland Community College (MATH 3 Linear Algebra): "Lecture - Find solutions of systems of equations using various methods appropriate to lower division linear algebra."

Student test: someone who completed MATH 17 Differential Equations and Linear Algebra, Fresno City College would be repeating much of MATH 3 Linear Algebra, Woodland Community College; the two outlines name the same outcomes in close to the same words.

Exhibit reach: MATH 240: 2 credit-by-exam credentials titled from it (2 earning colleges), *Introduction to Differential Equations and Linear Algebra*; *Ordinary Differential Equations*; 0 certifications, not counted, since a certification keeps its official name. MATH 250: 2 credit-by-exam credentials titled from it (3 earning colleges), *Linear Algebra*; *Introduction to Differential Equations and Linear Algebra*; 0 certifications, not counted, since a certification keeps its official name.

### 3. MUS 110 and MUS 170: proposed merge (partial)

MUS 110, *Music Fundamentals* (80 members) and MUS 170, *Piano I* (95 members), one Common SUBJ. The closest pair across two districts: MUS 3 Music Fundamentals, Reedley College and MUSI 135 Class Piano I, Napa Valley College, outcomes 0.60, descriptions 0.45, titles 0.00; 6 course pairs reach the merge line.

- Reedley College (MUS 3 Music Fundamentals): "Read and write rhythms, using correct music notation. Perform simple rhythmic exercises independently."
- Reedley College (MUS 3 Music Fundamentals): "Learn the piano keyboard, identifying both white and black keys by name"
- Reedley College (MUS 3 Music Fundamentals): "Read and write musical notes, using both the treble and bass clefs, including ledger lines above, below, and between the staves."
- Napa Valley College (MUSI 135 Class Piano I): "Identify all keys on a piano keyboard."
- Napa Valley College (MUSI 135 Class Piano I): "Identify all notes of the grand staff and know their locations on the keyboard."
- Napa Valley College (MUSI 135 Class Piano I): "Perform major scales: C, G, F, D, A, E and B, both hands, one octave, ascending and descending."

Student test: the two outlines name the same outcomes in close to the same words, so someone who completed MUS 3 Music Fundamentals, Reedley College may be repeating much of MUSI 135 Class Piano I, Napa Valley College. The two titles each name something the other lacks (*Music Fundamentals*, *Class Piano I*), so before a merge a person checks whether a student takes both, as two required courses or two steps of one sequence; word overlap cannot tell.

Exhibit reach: MUS 110: 1 credit-by-exam credential titled from it (1 earning college), *Music Fundamentals*; 0 certifications, not counted, since a certification keeps its official name. MUS 170: 3 credit-by-exam credentials titled from it (3 earning colleges), *Music Keyboards 1*; *Office Keyboarding 1*; *Piano Beginning*; 0 certifications, not counted, since a certification keeps its official name.

### 4. HOSP 100 and HOSP 120: proposed merge (partial)

HOSP 100, *Introduction to Hospitality Management* (58 members) and HOSP 120, *Hospitality Cost Control* (33 members), one Common SUBJ. The closest pair across two districts: HSP 100 Introduction to Hospitality Management, Lake Tahoe Community College and HOSP 120 Hospitality Cost Control, San Bernardino Valley College, outcomes 0.55, descriptions 0.31, titles 0.20; 7 course pairs reach the merge line.

- Lake Tahoe Community College (HSP 100 Introduction to Hospitality Management): "Become acquainted with the social, economic, and environmental context within which the hospitality industry operates."
- Lake Tahoe Community College (HSP 100 Introduction to Hospitality Management): "Understand the structure, nature, and operating characteristics of the different sectors of the hospitality industry: food service lodging and tourism."
- Lake Tahoe Community College (HSP 100 Introduction to Hospitality Management): "Identify the roles of managers in the hospitality industry and identify their principle responsibilities."
- San Bernardino Valley College (HOSP 120 Hospitality Cost Control): "Outline informed business decisions within a hospitality organization."
- San Bernardino Valley College (HOSP 120 Hospitality Cost Control): "Explain the emphasis needed and the controls systems applicable in purchasing, ordering, receiving, storing, production, and sales of food and beverage, as well as staffing in these areas."
- San Bernardino Valley College (HOSP 120 Hospitality Cost Control): "Explain revenue control and how to maintain revenue streams throughout the operation."

Student test: the two outlines name the same outcomes in close to the same words, so someone who completed HSP 100 Introduction to Hospitality Management, Lake Tahoe Community College may be repeating much of HOSP 120 Hospitality Cost Control, San Bernardino Valley College. The two titles each name something the other lacks (*Introduction to Hospitality Management*, *Hospitality Cost Control*), so before a merge a person checks whether a student takes both, as two required courses or two steps of one sequence; word overlap cannot tell.

Exhibit reach: HOSP 100: 2 credit-by-exam credentials titled from it (2 earning colleges), *Introduction to Hospitality*; *Introduction to Hospitality Management*; 0 certifications, not counted, since a certification keeps its official name; 1 more credit-by-exam credential reaches it under another title, not counted (*Generic Credit by Exam: Saddleback College*). HOSP 120: 1 credit-by-exam credential titled from it (2 earning colleges), *Hospitality Cost Control*; 0 certifications, not counted, since a certification keeps its official name.

### 5. REAL M1022 and REAL M1040: proposed merge (partial)

REAL M1022, *Real Estate Economics* (42 members) and REAL M1040, *Real Estate Principles* (70 members), one Common SUBJ. The closest pair across two districts: REAL 222 Real Estate Economics, Citrus College and RLES 380 Real Estate Principles, Modesto Junior College, outcomes 0.61, descriptions 0.27, titles 0.50; 9 course pairs reach the merge line.

- Citrus College (REAL 222 Real Estate Economics): "Understand the basic concepts of real estate economics and financing of real estate"
- Citrus College (REAL 222 Real Estate Economics): "Ability to use a series of tools and concepts of real estate economics"
- Citrus College (REAL 222 Real Estate Economics): "Understand the impact that national, regional and community trends have on real estate values"
- Modesto Junior College (RLES 380 Real Estate Principles): "Identify and define real estate terminology utilized in industry."
- Modesto Junior College (RLES 380 Real Estate Principles): "Explain laws and procedures that apply to the sale of California residential real estate."
- Modesto Junior College (RLES 380 Real Estate Principles): "Identify and assess ethical issues related to the real estate environment."

Student test: the two outlines name the same outcomes in close to the same words, so someone who completed REAL 222 Real Estate Economics, Citrus College may be repeating much of RLES 380 Real Estate Principles, Modesto Junior College. The two titles each name something the other lacks (*Real Estate Economics*, *Real Estate Principles*), so before a merge a person checks whether a student takes both, as two required courses or two steps of one sequence; word overlap cannot tell.

Exhibit reach: REAL M1022: 1 credit-by-exam credential titled from it (4 earning colleges), *Real Estate Economics*; 0 certifications, not counted, since a certification keeps its official name. REAL M1040: 1 credit-by-exam credential titled from it (5 earning colleges), *Real Estate Principles*; 5 certifications, not counted, since a certification keeps its official name.

### 6. FIRE 140 X and FIRE M1268: proposed merge (strong)

FIRE 140 X, *Fire Behavior and Combustion* (24 members) and FIRE M1268, *Fire Behavior and Combustion* (33 members), one Common SUBJ. The closest pair across two districts: FTEC 211 Fire Behavior and Combustion, Antelope Valley College and FIPT 105 Fire Behavior and Combustion, San Diego Miramar College, outcomes 0.84, descriptions 0.78, titles 1.00; 53 course pairs reach the merge line.

- Antelope Valley College (FTEC 211 Fire Behavior and Combustion): "1. Understand and describe the basic laws differentiating matter and energy."
- Antelope Valley College (FTEC 211 Fire Behavior and Combustion): "2. Explain basic terminology, definitions, and phenomena of chemistry."
- Antelope Valley College (FTEC 211 Fire Behavior and Combustion): "3. Distinguish the basic chemical symbols used in chemical formula writing and relate to fire behavior."
- San Diego Miramar College (FIPT 105 Fire Behavior and Combustion): "Recognize basic terms and concepts related to fire behavior and chemistry."
- San Diego Miramar College (FIPT 105 Fire Behavior and Combustion): "Differentiate between the basic laws of matter and energy"
- San Diego Miramar College (FIPT 105 Fire Behavior and Combustion): "Use terminology, definitions, and terms associated with basic fire chemistry"

Student test: someone who completed FTEC 211 Fire Behavior and Combustion, Antelope Valley College would be repeating much of FIPT 105 Fire Behavior and Combustion, San Diego Miramar College; the two outlines name the same outcomes in close to the same words.

Exhibit reach: FIRE 140 X: 1 credit-by-exam credential titled from it (1 earning college), *Fire Behavior and Combustion*; 6 certifications, not counted, since a certification keeps its official name. FIRE M1268: 1 credit-by-exam credential titled from it (5 earning colleges), *Fire Behavior and Combustion*; 9 certifications, not counted, since a certification keeps its official name.

## Two cases re-rated by the district guard

ITIS 140, *Introduction to Systems Analysis and Design*: the first run called it a strong split. Group A was Norco College CIS 2 and Riverside City College CIS 2, word for word one RCCD outline, set against Riverside City's own CSC 20, so every member with text sits in one district. Its class now: Split, limited. Only the outcomes say the groups differ: a flag for a person, never a split on its own.

BIOL M1094 and BIOL M1095, *General Biology* and *General Biology Honors*: the first run's 1.00 was Moreno Valley BIO 1 against Norco BIO 1H, one RCCD text. All 9 course pairs that reach the merge line sit inside one district, so the merge is limited now. What the pair shows is that RCCD writes its Honors course with its base course's outcomes; it does not show that the M-IDs should merge statewide.

## The candidate rules and their four examples

The first run's four clean cases stay as examples of two candidate rules, re-rated under the district guard. They hold.

Rule 1, a course from another subject inside an M-ID splits out. MATH 130 holds Cabrillo CHEM 5 and PH 101 holds Modesto GEOG 106. The rule is structural and the outcomes only confirm it, so it runs below as its own check on subject codes, with no outcome text needed.

Rule 2, an Honors section merges with its base course: a policy call for Sam. For a student it fits, since the outcomes match and nothing is repeated. C-ID and some articulation keep Honors separate, so the question for Sam is which he means: one M-ID for the base course and its Honors section, or two M-IDs with a declared equivalence between them. AGAS M1136 and M1140 is the merge example (Shasta and Cuesta, two districts); BIOL M1094 and M1095 is the Honors pair, limited until a second district's outlines say the same.

### Example: MATH 130, Finite Mathematics: proposed split (limited)

63 members, 54 colleges, units 3 to 5. only the outcomes say the groups differ: a flag for a person, never a split on its own.

Group A, proposed title *Finite Mathematics* (Antelope Valley College, Bakersfield College, Cabrillo College, Cañada College, Cerritos College, Cerro Coso Community College, Chabot College, Clovis Community College, Coalinga College, Coastline Community College, College of Marin, College of the Desert, College of the Siskiyous, Columbia College, De Anza College, Diablo Valley College, East Los Angeles College, Evergreen Valley College, Feather River College, Fresno City College, Gavilan College, Las Positas College, Lassen College, Lemoore College, Long Beach City College, Los Angeles Southwest College, Madera College, Merced College, Modesto Junior College, Monterey Peninsula College, Mt. San Antonio College, Napa Valley College, Palo Verde College, Reedley College, San Joaquin Delta College, Santa Rosa Junior College, Shasta College; 29 districts):
- Antelope Valley College (MATH 124 Finite Math): "Perform operations with polynomials and rational expressions."
- Antelope Valley College (MATH 124 Finite Math): "Solve equations and inequalities."
- Bakersfield College (MATH B23 Finite Mathematics): "1. Apply linear and exponential graphs and functions;"
- Bakersfield College (MATH B23 Finite Mathematics): "2. Write a system of linear equations to solve applied problems;"
- Cabrillo College (MATH 13 Finite Mathematics): "Demonstrate competency in performing matrix calculations and utilize matrices for applied problem solving."
- Cabrillo College (MATH 13 Finite Mathematics): "Analyze a financial problems and evaluate using formulas."

Group B, proposed title *Quantitative Methods* (College of the Sequoias; 1 district):
- College of the Sequoias (BUS 119 Quantitative Methods): "Given a series of cash flows and a discount rate, students will be able to calculate present and future values."
- College of the Sequoias (BUS 119 Quantitative Methods): "Given an algebraic problem with a variable, students will be able to solve for the variable."

Group C, proposed title *Finite Mathematics* (Los Angeles Trade Technical College; 1 district):
- Los Angeles Trade Technical College (MATH 235 Finite Mathematics): "1. Analyze a wide range of applications from many disciplines and graphically solve these optimization problems in two variables with linear constraints."
- Los Angeles Trade Technical College (MATH 235 Finite Mathematics): "2. Understand the principles of borrowing and saving to compare different financial opportunities and make informed decisions."

No text, left where they are: MATH 12 Mathematics for Business Decisions (Finite Mathematics), Butte College; MATH 125 Elementary Finite Mathematics, College of San Mateo; MATH 140 Finite Mathematics for Business and Social Sciences, Compton College; MATH 115 C Finite Mathematics, Cypress College; MATH 115PC Finite Mathematics, Cypress College; MAT 16 Finite Mathematics, Hartnell College and 11 more.

Student test: someone who completed *Finite Mathematics* would not be repeating *Quantitative Methods*; their outcomes score at most 0.280 against each other, below the 0.30 agree line, and their descriptions score at most 0.54.

Exhibit reach: MATH 130: 1 credit-by-exam credential titled from it (1 earning college), *Finite Mathematics*; 0 certifications, not counted, since a certification keeps its official name.

### Example: PH 101, Introduction to Public Health: confirmed (partial)

outcomes agree (mean 0.36).

### Example: AGAS M1136 and AGAS M1140: proposed merge (strong)

AGAS M1136, *Small Ruminant Production* (5 members) and AGAS M1140, *Small Ruminant Science* (3 members), one Common SUBJ. The closest pair across two districts: AGAS 16 Small Ruminant Production, Shasta College and AGAS 211 Small Ruminant Science, Cuesta College, outcomes 0.70, descriptions 0.87, titles 0.50; 7 course pairs reach the merge line.

- Shasta College (AGAS 16 Small Ruminant Production): "Discuss animal welfare, environmental issues, and food safety issues in the sheep and goat industries."
- Shasta College (AGAS 16 Small Ruminant Production): "Demonstrate safe handling practices for sheep and goats."
- Shasta College (AGAS 16 Small Ruminant Production): "Outline a herd management plan for small ruminants."
- Cuesta College (AGAS 211 Small Ruminant Science): "Identify anatomical features of sheep and goats using correct terminology."
- Cuesta College (AGAS 211 Small Ruminant Science): "Discuss animal welfare and environmental and food safety issues in the sheep and goat industries."
- Cuesta College (AGAS 211 Small Ruminant Science): "Identify and explain sustainable management practices as they relate to the sheep and goat industries."

Student test: the two outlines name the same outcomes in close to the same words, so someone who completed AGAS 16 Small Ruminant Production, Shasta College may be repeating much of AGAS 211 Small Ruminant Science, Cuesta College. The two titles each name something the other lacks (*Small Ruminant Production*, *Small Ruminant Science*), so before a merge a person checks whether a student takes both, as two required courses or two steps of one sequence; word overlap cannot tell.

Exhibit reach: AGAS M1136: 0 credit-by-exam credentials titled from it (0 earning colleges); 0 certifications, not counted, since a certification keeps its official name. AGAS M1140: 0 credit-by-exam credentials titled from it (0 earning colleges); 0 certifications, not counted, since a certification keeps its official name.

### Example: BSOT M1209, Introduction to Electronic Health Records: confirmed (partial)

outcomes agree (mean 0.37).

The likely call is a rename plus a split, not a split alone. The M-ID's index title is *Introduction to Electronic Health Records*, but most of its members, and the members with text, are *Records Management*. Rename the M-ID to the title its members carry, and split Shasta BSOT 150 *Electronic Medical Records* out.

## Structural check: a member from another subject

A member whose subject code names a different discipline from the rest of its M-ID, read from subject codes alone, with no outcome text (COBIx, 6829696579 point 3). A subject reads as a discipline only through `kb/reference/subject_discipline_map.json`, which leaves ambiguous codes null; TOP is never read (CLAUDE.md Rule 7). A member is flagged when at least three members map, one discipline holds more than half of them, the member's own discipline holds a quarter or less, and its title does not agree with the M-ID's title (an *Introduction to Public Health* filed under ALH is a prefix, not another course). The map is a staging draft and a cross-listed course (an ETHN literature course beside ENGL) is the discipline cross-listing lane's case, so each flag is a candidate for a person.

305 M-IDs hold 830 flagged members. 300 of those M-IDs are in this report's outcomes scope, where the outcomes class them: Confirmed strong 6, Confirmed partial 63, Confirmed limited 18, Split strong 3, Split partial 56, Split limited 153, Not enough text 1.

| M-ID | Title | Members | Discipline of the rest | Flagged members |
|---|---|---|---|---|
| MATH 130 | Finite Mathematics | 63 | Mathematics | BUS 119 Quantitative Methods, College of the Sequoias (Business); BUS 39 Quantitative Analysis, Lemoore College (Business); BUS 014A Mathematical Analysis for Business-Finite, Pasadena City College (Business) |
| PH 101 | Introduction to Public Health | 33 | Health | GEOG 106 Geography of Health, Modesto Junior College (Geography) |
| ESOL M9168 | Beginning ESL | 1787 | English as a Second Language | ENGL 71 Spelling I, College of Marin (English); ESL NC 006CE English as a Second Language - 0, Los Angeles Pierce College (English as a Second Language (ESL): Noncredit); ESL NC 006CE English As A Second Language - 0, Los Angeles Southwest College (English as a Second Language (ESL): Noncredit); ESL NC 006CE English as a Second Language - 0, Los Angeles Trade Technical College (English as a Second Language (ESL): Noncredit) and 111 more |
| MUS 180 | Major Ensemble | 847 | Music | MUSC 173 Jazz Ensemble B (Beginning), Antelope Valley College (Commercial Music); MUSC 273 Jazz Ensemble A (Advanced), Antelope Valley College (Commercial Music); MUSC 221 Studio Laboratory Band IV, Citrus College (Commercial Music); MUSC 223 Jazz Ensemble IV, Citrus College (Commercial Music) and 44 more |
| THTR 191 | Rehearsal and Performance in Production | 359 | Theater Arts | DRAM 11 Youth Outreach Theatre, Butte College (Drama/Theater Arts); DRAM 246 Rehearsal and Performance of a Modern Comedy, College of Marin (Drama/Theater Arts); DRAM 247 Rehearsal and Performance of a Period Play, College of Marin (Drama/Theater Arts); DRAM 248 Rehearsal and Performance of a Play for Young Audiences, College of Marin (Drama/Theater Arts) and 39 more |
| ESOL M9256 | Intermediate ESL | 965 | English as a Second Language | ESL NC 051CE Intermediate Conversation, East Los Angeles College (English as a Second Language (ESL): Noncredit); ESL NC 051CE Intermediate Conversation, Los Angeles Pierce College (English as a Second Language (ESL): Noncredit); ESL NC 051CE Intermediate Conversation, Los Angeles Southwest College (English as a Second Language (ESL): Noncredit); ESL NC 051CE Intermediate Conversation, Los Angeles Trade Technical College (English as a Second Language (ESL): Noncredit) and 29 more |
| THTR 192 | Technical Theatre in Production | 263 | Theater Arts | DRAM 164 Production Crew, College of Marin (Drama/Theater Arts); DRAM 252B Seminar and Fieldwork Experience, College of Marin (Drama/Theater Arts); DRAMA 201 Technical Theater Laboratory, Diablo Valley College (Drama/Theater Arts); THTR 184 Technical Theatre in New Works, Devised, and Experimental Production, Glendale Community College (Drama/Theater Arts) and 26 more |
| NUTR 110 | Introduction to Nutrition Science | 121 | Dietetics/Nutritional Science | BIOL 310 Nutrition, Cañada College (Biological Sciences); KIN 201 Nutrition for Health, Fitness, and Wellness, Cerritos College (Kinesiology); BIOL 310 Nutrition, College of San Mateo (Biological Sciences); KINE 1011 Nutrition, College of the Siskiyous (Kinesiology) and 20 more |
| CDEV 100 | Child Growth and Development | 167 | Child Development/Early Childhood Education | PSYC 010G Child Development (The Early Years), De Anza College (Psychology); PSYC 7 Developmental Psychology-Childhood And Adolescence, Irvine Valley College (Psychology); PSYC 31 Child Development: Conception Through Adolescence, Lassen College (Psychology); PSYC 21 Developmental Psychology: The Child, Pasadena City College (Psychology) and 14 more |
| SOCI 150 | Introduction to Race and Ethnicity | 167 | Sociology | ETHN 210 Race and Ethnic Relations in the U.S, Cerritos College (Chicano Studies); HIST 19 History of Ethnic Relations in the United States, Chaffey College (History); ETHS 141H Race, Ethnicity and Diversity-Honors, Crafton Hills College (Ethnic Studies); ETHS 101HC Honors American Ethnic Studies, Cypress College (Ethnic Studies) and 12 more |
| POLS 120 | Introduction to Political Theory and Thought | 122 | Political Science | PHIL 1B Social and Political Philosophy, Fresno City College (Philosophy); PHIL 5 Political Philosophy, Irvine Valley College (Philosophy); PHIL 128 Introduction to Political Philosophy, Rio Hondo College (Philosophy); PHIL 128H Introduction to Political Philosophy Honors, Rio Hondo College (Philosophy) and 9 more |
| ESOL M9023 | Vocational ESL | 213 | English as a Second Language | ESL NC 011CE Vocational English as a Second Language, Los Angeles Southwest College (English as a Second Language (ESL): Noncredit); ESL NC 010CE Vocational English As A Second Language, Los Angeles Trade Technical College (English as a Second Language (ESL): Noncredit); ESL NC 360CE Vesl: English For Special Uses, Los Angeles City College (English as a Second Language (ESL): Noncredit); ESL NC 360CE Vesl: English For Special Uses, Los Angeles Harbor College (English as a Second Language (ESL): Noncredit) and 7 more |
| BUS 140 | Business Information Systems, Computer Information Systems | 81 | Computer Information Systems | CSCI 1001 Introduction to Computer Science, College of the Siskiyous (Computer Science); CAOT 35 Concepts In Information Systems, East Los Angeles College (Office Technologies); BUS 17 Computer Uses For Business, Los Angeles City College (Business); BUS 21 Introduction to Business Computing, Mission College (Business) and 6 more |
| PSY 180 | Introduction to Lifespan Psychology | 132 | Psychology | ECE 14 Lifespan Development, Clovis Community College (Child Development/Early Childhood Education); ECE 1999 Human Development, College of the Siskiyous (Child Development/Early Childhood Education); AH 3 The Person in the Life Cycle, Gavilan College (Health); ECE 14 Lifespan Development, Reedley College (Child Development/Early Childhood Education) and 5 more |
| ESOL M1141 | Advanced ESL | 473 | English as a Second Language | READ 78 Advanced Reading, Crafton Hills College (Reading); ESL NC 161CE College ESL VI: Writing and Grammar, East Los Angeles College (English as a Second Language (ESL): Noncredit); ESL NC 096CE College Esl Vi: Writing And Grammar, Los Angeles Harbor College (English as a Second Language (ESL): Noncredit); ESL NC 161CE College ESL VI: Writing and Grammar, Los Angeles Trade Technical College (English as a Second Language (ESL): Noncredit) and 3 more |
| MUS 185 | Specialized Ensemble | 154 | Music | MUSC 124A Jazz Improvisation, Antelope Valley College (Commercial Music); MUSC 220A Popular Music Ensemble (Test Flight), Antelope Valley College (Commercial Music); MUSC 126 Guitar Ensemble, Victor Valley College (Commercial Music); MUSC 139 Studio Band, Victor Valley College (Commercial Music) and 3 more |
| ITIS 150 | Computer Network Fundamentals | 106 | Computer Information Systems | CSCI 240 Networking Essentials, Modesto Junior College (Computer Science); CS 56 Networking Essentials, San Joaquin Delta College (Computer Science); ELEC 142 Networking Academy Fundamentals (Cisco Certification Preparation), Southwestern College (Electricity); CS 152 Data Communications, Ohlone College (Computer Science) and 3 more |
| SOCI 140 | Introduction to Gender | 104 | Sociology | WMST 28 Sociology of Gender, De Anza College (Women’s Studies); PSYC 112 Gender and Social Interaction, Mt. San Jacinto College (Psychology); ANTHRO 109 Gender, Sex and Culture, Los Angeles Pierce College (Anthropology); ANTH 9 Gender, Sex and Culture, Pasadena City College (Anthropology) and 3 more |
| ANTH M1081 | Native American and Indigenous Peoples of the United States | 22 | Anthropology | HIST 121 Indigenous Peoples of California, Mt. San Jacinto College (History); AIS 106 Indigenous Peoples of North America, Imperial Valley College (Native American/American Indian Studies); AIS 108 Indigenous Peoples of the Southwest, Imperial Valley College (Native American/American Indian Studies); ETHN 101 Latin American and Indigenous Peoples History and Culture, College of San Mateo (Chicano Studies) and 3 more |
| SOCI 130 | Introduction to Marriage and Family | 118 | Sociology | PSYC 354 The Psychology of Family Life and Intimate Relationships in a Diverse Society, American River College (Psychology); PSY 140 Family and Intimate Relationships, College of Marin (Psychology); PSYCH 96 Marriage, Family and Intimate Relationships, Evergreen Valley College (Psychology); PSYC 131 Marriage and Intimate Relationships, Glendale Community College (Psychology) and 2 more |
| PH 100 | Personal Health and Wellness | 64 | Health | KIN 171H Health and Wellness in Society- Honors, Citrus College (Kinesiology); BIO 35 Health Science, Moreno Valley College (Biological Sciences); BIO 35 Health Science, Norco College (Biological Sciences); BIO 35 Health Science, Riverside City College (Biological Sciences) and 2 more |
| MUS 160 | Applied Music | 262 | Music | MUSC 009A Individual Instruction I, Pasadena City College (Commercial Music); MUSC 009B Individual Instruction II (Classical), Pasadena City College (Commercial Music); MUSC 009C Individual Instruction III (Classical), Pasadena City College (Commercial Music); MUSC 009D Individual Instruction II (Jazz/Commercial), Pasadena City College (Commercial Music) and 1 more |
| EDUC 200 | Introduction to Elementary Classroom Teaching | 107 | Education | CHLD 100 Introduction to Education and Teaching Grades K-12, Citrus College (Child Development/Early Childhood Education); CD 8C Introduction to Elementary Education, Gavilan College (Child Development/Early Childhood Education); ECE 10 Introduction to Education, Las Positas College (Child Development/Early Childhood Education); CDE 90 Intro To Elementary Education, Saddleback College (Child Development/Early Childhood Education) and 1 more |
| AJ 220 | Juvenile Procedures | 96 | Administration of Justice | PARA 54 Youth and the Law, De Anza College (Legal Assisting); SOC 54 Youth and the Law, De Anza College (Sociology); SOC 230 Juvenile Delinquency, Cerritos College (Sociology); SOC 7 Juvenile Delinquency, East Los Angeles College (Sociology) and 1 more |
| ENGL M1113 | Introduction to African American Literature | 90 | English | ETHN 238 Black Literature, Cuyamaca College (Chicano Studies); ETHN 238 Black Literature, Grossmont College (Chicano Studies); AFRAM 41 African-American Writers (Fiction), Merritt College (Ethnic Studies); HUM 9 American Voices, Norco College (Humanities) and 1 more |

Every flagged M-ID and member is in the JSON beside this file (`structural`).

## Impact track, first batch: Leadership and supervision

Sam, relayed by COBIx, 2026-11-12: "the 3 hours leadership is a gold mine on the surface waiting for its day." 486 M-IDs carry Leadership or Supervision in their title; 333 of them hold a member with outcomes text and 99 hold two or more. The military side, the JST 3-hour Leadership recommendation, is in no committed file this script reads: MAP's ACE recommendation rows live in Supabase (`map_college_cr_unit`, `source_code` ACE, per `docs/military_cr_reference_scope.md`), which the anon key is not known to read. This section stays on the committed data in every run, live or not, and nothing is widened for it; which of these M-IDs those recommendations land on is a read for a later pass.

| M-ID | Title | Members | Colleges | With text | Class | Colleges without outlines on file |
|---|---|---|---|---|---|---|
| LSKL M9004 | Supervised Tutoring | 90 | 80 | 26 | Split (limited) | Ohlone College, Feather River College, Fullerton College, Grossmont College and 49 more |
| CDEV M1024 | Adult Supervision and Mentoring in Early Care and Education | 44 | 42 | 23 | Merge candidate | Santiago Canyon College, Butte College, Clovis Community College, Merritt College and 15 more |
| CDEV M1011 | Administration 2: Personnel and Leadership in Early Childhood Education | 34 | 34 | 20 | Merge candidate | Clovis Community College, College of Marin, Las Positas College, Madera College and 4 more |
| ADS 130 X | Group Process and Group Leadership | 20 | 20 | 20 | Split (limited) |  |
| CRIM M1135 | Control and Supervision in Corrections | 15 | 14 | 11 | Merge candidate | Lassen College, Golden West College, Mt. San Jacinto College |
| FCSH M1004 | Adult Mentoring and Supervision | 15 | 15 | 8 | Confirmed (limited) | Las Positas College, Saddleback College, Santa Barbara City College, Santa Rosa Junior College and 1 more |
| FIRE 251 X | Ethical Leadership | 15 | 13 | 11 | Confirmed (partial) | Las Positas College, Gavilan College, American River College, Palomar College |
| MGMT M1017 | Elements of Supervision | 15 | 15 | 13 | Split (limited) | North Orange Continuing Education, North Orange Continuing Education Credit |
| BUSI M1384 | Organizational Leadership | 14 | 12 | 10 | Split (limited) | Allan Hancock College, Hartnell College, Santa Monica College, American River College |
| IDST M1072 | Civic Responsibility and Leadership | 11 | 2 | 1 | Not enough text | De Anza College |
| FIRE M1151 | S-339 Division/Group Supervisor- ALL RISK | 10 | 8 | 5 | Confirmed (partial) | College of the Canyons, Santa Ana College, Allan Hancock College, American River College and 1 more |
| CDEV M1027 | Adult Supervision: The Mentor Teacher | 9 | 9 | 5 | Merge candidate | Crafton Hills College, San Jose City College |
| BUSI M1381 | Leadership | 8 | 8 | 6 | Split (partial) | Cerro Coso Community College, Cypress College |
| CDEV M1012 | Administration and Supervision of Early Childhood Programs 1 | 8 | 8 | 7 | Merge candidate | San Jose City College |
| EDUC M1045 | Recreational Leadership | 8 | 8 | 6 | Split (limited) | College of the Sequoias, Southwestern College |
| FIRE M1092 | Followership to Leadership (L-280) | 8 | 6 | 6 | Confirmed (partial) | Allan Hancock College |
| HUMA M1070 | Editorial Leadership Literary Magazine, National Edition | 8 | 1 | 0 | Not enough text | De Anza College |
| COMM M1056 | Leadership and Communication | 7 | 7 | 5 | Confirmed (partial) | Ohlone College, Grossmont College |
| FCSH M1003 | Admin 2: Personnel and Leadership in Early Childhood Education | 7 | 7 | 4 | Merge candidate | Allan Hancock College, Butte College |
| CRIM M1202 | Leadership Development | 6 | 6 | 1 | Not enough text | Allan Hancock College, American River College, College of the Sequoias, Golden West College and 1 more |
| IDST M1110 | Student Leadership in Higher Education | 6 | 6 | 2 | Split (partial) | Gavilan College, Santa Monica College, Citrus College, Southwestern College |
| IDST M9101 | Supervised Learning Assistance | 6 | 6 | 5 | Split (partial) | Pasadena City College |
| BUSI M1386 | Supervision and Leadership | 5 | 5 | 4 | Split (limited) | Santa Ana College |
| BUSI M1516 | Leading and Supervising Teams | 5 | 5 | 3 | Split (partial) | Allan Hancock College, College of San Mateo |
| CDEV M1016 | Administration 2: Personnel and Leadership in ECE | 5 | 5 | 1 | Not enough text | Ohlone College, Moorpark College, Taft College |

What a good call needs: outlines from the colleges that hold most of these courses and have none on file, first Allan Hancock College (20 courses), De Anza College (18 courses), Ohlone College (17 courses), American River College (14 courses), Fresno City College (13 courses), Gavilan College (11 courses). Each is one college's outline read from the separate $40 SLO, PLO and objective pot, which is not this worker's to run. De Anza's SLO trial (#3145) is already in flight, so its courses may arrive without a new read; Merced (for AGAB M1002) and Canyons are the next two (COBIx, 6829696579 point 4). With the outlines in, the supervision courses can be compared with each other and, once the ACE rows are read, beside the JST recommendation's own description. MAP's ACE rows are public recommendations, not student data, so a one-time, read-only committed export of the Leadership and Supervision rows would let the next pass set them beside these M-IDs without widening the anon key; if that needs a key the runner lacks, it is a one-line ask for Sam.

## Partial or whole

This report reads the live `course_outcomes` table (source: live; PostgREST with the anon key, read-only, 186073 rows after the newest read per course, the exact count matched). The committed reads hold every row the load receipts record, so this pass covers the outcomes the table held at the last load (18 colleges). A dispatch of `mid-outcomes-compare.yml` reads the table itself and rewrites this report, which matters once a load lands that was not filed here first.

