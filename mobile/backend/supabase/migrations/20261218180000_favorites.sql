-- A user's favorites are independent of room membership.
create table demo_private.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null check (char_length(item_id) between 1 and 160),
  saved_at timestamptz not null default clock_timestamp(),
  primary key (user_id, item_id)
);
alter table demo_private.favorites enable row level security;
revoke all on demo_private.favorites from public, anon, authenticated;

-- Apply an idempotent change, or just read when both optional arguments are null.
create function public.demo_favorites(expected_user uuid, item text default null, saved boolean default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare caller uuid := auth.uid();
begin
  if caller is null or caller is distinct from expected_user then
    raise insufficient_privilege;
  end if;
  if (item is null) <> (saved is null) or char_length(btrim(item)) = 0 then
    raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
  end if;
  if saved then
    insert into demo_private.favorites(user_id,item_id) values(caller,item) on conflict do nothing;
  elsif saved is false then
    delete from demo_private.favorites where user_id=caller and item_id=item;
  end if;
  return coalesce((select jsonb_agg(item_id order by saved_at desc, item_id)
    from demo_private.favorites where user_id=caller), '[]'::jsonb);
end;
$$;
revoke execute on function public.demo_favorites(uuid,text,boolean) from public, anon;
grant execute on function public.demo_favorites(uuid,text,boolean) to authenticated;
