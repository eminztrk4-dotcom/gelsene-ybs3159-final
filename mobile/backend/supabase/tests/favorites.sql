begin;
insert into auth.users(id) values ('71eef609-fb09-4736-93ad-f4b546ba5631'), ('71eef609-fb09-4736-93ad-f4b546ba5632');
set local role authenticated;
do $$
declare
  a uuid := '71eef609-fb09-4736-93ad-f4b546ba5631';
  b uuid := '71eef609-fb09-4736-93ad-f4b546ba5632';
begin
  perform set_config('request.jwt.claim.sub',a::text,true);
  assert public.demo_favorites(a,'sahne',true) = '["sahne"]'::jsonb;
  assert public.demo_favorites(a,'sahne',true) = '["sahne"]'::jsonb;
  perform set_config('request.jwt.claim.sub',b::text,true);
  assert public.demo_favorites(b) = '[]'::jsonb;
  begin
    perform public.demo_favorites(a,'sahne',false);
    raise exception 'Cross-account update allowed';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claim.sub',a::text,true);
  assert public.demo_favorites(a) = '["sahne"]'::jsonb;
  assert public.demo_favorites(a,'sahne',false) = '[]'::jsonb;
end;
$$;
rollback;
