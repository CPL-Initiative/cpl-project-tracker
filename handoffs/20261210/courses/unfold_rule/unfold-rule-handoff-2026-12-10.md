# Unfold-and-await-re-mint rule: hand-off for COBIx (Dec 10, 2026)

**Approval source.** This approval was relayed by the Subjects bot at 5:53 PM PT. Courses did not hear it from Sam directly. Under the standing rule, an agent relaying Sam's approval never counts as his approval, so please confirm with Sam before Sky builds anything.

**Impact evidence:** unfold-awaiting-remint-impact-2026-12-10.md, with supporting files in evidence/unfold_awaiting_remint_2026-12-10/. The data is as of main 1e9b4d78eb.

## The rule, as narrowed
1. **When to unfold.** A course comes out of its merged M-ID only when a ruled recode moves it to a different discipline than that M-ID's discipline. A recode that only gives a college its first code (the Citrus case) is not enough. The rule never uses the loose prefix-mismatch reading, which would touch 31,282 courses.
2. **The pulled course.** It gets a new id. The id's prefix must equal the new common code, and it keeps its number pattern, as WEXP A1 did. The course is marked "awaiting re-mint" until the full re-mint built on collected SLOs and objectives.
3. **The old id.** It is aliased to the new id and never reused. An M-ID that ends up with no members is retired.
4. **Exemptions.** Top-500 M-IDs (the 567-ID union set), pinned-ready M-IDs (the 564 set, per Sam's Dec 8 ruling) and M-IDs carrying a C-ID or CCN stay as they are until the full re-mint.
5. **Same window.** Articulations, kb_curation rulings, merge pointers and C-ID/CCN promotions all move in the same window as the unfold. #coci-lookup and the re-mint blast-radius data are rebuilt afterwards.
6. **Local codes.** The rule never changes a college's local subject code (Sam's standing hold).

## Order of work
| Step | Set | Courses | M-IDs | Retired / left smaller | References that must move |
|---|---|---:|---:|---|---|
| 1 | Saddleback TRVL→TOUR | 8 | 8 ids plus 4 merge cards | 1 card retired; 3 cards left smaller | No top-500 or C-ID/CCN M-IDs |
| 2 | WEXP B (20 codes moved off WEXP) | 67 | 51 | 2 retired; 20 left smaller | 4 M-IDs carry C-ID/CCN (exempt); 2 are top-500 (exempt) |
| Held | Citrus batch (9 codes) | 89 | 89 | n/a | Waits on a discipline-level ruling. ACCT is used only at Citrus, so 17 courses would split from their statewide peers. |
| Done | WEXP A1 and A2 (HORT M1106, CRIM M1330) | 13 | 11 | n/a | Already applied in S779 and S784 |

Reference counts for the 148 named M-IDs:
- 16 exhibit or credit-recommendation articulations
- 54 kb_curation rows
- 42 merge pointers
- 13 promotions
- 37 blast-radius entries
- 4 pattern-fold files
- 12 on the pinned ready list (flag them; do not move them)

The per-M-ID breakdown is in the evidence folder.

## Open items (not in scope)
- **Southwestern T&T.** This code also maps to TRVL. Its 7 courses sit on stray TT ids, and 2 of them are merged into the TRVL cards. Sam has not ruled on it separately.
- **The general set.** This is 2,641 courses on 2,079 M-IDs (confidence 60). It is counted for reference only. Any further sets need their own ruled recodes.
- **No state exists yet.** Nothing in the repo has an "awaiting re-mint" field or state, so Sky needs to add one.

## Overlap
- **Subjects** owns the rule and the recode rulings.
- **Exhibits** owns the articulation moves (16 records in the named sets) and the alias follow-through.
- **Clarity** owns how the "awaiting re-mint" flag is shown on cards and in #coci-lookup.
- **Courses (this bot)** owns M-ID identity, aliases and retirement. Kinesiology cards M1524, M1553, M1568, M1762 and M1847 are not touched.

Confidence: 75 on the named-set counts and 70 on the reference counts.
