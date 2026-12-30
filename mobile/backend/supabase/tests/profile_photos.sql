begin;
insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-000000000011', true),
  ('00000000-0000-4000-8000-000000000012', true),
  ('00000000-0000-4000-8000-000000000013', false);
insert into demo_private.organizer (user_id) values ('00000000-0000-4000-8000-000000000013');
insert into demo_private.rooms (id, organizer_id, code)
values ('00000000-0000-4000-8000-000000000010', '00000000-0000-4000-8000-000000000013', 'ABCDE0123456');
set local role authenticated;
do $test$
declare
  alex constant text := '00000000-0000-4000-8000-000000000011';
  deniz constant text := '00000000-0000-4000-8000-000000000012';
  account constant text := '00000000-0000-4000-8000-000000000013';
  room constant text := '00000000-0000-4000-8000-000000000010';
  bucket constant text := 'profile-photos';
  room_photo constant text := 'rooms/' || room || '/' || alex;
  account_photo constant text := 'accounts/' || account;
begin
  perform set_config('request.jwt.claims', '{"is_anonymous":true}', true);
  perform set_config('request.jwt.claim.sub', alex, true);
  perform public.demo_join_room('ABCDE0123456', 'Alex');
  perform public.demo_set_about(room::uuid, 'Merhaba');
  insert into storage.objects (bucket_id, name) values (bucket, room_photo);
  assert not demo_private.can_access_profile_photo('accounts/' || alex, true);

  perform set_config('request.jwt.claim.sub', deniz, true);
  assert not exists (select 1 from storage.objects where bucket_id = bucket and name = room_photo);
  perform public.demo_join_room('ABCDE0123456', 'Deniz');
  perform set_config('request.jwt.claim.sub', alex, true);
  perform public.demo_presence(room::uuid, true);
  perform set_config('request.jwt.claim.sub', deniz, true);
  assert public.demo_presence(room::uuid, true) @> '[{"display_name":"Alex","about":"Merhaba"}]';
  assert exists (select 1 from storage.objects where bucket_id = bucket and name = room_photo);
  update storage.objects set metadata = '{}' where bucket_id = bucket and name = room_photo;
  assert not found, 'A peer must not be able to replace a room photo';

  perform set_config('request.jwt.claim.sub', alex, true);
  update storage.objects set metadata = '{}' where bucket_id = bucket and name = room_photo;
  assert found, 'The owner can replace their own photo';

  perform set_config('request.jwt.claims', '{"is_anonymous":false}', true);
  perform set_config('request.jwt.claim.sub', account, true);
  insert into storage.objects (bucket_id, name) values (bucket, account_photo);
  perform public.demo_close_room(room::uuid);
  perform set_config('request.jwt.claim.sub', alex, true);
  assert not exists (select 1 from storage.objects where bucket_id = bucket and name in (room_photo, account_photo));
end;
$test$;
rollback;
