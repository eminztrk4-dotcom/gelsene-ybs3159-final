-- PERF-08: Cap Bak bi feed at 100 photos per query.
create or replace function public.demo_bak_bi_feed(target_room_id uuid)
returns table (path text, display_name text, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select o.name, coalesce(author.display_name, 'Oda üyesi'), o.created_at + interval '24 hours'
  from storage.objects o
  left join demo_private.members author on author.room_id = target_room_id
    and author.user_id::text = split_part(split_part(o.name, '/', 2), '_', 1)
  where o.bucket_id = 'bak-bi' and split_part(o.name, '/', 1) = target_room_id::text
    and o.created_at > now() - interval '24 hours'
    and demo_private.can_access_bak_bi(o.name, false)
  order by o.created_at desc, o.name desc
  limit 100;
$$;

-- BUG-12: Allow approved businesses to delete their own stories and story covers.
grant delete on public.demo_business_stories to authenticated;

create policy "Approved business deletes own stories"
  on public.demo_business_stories for delete to authenticated
  using (
    publisher_id = (select auth.uid())
    and (select demo_private.can_publish_campaign())
  );

create policy "Approved business reads own story covers"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'business-stories'
    and (select demo_private.can_publish_campaign())
    and split_part(name, '/', 1) = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$'
  );

create policy "Approved business deletes own story cover"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'business-stories'
    and (select demo_private.can_publish_campaign())
    and split_part(name, '/', 1) = (select auth.uid())::text
    and name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$'
  );

-- BUG-12: Expired & orphaned business-stories Storage object lookup for scheduled cleanup.
create or replace function public.demo_business_stories_expired_paths()
returns table (path text)
language sql stable security definer set search_path = '' as $$
  select o.name from storage.objects o
  left join public.demo_business_stories s
    on s.publisher_id::text = split_part(o.name, '/', 1)
   and s.id::text = split_part(o.name, '/', 2)
  where o.bucket_id = 'business-stories'
    and (
      (s.id is not null and s.expires_at <= now())
      or (s.id is null and o.created_at <= now() - interval '10 minutes')
    )
  order by o.created_at, o.name
  limit 100;
$$;

revoke all on function public.demo_business_stories_expired_paths() from public, anon, authenticated;
grant execute on function public.demo_business_stories_expired_paths() to service_role;
