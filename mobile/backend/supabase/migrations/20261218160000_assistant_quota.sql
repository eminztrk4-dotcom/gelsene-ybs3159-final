create table demo_private.assistant_quota (
  day date not null,
  account uuid not null,
  calls integer not null,
  primary key (day, account)
);
alter table demo_private.assistant_quota enable row level security;

create function public.demo_take_assistant_quota(actor uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  today date := (now() at time zone 'UTC')::date;
  shared constant uuid := '00000000-0000-0000-0000-000000000000';
begin
  if actor is null or actor = shared then return false; end if;
  insert into demo_private.assistant_quota as q values (today, actor, 1)
  on conflict (day, account) do update set calls = q.calls + 1 where q.calls < 20;
  if not found then return false; end if;
  insert into demo_private.assistant_quota as q values (today, shared, 1)
  on conflict (day, account) do update set calls = q.calls + 1 where q.calls < 100;
  return found;
end;
$$;
revoke all on function public.demo_take_assistant_quota(uuid) from public, anon, authenticated;
grant execute on function public.demo_take_assistant_quota(uuid) to service_role;
