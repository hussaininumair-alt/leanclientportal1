-- ════════════════════════════════════════════════════════════════════
-- Move RLS helper functions out of the API-exposed `public` schema.
--
-- They were callable as /rest/v1/rpc/<name>. They only ever describe
-- the caller, but they are internal plumbing and should not be part of
-- the public API surface (Supabase advisor lint 0029).
--
-- ALTER ... SET SCHEMA keeps each function's OID, so every existing
-- policy keeps working. Bodies are then re-created so their internal
-- references point at private.*.
--
-- decide_approval() stays in public: clients are meant to call it.
-- ════════════════════════════════════════════════════════════════════

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

alter function public.current_role_name() set schema private;
alter function public.current_org_id() set schema private;
alter function public.is_internal() set schema private;
alter function public.is_manager() set schema private;
alter function public.is_super_admin() set schema private;
alter function public.can_view_org(uuid) set schema private;
alter function public.can_view_project(uuid) set schema private;
alter function public.can_work_on_project(uuid) set schema private;
alter function public.try_uuid(text) set schema private;

create or replace function private.is_internal() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.current_role_name() in ('super_admin', 'project_manager', 'team_member'), false)
$$;

create or replace function private.is_manager() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.current_role_name() in ('super_admin', 'project_manager'), false)
$$;

create or replace function private.is_super_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(private.current_role_name() = 'super_admin', false)
$$;

create or replace function private.can_view_org(org uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select
    private.is_manager()
    or (private.current_role_name() in ('client_admin', 'client_member') and private.current_org_id() = org)
    or (private.current_role_name() = 'team_member' and exists (
      select 1 from public.projects p
      join public.project_members pm on pm.project_id = p.id
      where p.organization_id = org and pm.user_id = (select auth.uid())
    ))
$$;

create or replace function private.can_view_project(pid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.projects p
    where p.id = pid and (
      private.is_manager()
      or (private.current_role_name() in ('client_admin', 'client_member') and p.organization_id = private.current_org_id())
      or (private.current_role_name() = 'team_member' and exists (
        select 1 from public.project_members pm where pm.project_id = p.id and pm.user_id = (select auth.uid())
      ))
    )
  )
$$;

create or replace function private.can_work_on_project(pid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_manager() or (
    private.current_role_name() = 'team_member'
    and exists (select 1 from public.project_members pm where pm.project_id = pid and pm.user_id = (select auth.uid()))
  )
$$;

revoke all on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- Functions that stay in public, re-pointed at private helpers.
create or replace function public.guard_profile_privileges() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.role is distinct from old.role or new.organization_id is distinct from old.organization_id
      or new.status is distinct from old.status)
     and current_user in ('authenticated', 'anon')
     and not private.is_super_admin() then
    raise exception 'insufficient privilege to change role, organization or status';
  end if;
  return new;
end $$;

create or replace function public.decide_approval(approval_id uuid, decision public.approval_status, note text default null)
returns public.approvals
language plpgsql security definer set search_path = '' as $$
declare
  a public.approvals;
begin
  if decision = 'pending' then
    raise exception 'decision must be approved or changes_requested';
  end if;
  if private.current_role_name() is distinct from 'client_admin' then
    raise exception 'only client admins can decide approvals';
  end if;

  select * into a from public.approvals where id = approval_id for update;
  if not found or not private.can_view_project(a.project_id) then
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

-- Pin search_path (advisor lint 0011).
alter function public.touch_updated_at() set search_path = '';
