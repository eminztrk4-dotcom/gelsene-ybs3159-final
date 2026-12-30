create function demo_private.gate_guest_signup(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  candidate jsonb := event->'user';
  room_code text := upper(btrim(coalesce(
    candidate->'user_metadata'->>'demo_room_code',
    candidate->'raw_user_meta_data'->>'demo_room_code'
  )));
begin
  if candidate->'is_anonymous' = 'false'::jsonb
    and nullif(candidate->>'email', '') is not null then
    return '{}'::jsonb;
  end if;

  if exists (
    select 1 from demo_private.rooms r
    where r.code = room_code and r.closed_at is null and r.expires_at > now()
  ) then
    return '{}'::jsonb;
  end if;

  return jsonb_build_object('error', jsonb_build_object(
    'http_code', 403, 'message', 'DEMO_ROOM_UNAVAILABLE'
  ));
end;
$$;

grant usage on schema demo_private to supabase_auth_admin;
revoke execute on function demo_private.gate_guest_signup(jsonb) from public, anon, authenticated;
grant execute on function demo_private.gate_guest_signup(jsonb) to supabase_auth_admin;
