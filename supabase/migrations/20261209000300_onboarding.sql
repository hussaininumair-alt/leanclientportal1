-- Onboarding: add client organizations, create projects, accept invitations.
--
-- Writes go through SECURITY DEFINER functions so each one checks the
-- caller's role, validates its input, does all of its writes atomically
-- and records an activity entry (activity_logs has no insert policy).
-- Inviting a user needs the Auth admin API and therefore runs server-side
-- with the secret key; that code fills invited_by / invited_at below.

-- ─── Invitation tracking ─────────────────────────────────────────────
-- Only a profile a Super Admin invited can be activated by its owner.
-- Self sign-ups have no invited_at, so they stay 'invited' with no access.
alter table public.profiles
  add column invited_by uuid references public.profiles (id) on delete set null,
  add column invited_at timestamptz;

-- The guard now also covers the invitation fields, so nobody can mark
-- their own profile as invited.
create or replace function public.guard_profile_privileges() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.role is distinct from old.role or new.organization_id is distinct from old.organization_id
      or new.status is distinct from old.status
      or new.invited_by is distinct from old.invited_by or new.invited_at is distinct from old.invited_at)
     and current_user in ('authenticated', 'anon')
     and not private.is_super_admin() then
    raise exception 'insufficient privilege to change role, organization, status or invitation';
  end if;
  return new;
end $$;
revoke execute on function public.guard_profile_privileges from public, anon, authenticated;

-- ─── Clients ─────────────────────────────────────────────────────────
create or replace function public.create_client_organization(
  org_name text,
  org_city text default '',
  org_segment public.organization_segment default 'developer',
  org_account_manager_id uuid default null
) returns public.organizations
language plpgsql security definer set search_path = '' as $$
declare
  clean_name text := btrim(regexp_replace(coalesce(org_name, ''), '\s+', ' ', 'g'));
  base_slug text;
  final_slug text;
  n int := 1;
  o public.organizations;
begin
  if not private.is_super_admin() then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if char_length(clean_name) not between 2 and 120 then
    raise exception 'name must be between 2 and 120 characters' using errcode = '22023';
  end if;
  if org_account_manager_id is not null and not exists (
    select 1 from public.profiles
     where id = org_account_manager_id and status = 'active'
       and role in ('super_admin', 'project_manager', 'team_member')
  ) then
    raise exception 'account manager must be an active Lean System team member' using errcode = '22023';
  end if;

  base_slug := btrim(regexp_replace(lower(clean_name), '[^a-z0-9]+', '-', 'g'), '-');
  if base_slug = '' then base_slug := 'client'; end if;
  final_slug := base_slug;
  while exists (select 1 from public.organizations where slug = final_slug) loop
    n := n + 1;
    final_slug := base_slug || '-' || n;
  end loop;

  insert into public.organizations (name, slug, segment, city, status, account_manager_id)
  values (clean_name, final_slug, org_segment, btrim(coalesce(org_city, '')), 'onboarding', org_account_manager_id)
  returning * into o;

  insert into public.activity_logs (organization_id, actor_id, verb, target_label)
  values (o.id, (select auth.uid()), 'added client', o.name);

  return o;
end $$;

-- ─── Projects ────────────────────────────────────────────────────────
create or replace function public.create_project(
  organization_id uuid,
  project_name text,
  project_code text,
  service_line public.service_line,
  start_date date,
  due_date date,
  description text default '',
  lead_id uuid default null,
  member_ids uuid[] default '{}'
) returns public.projects
language plpgsql security definer set search_path = '' as $$
declare
  clean_name text := btrim(regexp_replace(coalesce(project_name, ''), '\s+', ' ', 'g'));
  clean_code text := upper(btrim(coalesce(project_code, '')));
  team uuid[];
  org public.organizations;
  p public.projects;
begin
  if not private.is_manager() then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;

  select * into org from public.organizations o where o.id = create_project.organization_id;
  if not found or org.status = 'archived' then
    raise exception 'client not found' using errcode = 'P0002';
  end if;
  if char_length(clean_name) not between 2 and 140 then
    raise exception 'name must be between 2 and 140 characters' using errcode = '22023';
  end if;
  if clean_code !~ '^[A-Z0-9][A-Z0-9-]{1,19}$' then
    raise exception 'code must be 2 to 20 letters, numbers or hyphens' using errcode = '22023';
  end if;
  if create_project.start_date is null or create_project.due_date is null
     or create_project.due_date < create_project.start_date then
    raise exception 'due date must be on or after the start date' using errcode = '22023';
  end if;
  if exists (select 1 from public.projects x where x.code = clean_code) then
    raise exception 'project code already in use' using errcode = '23505';
  end if;

  -- The lead is always on the team. Everyone on it must be active Lean staff.
  team := array(
    select distinct u from unnest(coalesce(create_project.member_ids, '{}') || create_project.lead_id) as u where u is not null
  );
  if exists (
    select 1 from unnest(team) as u
     where not exists (
       select 1 from public.profiles pr
        where pr.id = u and pr.status = 'active'
          and pr.role in ('super_admin', 'project_manager', 'team_member')
     )
  ) then
    raise exception 'project team must be active Lean System staff' using errcode = '22023';
  end if;

  insert into public.projects (organization_id, code, name, description, service_line, start_date, due_date, lead_id)
  values (org.id, clean_code, clean_name, btrim(coalesce(create_project.description, '')), create_project.service_line,
          create_project.start_date, create_project.due_date, create_project.lead_id)
  returning * into p;

  insert into public.project_members (project_id, user_id)
  select p.id, u from unnest(team) as u;

  -- A client starts as 'onboarding'; its first project makes it active.
  if org.status = 'onboarding' then
    update public.organizations set status = 'active' where id = org.id;
  end if;

  insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
  values (org.id, p.id, (select auth.uid()), 'created project', p.name);

  return p;
end $$;

-- ─── Invitations ─────────────────────────────────────────────────────
-- Called by the invited person after they set a password.
create or replace function public.accept_invitation() returns public.profiles
language plpgsql security definer set search_path = '' as $$
declare
  pr public.profiles;
begin
  update public.profiles
     set status = 'active', last_active_at = now()
   where id = (select auth.uid()) and status = 'invited' and invited_at is not null
  returning * into pr;
  if not found then
    raise exception 'no pending invitation' using errcode = 'P0002';
  end if;
  return pr;
end $$;

revoke all on function public.create_client_organization, public.create_project, public.accept_invitation from public, anon;
grant execute on function public.create_client_organization, public.create_project, public.accept_invitation to authenticated;
