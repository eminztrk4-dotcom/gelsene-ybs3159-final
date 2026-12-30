begin;
insert into auth.users (id, is_anonymous) values ('5aef6815-c0df-4427-a8e2-dc9555ac9a36', true);
insert into auth.users (id, is_anonymous) values ('15139d92-089b-4758-9b6b-7d02f12ac59c', false);
insert into demo_private.organizer(user_id) values ('15139d92-089b-4758-9b6b-7d02f12ac59c');
set local role authenticated;
do $test$
declare room jsonb;
begin
  perform set_config('request.jwt.claim.sub', '15139d92-089b-4758-9b6b-7d02f12ac59c', true);
  room := public.demo_open_room();
  assert room = public.demo_open_room(), 'open is idempotent';
  perform set_config('request.jwt.claim.sub', '5aef6815-c0df-4427-a8e2-dc9555ac9a36', true);
  begin
    perform public.demo_open_room();
    raise exception 'guest opened a room';
  exception when sqlstate 'PT403' then null; end;
  begin
    perform public.demo_close_room((room->>'room_id')::uuid);
    raise exception 'guest closed a room';
  exception when sqlstate 'PT403' then null; end;
  begin
    perform public.demo_join_room('000000000000', 'Misafir');
    raise exception 'invalid code accepted';
  exception when sqlstate 'PT404' then null; end;
  assert public.demo_join_room(lower(room->>'code'), 'Misafir')->>'room_id' = room->>'room_id';
  assert public.demo_join_room(room->>'code', 'Misafir')->>'room_id' = room->>'room_id';
  perform set_config('request.jwt.claim.sub', '15139d92-089b-4758-9b6b-7d02f12ac59c', true);
  perform public.demo_close_room((room->>'room_id')::uuid);
  perform set_config('request.jwt.claim.sub', '5aef6815-c0df-4427-a8e2-dc9555ac9a36', true);
  begin
    perform public.demo_join_room(room->>'code', 'Misafir');
    raise exception 'closed room accepted';
  exception when sqlstate 'PT404' then null; end;
end;
$test$;
reset role;
rollback;
