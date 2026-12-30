-- 1. Enrich business_publishers with dynamic display metadata and mark existing seed business.
alter table demo_private.business_publishers
  add column if not exists display_name text not null default 'Bandırma Gym',
  add column if not exists category text not null default 'Spor salonu',
  add column if not exists city text not null default 'Bandırma',
  add column if not exists is_seed boolean not null default false;

update demo_private.business_publishers
  set display_name = 'Bandırma Gym',
      category = 'Spor salonu',
      city = 'Bandırma',
      is_seed = true
where is_seed = false;

-- 2. Return signed-in business profile dynamically (null if caller is not a business).
create or replace function demo_private.business_profile()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'display_name', b.display_name,
    'category', b.category,
    'city', b.city
  )
  from demo_private.business_publishers b
  where b.user_id = auth.uid();
$$;

create or replace function public.demo_business_profile()
returns jsonb language sql stable security invoker set search_path = '' as $$
  select demo_private.business_profile();
$$;

revoke all on function demo_private.business_profile(), public.demo_business_profile()
  from public, anon, authenticated;
grant execute on function demo_private.business_profile(), public.demo_business_profile()
  to authenticated;

-- 3. Add publisher_name / publisher_city to public business tables & stamp via trigger.
alter table public.demo_business_campaigns
  add column if not exists publisher_name text not null default 'Bandırma Gym',
  add column if not exists publisher_city text not null default 'Bandırma';
grant select (publisher_name, publisher_city) on public.demo_business_campaigns to authenticated;

alter table public.demo_business_stories
  add column if not exists publisher_name text not null default 'Bandırma Gym';
grant select (publisher_name) on public.demo_business_stories to authenticated;

alter table public.demo_business_threads
  add column if not exists publisher_name text not null default 'Bandırma Gym';
grant select (publisher_name) on public.demo_business_threads to authenticated;

create or replace function demo_private.stamp_campaign_publisher()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  pub demo_private.business_publishers;
begin
  select * into pub from demo_private.business_publishers where user_id = new.publisher_id;
  if found then
    new.publisher_name := pub.display_name;
    new.publisher_city := pub.city;
  end if;
  return new;
end;
$$;

drop trigger if exists stamp_campaign_publisher on public.demo_business_campaigns;
create trigger stamp_campaign_publisher
  before insert on public.demo_business_campaigns
  for each row execute function demo_private.stamp_campaign_publisher();

create or replace function demo_private.stamp_publisher_name()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  pub_name text;
begin
  select b.display_name into pub_name from demo_private.business_publishers b where b.user_id = new.publisher_id;
  if pub_name is not null then
    new.publisher_name := pub_name;
  end if;
  return new;
end;
$$;

drop trigger if exists stamp_story_publisher on public.demo_business_stories;
create trigger stamp_story_publisher
  before insert on public.demo_business_stories
  for each row execute function demo_private.stamp_publisher_name();

drop trigger if exists stamp_thread_publisher on public.demo_business_threads;
create trigger stamp_thread_publisher
  before insert on public.demo_business_threads
  for each row execute function demo_private.stamp_publisher_name();

revoke all on function demo_private.stamp_campaign_publisher(), demo_private.stamp_publisher_name()
  from public, anon, authenticated;

-- 4. Auto-enroll newly registered business accounts into business_publishers with their own name/category/city.
create or replace function demo_private.sync_business_publisher()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  b_name text;
  b_cat text;
  b_city text;
begin
  if new.is_anonymous = false and lower(btrim(coalesce(meta->>'registration_kind', ''))) = 'business' then
    b_name := coalesce(
      nullif(left(btrim(coalesce(meta->>'business_name', '')), 80), ''),
      nullif(left(btrim(coalesce(meta->>'full_name', '')), 80), ''),
      'Gelsene İşletme'
    );
    b_cat := coalesce(nullif(left(btrim(coalesce(meta->>'category', '')), 40), ''), 'İşletme');
    b_city := coalesce(nullif(left(btrim(coalesce(meta->>'city', '')), 40), ''), 'Bandırma');

    insert into demo_private.business_publishers (user_id, display_name, category, city, is_seed)
    values (new.id, b_name, b_cat, b_city, false)
    on conflict (user_id) do update
      set display_name = excluded.display_name,
          category = excluded.category,
          city = excluded.city
    where demo_private.business_publishers.is_seed = false;
  end if;
  return new;
end;
$$;

revoke all on function demo_private.sync_business_publisher() from public, anon, authenticated;

drop trigger if exists sync_business_publisher on auth.users;
create trigger sync_business_publisher
  after insert or update of raw_user_meta_data on auth.users
  for each row execute function demo_private.sync_business_publisher();

-- 5. Signup gate: allow anonymous room-code guests everywhere, and allow mobile demo signups up to 4 personal + 4 new business accounts.
create or replace function demo_private.gate_guest_signup(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  candidate jsonb := event->'user';
  meta jsonb := coalesce(candidate->'user_metadata', candidate->'raw_user_meta_data', '{}'::jsonb);
  room_code text := upper(btrim(coalesce(meta->>'demo_room_code', '')));
  reg_kind text := lower(btrim(coalesce(meta->>'registration_kind', '')));
  channel text := lower(btrim(coalesce(meta->>'signup_channel', '')));
  existing_count integer := 0;
begin
  if candidate->'is_anonymous' = 'true'::jsonb then
    if exists (
      select 1 from demo_private.rooms r
      where r.code = room_code and r.closed_at is null and r.expires_at > now()
    ) then
      return '{}'::jsonb;
    end if;
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 403, 'message', 'DEMO_ROOM_UNAVAILABLE'
    ));
  end if;

  if channel = 'mobile' and nullif(btrim(coalesce(candidate->>'email', '')), '') is not null then
    if reg_kind = 'member' then
      select count(*) into existing_count
      from auth.users u
      where u.is_anonymous = false
        and lower(btrim(coalesce(u.raw_user_meta_data->>'registration_kind', ''))) = 'member';
      if existing_count < 4 then
        return '{}'::jsonb;
      end if;
      return jsonb_build_object('error', jsonb_build_object(
        'http_code', 403, 'message', 'DEMO_MEMBER_SIGNUP_LIMIT'
      ));
    elsif reg_kind = 'business' then
      select count(*) into existing_count
      from auth.users u
      where u.is_anonymous = false
        and lower(btrim(coalesce(u.raw_user_meta_data->>'registration_kind', ''))) = 'business'
        and not exists (
          select 1 from demo_private.business_publishers bp
          where bp.user_id = u.id and bp.is_seed
        );
      if existing_count < 4 then
        return '{}'::jsonb;
      end if;
      return jsonb_build_object('error', jsonb_build_object(
        'http_code', 403, 'message', 'DEMO_BUSINESS_SIGNUP_LIMIT'
      ));
    end if;
  end if;

  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403, 'message', 'DEMO_SIGNUP_DISABLED'
  ));
end;
$$;

grant usage on schema demo_private to supabase_auth_admin;
revoke execute on function demo_private.gate_guest_signup(jsonb) from public, anon, authenticated;
grant execute on function demo_private.gate_guest_signup(jsonb) to supabase_auth_admin;
