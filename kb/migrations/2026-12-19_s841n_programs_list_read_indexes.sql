-- Two partial indexes for the Programs List's first reads (S841n, 2026-12-19).
--
-- Why: the 24-hour read of edge_logs to 2026-12-19T10:30Z left two anon reads answering HTTP 500 each time the
-- Programs List opens beside other reads (hunt row hunt-programs-anon-reads-of-program-records-time-out-s836n):
--   1. program_requirement_records?...&checked=is.true&order=college,control_number (the 33 checked records): a
--      sequential scan of all 20,027 rows, 5,238 buffers. EXPLAIN (ANALYZE, BUFFERS) at about 12:25Z on 2026-12-19
--      timed the same statement at 5,397 ms and then 20 ms, the buffers equal both times.
--   2. coci_college_programs?select=college,control_number&status=eq.Active&order=college,control_number, paged by
--      offset: the page at offset 19,000 walks coci_programs_college and sorts within each college, 9,038 buffers,
--      1,594 ms on the same quiet database.
-- The anon role's statement timeout is 3 seconds and PostgREST answers a timeout with HTTP 500. The time a statement
-- takes here swings tenfold or more on equal buffers (cpl_memory p-one-explain-timing-misleads-db-time-swings-s836n),
-- so the lever is the buffers a read touches. With these indexes read 1 touches the 33 checked rows alone, and read 2
-- walks one index already in the order asked, with no sort.
--
-- It adds no row and changes none: no declared-rows line. Undo: the _rollback.sql beside this file.
create index if not exists program_requirement_records_checked
  on public.program_requirement_records (college, control_number) where checked is true;
create index if not exists coci_college_programs_active_key
  on public.coci_college_programs (college, control_number) where status = 'Active';
