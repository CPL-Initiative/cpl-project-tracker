-- The rollback of kb/migrations/2026-12-19_s843_misfile_remint_discipline.sql: each discipline row back to its before-value.

update public.kb_curation set value = 'Automotive Technology' where course_id in ('AUTO M1296', 'AUTB M1296') and field = 'discipline' and value = 'Auto Body Technology' and reviewer_email = 'mismint-s113@bot';
