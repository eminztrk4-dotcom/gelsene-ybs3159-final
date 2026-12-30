begin;

insert into auth.users (id, is_anonymous) values
  ('00000000-0000-4000-8000-000000000021', true),
  ('00000000-0000-4000-8000-000000000022', true),
  ('00000000-0000-4000-8000-000000000023', false);
insert into demo_private.organizer (user_id) values ('00000000-0000-4000-8000-000000000023');
insert into demo_private.rooms (id, organizer_id, code)
values ('00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000023', 'ABCDE0123456');
insert into demo_private.members (room_id, user_id, display_name)
values
  ('00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000021', 'Deniz'),
  ('00000000-0000-4000-8000-000000000020', '00000000-0000-4000-8000-000000000023', 'Organizatör');
insert into storage.objects (bucket_id, name, created_at)
values ('bak-bi', '00000000-0000-4000-8000-000000000020/00000000-0000-4000-8000-000000000021_00000000-0000-4000-8000-000000000031',
  now() - interval '24 hours');

set local role authenticated;
do $test$
declare
  room constant uuid := '00000000-0000-4000-8000-000000000020';
  guest constant text := '00000000-0000-4000-8000-000000000021';
  outsider constant text := '00000000-0000-4000-8000-000000000022';
  organizer constant text := '00000000-0000-4000-8000-000000000023';
  photo_id constant text := '00000000-0000-4000-8000-000000000032';
  guest_photo constant text := room::text || '/' || guest || '_' || photo_id;
  host_photo constant text := room::text || '/' || organizer || '_' || photo_id;
begin
  perform set_config('request.jwt.claim.sub', guest, true);
  insert into storage.objects (bucket_id, name) values ('bak-bi', guest_photo);
  assert not demo_private.can_access_bak_bi(host_photo, true);

  perform set_config('request.jwt.claim.sub', organizer, true);
  insert into storage.objects (bucket_id, name) values ('bak-bi', host_photo);
  assert exists (select 1 from public.demo_bak_bi_feed(room) where path = guest_photo and display_name = 'Deniz');
  assert (select count(*) from public.demo_bak_bi_feed(room)) = 2;
  assert (select count(*) from storage.objects where bucket_id = 'bak-bi' and name like room::text || '/%') = 2;

  perform set_config('request.jwt.claim.sub', guest, true);
  assert exists (select 1 from public.demo_bak_bi_feed(room) where path = host_photo);
  perform set_config('request.jwt.claim.sub', outsider, true);
  assert not exists (select 1 from public.demo_bak_bi_feed(room));
  assert not exists (select 1 from storage.objects where bucket_id = 'bak-bi' and name = guest_photo);
end;
$test$;

rollback;
