create function public.demo_set_room_profile(target_room_id uuid, profile_name text, profile_about text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := demo_private.require_room(target_room_id);
  clean_name text := btrim(profile_name);
  clean_about text := btrim(profile_about);
  updated jsonb;
begin
  if clean_about is null or char_length(clean_about) > 240
    or (profile_name is not null and (char_length(clean_name) not between 2 and 40 or clean_name ~ '[[:cntrl:]]')) then
    raise sqlstate 'PT400' using message = 'DEMO_INVALID_INPUT';
  end if;

  update demo_private.members as member
  set display_name = coalesce(clean_name, member.display_name), about = clean_about
  where member.room_id = target_room_id and member.user_id = caller
  returning jsonb_build_object('user_id', member.user_id, 'display_name', member.display_name, 'about', member.about)
  into updated;

  if updated is null then
    raise sqlstate 'PT404' using message = 'DEMO_ROOM_UNAVAILABLE';
  end if;
  return updated;
end;
$$;

revoke execute on function public.demo_set_room_profile(uuid,text,text) from public, anon;
grant execute on function public.demo_set_room_profile(uuid,text,text) to authenticated;
