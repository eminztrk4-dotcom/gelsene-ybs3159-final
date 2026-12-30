create table public.demo_business_stories (
  id uuid primary key,
  publisher_id uuid not null default auth.uid() references demo_private.business_publishers(user_id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  details text not null check (char_length(details) <= 500),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create table public.demo_business_story_likes (
  story_id uuid not null references public.demo_business_stories(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  primary key (story_id, user_id)
);
create table public.demo_business_threads (
  id uuid primary key default gen_random_uuid(),
  publisher_id uuid not null references demo_private.business_publishers(user_id) on delete cascade,
  visitor_id uuid not null references auth.users(id) on delete cascade,
  visitor_name text not null,
  last_message text not null,
  updated_at timestamptz not null default now(),
  unique (publisher_id, visitor_id),
  check (publisher_id <> visitor_id)
);
create table public.demo_business_messages (
  id uuid primary key,
  thread_id uuid not null references public.demo_business_threads(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  story_id uuid references public.demo_business_stories(id) on delete set null,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index demo_business_stories_expiry on public.demo_business_stories(expires_at);
create index demo_business_messages_thread_created on public.demo_business_messages(thread_id, created_at desc, id);
create index demo_business_threads_visitor on public.demo_business_threads(visitor_id, updated_at desc);

alter table public.demo_business_stories enable row level security;
alter table public.demo_business_story_likes enable row level security;
alter table public.demo_business_threads enable row level security;
alter table public.demo_business_messages enable row level security;
revoke all on public.demo_business_stories, public.demo_business_story_likes, public.demo_business_threads, public.demo_business_messages from public, anon, authenticated;
grant select on public.demo_business_stories, public.demo_business_story_likes, public.demo_business_threads, public.demo_business_messages to authenticated;
grant insert (id, title, details) on public.demo_business_stories to authenticated;
grant insert (story_id), delete on public.demo_business_story_likes to authenticated;

create function demo_private.has_business_story_photo(story uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from storage.objects o where o.bucket_id = 'business-stories'
    and o.name = auth.uid()::text || '/' || story::text
  );
$$;
revoke all on function demo_private.has_business_story_photo(uuid) from public, anon;
grant execute on function demo_private.has_business_story_photo(uuid) to authenticated;

create policy "Active campaign stories" on public.demo_business_stories for select to authenticated
using (expires_at > now());
create policy "Approved business creates stories" on public.demo_business_stories for insert to authenticated
with check (publisher_id = (select auth.uid()) and (select demo_private.can_publish_campaign()) and demo_private.has_business_story_photo(id));
create policy "Users can see their own story likes" on public.demo_business_story_likes for select to authenticated
using (user_id = (select auth.uid()));
create policy "Users like a live story" on public.demo_business_story_likes for insert to authenticated
with check (user_id = (select auth.uid()) and exists (
  select 1 from public.demo_business_stories s where s.id = story_id and s.publisher_id <> (select auth.uid())
));
create policy "Users may remove their own like" on public.demo_business_story_likes for delete to authenticated
using (user_id = (select auth.uid()));
create policy "Participants read business threads" on public.demo_business_threads for select to authenticated
using ((select auth.uid()) in (publisher_id, visitor_id));
create policy "Participants read business messages" on public.demo_business_messages for select to authenticated
using (exists (select 1 from public.demo_business_threads t where t.id = thread_id));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('business-stories', 'business-stories', false, 5242880, array['image/jpeg','image/png','image/webp']);
create policy "Approved business uploads own story cover" on storage.objects for insert to authenticated
with check (bucket_id = 'business-stories' and (select demo_private.can_publish_campaign())
  and split_part(name, '/', 1) = (select auth.uid())::text
  and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$');
create policy "Signed-in users read live story covers" on storage.objects for select to authenticated
using (bucket_id = 'business-stories' and exists (
  select 1 from public.demo_business_stories s
  where s.publisher_id::text = split_part(name, '/', 1) and s.id::text = split_part(name, '/', 2)
));
create function demo_private.campaign_display_name(person uuid)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select m.display_name from demo_private.members m
      join demo_private.rooms r on r.id = m.room_id where m.user_id = person
      order by r.expires_at desc limit 1),
    (select 'Hermanos' from demo_private.organizer where user_id = person),
    (select left(nullif(btrim(u.raw_user_meta_data->>'full_name'), ''), 80) from auth.users u where u.id = person),
    'Gelsene üyesi'
  );
$$;
revoke all on function demo_private.campaign_display_name(uuid) from public, anon, authenticated;

create function demo_private.business_story_likers(target_story uuid)
returns table (user_id uuid, display_name text) language sql stable security definer set search_path = '' as $$
  select l.user_id, demo_private.campaign_display_name(l.user_id)
  from public.demo_business_story_likes l join public.demo_business_stories s on s.id = l.story_id
  where l.story_id = target_story and s.publisher_id = auth.uid()
  order by 2, 1;
$$;
create function public.demo_business_story_likers(target_story uuid)
returns table (user_id uuid, display_name text) language sql stable set search_path = '' as $$
  select * from demo_private.business_story_likers(target_story);
$$;

create function demo_private.send_business_message(target_thread uuid, target_story uuid, message_body text, message_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  recipient uuid;
  conversation uuid;
  existing public.demo_business_messages;
begin
  if actor is null or message_id is null or message_body is null
    or char_length(btrim(message_body)) not between 1 and 1000 then
    raise exception 'DEMO_MESSAGE_INVALID' using errcode = '22023';
  end if;

  if target_thread is not null then
    select id into conversation from public.demo_business_threads
    where id = target_thread and actor in (publisher_id, visitor_id) for update;
  elsif target_story is not null then
    select publisher_id into recipient from public.demo_business_stories
    where id = target_story and expires_at > now() and publisher_id <> actor;
    if recipient is not null then
      insert into public.demo_business_threads(publisher_id, visitor_id, visitor_name, last_message)
        values (recipient, actor, demo_private.campaign_display_name(actor), btrim(message_body))
      on conflict (publisher_id, visitor_id) do update set visitor_name = excluded.visitor_name
      returning id into conversation;
    end if;
  end if;

  if conversation is null then raise exception 'DEMO_THREAD_UNAVAILABLE' using errcode = '42501'; end if;
  if target_thread is not null and target_story is not null then
    raise exception 'DEMO_MESSAGE_INVALID' using errcode = '22023';
  end if;

  insert into public.demo_business_messages(id, thread_id, sender_id, story_id, body)
  values (message_id, conversation, actor, target_story, btrim(message_body))
  on conflict (id) do nothing;
  if found then
    update public.demo_business_threads set last_message = btrim(message_body), updated_at = clock_timestamp()
      where id = conversation;
  else
    select * into existing from public.demo_business_messages where id = message_id;
    if existing.thread_id <> conversation or existing.sender_id <> actor or existing.body <> btrim(message_body)
      or existing.story_id is distinct from target_story then
      raise exception 'DEMO_MESSAGE_INVALID' using errcode = '22023';
    end if;
  end if;
  return conversation;
end;
$$;
create function public.demo_send_business_message(target_thread uuid, target_story uuid, message_body text, message_id uuid)
returns uuid language sql set search_path = '' as $$
  select demo_private.send_business_message(target_thread, target_story, message_body, message_id);
$$;
revoke all on function demo_private.business_story_likers(uuid), public.demo_business_story_likers(uuid),
  demo_private.send_business_message(uuid,uuid,text,uuid), public.demo_send_business_message(uuid,uuid,text,uuid) from public, anon;
grant execute on function demo_private.business_story_likers(uuid), public.demo_business_story_likers(uuid),
  demo_private.send_business_message(uuid,uuid,text,uuid), public.demo_send_business_message(uuid,uuid,text,uuid) to authenticated;

alter function demo_private.room_feed(uuid) rename to room_feed_before_business_gate;
alter function demo_private.send_room_message(uuid,text,uuid) rename to send_room_message_before_business_gate;
revoke execute on function demo_private.room_feed_before_business_gate(uuid),
  demo_private.send_room_message_before_business_gate(uuid,text,uuid) from public, anon, authenticated;

create or replace function public.demo_room_feed(target_room_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if demo_private.can_publish_campaign() then raise exception 'DEMO_ROOM_FORBIDDEN' using errcode = '42501'; end if;
  return demo_private.room_feed_before_business_gate(target_room_id);
end;
$$;
create or replace function public.demo_send_room_message(target_room_id uuid, message_body text, client_request_id uuid)
returns bigint language plpgsql security definer set search_path = '' as $$
begin
  if demo_private.can_publish_campaign() then raise exception 'DEMO_ROOM_FORBIDDEN' using errcode = '42501'; end if;
  return demo_private.send_room_message_before_business_gate(target_room_id, message_body, client_request_id);
end;
$$;
