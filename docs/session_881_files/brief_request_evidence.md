# A request that carries its evidence

## Sam's words (typed December 28, 2026, on the certifications to request)

*"the request would be strong if it came to the college showing the skill and slo/objective alignment and confidence score"*

Memory row: `r-request-shows-skill-to-outcome-alignment-sam-2026-12-28`. Related: `r-certification-chips-live-on-cpl-pathways-sam-2026-12-28`.

## The job

A faculty member or CPL coordinator gets a request to give credit for a certification in one of the college's courses. In a minute or two they see how well the two line up, in the outline's own words, and can decide whether to review it. Today a request carries names only.

## What we hold already (checked by the lead)

- `kb/cpl_ai/hosted/`: CPL-AI's 33,232 comparisons (115 certifications, 12,345 courses, 121 colleges). A shard is one certification: `courses` (description, `outcomes`, `skills`) and `pairs` (`tier`, `ratio`, `cosine`, `domains_n`, `matched_n`, and `domains`: each skill area's `name`, `courseCovered`, `credentialCovered`, `courseEvidence`, `credentialEvidence`). `library/adopt/adopt.js` already opens a shard in a panel (its line 653).
- The course outcomes and objectives in the database (table `course_outcomes`), read by the course panel of CPL Pathways.
- `library/adopt/adopt_align.json` is a word match and says so. **Never show it as an AI score.**
- The real example to draw: **Ethical Hacking, AJ 162, Allan Hancock College, with CompTIA SecurityX** (10 of 10 skill areas in both). A second one where some areas are missing: the same course with CompTIA PenTest+ (7 of 9).

## Design decisions made

1. **One page, one address, three uses.** (a) In the request form, before sending: *What the college will see*. (b) The college's page, opened from the link in the message a person sends. (c) Print, on one sheet if it fits. It lives with the Credential Catalog (`library/adopt/`), since the request does.
2. **Order:** the certification and the course as the title, in a direct statement (it never opens on How, What, Which); one sentence with the count of skill areas found in both, and the overall confidence bar; then the table; then the colleges that already credit it, if any; then *Faculty decide*, with CPL-AI's own credit line and caveat, word for word.
3. **The table, a row for each skill area:** Skill area | In the certification | In the course outline | Confidence. Quotes stand word for word. Say which part of the outline a quote comes from (an outcome, an objective, the description, an assignment); outcomes and objectives come first, because that is what Sam asked for. An area the outline does not show reads *Not found in the outline*. Longest quotes fold.
4. **Confidence, honestly.** CPL-AI only says whether an area appears on both sides, so 10 of 10 can hide a difference in depth: *"basic understanding of security architectures"* beside *"Architect, engineer, integrate, and implement"*. So each row carries a 0 to 100 bar (`P.confidence`, or the catalog's own bar): 100 when the outline asks for the same skill at the same depth, about 50 for the same topic at a lower depth, 0 when absent. The overall number is their average, and the page says so in one sentence. **For the two examples, rate the rows yourself by reading both quotes,** and write down your reasons in a file. Do not start a paid run.
5. **What a full run would cost.** Look for how this repository has scored pairs before (search for Jev, TypeSafe, `docs/reference/model_spend.md`), and estimate tokens and dollars for (a) the 10,877 strong pairs and (b) all 33,232. Sam's standing limit is $40 a run. Report only.
6. **No new table, function or write path in this step.** Find out who reads a request today and what the college gets (`credential_priority_requests`, `cpl_adoption_interest`, the drafts a person sends), and say in three lines where the link would go. COBI sends no email on its own: it drafts, a person presses send.
7. A certification with no CPL-AI comparison (most of the 7,292 not yet evaluated) says so plainly and shows the issuer's skills and the course's outcomes side by side, without a score.

## Look

The Credential Catalog's own look and tokens; links are blue words with no underline at rest; one filled button at most; no label in capitals; no row of identical cards; sentence case; American spelling. Works at 320, 390 and 1440. Every color pair at 4.5:1. Page text never names "Sky", "COBIx" or a person.

## Where

After the three word changes are pushed: a branch of its own, `claude/request-evidence-s880`, from `origin/main` once the chips' pull request is on it (until then from `claude/pathways-could-be-requested-s880`, and say so). Your worktree is `/tmp/claude-0/s/191517059510/scratchpad/links`.

## Hand back first: pictures, no pull request

The two examples as the college would see them, at 1440 and 390, double size, in `/tmp/claude-0/s/191517059510/scratchpad/req/` as `20261228_Request_evidence_<name>.png`, plus the request form with *What the college will see*. Look at them yourself first and mend what you see. Then report in under 200 words: the pictures' paths, the row ratings' file, the cost estimate, where the link goes, and what you would change. Sam sees the pictures before anything is built for real.

Never press a real Send. A guard's refusal is reported, never worked around.
