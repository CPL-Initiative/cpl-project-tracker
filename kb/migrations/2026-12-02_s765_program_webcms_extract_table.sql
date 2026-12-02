-- public.program_webcms_extract: a college's WebCMS programs-of-study extract, one row per program and award, as
-- evidence beside COCI and the program record (S765, 2026-12-02).
--
-- COBIx's load note, relayed by Sam on 2026-12-02 ("nothing needed from Sam"): Pedro's Mt. SAC WebCMS extract loads
-- INSERT-only into a new table, since no live table holds it and the existing ones cannot take it without an UPDATE
-- (program_requirement_records is keyed on (college, control_number) and already holds most of its control numbers;
-- coci_college_programs is COCI's own). The Programs bot owns the area and may change the shape; the table stays
-- insert-only, and nothing that fills it writes program_requirement_records, coci_college_programs or course_outcomes.
-- A row here never sets a program's status, award, units or outcomes.
--
-- Key: (college, fingerprint), the md5 of college | zero-padded control number | program type | approved date |
-- title (kb/_program_webcms_extract.py), so a rerun adds nothing. control_number repeats across a program's awards
-- and may be null.
--
-- Governance: service role only. RLS on with no policy; every grant revoked from public, anon and authenticated, and
-- the service role granted select and insert by name. No function, no sequence. Curriculum data with no student or
-- staff detail; mapped in kb/governance_surface_map.json under table:program_webcms_extract.
--
-- Apply: first, alone (kb/migrations/.apply names this file, then the load
-- kb/migrations/2026-12-02_s765_mtsac_webcms_pos_load.sql, since the runner fills a table only from a second file).
-- Rollback: kb/migrations/2026-12-02_s765_program_webcms_extract_table_rollback.sql (drops the table only while it
-- holds no rows; it runs through the connector, since the runner refuses a drop).

create table if not exists public.program_webcms_extract (
  college             text not null,
  control_number      text check (control_number is null or control_number ~ '^[0-9]{5}$'),
  program_title       text not null,
  program_type        text,
  coci_award          text,
  row_class           text not null check (row_class in ('agree', 'coci_award_null', 'award_conflict', 'not_in_coci',
                                                         'no_control_number')),
  webcms_status       text,
  approved_date       date,
  top_code            text check (top_code is null or top_code ~ '^[0-9]{6}$'),
  cip_code            text check (cip_code is null or cip_code ~ '^[0-9]{6}$'),
  soc_code            text,
  program_goal        text,
  units_min           numeric,
  units_max           numeric,
  goals_objectives    text,
  catalog_description text,
  plo_text            text,
  developed_slo       text,
  slo_link            text,
  fingerprint         text not null check (fingerprint ~ '^[0-9a-f]{32}$'),
  source_sha256       text not null check (source_sha256 ~ '^[0-9a-f]{64}$'),
  confidence          smallint not null check (confidence between 0 and 100),
  flags               text[] not null default '{}',
  read_run            bigint not null,
  loaded_at           timestamptz not null default now(),
  primary key (college, fingerprint)
);

create index if not exists program_webcms_extract_cn_idx on public.program_webcms_extract (college, control_number);
create index if not exists program_webcms_extract_run_idx on public.program_webcms_extract (college, read_run);

comment on table public.program_webcms_extract is
  'A college''s WebCMS programs-of-study extract, one row per program and award, insert-only evidence beside COCI and '
  'the program record (S765). Never sets a program''s status, award, units or outcomes. Service role only.';

alter table public.program_webcms_extract enable row level security;
revoke all on table public.program_webcms_extract from public, anon, authenticated;
grant select, insert on table public.program_webcms_extract to service_role;

do $$
begin
  if not has_table_privilege('service_role', 'public.program_webcms_extract', 'insert')
     or not has_table_privilege('service_role', 'public.program_webcms_extract', 'select') then
    raise exception 'program_webcms_extract: the service role must hold select and insert';
  end if;
  if has_table_privilege('anon', 'public.program_webcms_extract', 'select')
     or has_table_privilege('authenticated', 'public.program_webcms_extract', 'select')
     or has_table_privilege('anon', 'public.program_webcms_extract', 'insert')
     or has_table_privilege('authenticated', 'public.program_webcms_extract', 'insert') then
    raise exception 'program_webcms_extract: anon and authenticated must hold nothing';
  end if;
end $$;
