insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profile-photos', 'profile-photos', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp']);

create function demo_private.can_access_profile_photo(object_name text, writing boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select case
    when split_part(object_name, '/', 1) = 'accounts' then
      object_name = 'accounts/' || auth.uid()::text
      and not coalesce((auth.jwt()->>'is_anonymous')::boolean, false)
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

revoke all on function demo_private.can_access_profile_photo(text, boolean) from public, anon;
grant execute on function demo_private.can_access_profile_photo(text, boolean) to authenticated;

create policy "Read profile photos" on storage.objects for select to authenticated
using (bucket_id = 'profile-photos' and demo_private.can_access_profile_photo(name, false));

create policy "Add own profile photo" on storage.objects for insert to authenticated
with check (bucket_id = 'profile-photos' and demo_private.can_access_profile_photo(name, true));

create policy "Replace own profile photo" on storage.objects for update to authenticated
using (bucket_id = 'profile-photos' and demo_private.can_access_profile_photo(name, true))
with check (bucket_id = 'profile-photos' and demo_private.can_access_profile_photo(name, true));
