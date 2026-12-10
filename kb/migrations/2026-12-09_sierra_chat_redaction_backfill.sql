-- declared-rows: public.chat_interactions 8132
-- declared-rows: public.sierra_feedback 90
--
-- Sierra chat redaction backfill: a one-time scrub of the rows already stored (Sam, 2026-12-09 5:31 AM PT, ruling 4,
-- relayed by COBIx on #4439: "scrub existing rows now ... in its own migration, with a dry-run count first and a
-- receipt"; Sam again in S789, 2026-12-10: "Already decided Dec 9 ... Go."). It runs the same public.sierra_redact_pii()
-- the insert and update triggers use over existing rows of BOTH chat_interactions and sierra_feedback, and writes a
-- receipt of COUNTS ONLY (no text). Drafted by COBIx on #4439; S789 filled the counts and secured the backup.
--
-- The counts are exact (an UPDATE cannot use `max`): the dry run (..._backfill_dryrun.sql), read 2026-12-10 at 12:5xZ
-- and again at 13:2xZ (S789), gave chat_interactions 8,132 of 11,762 rows and sierra_feedback 90 of 622. They hold
-- still: a row written since #4451's triggers is scrubbed as it is written. Re-run the dry run just before the apply;
-- the runner rolls the whole file back if the rows touched differ.
--
-- What the scrub changes (S789's pattern count, no text read): every match is in Sierra's own answers. 15,017 email
-- addresses she gave out as contacts (14,439 .edu, 6,170 of them rccd.edu; 568 calbright.org), 11 phone-like and one
-- long number. No question and no feedback note matched any of the five patterns.
--
-- The runner's backup. The runner copies every row this UPDATE touches into <table>_backup_m<version> before it
-- changes (docs/reference/data_write_rollback.md, "A backup first"), so that copy holds the text as it was BEFORE the
-- scrub. It is created in public by postgres, whose default privileges grant anon and authenticated select; the
-- ensure_rls event trigger turns RLS on with no policy, so neither reads a row (S789 checked: the six backup tables
-- live on 2026-12-10 all have RLS on). This file also revokes every privilege on its own backup from public, anon and
-- authenticated, so the copy is readable by the service role alone until it is dropped. Per Sam's 5:39 AM PT ruling
-- the backup is deleted after this file's receipt shows 0 rows left unscrubbed, so no unscrubbed copy outlives the
-- scrub; the runner refuses a drop of a table that existed before a file, so that delete is its own step.
--
-- No undo: the removed text is gone by design once the backup is dropped (an undo would restore it). Until then:
--   update public.chat_interactions t set question = b.question, response = b.response
--     from public.chat_interactions_backup_m<version> b where b.id = t.id;   (and sierra_feedback by id)
-- which the triggers would scrub again, so the undo is real only with the triggers disabled.

create table if not exists public.sierra_redaction_backfill_receipt (
  id bigserial primary key,
  ran_at timestamptz not null default now(),
  migration text not null,
  chat_interactions_rows_scrubbed integer not null,
  sierra_feedback_rows_scrubbed integer not null,
  chat_interactions_rows_left_unscrubbed integer not null,
  sierra_feedback_rows_left_unscrubbed integer not null
);
alter table public.sierra_redaction_backfill_receipt enable row level security;
revoke all on public.sierra_redaction_backfill_receipt from public, anon, authenticated;
revoke all on sequence public.sierra_redaction_backfill_receipt_id_seq from public, anon, authenticated;
grant select, insert on public.sierra_redaction_backfill_receipt to service_role;
grant usage on sequence public.sierra_redaction_backfill_receipt_id_seq to service_role;

do $$
declare n_chat integer; n_fb integer; left_chat integer; left_fb integer; r record;
begin
  -- The runner's backup tables for this file: readable by the service role alone.
  for r in select n.nspname, c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and c.relkind = 'r'
              and (c.relname like 'chat\_interactions\_backup\_m%' or c.relname like 'sierra\_feedback\_backup\_m%') loop
    execute format('alter table %I.%I enable row level security', r.nspname, r.relname);
    execute format('revoke all on %I.%I from public, anon, authenticated', r.nspname, r.relname);
  end loop;

  update public.chat_interactions
     set question = public.sierra_redact_pii(question),
         response = public.sierra_redact_pii(response)
   where question is distinct from public.sierra_redact_pii(question)
      or response is distinct from public.sierra_redact_pii(response);
  get diagnostics n_chat = row_count;

  update public.sierra_feedback
     set question = public.sierra_redact_pii(question),
         response = public.sierra_redact_pii(response),
         note     = public.sierra_redact_pii(note)
   where question is distinct from public.sierra_redact_pii(question)
      or response is distinct from public.sierra_redact_pii(response)
      or note     is distinct from public.sierra_redact_pii(note);
  get diagnostics n_fb = row_count;

  select count(*) into left_chat from public.chat_interactions
   where question is distinct from public.sierra_redact_pii(question)
      or response is distinct from public.sierra_redact_pii(response);
  select count(*) into left_fb from public.sierra_feedback
   where question is distinct from public.sierra_redact_pii(question)
      or response is distinct from public.sierra_redact_pii(response)
      or note     is distinct from public.sierra_redact_pii(note);

  -- COBIx #4500 note (a): fail rather than record a partial scrub. The raise rolls back the whole file, receipt included.
  if left_chat > 0 or left_fb > 0 then
    raise exception 'sierra redaction backfill left % chat and % feedback rows unscrubbed; nothing applied', left_chat, left_fb;
  end if;

  insert into public.sierra_redaction_backfill_receipt
    (migration, chat_interactions_rows_scrubbed, sierra_feedback_rows_scrubbed,
     chat_interactions_rows_left_unscrubbed, sierra_feedback_rows_left_unscrubbed)
  values ('2026-12-09_sierra_chat_redaction_backfill', n_chat, n_fb, left_chat, left_fb);
end $$;

-- Read-back (counts only): select * from public.sierra_redaction_backfill_receipt order by id desc limit 1;
-- The two *_left_unscrubbed columns are always 0: the file raises otherwise.
