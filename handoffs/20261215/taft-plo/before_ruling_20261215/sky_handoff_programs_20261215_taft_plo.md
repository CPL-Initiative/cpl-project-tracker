# Sky handoff companion: Taft program outcomes, Dec 15, 2026

Companion to `sky_handoff_programs_20261214.md`. Prepared by the Programs bot, Dec 15, 2026, about 4:25 PM PT, against repo main dcfc7d193. Nothing loaded, pushed, posted or sent. Aggregates only.

Source: Taft College 2026-27 catalog handed over by Sam, `/workspace/programs/handovers/taft-2026-27-catalog.docx` (sha256 5895bc99e10b3539ab9019e3aec9a9107056cb1c3dc6e263c121a25430c22e2e), plain text beside it (sha256 05859f2bb3822b9b33ea61044b9e601b4b428fd0ec9fa7a8dd042a7057981b4e). Detail: `/workspace/programs/taft_plo_20261215/summary.md`.

## Ranked asks

1. **Load Taft's staged program outcomes** (one dataset, Taft program outcomes). 45 programs, 185 outcomes, every match at confidence 85 or more:
   - `/workspace/programs/taft_plo_20261215/staged/taft/records/<cn>.json`: 42 copies of committed records with `record.program.outcomes` filled from the catalog. 41 had no outcomes; Art History (31290) had 2 of its 5 because the earlier read was cut off.
   - `/workspace/programs/taft_plo_20261215/staged/taft/outcomes_only/<cn>.json`: 3 programs with no committed record (17861 Direct Support Education A.S., 30010 Liberal Arts Arts and Humanities, 30012 Liberal Arts Communication). Outcomes only; not full requirements records.
   - Each file carries `staged_plo_handover.provenance` with the source file, both sha256 values, the section, the "Program Learning Outcomes" heading, the Word paragraph index and the text-file line.
   - The loader's outcomes delta (`kb/_program_requirements_load.py --outcomes-delta`) fits the 42 record copies.
   - Expected: Taft program outcomes go from 10 to 54 of 77 Active programs.
2. **Keep as they are** the 4 programs whose records already hold the outcomes: `staged/taft/keep_existing/` (36178, 30014, 30016 same; 40806 Dental Hygiene differs in wording from the section block but matches a second printing of the same outcomes inside its award section, so the committed text stays).
3. **Why the outcomes were missed:** in this catalog most outcomes blocks sit on the section page, before the award heading. The per-award pages read earlier often print no outcomes, and several records say so. For Taft, read the section page as well as the award page.
4. **Modern Policing (46515):** the handed file has no Criminal Justice Administration section, but the online 2026-27 catalog still lists "Criminal Justice Administration: Associate in Science", and its section page prints 4 outcomes. Not staged, because the title differs and the source is not the handed file. Sky can decide whether to read that page.

## Left open

- 18 Active programs are printed in the catalog with no outcomes block of their own. They stay in the gap. 11 of them are certificates in sections whose one block sits before the degree and names the major or degree. Whether that block covers them is Sam's call.
- 4 Active programs are not in the current catalog (38661 CSU GE-Breadth, 38662 IGETC, 46197 Environmental Health and Safety, 46319 Liberal Arts Pre-Nursing / Pre-Dental Hygiene). They are optional COCI cleanup, not gaps.
- 2 blocks belong to locally approved certificates with no Active COCI program: Advanced Information Technology and Management, and Management - Customer Service.
- Taft's 356 course outlines are out of scope here. They still need the COR page or the college's reply.
