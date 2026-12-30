begin;
insert into auth.users (id, is_anonymous) values
 ('71eef609-fb09-4736-93ad-f4b546ba5621', true),
 ('71eef609-fb09-4736-93ad-f4b546ba5622', true),
 ('71eef609-fb09-4736-93ad-f4b546ba5623', true),
 ('71eef609-fb09-4736-93ad-f4b546ba5624', true);
insert into demo_private.rooms (id, organizer_id, code, expires_at)
values ('71eef609-fb09-4736-93ad-f4b546ba5620', '71eef609-fb09-4736-93ad-f4b546ba5621',
 'ABC123456DEF', now() - interval '1 hour');
insert into demo_private.members (room_id,user_id,display_name) values
 ('71eef609-fb09-4736-93ad-f4b546ba5620','71eef609-fb09-4736-93ad-f4b546ba5621','Alex'),
 ('71eef609-fb09-4736-93ad-f4b546ba5620','71eef609-fb09-4736-93ad-f4b546ba5622','Deniz'),
 ('71eef609-fb09-4736-93ad-f4b546ba5620','71eef609-fb09-4736-93ad-f4b546ba5623','Can');
insert into demo_private.activities (id,room_id,organizer_id,request_id,title,details,slots_requested,published_at)
values ('71eef609-fb09-4736-93ad-f4b546ba5625','71eef609-fb09-4736-93ad-f4b546ba5620',
 '71eef609-fb09-4736-93ad-f4b546ba5621',gen_random_uuid(),'Eski plan','',1,now()-interval '25 hours');

set local role authenticated;
do $test$
declare
  room constant uuid := '71eef609-fb09-4736-93ad-f4b546ba5620';
  alex constant uuid := '71eef609-fb09-4736-93ad-f4b546ba5621';
  deniz constant uuid := '71eef609-fb09-4736-93ad-f4b546ba5622';
  can constant uuid := '71eef609-fb09-4736-93ad-f4b546ba5623';
  outsider constant uuid := '71eef609-fb09-4736-93ad-f4b546ba5624';
  expired constant uuid := '71eef609-fb09-4736-93ad-f4b546ba5625';
  message_request constant uuid := gen_random_uuid();
  activity_request constant uuid := gen_random_uuid();
  sent bigint;
  activity uuid;
  feed jsonb;
begin
  perform set_config('request.jwt.claim.sub', alex::text, true);
  sent := public.demo_send_room_message(room, 'Selam sınıf', message_request);
  assert sent = public.demo_send_room_message(room, 'Selam sınıf', message_request);
  begin
    perform public.demo_send_room_message(room, 'Farklı mesaj', message_request);
    raise exception 'Message request conflict accepted';
  exception when sqlstate 'PT409' then assert sqlerrm = 'DEMO_REQUEST_CONFLICT'; end;
  begin
    perform public.demo_create_room_activity(room, 'Eksik afiş', '', 1, activity_request, '');
    raise exception 'Missing cover accepted';
  exception when sqlstate 'PT400' then null; end;
  activity := public.demo_create_room_activity(room, 'Birlikte kahve', '', 1, activity_request, 'coffee');
  assert activity = public.demo_create_room_activity(room, 'Birlikte kahve', '', 1, activity_request, 'coffee');
  begin
    perform public.demo_create_room_activity(room, 'Başka plan', '', 1, activity_request, 'coffee');
    raise exception 'Activity request conflict accepted';
  exception when sqlstate 'PT409' then assert sqlerrm = 'DEMO_REQUEST_CONFLICT'; end;
  begin
    perform public.demo_join_room_activity(room, activity);
    raise exception 'Organizer took own seat';
  exception when sqlstate 'PT400' then null; end;

  perform set_config('request.jwt.claim.sub', deniz::text, true);
  feed := public.demo_room_feed(room);
  assert jsonb_array_length(feed->'messages') = 1;
  assert feed->'messages'->0->>'sender_name' = 'Alex';
  assert jsonb_array_length(feed->'activities') = 1;
  assert public.demo_activity_cover(room,activity) = 'coffee';
  assert feed->'activities'->0->>'id' = activity::text;
  assert (feed->'activities'->0->>'expires_at')::timestamptz =
    (feed->'activities'->0->>'published_at')::timestamptz + interval '24 hours';
  perform public.demo_join_room_activity(room, activity);
  perform public.demo_join_room_activity(room, activity);
  feed := public.demo_room_feed(room);
  assert (feed->'activities'->0->>'joined_count')::integer = 1;
  assert (feed->'activities'->0->>'joined_by_me')::boolean;
  begin
    perform public.demo_join_room_activity(room, expired);
    raise exception 'Expired activity accepted';
  exception when sqlstate 'PT404' then assert sqlerrm = 'DEMO_ACTIVITY_UNAVAILABLE'; end;

  perform set_config('request.jwt.claim.sub', can::text, true);
  begin
    perform public.demo_join_room_activity(room, activity);
    raise exception 'Full activity accepted';
  exception when sqlstate 'PT409' then assert sqlerrm = 'DEMO_ACTIVITY_FULL'; end;

  perform set_config('request.jwt.claim.sub', outsider::text, true);
  begin
    perform public.demo_room_feed(room);
    raise exception 'Non-member read room feed';
  exception when sqlstate 'PT404' then null; end;
  begin
    perform public.demo_join_room('ABC123456DEF', 'Guest');
    raise exception 'Expired code accepted';
  exception when sqlstate 'PT404' then null; end;
end;
$test$;
reset role;
rollback;
