-- declared-rows: public.cpl_library 1
-- Rollback for 2026-12-08_library_cerritos_iron_steel_pathway.sql: removes only the record that file added.
delete from public.cpl_library where slug = 'cpl-pathways-cerritos-iron-and-steel' and added_by = 'library-cerritos-pathway@bot';
