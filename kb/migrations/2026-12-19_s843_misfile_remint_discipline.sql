-- declared-rows: public.kb_curation 1
-- The misfiled-subject re-mint (S843): the bot discipline rows on moving ids, set to the target discipline.
-- Sam, typed in session S843, 2026-12-19: 'Build with the check' (after S842's 'Build the fix and the renumbering plan'); every member course read first, kb/remint_dryrun/s843_member_check.json.
-- Applied after the merge (supabase-migrate.yml), in the same cron window as supabase-rekey.yml with
-- kb/misfile_remint_out/2026-12-19/apply/alias_map.json. Each row matches its old or its new key.
-- Privacy (Rule 10 a3): course ids and discipline names only.
-- ROLLBACK: kb/migrations/2026-12-19_s843_misfile_remint_discipline_rollback.sql

do $$ begin update public.kb_curation set value = 'Auto Body Technology' where course_id in ('AUTO M1296', 'AUTB M1296') and field = 'discipline' and value = 'Automotive Technology' and reviewer_email = 'mismint-s113@bot'; if not found then raise exception 'stale discipline row AUTO M1296'; end if; end $$;

-- Read back: expect 1 row(s):
--   select course_id, value from public.kb_curation where field = 'discipline' and course_id in ('AUTB M1296');
