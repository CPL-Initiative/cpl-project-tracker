-- 2026-12-26 (S879): students per credential are saved every night.
--
-- WHY. Sam, 2026-12-26: "yes, let's save students by credential daily". A daily count is already kept statewide and by college, and none by
-- credential. Each load refills map_student_credit, so a night that is not counted cannot be counted later.
-- WHAT. (1) map_credential_students_daily: per load, one row for each credential with at least one student, under the title it had that night.
-- (2) save_map_credential_students_daily(), which the load script calls right after the promotion (kb/_sync_map_custom_reports.py). A rerun
-- of a night writes that night again and leaves every other night alone. (3) The first set, for the latest load.
-- WHO. The jobs write it and approved reviewers read it, as with map_dash_student_totals_daily. It holds true counts, so a page shows "<10"
-- for a small one (docs/kb-notes/adr-student-detail-aggregate-disclosure-control.md). NOTHING HERE TOUCHES A STUDENT ROW.
-- ROLLBACK: kb/migrations/2026-12-26_s879_students_per_credential_daily_rollback.sql

create table if not exists public.map_credential_students_daily (
  load_date              date not null,
  unified_title          text not null,
  students               int  not null check (students > 0),   -- distinct students whose record holds the credential
  students_applied       int  not null default 0,              -- of those, with units applied
  students_transcribed   int  not null default 0,              -- of those, with units on the transcript
  colleges_with_students int  not null,
  potential_units        numeric,
  applied_units          numeric,
  transcribed_units      numeric,
  loaded_at              timestamptz not null default now(),
  primary key (load_date, unified_title)
);
comment on table public.map_credential_students_daily is
  'Students per credential, one row per credential with at least one student per nightly load (Sam, 2026-12-26). True counts: a page shows <10 for a small one. The title is the one it had that night; kb/exhibits_related.json holds its earlier names.';

alter table public.map_credential_students_daily enable row level security;
drop policy if exists map_credential_students_daily_read on public.map_credential_students_daily;
create policy map_credential_students_daily_read
  on public.map_credential_students_daily for select to authenticated using (public.is_allowed_reviewer());
revoke all on public.map_credential_students_daily from public, anon, authenticated;
grant select on public.map_credential_students_daily to authenticated;
grant select, insert, update, delete on public.map_credential_students_daily to service_role;

create or replace function public.save_map_credential_students_daily()
returns jsonb language plpgsql security definer
  set search_path = public
  set statement_timeout = '300s'
as $$
declare d date; n int; had int;
begin
  -- The night the student rows came in, in Pacific time, as map_dash_student_totals_daily dates it. A later call by hand files under the same night.
  select (max(loaded_at) at time zone 'America/Los_Angeles')::date into d
    from map_data_loads where table_name = 'map_custom_report_promote';
  if d is null then raise exception 'students per credential: no promoted load is on file, so nothing is saved'; end if;
  delete from map_credential_students_daily where load_date = d;
  get diagnostics had = row_count;
  insert into map_credential_students_daily (load_date, unified_title, students, students_applied, students_transcribed,
                                             colleges_with_students, potential_units, applied_units, transcribed_units)
  select d, k.unified_title, count(distinct m.student_key),
         count(distinct m.student_key) filter (where m.applied_credits > 0),
         count(distinct m.student_key) filter (where m.transcribed_credits > 0),
         count(distinct m.college_id), sum(m.potential_credits), sum(m.applied_credits), sum(m.transcribed_credits)
    from map_student_credit m join map_exhibit_credential k on k.exhibit_id = m.exhibit_id
   group by k.unified_title having count(distinct m.student_key) > 0;
  get diagnostics n = row_count;
  if n = 0 then raise exception 'students per credential: no credential has a student, so the night of % keeps what it had', d; end if;
  return jsonb_build_object('load_date', d, 'credentials', n, 'written_over', had);
end $$;
revoke all on function public.save_map_credential_students_daily() from public, anon, authenticated;
grant execute on function public.save_map_credential_students_daily() to service_role;

select public.save_map_credential_students_daily();
