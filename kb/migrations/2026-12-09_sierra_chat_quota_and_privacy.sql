-- Sierra (cpl-chat) hardening, part 1 (#4439): a durable daily quota, and redaction of personal details on the chat logs.
-- Proposed by COBIx on #4439; Sam's rulings of 2026-12-09 5:31 AM PT (relayed on #4439): 600 turns a day statewide and
-- 150 per IP hash; chat text kept 90 days with personal details scrubbed by triggers on BOTH chat_interactions and
-- sierra_feedback. Applies through kb/migrations/.apply on main only. Writes no rows, so it carries no declared-rows line.
--
-- 1. public.chat_quota + chat_quota_take(): an atomic per-IP and statewide daily turn counter. Service role only. The
--    IP is stored only as a salted per-day digest the edge function computes; the raw address never reaches here.
-- 2. public.sierra_redact_pii() + BEFORE INSERT/UPDATE triggers on chat_interactions and sierra_feedback, so every
--    writer (the edge function under the service key, the anon INSERT policy on chat_interactions, the SECURITY
--    DEFINER sierra_feedback_upsert RPC) is redacted by the database. Both tables run the same function, so a question
--    in a feedback row still equals its chat_interactions twin (sierra_training.js joins them on the normalized
--    question text) and the Gap Miner reads the same columns it read before.
-- 3. A created_at index on chat_interactions (the Gap Miner reads newest-first; retention deletes by age).
--
-- Grants (CLAUDE.md Rule 10 (b2)): every function here is revoked from public, anon and authenticated and granted to
-- service_role by name. The two trigger functions are SECURITY DEFINER so a trigger fired by an anon or authenticated
-- writer can call sierra_redact_pii without that role holding EXECUTE on it; they set search_path = '' and name every
-- object by schema.
--
-- Retention (90 days) is its own file, 2026-12-09_sierra_chat_retention.sql. The one-time scrub of rows stored before
-- this file is a follow-up migration after its dry run (2026-12-09_sierra_chat_redaction_backfill_dryrun.sql).
-- Undo: 2026-12-09_sierra_chat_quota_and_privacy_rollback.sql. Re-runnable.

-- ── 1. Daily quota ──────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists public.chat_quota (
  day   date    not null,
  scope text    not null check (scope in ('ip', 'global')),
  key   text    not null check (char_length(key) between 1 and 64),  -- a salted digest for 'ip', 'all' for 'global'
  turns integer not null default 0 check (turns >= 0),
  primary key (day, scope, key)
);
alter table public.chat_quota enable row level security;   -- no policy: anon and authenticated read and write nothing
revoke all on public.chat_quota from public, anon, authenticated;
grant select, insert, update, delete on public.chat_quota to service_role;

-- Returns 'ok', 'ip' or 'global'. One statement each, in one transaction: the per-IP row is taken first, then the
-- statewide row; if the statewide row refuses, the IP turn is handed back, so a refused turn costs nothing. A row at
-- its limit is left untouched (the conflict update's WHERE fails and RETURNING yields no row).
create or replace function public.chat_quota_take(
  p_day date, p_ip_hash text, p_ip_limit integer, p_global_limit integer
) returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare v integer;
begin
  if p_day is null or p_ip_hash is null or p_ip_limit is null or p_global_limit is null
     or p_ip_limit < 1 or p_global_limit < 1 then
    raise exception 'invalid quota arguments';
  end if;

  insert into public.chat_quota as q (day, scope, key, turns) values (p_day, 'ip', p_ip_hash, 1)
  on conflict (day, scope, key) do update set turns = q.turns + 1 where q.turns < p_ip_limit
  returning q.turns into v;
  if v is null then return 'ip'; end if;

  v := null;
  insert into public.chat_quota as q (day, scope, key, turns) values (p_day, 'global', 'all', 1)
  on conflict (day, scope, key) do update set turns = q.turns + 1 where q.turns < p_global_limit
  returning q.turns into v;
  if v is null then
    update public.chat_quota set turns = turns - 1 where day = p_day and scope = 'ip' and key = p_ip_hash;
    return 'global';
  end if;
  return 'ok';
end $$;
revoke all on function public.chat_quota_take(date, text, integer, integer) from public, anon, authenticated;
grant execute on function public.chat_quota_take(date, text, integer, integer) to service_role;

-- ── 2. Redaction ────────────────────────────────────────────────────────────────────────────────────────────────
-- Emails, SSN-like, phone-like and student-ID-like strings become [email], [ssn], [phone] and [id]. Names and street
-- addresses cannot be found by pattern and stay; the chat page's own words carry that half. Order matters: email
-- first, then SSN before phone before the long-number rules. Course codes (CIS 72), TOP codes (0948.00) and years
-- never reach seven digits, so they pass. An institutional address in an answer (map@rccd.edu) is redacted too: a
-- pattern cannot tell a student's .edu address from a college's.
create or replace function public.sierra_redact_pii(p text) returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case when p is null then null else
    regexp_replace(
    regexp_replace(
    regexp_replace(
    regexp_replace(
    regexp_replace(p,
      '[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+', '[email]', 'g'),
      '\m\d{3}[ -]\d{2}[ -]\d{4}\M', '[ssn]', 'g'),
      '(\+?1[ .-]?)?\(?\m\d{3}\M\)?[ .-]?\m\d{3}\M[ .-]\m\d{4}\M', '[phone]', 'g'),
      '\m\d{10,11}\M', '[phone]', 'g'),
      '\m[A-Za-z]{0,2}\d{7,9}\M', '[id]', 'g')
  end
$$;
revoke all on function public.sierra_redact_pii(text) from public, anon, authenticated;
grant execute on function public.sierra_redact_pii(text) to service_role;

create or replace function public.chat_interactions_redact() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.question := public.sierra_redact_pii(new.question);
  new.response := public.sierra_redact_pii(new.response);
  return new;
end $$;
revoke all on function public.chat_interactions_redact() from public, anon, authenticated;
grant execute on function public.chat_interactions_redact() to service_role;

create or replace function public.sierra_feedback_redact() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.question := public.sierra_redact_pii(new.question);
  new.response := public.sierra_redact_pii(new.response);
  new.note     := public.sierra_redact_pii(new.note);
  return new;
end $$;
revoke all on function public.sierra_feedback_redact() from public, anon, authenticated;
grant execute on function public.sierra_feedback_redact() to service_role;

drop trigger if exists chat_interactions_redact on public.chat_interactions;
create trigger chat_interactions_redact
  before insert or update of question, response on public.chat_interactions
  for each row execute function public.chat_interactions_redact();

drop trigger if exists sierra_feedback_redact on public.sierra_feedback;
create trigger sierra_feedback_redact
  before insert or update of question, response, note on public.sierra_feedback
  for each row execute function public.sierra_feedback_redact();

-- ── 3. Index ────────────────────────────────────────────────────────────────────────────────────────────────────
create index if not exists chat_interactions_created_at_idx on public.chat_interactions (created_at desc);
