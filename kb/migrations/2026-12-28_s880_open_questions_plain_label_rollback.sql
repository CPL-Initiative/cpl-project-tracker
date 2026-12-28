-- ROLLBACK of kb/migrations/2026-12-28_s880_open_questions_plain_label.sql (S880): the save writes what it wrote before, and each row whose
-- procedure still stands as that file left it takes back the copy the registry's own trigger filed. A row written since stays.
-- Per docs/reference/data_write_rollback.md, read live first and set the declared counts to the rows still as written (2 when none changed).
-- declared-rows: public.program_source_registry 2
-- declared-rows: public.program_source_registry_history 2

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
          'by', who,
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

with was as (
  select distinct on (h.college) h.college, h.old_row -> 'procedure' as procedure
    from public.program_source_registry_history h
   where jsonb_path_exists(h.old_row -> 'procedure', '$.open[*].by ? (@ != "a curator")')
   order by h.college, h.id desc
)
update public.program_source_registry r
   set procedure = was.procedure
  from was
 where r.college = was.college
   and r.procedure = jsonb_set(was.procedure, '{open}', (
         select jsonb_agg(case when e.v ? 'by' then jsonb_set(e.v, '{by}', '"a curator"') else e.v end order by e.i)
           from jsonb_array_elements(was.procedure -> 'open') with ordinality e(v, i)));
