---
title: "The industry-credential watch agent"
created: 2026-09-30
updated: 2026-12-24
tags: [reference, credential-registry, partner-crosswalks, watch-agent, routine]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference
related:
  - "[[docs/reference/lanes/partner-crosswalks]]"
  - "[[docs/kb-notes/methodology-a-freehand-catalog-needs-an-authority-file-not-a-vote]]"
---

# The industry-credential watch agent

Sam, 2026-09-30, over one working session: *"I am interested in all certs, but
particularly emerging ones from the tech giants."* *"Not just certs, but courses
that result in badges or certs as well. I'm thinking it might be useful to design
an agent who runs on a cron to go scrape and update what appears in the
industry."* *"It would be helpful to assign a CIP sector to each credential and
harvest any skills or competencies that are assigned to the credential by the
issuer."*

Later the same day he named where it goes: *"I'm most interested in having this
integrated into our CER ... by adding known other credentials that could be
articulated for CPL, we add a whole new dimension--especially if we can assign
attributes to the credentials much like CareerOneStop and ONet. We will ask
faculty to revise and verify the skills that align certs with course outcomes as
they articulate for CPL purposes. These verified skills will later be listed on
each persons CA Career Passport. The CER will function like a phase 0 alpha CA
Credential Registry."* So the agent gathers what the issuers publish, attributes
and skills included; faculty verification of those skills is a human step and
never the agent's (a new write surface, CLAUDE.md Rule 10 a3).

This page is the agent's standing instruction. A scheduled run reads it and
follows it; a session changing the agent changes this page.

**State: NIGHTLY IN THE CPL QUEUE (2026-11-01, Sam: *"Thinking this should be daily until we get a good catalog
established. I don't want our nightly jobs to collide"*, then *"Go"*).** Step 10 of
[`scheduled_sessions`](scheduled_sessions.md) runs this page once a UTC day, a slice of issuers a night, until its
stopping rule moves it back to weekly. The Monday routine is disabled: section *Armed*.

**The stopping rule's count (nights in a row under 25 added or changed):** 4 of 14 at 2026-11-15. 2026-11-11 added 25 and retired 1 (#3103), which resets it; 2026-11-12 changed none (#3141); 2026-11-13 added 1 and changed 1 (#3210); 2026-11-14 added 3; 2026-11-15 changed 1. No run from 2026-11-16 to 2026-12-12 (the stall). Since the restart every night run stayed under 25: 2026-12-13 added 2 and renamed 1; 2026-12-15 added 3 and changed 3; 2026-12-17 added 3 (#5007); 2026-12-18 added 4 (#5055); 2026-12-19 added 8 and renamed 1; 2026-12-20 added 5 (#5170); 2026-12-21 added 1; 2026-12-22 added none and changed none (skills for six credentials); 2026-12-23 added 1; 2026-12-24 added 9 (Meta's Coursera listings, first readable that night) and changed 1; 2026-12-25 changed 1 (#5455); 2026-12-27 added none and changed none (seven issuers read); 2026-12-28 added none and changed none (#5643); 2026-12-31 added none and changed none (seven issuers read, Oracle among them again). That is fourteen nights run since the restart; 2026-12-14, 2026-12-16, 2026-12-26, 2026-12-29 and 2026-12-30 have no report, outcome not recorded. Each night's step 10 updates this line.

## What it keeps current

| File | Holds | Written by |
|---|---|---|
| `kb/reference/industry_credential_watch.json` | What the issuers publish now: certifications, course certificates, badges; status, launch, retirement, `formerly` for renames; evidence URL per row; `_issuers_read`, the date each issuer was last read | this agent, nightly in the CPL queue |
| `kb/reference/industry_credential_skills.json` | The skills each issuer publishes for a credential: exam domains with weights, "skills measured", the courses inside a certificate | this agent, a batch per run |
| `kb/reference/cos_certifications.json` | CareerOneStop's national list | `cos-authority-sync.yml`, monthly on a runner (unchanged) |
| `kb/reference/credential_registry_national_sample.json` | Credential Engine sample, 974 of 6,738 | Sam's 2026-09-16 capture, until the Registry API replaces it |
| `kb/reference/credential_engine_top50.json` | The 50 credentials in the most Credential Engine Registry collections, with each one's CTID and CTDL terms (class, owner, audience level, SOC occupation, NAICS industry, CIP, duration, prerequisites) | `kb/_fetch_ce_top50.py` from `credential_engine_top50_ctids.json` (Credential Engine's list, Sam, 2026-10-26); never hand-edited |
| `kb/it_ai_credential_catalog.json` | The joined catalog, with CIP sector and MAP status per row | `kb/_build_it_ai_credential_catalog.py` (derived; never hand-edited) |

**Where it shows:** College Collections' Credentials list (`#commons/lists/credentials`) reads
`kb/it_ai_credential_catalog.json` (read-only): every row, with its status from the issuer. A run that changes the watch file therefore
reaches curators the day it merges, provided the builder ran (step 5).

**Scope: any field (Sam, 2026-10-30: *"widen the process to any industry, sector, professional licensure"*).** The catalog
keeps its file name (`it_ai_credential_catalog.json`) and now holds every field. The IT rows still come from the issuers
above and the watch file. The other fields come whole from four sources: Credential Engine's top 50, the 369 California
occupational and professional licenses, CareerOneStop's list, and the Credential Engine national sample. One row per
(issuer, core name). A non-IT row takes its CIP from the Registry's own `instructionalProgramType` when the record
carries one, then the name rules, then the issuer-name rules, then the SOC major group of its CTDL occupation
(`field_cip` in the builder); one none of them places reads *Not yet assigned* with no code, and the build never
guesses. The *Field* filter on the Industry credentials lane is the CIP sector for these rows. The sector is a filter and
a first sort; the rules are heuristics, so a curator confirms a code before a college relies on it.

The catalog joins the top-50 file by name (plus reviewed aliases in `CE_TOP50_ALIASES`): a matched row carries `ctid` and a
`ctdl` block, and the CER's industry record links the CTID to the Registry. All 50 are catalog rows. A row from the open-ended
sources carries a CTID only when its issuer is the Registry record's owner.

The weekly run still reads the issuers in `_issuers_watched` for changes. A licensing board or a non-IT issuer joins that
list when Sam names it; the run does not guess which of the 1,500 issuers matter.

The catalog is a dated snapshot: the CER it joins to (`credential_reference_data.js`)
is rebuilt every morning, so a committed catalog trails MAP by the days since
its `_inputs.cer_generated_at`. Rerun the builder before citing a count.

## Why an agent and not a scraper

The registries lag the issuers. On 2026-09-30 CareerOneStop carried no AWS AI
Practitioner (launched 2024), and the issuers had changed underneath MAP in ways
no registry recorded: Microsoft retired the AI-900 exam and AI-102 in June 2026,
Cisco renamed CyberOps Associate to CCNA Cybersecurity in February 2026, AWS
renamed SysOps Administrator to CloudOps Engineer in September 2025. Each issuer
publishes this on differently shaped pages that change without notice, so a
fixed scraper breaks on the first redesign. A reading agent with a written
standard does not. The deterministic sources keep their runner jobs; the agent
covers what only reading can.

## One run, in order

1. Read this page, then `industry_credential_watch.json` and
   `industry_credential_skills.json`. Note `_verified_on`.
2. **Issuers.** Re-read Sam's watchlist (`CPLBrain/03-professional/COMPETITIVE-WATCHLIST.md`,
   "AI Certification Providers") and add any provider it names to
   `_issuers_watched`. For each issuer in `_issuers_watched`, read its certification
   catalog and its retirement and what's-new pages for changes since
   `_verified_on`. **Nightly, a slice:** the 7 issuers whose `_issuers_read` date is oldest or missing; set each one's
   date as it is read. Add each new credential as a row with `evidence` (the URL
   seen). Mark a retirement `status: "retired"` with the date in `notes`. For a
   rename, give the new name its own row and list every old name in `formerly`;
   the builder routes the registry row and the MAP exhibit filed under the old
   name to it.
3. **Unverified rows.** Re-check up to 15 rows with `verified: false`. Confirm or
   leave them; never promote on a third-party page alone.
4. **Skills.** Harvest issuer-published skills for up to 25 credentials that
   have none, in this order: (a) credentials MAP has articulated, (b) emerging
   tech-giant credentials, (c) entry-level credentials. Record the top-level
   domains with the issuer's weights, up to five of the issuer's own
   sub-skill phrases each, `exam_version`, and `source_url`.
5. Run `python3 kb/_build_it_ai_credential_catalog.py`,
   `python3 kb/_diff_credential_watch.py --out kb/credential_watch_out/<date>.md` and
   `python3 kb/_build_exhibit_cert_links.py` (the exhibit-to-cert link reads the catalog's ids).
   When the catalog's row count moved, also run `python3 kb/_build_commons_status.py`: the Commons credentials card's
   counts are checked against the catalog (`tests/commons_credentials_card.test.js`, C7; #5055 failed `test` without it).
6. **No change** (the report says so and no skills were added): commit the watch
   file's `_issuers_read` dates and any `_issuers_unread` entries alone, on
   `claude/credential-watch-<date>`, in a PR titled *no change*, and end the run.
   The dates are what moves the slice (2026-12-16; before it, a no-change night
   left none and the next night could not tell what had been read).
7. **Change:** branch `claude/credential-watch-<date>`, commit the two reference
   files, the catalog and the report, open a PR whose body is the report, and
   follow the repo's branch policy (merge on a green `test`). If the GitHub PR
   tools are missing from the run, push the branch and stop: the committed
   report is the receipt, and the next interactive session opens the PR.
   **The queue session that ran it merges it** on a green `test` (the Monday routine could not, and S505 found #2257
   and #2468 a week and two days old).
8. **A material event** (a tech giant launched or retired an AI credential, or
   a credential MAP has articulated was renamed or retired) goes at the top of
   the PR body under *For the memory table*, and the queue session files the
   `cpl_memory` row itself (tag `credential-registry`).

## Guardrails

- **Evidence on every row.** The URL actually seen; the issuer's own domain
  wins. A row whose only support is a third-party page stays `verified: false`,
  and the builder holds unverified rows out of the catalog.
- **Never delete a row.** A retired credential is still evidence a student
  holds; the AI-102 holders are the worked example. Mark it retired.
- **A row whose `source` names a person is never overwritten** (CLAUDE.md
  Rule 8's spirit). Add a note and flag the conflict in the PR.
- **Never write to the CER or Supabase.** A renamed credential that MAP has
  articulated is a finding for the exhibit-canonicalization lane, reported in
  the PR body; curation stays human (CLAUDE.md Rule 10).
- **Budget per run:** 150 web searches, 25 skills harvests. A session holds 200
  web searches (`CLAUDE_CODE_MAX_WEB_SEARCHES_PER_SESSION`); the first build
  spent all 200 in one session.
- **CIP stays rule-assigned** (`CIP_RULES` in the builder, Sam's 2026-09-25
  "CIP sector is best" ruling). The agent does not vote a CIP. When the
  Credential Engine Registry API is live, its `instructionalProgramType` is the
  better source for a credential that carries one.

## The stall of 2026-11-16 to 2026-12-11, and the restart (Sam, 2026-12-16)

No run landed between #3353 (Nov 15) and #4703 (Dec 13). The cause was in the queue's instructions, never in a
workflow: step 10 ran only on single-session nights, every conductor run from 2026-11-17 held it
(`d-credential-watch-held-in-conductor-runs-s721`), and the first line saying so was the hunt row of 2026-12-12. From
Dec 12 it ran again in part: #4703 (Dec 13) and #4829 (Dec 15) landed, Dec 12 and 14 read issuers with no change and so
left no date, and on Dec 16 the session's permission check stopped the command that fetched the issuers' pages. Sam,
2026-12-16: *"Restart the nightly credential harvest (stalled since Nov 15)."* Step 10 now runs every UTC day,
conductor nights included, a no-change night lands its read dates, and an issuer that does not answer is recorded
under `_issuers_unread` ([`scheduled_sessions`](scheduled_sessions.md), step 10).

Seven issuers did not answer the session between Dec 12 and 15: EC-Council, Oracle and Snowflake (HTTP 403 from the
site), IBM, Salesforce and Google Cloud (a page cut short), and OpenAI and Anthropic (academy.openai.com and
academy.claude.com are outside the session's allowed hosts; adding them to the environment's network settings is
Sam's).

## The issuer link check (nightly, on a runner)

`.github/workflows/credential-link-check.yml` runs `kb/_check_credential_links.py` at 02:51 UTC and commits
`kb/reference/credential_link_checks.json` to `main` (Sam, 2026-12-16). A session cannot run it: on 2026-12-03 the
session's proxy refused 4,157 of 4,777 URLs, and on 2026-12-16 every host read NXDOMAIN from the sandbox; the script
writes nothing in either case. A night checks 1,500 URLs, at most 25 of one host, one request at a time a host and 2
seconds apart, HEAD then GET: first a 404 waiting for its second check, then a URL never checked, then the oldest
check. The run prints every URL it left for a later night with its reason, and a failing link keeps its line with
its status and date. The daily build's adoption page reads only `broken`. Guard:
`tests/credential_link_check_test.py`.

## The network

Still blocked on 2026-11-06 (S590, #2835): learn.snowflake.com (snowflake.com's certification page 404s), help.salesforce.com, trailheadacademy.salesforce.com and Meta's facebook.com Blueprint pages. Salesforce's 16 renames (2026-07-24) and 24 retirements (2027-02-01) wait on help.salesforce.com; Snowflake's rows stay unverified. On 2026-11-15 www.snowflake.com answered 403 and learn.snowflake.com did not resolve; blog.google, academy.openai.com and cert.eccouncil.org did not resolve either.

On 2026-09-30 the environment's network policy blocked the issuers' own pages,
so the first build confirmed most rows from search results quoting them. Sam
asked for the host list the same day. An allowlist that lets a run read the
issuers directly:

```
credentialengineregistry.org  credentialfinder.org  credentialengine.org
apps.credentialengine.org     www.careeronestop.org api.careeronestop.org
aws.amazon.com  docs.aws.amazon.com  d1.awsstatic.com
learn.microsoft.com  www.microsoft.com
grow.google  www.cloudskillsboost.google  www.coursera.org  coursera.org  www.credly.com
www.comptia.org  partners.comptia.org  www.nvidia.com
www.cisco.com  learningnetwork.cisco.com  www.netacad.com
www.isc2.org  www.isaca.org  www.giac.org  www.sans.org  www.eccouncil.org
education.oracle.com  mylearn.oracle.com  www.ibm.com  skillsbuild.org
trailhead.salesforce.com  www.databricks.com  www.snowflake.com  iapp.org
www.acenet.edu  credits.acenet.edu
```

Cloud.google.com and cccco.edu were already reachable. Sam added the hosts on 2026-09-30 (open-asks sheet 11,
card 9); the first Monday run is the first to read them, and its report says whether it could.

## The Credential Engine Registry API

The upgrade path, owned by Sam and Malone (2026-09-16). CTDL carries what this
agent reconstructs by reading: competencies (`ceasn:Competency` via
`ceterms:requires`), the CIP (`ceterms:instructionalProgramType`) and the
occupation (`ceterms:occupationType`). With a key stored as a repository secret,
a runner step in the `cos-authority-sync` pattern
([`playbook-runner-as-external-api-proxy`](../kb-notes/playbook-runner-as-external-api-proxy.md))
pulls it on a schedule, and the agent's job narrows to what the Registry has not
caught up with.

## Armed

**Now: step 10 of the CPL queue, nightly (2026-11-01, S541 on Sam's go).** The routine below is **disabled**
(`enabled=false`, history kept); it ran as a second session inside the queue's overnight window. To restore the
weekly run, `update_trigger` it with `enabled=true` and take step 10 out of the queue in the same PR.

The routine as it stood, armed 2026-09-30 on Sam's go, from the credential catalog side session. A
Claude Routine that starts a fresh session each run, in this environment:

- **Routine:** Industry credential watch, `trig_019tTcardPfntFz6ctWU9Jg1`
- **Schedule:** Mondays at 05:51 Pacific (`CRON_TZ=America/Los_Angeles 51 5 * * 1`);
  first run 2026-10-05
- **Prompt (stored):** read this page on `main` and follow it exactly; attach
  `CPL-Initiative/cpl-project-tracker` (push) and `samueltlee/CPLBrain` (read)
  with `add_repo` when the container lacks them; branch
  `claude/credential-watch-<date>`; no Supabase writes, no CER edits, no
  schedule changes.
- ⚠️ **It stores no claude.ai connectors** (the arming session held none to
  pass through), so a run has no Supabase. Step 8 routes around it. To give runs
  the Supabase connector, recreate the routine from the claude.ai Routines UI
  with the connector attached, and restore step 8's direct write.
- **Network:** until the allowlist above is applied, a run confirms rows from
  search results quoting the issuers, as the first build did.

Each run costs one session. A quiet week ends at step 6 with no commit. Pause or
change it with `update_trigger` (enabled=false keeps its history); never delete
and recreate it to change the prompt.
