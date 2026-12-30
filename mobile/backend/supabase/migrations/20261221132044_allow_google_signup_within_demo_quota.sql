-- Allow Google OAuth signups within the shared 4-account personal demo quota
-- (email 'member' signups + Google OAuth signups combined < 4).
create or replace function demo_private.gate_guest_signup(event jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  candidate jsonb := event->'user';
  meta jsonb := coalesce(candidate->'user_metadata', candidate->'raw_user_meta_data', '{}'::jsonb);
  app_meta jsonb := coalesce(candidate->'app_metadata', candidate->'raw_app_meta_data', '{}'::jsonb);
  room_code text := upper(btrim(coalesce(meta->>'demo_room_code', '')));
  reg_kind text := lower(btrim(coalesce(meta->>'registration_kind', '')));
  channel text := lower(btrim(coalesce(meta->>'signup_channel', '')));
  provider text := lower(btrim(coalesce(app_meta->>'provider', '')));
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

  -- Google OAuth signup counts toward the 4-account personal demo quota.
  if provider = 'google' and nullif(btrim(coalesce(candidate->>'email', '')), '') is not null then
    select count(*) into existing_count
    from auth.users u
    where u.is_anonymous = false
      and (
        lower(btrim(coalesce(u.raw_user_meta_data->>'registration_kind', ''))) = 'member'
        or (
          lower(btrim(coalesce(u.raw_app_meta_data->>'provider', ''))) = 'google'
          and lower(btrim(coalesce(u.raw_user_meta_data->>'registration_kind', ''))) <> 'business'
        )
      );
    if existing_count < 4 then
      return '{}'::jsonb;
    end if;
    return jsonb_build_object('error', jsonb_build_object(
      'http_code', 403, 'message', 'DEMO_MEMBER_SIGNUP_LIMIT'
    ));
  end if;

  if channel = 'mobile' and nullif(btrim(coalesce(candidate->>'email', '')), '') is not null then
    if reg_kind = 'member' then
      select count(*) into existing_count
      from auth.users u
      where u.is_anonymous = false
        and (
          lower(btrim(coalesce(u.raw_user_meta_data->>'registration_kind', ''))) = 'member'
          or (
            lower(btrim(coalesce(u.raw_app_meta_data->>'provider', ''))) = 'google'
            and lower(btrim(coalesce(u.raw_user_meta_data->>'registration_kind', ''))) <> 'business'
          )
        );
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
