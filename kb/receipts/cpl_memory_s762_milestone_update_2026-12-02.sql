-- S762 (SkyShearwater), 2026-12-02 ~01:52Z: one guarded UPDATE to cpl_memory, asked for by COBIx's review of #4062
-- and Sam's relay ("the live milestone memory row says 'Open: #4061, #4057' ... it needs its own update").
-- The row is session-sourced (source docs/session_762_handoff.md, verified_by null), so CLAUDE.md Rule 8's
-- human-sourced guard does not apply. Applied through the Supabase connector; one row changed.
--
-- Before (summary ended):  ... COBIx's plan is in the vault. Open: #4061 (PR 18), #4057 (PR S).
-- After  (summary ends):   ... COBIx's plan is in the vault. #4061, #4057 merged in S762.
--
-- Applied:
update public.cpl_memory set summary = 'S761 (SkyKittiwake, Sam''s session, 2026-12-01) merged #4052, #4053, #4054 (the fast job''s three faults), #4048, #4047 (Commons data built on main), #4038, #4039, #4041, #4040, #4050, #4051, #4056 (sweep report), #4058 (fixes-main), #4060 (PR 1, applied by run 46772133834). COBIx''s plan is in the vault. #4061, #4057 merged in S762.'
  where slug = 'm-s761-hidden-blockers-sweep' and summary like '%Open: #4061 (PR 18), #4057 (PR S).';
--
-- UNDO (restores the before-value exactly):
-- update public.cpl_memory set summary = 'S761 (SkyKittiwake, Sam''s session, 2026-12-01) merged #4052, #4053, #4054 (the fast job''s three faults), #4048, #4047 (Commons data built on main), #4038, #4039, #4041, #4040, #4050, #4051, #4056 (sweep report), #4058 (fixes-main), #4060 (PR 1, applied by run 46772133834). COBIx''s plan is in the vault. Open: #4061 (PR 18), #4057 (PR S).'
--   where slug = 'm-s761-hidden-blockers-sweep' and summary like '%#4061, #4057 merged in S762.';
