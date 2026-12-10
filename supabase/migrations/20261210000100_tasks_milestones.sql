-- ════════════════════════════════════════════════════════════════════
-- Tasks and milestones: create, edit, complete, delete.
--
-- All writes go through these functions; the direct write policies are
-- dropped so every change is validated the same way:
--   • save_milestone / delete_milestone      managers (super admin, PM)
--   • save_task / delete_task                managers
--   • set_task_status                        managers; the assigned team
--                                            member; the client's people
--                                            for client action items
-- Project progress is recalculated from its tasks by a trigger.
-- Activity entries are visible to the client, so internal-only tasks are
-- never logged.
-- ════════════════════════════════════════════════════════════════════

drop policy if exists "milestones: managers write" on public.milestones;
drop policy if exists "tasks: managers write" on public.tasks;
drop policy if exists "tasks: assignee updates" on public.tasks;

alter table public.milestones add constraint milestones_title_length check (char_length(title) between 2 and 140) not valid;
alter table public.milestones add constraint milestones_dates check (due_date >= start_date) not valid;
alter table public.tasks add constraint tasks_title_length check (char_length(title) between 2 and 200) not valid;
create index if not exists tasks_milestone_id_idx on public.tasks (milestone_id);

-- ─── Milestones ─────────────────────────────────────────────────────
create or replace function public.save_milestone(
  milestone_id uuid,
  project_id uuid,
  title text,
  start_date date,
  due_date date,
  description text default '',
  status public.milestone_status default 'upcoming'
) returns public.milestones
language plpgsql security definer set search_path = '' as $$
declare
  clean_title text := btrim(regexp_replace(coalesce(save_milestone.title, ''), '\s+', ' ', 'g'));
  clean_desc text := nullif(btrim(coalesce(save_milestone.description, '')), '');
  p public.projects;
  m public.milestones;
  old_status public.milestone_status;
  actor_name text;
begin
  if not private.is_manager() then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if char_length(clean_title) not between 2 and 140 then
    raise exception 'title must be between 2 and 140 characters' using errcode = '22023';
  end if;
  if char_length(coalesce(clean_desc, '')) > 2000 then
    raise exception 'description must be 2000 characters or fewer' using errcode = '22023';
  end if;
  if save_milestone.start_date is null or save_milestone.due_date is null then
    raise exception 'start and due dates are required' using errcode = '22023';
  end if;
  if save_milestone.due_date < save_milestone.start_date then
    raise exception 'due date must be on or after the start date' using errcode = '22023';
  end if;

  if save_milestone.milestone_id is null then
    select * into p from public.projects where id = save_milestone.project_id;
    if not found then raise exception 'project not found' using errcode = 'P0002'; end if;
    insert into public.milestones (project_id, title, description, status, start_date, due_date, position)
    values (p.id, clean_title, clean_desc, save_milestone.status, save_milestone.start_date, save_milestone.due_date,
            coalesce((select max(position) + 1 from public.milestones where milestones.project_id = p.id), 0))
    returning * into m;
    insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
    values (p.organization_id, p.id, (select auth.uid()), 'added milestone', m.title);
  else
    select ms.status into old_status from public.milestones ms where ms.id = save_milestone.milestone_id for update;
    if not found then raise exception 'milestone not found' using errcode = 'P0002'; end if;
    update public.milestones ms
       set title = clean_title, description = clean_desc, status = save_milestone.status,
           start_date = save_milestone.start_date, due_date = save_milestone.due_date, updated_at = now()
     where ms.id = save_milestone.milestone_id
     returning * into m;
    select * into p from public.projects where id = m.project_id;
  end if;

  -- Completing a milestone is news for the client.
  if m.status = 'completed' and old_status is distinct from 'completed' then
    select coalesce(nullif(full_name, ''), email) into actor_name from public.profiles where id = (select auth.uid());
    insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
    values (p.organization_id, p.id, (select auth.uid()), 'completed milestone', m.title);
    insert into public.notifications (user_id, kind, title, body, href)
    select pr.id, 'milestone_completed', 'Milestone completed', m.title || ' · ' || p.name, '/workspace/projects/' || p.id
      from public.profiles pr
     where pr.organization_id = p.organization_id and pr.status = 'active';
  end if;
  return m;
end $$;

create or replace function public.delete_milestone(milestone_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_manager() then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  -- Tasks and deliverables keep existing; their milestone link is cleared (FK on delete set null).
  delete from public.milestones where id = delete_milestone.milestone_id;
  if not found then raise exception 'milestone not found' using errcode = 'P0002'; end if;
end $$;

-- ─── Tasks ──────────────────────────────────────────────────────────
create or replace function public.save_task(
  task_id uuid,
  project_id uuid,
  title text,
  description text default '',
  milestone_id uuid default null,
  assignee_id uuid default null,
  priority public.task_priority default 'medium',
  status public.task_status default 'todo',
  due_date date default null,
  owner_side text default 'lean',
  client_visible boolean default false
) returns public.tasks
language plpgsql security definer set search_path = '' as $$
declare
  clean_title text := btrim(regexp_replace(coalesce(save_task.title, ''), '\s+', ' ', 'g'));
  clean_desc text := nullif(btrim(coalesce(save_task.description, '')), '');
  visible boolean := coalesce(save_task.client_visible, false) or save_task.owner_side = 'client';
  p public.projects;
  t public.tasks;
  prev public.tasks;
  assignee public.profiles;
begin
  if not private.is_manager() then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if char_length(clean_title) not between 2 and 200 then
    raise exception 'title must be between 2 and 200 characters' using errcode = '22023';
  end if;
  if char_length(coalesce(clean_desc, '')) > 4000 then
    raise exception 'description must be 4000 characters or fewer' using errcode = '22023';
  end if;
  if save_task.owner_side not in ('lean', 'client') then
    raise exception 'owner must be lean or client' using errcode = '22023';
  end if;

  if save_task.task_id is not null then
    select * into prev from public.tasks where id = save_task.task_id for update;
    if not found then raise exception 'task not found' using errcode = 'P0002'; end if;
    select * into p from public.projects where id = prev.project_id;
  else
    select * into p from public.projects where id = save_task.project_id;
    if not found then raise exception 'project not found' using errcode = 'P0002'; end if;
  end if;

  if save_task.milestone_id is not null and not exists (
    select 1 from public.milestones ms where ms.id = save_task.milestone_id and ms.project_id = p.id
  ) then
    raise exception 'milestone is not part of this project' using errcode = '22023';
  end if;

  if save_task.assignee_id is not null then
    select * into assignee from public.profiles where id = save_task.assignee_id;
    if not found or assignee.status = 'suspended' then
      raise exception 'assignee is not available' using errcode = '22023';
    end if;
    if save_task.owner_side = 'lean' and not (
      assignee.role in ('super_admin', 'project_manager')
      or (assignee.role = 'team_member'
          and exists (select 1 from public.project_members pm where pm.project_id = p.id and pm.user_id = assignee.id))
    ) then
      raise exception 'assignee must be on the project team' using errcode = '22023';
    end if;
    if save_task.owner_side = 'client' and not (
      assignee.role in ('client_admin', 'client_member') and assignee.organization_id = p.organization_id
    ) then
      raise exception 'assignee must belong to the client' using errcode = '22023';
    end if;
  end if;

  if prev.id is null then
    insert into public.tasks (project_id, milestone_id, title, description, status, priority, assignee_id, owner_side, due_date, client_visible)
    values (p.id, save_task.milestone_id, clean_title, clean_desc, save_task.status, save_task.priority,
            save_task.assignee_id, save_task.owner_side, save_task.due_date, visible)
    returning * into t;
    if t.client_visible then
      insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
      values (p.organization_id, p.id, (select auth.uid()),
              case when t.owner_side = 'client' then 'asked your team to' else 'added task' end, t.title);
    end if;
  else
    update public.tasks tk
       set milestone_id = save_task.milestone_id, title = clean_title, description = clean_desc,
           status = save_task.status, priority = save_task.priority, assignee_id = save_task.assignee_id,
           owner_side = save_task.owner_side, due_date = save_task.due_date, client_visible = visible,
           updated_at = now()
     where tk.id = prev.id
     returning * into t;
  end if;

  if t.assignee_id is not null and t.assignee_id is distinct from prev.assignee_id
     and t.assignee_id <> (select auth.uid()) then
    insert into public.notifications (user_id, kind, title, body, href)
    values (t.assignee_id, 'task_assigned', 'Task assigned to you', t.title || ' · ' || p.name,
            case when t.owner_side = 'client' then '/workspace/tasks' else '/admin/projects/' || p.id end);
  end if;
  return t;
end $$;

create or replace function public.set_task_status(task_id uuid, status public.task_status) returns public.tasks
language plpgsql security definer set search_path = '' as $$
declare
  t public.tasks;
  p public.projects;
  role_name public.app_role := private.current_role_name();
begin
  select * into t from public.tasks where id = set_task_status.task_id for update;
  if not found or not private.can_view_project(t.project_id) then
    raise exception 'task not found' using errcode = 'P0002';
  end if;
  select * into p from public.projects where id = t.project_id;

  if private.is_manager() then
    null;
  elsif role_name = 'team_member' then
    if t.assignee_id is distinct from (select auth.uid()) or not private.can_work_on_project(t.project_id) then
      raise exception 'insufficient privilege' using errcode = '42501';
    end if;
  elsif role_name in ('client_admin', 'client_member') then
    -- Clients can tick off their own action items, nothing else.
    if t.owner_side <> 'client' or not t.client_visible or set_task_status.status not in ('todo', 'done') then
      raise exception 'insufficient privilege' using errcode = '42501';
    end if;
  else
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;

  if t.status = set_task_status.status then
    return t;
  end if;

  update public.tasks tk set status = set_task_status.status, updated_at = now() where tk.id = t.id returning * into t;

  if t.client_visible and t.status = 'done' then
    insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
    values (p.organization_id, p.id, (select auth.uid()), 'completed', t.title);
  end if;
  -- Let the project lead know when the client finishes an action item.
  if t.owner_side = 'client' and t.status = 'done' and role_name in ('client_admin', 'client_member') and p.lead_id is not null then
    insert into public.notifications (user_id, kind, title, body, href)
    values (p.lead_id, 'task_assigned', 'Client completed an action item', t.title || ' · ' || p.name, '/admin/projects/' || p.id);
  end if;
  return t;
end $$;

create or replace function public.delete_task(task_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_manager() then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  delete from public.tasks where id = delete_task.task_id;
  if not found then raise exception 'task not found' using errcode = 'P0002'; end if;
end $$;

-- ─── Progress follows the tasks ─────────────────────────────────────
create or replace function private.refresh_project_progress() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  pid uuid := coalesce(new.project_id, old.project_id);
begin
  update public.projects pr
     set progress = coalesce((
           select round(100.0 * count(*) filter (where t.status = 'done') / nullif(count(*), 0))::smallint
             from public.tasks t where t.project_id = pid), 0)
   where pr.id = pid;
  if tg_op = 'UPDATE' and old.project_id is distinct from new.project_id then
    update public.projects pr
       set progress = coalesce((
             select round(100.0 * count(*) filter (where t.status = 'done') / nullif(count(*), 0))::smallint
               from public.tasks t where t.project_id = old.project_id), 0)
     where pr.id = old.project_id;
  end if;
  return null;
end $$;

drop trigger if exists tasks_refresh_progress on public.tasks;
create trigger tasks_refresh_progress after insert or delete or update of status, project_id on public.tasks
  for each row execute function private.refresh_project_progress();
revoke all on function private.refresh_project_progress from public, anon, authenticated;

revoke all on function public.save_milestone, public.delete_milestone, public.save_task, public.set_task_status, public.delete_task
  from public, anon;
grant execute on function public.save_milestone, public.delete_milestone, public.save_task, public.set_task_status, public.delete_task
  to authenticated;
