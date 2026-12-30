insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bak-bi', 'bak-bi', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create function demo_private.can_access_bak_bi(object_name text, writing boolean)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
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

revoke all on function demo_private.can_access_bak_bi(text, boolean) from public, anon;
grant execute on function demo_private.can_access_bak_bi(text, boolean) to authenticated;

create policy "Room members can read live Bak bi photos" on storage.objects for select to authenticated
using (bucket_id = 'bak-bi' and created_at > now() - interval '24 hours'
  and demo_private.can_access_bak_bi(name, false));

create policy "Room members can add their own Bak bi photos" on storage.objects for insert to authenticated
with check (bucket_id = 'bak-bi' and demo_private.can_access_bak_bi(name, true));

create function public.demo_bak_bi_feed(target_room_id uuid)
returns table (path text, display_name text, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.name, coalesce(author.display_name, 'Oda üyesi'), o.created_at + interval '24 hours'
  from storage.objects o
  left join demo_private.members author on author.room_id = target_room_id
    and author.user_id::text = split_part(split_part(o.name, '/', 2), '_', 1)
  where o.bucket_id = 'bak-bi' and split_part(o.name, '/', 1) = target_room_id::text
    and o.created_at > now() - interval '24 hours'
    and demo_private.can_access_bak_bi(o.name, false)
  order by o.created_at desc, o.name desc;
$$;

revoke all on function public.demo_bak_bi_feed(uuid) from public, anon;
grant execute on function public.demo_bak_bi_feed(uuid) to authenticated;

create function public.demo_bak_bi_expired_paths()
returns table (path text)
language sql stable security definer set search_path = '' as $$
  select o.name from storage.objects o
  where o.bucket_id = 'bak-bi' and o.created_at <= now() - interval '24 hours'
  order by o.created_at, o.name limit 100;
$$;

revoke all on function public.demo_bak_bi_expired_paths() from public, anon, authenticated;
grant execute on function public.demo_bak_bi_expired_paths() to service_role;
