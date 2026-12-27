- **SAM, @NOW@ (about 2:06 PM PT), pasted in session from COBIx, verbatim. THE PAIRED NUMBERS:**

The deck slide "Programs, courses and learning outcomes" (#5547, #5549) repeats the eight College Collections card counts, and three of them are wrong or mislabeled. Sam wants each card to put the total next to its consolidated or canonical count: "142K coci courses (or whatever the real number is) is juxtaposed against the total CID, CCN, and MIDs number as it sits now." Please label the PR cobix-review.

What the slide shows now, and why:
- Courses 15,935 is the common M-ID count only. The local COCI total and the C-IDs and CCNs are missing.
- Subjects 247 is the common subjects. The local subject codes are missing.
- Programs 20,282 is the count of programs Active in COCI (the inventory), but the card text says "collected with their requirements".
- Unique SLOs 76,092 is a dated count of course rows typed into the code (META.slos.asOfCount, "as of Dec 19"). It counts courses, not statements, and it is stale: the table holds 80,222 SLO course rows today.
- Course SLOs 40+ is the page size. PAGE = 40, and with no college chosen the read returns no total, so tabCount falls back to rows loaded plus "+" (commons_canonical_lists.js, tabCount and loadCourseSlos). It is not a count of anything.
- Unique PLOs 20,041 and Program PLOs 20,041 are both the number of program requirement records. loadPlos and loadProgramPlos set total from the record count, not the statement count. Neither list consolidates anything, so the two cards show the same record count.
- PPM 61 is colleges with a Program Pathways Mapper, not maps.

The figures, read Dec 26, 2026 (database at 1:52 PM PT):
- Courses: 141,738 local COCI course rows (105,402 credit, 36,336 noncredit or no credit type; 139,835 distinct control numbers) -> 16,474 common courses (482 C-IDs, 57 CCNs, 15,935 M-IDs; covering 98,453 distinct local control numbers; 33,399 single-college stand-alone M-IDs sit outside the common list).
- Subjects: 2,822 distinct local subject codes (10,011 college-code pairs) -> 247 common subjects; 251 Minimum Qualifications disciplines (20th edition).
- Programs: 20,282 Active in COCI (19,803 offered) -> 18,693 collected (complete or with a gap noted; 18,450 Active with a requirement record). No canonical program list exists yet.
- SLOs: 274,352 statements on 80,222 course rows (79,447 college courses, 93 colleges) -> 223,665 distinct by exact wording (220,934 ignoring case and punctuation). Consolidation to basic forms not yet run.
- PLOs: 62,470 statements on 16,530 programs (113 colleges) -> 43,242 distinct by exact wording (42,254 ignoring case and punctuation). Consolidation not yet run.
- PPM: 61 of 118 colleges recorded with a Program Pathways Mapper.

Target: the only common-course target on record is Sam's CCR target of 2,000 to 2,500 common courses (Aug 24, 2026, docs/memory/cpl_memory.md, sam-ccr-target-2000-2500-nationwide). Show 2,000 to 2,500 as the target on record (or ~3,500 M-IDs if Sam confirms that discussion target).

Slide redesign, six cards in a 3 by 2 grid (deck-3, two rows), following Sam's Dec 26 ruling that SLOs and PLOs are each one card with local/unique tabs. Each card: name, raw total with label, "consolidated to" (words, not an arrow), canonical count in sun-beam (.deck-n), one detail line, and a target line only where one exists:
1. Courses: 141,738 local COCI courses, consolidated to 16,474 common courses. Detail: C-ID 482, CCN 57, M-ID 15,935; covering 98,453 local courses. Target: 2,000 to 2,500 common courses (Sam, Aug 24).
2. Subjects: 2,822 local subject codes, consolidated to 247 common subjects. Detail: 251 Minimum Qualifications disciplines.
3. Programs: 20,282 programs active in COCI, 18,693 collected with requirements. Detail: 19,803 offered; no common program list yet (do not say "consolidated").
4. Student learning outcomes: 274,352 local SLO statements, 223,665 distinct by wording. Detail: from 80,222 courses at 93 colleges; consolidation to basic forms not yet run.
5. Program learning outcomes: 62,470 local PLO statements, 43,242 distinct by wording. Detail: from 16,530 programs at 113 colleges; consolidation not yet run.
6. Program Pathways Mapper: 61 of 118 colleges recorded with a mapper.

Data and builder changes (no baked numbers):
- Add these pairs to a publish-time count (kb/_build_how_numbers.py or sibling kb/_build_deck_numbers.py writing _site/kb/status/deck_numbers.json, never committed), each with raw, consolidated, detail, source, and counted_at.
- Have the deck's programs slide read deck_numbers.json instead of cardsOf(o, true), so 40+ and typed 76,092 never reach any slide. Also fix the Vision Statement line that calls tabCount("course_slos") and can show "40+". Remove META.slos.asOfCount once a counted figure replaces it.
- Style: keep existing tokens (seal blue ground, Playfair Display title, sun-beam figures, tabular numbers), no raw hex, per docs/kb-notes/reference-ui-design-system.md; spell out "credit for prior learning (CPL)" on first use and keep "noncredit" as one word per docs/kb-notes/reference-cccco-style-guide.md.
- Tests: extend tests/cc_slide_deck.test.js so each pair renders from the file and the slide omits cleanly if missing; check that no figure is typed in commons_deck.js.
