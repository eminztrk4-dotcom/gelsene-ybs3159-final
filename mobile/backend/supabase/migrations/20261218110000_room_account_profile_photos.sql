create or replace function demo_private.can_access_profile_photo(object_name text, writing boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when split_part(object_name, '/', 1) = 'accounts' then
      object_name = 'accounts/' || split_part(object_name, '/', 2)
      and (
        (object_name = 'accounts/' || auth.uid()::text
          and not coalesce((auth.jwt()->>'is_anonymous')::boolean, false))
        or (not writing and exists (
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
    when split_part(object_name, '/', 1) = 'rooms' then exists (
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
