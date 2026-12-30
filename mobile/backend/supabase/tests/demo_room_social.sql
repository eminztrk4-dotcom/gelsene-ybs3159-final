begin;
insert into auth.users (id, is_anonymous) values
 ('50eef609-fb09-4736-93ad-f4b546ba5621', true),
 ('50eef609-fb09-4736-93ad-f4b546ba5622', true),
 ('50eef609-fb09-4736-93ad-f4b546ba5623', true);
insert into demo_private.rooms (id, organizer_id, code)
values ('50eef609-fb09-4736-93ad-f4b546ba5620', '50eef609-fb09-4736-93ad-f4b546ba5621', '123456789ABC');
set local role authenticated;
do $test$
declare
  room constant uuid := '50eef609-fb09-4736-93ad-f4b546ba5620';
  alex constant uuid := '50eef609-fb09-4736-93ad-f4b546ba5621';
  deniz constant uuid := '50eef609-fb09-4736-93ad-f4b546ba5622';
  outsider constant uuid := '50eef609-fb09-4736-93ad-f4b546ba5623';
  message_request constant uuid := '50eef609-fb09-4736-93ad-f4b546ba5624';
  sent_id bigint;
  people jsonb;
begin
  perform set_config('request.jwt.claim.sub', alex::text, true);
  perform public.demo_join_room('123456789ABC', 'Alex');
  perform public.demo_set_about(room, 'Merhaba');
  assert jsonb_array_length(public.demo_presence(room, true)) = 1;
  perform set_config('request.jwt.claim.sub', deniz::text, true);
  perform public.demo_join_room('123456789ABC', 'Deniz');
  people := public.demo_presence(room, true);
  assert jsonb_array_length(people) = 2;
  assert people @> '[{"display_name":"Alex","about":"Merhaba"}]';
  sent_id := public.demo_send_message(room, alex, 'Selam', message_request);
  assert sent_id = public.demo_send_message(room, alex, 'Selam', message_request);
  perform set_config('request.jwt.claim.sub', alex::text, true);
  assert jsonb_array_length(public.demo_conversation(room, deniz)) = 1;
  assert public.demo_conversation(room, deniz)->0->>'body' = 'Selam';
  perform public.demo_send_message(room, deniz, 'Merhaba', gen_random_uuid());
  assert jsonb_array_length(public.demo_presence(room, false)) = 1;
  perform set_config('request.jwt.claim.sub', outsider::text, true);
  begin
    perform public.demo_conversation(room, deniz);
    raise exception 'non-member read room';
  exception when sqlstate 'PT404' then null; end;
  perform public.demo_join_room('123456789ABC', 'Mert');
  assert jsonb_array_length(public.demo_conversation(room, deniz)) = 0;
  perform set_config('request.jwt.claim.sub', deniz::text, true);
  assert jsonb_array_length(public.demo_conversation(room, alex)) = 2;
end;
$test$;
reset role;
rollback;
