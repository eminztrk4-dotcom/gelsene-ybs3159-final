create schema demo_private;
revoke all on schema demo_private from public, anon, authenticated;
grant usage on schema demo_private to authenticated;

create table demo_private.organizer (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users(id) on delete cascade
);

create table demo_private.rooms (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references auth.users(id) on delete cascade,
  code text not null unique,
  expires_at timestamptz not null default (now() + interval '4 hours'),
  closed_at timestamptz
);

create unique index demo_rooms_one_open
  on demo_private.rooms (organizer_id) where closed_at is null;

create table demo_private.members (
  room_id uuid not null references demo_private.rooms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  primary key (room_id, user_id)
);
create index demo_members_by_user on demo_private.members (user_id);

alter table demo_private.organizer enable row level security;
alter table demo_private.rooms enable row level security;
alter table demo_private.members enable row level security;

create function demo_private.open_room()
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
  room demo_private.rooms;
begin
  perform 1 from demo_private.organizer as organizer
    where organizer.user_id = caller for update;
  if not found then
    raise sqlstate 'PT403' using message = 'DEMO_ORGANIZER_REQUIRED';
  end if;

  update demo_private.rooms set closed_at = now()
    where organizer_id = caller and closed_at is null and expires_at <= now();

  select * into room from demo_private.rooms
    where organizer_id = caller and closed_at is null;
  if not found then
    insert into demo_private.rooms (organizer_id, code)
    values (caller, upper(left(replace(gen_random_uuid()::text, '-', ''), 12)))
    returning * into room;

    insert into demo_private.members (room_id, user_id, display_name)
    values (room.id, caller, 'Gelsene Ekibi');
  end if;

  return jsonb_build_object('room_id', room.id, 'code', room.code, 'expires_at', room.expires_at);
end;
$$;

create function demo_private.join_room(room_code text, nickname text)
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

create function demo_private.close_room(target_room_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  caller uuid := auth.uid();
begin
  perform 1 from demo_private.organizer as organizer
    where organizer.user_id = caller for update;
  if not found then
    raise sqlstate 'PT403' using message = 'DEMO_ORGANIZER_REQUIRED';
  end if;

  update demo_private.rooms set closed_at = coalesce(closed_at, now())
    where id = target_room_id and organizer_id = caller;
  if not found then
    raise sqlstate 'PT404' using message = 'DEMO_ROOM_UNAVAILABLE';
  end if;
end;
$$;

create function public.demo_open_room() returns jsonb
language sql set search_path = ''
as $$ select demo_private.open_room(); $$;

create function public.demo_join_room(room_code text, nickname text) returns jsonb
language sql set search_path = ''
as $$ select demo_private.join_room(room_code, nickname); $$;

create function public.demo_close_room(target_room_id uuid) returns void
language sql set search_path = ''
as $$ select demo_private.close_room(target_room_id); $$;

revoke all on function demo_private.open_room(), demo_private.join_room(text, text),
  demo_private.close_room(uuid), public.demo_open_room(), public.demo_join_room(text, text),
  public.demo_close_room(uuid) from public, anon, authenticated;
grant execute on function demo_private.open_room(), demo_private.join_room(text, text),
  demo_private.close_room(uuid), public.demo_open_room(), public.demo_join_room(text, text),
  public.demo_close_room(uuid) to authenticated;
