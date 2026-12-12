---
title: "My CPL Stories / the team's story manager — lane state"
created: 2026-12-12
updated: 2026-12-12
tags: [reference, roadmap-lane, library, my-cpl-stories]
kb-status: internal
obsidian-folder: cpl-project-tracker/reference/lanes
related:
  - "[[CLAUDE]]"
  - "[[library]]"
---

# My CPL Stories / the team's story manager

**What this lane is:** the student stories the CPL Initiative tells (the 37 on the public My CPL Story page and the
funding page's hero), kept in one Supabase table and managed from a COBI tab by the team. Sam owns it; Kristen uses it
most. Split out of the [Library lane](library.md) at S801. Lessons: [`library_lessons`](../../library_lessons.md),
*S800* and *S801*.

## Status

🔨 **In progress (S801, 2026-12-12).**

**DECIDED (Sam, 2026-12-12, S801, in session): the manager is a COBI tab behind the team phrase or a magic link.**
*"add it as a cobi view accessible from the side menu to team phrase on majic link only"*. **The PII fields are held:**
*"gray out the pii collecting fields so we can't store data there yet (full name, email)"*; the release form is held
with them. **"Keep Garet":** the MAP website spelling stands; the funding page's story names all match the MAP website.

- **The table (#4676, merged; `.apply` #4683, supabase-migrate run 49038800406):** `cpl_stories` and
  `cpl_stories_history`; RLS `team_pass_ok()` or `is_allowed_reviewer()`; no delete. Checks: `display_name` is a
  first name and a last initial (a suffix such as ", Jr." allowed), and no email anywhere in a row. Live read 23:15Z:
  34 columns, 0 rows. Guard `tests/cpl_stories_schema_test.py`.
- **The seed (#4677, 37 stories, cohort `cpl-stories-s801@bot`; undo: delete where the cohort matches):** COBIx
  blocked the first head for 8 full student names in `full_story`; fixed on 350b3fd9 (the published form, and the
  builder refuses a surname); COBIx No blockers on 350b3fd9; ready 23:14Z. **NEXT:** after it merges, a `.apply` PR
  for `kb/migrations/2026-12-12_s801_cpl_stories_seed.sql` (name `s801_cpl_stories_seed`), then one live count
  reading 37, recorded on the receipt.
- **The tab (#4679, low-risk, ready 23:14Z):** `cpl_stories.js`, in the side menu after Library, the held fields
  disabled, a `ui_pass` ledger row. **NEXT:** merges on a green `test`. Not ported from the mock: *Bring in from the
  MAP website*, the *Shown in* toggles, the public permission page.
- **The mock** (https://claude.ai/artifact/KpVy7wMJdSxKuZJCKNN1J1) gained the *My CPL Story in MAP* flow board at
  S801; the matthewh and johnr web cards were mislinks and are now unlinked (CPLBrain#989, merged).

**My CPL Stories manager mock (S800, 2026-12-12; https://claude.ai/artifact/KpVy7wMJdSxKuZJCKNN1J1, record `my-cpl-stories-manager-mock`, draft, seen by the team; source `CPLBrain/04-projects/cpl-initiative/my-cpl-stories/`).** Full and short story, a 1 to 5 feature rating, photo framing, the signature chip, names, permission and release fields, and a second board for the public permission page. **DECIDED (Sam, 2026-12-12, in session):** Sam owns it and Kristen uses it most (*"you can list me as owner"*); names follow the MAP website spelling first, then the deck; the feature rating is a number 1 to 5, team only (*"the stars should never be shown to the public"*); the public permission page is held over student PII and stays in the team library (*"that's a line i have to think about crossing"*). The S799 handoff's Sam "hold ruling" was wrong (Sam: *"i don't recall ruling on that"*).

## Next

- #4677 merges, then its `.apply` PR and the live count of 37.
- #4679 merges.
- The release wording needs the Chancellor's Office's review before any release field opens.
- The public permission page and the held PII fields (full name, email, release form) stay held until Sam decides
  to collect student contact data.
- The Pasadena City College example page is unread (pasadena.edu is off the allowlist).
- Later, from the mock: *Bring in from the MAP website* and the *Shown in* toggles.
