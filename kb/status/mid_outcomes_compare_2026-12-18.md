# MID re-clustering, Step 1: outcomes and objectives against the M-IDs (2026-12-18)

Issue #2962, COBIx's operational brief of 2026-11-12, Sam's go relayed by COBIx ("yes, let's roll!", cpl_memory sam-mid-reclustering-step-1-go-2026-11-12). A no-write comparison: nothing here changes an M-ID, a table or a generated file. Built by `kb/_mid_outcomes_compare.py`; every M-ID's result is in the JSON beside this file.

Source of the outcomes text: the live `course_outcomes` table (source: live; PostgREST with the anon key, read-only, 137720 rows after the newest read per course, the exact count matched). Membership: `unified_courses_members.js` (generated 2026-12-18 06:23), descriptions `unified_courses_member_desc.js`, titles `unified_courses_index.js`, exhibit reach `unified_courses_aligned.js` and `kb/exhibits_review.json`, districts `kb/college_identity/2026-11-10/crosswalk.json`, subjects `kb/reference/subject_discipline_map.json`.

This report replaces the first run of this date (#3165, `41eeb44a`). COBIx read it and gave four findings (#2962, comment 6829696579), taken as given: the district guard now covers splits and merges, every case carries its exhibit reach, the cases for Sam are chosen by that reach, and a structural check reads subject codes. The first run's six cases stay below as examples, re-rated.

## Inventory

Course outcomes live in one table, `course_outcomes` on Supabase, and every row in it is loaded from a read committed under `kb/course_outcomes/<host>/` (the load receipts in `kb/receipts/course_outcomes_*.json` add up to the same rows, an older Orange Coast read aside). No program learning outcomes (PLOs) have been harvested: the table holds two kinds, `slo` and `objective`. Descriptions come from COCI through `unified_courses_member_desc.js` for every M-ID member.

| Source | Rows | Courses | Colleges |
|---|---|---|---|
| SLOs | 75969 | 74870 | 90 |
| Course objectives | 61751 | 60624 | 73 |
| PLOs | 0 | 0 | 0 |
| Descriptions (COCI) | one per member | 106635 members in the M-IDs read here | statewide |

Of 78330 courses with outcomes text, 71113 match a member of an M-ID (college and code). 27535 M-IDs hold at least one member with text; 8052 hold two or more (the scope of this pass), and 4090 of those are same-college suites, two or more members from one college. That is 16.3% of the 49313 M-IDs.

## Method

Each course's outcome and objective statements become word stems, with the lead-ins and generic verbs removed and each stem weighted by how rare it is across all harvested courses; two courses agree when the cosine of their weighted stems reaches 0.30. Inside an M-ID the agreeing courses form groups, and more than one group is a proposed split only when the descriptions or the titles also disagree.

Thresholds: agree at 0.30; strong confirmation at a mean of 0.50 with a second signal; merge candidate at 0.55 across two M-IDs of one Common SUBJ; descriptions agree at 0.30; titles agree at a stem overlap of 0.50, and a strong merge of two titles that each name something the other lacks needs descriptions at 0.50. A course with fewer than 12 stems after stripping is thin and treated as having no text; 9148 statements printed word for word by 4 or more courses were dropped as outline boilerplate.

Where the data is strong, the method agrees with the M-IDs: 200296 pairs of same-titled courses at two colleges inside one M-ID score a median of 0.29, and 47% of them reach the agree line. 1866 sampled pairs of differently titled courses in different M-IDs of one Common SUBJ score a median of 0.051, and 2% of them reach it (95th percentile 0.225).

Confidence uses Sam's three match levels (Open Asks Sheet 181, 2026-11-11): strong, partial and limited. A split the outcomes alone propose is limited, a flag for a person, since an SLO never overrides on its own. A member with no text joins no group and is never the reason for a split. TOP and units are shown and read by nothing.

Blind spots. Word overlap misses a paraphrase: two colleges can teach the same course in different words and read as a weak pair, which is why a split needs a second signal. Shared vocabulary can join different levels of one subject (Spanish 1 and Spanish 2 use the same words), so a confirmation does not prove a level is right. Thin outlines (one or two statements) are set aside, not judged. Objectives exist for four colleges only, so most courses are read on SLOs alone.

One district is one voice. District outlines printed once for several colleges (RCCD, SDCCD, LACCD) agree by construction, so a pair of colleges inside one district counts as one voice everywhere: it never makes a confirmation strong or partial, a merge pair inside one district is limited, and a split is strong only when a group holds outlines from two or more districts. The district is the committed college identity crosswalk's (`kb/_college_identity_latest.py`); a college it does not name is its own voice. The calibration above counts only same-titled pairs from two districts.

## Counts by class and confidence (the 8052 M-IDs in scope)

| Class | Strong | Partial | Limited | All | First run (no district guard) |
|---|---|---|---|---|---|
| Confirmed | 277 | 962 | 1872 | 3111 | 557 (221 strong) |
| Split | 25 | 1838 | 1947 | 3810 | 760 (19 strong) |
| Merge candidate | 203 | 706 | 0 | 909 | 221 (63 strong) |
| Not enough text | 0 | 0 | 0 | 222 | 319 |

What moved, and why: the district guard. A confirmation or a merge that rested on one district's shared outline is one voice now, so strong confirmations and merge candidates fall the most; an M-ID that had been a merge candidate only through such a pair returns to its own class. The guard changes a split's level, never whether its groups disagree, so the split count is unchanged; its strong splits fall where every group sat inside one district. A second correction moves the merges too: the first run read a title's level word alone, so *Elementary Spanish II* and *Spanish: Beginning I* read as one level and could pair; the level reader now reads the word and the numeral, and a lecture never pairs with its laboratory.

A Merge candidate here is an M-ID whose outcomes otherwise confirm it and whose courses also agree, at partial or strong, with a course in another M-ID of the same Common SUBJ. A Not enough text M-ID in scope holds two members with outcomes text, one or both too thin to judge.

Outliers. 15819 single-member M-IDs carry outcomes text; the outcomes place 850 of them beside a course in another M-ID of the same Common SUBJ at partial or strong, and leave 14969 alone.

## AGAB M1002, Agricultural Ambassadors

AGAB M1002 resolves to itself through `kb/alias_chain.py` (the maps applied after its era, 2026-11-08's anchor re-key the last). Its title in the index is *Agricultural Ambassadors - Public Relations*. Its 3 members, from Merced College: AGAB 31A Agricultural Ambassadors - Introduction, Merced College; AGAB 31C Agricultural Ambassadors - Public Relations, Merced College; AGAB 31B Agricultural Ambassadors - Recruitment, Merced College. Units 2, TOP 0112.00.

Class: Not enough text. fewer than two members print enough outcome text (0 of 3); a missing SLO counts against no one.

Merced's course outlines have not been harvested, so no outcome or objective is on file for any of the three. Read on descriptions alone, at limited confidence (the lower rung COBIx's brief allows), the description cosines are AGAB 31A and AGAB 31C 0.91; AGAB 31A and AGAB 31B 0.93; AGAB 31C and AGAB 31B 0.92 against the 0.30 agree line. The titles share the stem *Agricultural Ambassadors* and each names a different specialization. What the harvest needs: Merced's outline platform read for these three courses (one college, three outlines), the SLOs and objectives filed under `kb/course_outcomes/merced/`, then this script rerun.

> AGAB 31A (Merced College): "The purpose of this course is to introduce students to the Agricultural Ambassador program. Ambassadors promote agricultural awareness and educational opportunities in agriculture at Merced College and beyond. Students will learn the role of Ambassadors, develop their communication  and leadership s"

> AGAB 31C (Merced College): "The purpose of this course is to focus on the public relations role of the Agricultural Ambassadors as they promote agricultural awareness and educational opportunities in agriculture at Merced College and beyond. Students will learn the fundamentals of public relations, communication and leadership"

> AGAB 31B (Merced College): "The purpose of this course is to focus the recruitment role of the Agricultural Ambassadors as they promote agricultural awareness and _x000D_
educational opportunities in agriculture at Merced College and beyond. Students will learn the fundamentals of effective presentations, conduct  tours, plan "

## Cases for Sam, by exhibit reach

Sam's rule of 2026-11-12, relayed by COBIx (6829696579 point 2): order a batch by student blast radius, how many students or members of the public a correct call would help. The cases below come from the strong and partial splits and merges, ordered by exhibit reach first and strength second. Reach is the credit-by-exam credentials whose title comes from the M-ID, since a split or a rename retitles them; certifications keep their official names (Sam, 2026-11-12) and are shown, never counted (the two columns agreed on #3111, 6827702046). Of the 8052 M-IDs in scope, 286 carry credit-by-exam reach and 347 carry certifications; 33 strong or partial splits and 457 strong or partial merge pairs reach any credit-by-exam credential.

Potential-CPL blast radius. The repo holds no committed per-M-ID measure of the students or members of the public a call would reach: `prototype/ccr_cpl.json` and `unified_courses_aligned.js` count credentials and colleges, structural counts only, and students per title (`exhibit_title_students`) are a reviewer-only read in Supabase. So this report shows no such column and orders by credit-by-exam reach, the nearest committed measure; the earning colleges behind each credential are shown beside it.

| # | Case | Level | Credit-by-exam credentials | Earning colleges | Certifications (not counted) |
|---|---|---|---|---|---|
| 1 | AJ 110 split | strong | 4 | 6 | 2 |
| 2 | MATH 240 and MATH 250 merge | strong | 4 | 5 | 0 |
| 3 | COMP 112 and COMP 122 merge | partial | 4 | 4 | 0 |
| 4 | REAL M1022 and REAL M1040 merge | partial | 2 | 9 | 5 |
| 5 | FIRE 140 X and FIRE M1268 merge | strong | 2 | 6 | 15 |
| 6 | MUS 120 and MUS 125 merge | strong | 2 | 4 | 0 |

### 1. AJ 110, Introduction to Criminal Justice: proposed split (strong)

116 members, 102 colleges, units 3 to 4. outcomes, descriptions and titles all say the groups teach different things, one college files courses in more than one group, and a group holds outlines from two or more districts.

Group A, proposed title *Introduction to Administration of Justice* (Allan Hancock College, American River College, Antelope Valley College, Bakersfield College, Cabrillo College, Cerritos College, Cerro Coso Community College, Chabot College, Chaffey College, Citrus College, City College of San Francisco, Clovis Community College, Coastline Community College, College of Marin, College of San Mateo, College of the Desert, College of the Redwoods, College of the Sequoias, Cuesta College, De Anza College, Diablo Valley College, East Los Angeles College, El Camino College, Evergreen Valley College, Feather River College, Folsom Lake College, Fresno City College, Gavilan College, Golden West College, Grossmont College, Irvine Valley College, Las Positas College, Lassen College, Lemoore College, Long Beach City College, Los Angeles City College, Los Angeles Harbor College, Los Angeles Mission College, Los Angeles Pierce College, Los Angeles Trade Technical College, Los Angeles Valley College, Los Medanos College, Merritt College, Modesto Junior College, Monterey Peninsula College, Moreno Valley College, Mt. San Antonio College, Mt. San Jacinto College, Norco College, Palomar College, Porterville College, Reedley College, Rio Hondo College, Riverside City College, Sacramento City College, Saddleback College, San Bernardino Valley College, San Diego City College, San Diego Miramar College, San Joaquin Delta College, Santa Ana College, Santa Barbara City College, Santa Rosa Junior College, Santiago Canyon College, Shasta College, Sierra College, Solano Community College, Southwestern College, Victor Valley College, West Los Angeles College, West Valley College; 50 districts):
- Allan Hancock College (AJ 101 Introduction to Criminal Justice): "Explain the definitions of crime; and"
- Allan Hancock College (AJ 101 Introduction to Criminal Justice): "AJ101 SLO1 - Understand the role and function of the law enforcement component system."
- American River College (ADMJ 300 Introduction to Administration of Justice): "research the history, structure, and function of law enforcement, courts, and correctional systems in the United States."
- American River College (ADMJ 300 Introduction to Administration of Justice): "explain the interaction between law enforcement, courts, and correctional systems."
- Antelope Valley College (AJ 101 Introduction to Administration of Justice): "1. Explain the history and evolution of the administration of justice system."
- Antelope Valley College (AJ 101 Introduction to Administration of Justice): "2. Identify, compare and contrast the objectives of law enforcement, judiciary and correctional components of the criminal justice system."

Group B, proposed title *Introduction to Addiction Counseling* (Mt. San Antonio College; 1 district):
- Mt. San Antonio College (AD 1 Introduction to Addiction Counseling): "Students will be able to Identify and describe the different psychoactive substances used in America ."
- Mt. San Antonio College (AD 1 Introduction to Addiction Counseling): "Students will be able to describe the impact of substance abuse on the community, family, and individual. (MO)"

No text, left where they are: ADJU 1 Introduction to the Administration of Justice, Barstow Community College; AJ 2 Administration of Justice, Butte College; AOJ 1 Introduction to Criminal Justice, Coalinga College; ADMJUS 101 Introduction to Administration of Justice, College of the Canyons; CJ 1 Introduction to Criminal Justice, College of the Desert; ADJ 1001 Introduction to Criminal Justice, College of the Siskiyous and 32 more.

Student test: someone who completed *Introduction to Administration of Justice* would not be repeating *Introduction to Addiction Counseling*; their outcomes score at most 0.091 against each other, below the 0.30 agree line, and their descriptions score at most 0.06.

Exhibit reach: AJ 110: 4 credit-by-exam credentials titled from it (6 earning colleges), *Introduction to Administration of Justice*; *Administration of Justice*; *Introduction to the Criminal Justice System*; 2 certifications, not counted, since a certification keeps its official name.

### 2. MATH 240 and MATH 250: proposed merge (strong)

MATH 240, *Ordinary Differential Equations* (108 members) and MATH 250, *Introduction to Linear Algebra* (99 members), one Common SUBJ. The closest pair across two districts: MATH 125 Differential Equations, City College of San Francisco and MATH 250 Linear Algebra and Differential Equations, Cerritos College, outcomes 0.59, descriptions 0.48, titles 0.50; 21 course pairs reach the merge line.

- City College of San Francisco (MATH 125 Differential Equations): "Analyze, solve, and apply first order and linear second order differential equations."
- City College of San Francisco (MATH 125 Differential Equations): "Generalize the ideas used in single differential equations to first order systems of differential equations."
- City College of San Francisco (MATH 125 Differential Equations): "Solve linear differential equations using powers series and Laplace transforms."
- Cerritos College (MATH 250 Linear Algebra and Differential Equations): "Use the concepts of linear algebra to solve systems of both linear and differential equations."
- Cerritos College (MATH 250 Linear Algebra and Differential Equations): "Demonstrate an understanding of the properties of Laplace transforms and be able to solve differential equations by selecting an appropriate inverse transform."
- Cerritos College (MATH 250 Linear Algebra and Differential Equations): "Create, analyze, and interpret a second order differential equation to model a problem involving simple harmonic motion."

Student test: someone who completed MATH 125 Differential Equations, City College of San Francisco would be repeating much of MATH 250 Linear Algebra and Differential Equations, Cerritos College; the two outlines name the same outcomes in close to the same words.

Exhibit reach: MATH 240: 2 credit-by-exam credentials titled from it (2 earning colleges), *Introduction to Differential Equations and Linear Algebra*; *Ordinary Differential Equations*; 0 certifications, not counted, since a certification keeps its official name. MATH 250: 2 credit-by-exam credentials titled from it (3 earning colleges), *Linear Algebra*; *Introduction to Differential Equations and Linear Algebra*; 0 certifications, not counted, since a certification keeps its official name.

### 3. COMP 112 and COMP 122: proposed merge (partial)

COMP 112, *Introduction to Programming Concepts and Methodologies* (66 members) and COMP 122, *Programming Concepts and Methodology I* (184 members), one Common SUBJ. The closest pair across two districts: CSCI 1007 Programming I, College of the Siskiyous and CSCI 112 Programming Fundamentals I, Palomar College, outcomes 0.60, descriptions 0.19, titles 0.50; 5 course pairs reach the merge line.

- College of the Siskiyous (CSCI 1007 Programming I): "Apply reasoning skills to analyze computer-solvable problems"
- College of the Siskiyous (CSCI 1007 Programming I): "Design, implement, test, and debug a program that uses basic computation, simple I/O, standard conditional and iterative structures, and the definition of functions;"
- College of the Siskiyous (CSCI 1007 Programming I): "Use an object oriented programming approach to design code"
- Palomar College (CSCI 112 Programming Fundamentals I): "Design, implement, test and debug a program that uses each of the following fundamental programming constructs: basic computation, simple I/O, sequence, selection and iteration, functions, arrays, strings, and structures;"
- Palomar College (CSCI 112 Programming Fundamentals I): "Utilize pseudocode or a programming language to implement, test, and debug algorithms for solving simple problems;"
- Palomar College (CSCI 112 Programming Fundamentals I): "Develop algorithms for solving simple programming problems."

Student test: someone who completed CSCI 1007 Programming I, College of the Siskiyous would be repeating much of CSCI 112 Programming Fundamentals I, Palomar College; the two outlines name the same outcomes in close to the same words.

Exhibit reach: COMP 112: 1 credit-by-exam credential titled from it (1 earning college), *Python Programming Fundamentals*; 0 certifications, not counted, since a certification keeps its official name. COMP 122: 3 credit-by-exam credentials titled from it (3 earning colleges), *C++ Programming*; *Programming Concepts and Methodology (C++)*; *Programming Concepts and Methodology 1*; 0 certifications, not counted, since a certification keeps its official name.

### 4. REAL M1022 and REAL M1040: proposed merge (partial)

REAL M1022, *Real Estate Economics* (42 members) and REAL M1040, *Real Estate Principles* (70 members), one Common SUBJ. The closest pair across two districts: RE 360 Real Estate Economics, Sacramento City College and RLES 380 Real Estate Principles, Modesto Junior College, outcomes 0.64, descriptions 0.26, titles 0.50; 8 course pairs reach the merge line.

- Sacramento City College (RE 360 Real Estate Economics): "explain an understanding of the basic economic background for real estate analysis."
- Sacramento City College (RE 360 Real Estate Economics): "understand and explain the real estate markets."
- Sacramento City College (RE 360 Real Estate Economics): "discuss the major influences on new real estate developments."
- Modesto Junior College (RLES 380 Real Estate Principles): "Identify and define real estate terminology utilized in industry."
- Modesto Junior College (RLES 380 Real Estate Principles): "Explain laws and procedures that apply to the sale of California residential real estate."
- Modesto Junior College (RLES 380 Real Estate Principles): "Identify and assess ethical issues related to the real estate environment."

Student test: the two outlines name the same outcomes in close to the same words, so someone who completed RE 360 Real Estate Economics, Sacramento City College may be repeating much of RLES 380 Real Estate Principles, Modesto Junior College. The two titles each name something the other lacks (*Real Estate Economics*, *Real Estate Principles*), so before a merge a person checks whether a student takes both, as two required courses or two steps of one sequence; word overlap cannot tell.

Exhibit reach: REAL M1022: 1 credit-by-exam credential titled from it (4 earning colleges), *Real Estate Economics*; 0 certifications, not counted, since a certification keeps its official name. REAL M1040: 1 credit-by-exam credential titled from it (5 earning colleges), *Real Estate Principles*; 5 certifications, not counted, since a certification keeps its official name.

### 5. FIRE 140 X and FIRE M1268: proposed merge (strong)

FIRE 140 X, *Fire Behavior and Combustion* (24 members) and FIRE M1268, *Fire Behavior and Combustion* (33 members), one Common SUBJ. The closest pair across two districts: FTEC 211 Fire Behavior and Combustion, Antelope Valley College and FIPT 105 Fire Behavior and Combustion, San Diego Miramar College, outcomes 0.84, descriptions 0.78, titles 1.00; 42 course pairs reach the merge line.

- Antelope Valley College (FTEC 211 Fire Behavior and Combustion): "1. Understand and describe the basic laws differentiating matter and energy."
- Antelope Valley College (FTEC 211 Fire Behavior and Combustion): "2. Explain basic terminology, definitions, and phenomena of chemistry."
- Antelope Valley College (FTEC 211 Fire Behavior and Combustion): "3. Distinguish the basic chemical symbols used in chemical formula writing and relate to fire behavior."
- San Diego Miramar College (FIPT 105 Fire Behavior and Combustion): "Recognize basic terms and concepts related to fire behavior and chemistry."
- San Diego Miramar College (FIPT 105 Fire Behavior and Combustion): "Differentiate between the basic laws of matter and energy"
- San Diego Miramar College (FIPT 105 Fire Behavior and Combustion): "Use terminology, definitions, and terms associated with basic fire chemistry"

Student test: someone who completed FTEC 211 Fire Behavior and Combustion, Antelope Valley College would be repeating much of FIPT 105 Fire Behavior and Combustion, San Diego Miramar College; the two outlines name the same outcomes in close to the same words.

Exhibit reach: FIRE 140 X: 1 credit-by-exam credential titled from it (1 earning college), *Fire Behavior and Combustion*; 6 certifications, not counted, since a certification keeps its official name. FIRE M1268: 1 credit-by-exam credential titled from it (5 earning colleges), *Fire Behavior and Combustion*; 9 certifications, not counted, since a certification keeps its official name.

### 6. MUS 120 and MUS 125: proposed merge (strong)

MUS 120, *Music Theory I* (91 members) and MUS 125, *Musicianship I* (54 members), one Common SUBJ. The closest pair across two districts: MUSC 1 Music Theory I, Solano Community College and MUFHL 400 Music Theory and Musicianship I, American River College, outcomes 0.77, descriptions 0.78, titles 0.67; 30 course pairs reach the merge line.

- Solano Community College (MUSC 1 Music Theory I): "Assemble key signatures for all major and minor keys"
- Solano Community College (MUSC 1 Music Theory I): "Aurally identify, sight sing, and notate in dictation: intervals, diatonic scales, melodies and chords, dominant seventh chords, cadences, and simple and compound rhythms"
- Solano Community College (MUSC 1 Music Theory I): "Notate music in simple and compound meter for a variety of non-transposing and transposing instruments"
- American River College (MUFHL 400 Music Theory and Musicianship I): "analyze major, minor, modal, chromatic, and whole tone scales and identify them when played or sung."
- American River College (MUFHL 400 Music Theory and Musicianship I): "analyze components of melody and write a variety of melody types involving motive, phrase member, period, double period, and song forms."
- American River College (MUFHL 400 Music Theory and Musicianship I): "distinguish voice ranges and instrumental ranges."

Student test: someone who completed MUSC 1 Music Theory I, Solano Community College would be repeating much of MUFHL 400 Music Theory and Musicianship I, American River College; the two outlines name the same outcomes in close to the same words.

Exhibit reach: MUS 120: 1 credit-by-exam credential titled from it (3 earning colleges), *Music Theory 1*; 0 certifications, not counted, since a certification keeps its official name. MUS 125: 1 credit-by-exam credential titled from it (1 earning college), *Musicianship 1*; 0 certifications, not counted, since a certification keeps its official name.

## Two cases re-rated by the district guard

ITIS 140, *Introduction to Systems Analysis and Design*: the first run called it a strong split. Group A was Norco College CIS 2 and Riverside City College CIS 2, word for word one RCCD outline, set against Riverside City's own CSC 20, so every member with text sits in one district. Its class now: Split, limited. Only the outcomes say the groups differ: a flag for a person, never a split on its own.

BIOL M1094 and BIOL M1095, *General Biology* and *General Biology Honors*: the first run's 1.00 was Moreno Valley BIO 1 against Norco BIO 1H, one RCCD text. All 9 course pairs that reach the merge line sit inside one district, so the merge is limited now. What the pair shows is that RCCD writes its Honors course with its base course's outcomes; it does not show that the M-IDs should merge statewide.

## The candidate rules and their four examples

The first run's four clean cases stay as examples of two candidate rules, re-rated under the district guard. They hold.

Rule 1, a course from another subject inside an M-ID splits out. MATH 130 holds Cabrillo CHEM 5 and PH 101 holds Modesto GEOG 106. The rule is structural and the outcomes only confirm it, so it runs below as its own check on subject codes, with no outcome text needed.

Rule 2, an Honors section merges with its base course: a policy call for Sam. For a student it fits, since the outcomes match and nothing is repeated. C-ID and some articulation keep Honors separate, so the question for Sam is which he means: one M-ID for the base course and its Honors section, or two M-IDs with a declared equivalence between them. AGAS M1136 and M1140 is the merge example (Shasta and Cuesta, two districts); BIOL M1094 and M1095 is the Honors pair, limited until a second district's outlines say the same.

### Example: MATH 130, Finite Mathematics: proposed split (limited)

68 members, 57 colleges, units 3 to 5. only the outcomes say the groups differ: a flag for a person, never a split on its own.

Group A, proposed title *Finite Mathematics* (Antelope Valley College, Bakersfield College, Cabrillo College, Cerro Coso Community College, Chabot College, Clovis Community College, Coastline Community College, College of Marin, College of the Desert, College of the Siskiyous, Columbia College, De Anza College, Diablo Valley College, East Los Angeles College, Evergreen Valley College, Feather River College, Fresno City College, Gavilan College, Las Positas College, Lassen College, Lemoore College, Long Beach City College, Los Angeles Southwest College, Modesto Junior College, Monterey Peninsula College, Mt. San Antonio College, Reedley College, San Joaquin Delta College, Santa Rosa Junior College, Shasta College; 24 districts):
- Antelope Valley College (MATH 124 Finite Math): "Perform operations with polynomials and rational expressions."
- Antelope Valley College (MATH 124 Finite Math): "Solve equations and inequalities."
- Bakersfield College (MATH B23 Finite Mathematics): "1. Apply linear and exponential graphs and functions;"
- Bakersfield College (MATH B23 Finite Mathematics): "2. Write a system of linear equations to solve applied problems;"
- Cabrillo College (MATH 13 Finite Mathematics): "Demonstrate competency in performing matrix calculations and utilize matrices for applied problem solving."
- Cabrillo College (MATH 13 Finite Mathematics): "Analyze a financial problems and evaluate using formulas."

Group B, proposed title *Quantitative Analysis* (Cabrillo College, Chaffey College; 2 districts):
- Cabrillo College (CHEM 5 Quantitative Analysis): "Define the analytical problem, select a suitable method or technique, obtain a representative sample, prepare the sample for analysis, perform any necessary chemical separations, perform the measurement, calculate the results and submit reports."
- Cabrillo College (CHEM 5 Quantitative Analysis): "Solve analytical chemical problems, including stoichiometric calculations, gravimetric, volumetric, instrumental, separations and kinetic analysis."
- Chaffey College (CHEM 70 Quantitative Analysis): "Demonstrate knowledge of the principles of analysis including selection of method, sampling techniques, stoichiometric relationships, data handling, statistical considerations, and presentation of results and use these principles in the laboratory."
- Chaffey College (CHEM 70 Quantitative Analysis): "Apply equilibrium, kinetics, and electrochemistry concepts to the analysis of unknown compounds and mixtures."

Group C, proposed title *Quantitative Analysis* (Folsom Lake College, Sacramento City College; 1 district):
- Folsom Lake College (CHEM 410 Quantitative Analysis): "design an experimental method in response to a given analytical problem"
- Folsom Lake College (CHEM 410 Quantitative Analysis): "uncover the underlying chemical theories of a specified analytical problem"
- Sacramento City College (CHEM 410 Quantitative Analysis): "design an experimental method in response to a given analytical problem."
- Sacramento City College (CHEM 410 Quantitative Analysis): "uncover the underlying chemical theories of a specified analytical problem."

Group D, proposed title *Quantitative Methods* (College of the Sequoias; 1 district):
- College of the Sequoias (BUS 119 Quantitative Methods): "Given a series of cash flows and a discount rate, students will be able to calculate present and future values."
- College of the Sequoias (BUS 119 Quantitative Methods): "Given an algebraic problem with a variable, students will be able to solve for the variable."

Group E, proposed title *Finite Mathematics* (Los Angeles Trade Technical College; 1 district):
- Los Angeles Trade Technical College (MATH 235 Finite Mathematics): "1. Analyze a wide range of applications from many disciplines and graphically solve these optimization problems in two variables with linear constraints."
- Los Angeles Trade Technical College (MATH 235 Finite Mathematics): "2. Understand the principles of borrowing and saving to compare different financial opportunities and make informed decisions."

No text, left where they are: MATH 12 Mathematics for Business Decisions (Finite Mathematics), Butte College; MATH 125 Elementary Finite Mathematics, Cañada College; MATH 115 Finite Mathematics, Cerritos College; MATH 39 Quantitative Analysis, Coalinga College; MATH 125 Elementary Finite Mathematics, College of San Mateo; MATH 140 Finite Mathematics for Business and Social Sciences, Compton College and 22 more.

Student test: someone who completed *Finite Mathematics* would not be repeating *Quantitative Analysis*; their outcomes score at most 0.136 against each other, below the 0.30 agree line, and their descriptions score at most 0.19.

Exhibit reach: MATH 130: 1 credit-by-exam credential titled from it (1 earning college), *Finite Mathematics*; 0 certifications, not counted, since a certification keeps its official name.

### Example: PH 101, Introduction to Public Health: proposed split (strong)

32 members, 29 colleges, units 3. outcomes, descriptions and titles all say the groups teach different things, one college files courses in more than one group, and a group holds outlines from two or more districts.

Group A, proposed title *Introduction to Public Health* (Cabrillo College, Cerritos College, Chabot College, Coastline Community College, College of the Sequoias, Columbia College, Cuesta College, East Los Angeles College, Fresno City College, Irvine Valley College, Las Positas College, Lemoore College, Long Beach City College, Los Angeles City College, Los Angeles Harbor College, Los Angeles Pierce College, Modesto Junior College, Monterey Peninsula College, Orange Coast College, Riverside City College, Saddleback College, Sierra College; 15 districts):
- Cabrillo College (HS 50 Introduction to Public Health): "Synthesize current research data and course content to make recommendations to address public health issues and health inequities."
- Cabrillo College (HS 50 Introduction to Public Health): "Analyze behavioral, social, and cultural factors that impact individual and population health and health disparities over the life course."
- Cerritos College (HED 102 Introduction to Public Health): "Identify the social determinants of health and strategies for eliminating diseases, illness, and health disparities among various populations."
- Cerritos College (HED 102 Introduction to Public Health): "Explain an understanding of the basic concepts and terminologies of public health, public health officials, and agencies."
- Chabot College (BIOS 18 Introduction to Public Health): "distinguish the difference between personal and public health and provide examples of each;"
- Chabot College (BIOS 18 Introduction to Public Health): "explain how public health programs differ from and serve as a compliment to traditional medical care. Include an analysis of the organization, financing and delivery of various medical and population-based services in the United States healthcare system;"

Group B, proposed title *Geography of Health* (Modesto Junior College; 1 district):
- Modesto Junior College (GEOG 106 Geography of Health): "Identify and describe the global distribution of an infectious disease."
- Modesto Junior College (GEOG 106 Geography of Health): "Propose solutions to a community health issue."

No text, left where they are: ALH 3 Introduction to Public Health, Butte College; HO 102 Introduction to Public Health, Cerritos College; HS 40 Introduction to Public Health, Coalinga College; HED M20 Introduction to Public Health, Moorpark College; HED R113 Introduction to Public Health, Oxnard College; HED 50 Introduction to Public Health, Pasadena City College and 2 more.

Student test: someone who completed *Introduction to Public Health* would not be repeating *Geography of Health*; their outcomes score at most 0.279 against each other, below the 0.30 agree line, and their descriptions score at most 0.28.

Exhibit reach: PH 101: 0 credit-by-exam credentials titled from it (0 earning colleges); 0 certifications, not counted, since a certification keeps its official name.

### Example: AGAS M1136 and AGAS M1140: proposed merge (strong)

AGAS M1136, *Small Ruminant Health and Management* (5 members) and AGAS M1140, *Small Ruminant Science* (3 members), one Common SUBJ. The closest pair across two districts: AGAS 16 Small Ruminant Production, Shasta College and AGAS 211 Small Ruminant Science, Cuesta College, outcomes 0.78, descriptions 0.87, titles 0.50; 6 course pairs reach the merge line.

- Shasta College (AGAS 16 Small Ruminant Production): "Identify anatomical features of sheep and goats."
- Shasta College (AGAS 16 Small Ruminant Production): "Discuss animal welfare, environmental issues, and food safety issues in the sheep and goat industries."
- Shasta College (AGAS 16 Small Ruminant Production): "Evaluate potential career opportunities related to the sheep and goat industries."
- Cuesta College (AGAS 211 Small Ruminant Science): "Identify anatomical features of sheep and goats using correct terminology."
- Cuesta College (AGAS 211 Small Ruminant Science): "Discuss animal welfare and environmental and food safety issues in the sheep and goat industries."
- Cuesta College (AGAS 211 Small Ruminant Science): "Evaluate potential career opportunities related to the sheep and goat industries."

Student test: the two outlines name the same outcomes in close to the same words, so someone who completed AGAS 16 Small Ruminant Production, Shasta College may be repeating much of AGAS 211 Small Ruminant Science, Cuesta College. The two titles each name something the other lacks (*Small Ruminant Production*, *Small Ruminant Science*), so before a merge a person checks whether a student takes both, as two required courses or two steps of one sequence; word overlap cannot tell.

Exhibit reach: AGAS M1136: 0 credit-by-exam credentials titled from it (0 earning colleges); 0 certifications, not counted, since a certification keeps its official name. AGAS M1140: 0 credit-by-exam credentials titled from it (0 earning colleges); 0 certifications, not counted, since a certification keeps its official name.

### Example: BSOT M1209, Introduction to Electronic Health Records: proposed split (partial)

34 members, 32 colleges, units 0 to 3. outcomes and the descriptions say the groups differ; the titles do not.

Group A, proposed title *Records Management* (Allan Hancock College, Butte College, Cerritos College, Chaffey College, Citrus College, Cuyamaca College, East Los Angeles College, Fresno City College, Lemoore College, Los Angeles City College, Los Angeles Harbor College, Los Angeles Southwest College, Los Angeles Trade Technical College, Los Angeles Valley College, Riverside City College, Shasta College, Southwestern College, Victor Valley College; 13 districts):
- Allan Hancock College (CBOT 302 Records Management): "assemble files accurately according to the rules for alphabetic filing and cross-references."
- Allan Hancock College (CBOT 302 Records Management): "differentiate and properly sequence names associated with geographic, numeric and subject filing."
- Butte College (BCIS 51 Records Management): "Examine and contrast the more popular methods used for physical records storage and retrieval including alphabetic, subject, and numeric."
- Butte College (BCIS 51 Records Management): "Compare the advantages and disadvantages of storage and retrieval techniques used for physical and electronic records."
- Fresno City College (BT 6 Records Management): "1. Use basic terminology and concepts of records management. This includes: creation of records, indexing and alphabetizing procedures, managing electronic files, image technology and automated systems, safety, security and disaster recovery, equipment, supplies, and methods of storage."
- Fresno City College (BT 6 Records Management): "2. Demonstrate principles and procedures for alphabetic (card and correspondence), subject, numeric and geographic methods of filing."

Group B, proposed title *Electronic Medical Records* (Shasta College; 1 district):
- Shasta College (BSOT 150 Electronic Medical Records): "Apply the principles of health insurance as they relate to health and accident insurance contracts."
- Shasta College (BSOT 150 Electronic Medical Records): "Effectively use insurance and patient billing software."

Group C, proposed title *Electronic Medical Records* (West Valley College; 1 district):
- West Valley College (HTCH 44 Electronic Medical Records): "Create new templates for different chief complaints"
- West Valley College (HTCH 44 Electronic Medical Records): "Edit progress notes"

Group D, proposed title *Introduction to Electronic Health Records* (San Bernardino Valley College; 1 district):
- San Bernardino Valley College (CIT 51 Introduction to Electronic Health Records): "Demonstrate basic knowledge of confidentiality and HIPAA regulations"
- San Bernardino Valley College (CIT 51 Introduction to Electronic Health Records): "Compare the uses of the EHR system in both physician private offices and hospital settings"

No text, left where they are: BUS 18 Records Management, Lassen College; CAT 62 Records Management, Moreno Valley College; CBTE 205 Records Management, San Diego City College; OFTECH 33 Records Management, Santa Monica College; CBA G115 Filing & Records Management, Golden West College; CABT 105 Records and Information Management, Cabrillo College and 7 more.

Student test: someone who completed *Records Management* would not be repeating *Electronic Medical Records*; their outcomes score at most 0.119 against each other, below the 0.30 agree line, and their descriptions score at most 0.30.

Exhibit reach: BSOT M1209: 0 credit-by-exam credentials titled from it (0 earning colleges); 0 certifications, not counted, since a certification keeps its official name.

The likely call is a rename plus a split, not a split alone. The M-ID's index title is *Introduction to Electronic Health Records*, but most of its members, and the members with text, are *Records Management*. Rename the M-ID to the title its members carry, and split Shasta BSOT 150 *Electronic Medical Records* out.

## Structural check: a member from another subject

A member whose subject code names a different discipline from the rest of its M-ID, read from subject codes alone, with no outcome text (COBIx, 6829696579 point 3). A subject reads as a discipline only through `kb/reference/subject_discipline_map.json`, which leaves ambiguous codes null; TOP is never read (CLAUDE.md Rule 7). A member is flagged when at least three members map, one discipline holds more than half of them, the member's own discipline holds a quarter or less, and its title does not agree with the M-ID's title (an *Introduction to Public Health* filed under ALH is a prefix, not another course). The map is a staging draft and a cross-listed course (an ETHN literature course beside ENGL) is the discipline cross-listing lane's case, so each flag is a candidate for a person.

318 M-IDs hold 908 flagged members. 309 of those M-IDs are in this report's outcomes scope, where the outcomes class them: Confirmed strong 5, Confirmed partial 54, Confirmed limited 21, Split strong 3, Split partial 69, Split limited 156, Not enough text 1.

| M-ID | Title | Members | Discipline of the rest | Flagged members |
|---|---|---|---|---|
| MATH 130 | Finite Mathematics | 68 | Mathematics | BUS 119 Quantitative Methods, College of the Sequoias (Business); BUS 39 Quantitative Analysis, Lemoore College (Business); BUS 014A Mathematical Analysis for Business-Finite, Pasadena City College (Business); CHEM 5 Quantitative Analysis, Cabrillo College (Chemistry) and 3 more |
| PH 101 | Introduction to Public Health | 32 | Health | GEOG 106 Geography of Health, Modesto Junior College (Geography) |
| ESOL M9168 | Beginning ESL | 1780 | English as a Second Language | ENGL 71 Spelling I, College of Marin (English); ESL NC 006CE English as a Second Language - 0, Los Angeles Pierce College (English as a Second Language (ESL): Noncredit); ESL NC 006CE English As A Second Language - 0, Los Angeles Southwest College (English as a Second Language (ESL): Noncredit); ESL NC 006CE English as a Second Language - 0, Los Angeles Trade Technical College (English as a Second Language (ESL): Noncredit) and 111 more |
| MUS 180 | Major Ensemble | 855 | Music | MUSC 173 Jazz Ensemble B (Beginning), Antelope Valley College (Commercial Music); MUSC 273 Jazz Ensemble A (Advanced), Antelope Valley College (Commercial Music); MUSC 221 Studio Laboratory Band IV, Citrus College (Commercial Music); MUSC 223 Jazz Ensemble IV, Citrus College (Commercial Music) and 44 more |
| THTR 191 | Rehearsal and Performance in Production | 361 | Theater Arts | DRAM 11 Youth Outreach Theatre, Butte College (Drama/Theater Arts); DRAM 246 Rehearsal and Performance of a Modern Comedy, College of Marin (Drama/Theater Arts); DRAM 247 Rehearsal and Performance of a Period Play, College of Marin (Drama/Theater Arts); DRAM 248 Rehearsal and Performance of a Play for Young Audiences, College of Marin (Drama/Theater Arts) and 40 more |
| ESOL M9256 | Intermediate ESL | 964 | English as a Second Language | ESL NC 051CE Intermediate Conversation, East Los Angeles College (English as a Second Language (ESL): Noncredit); ESL NC 051CE Intermediate Conversation, Los Angeles Pierce College (English as a Second Language (ESL): Noncredit); ESL NC 051CE Intermediate Conversation, Los Angeles Southwest College (English as a Second Language (ESL): Noncredit); ESL NC 051CE Intermediate Conversation, Los Angeles Trade Technical College (English as a Second Language (ESL): Noncredit) and 29 more |
| THTR 192 | Technical Theatre in Production | 261 | Theater Arts | DRAM 164 Production Crew, College of Marin (Drama/Theater Arts); DRAM 252B Seminar and Fieldwork Experience, College of Marin (Drama/Theater Arts); DRAMA 201 Technical Theater Laboratory, Diablo Valley College (Drama/Theater Arts); THTR 184 Technical Theatre in New Works, Devised, and Experimental Production, Glendale Community College (Drama/Theater Arts) and 26 more |
| NUTR 110 | Introduction to Nutrition Science | 121 | Dietetics/Nutritional Science | BIOL 310 Nutrition, Cañada College (Biological Sciences); KIN 201 Nutrition for Health, Fitness, and Wellness, Cerritos College (Kinesiology); BIOL 310 Nutrition, College of San Mateo (Biological Sciences); KINE 1011 Nutrition, College of the Siskiyous (Kinesiology) and 20 more |
| ARTH 100 | Understanding Art | 116 | Art | ARTH 300 Art Appreciation, American River College (Art History); ARTH 1 Introduction to Art, Chabot College (Art History); ARTH 1 Art Appreciation, College of the Sequoias (Art History); ARTH 300 Art Appreciation, Cosumnes River College (Art History) and 16 more |
| CDEV 100 | Child Growth and Development | 167 | Child Development/Early Childhood Education | PSYC 010G Child Development (The Early Years), De Anza College (Psychology); PSYC 7 Developmental Psychology-Childhood And Adolescence, Irvine Valley College (Psychology); PSYC 31 Child Development: Conception Through Adolescence, Lassen College (Psychology); PSYC 21 Developmental Psychology: The Child, Pasadena City College (Psychology) and 14 more |
| SOCI 150 | Introduction to Race and Ethnicity | 164 | Sociology | ETHN 210 Race and Ethnic Relations in the U.S, Cerritos College (Chicano Studies); HIST 19 History of Ethnic Relations in the United States, Chaffey College (History); ETHS 141H Race, Ethnicity and Diversity-Honors, Crafton Hills College (Ethnic Studies); ETHS 101HC Honors American Ethnic Studies, Cypress College (Ethnic Studies) and 12 more |
| FTVE 105 | Introduction to Media Aesthetics and Cinematic Arts | 67 | Film and Media Studies | HUM 32 Film Appreciation, Coalinga College (Humanities); ENGL 237 Introduction To Film Studies, Cuesta College (English); HUM 3 Introduction to Cinematic Arts, Film and Television, Gavilan College (Humanities); PHOTO 501 Media Aesthetics And Design For Film And Digital Media, Los Angeles City College (Photography) and 12 more |
| ESOL M9023 | Vocational ESL | 213 | English as a Second Language | ESL NC 011CE Vocational English as a Second Language, Los Angeles Southwest College (English as a Second Language (ESL): Noncredit); ESL NC 010CE Vocational English As A Second Language, Los Angeles Trade Technical College (English as a Second Language (ESL): Noncredit); ESL NC 360CE Vesl: English For Special Uses, Los Angeles City College (English as a Second Language (ESL): Noncredit); ESL NC 360CE Vesl: English For Special Uses, Los Angeles Harbor College (English as a Second Language (ESL): Noncredit) and 7 more |
| BUS 140 | Business Information Systems, Computer Information Systems | 85 | Computer Information Systems | CSCI 1001 Introduction to Computer Science, College of the Siskiyous (Computer Science); CAOT 35 Concepts In Information Systems, East Los Angeles College (Office Technologies); BUS 17 Computer Uses For Business, Los Angeles City College (Business); BUS 21 Introduction to Business Computing, Mission College (Business) and 7 more |
| ESOL M1141 | Advanced ESL | 473 | English as a Second Language | READ 78 Advanced Reading, Crafton Hills College (Reading); ESL NC 161CE College ESL VI: Writing and Grammar, East Los Angeles College (English as a Second Language (ESL): Noncredit); ESL NC 096CE College Esl Vi: Writing And Grammar, Los Angeles Harbor College (English as a Second Language (ESL): Noncredit); ESL NC 161CE College ESL VI: Writing and Grammar, Los Angeles Trade Technical College (English as a Second Language (ESL): Noncredit) and 3 more |
| MUS 185 | Specialized Ensemble | 146 | Music | MUSC 124A Jazz Improvisation, Antelope Valley College (Commercial Music); MUSC 220A Popular Music Ensemble (Test Flight), Antelope Valley College (Commercial Music); MUSC 126 Guitar Ensemble, Victor Valley College (Commercial Music); MUSC 139 Studio Band, Victor Valley College (Commercial Music) and 3 more |
| PSY 180 | Introduction to Lifespan Psychology | 130 | Psychology | ECE 14 Lifespan Development, Clovis Community College (Child Development/Early Childhood Education); ECE 1999 Human Development, College of the Siskiyous (Child Development/Early Childhood Education); AH 3 The Person in the Life Cycle, Gavilan College (Health); ECE 14 Lifespan Development, Reedley College (Child Development/Early Childhood Education) and 3 more |
| SOCI 140 | Introduction to Gender | 103 | Sociology | WMST 28 Sociology of Gender, De Anza College (Women’s Studies); PSYC 112 Gender and Social Interaction, Mt. San Jacinto College (Psychology); ANTHRO 109 Gender, Sex and Culture, Los Angeles Pierce College (Anthropology); ANTH 9 Gender, Sex and Culture, Pasadena City College (Anthropology) and 3 more |
| ITIS 150 | Computer Network Fundamentals | 102 | Computer Information Systems | CSCI 240 Networking Essentials, Modesto Junior College (Computer Science); CS 56 Networking Essentials, San Joaquin Delta College (Computer Science); ELEC 142 Networking Academy Fundamentals (Cisco Certification Preparation), Southwestern College (Electricity); CS 152 Data Communications, Ohlone College (Computer Science) and 3 more |
| KINE M1402 | Introduction to Care/Prevention of Activity/Sports-Related Injuries | 46 | Kinesiology | ES/T 251 Advanced Prevention And Care Of Athletic Injuries, Southwestern College (Physical Education); PE 274 Assessment and Management of Athletic Injuries, El Camino College (Physical Education); ATH 104 Care and Prevention of Athletic Injuries, Allan Hancock College (Physical Education); PE 272 Care and Prevention of Athletic Injuries, Compton College (Physical Education) and 3 more |
| ANTH M1081 | Native American and Indigenous Peoples of the United States | 22 | Anthropology | HIST 121 Indigenous Peoples of California, Mt. San Jacinto College (History); AIS 106 Indigenous Peoples of North America, Imperial Valley College (Native American/American Indian Studies); AIS 108 Indigenous Peoples of the Southwest, Imperial Valley College (Native American/American Indian Studies); ETHN 101 Latin American and Indigenous Peoples History and Culture, College of San Mateo (Chicano Studies) and 3 more |
| SOCI 130 | Introduction to Marriage and Family | 116 | Sociology | PSYC 354 The Psychology of Family Life and Intimate Relationships in a Diverse Society, American River College (Psychology); PSY 140 Family and Intimate Relationships, College of Marin (Psychology); PSYCH 96 Marriage, Family and Intimate Relationships, Evergreen Valley College (Psychology); PSYC 131 Marriage and Intimate Relationships, Glendale Community College (Psychology) and 2 more |
| PH 100 | Personal Health and Wellness | 65 | Health | KIN 171H Health and Wellness in Society- Honors, Citrus College (Kinesiology); BIO 35 Health Science, Moreno Valley College (Biological Sciences); BIO 35 Health Science, Norco College (Biological Sciences); BIO 35 Health Science, Riverside City College (Biological Sciences) and 2 more |
| MUS 160 | Applied Music | 361 | Music | MUSC 009A Individual Instruction I, Pasadena City College (Commercial Music); MUSC 009B Individual Instruction II (Classical), Pasadena City College (Commercial Music); MUSC 009C Individual Instruction III (Classical), Pasadena City College (Commercial Music); MUSC 009D Individual Instruction II (Jazz/Commercial), Pasadena City College (Commercial Music) and 1 more |
| ARTS 110 | Fundamentals of Drawing | 129 | Art | ARTD 15A Drawing: Beginning, Mt. San Antonio College (Commercial Art); ARCH 29A Freehand Drawing I, City College of San Francisco (Architecture); ARC 121 Freehand Drawing I, East Los Angeles College (Architecture); ARC 121 Freehand Drawing I, Los Angeles Harbor College (Architecture) and 1 more |

Every flagged M-ID and member is in the JSON beside this file (`structural`).

## Impact track, first batch: Leadership and supervision

Sam, relayed by COBIx, 2026-11-12: "the 3 hours leadership is a gold mine on the surface waiting for its day." 486 M-IDs carry Leadership or Supervision in their title; 261 of them hold a member with outcomes text and 77 hold two or more. The military side, the JST 3-hour Leadership recommendation, is in no committed file this script reads: MAP's ACE recommendation rows live in Supabase (`map_college_cr_unit`, `source_code` ACE, per `docs/military_cr_reference_scope.md`), which the anon key is not known to read. This section stays on the committed data in every run, live or not, and nothing is widened for it; which of these M-IDs those recommendations land on is a read for a later pass.

| M-ID | Title | Members | Colleges | With text | Class | Colleges without outlines on file |
|---|---|---|---|---|---|---|
| LSKL M9004 | Supervised Tutoring | 90 | 80 | 12 | Split (limited) | Ohlone College, Contra Costa College, Feather River College, Fullerton College and 64 more |
| CDEV M1024 | Adult Supervision and Mentoring in Early Learning and Education Programs | 43 | 42 | 16 | Merge candidate | Santiago Canyon College, Butte College, Clovis Community College, College of the Redwoods and 20 more |
| CDEV M1011 | Administration 2: Personnel and Leadership in Early Childhood Education | 34 | 34 | 16 | Confirmed (limited) | Barstow Community College, Clovis Community College, College of Marin, Imperial Valley College and 8 more |
| ADS 130 X | Group Process and Group Leadership | 20 | 20 | 12 | Split (partial) | Contra Costa College, Glendale Community College, Imperial Valley College, Madera College and 4 more |
| CRIM M1135 | Control and Supervision in Corrections | 15 | 14 | 9 | Split (limited) | Lassen College, Barstow Community College, Madera College, Golden West College and 1 more |
| FCSH M1004 | Adult Mentoring and Supervision | 15 | 15 | 6 | Confirmed (limited) | Las Positas College, Cañada College, Saddleback College, Santa Barbara City College and 3 more |
| MGMT M1017 | Elements of Supervision | 15 | 15 | 13 | Split (limited) | North Orange Continuing Education, North Orange Continuing Education Credit |
| BUSI M1384 | Leadership in Action: Organizational Learning | 14 | 12 | 8 | Split (limited) | Allan Hancock College, College of the Canyons, Hartnell College, Palo Verde College and 2 more |
| FIRE 251 X | Ethical Leadership | 12 | 10 | 5 | Split (partial) | College of the Canyons, Oxnard College, American River College, Palo Verde College and 2 more |
| IDST M1072 | Civic Responsibility and Leadership | 11 | 2 | 1 | Not enough text | De Anza College |
| FIRE M1151 | S-339 Division/Group Supervisor- ALL RISK | 10 | 8 | 4 | Confirmed (partial) | College of the Canyons, Santa Ana College, Allan Hancock College, American River College and 1 more |
| CDEV M1027 | Adult Supervision: The Mentor Teacher | 9 | 9 | 3 | Split (limited) | College of the Canyons, Crafton Hills College, Oxnard College, San Jose City College and 1 more |
| MGMT M1025 | Human Relations (Developing Supervisory Leadership) | 9 | 9 | 7 | Split (limited) | College of the Siskiyous, Palo Verde College |
| BUSI M1381 | Leadership | 8 | 8 | 4 | Split (partial) | Cerro Coso Community College, Cypress College, Palo Verde College |
| CDEV M1012 | Administration and Supervision of Early Childhood Programs 1 | 8 | 8 | 6 | Merge candidate | Napa Valley College, San Jose City College |
| FIRE M1092 | Followership to Leadership (L-280) | 8 | 6 | 4 | Split (limited) | College of the Canyons, Allan Hancock College |
| HUMA M1070 | Editorial Leadership Literary Magazine, National Edition | 8 | 1 | 0 | Not enough text | De Anza College |
| COMM M1056 | Leadership and Communication | 7 | 7 | 2 | Confirmed (partial) | Reedley College, Ohlone College, College of the Canyons, Moorpark College and 1 more |
| FCSH M1003 | Admin 2: Personnel and Leadership in Early Childhood Education | 7 | 7 | 4 | Confirmed (partial) | Woodland Community College, Butte College |
| CRIM M1202 | Leadership Development | 6 | 6 | 0 | Not enough text | Allan Hancock College, American River College, College of the Redwoods, College of the Sequoias and 2 more |
| FIRE M1317 | Ethical Leadership for Fire and Emergency Services Instructors | 6 | 5 | 1 | Not enough text | Crafton Hills College, Moreno Valley College, Las Positas College, Gavilan College |
| IDST M1110 | Student Leadership in Higher Education | 6 | 6 | 1 | Not enough text | Gavilan College, Santa Monica College, Hartnell College, Citrus College and 1 more |
| BUSI M1386 | Supervision and Leadership | 5 | 5 | 4 | Split (limited) | Santa Ana College |
| BUSI M1516 | Leading and Supervising Teams | 5 | 5 | 3 | Split (partial) | Allan Hancock College, College of San Mateo |
| CDEV M1016 | Administration 2: Personnel and Leadership in ECE | 5 | 5 | 1 | Not enough text | Ohlone College, Moorpark College, Taft College |

What a good call needs: outlines from the colleges that hold most of these courses and have none on file, first College of the Canyons (33 courses), De Anza College (20 courses), Allan Hancock College (18 courses), Hartnell College (17 courses), Ohlone College (17 courses), American River College (14 courses). Each is one college's outline read from the separate $40 SLO, PLO and objective pot, which is not this worker's to run. De Anza's SLO trial (#3145) is already in flight, so its courses may arrive without a new read; Merced (for AGAB M1002) and Canyons are the next two (COBIx, 6829696579 point 4). With the outlines in, the supervision courses can be compared with each other and, once the ACE rows are read, beside the JST recommendation's own description. MAP's ACE rows are public recommendations, not student data, so a one-time, read-only committed export of the Leadership and Supervision rows would let the next pass set them beside these M-IDs without widening the anon key; if that needs a key the runner lacks, it is a one-line ask for Sam.

## Partial or whole

This report reads the live `course_outcomes` table (source: live; PostgREST with the anon key, read-only, 137720 rows after the newest read per course, the exact count matched). The committed reads hold every row the load receipts record, so this pass covers the outcomes the table held at the last load (18 colleges). A dispatch of `mid-outcomes-compare.yml` reads the table itself and rewrites this report, which matters once a load lands that was not filed here first.

