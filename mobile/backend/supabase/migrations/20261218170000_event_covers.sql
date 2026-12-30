-- Keep covers out of the frequently polled room feed. Existing plans can lack a cover.
create table demo_private.activity_covers (
  activity_id uuid primary key references demo_private.activities(id) on delete cascade,
  cover text not null
);
alter table demo_private.activity_covers enable row level security;
revoke all on demo_private.activity_covers from public, anon, authenticated;
drop function public.demo_create_room_activity(uuid,text,text,integer,uuid);
revoke execute on function demo_private.create_room_activity(uuid,text,text,integer,uuid) from public, anon, authenticated;

create function public.demo_create_room_activity(target_room_id uuid, activity_title text,
  activity_details text, slots_requested integer, client_request_id uuid, activity_cover text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  result_id uuid;
  bytes bytea;
begin
  perform demo_private.require_room(target_room_id);
  if demo_private.can_publish_campaign() then
    raise exception 'DEMO_ROOM_FORBIDDEN' using errcode = '42501';
  end if;
  if activity_cover is null or octet_length(activity_cover) > 6990531 then
    raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
  end if;
  if activity_cover not in ('meet','sport','coffee','music','hike','game','art','cinema','book','bike') then
    if left(activity_cover,23) <> 'data:image/jpeg;base64,' and left(activity_cover,22) <> 'data:image/png;base64,' then
      raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
    end if;
    begin
      bytes := decode(substr(activity_cover, strpos(activity_cover, ',') + 1), 'base64');
    exception when data_exception then
      raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
    end;
    if octet_length(bytes) not between 32 and 5242880 or not (
      (left(activity_cover,23) = 'data:image/jpeg;base64,' and starts_with(encode(substr(bytes,1,3),'hex'),'ffd8ff')
        and encode(substr(bytes,octet_length(bytes)-1,2),'hex') = 'ffd9')
      or (left(activity_cover,22) = 'data:image/png;base64,' and encode(substr(bytes,1,8),'hex') = '89504e470d0a1a0a'
        and encode(substr(bytes,octet_length(bytes)-7,8),'hex') = '49454e44ae426082')
    ) then
      raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
    end if;
  end if;
  result_id := demo_private.create_room_activity(target_room_id, activity_title, activity_details, slots_requested, client_request_id);
  insert into demo_private.activity_covers values (result_id, activity_cover) on conflict do nothing;
  if not found and not exists (select 1 from demo_private.activity_covers where activity_id=result_id and cover=activity_cover) then
    raise sqlstate 'PT409' using message = 'DEMO_REQUEST_CONFLICT';
  end if;
  return result_id;
end;
$$;

create function public.demo_activity_cover(target_room_id uuid, target_activity_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
begin
  perform demo_private.require_room(target_room_id);
  if demo_private.can_publish_campaign() then
    raise exception 'DEMO_ROOM_FORBIDDEN' using errcode = '42501';
  end if;
  return (select c.cover from demo_private.activity_covers c join demo_private.activities a on a.id=c.activity_id
    where a.id=target_activity_id and a.room_id=target_room_id and a.expires_at>statement_timestamp());
end;
$$;
revoke execute on function public.demo_create_room_activity(uuid,text,text,integer,uuid,text),
  public.demo_activity_cover(uuid,uuid) from public, anon;
grant execute on function public.demo_create_room_activity(uuid,text,text,integer,uuid,text),
  public.demo_activity_cover(uuid,uuid) to authenticated;
