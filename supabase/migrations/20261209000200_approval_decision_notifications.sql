-- ════════════════════════════════════════════════════════════════════
-- decide_approval(): notify Lean staff of the decision and bound the note.
--
-- Same checks as before (client admin only, own organization, pending
-- only, note required for changes). Additionally:
--   • note is trimmed and limited to 2000 characters
--   • the requester and the project lead (if different) get an
--     'approval_decided' notification linking to /admin/approvals
-- ════════════════════════════════════════════════════════════════════

create or replace function public.decide_approval(approval_id uuid, decision public.approval_status, note text default null)
returns public.approvals
language plpgsql security definer set search_path = '' as $$
declare
  a public.approvals;
  p public.projects;
  actor_name text;
  clean_note text := nullif(btrim(coalesce(note, '')), '');
begin
  if decision = 'pending' then
    raise exception 'decision must be approved or changes_requested';
  end if;
  if private.current_role_name() is distinct from 'client_admin' then
    raise exception 'only client admins can decide approvals';
  end if;
  if char_length(coalesce(clean_note, '')) > 2000 then
    raise exception 'note must be 2000 characters or fewer';
  end if;

  select * into a from public.approvals where id = approval_id for update;
  if not found or not private.can_view_project(a.project_id) then
    raise exception 'approval not found';
  end if;
  if a.status <> 'pending' then
    raise exception 'approval already decided';
  end if;
  if decision = 'changes_requested' and clean_note is null then
    raise exception 'a note is required when requesting changes';
  end if;

  update public.approvals
     set status = decision, decided_by_id = (select auth.uid()), decided_at = now(), decision_note = clean_note
   where id = approval_id
   returning * into a;

  update public.deliverables
     set status = case when decision = 'approved' then 'approved'::public.deliverable_status
                       else 'changes_requested'::public.deliverable_status end
   where id = a.deliverable_id;

  select * into p from public.projects where id = a.project_id;
  select coalesce(nullif(full_name, ''), email) into actor_name from public.profiles where id = (select auth.uid());

  insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
  values (p.organization_id, p.id, (select auth.uid()),
          case when decision = 'approved' then 'approved' else 'requested changes on' end, a.title);

  insert into public.notifications (user_id, kind, title, body, href)
  select distinct r.user_id, 'approval_decided'::public.notification_kind,
         case when decision = 'approved' then 'Approved' else 'Changes requested' end,
         actor_name || ' on ' || a.title,
         '/admin/approvals'
    from (values (a.requested_by_id), (p.lead_id)) as r(user_id)
   where r.user_id is not null;

  return a;
end $$;

revoke all on function public.decide_approval from public, anon;
grant execute on function public.decide_approval to authenticated;
