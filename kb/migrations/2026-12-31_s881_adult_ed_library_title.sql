-- The CPL Library's record of the Adult Ed and noncredit page takes the page's own title (S881, 2026-12-31).
-- The page, its browser tab and CPL Pathways read "Adult education and noncredit: CPL starting points"; the record was filed
-- on November 25 by a session as "Adult Education CPL Starting Points", and that older name is on its card in the public Library.
-- One row, and only while its title still reads as filed: a title a person has changed since then stops the whole file.
-- Left as it is: the record's public summary, which a person wrote, and its version, address, listing and checks.
-- declared-rows: public.cpl_library 1
-- declared-rows: public.cpl_library_history 1
-- RECEIPT: kb/migrations/2026-12-31_s881_adult_ed_library_title_receipt.json
-- ROLLBACK: kb/migrations/2026-12-31_s881_adult_ed_library_title_rollback.sql

do $do$
declare n integer;
begin
  update public.cpl_library
     set title = 'Adult education and noncredit: CPL starting points', updated_by = 'library-title-s881@bot'
   where slug = 'adult-ed-cpl-starting-points' and title = 'Adult Education CPL Starting Points';
  get diagnostics n = row_count;
  if n <> 1 then
    raise exception 'the Adult Ed record no longer reads as filed (% rows): a person may have changed its title, nothing written', n;
  end if;
end
$do$;
