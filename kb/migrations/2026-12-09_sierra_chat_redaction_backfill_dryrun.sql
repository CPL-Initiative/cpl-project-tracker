-- Sierra chat redaction backfill, DRY RUN (#4439; Sam, 2026-12-09 5:31 AM PT, ruling 4: scrub existing rows now, with a
-- dry-run count first and a receipt). READ ONLY: it writes nothing and is never named in kb/migrations/.apply.
-- Run it as read-only SQL after 2026-12-09_sierra_chat_quota_and_privacy.sql has applied (that file creates
-- public.sierra_redact_pii), and post the counts on #4439. Counts only: no question, answer or note text is returned.
-- The counts become the exact declared-rows lines of the backfill migration, written after this runs.
select json_agg(json_build_object('tbl', tbl, 'rows_total', rows_total, 'rows_to_scrub', rows_to_scrub)) from (
  select 'chat_interactions' as tbl,
         count(*) as rows_total,
         count(*) filter (where question is distinct from public.sierra_redact_pii(question)
                             or response is distinct from public.sierra_redact_pii(response)) as rows_to_scrub
    from public.chat_interactions
  union all
  select 'sierra_feedback',
         count(*),
         count(*) filter (where question is distinct from public.sierra_redact_pii(question)
                             or response is distinct from public.sierra_redact_pii(response)
                             or note     is distinct from public.sierra_redact_pii(note))
    from public.sierra_feedback
) t;
