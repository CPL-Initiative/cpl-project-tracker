-- UNDO of 2026-12-31_s881_adult_ed_library_title.sql: the Library record takes its earlier title back (S881).
-- Only while the title is still the one that file wrote.
-- declared-rows: public.cpl_library 1
-- declared-rows: public.cpl_library_history 1

do $do$
declare n integer;
begin
  update public.cpl_library
     set title = 'Adult Education CPL Starting Points', updated_by = 'library-check'
   where slug = 'adult-ed-cpl-starting-points' and title = 'Adult education and noncredit: CPL starting points'
     and updated_by = 'library-title-s881@bot';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'the Adult Ed record has changed since (% rows): nothing undone', n;
  end if;
end
$do$;
