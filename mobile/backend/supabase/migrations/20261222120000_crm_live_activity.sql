create table demo_private.crm_reader (
  singleton boolean primary key check (singleton),
  token_hash bytea not null
);
alter table demo_private.crm_reader enable row level security;
revoke all on demo_private.crm_reader from public, anon, authenticated;

create function public.demo_crm_activity(reader_token text)
returns table (
  id uuid, kind text, title text, email text, publisher text, state text, occurred_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if reader_token is null or length(reader_token) <> 64 or not exists (
    select 1 from demo_private.crm_reader c
    where c.token_hash = pg_catalog.sha256(pg_catalog.convert_to(reader_token, 'UTF8'))
  ) then
    raise sqlstate 'PT403' using message = 'CRM_ACCESS_DENIED';
  end if;

  return query
  select feed.* from (
    (select u.id, 'registration'::text, coalesce(nullif(u.raw_user_meta_data->>'full_name', ''), 'Yeni hesap'),
      u.email::text, null::text,
      case when u.email_confirmed_at is null then 'Doğrulama bekliyor' else 'Doğrulandı' end,
      u.created_at
      from auth.users u
      where not coalesce(u.is_anonymous, false) and nullif(u.email, '') is not null
        and u.raw_user_meta_data->>'signup_channel' = 'mobile'
        and coalesce(u.raw_app_meta_data->>'provider', 'email') = 'email'
      order by u.created_at desc, u.id desc limit 60)
    union all
    (select a.id, 'activity'::text, a.title, null::text, m.display_name,
      case when a.expires_at <= now() or r.closed_at is not null then 'Kapandı' else 'Yayında' end,
      a.published_at
      from demo_private.activities a
      join demo_private.rooms r on r.id = a.room_id
      join demo_private.members m on m.room_id = a.room_id and m.user_id = a.organizer_id
      order by a.published_at desc, a.id desc limit 60)
    union all
    (select s.id, 'story'::text, s.title, null::text, s.publisher_name,
      case when s.expires_at <= now() then 'Süresi doldu' else 'Yayında' end,
      s.created_at
      from public.demo_business_stories s order by s.created_at desc, s.id desc limit 60)
  ) as feed(id, kind, title, email, publisher, state, occurred_at)
  order by feed.occurred_at desc, feed.id desc limit 100;
end;
$$;

revoke all on function public.demo_crm_activity(text) from public, anon, authenticated;
grant execute on function public.demo_crm_activity(text) to anon;
notify pgrst, 'reload schema';
