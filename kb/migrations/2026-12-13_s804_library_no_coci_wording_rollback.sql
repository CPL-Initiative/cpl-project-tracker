-- Rollback of 2026-12-13_s804_library_no_coci_wording.sql: puts the two phrases back on the cohort's rows. Exact
-- earlier values (updated_by included) are in cpl_library_history, filed by the trigger before each update.
update public.cpl_library
   set summary = replace(replace(summary, '''s programs and courses, its MAP exhibits', '''s COCI programs and courses, its MAP exhibits'),
                         'read from the MAP platform and the state''s course inventory', 'read from the MAP platform and COCI'),
       public_summary = replace(replace(public_summary, '''s programs and courses, its MAP exhibits', '''s COCI programs and courses, its MAP exhibits'),
                         'read from the MAP platform and the state''s course inventory', 'read from the MAP platform and COCI'),
       updated_by = 'library-coci-s804-rollback@bot'
 where updated_by = 'library-coci-s804@bot';
