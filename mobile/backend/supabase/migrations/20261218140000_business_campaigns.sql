create table demo_private.business_publishers (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table demo_private.business_publishers enable row level security;

create function demo_private.can_publish_campaign()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from demo_private.business_publishers b where b.user_id = auth.uid());
$$;
revoke all on function demo_private.can_publish_campaign() from public, anon;
grant execute on function demo_private.can_publish_campaign() to authenticated;

create function public.demo_can_publish_campaign()
returns boolean language sql stable security invoker set search_path = '' as $$
  select demo_private.can_publish_campaign();
$$;
revoke all on function public.demo_can_publish_campaign() from public, anon;
grant execute on function public.demo_can_publish_campaign() to authenticated;

create table public.demo_business_campaigns (
  id uuid primary key default gen_random_uuid(),
  publisher_id uuid not null default auth.uid() references demo_private.business_publishers(user_id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 80),
  offer text not null check (char_length(btrim(offer)) between 1 and 100),
  details text not null check (char_length(btrim(details)) between 1 and 500),
  created_at timestamptz not null default now()
);
alter table public.demo_business_campaigns enable row level security;
revoke all on public.demo_business_campaigns from public, anon, authenticated;
grant select (id, title, offer, details, created_at) on public.demo_business_campaigns to authenticated;
grant insert (title, offer, details) on public.demo_business_campaigns to authenticated;
create policy "Signed-in users read venue campaigns" on public.demo_business_campaigns
for select to authenticated using (true);
create policy "Approved business publishes campaigns" on public.demo_business_campaigns
for insert to authenticated with check (
  publisher_id = (select auth.uid()) and (select demo_private.can_publish_campaign())
);
create index demo_business_campaigns_created_idx on public.demo_business_campaigns (created_at desc, id desc);
