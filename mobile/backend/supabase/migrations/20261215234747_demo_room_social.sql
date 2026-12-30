alter table demo_private.members
  add column about text not null default '' check (char_length(about) <= 240),
  add column last_seen timestamptz;
create table demo_private.messages (
  id bigint generated always as identity primary key,
  room_id uuid not null,
  sender_id uuid not null,
  recipient_id uuid not null,
  request_id uuid not null,
  body text not null check (char_length(body) between 1 and 1000),
  sent_at timestamptz not null default now(),
  check (sender_id <> recipient_id),
  foreign key (room_id, sender_id) references demo_private.members on delete cascade,
  foreign key (room_id, recipient_id) references demo_private.members on delete cascade,
  unique (room_id, sender_id, request_id)
);
alter table demo_private.messages enable row level security;
create index demo_message_thread on demo_private.messages (room_id, sender_id, recipient_id, id desc);
create index demo_message_recipient on demo_private.messages (room_id, recipient_id);
create index demo_member_online on demo_private.members (room_id, last_seen);

create function demo_private.require_room(target_room_id uuid) returns uuid
language plpgsql set search_path = '' as $$
declare caller uuid := auth.uid();
begin
  perform 1 from demo_private.rooms r join demo_private.members m on m.room_id = r.id
  where r.id = target_room_id and m.user_id = caller
    and r.closed_at is null and r.expires_at > now() for share of r;
  if not found then
    raise sqlstate 'PT404' using message = 'DEMO_ROOM_UNAVAILABLE';
  end if;
  return caller;
end;
$$;

create function demo_private.presence(target_room_id uuid, online boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare caller uuid := demo_private.require_room(target_room_id);
begin
  update demo_private.members set last_seen = case when online then now() end
    where room_id = target_room_id and user_id = caller;
  return coalesce((
    select jsonb_agg(jsonb_build_object('user_id', m.user_id, 'display_name', m.display_name,
      'about', m.about) order by m.display_name, m.user_id)
    from demo_private.members m
    where m.room_id = target_room_id and m.last_seen > now() - interval '45 seconds'
  ), '[]'::jsonb);
end;
$$;

create function demo_private.set_about(target_room_id uuid, profile_about text) returns void
language plpgsql security definer set search_path = '' as $$
declare caller uuid := demo_private.require_room(target_room_id);
begin
  if profile_about is null or char_length(btrim(profile_about)) > 240 then
    raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
  end if;
  update demo_private.members set about = btrim(profile_about)
    where room_id = target_room_id and user_id = caller;
end;
$$;

create function demo_private.conversation(target_room_id uuid, peer_id uuid, before_id bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare caller uuid := demo_private.require_room(target_room_id);
begin
  if peer_id is null or peer_id = caller or not exists (
    select 1 from demo_private.members where room_id = target_room_id and user_id = peer_id
  ) then
    raise sqlstate 'PT404' using message = 'DEMO_MEMBER_UNAVAILABLE';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object('id', page.id, 'sender_id', page.sender_id,
      'body', page.body, 'sent_at', page.sent_at) order by page.id)
    from (
      select m.id, m.sender_id, m.body, m.sent_at from demo_private.messages m
      where m.room_id = target_room_id and (before_id is null or m.id < before_id)
        and ((m.sender_id = caller and m.recipient_id = peer_id)
          or (m.sender_id = peer_id and m.recipient_id = caller))
      order by m.id desc limit 50
    ) page
  ), '[]'::jsonb);
end;
$$;

create function demo_private.send_message(target_room_id uuid, peer_id uuid, message_body text, client_request_id uuid)
returns bigint language plpgsql security definer set search_path = '' as $$
declare caller uuid := demo_private.require_room(target_room_id);
  message_id bigint;
begin
  if client_request_id is null or message_body is null
    or char_length(btrim(message_body)) not between 1 and 1000 then
    raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
  end if;
  if peer_id is null or peer_id = caller or not exists (
    select 1 from demo_private.members where room_id = target_room_id and user_id = peer_id
  ) then
    raise sqlstate 'PT404' using message = 'DEMO_MEMBER_UNAVAILABLE';
  end if;
  insert into demo_private.messages (room_id, sender_id, recipient_id, request_id, body)
    values (target_room_id, caller, peer_id, client_request_id, btrim(message_body))
    on conflict (room_id, sender_id, request_id) do nothing returning id into message_id;
  if message_id is null then
    select id into message_id from demo_private.messages where room_id = target_room_id
      and sender_id = caller and request_id = client_request_id
      and recipient_id = peer_id and body = btrim(message_body);
    if message_id is null then
      raise sqlstate 'PT409' using message = 'DEMO_REQUEST_CONFLICT';
    end if;
  end if;
  return message_id;
end;
$$;

create function public.demo_presence(target_room_id uuid, online boolean) returns jsonb
language sql set search_path = '' as $$ select demo_private.presence(target_room_id, online); $$;
create function public.demo_set_about(target_room_id uuid, profile_about text) returns void
language sql set search_path = '' as $$ select demo_private.set_about(target_room_id, profile_about); $$;
create function public.demo_conversation(target_room_id uuid, peer_id uuid, before_id bigint default null) returns jsonb
language sql set search_path = '' as $$ select demo_private.conversation(target_room_id, peer_id, before_id); $$;
create function public.demo_send_message(target_room_id uuid, peer_id uuid, message_body text, client_request_id uuid)
returns bigint language sql set search_path = ''
as $$ select demo_private.send_message(target_room_id, peer_id, message_body, client_request_id); $$;

revoke execute on function demo_private.require_room(uuid) from public, anon, authenticated;
revoke execute on function demo_private.presence(uuid,boolean), demo_private.set_about(uuid,text),
  demo_private.conversation(uuid,uuid,bigint), demo_private.send_message(uuid,uuid,text,uuid),
  public.demo_presence(uuid,boolean), public.demo_set_about(uuid,text),
  public.demo_conversation(uuid,uuid,bigint), public.demo_send_message(uuid,uuid,text,uuid)
  from public, anon, authenticated;
grant execute on function demo_private.presence(uuid,boolean), demo_private.set_about(uuid,text),
  demo_private.conversation(uuid,uuid,bigint), demo_private.send_message(uuid,uuid,text,uuid),
  public.demo_presence(uuid,boolean), public.demo_set_about(uuid,text),
  public.demo_conversation(uuid,uuid,bigint), public.demo_send_message(uuid,uuid,text,uuid)
  to authenticated;
