create or replace function demo_private.join_room(room_code text, nickname text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  clean_code text := upper(btrim(room_code));
  clean_name text := btrim(nickname);
  room_id uuid;
begin
  if caller is null then
    raise sqlstate 'PT401' using message = 'DEMO_SESSION_REQUIRED';
  end if;
  if demo_private.can_publish_campaign() then
    raise exception 'DEMO_ROOM_FORBIDDEN' using errcode = '42501';
  end if;
  if clean_code is null or clean_code !~ '^[0-9A-F]{12}$'
    or clean_name is null or char_length(clean_name) not between 2 and 40
    or clean_name ~ '[[:cntrl:]]' then
    raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
  end if;

  select room.id into room_id from demo_private.rooms as room
    where room.code = clean_code and room.closed_at is null and room.expires_at > now()
    for share;
  if not found then
    raise sqlstate 'PT404' using message = 'DEMO_ROOM_UNAVAILABLE';
  end if;

  insert into demo_private.members (room_id, user_id, display_name)
  values (room_id, caller, clean_name)
  on conflict on constraint members_pkey do nothing;

  return jsonb_build_object('room_id', room_id, 'user_id', caller);
end;
$$;

create or replace function demo_private.require_room(target_room_id uuid) returns uuid
language plpgsql set search_path = '' as $$
declare caller uuid := auth.uid();
begin
  if demo_private.can_publish_campaign() then
    raise exception 'DEMO_ROOM_FORBIDDEN' using errcode = '42501';
  end if;
  perform 1 from demo_private.rooms r join demo_private.members m on m.room_id = r.id
  where r.id = target_room_id and m.user_id = caller and r.closed_at is null
  for share of r;
  if not found then
    raise sqlstate 'PT404' using message = 'DEMO_ROOM_UNAVAILABLE';
  end if;
  return caller;
end;
$$;

create or replace function demo_private.can_access_bak_bi(object_name text, writing boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select not demo_private.can_publish_campaign() and exists (
    select 1 from demo_private.members m
    join demo_private.rooms r on r.id = m.room_id
    where m.user_id = auth.uid()
      and r.closed_at is null and r.expires_at > now()
      and split_part(object_name, '/', 1) = r.id::text
      and object_name !~ '/[^/]+/'
      and split_part(object_name, '/', 2) ~ '^[0-9a-f-]{36}_[0-9a-f-]{36}$'
      and (not writing or split_part(split_part(object_name, '/', 2), '_', 1) = m.user_id::text)
  );
$$;

create or replace function demo_private.can_access_profile_photo(object_name text, writing boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when split_part(object_name, '/', 1) = 'accounts' then
      object_name = 'accounts/' || split_part(object_name, '/', 2)
      and (
        (object_name = 'accounts/' || auth.uid()::text
          and not coalesce((auth.jwt()->>'is_anonymous')::boolean, false))
        or (not writing and not demo_private.can_publish_campaign() and exists (
          select 1 from demo_private.members viewer
          join demo_private.members subject on subject.room_id = viewer.room_id
          join demo_private.rooms room on room.id = viewer.room_id
          join auth.users owner on owner.id = subject.user_id
          where viewer.user_id = auth.uid()
            and subject.user_id::text = split_part(object_name, '/', 2)
            and owner.is_anonymous = false
            and room.closed_at is null and room.expires_at > now()
        ))
      )
    when split_part(object_name, '/', 1) = 'rooms' then
      not demo_private.can_publish_campaign() and exists (
        select 1 from demo_private.rooms r
        join demo_private.members viewer on viewer.room_id = r.id and viewer.user_id = auth.uid()
        join demo_private.members subject on subject.room_id = r.id
        where r.closed_at is null and r.expires_at > now()
          and r.id::text = split_part(object_name, '/', 2)
          and object_name = 'rooms/' || r.id::text || '/' || subject.user_id::text
          and (not writing or subject.user_id = viewer.user_id)
      )
    else false
  end;
$$;
