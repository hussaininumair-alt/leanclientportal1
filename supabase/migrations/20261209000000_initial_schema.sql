-- ════════════════════════════════════════════════════════════════════
-- Lean Workspace — initial schema
--
-- Security model
--   • Every table has Row Level Security enabled. No table is readable
--     without a policy.
--   • Client users (client_admin, client_member) can only ever see rows
--     belonging to their own organization.
--   • Internal tasks (client_visible = false) are never visible to clients.
--   • Team members see only projects they are assigned to; super admins
--     and project managers see everything.
--   • Clients cannot UPDATE approvals directly. They decide via the
--     security-definer function public.decide_approval(), which validates
--     role, organization and state.
--   • Users cannot change their own role or organization (trigger guard).
-- ════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ─── Enums ───────────────────────────────────────────────────────────
create type public.app_role as enum ('super_admin', 'project_manager', 'team_member', 'client_admin', 'client_member');
create type public.user_status as enum ('active', 'invited', 'suspended');
create type public.organization_status as enum ('onboarding', 'active', 'paused', 'archived');
create type public.organization_segment as enum ('agency', 'developer', 'consultant', 'brokerage');
create type public.service_line as enum ('website', 'lead_generation', 'advertising', 'whatsapp_automation', 'lead_qualification');
create type public.project_status as enum ('planning', 'in_progress', 'in_review', 'on_hold', 'completed');
create type public.project_health as enum ('on_track', 'at_risk', 'off_track');
create type public.milestone_status as enum ('upcoming', 'in_progress', 'completed', 'overdue');
create type public.task_status as enum ('todo', 'in_progress', 'in_review', 'blocked', 'done');
create type public.task_priority as enum ('low', 'medium', 'high', 'urgent');
create type public.deliverable_type as enum ('design', 'copy', 'build', 'campaign', 'report', 'automation');
create type public.deliverable_status as enum ('draft', 'internal_review', 'awaiting_approval', 'changes_requested', 'approved', 'delivered');
create type public.approval_status as enum ('pending', 'approved', 'changes_requested');
create type public.thread_kind as enum ('message', 'request');
create type public.thread_status as enum ('open', 'awaiting_client', 'awaiting_lean', 'resolved');
create type public.notification_kind as enum ('approval_requested', 'approval_decided', 'deliverable_shared', 'message_received', 'milestone_completed', 'task_assigned', 'file_uploaded');

-- ─── Tables ──────────────────────────────────────────────────────────
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  segment public.organization_segment not null default 'agency',
  city text not null default '',
  status public.organization_status not null default 'onboarding',
  account_manager_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  email text not null,
  role public.app_role not null default 'client_member',
  organization_id uuid references public.organizations (id) on delete restrict,
  title text,
  avatar_url text,
  status public.user_status not null default 'invited',
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Internal staff have no organization; client users must have one.
  -- Enforced once active, so a dashboard invite (no metadata yet) can still
  -- create the auth user; a super admin assigns role/org before activating.
  constraint profiles_org_matches_role check (
    status <> 'active'
    or (role in ('super_admin', 'project_manager', 'team_member') and organization_id is null)
    or (role in ('client_admin', 'client_member') and organization_id is not null)
  )
);

alter table public.organizations
  add constraint organizations_account_manager_fk
  foreign key (account_manager_id) references public.profiles (id) on delete set null;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  code text not null unique,
  name text not null,
  description text not null default '',
  service_line public.service_line not null,
  status public.project_status not null default 'planning',
  health public.project_health not null default 'on_track',
  progress smallint not null default 0 check (progress between 0 and 100),
  start_date date not null,
  due_date date not null,
  lead_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_dates check (due_date >= start_date)
);

create table public.project_members (
  project_id uuid not null references public.projects (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (project_id, user_id)
);

create table public.milestones (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  title text not null,
  description text,
  status public.milestone_status not null default 'upcoming',
  start_date date not null,
  due_date date not null,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  milestone_id uuid references public.milestones (id) on delete set null,
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  assignee_id uuid references public.profiles (id) on delete set null,
  owner_side text not null default 'lean' check (owner_side in ('lean', 'client')),
  due_date date,
  client_visible boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- client action items must be visible to the client
  constraint tasks_client_owned_visible check (owner_side = 'lean' or client_visible)
);

create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  milestone_id uuid references public.milestones (id) on delete set null,
  title text not null,
  type public.deliverable_type not null,
  status public.deliverable_status not null default 'draft',
  version integer not null default 1 check (version >= 1),
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.approvals (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  deliverable_id uuid not null references public.deliverables (id) on delete cascade,
  title text not null,
  summary text not null default '',
  status public.approval_status not null default 'pending',
  requested_by_id uuid not null references public.profiles (id),
  requested_at timestamptz not null default now(),
  due_date date,
  decided_by_id uuid references public.profiles (id),
  decided_at timestamptz,
  decision_note text
);

create table public.files (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid not null references public.projects (id) on delete cascade,
  name text not null,
  mime_type text not null,
  size_bytes bigint not null check (size_bytes >= 0),
  storage_path text not null unique,
  uploaded_by_id uuid not null references public.profiles (id),
  uploaded_at timestamptz not null default now()
);

create table public.message_threads (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  kind public.thread_kind not null default 'message',
  subject text not null check (char_length(subject) between 1 and 200),
  status public.thread_status not null default 'open',
  created_by_id uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now()
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.message_threads (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  body text not null check (char_length(body) between 1 and 10000),
  created_at timestamptz not null default now()
);

create table public.thread_reads (
  thread_id uuid not null references public.message_threads (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (thread_id, user_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  title text not null,
  body text not null default '',
  href text,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations (id) on delete cascade,
  project_id uuid references public.projects (id) on delete cascade,
  actor_id uuid not null references public.profiles (id),
  verb text not null,
  target_label text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by_id uuid references public.profiles (id)
);

-- ─── Indexes ─────────────────────────────────────────────────────────
create index on public.profiles (organization_id);
create index on public.projects (organization_id);
create index on public.project_members (user_id);
create index on public.milestones (project_id, position);
create index on public.tasks (project_id);
create index on public.tasks (assignee_id);
create index on public.deliverables (project_id);
create index on public.approvals (project_id, status);
create index on public.files (project_id);
create index on public.message_threads (organization_id, last_message_at desc);
create index on public.messages (thread_id, created_at);
create index on public.notifications (user_id, created_at desc);
create index on public.activity_logs (organization_id, created_at desc);
create index on public.activity_logs (project_id, created_at desc);

-- ─── updated_at trigger ──────────────────────────────────────────────
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['organizations','profiles','projects','milestones','tasks','deliverables'] loop
    execute format('create trigger %I_touch before update on public.%I for each row execute function public.touch_updated_at()', t, t);
  end loop;
end $$;

-- ─── Utility: parse uuid without raising (used on storage paths) ────
create or replace function public.try_uuid(value text) returns uuid
language plpgsql immutable set search_path = '' as $$
begin
  return value::uuid;
exception when invalid_text_representation then
  return null;
end $$;

-- ─── Auth helper functions ──────────────────────────────────────────
-- SECURITY DEFINER so policies can read profiles without recursion.
-- search_path is pinned to prevent hijacking.

create or replace function public.current_role_name() returns public.app_role
language sql stable security definer set search_path = '' as $$
  select role from public.profiles where id = (select auth.uid()) and status = 'active'
$$;

create or replace function public.current_org_id() returns uuid
language sql stable security definer set search_path = '' as $$
  select organization_id from public.profiles where id = (select auth.uid()) and status = 'active'
$$;

create or replace function public.is_internal() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_role_name() in ('super_admin', 'project_manager', 'team_member'), false)
$$;

create or replace function public.is_manager() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_role_name() in ('super_admin', 'project_manager'), false)
$$;

create or replace function public.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.current_role_name() = 'super_admin', false)
$$;

create or replace function public.can_view_org(org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select
    public.is_manager()
    or (public.current_role_name() in ('client_admin', 'client_member') and public.current_org_id() = org)
    or (public.current_role_name() = 'team_member' and exists (
      select 1 from public.projects p
      join public.project_members pm on pm.project_id = p.id
      where p.organization_id = org and pm.user_id = (select auth.uid())
    ))
$$;

create or replace function public.can_view_project(pid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.projects p
    where p.id = pid and (
      public.is_manager()
      or (public.current_role_name() in ('client_admin', 'client_member') and p.organization_id = public.current_org_id())
      or (public.current_role_name() = 'team_member' and exists (
        select 1 from public.project_members pm where pm.project_id = p.id and pm.user_id = (select auth.uid())
      ))
    )
  )
$$;

create or replace function public.can_work_on_project(pid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_manager() or (
    public.current_role_name() = 'team_member'
    and exists (select 1 from public.project_members pm where pm.project_id = pid and pm.user_id = (select auth.uid()))
  )
$$;

revoke all on function public.current_role_name, public.current_org_id, public.is_internal, public.is_manager,
  public.is_super_admin, public.can_view_org, public.can_view_project, public.can_work_on_project from public, anon;
grant execute on function public.current_role_name, public.current_org_id, public.is_internal, public.is_manager,
  public.is_super_admin, public.can_view_org, public.can_view_project, public.can_work_on_project to authenticated;

-- ─── Guard: users cannot escalate their own role/organization ───────
-- SECURITY INVOKER on purpose: current_user is then the API role
-- ('authenticated'), so service-role / migration updates pass through.
create or replace function public.guard_profile_privileges() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.role is distinct from old.role or new.organization_id is distinct from old.organization_id
      or new.status is distinct from old.status)
     and current_user in ('authenticated', 'anon')
     and not public.is_super_admin() then
    raise exception 'insufficient privilege to change role, organization or status';
  end if;
  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function public.guard_profile_privileges();

-- ─── Table privileges ───────────────────────────────────────────────
-- Signed-in users get table-level access; RLS below decides which rows.
-- Anonymous visitors get nothing.
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

-- ─── Enable RLS everywhere ──────────────────────────────────────────
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.milestones enable row level security;
alter table public.tasks enable row level security;
alter table public.deliverables enable row level security;
alter table public.approvals enable row level security;
alter table public.files enable row level security;
alter table public.message_threads enable row level security;
alter table public.messages enable row level security;
alter table public.thread_reads enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;
alter table public.platform_settings enable row level security;

-- ─── Policies: organizations ────────────────────────────────────────
create policy "orgs: read visible" on public.organizations for select to authenticated
  using (public.can_view_org(id));
create policy "orgs: super admin writes" on public.organizations for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ─── Policies: profiles ─────────────────────────────────────────────
create policy "profiles: read self" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "profiles: internal reads all" on public.profiles for select to authenticated
  using (public.is_internal());
-- Clients can see colleagues in their org and the internal staff working on their projects.
create policy "profiles: client reads org + assigned staff" on public.profiles for select to authenticated
  using (
    public.current_role_name() in ('client_admin', 'client_member') and (
      organization_id = public.current_org_id()
      or exists (
        select 1 from public.project_members pm join public.projects p on p.id = pm.project_id
        where pm.user_id = profiles.id and p.organization_id = public.current_org_id()
      )
    )
  );
create policy "profiles: update self" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "profiles: super admin manages" on public.profiles for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ─── Policies: projects & membership ────────────────────────────────
create policy "projects: read visible" on public.projects for select to authenticated
  using (public.can_view_project(id));
create policy "projects: managers write" on public.projects for all to authenticated
  using (public.is_manager()) with check (public.is_manager());

create policy "project_members: read visible" on public.project_members for select to authenticated
  using (public.can_view_project(project_id));
create policy "project_members: managers write" on public.project_members for all to authenticated
  using (public.is_manager()) with check (public.is_manager());

-- ─── Policies: milestones ───────────────────────────────────────────
create policy "milestones: read visible" on public.milestones for select to authenticated
  using (public.can_view_project(project_id));
create policy "milestones: managers write" on public.milestones for all to authenticated
  using (public.is_manager()) with check (public.is_manager());

-- ─── Policies: tasks ────────────────────────────────────────────────
create policy "tasks: internal read" on public.tasks for select to authenticated
  using (public.is_internal() and public.can_view_project(project_id));
create policy "tasks: client read visible only" on public.tasks for select to authenticated
  using (client_visible and not public.is_internal() and public.can_view_project(project_id));
create policy "tasks: managers write" on public.tasks for all to authenticated
  using (public.is_manager()) with check (public.is_manager());
create policy "tasks: assignee updates" on public.tasks for update to authenticated
  using (assignee_id = (select auth.uid()) and public.can_work_on_project(project_id))
  with check (assignee_id = (select auth.uid()) and public.can_work_on_project(project_id));

-- ─── Policies: deliverables ─────────────────────────────────────────
-- Clients never see drafts or items still in internal review.
create policy "deliverables: internal read" on public.deliverables for select to authenticated
  using (public.is_internal() and public.can_view_project(project_id));
create policy "deliverables: client read shared" on public.deliverables for select to authenticated
  using (not public.is_internal() and public.can_view_project(project_id)
         and status not in ('draft', 'internal_review'));
create policy "deliverables: project staff write" on public.deliverables for all to authenticated
  using (public.can_work_on_project(project_id)) with check (public.can_work_on_project(project_id));

-- ─── Policies: approvals ────────────────────────────────────────────
create policy "approvals: read visible" on public.approvals for select to authenticated
  using (public.can_view_project(project_id));
create policy "approvals: managers write" on public.approvals for all to authenticated
  using (public.is_manager()) with check (public.is_manager());
-- No client UPDATE policy: clients decide through decide_approval().

create or replace function public.decide_approval(approval_id uuid, decision public.approval_status, note text default null)
returns public.approvals
language plpgsql security definer set search_path = '' as $$
declare
  a public.approvals;
begin
  if decision = 'pending' then
    raise exception 'decision must be approved or changes_requested';
  end if;
  if public.current_role_name() is distinct from 'client_admin' then
    raise exception 'only client admins can decide approvals';
  end if;

  select * into a from public.approvals where id = approval_id for update;
  if not found or not public.can_view_project(a.project_id) then
    raise exception 'approval not found';
  end if;
  if a.status <> 'pending' then
    raise exception 'approval already decided';
  end if;
  if decision = 'changes_requested' and coalesce(btrim(note), '') = '' then
    raise exception 'a note is required when requesting changes';
  end if;

  update public.approvals
     set status = decision, decided_by_id = (select auth.uid()), decided_at = now(), decision_note = note
   where id = approval_id
   returning * into a;

  update public.deliverables
     set status = case when decision = 'approved' then 'approved'::public.deliverable_status
                       else 'changes_requested'::public.deliverable_status end
   where id = a.deliverable_id;

  insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
  select p.organization_id, p.id, (select auth.uid()),
         case when decision = 'approved' then 'approved' else 'requested changes on' end, a.title
    from public.projects p where p.id = a.project_id;

  return a;
end $$;

revoke all on function public.decide_approval from public, anon;
grant execute on function public.decide_approval to authenticated;

-- ─── Policies: files ────────────────────────────────────────────────
create policy "files: read visible" on public.files for select to authenticated
  using (public.can_view_project(project_id));
create policy "files: upload to visible project" on public.files for insert to authenticated
  with check (
    uploaded_by_id = (select auth.uid())
    and public.can_view_project(project_id)
    and organization_id = (select p.organization_id from public.projects p where p.id = project_id)
  );
create policy "files: managers delete" on public.files for delete to authenticated
  using (public.is_manager());

-- ─── Policies: messaging ────────────────────────────────────────────
create policy "threads: read visible org" on public.message_threads for select to authenticated
  using (public.can_view_org(organization_id));
create policy "threads: create in visible org" on public.message_threads for insert to authenticated
  with check (
    created_by_id = (select auth.uid()) and public.can_view_org(organization_id)
    and (project_id is null or public.can_view_project(project_id))
  );
create policy "threads: internal update" on public.message_threads for update to authenticated
  using (public.is_internal() and public.can_view_org(organization_id))
  with check (public.is_internal() and public.can_view_org(organization_id));

create policy "messages: read visible thread" on public.messages for select to authenticated
  using (exists (select 1 from public.message_threads t where t.id = thread_id and public.can_view_org(t.organization_id)));
create policy "messages: post to visible thread" on public.messages for insert to authenticated
  with check (
    author_id = (select auth.uid())
    and exists (select 1 from public.message_threads t where t.id = thread_id and public.can_view_org(t.organization_id))
  );

create policy "thread_reads: own" on public.thread_reads for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ─── Policies: notifications ────────────────────────────────────────
create policy "notifications: own read" on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy "notifications: own mark read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- Inserts happen from security-definer functions or the service role only.

-- ─── Policies: activity & settings ──────────────────────────────────
create policy "activity: managers read all" on public.activity_logs for select to authenticated
  using (public.is_manager());
create policy "activity: clients read own org" on public.activity_logs for select to authenticated
  using (not public.is_internal() and organization_id = public.current_org_id());

create policy "settings: internal read" on public.platform_settings for select to authenticated
  using (public.is_internal());
create policy "settings: super admin write" on public.platform_settings for all to authenticated
  using (public.is_super_admin()) with check (public.is_super_admin());

-- ─── New auth user → profile ────────────────────────────────────────
-- Role and organization come from the invitation metadata set server-side
-- by a super admin (auth.admin.inviteUserByEmail with app_metadata), never
-- from user-supplied sign-up data.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name, role, organization_id, status)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce((new.raw_app_meta_data ->> 'role')::public.app_role, 'client_member'),
    nullif(new.raw_app_meta_data ->> 'organization_id', '')::uuid,
    'invited'
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Trigger functions are never callable through the API.
revoke execute on function public.handle_new_user, public.guard_profile_privileges, public.touch_updated_at from public, anon, authenticated;

-- ─── Storage: private project files bucket ──────────────────────────
-- Object path convention: {organization_id}/{project_id}/{uuid}-{filename}
insert into storage.buckets (id, name, public, file_size_limit)
values ('project-files', 'project-files', false, 52428800)
on conflict (id) do nothing;

create policy "storage: read project files" on storage.objects for select to authenticated
  using (bucket_id = 'project-files' and public.can_view_project(public.try_uuid((storage.foldername(name))[2])));
create policy "storage: upload project files" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'project-files'
    and public.can_view_project(public.try_uuid((storage.foldername(name))[2]))
    and exists (
      select 1 from public.projects p
      where p.id = public.try_uuid((storage.foldername(name))[2])
        and p.organization_id = public.try_uuid((storage.foldername(name))[1])
    )
  );

-- ─── Realtime ───────────────────────────────────────────────────────
alter publication supabase_realtime add table public.messages, public.notifications;
