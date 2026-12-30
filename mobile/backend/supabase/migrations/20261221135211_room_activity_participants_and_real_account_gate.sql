-- 1. Only real (non-anonymous) accounts may create room activities; guest room members may only join.
create or replace function demo_private.create_room_activity(
  target_room_id uuid,
  activity_title text,
  activity_details text,
  slots_requested integer,
  client_request_id uuid
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := demo_private.require_room(target_room_id);
  clean_title text := btrim(activity_title, E' \t\r\n');
  clean_details text := btrim(activity_details, E' \t\r\n');
  result_id uuid;
begin
  if coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise sqlstate 'PT403' using message = 'DEMO_ACCOUNT_REQUIRED';
  end if;
  if client_request_id is null or clean_title is null or char_length(clean_title) not between 3 and 80
    or clean_details is null or char_length(clean_details) > 300
    or slots_requested is null or slots_requested not between 1 and 100 then
    raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
  end if;
  insert into demo_private.activities (room_id, organizer_id, request_id, title, details, slots_requested, published_at)
    values (target_room_id, caller, client_request_id, clean_title, clean_details, slots_requested, clock_timestamp())
    on conflict on constraint activities_room_id_organizer_id_request_id_key do nothing returning id into result_id;
  if result_id is null then
    select a.id into result_id from demo_private.activities a
      where a.room_id = target_room_id and a.organizer_id = caller and a.request_id = client_request_id
        and a.title = clean_title and a.details = clean_details and a.slots_requested = create_room_activity.slots_requested;
    if result_id is null then
      raise sqlstate 'PT409' using message = 'DEMO_REQUEST_CONFLICT';
    end if;
  end if;
  return result_id;
end;
$$;

-- 2. Include joined participants (user_id + display_name) on each room activity in demo_room_feed.
create or replace function demo_private.room_feed_before_business_gate(target_room_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare caller uuid := demo_private.require_room(target_room_id);
begin
  return jsonb_build_object(
    'messages', coalesce((
      select jsonb_agg(to_jsonb(page) order by page.id) from (
        select m.id, m.sender_id, person.display_name as sender_name, m.body, m.sent_at
        from demo_private.room_messages m join demo_private.members person
          on person.room_id = m.room_id and person.user_id = m.sender_id
        where m.room_id = target_room_id order by m.id desc limit 50
      ) page
    ), '[]'::jsonb),
    'activities', coalesce((
      select jsonb_agg(to_jsonb(plan) order by plan.published_at desc, plan.id desc) from (
        select a.id, a.organizer_id, person.display_name as organizer_name,
          a.title, a.details, a.slots_requested, a.published_at, a.expires_at,
          (select count(*) from demo_private.activity_members p
            where p.room_id = a.room_id and p.activity_id = a.id) as joined_count,
          exists (select 1 from demo_private.activity_members p
            where p.room_id = a.room_id and p.activity_id = a.id and p.user_id = caller) as joined_by_me,
          coalesce((
            select jsonb_agg(
              jsonb_build_object('user_id', pm.user_id, 'display_name', pm.display_name)
              order by pm.display_name, pm.user_id
            )
            from demo_private.activity_members p
            join demo_private.members pm
              on pm.room_id = p.room_id and pm.user_id = p.user_id
            where p.room_id = a.room_id and p.activity_id = a.id
          ), '[]'::jsonb) as participants
        from demo_private.activities a join demo_private.members person
          on person.room_id = a.room_id and person.user_id = a.organizer_id
        where a.room_id = target_room_id and a.expires_at > statement_timestamp()
      ) plan
    ), '[]'::jsonb)
  );
end;
$$;
