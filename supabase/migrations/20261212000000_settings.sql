-- ════════════════════════════════════════════════════════════════════
-- Settings: platform settings for Super Admins, and each person's own
-- profile.
--
-- Platform settings (public.platform_settings, one row per key):
--   workspace_name              text   shown to everyone
--   support_email               text   shown to clients ("Contact support")
--   client_uploads_enabled      bool   clients may upload files (enforced
--                                      by the storage upload policy)
--   default_account_manager_id  uuid   preselected for new clients
--                                      (Lean staff only)
-- Writes go through save_platform_settings(), which validates every value.
--
-- Profiles: people edit their own name and job title through
-- update_my_profile(). The open "update self" policy is dropped, so nobody
-- can change their own email, avatar URL or other columns directly.
-- ════════════════════════════════════════════════════════════════════

-- ─── Reading ────────────────────────────────────────────────────────
create or replace function private.setting(setting_key text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select s.value from public.platform_settings s where s.key = setting_key
$$;
revoke all on function private.setting from public, anon;
grant execute on function private.setting to authenticated, service_role;

-- Clients may read the keys that shape their workspace; staff read all.
drop policy if exists "settings: shared keys readable" on public.platform_settings;
create policy "settings: shared keys readable" on public.platform_settings for select to authenticated
  using (key in ('workspace_name', 'support_email', 'client_uploads_enabled'));

-- ─── Writing ────────────────────────────────────────────────────────
drop policy if exists "settings: super admin write" on public.platform_settings;

create or replace function public.save_platform_settings(
  workspace_name text,
  support_email text,
  client_uploads_enabled boolean,
  default_account_manager_id uuid default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  clean_name text := btrim(regexp_replace(coalesce(save_platform_settings.workspace_name, ''), '\s+', ' ', 'g'));
  clean_email text := lower(nullif(btrim(coalesce(save_platform_settings.support_email, '')), ''));
  actor uuid := (select auth.uid());
begin
  if not private.is_super_admin() then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if char_length(clean_name) not between 2 and 60 then
    raise exception 'workspace name must be between 2 and 60 characters' using errcode = '22023';
  end if;
  if clean_email is not null and (char_length(clean_email) > 254 or clean_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$') then
    raise exception 'support email is not valid' using errcode = '22023';
  end if;
  if client_uploads_enabled is null then
    raise exception 'client uploads setting is required' using errcode = '22023';
  end if;
  if save_platform_settings.default_account_manager_id is not null and not exists (
    select 1 from public.profiles p
     where p.id = save_platform_settings.default_account_manager_id
       and p.status = 'active' and p.organization_id is null
  ) then
    raise exception 'account manager must be an active member of the Lean System team' using errcode = '22023';
  end if;

  insert into public.platform_settings (key, value, updated_at, updated_by_id) values
    ('workspace_name', to_jsonb(clean_name), now(), actor),
    ('support_email', coalesce(to_jsonb(clean_email), 'null'::jsonb), now(), actor),
    ('client_uploads_enabled', to_jsonb(save_platform_settings.client_uploads_enabled), now(), actor),
    ('default_account_manager_id', coalesce(to_jsonb(save_platform_settings.default_account_manager_id), 'null'::jsonb), now(), actor)
  on conflict (key) do update
    set value = excluded.value, updated_at = excluded.updated_at, updated_by_id = excluded.updated_by_id;

  insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
  values (null, null, actor, 'updated', 'platform settings');
end $$;
revoke all on function public.save_platform_settings from public, anon;
grant execute on function public.save_platform_settings to authenticated;

-- ─── Enforce the client upload switch ───────────────────────────────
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
    and (private.is_internal() or coalesce((private.setting('client_uploads_enabled'))::boolean, true))
  );

-- ─── Own profile ────────────────────────────────────────────────────
drop policy if exists "profiles: update self" on public.profiles;

create or replace function public.update_my_profile(full_name text, title text default null) returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  clean_name text := btrim(regexp_replace(coalesce(update_my_profile.full_name, ''), '\s+', ' ', 'g'));
  clean_title text := nullif(btrim(regexp_replace(coalesce(update_my_profile.title, ''), '\s+', ' ', 'g')), '');
  p public.profiles;
begin
  if (select auth.uid()) is null then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if char_length(clean_name) not between 2 and 120 then
    raise exception 'name must be between 2 and 120 characters' using errcode = '22023';
  end if;
  if clean_title is not null and char_length(clean_title) > 120 then
    raise exception 'job title must be at most 120 characters' using errcode = '22023';
  end if;
  update public.profiles pr
     set full_name = clean_name, title = clean_title, updated_at = now()
   where pr.id = (select auth.uid())
   returning * into p;
  if not found then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  return p;
end $$;
revoke all on function public.update_my_profile from public, anon;
grant execute on function public.update_my_profile to authenticated;
