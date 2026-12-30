create or replace function demo_private.leave_room_activity(target_room_id uuid, target_activity_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := demo_private.require_room(target_room_id);
begin
  delete from demo_private.activity_members
  where room_id = target_room_id
    and activity_id = target_activity_id
    and user_id = caller;
end;
$$;

create or replace function demo_private.cancel_room_activity(target_room_id uuid, target_activity_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := demo_private.require_room(target_room_id);
begin
  delete from demo_private.activities
  where room_id = target_room_id
    and id = target_activity_id
    and organizer_id = caller;
  if not found then
    raise sqlstate 'PT404' using message = 'DEMO_ACTIVITY_UNAVAILABLE';
  end if;
end;
$$;

create or replace function public.demo_leave_room_activity(target_room_id uuid, target_activity_id uuid) returns void
language sql security invoker set search_path = '' as $$
  select demo_private.leave_room_activity(target_room_id, target_activity_id);
$$;

create or replace function public.demo_cancel_room_activity(target_room_id uuid, target_activity_id uuid) returns void
language sql security invoker set search_path = '' as $$
  select demo_private.cancel_room_activity(target_room_id, target_activity_id);
$$;

revoke all on function
  demo_private.leave_room_activity(uuid, uuid),
  demo_private.cancel_room_activity(uuid, uuid),
  public.demo_leave_room_activity(uuid, uuid),
  public.demo_cancel_room_activity(uuid, uuid)
  from public, anon, authenticated;

grant execute on function
  demo_private.leave_room_activity(uuid, uuid),
  demo_private.cancel_room_activity(uuid, uuid),
  public.demo_leave_room_activity(uuid, uuid),
  public.demo_cancel_room_activity(uuid, uuid)
  to authenticated;
