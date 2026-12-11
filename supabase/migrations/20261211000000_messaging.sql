-- ════════════════════════════════════════════════════════════════════
-- Messaging: start threads, reply, resolve/reopen, read receipts.
--
-- All writes go through these functions so the thread's status and
-- last_message_at always follow the conversation:
--   • a client message  → "awaiting_lean"
--   • a Lean message    → "awaiting_client"
--   • replying to a resolved thread reopens it
-- Each message notifies the other side once per unread thread:
--   • from a client → people from Lean in the thread, the project lead and
--     the client's account manager (or every manager if none of those)
--   • from Lean     → the client's active people
-- ════════════════════════════════════════════════════════════════════

drop policy if exists "threads: create in visible org" on public.message_threads;
drop policy if exists "threads: internal update" on public.message_threads;
drop policy if exists "messages: post to visible thread" on public.messages;
drop policy if exists "thread_reads: own" on public.thread_reads;
create policy "thread_reads: read own" on public.thread_reads for select to authenticated
  using (user_id = (select auth.uid()));

create index if not exists message_threads_status_idx on public.message_threads (status, last_message_at desc);

-- Notify the other side about a new message in thread t.
create or replace function private.notify_message(t public.message_threads, author public.profiles, body text, is_new boolean)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  preview text := left(regexp_replace(body, '\s+', ' ', 'g'), 140);
  author_name text := coalesce(nullif(author.full_name, ''), author.email);
  note_title text := case when is_new and t.kind = 'request' then 'New request from ' || author_name
                     when is_new then 'New message from ' || author_name
                     else author_name || ' replied' end;
  lead_user uuid;
  manager_user uuid;
begin
  if author.organization_id is not null then
    -- Client wrote: tell Lean.
    select p.lead_id into lead_user from public.projects p where p.id = t.project_id;
    select o.account_manager_id into manager_user from public.organizations o where o.id = t.organization_id;
    insert into public.notifications (user_id, kind, title, body, href)
    select r.id, 'message_received', note_title, t.subject || ' — ' || preview, '/admin/messages/' || t.id
      from public.profiles r
     where r.status = 'active' and r.organization_id is null and r.id <> author.id
       and (
         r.id = lead_user or r.id = manager_user
         or exists (select 1 from public.messages m where m.thread_id = t.id and m.author_id = r.id)
         -- nobody specific: every manager
         or (lead_user is null and manager_user is null
             and not exists (select 1 from public.messages m join public.profiles a on a.id = m.author_id
                              where m.thread_id = t.id and a.organization_id is null)
             and r.role in ('super_admin', 'project_manager'))
       )
       and not exists (select 1 from public.notifications n
                        where n.user_id = r.id and n.read_at is null and n.href = '/admin/messages/' || t.id);
  else
    -- Lean wrote: tell the client's people.
    insert into public.notifications (user_id, kind, title, body, href)
    select r.id, 'message_received', note_title, t.subject || ' — ' || preview, '/workspace/messages/' || t.id
      from public.profiles r
     where r.status = 'active' and r.organization_id = t.organization_id
       and not exists (select 1 from public.notifications n
                        where n.user_id = r.id and n.read_at is null and n.href = '/workspace/messages/' || t.id);
  end if;
end $$;
revoke all on function private.notify_message from public, anon, authenticated;

create or replace function public.start_thread(
  organization_id uuid,
  subject text,
  body text,
  project_id uuid default null,
  kind public.thread_kind default 'message'
) returns public.message_threads
language plpgsql security definer set search_path = '' as $$
declare
  clean_subject text := btrim(regexp_replace(coalesce(start_thread.subject, ''), '\s+', ' ', 'g'));
  clean_body text := btrim(coalesce(start_thread.body, ''));
  author public.profiles;
  t public.message_threads;
begin
  select * into author from public.profiles where id = (select auth.uid());
  if not found or author.status <> 'active' or not private.can_view_org(start_thread.organization_id) then
    raise exception 'insufficient privilege' using errcode = '42501';
  end if;
  if char_length(clean_subject) not between 2 and 200 then
    raise exception 'subject must be between 2 and 200 characters' using errcode = '22023';
  end if;
  if char_length(clean_body) not between 1 and 10000 then
    raise exception 'message must be between 1 and 10000 characters' using errcode = '22023';
  end if;
  if start_thread.project_id is not null and not exists (
    select 1 from public.projects p
     where p.id = start_thread.project_id and p.organization_id = start_thread.organization_id
       and private.can_view_project(p.id)
  ) then
    raise exception 'project not found' using errcode = 'P0002';
  end if;

  insert into public.message_threads (organization_id, project_id, kind, subject, status, created_by_id)
  values (start_thread.organization_id, start_thread.project_id, start_thread.kind, clean_subject,
          case when author.organization_id is null then 'awaiting_client' else 'awaiting_lean' end::public.thread_status,
          author.id)
  returning * into t;
  insert into public.messages (thread_id, author_id, body) values (t.id, author.id, clean_body);
  insert into public.thread_reads (thread_id, user_id, last_read_at) values (t.id, author.id, now());
  if t.kind = 'request' then
    insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
    values (t.organization_id, t.project_id, author.id, 'raised a request', t.subject);
  end if;
  perform private.notify_message(t, author, clean_body, true);
  return t;
end $$;

create or replace function public.post_message(thread_id uuid, body text) returns public.messages
language plpgsql security definer set search_path = '' as $$
declare
  clean_body text := btrim(coalesce(post_message.body, ''));
  author public.profiles;
  t public.message_threads;
  m public.messages;
begin
  select * into author from public.profiles where id = (select auth.uid());
  select * into t from public.message_threads th where th.id = post_message.thread_id for update;
  if not found or author.id is null or author.status <> 'active' or not private.can_view_org(t.organization_id) then
    raise exception 'thread not found' using errcode = 'P0002';
  end if;
  if char_length(clean_body) not between 1 and 10000 then
    raise exception 'message must be between 1 and 10000 characters' using errcode = '22023';
  end if;

  insert into public.messages (thread_id, author_id, body) values (t.id, author.id, clean_body) returning * into m;
  update public.message_threads th
     set last_message_at = m.created_at,
         status = case when author.organization_id is null then 'awaiting_client' else 'awaiting_lean' end::public.thread_status
   where th.id = t.id
   returning * into t;
  insert into public.thread_reads (thread_id, user_id, last_read_at) values (t.id, author.id, now())
  on conflict on constraint thread_reads_pkey do update set last_read_at = excluded.last_read_at;
  perform private.notify_message(t, author, clean_body, false);
  return m;
end $$;

create or replace function public.set_thread_status(thread_id uuid, status public.thread_status) returns public.message_threads
language plpgsql security definer set search_path = '' as $$
declare
  t public.message_threads;
  actor public.profiles;
begin
  select * into actor from public.profiles where id = (select auth.uid());
  select * into t from public.message_threads th where th.id = set_thread_status.thread_id for update;
  if not found or not private.can_view_org(t.organization_id) then
    raise exception 'thread not found' using errcode = 'P0002';
  end if;
  -- Resolving and reopening are open to both sides; the waiting states follow the messages.
  if set_thread_status.status not in ('resolved', 'open') then
    raise exception 'status must be resolved or open' using errcode = '22023';
  end if;
  if t.status = set_thread_status.status then return t; end if;
  update public.message_threads th
     set status = case when set_thread_status.status = 'resolved' then 'resolved'::public.thread_status
                       when actor.organization_id is null then 'awaiting_client'::public.thread_status
                       else 'awaiting_lean'::public.thread_status end
   where th.id = t.id
   returning * into t;
  if t.status = 'resolved' and t.kind = 'request' then
    insert into public.activity_logs (organization_id, project_id, actor_id, verb, target_label)
    values (t.organization_id, t.project_id, actor.id, 'resolved request', t.subject);
  end if;
  return t;
end $$;

create or replace function public.mark_thread_read(thread_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  t public.message_threads;
begin
  select * into t from public.message_threads th where th.id = mark_thread_read.thread_id;
  if not found or not private.can_view_org(t.organization_id) then
    raise exception 'thread not found' using errcode = 'P0002';
  end if;
  insert into public.thread_reads (thread_id, user_id, last_read_at) values (t.id, (select auth.uid()), now())
  on conflict on constraint thread_reads_pkey do update set last_read_at = excluded.last_read_at;
  -- Reading the thread clears its message notifications.
  update public.notifications n set read_at = now()
   where n.user_id = (select auth.uid()) and n.read_at is null and n.kind = 'message_received'
     and n.href in ('/admin/messages/' || t.id, '/workspace/messages/' || t.id);
end $$;

revoke all on function public.start_thread, public.post_message, public.set_thread_status, public.mark_thread_read from public, anon;
grant execute on function public.start_thread, public.post_message, public.set_thread_status, public.mark_thread_read to authenticated;
