-- ============================================================================
-- Open questions on a college's reading procedure carry a plain label (S880, 2026-12-28)
-- declared-rows: public.program_source_registry 2
-- declared-rows: public.program_source_registry_history 2
-- Applied through supabase-migrate.yml (kb/migrations/.apply), from main only, after the PR merges.
-- ROLLBACK: kb/migrations/2026-12-28_s880_open_questions_plain_label_rollback.sql
--
-- WHY: public pages show no person's name in an internal note or attribution (Sam, 2026-12-14). A reviewer's "Needs a
--   fix" on a program record files its note as an open question on the college's reading procedure
--   (program_source_registry.procedure -> open). That entry's `by` now reads "a curator"; its `verdict` id leads to the
--   full record in program_record_verdicts.
-- WHAT: (1) program_record_verdict_add writes the label, one value changed (chatbox/supabase_program_record_verdicts.sql
--   holds the same text); (2) the entries already filed take it: 10 entries on 2 colleges' rows, read live 2026-12-28
--   11:30Z (300 entries in all; the other 290 hold no `by`). No question, note, date, order or other column changes.
-- HISTORY: the registry's own trigger files each row as it stood, one history row an update, declared above. That table
--   answers no page. The rollback reads it.
-- GUARD (Rule 10): refuses if the function in place is not the text this file was written against (live, or as committed
--   with its one comment line) nor the text it leaves, or if an entry holds another label after the update. An entry at a
--   third college changes the declared count and rolls the whole file back. A row already labeled no longer matches.
-- PRIVACY / GOVERNANCE: same table, same writer, same reviewers; no new surface.
-- ============================================================================

do $$
begin
  if (select md5(prosrc) from pg_proc where oid = 'public.program_record_verdict_add(text, text, text, text, text)'::regprocedure)
     not in ('4776a03895b87947bf55d2a398022c4d', 'af5442d292e8a375174ae87a863b347c', 'cbc38c60018d4c8bcda98fa456c88343') then
    raise exception 'REFUSING: program_record_verdict_add changed since this file was written; read it again';
  end if;
end $$;

-- 1. The save.
create or replace function public.program_record_verdict_add(
  p_college text, p_control_number text, p_verdict text, p_note text, p_requirements_fp text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  r      public.program_requirement_records%rowtype;
  reg    public.program_source_registry%rowtype;
  who    text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  fp     text;
  after  boolean;
  vid    bigint;
  vat    timestamptz;
  proc   jsonb;
  filed  boolean := false;
begin
  if who = '' or not public.is_allowed_reviewer() then
    raise exception 'program_record_verdict_add: not an allowed reviewer' using errcode = '42501';
  end if;
  if p_verdict is null or p_verdict not in ('confirm', 'needs_fix') then
    raise exception 'program_record_verdict_add: the verdict is confirm or needs_fix' using errcode = '22023';
  end if;
  if p_verdict = 'needs_fix' and v_note is null then
    raise exception 'program_record_verdict_add: Needs a fix takes a note saying what should change' using errcode = '22023';
  end if;
  if v_note is not null and char_length(v_note) > 2000 then
    raise exception 'program_record_verdict_add: the note is longer than 2,000 characters' using errcode = '22001';
  end if;

  select * into r from public.program_requirement_records
   where college = p_college and control_number = p_control_number for update;
  if not found then
    raise exception 'program_record_verdict_add: no record for % %', p_college, p_control_number using errcode = 'P0002';
  end if;
  fp := public.program_record_fp(r.record);
  if p_requirements_fp is distinct from fp then
    raise exception 'program_record_verdict_add: the record changed since the page read it; reload it and read it again'
      using errcode = '40001';
  end if;

  after := p_verdict = 'confirm' and public.program_record_machine_pass(r.checks);
  insert into public.program_record_verdicts (college, control_number, verdict, note, requirements_fp, checked_after, by_email)
  values (p_college, p_control_number, p_verdict, v_note, fp, after, who)
  returning id, at into vid, vat;

  -- The trigger reads the verdict just logged and sets the same values.
  update public.program_requirement_records
     set checked = after,
         checked_by = case when after then who end,
         checked_at = case when after then vat end
   where college = p_college and control_number = p_control_number;

  if p_verdict = 'needs_fix' then
    select * into reg from public.program_source_registry where college = p_college for update;
    if found then
      proc := coalesce(reg.procedure, '{}'::jsonb);
      proc := proc || jsonb_build_object(
        'v', coalesce((proc->>'v')::int, 0) + 1,
        'hosts', coalesce(proc->'hosts', '[]'::jsonb),
        'open', coalesce(proc->'open', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
          'question', r.program_title || ' (' || r.control_number || '): a reviewer''s reading',
          'next', v_note,
          'by', 'a curator',
          'on', to_char(vat at time zone 'America/Los_Angeles', 'YYYY-MM-DD'),
          'verdict', vid)));
      perform public.program_source_procedure_set(p_college, proc,
        who || ' (Program records view, verdict ' || vid || ')',
        coalesce(md5(reg.procedure::text), 'none'));
      filed := true;
    end if;
  end if;

  return jsonb_build_object('id', vid, 'verdict', p_verdict, 'checked', after, 'by', who, 'at', vat,
                            'requirements_fp', fp, 'filed', filed);
end
$$;
revoke all on function public.program_record_verdict_add(text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.program_record_verdict_add(text, text, text, text, text) to authenticated, service_role;

-- 2. The entries already filed.
update public.program_source_registry r
   set procedure = jsonb_set(r.procedure, '{open}', (
         select jsonb_agg(case when e.v ? 'by' then jsonb_set(e.v, '{by}', '"a curator"') else e.v end order by e.i)
           from jsonb_array_elements(r.procedure -> 'open') with ordinality e(v, i)))
 where jsonb_path_exists(r.procedure, '$.open[*].by ? (@ != "a curator")');

-- 3. Read back.
do $$
declare n int;
begin
  select count(*) into n from public.program_source_registry r, lateral jsonb_path_query(r.procedure, '$.open[*].by') b
   where b #>> '{}' is distinct from 'a curator';
  if n > 0 then raise exception 'REFUSING: % open questions still hold another label', n; end if;
end $$;
