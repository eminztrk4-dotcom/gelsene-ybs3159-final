-- Room admission codes expire independently of confirmed room membership.
create or replace function demo_private.require_room(target_room_id uuid) returns uuid
language plpgsql set search_path = '' as $$
declare caller uuid := auth.uid();
begin
  perform 1 from demo_private.rooms r join demo_private.members m on m.room_id = r.id
  where r.id = target_room_id and m.user_id = caller and r.closed_at is null
  for share of r;
  if not found then
    raise sqlstate 'PT404' using message = 'DEMO_ROOM_UNAVAILABLE';
  end if;
  return caller;
end;
$$;

create or replace function demo_private.open_room() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  room demo_private.rooms;
begin
  perform 1 from demo_private.organizer o where o.user_id = caller for update;
  if not found then
    raise sqlstate 'PT403' using message = 'DEMO_ORGANIZER_REQUIRED';
  end if;

  select * into room from demo_private.rooms
    where organizer_id = caller and closed_at is null;
  if not found then
    insert into demo_private.rooms (organizer_id, code)
    values (caller, upper(left(replace(gen_random_uuid()::text, '-', ''), 12)))
    returning * into room;
    insert into demo_private.members (room_id, user_id, display_name)
    values (room.id, caller, 'Gelsene Ekibi');
  elsif room.expires_at <= clock_timestamp() then
    update demo_private.rooms
      set code = upper(left(replace(gen_random_uuid()::text, '-', ''), 12)),
          expires_at = clock_timestamp() + interval '4 hours'
      where id = room.id returning * into room;
  end if;

  return jsonb_build_object('room_id', room.id, 'code', room.code, 'expires_at', room.expires_at);
end;
$$;

create table demo_private.room_messages (
  id bigint generated always as identity primary key,
  room_id uuid not null,
  sender_id uuid not null,
  request_id uuid not null,
  body text not null check (char_length(body) between 1 and 1000),
  sent_at timestamptz not null default clock_timestamp(),
  foreign key (room_id, sender_id) references demo_private.members on delete cascade,
  unique (room_id, sender_id, request_id)
);
create index demo_room_message_feed on demo_private.room_messages (room_id, id desc);
alter table demo_private.room_messages enable row level security;

create table demo_private.activities (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null,
  organizer_id uuid not null,
  request_id uuid not null,
  title text not null check (char_length(title) between 3 and 80),
  details text not null check (char_length(details) <= 300),
  slots_requested integer not null check (slots_requested between 1 and 100),
  published_at timestamptz not null,
  expires_at timestamptz generated always as ((published_at at time zone 'UTC' + interval '24 hours') at time zone 'UTC') stored,
  unique (room_id, id),
  unique (room_id, organizer_id, request_id),
  foreign key (room_id, organizer_id) references demo_private.members on delete cascade
);
create index demo_activity_expiry on demo_private.activities (room_id, expires_at);
alter table demo_private.activities enable row level security;

create table demo_private.activity_members (
  room_id uuid not null,
  activity_id uuid not null,
  user_id uuid not null,
  primary key (room_id, activity_id, user_id),
  foreign key (room_id, activity_id) references demo_private.activities (room_id, id) on delete cascade,
  foreign key (room_id, user_id) references demo_private.members on delete cascade
);
create index demo_activity_member_user on demo_private.activity_members (room_id, user_id);
alter table demo_private.activity_members enable row level security;

create function demo_private.room_feed(target_room_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare caller uuid := demo_private.require_room(target_room_id);
begin
  return jsonb_build_object(
    'messages', coalesce((
      select jsonb_agg(to_jsonb(page) order by page.id) from (
        select m.id, m.sender_id, person.display_name as sender_name, m.body, m.sent_at
        from demo_private.room_messages m join demo_private.members person
          on person.room_id = m.room_id and person.user_id = m.sender_id
        where m.room_id = target_room_id order by m.id desc limit 50
      ) page
    ), '[]'::jsonb),
    'activities', coalesce((
      select jsonb_agg(to_jsonb(plan) order by plan.published_at desc, plan.id desc) from (
        select a.id, a.organizer_id, person.display_name as organizer_name,
          a.title, a.details, a.slots_requested, a.published_at, a.expires_at,
          (select count(*) from demo_private.activity_members p
            where p.room_id = a.room_id and p.activity_id = a.id) as joined_count,
          exists (select 1 from demo_private.activity_members p
            where p.room_id = a.room_id and p.activity_id = a.id and p.user_id = caller) as joined_by_me
        from demo_private.activities a join demo_private.members person
          on person.room_id = a.room_id and person.user_id = a.organizer_id
        where a.room_id = target_room_id and a.expires_at > statement_timestamp()
      ) plan
    ), '[]'::jsonb)
  );
end;
$$;

create function demo_private.send_room_message(target_room_id uuid, message_body text, client_request_id uuid)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := demo_private.require_room(target_room_id);
  clean_body text := btrim(message_body, E' \t\r\n');
  result_id bigint;
begin
  if client_request_id is null or clean_body is null or char_length(clean_body) not between 1 and 1000 then
    raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
  end if;
  insert into demo_private.room_messages (room_id, sender_id, request_id, body)
    values (target_room_id, caller, client_request_id, clean_body)
    on conflict (room_id, sender_id, request_id) do nothing returning id into result_id;
  if result_id is null then
    select id into result_id from demo_private.room_messages
      where room_id = target_room_id and sender_id = caller and request_id = client_request_id and body = clean_body;
    if result_id is null then
      raise sqlstate 'PT409' using message = 'DEMO_REQUEST_CONFLICT';
    end if;
  end if;
  return result_id;
end;
$$;

create function demo_private.create_room_activity(target_room_id uuid, activity_title text, activity_details text,
  slots_requested integer, client_request_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := demo_private.require_room(target_room_id);
  clean_title text := btrim(activity_title, E' \t\r\n');
  clean_details text := btrim(activity_details, E' \t\r\n');
  result_id uuid;
begin
  if client_request_id is null or clean_title is null or char_length(clean_title) not between 3 and 80
    or clean_details is null or char_length(clean_details) > 300
    or slots_requested is null or slots_requested not between 1 and 100 then
    raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
  end if;
  insert into demo_private.activities (room_id, organizer_id, request_id, title, details, slots_requested, published_at)
    values (target_room_id, caller, client_request_id, clean_title, clean_details, slots_requested, clock_timestamp())
    on conflict on constraint activities_room_id_organizer_id_request_id_key do nothing returning id into result_id;
  if result_id is null then
    select a.id into result_id from demo_private.activities a
      where a.room_id = target_room_id and a.organizer_id = caller and a.request_id = client_request_id
        and a.title = clean_title and a.details = clean_details and a.slots_requested = create_room_activity.slots_requested;
    if result_id is null then
      raise sqlstate 'PT409' using message = 'DEMO_REQUEST_CONFLICT';
    end if;
  end if;
  return result_id;
end;
$$;

create function demo_private.join_room_activity(target_room_id uuid, target_activity_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := demo_private.require_room(target_room_id);
  plan demo_private.activities;
begin
  -- Lock before checking expiry, repeat membership, or remaining capacity.
  select * into plan from demo_private.activities
    where room_id = target_room_id and id = target_activity_id for update;
  if not found or plan.expires_at <= clock_timestamp() then
    raise sqlstate 'PT404' using message = 'DEMO_ACTIVITY_UNAVAILABLE';
  end if;
  if plan.organizer_id = caller then
    raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
  end if;
  if exists (select 1 from demo_private.activity_members
    where room_id = target_room_id and activity_id = target_activity_id and user_id = caller) then
    return;
  end if;
  if (select count(*) from demo_private.activity_members
    where room_id = target_room_id and activity_id = target_activity_id) >= plan.slots_requested then
    raise sqlstate 'PT409' using message = 'DEMO_ACTIVITY_FULL';
  end if;
  insert into demo_private.activity_members (room_id, activity_id, user_id)
    values (target_room_id, target_activity_id, caller);
  -- Create a row version so stronger transaction isolation cannot use a stale snapshot after waiting.
  update demo_private.activities set published_at = plan.published_at where id = target_activity_id;
end;
$$;

create function public.demo_room_feed(target_room_id uuid) returns jsonb
language sql set search_path = '' as $$ select demo_private.room_feed(target_room_id); $$;
create function public.demo_send_room_message(target_room_id uuid, message_body text, client_request_id uuid) returns bigint
language sql set search_path = '' as $$ select demo_private.send_room_message(target_room_id, message_body, client_request_id); $$;
create function public.demo_create_room_activity(target_room_id uuid, activity_title text, activity_details text,
  slots_requested integer, client_request_id uuid) returns uuid
language sql set search_path = ''
as $$ select demo_private.create_room_activity(target_room_id, activity_title, activity_details, slots_requested, client_request_id); $$;
create function public.demo_join_room_activity(target_room_id uuid, target_activity_id uuid) returns void
language sql set search_path = '' as $$ select demo_private.join_room_activity(target_room_id, target_activity_id); $$;

revoke execute on function demo_private.room_feed(uuid), demo_private.send_room_message(uuid,text,uuid),
  demo_private.create_room_activity(uuid,text,text,integer,uuid), demo_private.join_room_activity(uuid,uuid),
  public.demo_room_feed(uuid), public.demo_send_room_message(uuid,text,uuid),
  public.demo_create_room_activity(uuid,text,text,integer,uuid), public.demo_join_room_activity(uuid,uuid)
  from public, anon, authenticated;
grant execute on function demo_private.room_feed(uuid), demo_private.send_room_message(uuid,text,uuid),
  demo_private.create_room_activity(uuid,text,text,integer,uuid), demo_private.join_room_activity(uuid,uuid),
  public.demo_room_feed(uuid), public.demo_send_room_message(uuid,text,uuid),
  public.demo_create_room_activity(uuid,text,text,integer,uuid), public.demo_join_room_activity(uuid,uuid)
  to authenticated;
