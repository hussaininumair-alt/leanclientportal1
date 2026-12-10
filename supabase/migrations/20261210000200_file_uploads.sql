-- ════════════════════════════════════════════════════════════════════
-- File uploads.
--
-- Flow: the server checks the request and issues a signed upload URL for
-- {organization_id}/{project_id}/{uuid}-{name}; the browser uploads the
-- bytes straight to Storage; record_file() then registers the object,
-- taking its size and type from Storage rather than from the browser.
--
-- Fixes the upload policy: inside its EXISTS subquery `name` resolved to
-- projects.name instead of the object's path, so every upload was refused.
-- ════════════════════════════════════════════════════════════════════

drop policy if exists "storage: upload project files" on storage.objects;
create policy "storage: upload project files" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'project-files'
    and private.can_view_project(private.try_uuid((storage.foldername(objects.name))[2]))
    and exists (
      select 1 from public.projects p
      where p.id = private.try_uuid((storage.foldername(objects.name))[2])
        and p.organization_id = private.try_uuid((storage.foldername(objects.name))[1])
    )
  );

-- Uploaders can remove their own objects; managers can remove any.
drop policy if exists "storage: delete project files" on storage.objects;
create policy "storage: delete project files" on storage.objects for delete to authenticated
  using (
    bucket_id = 'project-files'
    and private.can_view_project(private.try_uuid((storage.foldername(objects.name))[2]))
    and (private.is_manager() or owner_id = (select auth.uid())::text)
  );

-- Common document, image, video and archive types only. Blocks HTML, SVG
-- and scripts, which a browser could run if opened directly.
update storage.buckets
   set allowed_mime_types = array[
     'application/pdf',
     'image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/heic', 'image/heif', 'image/avif',
     'video/mp4', 'video/quicktime', 'video/webm',
     'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/x-wav',
     'application/zip', 'application/x-zip-compressed',
     'text/plain', 'text/csv',
     'application/msword',
     'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
     'application/vnd.ms-excel',
     'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
     'application/vnd.ms-powerpoint',
     'application/vnd.openxmlformats-officedocument.presentationml.presentation',
     'application/postscript', 'application/illustrator',
     'image/vnd.adobe.photoshop', 'application/x-photoshop',
     'font/ttf', 'font/otf', 'font/woff', 'font/woff2'
   ],
   file_size_limit = 52428800
 where id = 'project-files';

-- Rows are written only through the functions below.
drop policy if exists "files: upload to visible project" on public.files;
drop policy if exists "files: managers delete" on public.files;
alter table public.files add constraint files_name_length check (char_length(name) between 1 and 255) not valid;
create index if not exists files_project_id_idx on public.files (project_id, uploaded_at desc);

create or replace function public.record_file(project_id uuid, storage_path text, name text)
returns public.files
language plpgsql security definer set search_path = '' as $$
declare
  p public.projects;
  obj record;
  f public.files;
  uploader public.profiles;
  clean_name text := btrim(regexp_replace(coalesce(record_file.name, ''), '[\r\n\t/\\]+', ' ', 'g'));
begin
  select * into p from public.projects pr where pr.id = record_file.project_id;
  if not found or not private.can_view_project(p.id) then
    raise exception 'project not found' using errcode = 'P0002';
  end if;
  if record_file.storage_path !~ ('^' || p.organization_id || '/' || p.id || '/[0-9a-f-]{36}-[^/]{1,200}$') then
    raise exception 'invalid storage path' using errcode = '22023';
  end if;
  if char_length(clean_name) not between 1 and 255 then
    raise exception 'file name must be between 1 and 255 characters' using errcode = '22023';
  end if;

  -- The object must exist and belong to the caller; size and type come from Storage.
  select o.metadata into obj from storage.objects o
   where o.bucket_id = 'project-files' and o.name = record_file.storage_path
     and o.owner_id = (select auth.uid())::text;
  if not found then
    raise exception 'upload not found' using errcode = 'P0002';
  end if;

  insert into public.files (organization_id, project_id, name, mime_type, size_bytes, storage_path, uploaded_by_id)
  values (p.organization_id, p.id, clean_name,
          coalesce(obj.metadata ->> 'mimetype', 'application/octet-stream'),
          coalesce((obj.metadata ->> 'size')::bigint, 0),
          record_file.storage_path, (select auth.uid()))
  returning * into f;

  insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
  values (p.organization_id, p.id, (select auth.uid()), 'uploaded', f.name);

  -- Tell the other side: client uploads go to the project lead, Lean uploads to the client's people.
  select * into uploader from public.profiles where id = (select auth.uid());
  if uploader.organization_id is not null then
    if p.lead_id is not null then
      insert into public.notifications (user_id, kind, title, body, href)
      values (p.lead_id, 'file_uploaded', 'New file from ' || coalesce(nullif(uploader.full_name, ''), 'the client'),
              f.name || ' · ' || p.name, '/admin/projects/' || p.id);
    end if;
  else
    insert into public.notifications (user_id, kind, title, body, href)
    select pr.id, 'file_uploaded', 'New file shared', f.name || ' · ' || p.name, '/workspace/files'
      from public.profiles pr
     where pr.organization_id = p.organization_id and pr.status = 'active';
  end if;
  return f;
end $$;

-- Removes the record and returns the storage path so the caller can remove
-- the object (Storage objects can only be deleted through the Storage API).
create or replace function public.delete_file(file_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  f public.files;
begin
  select * into f from public.files where id = delete_file.file_id for update;
  if not found or not private.can_view_project(f.project_id) then
    raise exception 'file not found' using errcode = 'P0002';
  end if;
  if not (private.is_manager() or f.uploaded_by_id = (select auth.uid())) then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  delete from public.files where id = f.id;
  return f.storage_path;
end $$;

revoke all on function public.record_file, public.delete_file from public, anon;
grant execute on function public.record_file, public.delete_file to authenticated;
