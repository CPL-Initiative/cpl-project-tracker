-- ============================================================================
-- Library: "COCI" leaves the Library's visitor-facing summaries (S804 SkyGrebe, 2026-12-13)
-- declared-rows: public.cpl_library 14
-- Applied through supabase-migrate.yml (kb/migrations/.apply), from main only, after the PR merges. Re-runnable: a row
-- already reworded no longer matches.
--
-- WHY: Sierra must never say "COCI" to a visitor (#4697, #4716; the ban is now in the always-sent NAMING_RULE). Smoke
--   17 failed because she read "COCI programs" off a Library page's summary. The sierra-false-absences lane's NEXT:
--   reword the public CPL Opportunity text. Live read 2026-12-13 ~18:00Z: 14 rows carry it in summary or
--   public_summary, every one last written by a bot (12 cpl-opportunity-*-visual, library-s509@bot;
--   ell-iet-cpl-starting-points, library-skybackflip@bot; ell-healthcare-pathways-cpl-starting-points-mw9tepdk,
--   library-hp-s796n@bot).
--
-- WHAT: two exact phrases, in summary and public_summary only.
--   "'s COCI programs and courses"        -> "'s programs and courses"
--   "read from the MAP platform and COCI" -> "read from the MAP platform and the state's course inventory"
-- GUARD (Rule 10): only a row whose updated_by ends in @bot (a person's save is never touched) and whose text still
--   holds the phrase; at most 14 rows. updated_by becomes library-coci-s804@bot.
-- UNDO: the history trigger files each row as it was in cpl_library_history; the rollback file restores the two
--   phrases on the cohort's rows.
-- PRIVACY / GOVERNANCE: wording only; no new write surface (the same column, the same writer class).
-- ============================================================================

do $$
declare n int;
begin
  select count(*) into n from public.cpl_library
   where updated_by like '%@bot'
     and (summary::text like '%''s COCI programs and courses%' or public_summary like '%''s COCI programs and courses%'
          or summary::text like '%read from the MAP platform and COCI%' or public_summary like '%read from the MAP platform and COCI%');
  if n > 14 then
    raise exception 'REFUSING: % rows match, more than the 14 declared', n;
  end if;
end $$;

update public.cpl_library
   set summary = replace(replace(summary, '''s COCI programs and courses', '''s programs and courses'),
                         'read from the MAP platform and COCI', 'read from the MAP platform and the state''s course inventory'),
       public_summary = replace(replace(public_summary, '''s COCI programs and courses', '''s programs and courses'),
                         'read from the MAP platform and COCI', 'read from the MAP platform and the state''s course inventory'),
       updated_by = 'library-coci-s804@bot'
 where updated_by like '%@bot'
   and (summary like '%''s COCI programs and courses%' or public_summary like '%''s COCI programs and courses%'
        or summary like '%read from the MAP platform and COCI%' or public_summary like '%read from the MAP platform and COCI%');
