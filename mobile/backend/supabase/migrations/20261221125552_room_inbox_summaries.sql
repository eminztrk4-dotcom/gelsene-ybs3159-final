create index if not exists demo_message_recipient_latest
  on demo_private.messages (room_id, recipient_id, id desc);

create or replace function demo_private.inbox_summaries(target_room_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := demo_private.require_room(target_room_id);
begin
  return coalesce((
    with mine as (
      select m.id, m.sender_id, m.body, m.sent_at,
        case when m.sender_id = caller then m.recipient_id else m.sender_id end as peer_id
      from demo_private.messages m
      where m.room_id = target_room_id
        and (m.sender_id = caller or m.recipient_id = caller)
    ),
    latest_per_peer as (
      select distinct on (peer_id)
        peer_id, id, sender_id, body, sent_at
      from mine
      order by peer_id, id desc
    ),
    recent_incoming as (
      select peer_id,
        jsonb_agg(jsonb_build_object('id', id, 'sent_at', sent_at) order by id) as items
      from (
        select peer_id, id, sent_at,
          row_number() over (partition by peer_id order by id desc) as rn
        from mine
        where sender_id <> caller
      ) s
      where s.rn <= 50
      group by peer_id
    )
    select jsonb_agg(
      jsonb_build_object(
        'person', jsonb_build_object('user_id', p.user_id, 'display_name', p.display_name, 'about', p.about),
        'latest', jsonb_build_object('id', l.id, 'sender_id', l.sender_id, 'body', l.body, 'sent_at', l.sent_at),
        'incoming', coalesce(ri.items, '[]'::jsonb)
      )
      order by l.id desc
    )
    from latest_per_peer l
    join demo_private.members p
      on p.room_id = target_room_id and p.user_id = l.peer_id
    left join recent_incoming ri
      on ri.peer_id = l.peer_id
  ), '[]'::jsonb);
end;
$$;

create or replace function public.demo_inbox_summaries(target_room_id uuid) returns jsonb
language sql security invoker set search_path = '' as $$
  select demo_private.inbox_summaries(target_room_id);
$$;

revoke all on function demo_private.inbox_summaries(uuid), public.demo_inbox_summaries(uuid)
  from public, anon, authenticated;
grant execute on function demo_private.inbox_summaries(uuid), public.demo_inbox_summaries(uuid)
  to authenticated;
