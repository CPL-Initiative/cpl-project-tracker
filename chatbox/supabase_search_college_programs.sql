-- Schema of record: public.coci_college_programs (cip_code, cip_title),
-- public.coci_programs_replace, public.search_college_programs.
--
-- The PROGRAM-level lookup behind the shared cpl-chat Edge Function (Sierra).
-- Applied live via the Supabase MCP on 2026-09-17 as:
--   coci_programs_cip_and_program_search
--
--
-- WHY THIS EXISTS: Sierra could not see program data at all
-- ------------------------------------------------------------------
-- search_college_offerings reads coci_college_offerings — a rollup of the
-- 141k-row COURSE list by (college x TOP program). coci_college_programs held
-- 22,335 rows across 118 colleges and NO retrieval path touched it, so Sierra
-- declined a real student question about LVN programs while the answer sat one
-- table away.
--
-- A course rollup cannot stand in for it. A program is an AWARD a college
-- confers; the course rollup knows only that some nursing courses exist.
--
--
-- THE MEASUREMENT THAT DESIGNED THIS (2026-09-17, the LVN case)
-- ------------------------------------------------------------------
-- Counting colleges in the active program export:
--
--   by program TITLE (lvn | vocational nurs) ....... 53
--   by TOP code title ............................... 44
--   by CIP code title ............................... 43
--   by EITHER code .................................. 44
--   union of title and codes ........................ 56
--     title-only, missed by both codes .............. 12
--     code-only, missed by the title ................  3
--
-- NEITHER SURFACE ALONE DECIDES, and that is the whole design. The 12 rows a
-- code-gated search loses are LVN-to-RN bridge programs — "Nursing: Career
-- Ladder LVN to RN", "LVN 30 Unit Option" — correctly coded Registered Nursing
-- in BOTH taxonomies, because a code says what a program IS ABOUT and cannot
-- say who it is FOR (docs/kb-notes/methodology-a-code-cannot-say-who-a-program-
-- is-for.md). The 3 rows a title-only search loses are programs whose title
-- names a specialty and whose code names the field.
--
-- So the function matches on BOTH surfaces, returns the UNION, and reports
-- `matched_via` ('title' | 'code' | 'title+code') on every row — the caller can
-- see which signal spoke rather than inferring it.
--
--
-- CIP IS LOADED AND IS NOT GATED ON
-- ------------------------------------------------------------------
-- Sam, 2026-09-17: "Maybe use CIP instead of TOP — more reliable." Right about
-- the direction, and measured it does not replace TOP:
--
--   CIP blank on 13.4% of the 22,335 ACTIVE rows the builder keeps (2,986)
--   CIP blank on 29.1% of all 29,147 export rows
--   CIP blank on 14.1% of the 20,282 rows whose status is exactly "Active"
--   TOP blank on  0.0% everywhere
--
-- (All three denominators are real; 14.1% is the "Active"-only reading carried
-- in cpl_memory `cip-load-do-not-gate`, 13.4% is this builder's three-status
-- keep. They are the same fact counted twice, not a contradiction.)
--
-- CIP therefore joins the CODE surface as a second independent voice. It is
-- never required, never a filter, and a blank CIP never reads as "no
-- discipline". Rule 7's posture toward TOP — corroborate, do not gate — applies
-- to CIP until it earns trust, and the CO's TOP-to-CIP cutover does not change
-- that on its own.
--
--
-- THE DESIGN — inherited from search_exhibits_by_topic_v2, one change
-- ------------------------------------------------------------------
-- Takes RAW TERMS (text[]) rather than a caller-built tsquery, for the reason
-- that function's header records at length: `aed:*` parsed with the 'english'
-- config becomes `'a':*`. "LVN" is exactly that class — three letters, no
-- meaning to a stemmer — so the acronym path is not an edge case here, it is
-- the headline query. Short tokens (<=4 chars) and any token the stemmer
-- collapses below 3 characters match an UNSTEMMED 'simple' vector.
--
-- THE ONE DEPARTURE: generic-term frequency is counted PER SURFACE, where v2
-- counts it over one combined vector. Measured on this corpus:
--
--                 title DF    code DF
--   technology       7.8%      16.3%
--   science          5.7%       4.9%
--   lvn              0.2%       0.0%
--
-- "technology" crosses the 15% generic threshold on the code surface and sits
-- well under it on titles. That is structural, not incidental: code titles are
-- a small controlled vocabulary repeated across many rows (602 active programs
-- share the TOP title "Automotive Technology"), while program titles are
-- freehand. A combined count blends the two and throws away a term that is
-- still discriminating in the place a student actually typed it. So
-- "technology" is dropped as a CODE term and kept as a TITLE term — which is
-- also the right reading: "Automotive Technology" as a code barely narrows
-- anything, while "Welding Technology" in a program title does.
--
-- If EVERY term looks generic on a surface, that surface keeps them all, so a
-- broad question still answers rather than returning nothing.
--
-- MULTI-WORD TERMS are phrases (phraseto_tsquery), which is what lets the LVN
-- question be asked precisely — see the measured note in the term loop below.
--
-- Zero rows is a RESULT. The trigram fallback runs only when full-text matched
-- nothing, and a genuine zero is returned as zero — the caller must not offer a
-- neighbouring program instead.
--
-- ⚠️ THE OVERLOAD TRAP (cost search_exhibits_by_topic_v2 a live break):
-- Postgres keys functions by argument signature, so adding a parameter via
-- CREATE OR REPLACE produces a SECOND function and a PostgREST call then fails
-- with "function ... is not unique" (42725). Any future parameter addition here
-- must DROP the superseded signature explicitly.
--
-- THE PLACE ANCHOR (2026-09-18, S273): anchor_county / anchor_region
-- ------------------------------------------------------------------
-- Sam's test question on v67 — "I have a cna cert and I want to go to a
-- college in orange county. What CNA courses at the colleges match LVN courses
-- so I can ask for credit?" — came back with LVN programs in Sacramento, Butte,
-- Humboldt, Madera and Siskiyou counties. The edge function ranks by proximity
-- only AFTER this function has applied result_limit, and only against a
-- RESOLVED college; a county in the question anchored nothing. With the cna
-- family added the CNA/LVN term set matches 162 rows over 69 colleges, so a
-- 150-row limit ordered by rank alone can cut a local college before the
-- caller ever sees it. The anchor is therefore applied HERE, as the leading
-- ORDER BY keys — same county first, then same region, then rank — and never
-- as a filter: a county with no matching program still returns the nearest
-- ones, which is the answer that county needs. Null anchors leave the order
-- exactly as it was. Measured 2026-09-18: the OC CNA/LVN call returns the same
-- row SET with and without the anchor; Orange County's five colleges move from
-- positions 46-120 to 1-16.
--
-- VERIFICATION: chatbox/verify_search_college_programs.sql (self-asserting,
-- and it carries its own CIP fixture so the CIP half is proven without
-- waiting on a sync). Query-side route: tests/sierra_program_search.test.js.

-- word_similarity() in the fuzzy fallback needs the extension; it does NOT need
-- an index (see the measured note further down).
create extension if not exists pg_trgm;

-- ── The two columns the builder had been dropping on the floor ────────────────
alter table public.coci_college_programs
  add column if not exists cip_code  text,
  add column if not exists cip_title text;

-- The program's COCI control number (2026-10-02, S318). With college it is the
-- key into coci_program_courses (chatbox/supabase_program_courses.sql): 130
-- control numbers repeat across colleges, so the control alone is no key.
-- The column is live (migration coci_college_programs_control_number). The
-- loader below that fills it and the grants block after it were applied by Sam
-- in the Supabase SQL editor on 2026-10-02 (~19:40Z): the MCP asks a person to
-- confirm a statement carrying delete or revoke, and S318 had no one to answer
-- it. Read back 19:42Z: the loader carries control_number, and the three
-- loaders grant EXECUTE to postgres and service_role only.
alter table public.coci_college_programs
  add column if not exists control_number text;

-- ── The loader carries them (chunked replace: first chunk truncates) ──────────
-- Unchanged otherwise. CREATE OR REPLACE preserves existing grants, so this does
-- not widen who may call a definer function that truncates a live table.
create or replace function public.coci_programs_replace(
  p_rows jsonb, p_truncate boolean default true)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $function$
declare n integer;
begin
  if p_truncate then delete from public.coci_college_programs where true; end if;
  insert into public.coci_college_programs
    (college, program_title, award, top_code, top_title, cip_code, cip_title, status,
     control_number)
  select r.college, nullif(r.program_title,''), nullif(r.award,''),
         nullif(r.top_code,''), nullif(r.top_title,''),
         nullif(r.cip_code,''), nullif(r.cip_title,''), nullif(r.status,''),
         nullif(r.control_number,'')
  from jsonb_to_recordset(p_rows) as r(
    college text, program_title text, award text, top_code text, top_title text,
    cip_code text, cip_title text, status text, control_number text)
  where coalesce(r.college,'') <> '';
  get diagnostics n = row_count;
  return n;
end $function$;

-- ── WHO MAY RUN THE CATALOG LOADERS (2026-10-02, S318) ───────────────────────
-- Read live 2026-10-02: this function, coci_offerings_replace and
-- college_geo_replace (each SECURITY DEFINER, each deletes its whole table
-- before it inserts) granted EXECUTE to `authenticated`, so any signed-in
-- Supabase user could empty Sierra's catalog. Only chatbox/sync_coci_offerings.py
-- calls them, with the service key. The other two have no schema-of-record
-- file, so their grants close here beside their sibling (Rule 10 b2: name
-- PUBLIC, anon and authenticated, and grant service_role by name first).
grant execute on function public.coci_programs_replace(jsonb, boolean) to service_role;
grant execute on function public.coci_offerings_replace(jsonb, boolean) to service_role;
grant execute on function public.college_geo_replace(jsonb) to service_role;
revoke all on function public.coci_programs_replace(jsonb, boolean) from public, anon, authenticated;
revoke all on function public.coci_offerings_replace(jsonb, boolean) from public, anon, authenticated;
revoke all on function public.college_geo_replace(jsonb) from public, anon, authenticated;

-- ── THREE INDEXES WENT IN AND CAME OUT ON 2026-09-17 ──────────────────────────
-- The loader and the function have both changed since, and this file makes four
-- indexes now (THE FOUR INDEXES below). The warning stands.
--
-- This file originally created three GIN indexes over cx_search_norm(program_title)
-- — english, simple and trigram — to keep the per-surface DF loop below fast.
-- Applied 2026-09-17, they BROKE THE LOADER within the hour:
--
--   coci_offerings_replace: 16097 rows total   ✓
--   coci_programs_replace → HTTP 500 {"code":"57014",
--     "message":"canceling statement due to statement timeout"}
--                                       (coci-offerings-sync run 11)
--
-- coci_programs_replace deleted and reinserted all 22,335 rows in ONE statement.
-- The table already carried a GIN FTS index (coci_programs_fts, on the combined
-- english program_title+top_title vector) and coped; three more tripled the
-- index maintenance on that statement and pushed it past the timeout. No data
-- was lost — the delete+insert rolls back atomically — but every later sync
-- would have failed identically.
--
-- ⚠️ THEY ALSO BOUGHT NOTHING. Measured on the live table, 5 calls of a 6-term
-- query (12 DF counts) at result_limit 300:
--
--     with the three indexes ....... 561.9 ms per call
--     without them ................. 565.8 ms per call
--
-- A 4 ms difference, inside the noise. 22,335 rows is a seq scan of a few
-- milliseconds, and a `count(*)` over a predicate matching a large share of the
-- table is not what a GIN index helps. The evidence was already in this file's
-- own design: the CODE surface had never had an index and performed the same.
-- Reversed by migration drop_coci_programs_search_indexes_loader_timeout.
--
-- The lesson worth keeping: an index added on reasoning rather than on a
-- measurement is a write-path cost with no read-path benefit, and the write path
-- here was a single statement under a fixed timeout.

-- ── STORED VECTORS (2026-09-30, S308; Sam: "Go ahead with the stored vectors") ─
-- The one-pass rewrite below still built the four tsvectors for all 22,335
-- rows on EVERY call, and that was the floor under every question: through
-- PostgREST pg_stat_statements read 1,391 calls at a mean of 2,353 ms (sd
-- 1,140, max 7,951) against the anon key's 3 s, and smoke 7p's first call
-- timed out in run 36784284959 while the next answered in 2.09 s. A per-row
-- function call is variance as well as cost: cheap when the database is quiet,
-- over the limit when it is busy. The row's vectors depend only on the row, so
-- they are stored once, at write time, and the route reads them.
--
-- Not an index by themselves (their indexes came later, below). The write cost
-- is computing four vectors per inserted row, and the loader now writes
-- 1,000 rows a request and halves a canceled chunk (sync_coci_offerings.py
-- _load_chunked), so a chunk carries a bounded share of it. coci_programs_replace
-- names its INSERT columns, and a generated column takes no value there.
--
-- ⚠️ A STORED VALUE DOES NOT FOLLOW ITS FUNCTION. cx_search_norm is defined in
-- chatbox/supabase_search_exhibits_by_topic_v2.sql; Postgres accepts a CREATE OR
-- REPLACE of it while these columns depend on it and keeps the old vectors. That
-- file recomputes them right after the definition, and
-- chatbox/verify_search_college_programs.sql A9 counts stale rows. The four
-- expressions are the ones the function used to compute per call, verbatim.
--
-- Measured 2026-09-30, direct and uncontended, before → after: a 4-term call
-- 1,473 → 415 ms; the LVN question 896 → 355–749 ms; the 30-term call 2,724 →
-- 1,943 ms. What remained was the per-term document-frequency count (~20 ms a
-- term once the copy went, NO COPY below), until the four indexes. Output
-- identical on 13 term sets
-- (kb/receipts/search_college_programs_stored_vectors_2026-09-30.sql).
alter table public.coci_college_programs
  add column if not exists tsv_title_en tsvector generated always as
    (to_tsvector('english', public.cx_search_norm(program_title))) stored,
  add column if not exists tsv_title_simple tsvector generated always as
    (to_tsvector('simple', public.cx_search_norm(program_title))) stored,
  add column if not exists tsv_code_en tsvector generated always as
    (to_tsvector('english', public.cx_search_norm(coalesce(top_title,'') || ' ' || coalesce(cip_title,'')))) stored,
  add column if not exists tsv_code_simple tsvector generated always as
    (to_tsvector('simple', public.cx_search_norm(coalesce(top_title,'') || ' ' || coalesce(cip_title,'')))) stored;

-- ── THE FOUR INDEXES (2026-12-29, S880) ───────────────────────────────────────
-- One GIN index on each stored vector. Until they came, a call tested all 22,335
-- programs for every term and again for the match: 35 calls at a mean of 2,260 ms
-- after the restart of 2026-12-30, the slowest read behind an answer. Now a term
-- reads the programs the index names, and the match reads the programs the four
-- of them find.
--
-- What stopped the three of September is gone, measured on a private copy of the
-- live rows:
--   * The loader sends 1,000 rows a statement since 2026-09-18, and these indexes
--     take a vector the row already carries, where those built one again. The
--     loader's own function, in its own chunks: 31 ms a chunk without the four,
--     34 ms with them.
--   * They answer the read. Every `@@` that chooses rows stands on the bare
--     column; a CASE, a coalesce or a to_tsvector() around one would bring the
--     full scan back without an error, and
--     tests/sierra_program_search_indexes.test.js holds that.
-- New rows wait in each index's pending list until autovacuum comes by, so right
-- after a load a call gains little: 24 ms for the LVN words, against 49 without
-- the indexes and 5 once vacuumed. The loader runs only when its own files
-- change, and `fastupdate = off` would make every chunk cost three times as much,
-- so the default stays.
create index if not exists coci_college_programs_title_english_fts on public.coci_college_programs using gin (tsv_title_en);
create index if not exists coci_college_programs_title_simple_fts on public.coci_college_programs using gin (tsv_title_simple);
create index if not exists coci_college_programs_code_english_fts on public.coci_college_programs using gin (tsv_code_en);
create index if not exists coci_college_programs_code_simple_fts on public.coci_college_programs using gin (tsv_code_simple);

-- ── The route ─────────────────────────────────────────────────────────────────
-- ⚠️ NO TERM READS THE WHOLE TABLE, AND THAT IS A MEASURED DECISION (2026-09-17,
-- S273: one pass for all the terms; since 2026-12-29 the indexes answer each
-- term). The first version of this function counted document
-- frequency with two `count(*)` statements PER TERM, each recomputing two
-- tsvectors for all 22,335 rows — about 320 ms a count. The cost scaled with
-- the term count, and the term count is set by the synonym table, not by the
-- student: "How do I become an LVN?" is 3 terms, an EMT question 6, a
-- firefighter question 12, and a Boys & Girls Club question 30. Measured on the
-- live table, uncontended, as the postgres role:
--
--                                     per-term loop      one pass (S273)
--     3 terms  (the LVN question) ........  1,788 ms          1,168 ms
--     6 terms  (an EMT question) .........  4,255 ms          1,098 ms
--     12 terms (a firefighter question) ..  8,076 ms          1,382 ms
--     30 terms (a Boys & Girls Club ask) . 19,784 ms          2,522 ms
--
-- The slope is what changed: ~650 ms per term before, ~60 ms per term after, on
-- a ~700 ms floor (the four vectors, computed once). Row-for-row identical on
-- nine term sets — the four above, a college_filter, the per-surface generic
-- rule ("technology"), a nonsense token, the fuzzy fallback ("excellance") and
-- a phrase alone — 0 rows differ in either direction; the order differs in 2 of
-- 300 positions on "technology", two rows tied on rank, college and title.
-- Measured on a session-local pg_temp copy beside the live function, so the
-- comparison touched no shared schema.
--
-- Through PostgREST the effective statement timeout is 8 s (the authenticator
-- role's), and the anon key's is 3 s. In the first preview A/B run of the
-- edge function (2026-09-17 21:14–21:27Z) the route timed out on 3 of the
-- questions that expanded past ~10 terms and the function logged
-- `search_college_programs unavailable` each time; pg_stat_statements recorded
-- the surviving calls at a MEAN of 4,282 ms and a max of 7,875 ms. The edge
-- function awaits every retrieval route in one Promise.all, so a slow route
-- delays the whole answer, and a timed-out one costs the Program Catalog
-- section silently — the answer reads fluent and complete.
--
-- The fix then was structural, not an index: every term's document frequency
-- counted in one pass over the table, and one more pass for the ranked match.
-- With the vectors stored and indexed, a term has its own two counts again, and
-- each reads an index instead of building a vector for every row. Semantics are
-- unchanged through both — the same per-surface DF rule, the same
-- keep-all-if-all-generic rule, the same english/simple split, the same phrase
-- handling, the same ranking. chatbox/verify_search_college_programs.sql Part D
-- pins the cost so the per-term scan cannot come back unnoticed.
--
-- ⚠️ NO COPY OF THE TABLE (2026-10-30, S521). Every step reads
-- coci_college_programs itself. Until S521 they read a MATERIALIZED CTE (`tv`)
-- holding every row, its four stored vectors and two concatenations of them.
-- That copy did not fit in work_mem (2 MB here), so it went to temp files and
-- was read back once per pass: 9,051 pages written and 18,106 read (~70 MB and
-- ~140 MB) for the six-term Orange County question, 35,703 and 88,246 for the
-- 30-term call. Uncontended that cost little (the 09-30 measurement read 177 vs
-- 190 ms at 14 MB). Under load it was the cost: since 2026-10-26 the route was
-- the database's largest consumer, 862 calls at a mean of 2,014 ms and a max of
-- 7,782, with college_program_courses (which calls it) at 9,281 temp pages a
-- call, and smoke 7c timed out at ~7.5 s on 2026-10-29. Raising work_mem is not
-- the fix: 12 MB still spilled, and 32 MB a call does not fit beside 60
-- connections on this instance. Read straight from the table, which sits in
-- shared buffers, the passes write nothing to temp: the Orange County question
-- 555 → ~175 ms warm, the 30-term DF pass 622 ms (the whole call read 3,570 ms).
-- That DF pass grouped by the term's ordinal alone. The first no-copy apply
-- (00:38Z 2026-10-30) kept `group by tm.ord, tm.q, tm.kind`; a tsquery has
-- no hash opclass, so that sorted every term-row pair with its vectors and
-- spilled more than the copy had (set 05: 52,999 pages, 6.8 s). By ordinal
-- it was a 24 kB hash aggregate: 161 ms for six terms. Since 2026-12-29 no count
-- is grouped, and the one step that is materialized, q4, is one row of four
-- queries, never a program.
-- `tb @@ q` on the concatenation became `te @@ q or ts @@ q`; for the
-- single-lexeme queries the 'eng' and 'sim' kinds produce they are the same
-- test. Equivalence and the after-read:
-- kb/receipts/search_college_programs_no_copy_2026-10-30_s521.sql.
-- ⚠️ SIGNATURE CHANGE (2026-09-18): two anchor parameters. Per the OVERLOAD
-- TRAP note above, the superseded signature is dropped first, in the same
-- transaction, so PostgREST never sees two candidates. The grants the drop
-- discards are restored at the end of this file.
drop function if exists public.search_college_programs(text[], text, integer, numeric, real);

create or replace function public.search_college_programs(
  search_terms   text[],
  college_filter text    default null,
  result_limit   integer default 150,
  generic_pct    numeric default 0.15,
  fuzzy_floor    real    default 0.6,
  anchor_county  text    default null,
  anchor_region  text    default null
)
returns table(
  college text, program_title text, award text, status text,
  top_code text, top_title text, cip_code text, cip_title text,
  matched_via text, region text, county text, landing_page_url text
)
language plpgsql
stable
as $function$
declare
  corpus_n bigint; t text; norm text; term_q tsquery; use_simple boolean;
  -- Every parsed term as the text of its tsquery, beside the vector it belongs
  -- to: 'phrase' (english only), 'eng' (stemmed prefix) or 'sim' (unstemmed).
  qs    text[] := '{}';
  kinds text[] := '{}';
begin
  select count(*) into corpus_n from public.coci_college_programs;
  if corpus_n = 0 then return; end if;

  -- ── 1. Parse the terms. No table access in this loop. ──────────────────────
  foreach t in array coalesce(search_terms, '{}'::text[]) loop
    -- ── PHRASE TERMS (2026-09-17) ─────────────────────────────────────────────
    -- A term carrying whitespace is a phrase, and phrases exist because no single
    -- token could express "vocational nursing". Measured on this corpus against
    -- the ground truth (titles matching /\mlvn\M|vocational nurs/):
    --
    --     lvn alone ........................ 28 colleges
    --     lvn + "vocational" (one token) ... 82   (vocational education, ESL)
    --     lvn + "practical"  (one token) ... 63   but 30 of 36 added title rows
    --                                            are Architectural PRACTICE,
    --                                            Teaching PRACTICES, PRACTICUM —
    --                                            `practical:*` stems to
    --                                            `'practic':*` and prefix-matches
    --                                            them. The aed → 'a':* family.
    --     lvn + the two PHRASES ............ 53 title · 44 code · 56 union
    --                                            and ZERO non-nursing title rows
    --
    -- phraseto_tsquery keeps the adjacency, so `'vocat' <-> 'nurs'` matches
    -- "Licensed Vocational Nursing" and cannot match "Architectural Practice".
    -- Phrases run on the english vector only (the 'simple' config would not stem
    -- "Nursing" to match "Nurse") and are parenthesized before the OR-join —
    -- tsquery binds <-> tighter than |, so this is belt and braces.
    if btrim(coalesce(t, '')) ~ '\s' then
      begin
        term_q := phraseto_tsquery('english', public.cx_search_norm(t));
      exception when others then term_q := null;
      end;
      continue when term_q is null or term_q::text = '';
      qs := qs || term_q::text;
      kinds := kinds || 'phrase'::text;
      continue;
    end if;

    norm := lower(regexp_replace(coalesce(t, ''), '[^a-zA-Z0-9]', '', 'g'));
    continue when length(norm) < 3;

    -- Acronym safety, verbatim from v2: a token the 'english' stemmer collapses
    -- below 3 characters goes to the unstemmed vector. This is what carries LVN.
    use_simple := length(norm) <= 4;
    if not use_simple then
      if length(regexp_replace(
           split_part(to_tsquery('english', norm || ':*')::text, ':', 1),
           '''', '', 'g')) < 3 then
        use_simple := true;
      end if;
    end if;

    begin
      if use_simple then term_q := to_tsquery('simple', norm);
      else                term_q := to_tsquery('english', norm || ':*'); end if;
    exception when others then continue;
    end;
    continue when term_q is null or term_q::text = '';
    qs := qs || term_q::text;
    kinds := kinds || (case when use_simple then 'sim' else 'eng' end)::text;
  end loop;

  -- ── 2. Every DF from the indexes, then the ranked match. ───────────────────
  -- The four vectors are columns of the row (STORED VECTORS above, 2026-09-30),
  -- each with its own index (THE FOUR INDEXES above, 2026-12-29); nothing here
  -- builds a tsvector.
  -- PER-SURFACE document frequency. A term generic among the code vocabulary
  -- can still be the discriminating word in a freehand program title. If EVERY
  -- term looks generic on a surface, that surface keeps them all, so a broad
  -- question still answers rather than returning nothing.
  -- Every step reads the table itself, never a copy of it (NO COPY above).
  if array_length(qs, 1) is not null then
    return query
    with terms as (
      select u.ord, u.q::tsquery as q, u.kind
      from unnest(qs, kinds) with ordinality as u(q, kind, ord)
    ),
    -- One count for each term and surface, from that surface's indexes. A phrase
    -- counts on the english vector alone; any other term counts a program that
    -- either vector holds. Two arms, because no index answers a CASE.
    df as (
      select tm.ord, title.n as df_t, code.n as df_c
      from terms tm
      cross join lateral (select count(*) as n from public.coci_college_programs p
                          where p.tsv_title_en @@ tm.q) title
      cross join lateral (select count(*) as n from public.coci_college_programs p
                          where p.tsv_code_en @@ tm.q) code
      where tm.kind = 'phrase'
      union all
      select tm.ord, title.n, code.n
      from terms tm
      cross join lateral (select count(*) as n from public.coci_college_programs p
                          where p.tsv_title_en @@ tm.q or p.tsv_title_simple @@ tm.q) title
      cross join lateral (select count(*) as n from public.coci_college_programs p
                          where p.tsv_code_en @@ tm.q or p.tsv_code_simple @@ tm.q) code
      where tm.kind <> 'phrase'
    ),
    sel as (
      select tm.ord, tm.q, tm.kind,
             (df.df_t <= corpus_n * generic_pct)
               or not bool_or(df.df_t <= corpus_n * generic_pct) over () as use_t,
             (df.df_c <= corpus_n * generic_pct)
               or not bool_or(df.df_c <= corpus_n * generic_pct) over () as use_c
      from df join terms tm on tm.ord = df.ord
    ),
    -- One row of four queries. MATERIALIZED so that the planner prices the match
    -- by itself: with the counts' price mixed in, the rest looked free to it, and
    -- a cached plan compared every match with every college.
    q4 as materialized (
      select
        nullif(string_agg(case when sel.kind = 'phrase' then '(' || sel.q::text || ')' else sel.q::text end,
                          ' | ' order by sel.ord)
               filter (where sel.use_t and sel.kind in ('phrase', 'eng')), '')::tsquery as qt_eng,
        nullif(string_agg(sel.q::text, ' | ' order by sel.ord)
               filter (where sel.use_t and sel.kind = 'sim'), '')::tsquery as qt_sim,
        nullif(string_agg(case when sel.kind = 'phrase' then '(' || sel.q::text || ')' else sel.q::text end,
                          ' | ' order by sel.ord)
               filter (where sel.use_c and sel.kind in ('phrase', 'eng')), '')::tsquery as qc_eng,
        nullif(string_agg(sel.q::text, ' | ' order by sel.ord)
               filter (where sel.use_c and sel.kind = 'sim'), '')::tsquery as qc_sim
      from sel
    ),
    hits as (
      select p.college, p.program_title, p.award, p.status,
             p.top_code, p.top_title, p.cip_code, p.cip_title,
             (   (q4.qt_eng is not null and p.tsv_title_en @@ q4.qt_eng)
              or (q4.qt_sim is not null and p.tsv_title_simple @@ q4.qt_sim)
             ) as title_hit,
             (   (q4.qc_eng is not null and p.tsv_code_en @@ q4.qc_eng)
              or (q4.qc_sim is not null and p.tsv_code_simple @@ q4.qc_sim)
             ) as code_hit,
             -- A vector that does not match ranks 0, so only one that does is
             -- ranked: the rank is most of what a broad question still costs.
             greatest(
               case when p.tsv_title_en @@ q4.qt_eng then ts_rank_cd(setweight(p.tsv_title_en, 'A'), q4.qt_eng) else 0 end,
               case when p.tsv_title_simple @@ q4.qt_sim then ts_rank_cd(setweight(p.tsv_title_simple, 'A'), q4.qt_sim) else 0 end,
               case when p.tsv_code_en @@ q4.qc_eng then ts_rank_cd(setweight(p.tsv_code_en, 'B'), q4.qc_eng) else 0 end,
               case when p.tsv_code_simple @@ q4.qc_sim then ts_rank_cd(setweight(p.tsv_code_simple, 'B'), q4.qc_sim) else 0 end
             ) as rank
      -- Only the programs that one of the four indexes finds.
      from q4 join public.coci_college_programs p
        on p.tsv_title_en @@ q4.qt_eng or p.tsv_title_simple @@ q4.qt_sim
        or p.tsv_code_en @@ q4.qc_eng or p.tsv_code_simple @@ q4.qc_sim
      where (college_filter is null or p.college = college_filter)
    )
    select h.college, h.program_title, h.award, h.status,
           h.top_code, h.top_title, h.cip_code, h.cip_title,
           case when h.title_hit and h.code_hit then 'title+code'
                when h.title_hit then 'title'
                else 'code' end as matched_via,
           g.region, g.county, pr.landing_page_url
    from hits h
    left join public.college_geo g on g.college = h.college
    left join public.chatbox_college_profiles pr on pr.college = h.college
    -- The place anchor leads (never null: IS NOT DISTINCT FROM under the
    -- not-null guard), then the rank the caller has always had.
    order by (anchor_county is not null and g.county is not distinct from anchor_county) desc,
             (anchor_region is not null and g.region is not distinct from anchor_region) desc,
             h.rank desc, h.college asc, h.program_title asc
    limit result_limit;
  end if;

  -- Corpus-side typos only ("Excellance"). A query-side vocabulary gap is the
  -- synonym table's job, not string distance's.
  --
  -- ⚠️ TWO BRANCHES, ONE PER SCOPE (S400, 2026-10-16). This fallback filtered
  -- with `(college_filter is null or p.college = college_filter)`. plpgsql
  -- caches a GENERIC plan after a few calls on a pooled connection, and a
  -- generic plan cannot use coci_programs_college for that OR, so a call scoped
  -- to one college scanned all 22,335 statewide programs: 2.06 s measured under
  -- force_generic_plan (2.65 s for the whole call, anon's limit is 3 s), against
  -- 0.25 s for `p.college = $1`. The smoke's 7l negative control (a nonsense
  -- phrase at Mt. San Antonio, every call reaching this fallback) timed out
  -- with 57014 on 2026-10-16 (run 38957574640). Rows are unchanged: with a
  -- college named the two filters are the same predicate, and the statewide
  -- branch keeps the original text.
  if not found and college_filter is not null then
    return query
    select p.college, p.program_title, p.award, p.status,
           p.top_code, p.top_title, p.cip_code, p.cip_title,
           'fuzzy'::text as matched_via,
           g.region, g.county, pr.landing_page_url
    from public.coci_college_programs p
    left join public.college_geo g on g.college = p.college
    left join public.chatbox_college_profiles pr on pr.college = p.college
    where p.college = college_filter
      and (select max(word_similarity(lower(tt), lower(public.cx_search_norm(p.program_title))))
           from unnest(coalesce(search_terms, '{}'::text[])) tt
           where length(tt) >= 6) > fuzzy_floor
    order by
      (anchor_county is not null and g.county is not distinct from anchor_county) desc,
      (anchor_region is not null and g.region is not distinct from anchor_region) desc,
      (select max(word_similarity(lower(tt), lower(public.cx_search_norm(p.program_title))))
       from unnest(coalesce(search_terms, '{}'::text[])) tt
       where length(tt) >= 6) desc,
      p.college asc, p.program_title asc
    limit result_limit;
  elsif not found then
    return query
    select p.college, p.program_title, p.award, p.status,
           p.top_code, p.top_title, p.cip_code, p.cip_title,
           'fuzzy'::text as matched_via,
           g.region, g.county, pr.landing_page_url
    from public.coci_college_programs p
    left join public.college_geo g on g.college = p.college
    left join public.chatbox_college_profiles pr on pr.college = p.college
    where (college_filter is null or p.college = college_filter)
      and (select max(word_similarity(lower(tt), lower(public.cx_search_norm(p.program_title))))
           from unnest(coalesce(search_terms, '{}'::text[])) tt
           where length(tt) >= 6) > fuzzy_floor
    order by
      (anchor_county is not null and g.county is not distinct from anchor_county) desc,
      (anchor_region is not null and g.region is not distinct from anchor_region) desc,
      (select max(word_similarity(lower(tt), lower(public.cx_search_norm(p.program_title))))
       from unnest(coalesce(search_terms, '{}'::text[])) tt
       where length(tt) >= 6) desc,
      p.college asc, p.program_title asc
    limit result_limit;
  end if;
end;
$function$;

-- The drop above discarded the explicit grants; restore them. anon is what the
-- smoke test and every anon-key caller use, service_role is the edge function.
grant execute on function public.search_college_programs(text[], text, integer, numeric, real, text, text)
  to anon, authenticated, service_role;
