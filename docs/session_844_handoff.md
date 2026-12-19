# Session 844 handoff (from SkyKittiwake, S843) — EMERGENCY checkpoint

Next moniker: **SkyAuklet**. Written at the context emergency line (c1). Not refreshed: INDEX rebuild, To-Do feed, pipeline tab, kb/README, root README, lessons doc, kb-notes, vault note, lane files, cpl_memory rows, decision sheet. Do them first.

## In flight
- **PR #5134** (misfiled-subject re-mint apply, branch `claude/s843-misfile-remint-apply`): 123 moves after a check of every member course; 19 mixed + 2 wrong-target (SLPA M1042/M1043) held. Subscribed — re-subscribe. When `test` is green post "Ready for COBIx review on <head SHA>". After merge, before 06:17 UTC: dispatch `supabase-rekey.yml` with `alias_map_path=kb/misfile_remint_out/2026-12-19/apply/alias_map.json`; confirm `supabase-migrate.yml` ran `2026-12-19_s843_misfile_remint_discipline`; one live SELECT (no kb_curation rows on old ids; AUTB M1296 discipline = Auto Body Technology) recorded on the receipt.
- **Follow-ups after #5134:** pile-mint guard (`kb/_pile_mint_dryrun.py` routes i–iii need title/TOP check; flags <85 still vote; `subject_discipline_map.json` DA/APPR/WLD/ES/AMT/BOT/CAT/WS/FT collisions) and `kb/_content_remint_apply.py` `course_discipline` (lines ~17, 245–250) filing by local code alone. Source: COBIx's mismint trace (root causes: 07c04801a, 0bfc6945b/ceb905253, b0e5d0dfb/e5e20cbf4, 449c655e00).
- **SLPA M1042/M1043:** COBIx says dental-assisting clinicals; S843 read speech-language (TOP 1220). Held; settle from the Cerritos catalog.

## Sam's decisions this session
- "Build with the check" — re-mint applies only groups whose member courses agree.
- **"Start Phase 1"** of the memory simplification (no new store; don't reorganize old vault folders; kb/ is not memory). Phase 1, not started in code: (a) generator `kb/_export_cpl_memory_md.py` writing `docs/memory/cpl_memory.md` from live verified rows grouped by workstream tag with a TOC, proposed as a count + Memory tab link, run on main by a workflow with the DB secret (high-risk); (b) one front door: "Start here" block in `docs/INDEX.md`, `CPLBrain/index.md` links to it and drops "MAP Initiative" wording, §11 stays pointers; (c) backlog triage dry run with counts + receipt (4,605 rows: 2,987 proposed, 1,491 verified). Phases 2–3 wait for Sam's go.
- Security: Sam's `/workspace/kb-repo` remote may hold a GitHub token; not on this machine. Advised revoke, reset remote, `gh` sign-in.

## Sam's steer on memory status (S843, after the checkpoint)
Sam worried that "verified" depends on his review, which he has not done in a while, so triage could downgrade legitimate unverified rows. He likened it to the Commons, where the human-curated qualifier created unintended blockers and was decoupled. Plan change for Phase 1: no auto-stale by age; triage is count-only; the mirror shows proposed rows labeled; a session may verify a row it checks against code or data, naming itself in `verified_by`; "a person checked it" becomes a qualifier (who verified), never a gate on use. Person-verified rows stay protected (Rule 8).
