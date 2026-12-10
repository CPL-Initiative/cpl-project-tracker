-- declared-rows: storage.buckets 1
-- cpl-library: the private Supabase Storage bucket every Library file lives in, its policies, and the `library` home
-- value (S791 SkyWren, 2026-12-10; the Library lane's upload-only build, step 1; issue #4477).
--
-- WHY. Sam, 2026-12-10, in session (cpl_memory d-library-upload-only-supabase-storage-s789): "i'm thinking about
-- eliminating using links because of not knowing until you try to draft a doc that the link is not usable", and on
-- Supabase Storage over git: "sounds good and supabase is a good call!". The Library takes uploaded files only, and
-- each piece's file lives in this bucket (docs/reference/lanes/library.md, "Files live in the Library itself: upload
-- only, Supabase Storage"). This file builds the store; the next PR makes the drop save into it and file the record
-- with home `library`.
--
-- THE GATE. The same audience as the Library tab and cpl_library_pictures (2026-11-11_library_pictures.sql): the team
-- phrase or a reviewer sign-in reads, adds and changes a file (public.team_pass_ok() or public.is_allowed_reviewer()).
-- No policy deletes: a new version is a new object, and the record's `versions` keeps the history. The service role
-- bypasses RLS and reads every file (publishing, the remediation and the move of existing files).
--
-- THE TEAM PHRASE IN STORAGE. team_pass_ok() reads current_setting('request.headers')->>'x-team-pass'. The Storage
-- server (supabase/storage) sets request.headers on its Postgres session from the whole incoming request
-- (src/http/plugins/db.ts passes `headers: request.headers`; src/internal/database/pg-connection.ts serializes them;
-- src/internal/database/postgres/scope.ts runs set_config('request.headers', ...) beside role and jwt claims), so a
-- Storage policy sees the header the page sends. kb/supabase_cpl_contracts.sql (2026-10) and the S692 hand-over note
-- say Storage did not forward it; the phrase branch fails closed either way (no header, or a wrong one, reads false),
-- and a reviewer sign-in works regardless. The upload PR should prove the phrase path with a real upload.
--
-- LIMITS. 50 MB an object (52428800 bytes), the top of the 25 to 50 MB range other buckets use, so a short film fits.
-- Allowed types: PDF, Word (docx), PowerPoint (pptx), Excel (xlsx), PNG, JPEG, GIF, WebP and MP4. No SVG (it can
-- carry script) and no HTML (a Library-hosted page keeps its Pages copy).
--
-- THE HOME VALUE. cpl_library.home gains `library`: a record whose file sits in this bucket. The url rules stand
-- (cpl_library_filed_ck, cpl_library_url_ck), so such a record carries the object's https Storage address.
--
-- GOVERNANCE (Rule 10 a3): kb/governance_surface_map.json, dismissed "bucket:cpl-library", with its reason. Disclosure
-- (adr-student-detail-aggregate-disclosure-control): a file a teammate chose can name a person, so the bucket is
-- private and every read needs the gate; the Library's help says never a student's record.
--
-- THE RUNNER. One row: the bucket. If the runner cannot make its backup of storage.buckets (Supabase owns the storage
-- schema), the whole file rolls back and nothing changes; apply it with the Supabase MCP apply_migration instead.
--
-- Apply: the Supabase MCP apply_migration, or point kb/migrations/.apply here (supabase-migrate.yml):
--   file=kb/migrations/2026-12-10_s791_library_storage_bucket.sql
--   name=s791_library_storage_bucket
-- Rollback: kb/migrations/2026-12-10_s791_library_storage_bucket_rollback.sql.

-- 1. The private store.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cpl-library', 'cpl-library', false, 52428800,
        array['application/pdf',
              'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
              'application/vnd.openxmlformats-officedocument.presentationml.presentation',
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
              'image/png', 'image/jpeg', 'image/gif', 'image/webp',
              'video/mp4'])
on conflict (id) do update
  set public = false, file_size_limit = 52428800,
      allowed_mime_types = array['application/pdf',
                                 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                                 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                                 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                                 'image/png', 'image/jpeg', 'image/gif', 'image/webp',
                                 'video/mp4'];

-- 2. Read, add and change under the team phrase or a reviewer sign-in. No delete policy.
drop policy if exists "cpl library read" on storage.objects;
create policy "cpl library read" on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'cpl-library' and (public.team_pass_ok() or public.is_allowed_reviewer()));
drop policy if exists "cpl library add" on storage.objects;
create policy "cpl library add" on storage.objects for insert
  to anon, authenticated
  with check (bucket_id = 'cpl-library' and (public.team_pass_ok() or public.is_allowed_reviewer()));
drop policy if exists "cpl library change" on storage.objects;
create policy "cpl library change" on storage.objects for update
  to anon, authenticated
  using (bucket_id = 'cpl-library' and (public.team_pass_ok() or public.is_allowed_reviewer()))
  with check (bucket_id = 'cpl-library' and (public.team_pass_ok() or public.is_allowed_reviewer()));

-- 3. The home value: a record whose file lives in the bucket (kb/supabase_cpl_library.sql carries the same check).
alter table public.cpl_library drop constraint if exists cpl_library_home_ck;
alter table public.cpl_library add constraint cpl_library_home_ck
  check (home in ('drive', 'public_repo', 'vault', 'web', 'library', 'not_filed'));
