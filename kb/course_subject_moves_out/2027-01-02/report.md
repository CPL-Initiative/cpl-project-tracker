# The ruled courses: the apply, applied

Sam, typed in session on January 1, 2027, 4:32 PM Pacific: "y to all 551 as recommended!" (r-move-551-as-recommended-by-kind-sam-2027-01-01); 6:20 PM Pacific: "Yes follow my Dec answers" (r-three-551-courses-follow-december-answers-sam-2027-01-01); 3:30 PM Pacific: "put all nurse aide courses under health care ancillaries" (r-nurse-aide-courses-health-care-ancillaries-sam-2027-01-01).

| Route | Plan | Now |
|---|---|---|
| recode | 734 | 734 |
| join | 15 | 15 |
| mint | 149 | 149 |
| stays | 0 | 0 |

- 403 common courses take another number (389 re-coded whole, 14 earlier cards that stand again). 35 new homes take a number of their own.
- 345 live rows: 32 repoint, 35 release, 3 fold, 74 course, 43 bulk approval, 144 also listed, 14 title.
- Courses a person has placed by hand since: none.
- Classes that joined since the ruling and move with their whole common course: none.
- Credit records that follow a course that leaves by itself: 1 of 2. The other 1 name another course and stay.
- Common courses that take the title of the larger group that joins them: HTEC M10DS, Medical Assisting: Clinical, from Clinical Medical Assisting; BSOT M10QB, Word Processing, from Word Processing - Word.
- Common courses that keep an entry and no credit record: WELD M9012. `kb/_identities_rebuild.py --drop-orphans` drops an entry, with a ruling.

## Names that left with a class

A class leaves, and the common course it leaves still reads its title or its description. Each takes the most common title of the classes that stay, and a description from them. A title a person chose stands, and so does a fire title.

| Common course | Title before | Title after |
|---|---|---|
| DIES M1027 | Manual and Automatic Transmissions, Transaxles and Drive Trains | Power Trains |
| DIES M1042 | Automotive Heating, Ventilation, Air Conditioning, and Advanced Electronics | Transit Vehicle Heating, Ventilation, Air Conditioning |
| ETHS M1187 | Peace, Nonviolence and Conflict Resolution | Kumeyaay Conflict Resolution |
| HEIT M1014 | Basic Pharmacology A | Basic Pharmacology |
| HLTH M1053 | Introduction to Pharmacology and Medication Administration | Medication Calculations |
| JOUR M1095 | 3D Animation: Introduction to Virtual Reality | Virtual Reality Storytelling |
| NRSR M1199 | Med-Surg Voc Nursing 1 | Med Surg Nursing 1 |
| NRSR M1208 | Med-Surg Voc Nursing 2 | Med Surg Nursing 2 |
| NRSR M1215 | Med-Surg Voc Nursing 3 | Med Surg Nursing 3 |
| PTAS M1030 | Patient Care 2: Respiratory Pathophysiology | Pathophysiology 2 |
| RSPT M1074 | Introduction to Respiratory Therapy Ventilators | Ventilators and Respiratory Management |
| VNRS M1027 | Basic Principles of Respiratory Pathophysiology | Principles of Pathophysiology |
| WELD M1111 | IW - Detailing/Reinforcing Iron | Welding 1 - Reinforcing |
| WELD M9012 | IW Ironworker History Reinforcing | Welding 2 - Reinforcing |

| Common course | Description before | Description after |
|---|---|---|
| ARTS M1338 | In this course, students create a portfolio from their previously completed creative, design, technical and graphic communication projects.... | This course covers the development and presentation of a professional fine art and graphic design portfolio. Emphasis is on the selection of... |
| BIOL M1036 | Introduces the study of animal behavior with an emphasis on learning theory, especially classical and operant conditioning. Provides understanding on... | Have you ever wondered why animals behave the way they do? This course explores the remarkable strategies animals use to survive and reproduce, from... |
| HLTH M1053 | This course covers the theory, principles and practice of fundamental calculations of medication dosages, including review of mathematical concepts. | Explores basic concepts for safely administering medications and solutions in clinical settings. Explores the use of dimensional analysis. Develops... |
| RADT M1226 | The purpose of this course is to facilitate the transition from student nurse to the role of entry-level staff nurse. Emphasis is on the theoretical... | Provides a comprehensive review of patient care, radiographic procedures, radiation protection, image production and evaluation, equipment operation... |
| HVAC M1048 | This course is a study of the fundamentals of electrical theory including basic safety practices and a history of industrial electricity and... | This course introduces concepts of electrical principles used in air conditioning and refrigeration. Topics include meters, circuits, contactors,... |
| CARP M1074 | A study of the principles behind energy generation and conversion that can be applied to modern electrical, mechanical, and chemical devices that use... | This course covers the roof structure principles necessary for installation of solar panels. Construction techniques and principles of roof framing... |
| NRSR M1156 | NNA-80A : Nursing Learning Laboratory College: RIV Lab Hours: 27.000 Outside-of-Class Hours: 0.000 Total Student Learning Hours: 27.000 Units: 0.50... | Prerequisite: None Corequisite: NVN-42 Limitation on Enrollment (e.g. Performance tryout or audition): Admission to the Vocational Nursing program.... |
| NRSR M9018 | Demonstration and student practice of the core skills requiring mastery, in preparation for the state competency evaluation for the California... | The focus of this clinical course is to provide the opportunity for skill performance and transfer of theory to the clinical setting. The clinical... |
| PTAS M1006 | This course examines the principles of computed tomography, including system components, data acquisition, cross-sectional anatomy, image... | This course introduces the theory and application of massage, soft tissue mobilization techniques, and biofeedback by physical therapist assistants.... |
| WELD M1111 | This course will provide insight into the job performed by the detailer of reinforcing iron. Content includes reading and interpreting the... | This course introduces basic understanding of the structure of ferrous metals and their reactions to heat. This course also provides knowledge of the... |
| WELD M9012 | This course will acquaint the apprentice with specifications that constitute a safe and healthful working environment under OSHA. It provides an... | This course will introduce the apprentice to a basic understanding of the structure of ferrous metals and their reactions to heat. It provides... |

## Against the committed plan

No difference.

## The land, in this order

1. After the night's build is done (its last start is 12:17 UTC): file the live rulings (the playbook's first step). Run `--select` on the live table and save its value as READ.json. `python3 kb/_course_subject_moves.py --plan --live READ.json`, then its `--dry-run --tmp DIR`; then this file with `--fresh-read READ.json`; commit. Then `--apply --fresh-read READ.json`, and commit every file it changed in one commit.
2. Add this map to the count in `tests/honors_of_test.py`, run `scripts/check_generated.sh` and refresh what it names.
3. COBIx reviews that pull request. Just before the merge run `before_the_merge` of `kb/course_subject_moves_out/2027-01-02/receipt.json`; when its answer is not the one written there, start at 1.
4. The merge. Then a second pull request writes `kb/migrations/2027-01-02_s881_move_551_courses.sql` in `kb/migrations/.apply`; its receipt must read applied before the next step.
5. `supabase-rekey.yml` with `alias_map_path=kb/course_subject_moves_out/2027-01-02/alias_map.json`.
6. `daily-dashboard.yml`. The session dispatches steps 4 to 6, and they end before 06:17 UTC, the next build's first start. The run also builds `kb/row_audit/latest.json`, which this land leaves as `main` has it.

## After that build, in this order

| | What | Command | Who | Undo |
|---|---|---|---|---|
| 7 | The live rows are as this pass left them | `done_when` of `kb/course_subject_moves_out/2027-01-02/receipt.json` on the live table | the session, one read | nothing to undo |
| 8 | The live copy of the credit records | `credential-catalog-sync.yml` | the session dispatches it | run it again after the undo's daily build |
| 9 | The C-ID pattern folds: a course on that list that now sits on its C-ID has landed | `python3 kb/_build_cid_pattern_folds.py --refresh` | the session, in a small pull request of its own | `git revert` that commit |
| 10 | SkyView's map: most of the courses that took another number still stand on the old subject's island, and a course that stands again has no point. Five subjects have no island yet; each gets one in open space, and no other island moves | `python3 kb/_skyview_place_new_ids.py --new-islands --write`, then `python3 kb/_build_ccr_universe.py --cid-only`, `python3 kb/_build_ccr_cpl.py --quiet`, `python3 kb/_build_ccr_sky.py --quiet` and every `tests/ccr_*` test. It writes `prototype/ccr_universe.json`, `ccr_universe_members.json`, `ccr_universe_cid.json`, `ccr_cpl.json` and `ccr_sky.json` | the session, in a small pull request of its own | `git revert` that commit |
| 11 | *Matches at other colleges* on the program pages, which name a course by its number | `nice python3 kb/_build_roep_display.py` and `python3 tests/roep_display_test.py`; after that merge, `program-requirements-college.yml` with `step=display` | the session, in a small pull request of its own, then one dispatch | `git revert` that commit, then the same dispatch |
| 12 | Drafted descriptions written from classes that left; the page shows a draft first | `python3 kb/draft_descriptions.py stale`, then its `pages`, `check` and `store` with the word stale | the session | `git revert` that commit |

## The undo, in this order

1. `supabase-rekey.yml` with `alias_map_path=kb/course_subject_moves_out/2027-01-02/undo_rekey_map.json`.
2. `kb/migrations/2027-01-02_s881_move_551_courses_rollback.sql`, through `kb/migrations/.apply`.
3. `python3 kb/_course_subject_moves_apply.py --undo`, one commit. When a file moved since, the undo names it and writes nothing. Then revert the land itself: `LAND=$(git log -1 --format=%H --diff-filter=A -- kb/course_subject_moves_out/2027-01-02/rollback.json)`, `git revert --no-commit $LAND`. Where it stops on a file the daily build or a job on `main` writes, keep `main`'s copy: `git checkout --ours FILE && git add FILE`. Then `git revert --continue`. `kb/coci_curation.json` is such a file: the next build writes it from the live rows, which steps 1 and 2 put back. Revert the pull requests of 9 to 12 above first, the newest first.
4. `daily-dashboard.yml`, then `credential-catalog-sync.yml`.
